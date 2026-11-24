import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const cellAnalysis = await page.evaluate(async () => {
  const cell = document.getElementById('cell');
  const c = document.createElement('canvas');
  c.width = cell.naturalWidth; c.height = cell.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(cell, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's inspect the borders and corners of cell.png (186 x 105):
  // What are the top, bottom, left, right borders?
  // Let's check average luminance along rows and cols
  const rowLum = [], colLum = [];
  for (let y = 0; y < c.height; y++) {
    let sum = 0, count = 0;
    for (let x = 0; x < c.width; x++) {
      const idx = (y * c.width + x) * 4;
      if (d[idx + 3] > 10) {
        sum += (d[idx] + d[idx+1] + d[idx+2]) / 3;
        count++;
      }
    }
    rowLum.push(count ? Math.round(sum / count) : 0);
  }
  for (let x = 0; x < c.width; x++) {
    let sum = 0, count = 0;
    for (let y = 0; y < c.height; y++) {
      const idx = (y * c.width + x) * 4;
      if (d[idx + 3] > 10) {
        sum += (d[idx] + d[idx+1] + d[idx+2]) / 3;
        count++;
      }
    }
    colLum.push(count ? Math.round(sum / count) : 0);
  }
  return { w: c.width, h: c.height, rowLum, colLum };
});

console.log('Cell colLum samples:', cellAnalysis.colLum.filter((_, i) => i % 10 === 0));
console.log('Cell rowLum samples:', cellAnalysis.rowLum.filter((_, i) => i % 5 === 0));

await browser.close();
