import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const p3Crops = await page.evaluate(async () => {
  function crop(id, x, y, w, h) {
    const img = document.getElementById(id);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
    return c.toDataURL().replace(/^data:image\/png;base64,/, '');
  }
  return {
    p3_center: crop('primer3', 400, 200, 800, 600),
    p3_shop: crop('primer3', 100, 100, 600, 800),
  };
});

for (const [k, v] of Object.entries(p3Crops)) {
  fs.writeFileSync(`scratch/${k}.png`, Buffer.from(v, 'base64'));
}
console.log('Saved p3 crops to scratch/');

await browser.close();
