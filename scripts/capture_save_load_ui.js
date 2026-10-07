const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Close guide
  const g = await page.$('.btn-close-help');
  if (g && await g.isVisible()) await g.click();
  await page.waitForTimeout(200);

  // Take screenshot of header with buttons
  await page.screenshot({ path: 'screenshot_header_buttons.png' });

  // Open load modal
  await page.click('#btn-load-run');
  await page.waitForTimeout(400);

  // Take screenshot of load run modal
  await page.screenshot({ path: 'screenshot_load_run_modal.png' });

  // Close modal and click save run to capture confirmation dialog
  await page.click('#btn-close-load-run');
  await page.waitForTimeout(200);

  await page.click('#btn-save-run');
  await page.waitForTimeout(300);

  await page.screenshot({ path: 'screenshot_save_run_confirmation.png' });

  await browser.close();
  console.log('Screenshots captured successfully.');
})();
