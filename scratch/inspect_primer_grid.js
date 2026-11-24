import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const pInfo = await page.evaluate(async () => {
  // Let's examine primer.png (1471x554)
  // Where is the merchant inventory?
  // Let's inspect the pixels in primer.png
  const p1 = document.getElementById('primer');
  const c = document.createElement('canvas');
  c.width = p1.naturalWidth; c.height = p1.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p1, 0, 0);

  // In primer.png, let's find the grid of items:
  // How many items are visible? Where are they?
  // Let's scan along x and y to find the bounding box of the inventory grid.
  return { w: c.width, h: c.height };
});
console.log('pInfo:', pInfo);

await browser.close();
