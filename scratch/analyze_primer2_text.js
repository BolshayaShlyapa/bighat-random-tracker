import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve('scratch/view_merch.html').replace(/\\/g, '/'));

// Let's inspect primer.png and primer2.png in detail
// Let's create an html showing primer2 and primer with annotations
const report = await page.evaluate(async () => {
  // Let's inspect primer2.png (668x195):
  // What is the layout of primer2.png?
  const p2 = document.getElementById('primer2');
  const c = document.createElement('canvas');
  c.width = p2.naturalWidth; c.height = p2.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(p2, 0, 0);

  // In primer2.png, what text is there?
  // Let's find white/bright text pixels
  const textPixels = [];
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const idx = (y * c.width + x) * 4;
      const r = d[idx], g = d[idx+1], b = d[idx+2];
      // Check if text-like color (bright white / cream / gold / red)
      if (r > 180 && g > 180 && b > 180) {
        textPixels.push({ x, y, r, g, b });
      }
    }
  }

  // Find clusters of text pixels
  return {
    w: c.width, h: c.height,
    textPixelsCount: textPixels.length,
    // bounding box of bright pixels
    minX: Math.min(...textPixels.map(p => p.x)),
    maxX: Math.max(...textPixels.map(p => p.x)),
    minY: Math.min(...textPixels.map(p => p.y)),
    maxY: Math.max(...textPixels.map(p => p.y))
  };
});

console.log('primer2 text bounding:', report);

await browser.close();
