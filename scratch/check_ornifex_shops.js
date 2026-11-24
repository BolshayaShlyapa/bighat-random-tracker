import fs from 'fs';
import { generations, iconIndex, matchShops, readParam } from '../js/randomizer-data.js';

const names = folder => fs.readdirSync(folder).map(name => ({ name }));
const [run] = generations(names('test_generation'));
const read = n => fs.readFileSync('test_generation/' + n);
const parse = (n, type) => readParam(Uint8Array.from(read(n + '.param')).buffer, type);
const shops = parse('ShopLineupParam', 'SHOP_LINEUP_PARAM'), items = parse('ItemParam', 'ITEM_PARAM');
const sheet = read(run.file.name).toString();
const ref = n => fs.readFileSync('assets/randomizer/' + n + '.txt', 'utf8');
const icons = iconIndex(names('Icons_ds2'));

const result = matchShops(sheet, shops, items, ref('ShopLineupParam'), ref('ItemParam'), icons, true);
const ornifex = result.entries.filter(e => e.merchant === 'Weaponsmith Ornifex');
console.log('Ornifex entries count:', ornifex.length);
console.log('Ornifex with icon:', ornifex.filter(e => e.iconFile).length);
console.log('Ornifex with issues:', ornifex.filter(e => e.issue).length);
console.log('Ornifex issues sample:', ornifex.slice(0, 5).map(e => ({ name: e.name, issue: e.issue, price: e.price, iconId: e.iconId })));
