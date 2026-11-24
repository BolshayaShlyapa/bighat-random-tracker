import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const blendTest = await page.evaluate(async () => {
  const cell = document.getElementById('cell');
  const c = document.createElement('canvas');
  c.width = 144; c.height = 168;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#151412'; ctx.fillRect(0, 0, 144, 168);

  const targetW = 132, targetH = 132;
  const targetX = 6, targetY = 2;

  // Let's create a seamless blend:
  // Render left side into offscreen canvas 1
  const c1 = document.createElement('canvas');
  c1.width = targetW; c1.height = targetH;
  const ctx1 = c1.getContext('2d');
  // draw left portion at native scale
  ctx1.drawImage(cell, 0, 0, cell.height, cell.height, 0, 0, targetW, targetH);

  // Render right side into offscreen canvas 2
  const c2 = document.createElement('canvas');
  c2.width = targetW; c2.height = targetH;
  const ctx2 = c2.getContext('2d');
  ctx2.drawImage(cell, cell.width - cell.height, 0, cell.height, cell.height, 0, 0, targetW, targetH);

  // Create gradient mask on c2 so it blends smoothly from x=30 to x=targetW-30
  const mask = document.createElement('canvas');
  mask.width = targetW; mask.height = targetH;
  const mctx = mask.getContext('2d');
  const grad = mctx.createLinearGradient(targetW * 0.25, 0, targetW * 0.75, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,1)');
  mctx.fillStyle = grad;
  mctx.fillRect(0, 0, targetW, targetH);

  ctx2.globalCompositeOperation = 'destination-in';
  ctx2.drawImage(mask, 0, 0);

  // Now combine c1 and c2 onto ctx
  ctx.drawImage(c1, targetX, targetY);
  ctx.drawImage(c2, targetX, targetY);

  // Now check gradient across columns: max step diff between adjacent columns
  const d = ctx.getImageData(0, 0, 144, 168).data;
  let maxColDiff = 0, avgColDiff = 0, count = 0;
  for (let x = targetX + 1; x < targetX + targetW - 1; x++) {
    for (let y = targetY + 10; y < targetY + targetH - 10; y++) {
      const i1 = (y * 144 + (x - 1)) * 4;
      const i2 = (y * 144 + x) * 4;
      const diff = Math.abs(d[i1] - d[i2]) + Math.abs(d[i1+1] - d[i2+1]) + Math.abs(d[i1+2] - d[i2+2]);
      if (diff > maxColDiff) maxColDiff = diff;
      avgColDiff += diff;
      count++;
    }
  }

  return { maxColDiff, avgColDiff: avgColDiff / count };
});

console.log('Smooth blended cell check:', blendTest);

await browser.close();
