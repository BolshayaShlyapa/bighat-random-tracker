import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({
  args: ['--disable-web-security']
});
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's inspect where cell and pedestal were extracted from, or what is in ui1 / ui2
const analysis = await page.evaluate(async () => {
  function getNonEmptyRegions(id) {
    const img = document.getElementById(id);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const idata = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = idata.data;
    
    // Find rows and cols that have content
    const rowHasAlpha = new Array(canvas.height).fill(false);
    const colHasAlpha = new Array(canvas.width).fill(false);
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        if (d[(y * canvas.width + x) * 4 + 3] > 10) {
          rowHasAlpha[y] = true;
          colHasAlpha[x] = true;
        }
      }
    }
    return {
      id,
      w: canvas.width,
      h: canvas.height,
      firstRow: rowHasAlpha.indexOf(true),
      lastRow: rowHasAlpha.lastIndexOf(true),
      firstCol: colHasAlpha.indexOf(true),
      lastCol: colHasAlpha.lastIndexOf(true)
    };
  }
  return {
    ui1: getNonEmptyRegions('ui1'),
    ui2: getNonEmptyRegions('ui2'),
    cell: getNonEmptyRegions('cell'),
    pedestal: getNonEmptyRegions('pedestal')
  };
});
console.log('Analysis:', JSON.stringify(analysis, null, 2));

// Let's also inspect what ui1.png and ui2.png contain by finding features or sub-rectangles
const subregions = await page.evaluate(async () => {
  // Let's take ui1.png and ui2.png, find contiguous bounding boxes of connected components
  function findBBoxes(id) {
    const img = document.getElementById(id);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    
    // Grid of 8x8 blocks, check if block has alpha > 10
    const bw = Math.ceil(canvas.width / 16);
    const bh = Math.ceil(canvas.height / 16);
    const grid = [];
    for (let by = 0; by < bh; by++) {
      let row = '';
      for (let bx = 0; bx < bw; bx++) {
        let has = false;
        for (let y = by * 16; y < Math.min(canvas.height, (by + 1) * 16); y++) {
          for (let x = bx * 16; x < Math.min(canvas.width, (bx + 1) * 16); x++) {
            if (d[(y * canvas.width + x) * 4 + 3] > 10) { has = true; break; }
          }
          if (has) break;
        }
        row += has ? '#' : '.';
      }
      grid.push(row);
    }
    return grid;
  }
  return {
    ui1: findBBoxes('ui1'),
    ui2: findBBoxes('ui2')
  };
});

console.log('UI1 grid (16x16 blocks):');
console.log(subregions.ui1.join('\n'));
console.log('\nUI2 grid (64x64 blocks):');
console.log(subregions.ui2.join('\n'));

await browser.close();
