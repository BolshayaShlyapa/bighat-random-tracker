import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const p2Details = await page.evaluate(async () => {
  const img = document.getElementById('primer2');
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const idata = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's sample colors across the width at middle height (e.g. y = 50, 100, 150)
  // Or find cell borders
  return { w: c.width, h: c.height };
});

console.log('p2Details:', p2Details);

// Let's find where cells and text are in primer2
const p2Grid = await page.evaluate(async () => {
  const img = document.getElementById('primer2');
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const idata = ctx.getImageData(0, 0, c.width, c.height).data;

  // Find column brightness profile
  const colBright = [];
  for (let x = 0; x < c.width; x++) {
    let sum = 0;
    for (let y = 0; y < c.height; y++) {
      const idx = (y * c.width + x) * 4;
      sum += (idata[idx] + idata[idx+1] + idata[idx+2]) / 3;
    }
    colBright.push(Math.round(sum / c.height));
  }
  
  const rowBright = [];
  for (let y = 0; y < c.height; y++) {
    let sum = 0;
    for (let x = 0; x < c.width; x++) {
      const idx = (y * c.width + x) * 4;
      sum += (idata[idx] + idata[idx+1] + idata[idx+2]) / 3;
    }
    rowBright.push(Math.round(sum / c.width));
  }

  return { colBright: colBright.filter((_, i) => i % 10 === 0), rowBright: rowBright.filter((_, i) => i % 5 === 0) };
});

console.log('p2Grid brightness profiles:', p2Grid);

await browser.close();
