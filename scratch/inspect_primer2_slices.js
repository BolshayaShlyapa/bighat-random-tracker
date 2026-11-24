import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's check primer2.png (668x195):
// It's 668 wide and 195 tall. Let's slice it into 6 pieces horizontally (about 110px each)
const slices = await page.evaluate(async () => {
  const p2 = document.getElementById('primer2');
  const c = document.createElement('canvas');
  c.width = p2.naturalWidth; c.height = p2.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p2, 0, 0);

  // Let's find vertical lines or divisions in primer2
  const cols = [];
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  for (let x = 0; x < c.width; x++) {
    // Check if column is very dark or very bright
    let sum = 0;
    for (let y = 0; y < c.height; y++) {
      const idx = (y * c.width + x) * 4;
      sum += d[idx] + d[idx+1] + d[idx+2];
    }
    cols.push(Math.round(sum / c.height / 3));
  }
  return { w: c.width, h: c.height, cols };
});

// Let's find local minima in cols (dividers between cells)
const dividers = [];
for (let i = 5; i < slices.cols.length - 5; i++) {
  const v = slices.cols[i];
  if (v < 20 && v <= slices.cols[i-1] && v <= slices.cols[i+1]) {
    dividers.push(i);
  }
}
console.log('Primer2 dividers:', dividers);

await browser.close();
