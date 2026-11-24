import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const rows = await page.evaluate(async () => {
  const cell = document.getElementById('cell');
  const c = document.createElement('canvas');
  c.width = cell.naturalWidth; c.height = cell.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(cell, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  const topRows = [], botRows = [];
  for (let y = 0; y < 10; y++) {
    let sum = 0, count = 0;
    for (let x = 0; x < c.width; x++) {
      const idx = (y * c.width + x) * 4;
      sum += (d[idx] + d[idx+1] + d[idx+2]) / 3;
      count++;
    }
    topRows.push(Math.round(sum / count));
  }
  for (let y = c.height - 10; y < c.height; y++) {
    let sum = 0, count = 0;
    for (let x = 0; x < c.width; x++) {
      const idx = (y * c.width + x) * 4;
      sum += (d[idx] + d[idx+1] + d[idx+2]) / 3;
      count++;
    }
    botRows.push(Math.round(sum / count));
  }
  return { topRows, botRows };
});

console.log('Top rows (0..9):', rows.topRows);
console.log('Bot rows (h-10..h-1):', rows.botRows);

await browser.close();
