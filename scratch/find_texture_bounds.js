import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const bounds = await page.evaluate(async () => {
  const ui2 = document.getElementById('ui2');
  const c = document.createElement('canvas');
  c.width = ui2.naturalWidth; c.height = ui2.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(ui2, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's trace from x=120, y=690
  // Find where alpha drops to 0 or where boundaries are
  // Let's scan along x from 100 to 1024 at y=720
  const alphaRow = [];
  for (let x = 100; x < 1024; x++) {
    alphaRow.push({ x, a: d[(720 * c.width + x) * 4 + 3] });
  }

  // Let's scan along y from 600 to 1024 at x=200
  const alphaCol = [];
  for (let y = 600; y < 1024; y++) {
    alphaCol.push({ y, a: d[(y * c.width + 200) * 4 + 3] });
  }

  return {
    alphaRowSample: alphaRow.filter((_, i) => i % 20 === 0),
    alphaColSample: alphaCol.filter((_, i) => i % 20 === 0),
    // Where does row alpha drop below 10?
    rowEnd: alphaRow.find(p => p.x > 120 && p.a < 10),
    // Where does col alpha drop below 10?
    colEnd: alphaCol.find(p => p.y > 690 && p.a < 10)
  };
});

console.log('Texture actual bounds:', bounds);

await browser.close();
