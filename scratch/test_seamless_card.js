import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const testRes = await page.evaluate(async () => {
  const cell = document.getElementById('cell');
  const pedestal = document.getElementById('pedestal');
  const c = document.createElement('canvas');
  c.width = 144; c.height = 168;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#151412'; ctx.fillRect(0, 0, 144, 168);

  const scale = 132 / cell.height;
  const targetW = cell.height; // 105 in native coords -> 132 in canvas coords
  const half = Math.floor(targetW / 2); // 52
  const overlap = 20;

  // Offscreen canvas for native scale blending
  const tileC = document.createElement('canvas');
  tileC.width = targetW; tileC.height = cell.height;
  const tctx = tileC.getContext('2d');

  // Draw left part (from 0 to half + overlap = 72)
  tctx.drawImage(cell, 0, 0, half + overlap, cell.height, 0, 0, half + overlap, cell.height);

  // Draw right part with gradient mask
  const rightC = document.createElement('canvas');
  rightC.width = half + overlap; rightC.height = cell.height;
  const rctx = rightC.getContext('2d');
  const rightSX = cell.width - (half + overlap);
  rctx.drawImage(cell, rightSX, 0, half + overlap, cell.height, 0, 0, half + overlap, cell.height);

  // Mask right part so it fades in over the overlap region (width = overlap * 2 = 40)
  const maskC = document.createElement('canvas');
  maskC.width = half + overlap; maskC.height = cell.height;
  const mctx = maskC.getContext('2d');
  const grad = mctx.createLinearGradient(0, 0, overlap * 2, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,1)');
  mctx.fillStyle = grad;
  mctx.fillRect(0, 0, overlap * 2, cell.height);
  mctx.fillStyle = 'rgba(0,0,0,1)';
  mctx.fillRect(overlap * 2, 0, (half + overlap) - overlap * 2, cell.height);

  rctx.globalCompositeOperation = 'destination-in';
  rctx.drawImage(maskC, 0, 0);

  // Draw right part onto tileC at dx = targetW - (half + overlap)
  tctx.drawImage(rightC, targetW - (half + overlap), 0);

  // Draw blended tile onto main canvas
  ctx.save(); ctx.translate(6, 1); ctx.scale(scale, scale);
  ctx.drawImage(tileC, 0, 0);
  ctx.restore();

  // Draw pedestal
  ctx.drawImage(pedestal, 21, 87, 102, 46);

  // Check seam smoothness: check diff between columns in tileC
  const d = tctx.getImageData(0, 0, targetW, cell.height).data;
  let maxDiff = 0, avgDiff = 0, count = 0;
  for (let x = 1; x < targetW - 1; x++) {
    for (let y = 10; y < cell.height - 10; y++) {
      const i1 = (y * targetW + (x - 1)) * 4;
      const i2 = (y * targetW + x) * 4;
      const diff = Math.abs(d[i1] - d[i2]) + Math.abs(d[i1+1] - d[i2+1]) + Math.abs(d[i1+2] - d[i2+2]);
      if (diff > maxDiff) maxDiff = diff;
      avgDiff += diff;
      count++;
    }
  }

  return { maxDiff, avgDiff: avgDiff / count, preview: c.toDataURL().replace(/^data:image\/png;base64,/, '') };
});

console.log('Smooth seamless tile stats:', { maxDiff: testRes.maxDiff, avgDiff: testRes.avgDiff });
fs.writeFileSync('scratch/seamless_tile.png', Buffer.from(testRes.preview, 'base64'));

await browser.close();
