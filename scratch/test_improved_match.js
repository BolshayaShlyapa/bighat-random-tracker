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

function matchShopsImproved(sheet, shopRows, items, shopRef, itemRef, icons, provenance) {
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
    
    // Pick an unclaimed matching row if available, preferring one with rate > 0
    const unclaimed = matches.filter(row => !claims.has(row.rowId));
    let chosen = null;
    if (unclaimed.length === 1) {
      chosen = unclaimed[0];
    } else if (unclaimed.length > 1 && unclaimed.every(m => m.equipId === unclaimed[0].equipId && m.material === unclaimed[0].material)) {
      // Multiple states of the same item (e.g. Ornifex in Shaded Woods vs Tseldora)
      chosen = unclaimed.find(m => m.rate > 0) || unclaimed[0];
    } else if (matches.length === 1) {
      chosen = matches[0];
    }

    let item;
    if (chosen) {
      Object.assign(e, chosen, {quantity: e.quantity ?? (chosen.quantity === 255 ? '∞' : chosen.quantity)});
      item = items.get(e.equipId);
      append(claims, chosen.rowId, e);
      if (e.trade) e.materialName = itemNames.get(chosen.material);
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

  // Inclusion of PARAM-only rows
  if (trusted) for (const [id, label] of names) {
    const row = shopRows.get(id), slot = label.match(/^\[([^\]]+)\] (.+)$/);
    if (!row || !slot || claims.has(id) || unresolvedRows.has(id) || row.material !== 0 || itemNames.get(row.equipId) !== slot[2]) continue;
    const item = items.get(row.equipId);
    if (!item) continue;
    const [merchant, ...conditions] = slot[1].split(' - ');
    const files = icons.get(item.iconId);
    entries.push({...row, ...item, name: slot[2], original: slot[2], merchant, condition: conditions.join(' - '),
      slot: label, raw: 'ShopLineupParam ' + id + ' ' + label, line: -id, paramOnly: true, trade: false,
      quantity: row.quantity === 255 ? '∞' : row.quantity, iconFile: files?.length === 1 ? files[0].name : undefined});
  }

  for (const e of entries) e.price = trusted && !e.issue && Number.isInteger(e.base) ? price(e.base, e.rate) : null;
  return {entries, diagnostics, conflicts, trusted};
}

const r = matchShopsImproved(sheet, shops, items, ref('ShopLineupParam'), ref('ItemParam'), icons, true);
console.log('Improved result:');
console.log('Trusted:', r.trusted);
console.log('Conflicts:', r.conflicts);
console.log('Unresolved issues count:', r.entries.filter(e => e.issue).length);
console.log('Total entries:', r.entries.length);
console.log('Total with icons:', r.entries.filter(e => e.iconFile).length);
console.log('Total with prices:', r.entries.filter(e => e.price !== null).length);
