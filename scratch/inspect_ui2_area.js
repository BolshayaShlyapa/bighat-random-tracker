import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const crop = await page.evaluate(async () => {
  const ui2 = document.getElementById('ui2');
  const c = document.createElement('canvas');
  // Crop a wider area around 119, 687: say x from 50 to 500, y from 600 to 850
  c.width = 400; c.height = 200;
  const ctx = c.getContext('2d');
  ctx.drawImage(ui2, 100, 650, 400, 200, 0, 0, 400, 200);
  return c.toDataURL().replace(/^data:image\/png;base64,/, '');
});
fs.writeFileSync('scratch/ui2_cell_area.png', Buffer.from(crop, 'base64'));

// What about other areas of ui2?
// Let's check where the dark background texture or other frames are in ui2!
console.log('Saved scratch/ui2_cell_area.png');

await browser.close();
