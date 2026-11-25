import { chromium } from '@playwright/test';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { once } from 'node:events';

const outDir = path.resolve('assets/randomizer');
fs.mkdirSync(outDir, { recursive: true });

const catFiles = [
  ['merch_1.png', 'cat_weapons.png'],
  ['merch_1_1.png', 'cat_catalysts.png'],
  ['merch_1_2.png', 'cat_bows.png'],
  ['merch_2.png', 'cat_armor.png'],
  ['merch_3.png', 'cat_rings.png'],
  ['merch_4.png', 'cat_ammo.png'],
  ['merch_5.png', 'cat_consumables.png'],
  ['merch_6.png', 'cat_spells.png'],
  ['merch_7.png', 'cat_stones.png'],
  ['merch_8.png', 'cat_keys.png'],
];

const merchRoot = path.resolve('merch_ui');
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/extract.html') {
    const html = `<!DOCTYPE html><html><body>
      <img id="u1" src="/new_ui1.png">
      <img id="u2" src="/new_ui2.png">
      <img id="u3" src="/new_ui3.png">
      <img id="tbg" src="/test_background.png">
      <img id="it1" src="/item_ui1.png">
      ${catFiles.map(([src], i) => `<img id="c${i}" src="/${src}">`).join('\n')}
    </body></html>`;
    res.writeHead(200, { 'Content-Type': 'text/html' }).end(html);
    return;
  }
  const file = path.resolve(merchRoot, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(merchRoot + path.sep)) { res.writeHead(403).end(); return; }
  try {
    const bytes = await fsp.readFile(file);
    res.writeHead(200, { 'Content-Type': 'image/png' }).end(bytes);
  } catch { res.writeHead(404).end(); }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  await page.goto(origin + '/extract.html');
  await page.waitForFunction(() => Array.from(document.querySelectorAll('img')).every(i => i.complete && i.naturalWidth > 0));

  const outputs = await page.evaluate((catCount) => {
    function getCanvas(id) {
      const img = document.getElementById(id);
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      return { c, ctx, data: ctx.getImageData(0, 0, c.width, c.height).data };
    }

    function findBox(info, x0, y0, x1, y1, thr = 12) {
      const { c, data } = info;
      let minX = x1, maxX = x0, minY = y1, maxY = y0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          if (data[(y * c.width + x) * 4 + 3] > thr) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
    }

    function cropToPng(srcCanvas, box, targetW, targetH, filter) {
      const out = document.createElement('canvas');
      out.width = targetW || box.w;
      out.height = targetH || box.h;
      const ctx = out.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (filter) ctx.filter = filter;
      ctx.drawImage(srcCanvas, box.x, box.y, box.w, box.h, 0, 0, out.width, out.height);
      return out.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
    }

    function scaleSquareCentered(info, size = 128) {
      const { c } = info;
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const ctx = out.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(c, 0, 0, c.width, c.height, 0, 0, size, size);
      return out.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
    }

    const u1 = getCanvas('u1');
    const u2 = getCanvas('u2');
    const u3 = getCanvas('u3');
    const tbg = getCanvas('tbg');
    const it1 = getCanvas('it1');

    // Dark ragged inner cell in new_ui2 (clean flood-filled bounds without adjacent x=755 line)
    const cellBox = { x: 766, y: 1687, w: 293, h: 166 };
    // Outer card frame background from item_ui1.png
    const itemCardBgBox = findBox(it1, 0, 0, it1.c.width, it1.c.height, 12);
    // Ragged golden-orange hover glow in new_ui1 (top-center)
    const hoverBox = findBox(u1, 800, 60, 1460, 730, 12);
    // HD pedestal in new_ui1
    const pedBox = findBox(u1, 645, 1785, 1200, 2045, 25);
    const pedTargetW = 204;
    const pedTargetH = Math.round(pedBox.h * (pedTargetW / pedBox.w));

    // Torn square leather panel from test_background.png + dark backing from new_ui2 for 9-slice
    const shopBgBox = findBox(tbg, 0, 0, tbg.c.width, tbg.c.height, 12);
    const shopBgLayerBox = { x: 766, y: 1687, w: 293, h: 166 };
    // Steel-blue header bar inside new_ui3
    const shopHeaderBox = { x: 100, y: 12, w: 1400, h: 52 };

    function buildCategoryFrame(srcCanvas) {
      const frameC = document.createElement('canvas');
      frameC.width = 60;
      frameC.height = 60;
      const fctx = frameC.getContext('2d');
      fctx.drawImage(srcCanvas, 1577, 261, 30, 60, 0, 0, 30, 60);
      fctx.save();
      fctx.translate(60, 0);
      fctx.scale(-1, 1);
      fctx.drawImage(srcCanvas, 1577, 261, 30, 60, 0, 0, 30, 60);
      fctx.restore();
      return frameC.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
    }

    const results = {
      boxes: { cellBox, itemCardBgBox, hoverBox, pedBox, shopBgBox, shopBgLayerBox, shopHeaderBox },
      files: {
        'cell.png': cropToPng(u2.c, cellBox),
        'item_card_bg.png': cropToPng(it1.c, itemCardBgBox, 256, 256),
        'cell_hover.png': cropToPng(u1.c, hoverBox, 160, 160),
        'pedestal.png': cropToPng(u1.c, pedBox, pedTargetW, pedTargetH),
        'shop_bg.png': cropToPng(tbg.c, shopBgBox, 768, 768, 'brightness(0.76)'),
        'shop_bg_layer.png': cropToPng(u2.c, shopBgLayerBox, 293, 166, 'brightness(0.55)'),
        'shop_header.png': cropToPng(u3.c, shopHeaderBox, 700, 26),
        'cat_frame.png': buildCategoryFrame(u3.c),
      }
    };

    for (let i = 0; i < catCount; i++) {
      results.files['cat_' + i] = scaleSquareCentered(getCanvas('c' + i), 128);
    }

    return results;
  }, catFiles.length);

  console.log('Extracted bounding boxes:', JSON.stringify(outputs.boxes, null, 2));
  for (const name of ['cell.png', 'item_card_bg.png', 'cell_hover.png', 'pedestal.png', 'shop_bg.png', 'shop_bg_layer.png', 'shop_header.png', 'cat_frame.png']) {
    fs.writeFileSync(path.join(outDir, name), Buffer.from(outputs.files[name], 'base64'));
  }
  catFiles.forEach(([, destName], i) => {
    fs.writeFileSync(path.join(outDir, destName), Buffer.from(outputs.files['cat_' + i], 'base64'));
  });
  console.log('All assets saved to assets/randomizer/');
} finally {
  await browser.close();
  server.close();
}
