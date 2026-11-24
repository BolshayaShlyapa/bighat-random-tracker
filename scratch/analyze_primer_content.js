import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const analysis = await page.evaluate(async () => {
  function getStats(id) {
    const img = document.getElementById(id);
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    return { w: c.width, h: c.height };
  }
  return {
    p1: getStats('primer'),
    p2: getStats('primer2'),
    p3: getStats('primer3')
  };
});
console.log('Stats:', analysis);

// Save crops of primer.png and primer3.png
const crops = await page.evaluate(async () => {
  function crop(id, x, y, w, h) {
    const img = document.getElementById(id);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
    return c.toDataURL().replace(/^data:image\/png;base64,/, '');
  }
  return {
    p1: crop('primer', 0, 0, 800, 554),
    p3: crop('primer3', 0, 0, 1000, 700),
  };
});
fs.writeFileSync('scratch/crop_p1.png', Buffer.from(crops.p1, 'base64'));
fs.writeFileSync('scratch/crop_p3.png', Buffer.from(crops.p3, 'base64'));

await browser.close();
