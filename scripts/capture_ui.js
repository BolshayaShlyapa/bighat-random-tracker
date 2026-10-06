import { chromium } from '@playwright/test';

async function capture() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto('http://localhost:3000');
  const closeBtn = await page.$('.btn-close-help');
  if (closeBtn) await closeBtn.click();
  await page.waitForTimeout(300);

  // Click "Новый забег" to open modal
  await page.click('#btn-new-run');
  await page.waitForTimeout(400);

  await page.screenshot({ path: 'confirm_modal_check.png' });
  await browser.close();
  console.log('SCREENSHOT_CONFIRM_MODAL_OK');
}

capture();
