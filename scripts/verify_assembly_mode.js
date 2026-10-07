import { chromium } from '@playwright/test';

function generateTestTabImage(width, height, color, labelText) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="${width}" height="${height}" fill="#161c28" stroke="${color}" stroke-width="4"/>
    <text x="50%" y="50%" fill="${color}" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle" dominant-baseline="middle">${labelText}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

async function verify() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
  
  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000');
  
  // Close help modal
  const closeBtn = await page.$('.btn-close-help');
  if (closeBtn) await closeBtn.click();
  await page.waitForTimeout(400);

  // 1. Locate first merchant card (Maughlin or first merchant)
  let firstCard = await page.$('.tracker-card');
  if (!firstCard) {
    throw new Error('No tracker card found on merchants tab');
  }

  const cardId = await firstCard.getAttribute('data-card-id');
  console.log('Target merchant card ID:', cardId);

  const getCard = async () => {
    return await page.$(`.tracker-card[data-card-id="${cardId}"]`);
  };

  // Check presence of "+ Добавить слот для скриншота" and "В режим сборки скриншота"
  const addSlotBtn = await (await getCard()).$('.btn-add-slot-row');
  const toggleBtn = await (await getCard()).$('.btn-toggle-assembly-mode');

  if (!toggleBtn) {
    throw new Error('Button .btn-toggle-assembly-mode not found!');
  }

  const toggleText = await toggleBtn.innerText();
  console.log('Initial toggle button text:', toggleText);
  if (!toggleText.includes('В режим сборки скриншота')) {
    throw new Error(`Expected button text to contain "В режим сборки скриншота", got "${toggleText}"`);
  }

  // Screenshot initial card showing button next to + Добавить слот
  await (await getCard()).screenshot({ path: 'test_card_with_assembly_btn.png' });
  console.log('Saved test_card_with_assembly_btn.png');

  // 2. Click "В режим сборки скриншота"
  await toggleBtn.click();
  await page.waitForTimeout(500);

  // Re-fetch card after re-render
  let currentCard = await getCard();

  // Verify button text changed to "В обычные слоты"
  const updatedToggleBtn = await currentCard.$('.btn-toggle-assembly-mode');
  const updatedToggleText = await updatedToggleBtn.innerText();
  console.log('Updated toggle button text:', updatedToggleText);
  if (!updatedToggleText.includes('В обычные слоты')) {
    throw new Error(`Expected button text to switch to "В обычные слоты", got "${updatedToggleText}"`);
  }

  // Verify assembly container is visible
  const assemblyContainer = await currentCard.$('.assembly-canvas-container');
  if (!assemblyContainer) {
    throw new Error('Assembly canvas container not rendered!');
  }
  console.log('Assembly container successfully rendered.');

  // 3. Simulate sequential pasting of 5 shop tabs of varying dimensions (replicating Image 2)
  const tabsData = [
    { width: 120, height: 140, color: '#f56565', label: '1. Оружие (1 шт)' },
    { width: 320, height: 140, color: '#ed8936', label: '2. Броня (3 шт)' },
    { width: 120, height: 140, color: '#ecc94b', label: '3. Кольцо (1 шт)' },
    { width: 480, height: 140, color: '#48bb78', label: '4. Стрелы (5 шт)' },
    { width: 750, height: 260, color: '#4299e1', label: '5. Расходники (10 шт)' },
  ];

  for (let i = 0; i < tabsData.length; i++) {
    const t = tabsData[i];
    const dataUrl = generateTestTabImage(t.width, t.height, t.color, t.label);

    // Call storage.addAssemblyBlock directly to simulate paste
    await page.evaluate(async ({ cardId, dataUrl, label }) => {
      const module = await import('./js/storage.js');
      module.storage.addAssemblyBlock('merchants', cardId, dataUrl, label);
    }, { cardId, dataUrl, label: t.label });

    await page.waitForTimeout(300);
    console.log(`Added block ${i + 1} (${t.width}x${t.height})`);
  }

  await page.waitForTimeout(600);

  // 4. Verify all 5 blocks rendered in card
  currentCard = await getCard();
  const renderedBlocks = await currentCard.$$('.assembly-block-item');
  console.log('Rendered assembly blocks count:', renderedBlocks.length);
  if (renderedBlocks.length !== 5) {
    throw new Error(`Expected 5 assembly blocks, got ${renderedBlocks.length}`);
  }

  // Check level badges 1 to 5
  for (let i = 0; i < 5; i++) {
    const badge = await renderedBlocks[i].$('.assembly-level-badge');
    const badgeText = await badge.innerText();
    if (badgeText.trim() !== String(i + 1)) {
      throw new Error(`Block ${i} badge mismatch: expected ${i + 1}, got ${badgeText}`);
    }
  }
  console.log('All 5 level badges verified (1, 2, 3, 4, 5)!');

  // Verify next-level prompt indicates level 6
  const pastePrompt = await currentCard.$('.assembly-paste-zone-title');
  const promptText = await pastePrompt.innerText();
  console.log('Next level prompt text:', promptText);
  if (!promptText.includes('уровень 6 ниже')) {
    throw new Error(`Expected prompt to mention level 6, got "${promptText}"`);
  }

  // Screenshot card with all 5 assembled blocks stacked vertically
  await currentCard.screenshot({ path: 'test_card_assembly_5_blocks.png' });
  console.log('Saved test_card_assembly_5_blocks.png');

  // 5. Test Lightbox preview of the unified stitched composite
  const previewBtn = await currentCard.$('.btn-assembly-preview');
  if (!previewBtn) throw new Error('Preview button not found');
  await previewBtn.click();
  await page.waitForTimeout(600);

  // Check Lightbox is open
  const lbModal = await page.$('#bighat-lightbox-modal:not(.lightbox-modal-hidden)');
  if (!lbModal) {
    throw new Error('Lightbox did not open upon clicking preview!');
  }
  console.log('Lightbox opened successfully with stitched composite.');

  const lbTitle = await page.$eval('#lightbox-title', el => el.innerText);
  console.log('Lightbox title:', lbTitle);
  if (!lbTitle.includes('Полный магазин')) {
    throw new Error(`Expected title to contain "Полный магазин", got "${lbTitle}"`);
  }

  // Screenshot Lightbox showing unified stitched composite
  await page.screenshot({ path: 'test_lightbox_stitched_assembly.png' });
  console.log('Saved test_lightbox_stitched_assembly.png');

  // Close Lightbox
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // 6. Test block deletion: delete block 3 (Ring)
  currentCard = await getCard();
  const currentRenderedBlocks = await currentCard.$$('.assembly-block-item');
  const block3DelBtn = await currentRenderedBlocks[2].$('.btn-block-delete');
  await block3DelBtn.click();
  await page.waitForTimeout(400);

  currentCard = await getCard();
  const remainingBlocks = await currentCard.$$('.assembly-block-item');
  console.log('Blocks after deleting block 3:', remainingBlocks.length);
  if (remainingBlocks.length !== 4) {
    throw new Error(`Expected 4 blocks after delete, got ${remainingBlocks.length}`);
  }

  // 7. Test switching back to normal slots mode
  const returnToSlotsBtn = await currentCard.$('.btn-toggle-assembly-mode');
  await returnToSlotsBtn.click();
  await page.waitForTimeout(400);

  currentCard = await getCard();
  // Verify normal slots are back
  const slotsContainer = await currentCard.$('.screenshot-slots-container');
  if (!slotsContainer) {
    throw new Error('Screenshot slots container did not restore after switching back!');
  }
  console.log('Switched back to normal slots successfully.');

  // Verify button text now shows count of assembled blocks
  const recheckToggleBtn = await currentCard.$('.btn-toggle-assembly-mode');
  const recheckText = await recheckToggleBtn.innerText();
  console.log('Normal mode button text with assembly saved:', recheckText);
  if (!recheckText.includes('В режим сборки скриншота (4)')) {
    throw new Error(`Expected button text to show "(4)", got "${recheckText}"`);
  }

  // Screenshot final card back in normal slots
  await currentCard.screenshot({ path: 'test_card_back_to_slots.png' });
  console.log('Saved test_card_back_to_slots.png');

  await browser.close();
  console.log('ALL ASSEMBLY MODE VERIFICATION TESTS PASSED SUCCESSFULLY! 🎉');
}

verify().catch(err => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
