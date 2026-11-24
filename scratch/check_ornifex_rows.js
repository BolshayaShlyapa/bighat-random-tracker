import fs from 'fs';
import { readParam } from '../js/randomizer-data.js';

const shops = readParam(Uint8Array.from(fs.readFileSync('test_generation/ShopLineupParam.param')).buffer, 'SHOP_LINEUP_PARAM');
const row1 = shops.get(77601000);
const row2 = shops.get(77602000);
console.log('Ornifex 77601000:', row1);
console.log('Ornifex 77602000:', row2);

// Check all pairs in Ornifex
let identicalCount = 0;
for (let i = 0; i < 50; i++) {
  const r1 = shops.get(77601000 + i);
  const r2 = shops.get(77602000 + i);
  if (r1 && r2) {
    if (r1.equipId === r2.equipId && r1.material === r2.material && r1.quantity === r2.quantity) {
      identicalCount++;
    }
  }
}
console.log('Identical Ornifex row pairs:', identicalCount);
