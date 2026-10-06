const { chromium } = require('playwright');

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

  // Take screenshot with dropdown open showing presets
  await page.screenshot({ path: 'dropdown_open_all.png' });

  // Filter with 'ор'
  await page.type('#tag-quick-input', 'ор');
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'dropdown_open_filtered.png' });

  // Clear and type 'Кольцо'
  await page.fill('#tag-quick-input', '');
  await page.type('#tag-quick-input', 'Кольцо');
  await page.waitForTimeout(100);

  const filteredItems = await page.$$('#tag-quick-list .tag-quick-item');
  console.log('Filtered items for Кольцо:', filteredItems.length);

  // Click first Кольцо
  await filteredItems[0].click();
  await page.waitForTimeout(300);

  // Open dropdown again and add custom tag with Enter
  const addTagBtnAgain = await page.$('.btn-add-tag');
  await addTagBtnAgain.click();
  await page.waitForTimeout(200);
  await page.type('#tag-quick-input', 'Флакон Слезы');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);

  // Take screenshot of card with tags
  await page.screenshot({ path: 'test_tags_result.png' });
  console.log('Verification screenshots saved successfully.');

  await browser.close();
  console.log('ALL VERIFICATION STEPS COMPLETED!');
})().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
