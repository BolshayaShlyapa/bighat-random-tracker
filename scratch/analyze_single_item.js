import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
const html = `<!DOCTYPE html><html><body><img id="img" src="../scratch/primer2_single_item.png"></body></html>`;
import fs from 'fs';
fs.writeFileSync('scratch/view_single_item.html', html);
await page.goto('file://' + path.resolve('scratch/view_single_item.html').replace(/\\/g, '/'));

const details = await page.evaluate(async () => {
  const img = document.getElementById('img');
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's find:
  // 1. Where is the item icon?
  // 2. Where is the pedestal?
  // 3. Where is quantity?
  // 4. Where is the soul price?
  // Let's check text / numbers
  return { w: c.width, h: c.height };
});

console.log('Single item details:', details);

// Let's find brightness map of this single item: 16x20 blocks
const map = await page.evaluate(async () => {
  const img = document.getElementById('img');
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  const rows = [];
  const bw = c.width / 20;
  const bh = c.height / 25;
  for (let r = 0; r < 25; r++) {
    let line = '';
    for (let col = 0; col < 20; col++) {
      let b = 0, count = 0;
      for (let y = Math.floor(r * bh); y < Math.floor((r + 1) * bh); y++) {
        for (let x = Math.floor(col * bw); x < Math.floor((col + 1) * bw); x++) {
          const idx = (y * c.width + x) * 4;
          b += (d[idx] + d[idx+1] + d[idx+2]) / 3;
          count++;
        }
      }
      const val = b / count;
      line += val < 15 ? ' ' : val < 35 ? '.' : val < 60 ? '-' : val < 100 ? '+' : val < 150 ? '=' : '#';
    }
    rows.push(line);
  }
  return rows.join('\n');
});

console.log('Single item ASCII map:\n' + map);

await browser.close();
