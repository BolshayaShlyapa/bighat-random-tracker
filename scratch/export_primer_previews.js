import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's inspect primer, primer2, primer3 by taking full or scaled screenshots or describing what's in them
const info = await page.evaluate(async () => {
  function describeImage(id) {
    const img = document.getElementById(id);
    const c = document.createElement('canvas');
    // Sample a small version e.g. 100x100
    c.width = 100; c.height = 100;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, 100, 100);
    return { id, naturalW: img.naturalWidth, naturalH: img.naturalHeight };
  }
  return [describeImage('primer'), describeImage('primer2'), describeImage('primer3')];
});
console.log('Primers:', info);

// Save downscaled versions (e.g. max width 600) to scratch so we can inspect their visual structure
for (const p of ['primer', 'primer2', 'primer3']) {
  const data = await page.evaluate(async (id) => {
    const img = document.getElementById(id);
    const c = document.createElement('canvas');
    const scale = Math.min(1, 800 / img.naturalWidth);
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL().replace(/^data:image\/png;base64,/, '');
  }, p);
  fs.writeFileSync(`scratch/preview_${p}.png`, Buffer.from(data, 'base64'));
}
console.log('Saved downscaled previews to scratch/');

await browser.close();
