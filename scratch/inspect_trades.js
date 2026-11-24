import fs from 'fs';
import { parseSheet, readParam } from '../js/randomizer-data.js';

const sheet = fs.readFileSync('test_generation/items26_11_22-22_35_20.txt', 'utf8');
const { entries } = parseSheet(sheet);
const trades = entries.filter(e => e.trade);
console.log('Total trades in sheet:', trades.length);
console.log('Sample trades:', trades.slice(0, 5));

const shops = readParam(Uint8Array.from(fs.readFileSync('test_generation/ShopLineupParam.param')).buffer, 'SHOP_LINEUP_PARAM');
const items = readParam(Uint8Array.from(fs.readFileSync('test_generation/ItemParam.param')).buffer, 'ITEM_PARAM');

const tradeRows = [...shops.values()].filter(r => r.material > 0);
console.log('Trade rows in ShopLineupParam (material > 0):', tradeRows.length);
console.log('Sample trade row:', tradeRows.slice(0, 3));
