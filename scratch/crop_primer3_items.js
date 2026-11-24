import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const crop = await page.evaluate(async () => {
  const p3 = document.getElementById('primer3');
  const c = document.createElement('canvas');
  c.width = 1100; c.height = 400;
  const ctx = c.getContext('2d');
  ctx.drawImage(p3, 50, 50, 1100, 400, 0, 0, 1100, 400);
  return c.toDataURL().replace(/^data:image\/png;base64,/, '');
});
fs.writeFileSync('scratch/primer3_items.png', Buffer.from(crop, 'base64'));
console.log('Saved primer3_items.png');

await browser.close();
