import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's search for any Icon from Icons_ds2 in primer3 or primer!
// We know primer3 is a Dark Souls 2 screenshot!
// Let's check the size and content of primer3.
const p3Details = await page.evaluate(async () => {
  const p3 = document.getElementById('primer3');
  const c = document.createElement('canvas');
  c.width = p3.naturalWidth; c.height = p3.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p3, 0, 0);

  // Let's sample colors in a grid across 2337x1148
  // e.g. at intervals of 100px
  const grid = [];
  for (let y = 50; y < c.height; y += 100) {
    const row = [];
    for (let x = 50; x < c.width; x += 100) {
      const d = ctx.getImageData(x, y, 1, 1).data;
      row.push(`rgb(${d[0]},${d[1]},${d[2]})`);
    }
    grid.push(row);
  }
  return { w: c.width, h: c.height, gridSample: grid[2] };
});

console.log('p3Details:', p3Details);

await browser.close();
