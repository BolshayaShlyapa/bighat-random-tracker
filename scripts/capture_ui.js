import { chromium } from '@playwright/test';

async function capture() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto('http://localhost:3000');
  const closeBtn = await page.$('.btn-close-help');
  if (closeBtn) await closeBtn.click();
  await page.waitForTimeout(300);

  // 1. Screenshot clean header
  await page.screenshot({ path: 'clean_header.png' });

  // 2. Open Settings modal and screenshot
  await page.click('#btn-settings');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'settings_modal_scale.png' });

  await browser.close();
  console.log('CAPTURES_DONE');
}

capture();
