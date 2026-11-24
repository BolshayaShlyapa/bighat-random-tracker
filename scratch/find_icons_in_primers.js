import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's test matching several known icons against primer, primer2, primer3:
const matches = await page.evaluate(async () => {
  // Let's load an icon
  // In primer.png, let's look for any repeated rectangular cell patterns
  function findGridCells(id) {
    const img = document.getElementById(id);
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;

    // Find horizontal bands
    return { w: c.width, h: c.height };
  }
  return {
    p1: findGridCells('primer'),
    p2: findGridCells('primer2'),
    p3: findGridCells('primer3')
  };
});
console.log('Matches:', matches);

await browser.close();
