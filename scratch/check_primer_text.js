import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const primerAnalysis = await page.evaluate(async () => {
  // Let's find out what primer.png shows:
  // Is it a shop screen?
  // Let's check the text or item icons in primer.png (1471x554)
  const p1 = document.getElementById('primer');
  const c = document.createElement('canvas');
  c.width = p1.naturalWidth; c.height = p1.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p1, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's inspect primer3.png (2337x1148)
  const p3 = document.getElementById('primer3');
  const c3 = document.createElement('canvas');
  c3.width = p3.naturalWidth; c3.height = p3.naturalHeight;
  const ctx3 = c3.getContext('2d');
  ctx3.drawImage(p3, 0, 0);

  return {
    p1: { w: c.width, h: c.height },
    p3: { w: c3.width, h: c3.height }
  };
});
console.log('Primers:', primerAnalysis);

await browser.close();
