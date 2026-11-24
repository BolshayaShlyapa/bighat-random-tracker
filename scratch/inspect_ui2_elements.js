import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const elements = await page.evaluate(async () => {
  const ui2 = document.getElementById('ui2');
  const c = document.createElement('canvas');
  c.width = ui2.naturalWidth; c.height = ui2.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(ui2, 0, 0);

  function crop(x, y, w, h) {
    const cc = document.createElement('canvas');
    cc.width = w; cc.height = h;
    cc.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h);
    return cc.toDataURL().replace(/^data:image\/png;base64,/, '');
  }

  return {
    elem1: crop(110, 680, 205, 125), // The element Codex took cell.png from
    elem2: crop(315, 680, 165, 125), // Element next to it
    strip1: crop(0, 550, 1024, 130), // Strip above it
    strip2: crop(0, 800, 1024, 224)  // Strip below it
  };
});

for (const [k, v] of Object.entries(elements)) {
  fs.writeFileSync(`scratch/${k}.png`, Buffer.from(v, 'base64'));
}
console.log('Saved elements from ui2 to scratch/');

await browser.close();
