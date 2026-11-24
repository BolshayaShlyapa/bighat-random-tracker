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
const unresolved = result.entries.filter(e => e.issue);
console.log('Unresolved count:', unresolved.length);
console.log('Sample unresolved:', unresolved.slice(0, 5).map(e => ({
  name: e.name, merchant: e.merchant, condition: e.condition, original: e.original, slot: e.slot, issue: e.issue, candidates: e.candidates
})));
