import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const cellInfo = await page.evaluate(async () => {
  const cell = document.getElementById('cell');
  const c = document.createElement('canvas');
  c.width = cell.naturalWidth; c.height = cell.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(cell, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's inspect alpha and borders of cell.png
  // Check opacity of top row, bottom row, left col, right col
  const topAlpha = [], bottomAlpha = [], leftAlpha = [], rightAlpha = [];
  for (let x = 0; x < c.width; x++) {
    topAlpha.push(d[(0 * c.width + x) * 4 + 3]);
    bottomAlpha.push(d[((c.height - 1) * c.width + x) * 4 + 3]);
  }
  for (let y = 0; y < c.height; y++) {
    leftAlpha.push(d[(y * c.width + 0) * 4 + 3]);
    rightAlpha.push(d[(y * c.width + (c.width - 1)) * 4 + 3]);
  }

  // Let's check vertical slices across x = 0, 5, 10, 20, 50, 93, 150, 180, 185
  return {
    w: c.width, h: c.height,
    leftAlphaSample: leftAlpha.filter((_, i) => i % 10 === 0),
    rightAlphaSample: rightAlpha.filter((_, i) => i % 10 === 0),
    topAlphaSample: topAlpha.filter((_, i) => i % 15 === 0),
    bottomAlphaSample: bottomAlpha.filter((_, i) => i % 15 === 0)
  };
});

console.log('cellInfo:', cellInfo);

// Also let's inspect pedestal.png
const pedInfo = await page.evaluate(async () => {
  const ped = document.getElementById('pedestal');
  const c = document.createElement('canvas');
  c.width = ped.naturalWidth; c.height = ped.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(ped, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  return { w: c.width, h: c.height };
});
console.log('pedInfo:', pedInfo);

await browser.close();
