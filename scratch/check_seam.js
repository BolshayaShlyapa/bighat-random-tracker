import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const seamCheck = await page.evaluate(async () => {
  // Let's load cell.png
  const cell = document.getElementById('cell');
  const c = document.createElement('canvas');
  c.width = 144; c.height = 168;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#151412'; ctx.fillRect(0, 0, 144, 168);

  const scale = 132 / cell.height, center = cell.height - 16;
  ctx.save(); ctx.translate(6, 1); ctx.scale(scale, scale);
  ctx.drawImage(cell, 0, 0, 8, cell.height, 0, 0, 8, cell.height);
  ctx.drawImage(cell, 8, 0, center, cell.height, 8, 0, center, cell.height);
  ctx.drawImage(cell, cell.width - 8, 0, 8, cell.height, 8 + center, 0, 8, cell.height);
  ctx.restore();

  // Check seam at x = Math.round(6 + (8 + center) * scale)
  const seamX = Math.round(6 + (8 + center) * scale);
  const d = ctx.getImageData(0, 0, 144, 168).data;
  
  // Inspect the column just before and after seam
  const diffs = [];
  for (let y = 10; y < 130; y++) {
    const idx1 = (y * 144 + (seamX - 1)) * 4;
    const idx2 = (y * 144 + seamX) * 4;
    const diff = Math.abs(d[idx1] - d[idx2]) + Math.abs(d[idx1+1] - d[idx2+1]) + Math.abs(d[idx1+2] - d[idx2+2]);
    diffs.push(diff);
  }
  return { seamX, avgDiff: diffs.reduce((a,b)=>a+b,0) / diffs.length, maxDiff: Math.max(...diffs) };
});

console.log('Seam check:', seamCheck);

await browser.close();
