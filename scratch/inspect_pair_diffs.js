import fs from 'fs';
import { readParam } from '../js/randomizer-data.js';

const shops = readParam(Uint8Array.from(fs.readFileSync('test_generation/ShopLineupParam.param')).buffer, 'SHOP_LINEUP_PARAM');
console.log('Maughlin 76100211:', shops.get(76100211));
console.log('Maughlin 76100219:', shops.get(76100219));

console.log('Straid 76801000:', shops.get(76801000));
console.log('Straid 76801200:', shops.get(76801200));

console.log('Ornifex 77601000:', shops.get(77601000));
console.log('Ornifex 77602000:', shops.get(77602000));
