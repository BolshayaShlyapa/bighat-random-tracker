import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const itemDetails = await page.evaluate(async () => {
  const p3 = document.getElementById('primer3');
  const c = document.createElement('canvas');
  c.width = 1100; c.height = 400;
  const ctx = c.getContext('2d');
  ctx.drawImage(p3, 50, 50, 1100, 400, 0, 0, 1100, 400);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's find pedestal in this region!
  const ped = document.getElementById('pedestal');
  const pc = document.createElement('canvas');
  pc.width = ped.naturalWidth; pc.height = ped.naturalHeight;
  const pctx = pc.getContext('2d'); pctx.drawImage(ped, 0, 0);
  const pdata = pctx.getImageData(0, 0, pc.width, pc.height).data;

  // Match pedestal at various scales e.g. 0.8, 1.0, 1.2, 1.33, 1.5, 2.0
  const matches = [];
  for (const scale of [0.75, 1.0, 1.25, 1.333, 1.5, 1.777, 2.0]) {
    const sw = Math.round(pc.width * scale);
    const sh = Math.round(pc.height * scale);
    const sc = document.createElement('canvas');
    sc.width = sw; sc.height = sh;
    const sctx = sc.getContext('2d');
    sctx.drawImage(pc, 0, 0, sw, sh);
    const sdata = sctx.getImageData(0, 0, sw, sh).data;

    const samplePts = [];
    for (let sy = 3; sy < sh - 3 && samplePts.length < 10; sy += 3) {
      for (let sx = 5; sx < sw - 5 && samplePts.length < 10; sx += 4) {
        const idx = (sy * sw + sx) * 4;
        if (sdata[idx + 3] > 180) {
          samplePts.push({ sx, sy, r: sdata[idx], g: sdata[idx+1], b: sdata[idx+2] });
        }
      }
    }

    for (let y = 0; y <= c.height - sh; y += 2) {
      for (let x = 0; x <= c.width - sw; x += 2) {
        let diff = 0;
        for (const sp of samplePts) {
          const idx = ((y + sp.sy) * c.width + (x + sp.sx)) * 4;
          diff += Math.abs(d[idx] - sp.r) + Math.abs(d[idx+1] - sp.g) + Math.abs(d[idx+2] - sp.b);
        }
        if (diff / samplePts.length < 25) {
          matches.push({ scale, x: x + 50, y: y + 50, score: diff / samplePts.length });
        }
      }
    }
  }
  return matches;
});

console.log('Matches in primer3:', itemDetails);

await browser.close();
