import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's inspect primer2.png to see exactly what one item cell looks like in Dark Souls 2:
// In primer2.png (668x195), let's find the item cells.
// We can find where the pedestal appears in primer2 or primer.
const matchPedestal = await page.evaluate(async () => {
  const p2 = document.getElementById('primer2');
  const ped = document.getElementById('pedestal');
  const p2c = document.createElement('canvas');
  p2c.width = p2.naturalWidth; p2c.height = p2.naturalHeight;
  const p2ctx = p2c.getContext('2d'); p2ctx.drawImage(p2, 0, 0);
  const p2data = p2ctx.getImageData(0, 0, p2c.width, p2c.height).data;

  const pedc = document.createElement('canvas');
  pedc.width = ped.naturalWidth; pedc.height = ped.naturalHeight;
  const pedctx = pedc.getContext('2d'); pedctx.drawImage(ped, 0, 0);
  const peddata = pedctx.getImageData(0, 0, pedc.width, pedc.height).data;

  // Search at various scales between 0.3 and 1.5
  const matches = [];
  // Let's search with correlation / difference at native scale
  for (let y = 0; y <= p2c.height - pedc.height; y++) {
    for (let x = 0; x <= p2c.width - pedc.width; x++) {
      let diff = 0, count = 0;
      for (let py = 5; py < pedc.height - 5; py += 4) {
        for (let px = 10; px < pedc.width - 10; px += 4) {
          const pedIdx = (py * pedc.width + px) * 4;
          if (peddata[pedIdx + 3] > 150) {
            const p2Idx = ((y + py) * p2c.width + (x + px)) * 4;
            diff += Math.abs(p2data[p2Idx] - peddata[pedIdx]) +
                    Math.abs(p2data[p2Idx + 1] - peddata[pedIdx + 1]) +
                    Math.abs(p2data[p2Idx + 2] - peddata[pedIdx + 2]);
            count++;
          }
        }
      }
      if (count > 0 && diff / count < 25) {
        matches.push({ x, y, avgDiff: diff / count });
      }
    }
  }
  return matches;
});

console.log('Pedestal matches in primer2:', matchPedestal);

// Now let's crop around one matched pedestal to see the whole cell!
if (matchPedestal.length > 0) {
  const m = matchPedestal[0];
  const cellCrop = await page.evaluate(async (m) => {
    const p2 = document.getElementById('primer2');
    const c = document.createElement('canvas');
    // Crop around pedestal
    c.width = 120; c.height = 160;
    const ctx = c.getContext('2d');
    ctx.drawImage(p2, m.x - 25, m.y - 80, 120, 160, 0, 0, 120, 160);
    return c.toDataURL().replace(/^data:image\/png;base64,/, '');
  }, m);
  fs.writeFileSync('scratch/ds2_real_cell.png', Buffer.from(cellCrop, 'base64'));
  console.log('Saved scratch/ds2_real_cell.png');
}

await browser.close();
