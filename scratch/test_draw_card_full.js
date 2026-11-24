import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

const testRes = await page.evaluate(async () => {
  const cell = document.getElementById('cell');
  const pedestal = document.getElementById('pedestal');
  
  let adaptedCellTile;
  function getAdaptedCell(cell) {
    if (adaptedCellTile) return adaptedCellTile;
    const targetW = 132, targetH = 132;
    const tileC = document.createElement('canvas');
    tileC.width = targetW; tileC.height = targetH;
    const tctx = tileC.getContext('2d');
    
    const scale = targetH / cell.height;
    const nativeW = targetW / scale;
    const half = Math.floor(nativeW / 2);
    const overlap = 20;
    const sliceW = half + overlap;
    
    const leftC = document.createElement('canvas');
    leftC.width = sliceW; leftC.height = cell.height;
    leftC.getContext('2d').drawImage(cell, 0, 0, sliceW, cell.height, 0, 0, sliceW, cell.height);
    
    const rightC = document.createElement('canvas');
    rightC.width = sliceW; rightC.height = cell.height;
    const rctx = rightC.getContext('2d');
    rctx.drawImage(cell, cell.width - sliceW, 0, sliceW, cell.height, 0, 0, sliceW, cell.height);
    
    const maskC = document.createElement('canvas');
    maskC.width = sliceW; maskC.height = cell.height;
    const mctx = maskC.getContext('2d');
    const grad = mctx.createLinearGradient(0, 0, overlap * 2, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,1)');
    mctx.fillStyle = grad;
    mctx.fillRect(0, 0, overlap * 2, cell.height);
    mctx.fillStyle = 'rgba(0,0,0,1)';
    mctx.fillRect(overlap * 2, 0, sliceW - overlap * 2, cell.height);
    
    rctx.globalCompositeOperation = 'destination-in';
    rctx.drawImage(maskC, 0, 0);
    
    const combined = document.createElement('canvas');
    combined.width = nativeW; combined.height = cell.height;
    const cctx = combined.getContext('2d');
    cctx.drawImage(leftC, 0, 0);
    cctx.drawImage(rightC, nativeW - sliceW, 0);
    
    tctx.drawImage(combined, 0, 0, nativeW, cell.height, 0, 0, targetW, targetH);
    adaptedCellTile = tileC;
    return adaptedCellTile;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 144; canvas.height = 168;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#151412'; ctx.fillRect(0, 0, 144, 168);
  ctx.drawImage(getAdaptedCell(cell), 6, 1);
  ctx.drawImage(pedestal, 21, 87, 102, 46);

  function caption(value,x,y,font,align,color,width) {
    ctx.font=font+'px Georgia'; ctx.textAlign=align; ctx.lineWidth=3; ctx.strokeStyle='#15120e';
    ctx.strokeText(value,x,y,width); ctx.fillStyle=color; ctx.fillText(value,x,y,width);
  }
  caption('1', 131, 125, 34, 'right', '#e3dfd4', 120);
  caption('5240', 131, 161, 34, 'right', '#e3dfd4', 125);

  return canvas.toDataURL().replace(/^data:image\/png;base64,/, '');
});

fs.writeFileSync('scratch/full_card_test.png', Buffer.from(testRes, 'base64'));
console.log('Saved scratch/full_card_test.png');

await browser.close();
