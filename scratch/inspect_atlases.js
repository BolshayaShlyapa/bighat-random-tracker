import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's inspect ui2.png and find all major rectangles/textures
const ui2Boxes = await page.evaluate(async () => {
  const img = document.getElementById('ui2');
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  // Let's find connected components or rectangular regions
  // We already saw in atlas analysis that at (119, 687) there is 186x105
  // What are the other regions in ui2?
  // Let's scan along y from 0 to 1024
  const rowSpans = [];
  let inSpan = false, startY = 0;
  for (let y = 0; y < c.height; y++) {
    let has = false;
    for (let x = 0; x < c.width; x++) {
      if (d[(y * c.width + x) * 4 + 3] > 20) { has = true; break; }
    }
    if (has && !inSpan) { inSpan = true; startY = y; }
    if (!has && inSpan) { inSpan = false; rowSpans.push({ startY, endY: y - 1, h: y - startY }); }
  }
  if (inSpan) rowSpans.push({ startY, endY: c.height - 1, h: c.height - startY });

  // For each rowSpan, find colSpans
  const regions = [];
  for (const span of rowSpans) {
    let inCol = false, startX = 0;
    for (let x = 0; x < c.width; x++) {
      let has = false;
      for (let y = span.startY; y <= span.endY; y++) {
        if (d[(y * c.width + x) * 4 + 3] > 20) { has = true; break; }
      }
      if (has && !inCol) { inCol = true; startX = x; }
      if (!has && inCol) { inCol = false; regions.push({ x: startX, y: span.startY, w: x - startX, h: span.h }); }
    }
    if (inCol) regions.push({ x: startX, y: span.startY, w: c.width - startX, h: span.h });
  }

  return { rowSpans, regions };
});

console.log('UI2 regions:', ui2Boxes.regions);

// Let's also check ui1.png regions
const ui1Boxes = await page.evaluate(async () => {
  const img = document.getElementById('ui1');
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;

  const rowSpans = [];
  let inSpan = false, startY = 0;
  for (let y = 0; y < c.height; y++) {
    let has = false;
    for (let x = 0; x < c.width; x++) {
      if (d[(y * c.width + x) * 4 + 3] > 20) { has = true; break; }
    }
    if (has && !inSpan) { inSpan = true; startY = y; }
    if (!has && inSpan) { inSpan = false; rowSpans.push({ startY, endY: y - 1, h: y - startY }); }
  }
  if (inSpan) rowSpans.push({ startY, endY: c.height - 1, h: c.height - startY });

  const regions = [];
  for (const span of rowSpans) {
    let inCol = false, startX = 0;
    for (let x = 0; x < c.width; x++) {
      let has = false;
      for (let y = span.startY; y <= span.endY; y++) {
        if (d[(y * c.width + x) * 4 + 3] > 20) { has = true; break; }
      }
      if (has && !inCol) { inCol = true; startX = x; }
      if (!has && inCol) { inCol = false; regions.push({ x: startX, y: span.startY, w: x - startX, h: span.h }); }
    }
    if (inCol) regions.push({ x: startX, y: span.startY, w: c.width - startX, h: span.h });
  }

  return { rowSpans, regions };
});

console.log('UI1 regions:', ui1Boxes.regions);

await browser.close();
