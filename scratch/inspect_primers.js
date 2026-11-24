import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's inspect primer images: find cells in primer.png, primer2.png, primer3.png
const results = await page.evaluate(async () => {
  // Let's find template matches of pedestal inside primer.png
  function findTemplateInImage(haystackId, needleId) {
    const haystack = document.getElementById(haystackId);
    const needle = document.getElementById(needleId);
    const hc = document.createElement('canvas');
    hc.width = haystack.naturalWidth; hc.height = haystack.naturalHeight;
    const hctx = hc.getContext('2d'); hctx.drawImage(haystack, 0, 0);
    const hdata = hctx.getImageData(0, 0, hc.width, hc.height).data;

    const nc = document.createElement('canvas');
    nc.width = needle.naturalWidth; nc.height = needle.naturalHeight;
    const nctx = nc.getContext('2d'); nctx.drawImage(needle, 0, 0);
    const ndata = nctx.getImageData(0, 0, nc.width, nc.height).data;

    // Pick 10 sample points in needle that are non-transparent
    const pts = [];
    for (let y = 5; y < nc.height - 5 && pts.length < 15; y += 3) {
      for (let x = 5; x < nc.width - 5 && pts.length < 15; x += 3) {
        const i = (y * nc.width + x) * 4;
        if (ndata[i + 3] > 150) {
          pts.push({ x, y, r: ndata[i], g: ndata[i+1], b: ndata[i+2] });
        }
      }
    }
    return { ptsCount: pts.length, hW: hc.width, hH: hc.height, nW: nc.width, nH: nc.height };
  }
  return {
    primer: findTemplateInImage('primer', 'pedestal'),
    primer2: findTemplateInImage('primer2', 'pedestal'),
    primer3: findTemplateInImage('primer3', 'pedestal')
  };
});
console.log('Results:', results);

// Let's save a crop of primer, primer2, primer3 around typical shop cells to scratch/
const crops = await page.evaluate(async () => {
  function crop(id, x, y, w, h) {
    const img = document.getElementById(id);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
    return c.toDataURL().replace(/^data:image\/png;base64,/, '');
  }
  return {
    // In primer2.png (668x195), it's small, let's export the whole thing or chunks
    primer2: crop('primer2', 0, 0, 668, 195),
  };
});

fs.writeFileSync('scratch/crop_primer2.png', Buffer.from(crops.primer2, 'base64'));
console.log('Saved crop_primer2.png');

await browser.close();
