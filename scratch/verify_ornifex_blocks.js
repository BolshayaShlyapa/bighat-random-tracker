import fs from 'fs';
import { parseSheet } from '../js/randomizer-data.js';

const sheet = fs.readFileSync('test_generation/items26_11_22-22_35_20.txt', 'utf8');
const { entries } = parseSheet(sheet);
const ornifex = entries.filter(e => e.merchant === 'Weaponsmith Ornifex');
console.log('Total Ornifex entries in cheatsheet:', ornifex.length);
const block1 = ornifex.filter(e => e.line < 300);
const block2 = ornifex.filter(e => e.line > 300);
console.log('Block 1 (line < 300):', block1.length, 'Block 2 (line > 300):', block2.length);

// Check if each item in block 1 matches block 2 in the same order
let orderMatch = true;
for (let i = 0; i < block1.length; i++) {
  if (block1[i].name !== block2[i].name || block1[i].slot !== block2[i].slot) {
    orderMatch = false;
    console.log('Mismatch at', i, block1[i].name, block2[i].name);
  }
}
console.log('Are block 1 and block 2 identical and in exact same order?', orderMatch);
