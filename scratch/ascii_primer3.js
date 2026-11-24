import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const p3Map = await page.evaluate(async () => {
  const p3 = document.getElementById('primer3');
  const c = document.createElement('canvas');
  c.width = p3.naturalWidth; c.height = p3.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p3, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // 60 cols by 30 rows
  const ascii = [];
  const cellW = c.width / 60;
  const cellH = c.height / 30;
  for (let r = 0; r < 30; r++) {
    let row = '';
    for (let col = 0; col < 60; col++) {
      let brightness = 0, count = 0;
      for (let y = Math.floor(r * cellH); y < Math.floor((r + 1) * cellH); y++) {
        for (let x = Math.floor(col * cellW); x < Math.floor((col + 1) * cellW); x++) {
          const idx = (y * c.width + x) * 4;
          brightness += (d[idx] + d[idx+1] + d[idx+2]) / 3;
          count++;
        }
      }
      const b = brightness / count;
      row += b < 20 ? '.' : b < 50 ? '-' : b < 100 ? '+' : b < 160 ? '=' : '#';
    }
    ascii.push(row);
  }
  return ascii.join('\n');
});

console.log('Primer 3 ASCII map:\n' + p3Map);

await browser.close();
