import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const p2Cell = await page.evaluate(async () => {
  const p2 = document.getElementById('primer2');
  const c = document.createElement('canvas');
  c.width = p2.naturalWidth; c.height = p2.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p2, 0, 0);

  // In primer2.png, let's crop the second item (which was centered around x=240)
  const cellCanvas = document.createElement('canvas');
  cellCanvas.width = 160; cellCanvas.height = 195;
  const cctx = cellCanvas.getContext('2d');
  cctx.drawImage(p2, 160, 0, 160, 195, 0, 0, 160, 195);
  return cellCanvas.toDataURL().replace(/^data:image\/png;base64,/, '');
});

fs.writeFileSync('scratch/primer2_single_item.png', Buffer.from(p2Cell, 'base64'));
console.log('Saved primer2_single_item.png');

await browser.close();
