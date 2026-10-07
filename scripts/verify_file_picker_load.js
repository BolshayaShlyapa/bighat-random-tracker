const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Close guide
  const g = await page.$('.btn-close-help');
  if (g && await g.isVisible()) await g.click();

  // Reset first
  await page.click('#btn-new-run');
  await page.waitForTimeout(300);
  await page.click('#confirm-btn-ok');
  await page.waitForTimeout(300);

  // Open load modal
  await page.click('#btn-load-run');
  await page.waitForTimeout(300);

  // Find newest save file
  const savesDir = path.join(__dirname, '..', 'saves');
  const files = fs.readdirSync(savesDir).filter(f => f.endsWith('.json'));
  const testFile = path.join(savesDir, files[0]);

  // Upload through file input
  const fileInput = await page.$('#load-run-file-input');
  await fileInput.setInputFiles(testFile);
  await page.waitForTimeout(300);

  // Confirm load
  await page.click('#confirm-btn-ok');
  await page.waitForTimeout(600);

  const restoredSeed = await page.$eval('#seed-items', el => el.value);
  console.log('Restored seed via file input:', restoredSeed);
  if (restoredSeed !== '123456789') throw new Error('File input load failed');
  console.log('File picker load test PASSED');

  await browser.close();
})();
