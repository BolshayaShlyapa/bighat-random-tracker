import fs from 'fs';
import { parseSheet, readParam } from '../js/randomizer-data.js';

const sheet = fs.readFileSync('test_generation/items26_11_22-22_35_20.txt', 'utf8');
const { entries } = parseSheet(sheet);
const shops = readParam(Uint8Array.from(fs.readFileSync('test_generation/ShopLineupParam.param')).buffer, 'SHOP_LINEUP_PARAM');
const items = readParam(Uint8Array.from(fs.readFileSync('test_generation/ItemParam.param')).buffer, 'ITEM_PARAM');

const ornifex = entries.filter(e => e.merchant === 'Weaponsmith Ornifex');
console.log('Ornifex entries:', ornifex.length);

// Let's test matching:
// For each entry, find candidates. If candidate already claimed, pick next unclaimed candidate that matches!
const claims = new Map();
let matchedCount = 0;
for (const e of ornifex) {
  // Let's find candidates in shops
  const row1 = [...shops.values()].find(r => r.equipId === e.equipId && !claims.has(r.rowId));
  // Let's see
}
