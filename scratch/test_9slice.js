import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const test9Slice = await page.evaluate(async () => {
  const cell = document.getElementById('cell');
  const c = document.createElement('canvas');
  c.width = 144; c.height = 168;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#151412'; ctx.fillRect(0, 0, 144, 168);

  const L = 16, R = 16;
  const targetW = 132, targetH = 132;
  const targetX = 6, targetY = 2;

  // 3-slice horizontally:
  // Left:
  ctx.drawImage(cell, 0, 0, L, cell.height, targetX, targetY, L, targetH);
  // Center:
  ctx.drawImage(cell, L, 0, cell.width - L - R, cell.height, targetX + L, targetY, targetW - L - R, targetH);
  // Right:
  ctx.drawImage(cell, cell.width - R, 0, R, cell.height, targetX + targetW - R, targetY, R, targetH);

  // Check seam differences across the boundaries
  const d = ctx.getImageData(0, 0, 144, 168).data;
  function measureEdgeDiff(x) {
    let diffs = [];
    for (let y = targetY + 5; y < targetY + targetH - 5; y++) {
      const i1 = (y * 144 + (x - 1)) * 4;
      const i2 = (y * 144 + x) * 4;
      diffs.push(Math.abs(d[i1] - d[i2]) + Math.abs(d[i1+1] - d[i2+1]) + Math.abs(d[i1+2] - d[i2+2]));
    }
    return { avg: diffs.reduce((a,b)=>a+b,0)/diffs.length, max: Math.max(...diffs) };
  }

  return {
    leftSeam: measureEdgeDiff(targetX + L),
    rightSeam: measureEdgeDiff(targetX + targetW - R)
  };
});

console.log('9-slice edge diffs:', test9Slice);

await browser.close();
