import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const p2Map = await page.evaluate(async () => {
  const p2 = document.getElementById('primer2');
  const c = document.createElement('canvas');
  c.width = p2.naturalWidth; c.height = p2.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p2, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's create an ASCII map of 40 columns by 20 rows
  const ascii = [];
  const cellW = c.width / 50;
  const cellH = c.height / 25;
  for (let r = 0; r < 25; r++) {
    let row = '';
    for (let col = 0; col < 50; col++) {
      let brightness = 0;
      let count = 0;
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

console.log('Primer2 ASCII map:\n' + p2Map);

await browser.close();
