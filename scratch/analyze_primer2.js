import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const analysis = await page.evaluate(async () => {
  // Let's analyze primer2.png (668x195):
  // Let's find out how many rows and columns of items it has!
  const img = document.getElementById('primer2');
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's look at the colors along vertical slices
  // In DS2 shop:
  // Is it a horizontal row of items?
  // Let's check how many items are in primer2.png
  return { w: c.width, h: c.height };
});
console.log('Primer2:', analysis);
await browser.close();
