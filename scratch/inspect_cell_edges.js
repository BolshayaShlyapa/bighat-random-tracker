import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const edges = await page.evaluate(async () => {
  const cell = document.getElementById('cell');
  const c = document.createElement('canvas');
  c.width = cell.naturalWidth; c.height = cell.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(cell, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's inspect left 15 columns and right 15 columns:
  // Is there a decorative border?
  const leftCols = [], rightCols = [];
  for (let x = 0; x < 15; x++) {
    let sum = 0, count = 0;
    for (let y = 0; y < c.height; y++) {
      const idx = (y * c.width + x) * 4;
      sum += (d[idx] + d[idx+1] + d[idx+2]) / 3;
      count++;
    }
    leftCols.push(Math.round(sum / count));
  }
  for (let x = c.width - 15; x < c.width; x++) {
    let sum = 0, count = 0;
    for (let y = 0; y < c.height; y++) {
      const idx = (y * c.width + x) * 4;
      sum += (d[idx] + d[idx+1] + d[idx+2]) / 3;
      count++;
    }
    rightCols.push(Math.round(sum / count));
  }
  return { leftCols, rightCols };
});

console.log('Left cols (0..14):', edges.leftCols);
console.log('Right cols (w-15..w-1):', edges.rightCols);

await browser.close();
