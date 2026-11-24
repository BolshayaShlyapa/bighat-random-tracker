import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's inspect ui2.png around (15, 554, 1008, 470)
const ui2Inspect = await page.evaluate(async () => {
  const ui2 = document.getElementById('ui2');
  const c = document.createElement('canvas');
  c.width = ui2.naturalWidth; c.height = ui2.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(ui2, 0, 0);

  // Let's find what is around 119, 687
  // What are the dimensions of the element at 119, 687?
  // Let's trace transparency/borders around (119, 687)
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  
  // Let's check row 686 (just above), row 793 (just below), col 118 (just left), col 306 (just right)
  return {
    aboveAlpha: d[(686 * c.width + 150) * 4 + 3],
    belowAlpha: d[(793 * c.width + 150) * 4 + 3],
    leftAlpha: d[(700 * c.width + 118) * 4 + 3],
    rightAlpha: d[(700 * c.width + 306) * 4 + 3]
  };
});

console.log('ui2 element boundary check:', ui2Inspect);

// What else is in region { x: 38, y: 15, w: 986, h: 529 }?
// Let's crop it and save downscaled to see what it is
const topCrop = await page.evaluate(async () => {
  const ui2 = document.getElementById('ui2');
  const c = document.createElement('canvas');
  c.width = 493; c.height = 265;
  const ctx = c.getContext('2d');
  ctx.drawImage(ui2, 38, 15, 986, 529, 0, 0, 493, 265);
  return c.toDataURL().replace(/^data:image\/png;base64,/, '');
});
fs.writeFileSync('scratch/ui2_top_region.png', Buffer.from(topCrop, 'base64'));

// What is in the rest of the bottom region?
const botCrop = await page.evaluate(async () => {
  const ui2 = document.getElementById('ui2');
  const c = document.createElement('canvas');
  c.width = 504; c.height = 235;
  const ctx = c.getContext('2d');
  ctx.drawImage(ui2, 15, 554, 1008, 470, 0, 0, 504, 235);
  return c.toDataURL().replace(/^data:image\/png;base64,/, '');
});
fs.writeFileSync('scratch/ui2_bottom_region.png', Buffer.from(botCrop, 'base64'));

console.log('Saved ui2 top and bottom regions to scratch/');

await browser.close();
