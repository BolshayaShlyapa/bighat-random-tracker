import { chromium } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const browser = await chromium.launch({ args: ['--disable-web-security'] });
const page = await browser.newPage();
// Load an html that imports shop-cards.js and draws White Ring and Melentia items
const testHtml = `<!DOCTYPE html>
<html>
<body>
<div id="container"></div>
<script type="module">
  import { drawCard } from '../js/shop-cards.js';
  const sample = {
    name: 'White Ring',
    iconId: 40550000,
    iconFile: 'AS_IC_0040550000.png',
    quantity: 1,
    price: 5240,
    condition: ''
  };
  // Mock iconBlob
  window.drawSample = async (scale) => {
    const card = await drawCard(sample);
    document.getElementById('container').replaceChildren(card);
  };
</script>
</body>
</html>`;

fs.writeFileSync('scratch/test_draw_card.html', testHtml);
await page.goto('file://' + path.resolve('scratch/test_draw_card.html').replace(/\\/g, '/'));

// Let's inject mock for iconBlob that loads the actual file from Icons_ds2
const ringBytes = fs.readFileSync('Icons_ds2/AS_IC_0040550000.png');
await page.evaluate(async (bytes) => {
  const blob = new Blob([Uint8Array.from(bytes)], { type: 'image/png' });
  const iconDir = await import('/js/icon-directory.js');
  // Override iconBlob
  // Wait, let's see how iconBlob works
}, [...ringBytes]);

await browser.close();
