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
  
  // Close help modal if open
  const closeBtn = await page.$('.btn-close-help');
  if (closeBtn) await closeBtn.click();
  await page.waitForTimeout(400);

  // 1. Locate first merchant card
  let firstCard = await page.$('.tracker-card');
  if (!firstCard) {
    throw new Error('No tracker card found on merchants tab');
  }

  const cardId = await firstCard.getAttribute('data-card-id');
  console.log('Target merchant card ID:', cardId);

  const getCard = async () => {
    return await page.$(`.tracker-card[data-card-id="${cardId}"]`);
  };

  // Check presence of "+ Добавить слот для скриншота" and clean toggle button
  const toggleBtn = await (await getCard()).$('.btn-toggle-assembly-mode');
  if (!toggleBtn) {
    throw new Error('Button .btn-toggle-assembly-mode not found!');
  }

  const toggleText = (await toggleBtn.innerText()).trim();
  console.log('Initial toggle button text:', toggleText);
  if (toggleText !== 'В режим сборки скриншота') {
    throw new Error(`Expected button text to be exactly "В режим сборки скриншота", got "${toggleText}"`);
  }

  // 2. Click "В режим сборки скриншота"
  await toggleBtn.click();
  await page.waitForTimeout(500);

  let currentCard = await getCard();

  // Verify button text changed to clean "В обычные слоты" (no emoji)
  const updatedToggleBtn = await currentCard.$('.btn-toggle-assembly-mode');
  const updatedToggleText = (await updatedToggleBtn.innerText()).trim();
  console.log('Updated toggle button text:', updatedToggleText);
  if (updatedToggleText !== 'В обычные слоты') {
    throw new Error(`Expected button text to be "В обычные слоты", got "${updatedToggleText}"`);
  }

  // Verify toolbar has no emojis
  const toolbarTag = await currentCard.$('.assembly-mode-tag');
  const toolbarTagText = (await toolbarTag.innerText()).trim();
  console.log('Toolbar tag text:', toolbarTagText);
  if (toolbarTagText !== 'Режим сборки скриншота') {
    throw new Error(`Expected toolbar title "Режим сборки скриншота", got "${toolbarTagText}"`);
  }

  // Verify no count span with numbers
  const countSpan = await currentCard.$('.assembly-blocks-count');
  if (countSpan) {
    throw new Error('Expected no count span in assembly toolbar');
  }

  // 3. Add 3 test images to assembly
  const tabsData = [
    { width: 300, height: 160, color: '#f56565', label: 'Tab 1 Weapons' },
    { width: 450, height: 160, color: '#ed8936', label: 'Tab 2 Armor' },
    { width: 600, height: 180, color: '#48bb78', label: 'Tab 3 Rings' },
  ];

  for (let i = 0; i < tabsData.length; i++) {
    const t = tabsData[i];
    const dataUrl = generateTestTabImage(t.width, t.height, t.color, t.label);

    await page.evaluate(async ({ cardId, dataUrl, label }) => {
      const module = await import('./js/storage.js');
      module.storage.addAssemblyBlock('merchants', cardId, dataUrl, label);
    }, { cardId, dataUrl, label: t.label });

    await page.waitForTimeout(300);
  }

  await page.waitForTimeout(500);
  currentCard = await getCard();

  // 4. Verify no level numbering badges exist
  const levelBadges = await currentCard.$$('.assembly-level-badge');
  console.log('Number of .assembly-level-badge elements:', levelBadges.length);
  if (levelBadges.length !== 0) {
    throw new Error(`Expected 0 .assembly-level-badge elements, found ${levelBadges.length}`);
  }

  // Verify rendered blocks
  const renderedBlocks = await currentCard.$$('.assembly-block-item');
  console.log('Rendered assembly blocks count:', renderedBlocks.length);
  if (renderedBlocks.length !== 3) {
    throw new Error(`Expected 3 blocks, got ${renderedBlocks.length}`);
  }

  // Verify prompt has no level numbers or camera emojis
  const pastePrompt = await currentCard.$('.assembly-paste-zone-title');
  const promptText = await pastePrompt.innerText();
  console.log('Paste zone prompt text:', promptText);
  if (promptText.includes('уровень') || promptText.includes('1') || promptText.includes('2')) {
    throw new Error(`Prompt should not contain level numbers: "${promptText}"`);
  }

  // 5. Test Zoom Invariance: Measure screenshot physical size at 100% vs 200%
  // Benchmark at 100% scale
  await page.evaluate(() => {
    window.bigHatApp.applyUiScale('1', true);
  });
  await page.waitForTimeout(400);

  currentCard = await getCard();
  const firstBlockImg = await currentCard.$('.assembly-block-thumb');
  const boxAt100 = await firstBlockImg.boundingBox();
  console.log('Image rendered screen size at 100% UI scale:', boxAt100);

  await currentCard.screenshot({ path: 'test_assembly_scale_100.png' });
  console.log('Saved test_assembly_scale_100.png');

  // Change UI scale to 200%
  await page.evaluate(() => {
    window.bigHatApp.applyUiScale('2', true);
  });
  await page.waitForTimeout(400);

  currentCard = await getCard();
  const firstBlockImgAt200 = await currentCard.$('.assembly-block-thumb');
  const boxAt200 = await firstBlockImgAt200.boundingBox();
  console.log('Image rendered screen size at 200% UI scale:', boxAt200);

  await currentCard.screenshot({ path: 'test_assembly_scale_200.png' });
  console.log('Saved test_assembly_scale_200.png');

  // Verify that physical screen width and height are invariant within 2px rounding
  const widthDiff = Math.abs(boxAt200.width - boxAt100.width);
  const heightDiff = Math.abs(boxAt200.height - boxAt100.height);
  console.log(`Dimensions difference between 100% and 200%: width diff = ${widthDiff}px, height diff = ${heightDiff}px`);

  if (widthDiff > 2 || heightDiff > 2) {
    throw new Error(`Screenshot size changed under UI scaling! 100%: ${boxAt100.width}x${boxAt100.height}, 200%: ${boxAt200.width}x${boxAt200.height}`);
  }
  console.log('✔ Screenshot screen dimensions are invariant between 100% and 200% UI scale!');

  // Reset UI scale to 100%
  await page.evaluate(() => {
    window.bigHatApp.applyUiScale('1', true);
  });
  await page.waitForTimeout(300);

  // 6. Test switching back to normal slots
  currentCard = await getCard();
  const backToSlotsBtn = await currentCard.$('.btn-toggle-assembly-mode');
  await backToSlotsBtn.click();
  await page.waitForTimeout(400);

  currentCard = await getCard();
  const recheckToggleBtn = await currentCard.$('.btn-toggle-assembly-mode');
  const recheckText = (await recheckToggleBtn.innerText()).trim();
  console.log('Button text after returning to normal mode:', recheckText);
  if (recheckText !== 'В режим сборки скриншота') {
    throw new Error(`Expected clean button text "В режим сборки скриншота" (without count), got "${recheckText}"`);
  }

  // 7. Test regular slot thumbnail zoom invariance as well
  const testSlotImgUrl = generateTestTabImage(450, 300, '#ecc94b', 'Slot Screenshot');
  await page.evaluate(async ({ cardId, dataUrl }) => {
    const module = await import('./js/storage.js');
    module.storage.setSlotImage('merchants', cardId, 's1', dataUrl);
  }, { cardId, dataUrl: testSlotImgUrl });
  await page.waitForTimeout(400);

  currentCard = await getCard();
  const slotThumb = await currentCard.$('.slot-thumbnail');
  const slotBoxAt100 = await slotThumb.boundingBox();
  console.log('Slot thumbnail screen size at 100% UI scale:', slotBoxAt100);

  // Set scale to 200%
  await page.evaluate(() => {
    window.bigHatApp.applyUiScale('2', true);
  });
  await page.waitForTimeout(400);

  currentCard = await getCard();
  const slotThumbAt200 = await currentCard.$('.slot-thumbnail');
  const slotBoxAt200 = await slotThumbAt200.boundingBox();
  console.log('Slot thumbnail screen size at 200% UI scale:', slotBoxAt200);

  const slotWidthDiff = Math.abs(slotBoxAt200.width - slotBoxAt100.width);
  const slotHeightDiff = Math.abs(slotBoxAt200.height - slotBoxAt100.height);
  console.log(`Slot dimensions difference between 100% and 200%: width diff = ${slotWidthDiff}px, height diff = ${slotHeightDiff}px`);

  if (slotWidthDiff > 2 || slotHeightDiff > 2) {
    throw new Error(`Slot screenshot size changed under UI scaling! 100%: ${slotBoxAt100.width}x${slotBoxAt100.height}, 200%: ${slotBox200.width}x${slotBox200.height}`);
  }
  console.log('✔ Slot screenshot screen dimensions are invariant between 100% and 200% UI scale!');

  // Reset back to 100%
  await page.evaluate(() => {
    window.bigHatApp.applyUiScale('1', true);
  });
  await page.waitForTimeout(300);

  // 8. Verify that assembly mode button is NOT present in bosses or locations tabs
  console.log('Testing bosses tab...');
  const bossesTabBtn = await page.$('.tab-button[data-tab="bosses"]');
  if (bossesTabBtn) await bossesTabBtn.click();
  await page.waitForTimeout(400);

  const bossAssemblyButtons = await page.$$('.card-bosses .btn-toggle-assembly-mode');
  console.log('Bosses tab assembly buttons count:', bossAssemblyButtons.length);
  if (bossAssemblyButtons.length > 0) {
    throw new Error(`Expected 0 assembly buttons on bosses tab, found ${bossAssemblyButtons.length}`);
  }
  console.log('✔ Assembly mode button is absent on bosses tab');

  console.log('Testing locations tab...');
  const locationsTabBtn = await page.$('.tab-button[data-tab="locations"]');
  if (locationsTabBtn) await locationsTabBtn.click();
  await page.waitForTimeout(400);

  const locationAssemblyButtons = await page.$$('.card-locations .btn-toggle-assembly-mode');
  console.log('Locations tab assembly buttons count:', locationAssemblyButtons.length);
  if (locationAssemblyButtons.length > 0) {
    throw new Error(`Expected 0 assembly buttons on locations tab, found ${locationAssemblyButtons.length}`);
  }
  console.log('✔ Assembly mode button is absent on locations tab');

  // Return to merchants tab
  const merchantsTabBtn = await page.$('.tab-button[data-tab="merchants"]');
  if (merchantsTabBtn) await merchantsTabBtn.click();
  await page.waitForTimeout(400);

  const merchantAssemblyButtons = await page.$$('.card-merchants .btn-toggle-assembly-mode');
  console.log('Merchants tab assembly buttons count:', merchantAssemblyButtons.length);
  if (merchantAssemblyButtons.length === 0) {
    throw new Error('Expected assembly buttons to be present on merchants tab!');
  }
  console.log('✔ Assembly mode button is present only on merchants tab');

  await browser.close();
  console.log('ALL VERIFICATIONS PASSED SUCCESSFULLY! 🎉');
}

verify().catch(err => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
