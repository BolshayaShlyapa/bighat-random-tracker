const { chromium } = require('playwright');
const assert = require('assert');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Close startup guide modal if open
  const guideClose = await page.$('.btn-close-help');
  if (guideClose && await guideClose.isVisible()) {
    await guideClose.click();
    await page.waitForTimeout(300);
  }

  // Check first card's + tag button
  const addTagBtn = await page.$('.btn-add-tag');
  if (!addTagBtn) throw new Error('No .btn-add-tag found!');

  await addTagBtn.click();
  await page.waitForTimeout(200);

  // Take screenshot with dropdown open showing presets with new descriptions
  await page.screenshot({ path: 'dropdown_new_descriptions.png' });

  // Check preset count
  const presetItems = await page.$$('#tag-quick-list .tag-quick-item');
  console.log('Preset items in dropdown:', presetItems.length);
  assert.strictEqual(presetItems.length, 27, 'Should display all 27 preset tags');

  // Verify first item texts
  const firstItemName = await page.$eval('#tag-quick-list .tag-quick-item:first-child .tag-quick-item-name', el => el.textContent.trim());
  const firstItemHint = await page.$eval('#tag-quick-list .tag-quick-item:first-child .tag-quick-item-hint', el => el.textContent.trim());
  console.log('First item:', firstItemName, '| Hint:', firstItemHint);
  assert.strictEqual(firstItemName, 'Кольцо');
  assert.strictEqual(firstItemHint, 'Бафф или эффекты');

  // Verify second item (Kolco_na_uron)
  const secondItemName = await page.$eval('#tag-quick-list .tag-quick-item:nth-child(2) .tag-quick-item-name', el => el.textContent.trim());
  const secondItemHint = await page.$eval('#tag-quick-list .tag-quick-item:nth-child(2) .tag-quick-item-hint', el => el.textContent.trim());
  console.log('Second item:', secondItemName, '| Hint:', secondItemHint);
  assert.strictEqual(secondItemName, 'Кольцо');
  assert.strictEqual(secondItemHint, 'Дополнительный Урон');

  // Click second item (Кольцо: Дополнительный Урон)
  await presetItems[1].click();
  await page.waitForTimeout(300);

  // Check tag pill on card
  const pillName = await page.$eval('.tracker-card .tag-pill .tag-pill-label', el => el.textContent.trim());
  const pillTitle = await page.$eval('.tracker-card .tag-pill', el => el.getAttribute('aria-label'));
  console.log('Card pill name:', pillName, '| Title tooltip:', pillTitle);
  assert.strictEqual(pillName, 'Кольцо');
  assert.strictEqual(pillTitle, 'Кольцо - Дополнительный Урон');

  // Open dropdown again and check filtering by hint (e.g. 'пиромантии')
  const addTagBtnAgain = await page.$('.btn-add-tag');
  await addTagBtnAgain.click();
  await page.waitForTimeout(200);

  await page.type('#tag-quick-input', 'пиромантии');
  await page.waitForTimeout(100);

  const filteredItemName = await page.$eval('#tag-quick-list .tag-quick-item .tag-quick-item-name', el => el.textContent.trim());
  const filteredItemHint = await page.$eval('#tag-quick-list .tag-quick-item .tag-quick-item-hint', el => el.textContent.trim());
  console.log('Filtered by description "пиромантии":', filteredItemName, '| Hint:', filteredItemHint);
  assert.strictEqual(filteredItemName, 'Огненное семя');
  assert.strictEqual(filteredItemHint, 'Для перчатки пиромантии');

  await page.screenshot({ path: 'dropdown_filtered_hint.png' });

  await browser.close();
  console.log('ALL TESTS PASSED WITH 100% SUCCESS!');
})().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
