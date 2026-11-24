import fs from 'fs';
import { parseSheet } from '../js/randomizer-data.js';

const sheet = fs.readFileSync('test_generation/items26_11_22-22_35_20.txt', 'utf8');
const { entries } = parseSheet(sheet);
const ornifex = entries.filter(e => e.merchant === 'Weaponsmith Ornifex');
console.log('Block 2 first 6 items:');
for (let i = 0; i < 6; i++) {
  const e = ornifex[32 + i];
  console.log(e.name, 'slot:', e.slot, 'original:', e.original, 'condition:', e.condition);
}
