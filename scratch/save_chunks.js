import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const p1Slices = await page.evaluate(async () => {
  const p1 = document.getElementById('primer');
  const c = document.createElement('canvas');
  c.width = p1.naturalWidth; c.height = p1.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p1, 0, 0);

  // In primer.png, let's look for item icons or text
  // Let's find rows with items
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  return { w: c.width, h: c.height };
});

// Let's save chunks of primer and primer2 to disk
const chunks = await page.evaluate(async () => {
  function crop(id, x, y, w, h) {
    const img = document.getElementById(id);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
    return c.toDataURL().replace(/^data:image\/png;base64,/, '');
  }
  return {
    p2_1: crop('primer2', 0, 0, 160, 195),
    p2_2: crop('primer2', 160, 0, 325, 195),
    p2_3: crop('primer2', 485, 0, 183, 195),
    p1_left: crop('primer', 0, 0, 600, 554),
    p1_right: crop('primer', 600, 0, 871, 554),
  };
});

for (const [k, v] of Object.entries(chunks)) {
  fs.writeFileSync(`scratch/${k}.png`, Buffer.from(v, 'base64'));
}
console.log('Saved chunks to scratch/');

await browser.close();
