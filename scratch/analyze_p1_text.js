import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const p1Text = await page.evaluate(async () => {
  const p1 = document.getElementById('primer');
  const c = document.createElement('canvas');
  c.width = p1.naturalWidth; c.height = p1.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p1, 0, 0);

  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  // Let's find bright text regions in primer.png
  // Group by vertical bands (every 20px)
  const bands = [];
  for (let y = 0; y < c.height; y += 20) {
    let count = 0;
    for (let x = 0; x < c.width; x++) {
      const idx = (y * c.width + x) * 4;
      if (d[idx] > 180 && d[idx+1] > 180 && d[idx+2] > 180) count++;
    }
    if (count > 10) bands.push({ y, count });
  }
  return bands;
});

console.log('primer bands:', p1Text);

await browser.close();
