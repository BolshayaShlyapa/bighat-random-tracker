const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto('http://localhost:3000');
  await page.waitForTimeout(500);

  // Click ЗАКРЫТЬ
  const closeBtn = page.getByRole('button', { name: 'ЗАКРЫТЬ' });
  if (await closeBtn.count() > 0) {
    await closeBtn.click();
  }
  await page.waitForTimeout(500);

  const el = page.locator('.merchant-status-indicators').first();
  await el.screenshot({ path: 'test_card_status.png' });
  await browser.close();
})();
