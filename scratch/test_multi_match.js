import fs from 'fs';
import { generations, iconIndex, parseSheet, readParam, price } from '../js/randomizer-data.js';

const names = folder => fs.readdirSync(folder).map(name => ({ name }));
const [run] = generations(names('test_generation'));
const read = n => fs.readFileSync('test_generation/' + n);
const parse = (n, type) => readParam(Uint8Array.from(read(n + '.param')).buffer, type);
const shops = parse('ShopLineupParam', 'SHOP_LINEUP_PARAM'), items = parse('ItemParam', 'ITEM_PARAM');
const sheet = read(run.file.name).toString();
const ref = n => fs.readFileSync('assets/randomizer/' + n + '.txt', 'utf8');
const icons = iconIndex(names('Icons_ds2'));

function testMatch(sheet, shopRows, items, shopRef, itemRef, icons, provenance) {
  const {entries, diagnostics} = parseSheet(sheet);
  const names = new Map(shopRef.trim().split(/\r?\n/).map(line => {
    const [, id, label] = line.match(/^(\d+)\s+(.+)$/);
    return [Number(id), label.trim()];
  }));
  const itemNames = new Map(itemRef.trim().split(/\r?\n/).map(line => {
    const [, id, label] = line.match(/^(\d+)\s+(.+)$/);
    return [Number(id), label.trim()];
  }));

  const norm = s => s.replaceAll(',', '').replace(/\s+/g, ' ').trim();
  const append = (map, key, val) => { (map.get(key) ?? (map.set(key, []), map.get(key))).push(val); };

  const ids = new Map(), slots = new Map(), claims = new Map();
  for (const [id, name] of itemNames) append(ids, name, id);
  for (const [id, slot] of names) append(slots, norm(slot), id);

  let conflicts = 0;
  const unresolvedRows = new Set();
  for (const e of entries) {
    const referenced = slots.get(norm(e.slot)) || [];
    const candidates = referenced.map(id => shopRows.get(id)).filter(Boolean);
    const matches = candidates.filter(row => itemNames.get(row.equipId) === e.name &&
      (e.trade ? row.material > 0 : row.material <= 0 && row.quantity === (e.quantity === '∞' ? 255 : e.quantity)));
    
    // Check if matches.length > 1 are identical states of same item
    const isMultiState = matches.length > 1 && matches.every(m => m.equipId === matches[0].equipId && m.material === matches[0].material);
    let chosenMatch = matches.length === 1 ? matches[0] : isMultiState ? (matches.find(m => m.rate > 0) || matches[0]) : null;

    let item;
    if (chosenMatch) {
      Object.assign(e, chosenMatch, {quantity: e.quantity ?? (chosenMatch.quantity === 255 ? '∞' : chosenMatch.quantity)});
      item = items.get(e.equipId);
      matches.forEach(m => append(claims, m.rowId, e));
      if (e.trade) e.materialName = itemNames.get(chosenMatch.material);
    } else {
      candidates.forEach(row => unresolvedRows.add(row.rowId));
      if (referenced.length && !matches.length) conflicts++;
      e.issue = matches.length ? 'Несколько слотов' : 'Слот не сопоставлен';
      e.candidates = matches.map(row => row.rowId);
      const known = ids.get(e.name);
      if (known?.length === 1) item = items.get(known[0]);
    }
    if (item) {
      Object.assign(e, item);
      const files = icons.get(item.iconId);
      if (files?.length === 1) e.iconFile = files[0].name;
    }
  }

  for (const group of claims.values()) if (group.length > 1) {
    conflicts++;
    for (const entry of group) entry.issue = 'Повторная привязка к слоту';
  }

  const trusted = provenance && !conflicts && !diagnostics.length && entries.some(e => !e.trade && e.rowId);

  for (const e of entries) e.price = trusted && !e.issue && Number.isInteger(e.base) ? price(e.base, e.rate) : null;
  return {entries, diagnostics, conflicts, trusted};
}

const res = testMatch(sheet, shops, items, ref('ShopLineupParam'), ref('ItemParam'), icons, true);
console.log('Trusted:', res.trusted);
console.log('Conflicts:', res.conflicts);
const unres = res.entries.filter(e => e.issue);
console.log('Unresolved now:', unres.length);
console.log('Sample Ornifex entry:', res.entries.find(e => e.merchant === 'Weaponsmith Ornifex'));
