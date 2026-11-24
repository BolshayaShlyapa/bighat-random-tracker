import { chromium } from '@playwright/test';
import path from 'path';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const matchResult = await page.evaluate(async () => {
  function findTemplate(atlasId, templateId) {
    const atlas = document.getElementById(atlasId);
    const tmpl = document.getElementById(templateId);
    const ac = document.createElement('canvas');
    ac.width = atlas.naturalWidth; ac.height = atlas.naturalHeight;
    const actx = ac.getContext('2d'); actx.drawImage(atlas, 0, 0);
    const adata = actx.getImageData(0, 0, ac.width, ac.height).data;

    const tc = document.createElement('canvas');
    tc.width = tmpl.naturalWidth; tc.height = tmpl.naturalHeight;
    const tctx = tc.getContext('2d'); tctx.drawImage(tmpl, 0, 0);
    const tdata = tctx.getImageData(0, 0, tc.width, tc.height).data;

    // Pick 5 distinct non-transparent pixels in template
    const samplePoints = [];
    for (let y = 0; y < tc.height && samplePoints.length < 5; y += 5) {
      for (let x = 0; x < tc.width && samplePoints.length < 5; x += 5) {
        const idx = (y * tc.width + x) * 4;
        if (tdata[idx + 3] > 100) {
          samplePoints.push({ x, y, r: tdata[idx], g: tdata[idx + 1], b: tdata[idx + 2], a: tdata[idx + 3] });
        }
      }
    }

    const matches = [];
    for (let ay = 0; ay <= ac.height - tc.height; ay++) {
      for (let ax = 0; ax <= ac.width - tc.width; ax++) {
        let ok = true;
        for (const sp of samplePoints) {
          const aidx = ((ay + sp.y) * ac.width + (ax + sp.x)) * 4;
          if (Math.abs(adata[aidx] - sp.r) > 2 ||
              Math.abs(adata[aidx + 1] - sp.g) > 2 ||
              Math.abs(adata[aidx + 2] - sp.b) > 2 ||
              Math.abs(adata[aidx + 3] - sp.a) > 2) {
            ok = false; break;
          }
        }
        if (ok) {
          matches.push({ x: ax, y: ay });
        }
      }
    }
    return { atlasId, templateId, matches };
  }

  return [
    findTemplate('ui1', 'pedestal'),
    findTemplate('ui1', 'cell'),
    findTemplate('ui2', 'pedestal'),
    findTemplate('ui2', 'cell'),
  ];
});

console.log('Template match results:', JSON.stringify(matchResult, null, 2));

await browser.close();
