// Scholar PARAM, little-endian extended header and 64-bit row pointers.
// Field offsets correspond to ITEM_PARAM and SHOP_LINEUP_PARAM in the supplied Paramdex.
export function readParam(buffer, type) {
  const view = new DataView(buffer);
  const item = type === 'ITEM_PARAM';
  const size = item ? 84 : 36;
  const fail = () => { throw new Error('Некорректный формат DS2S ' + type); };
  if (buffer.byteLength < 64) fail();
  const headerType = new TextDecoder().decode(buffer.slice(12, 44)).split('\0')[0];
  if (headerType !== type || view.getUint8(44) !== 0 || view.getUint8(45) !== 4 ||
      view.getUint16(8, true) !== (item ? 21 : 4)) fail();
  const count = view.getUint16(10, true);
  const start = Number(view.getBigUint64(48, true));
  const end = view.getUint32(0, true);
  if (!count || start < 64 + count * 24 || end > buffer.byteLength || end < start) fail();
  const rows = new Map();
  const offsets = new Set();
  for (let i = 0; i < count; i++) {
    const at = 64 + i * 24;
    const id = view.getInt32(at, true);
    const pos = Number(view.getBigUint64(at + 8, true));
    if (pos < start || pos + size > end || (pos - start) % size ||
        offsets.has(pos) || rows.has(id)) fail();
    offsets.add(pos);
    const int = offset => view.getInt32(pos + offset, true);
    rows.set(id, item ? {
      itemId: id, iconId: int(0), base: int(48), category: view.getUint8(pos + 79)
    } : {
      rowId: id, equipId: int(0), enable: int(8), disable: int(12), material: int(16),
      rate: view.getFloat32(pos + 28, true), quantity: int(32)
    });
  }
  return rows;
}

export function parseSheet(text) {
  const lines = text.split(/\r?\n/).map(s => s.trim());
  const entries = [], diagnostics = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^(Sold|Traded)\s+by/i.test(lines[i])) continue;
    const trade = lines[i].startsWith('Traded');
    const source = trade ? lines[i + 1] || '' : lines[i];
    const slot = source.match(/^(?:Sold\s+by|Replaced)\s*\[([^\]]+)\]\s*(.+)$/);
    const product = lines[i - 1]?.match(trade ? /^(.+)$/ : /^(.+?)\s+(?:x(\d+)|(infinite))$/i);
    const raw = lines.slice(Math.max(0, i - 1), i + (trade ? 2 : 1)).join('\n');
    if (!slot || !product) {
      diagnostics.push({line: i + 1, raw});
      continue;
    }
    const [merchant, ...conditions] = slot[1].split(' - ');
    entries.push({line: i + 1, trade, name: product[1], merchant,
      condition: conditions.join(' - '), original: slot[2], slot: '[' + slot[1] + '] ' + slot[2],
      quantity: trade ? null : product[3] ? '∞' : Number(product[2]), raw});
  }
  return {entries, diagnostics};
}

const norm = s => s.replaceAll(',', '').replace(/\s+/g, ' ').trim();
function append(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
}
export function iconIndex(files) {
  const index = new Map();
  for (const file of files) {
    const match = file.name.match(/^(?:HQ_)?[A-Z]+_IC_(\d+)\.png$/i);
    if (match) append(index, Number(match[1]), file);
  }
  return index;
}
export function price(base, rate) {
  const result = Math.trunc(base * rate);
  return Number.isInteger(base) && Number.isFinite(rate) && base >= 0 && rate >= 0 && Number.isSafeInteger(result) ? result : null;
}
function reference(text) {
  return text.trim().split(/\r?\n/).map(line => {
    const [, id, label] = line.match(/^(\d+)\s+(.+)$/);
    return [Number(id), label.trim()];
  });
}
export function matchShops(sheet, shopRows, items, shopRef, itemRef, icons, provenance) {
  const {entries, diagnostics} = parseSheet(sheet);
  const names = new Map(reference(itemRef));
  const ids = new Map(), slots = new Map(), claims = new Map();
  for (const [id, name] of names) append(ids, name, id);
  const shopNames = reference(shopRef);
  for (const [id, slot] of shopNames) append(slots, norm(slot), id);
  let conflicts = 0;
  const unresolvedRows = new Set();
  for (const e of entries) {
    const referenced = slots.get(norm(e.slot)) || [];
    const candidates = referenced.map(id => shopRows.get(id)).filter(Boolean);
    const matches = candidates.filter(row => names.get(row.equipId) === e.name &&
      (e.trade ? row.material > 0 : row.material <= 0 && row.quantity === (e.quantity === '∞' ? 255 : e.quantity)));
    const unclaimed = matches.filter(row => !claims.has(row.rowId));
    let chosen = null;
    if (unclaimed.length === 1) {
      chosen = unclaimed[0];
    } else if (unclaimed.length > 1 && unclaimed.every(m => m.equipId === unclaimed[0].equipId && m.material === unclaimed[0].material)) {
      chosen = unclaimed.find(m => m.rate > 0) || unclaimed[0];
    } else if (matches.length === 1) {
      chosen = matches[0];
    }

    let item;
    if (chosen) {
      Object.assign(e, chosen, {quantity: e.quantity ?? (chosen.quantity === 255 ? '∞' : chosen.quantity)});
      item = items.get(e.equipId);
      append(claims, chosen.rowId, e);
      if (e.trade) e.materialName = names.get(chosen.material);
    } else {
      candidates.forEach(row=>unresolvedRows.add(row.rowId));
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
  // The text log omits unchanged stock, including Melentia's key and lockstone.
  // Only include named ordinary rows corroborated by both the reference and binary item ID.
  if (trusted) for (const [id, label] of shopNames) {
    const row=shopRows.get(id), slot=label.match(/^\[([^\]]+)\] (.+)$/);
    if (!row || !slot || claims.has(id) || unresolvedRows.has(id) || row.material!==0 || names.get(row.equipId)!==slot[2]) continue;
    const item=items.get(row.equipId);
    if (!item) continue;
    const [merchant,...conditions]=slot[1].split(' - ');
    const files=icons.get(item.iconId);
    entries.push({...row,...item,name:slot[2], original:slot[2], merchant,condition:conditions.join(' - '),
      slot:label,raw:'ShopLineupParam '+id+' '+label,line:-id,paramOnly:true,trade:false,
      quantity:row.quantity===255?'∞':row.quantity,iconFile:files?.length===1?files[0].name:undefined});
  }
  for (const e of entries) e.price = trusted && !e.issue && Number.isInteger(e.base) ? price(e.base, e.rate) : null;
  return {entries, diagnostics, conflicts, trusted};
}

export function generations(files) {
  const timed = files.flatMap(file => {
    const m = /^(items|enemies)(\d\d)_(\d\d)_(\d\d)-(\d\d)_(\d\d)_(\d\d)\.txt$/i.exec(file.name);
    if (!m) return [];
    const [, kind, y, month, d, h, min, s] = m;
    const date = new Date(2000 + Number(y), month-1, d,h,min,s);
    if (date.getMonth()!==month-1 || date.getDate()!==Number(d) || date.getHours()!==Number(h) ||
        date.getMinutes()!==Number(min) || date.getSeconds()!==Number(s)) return [];
    return [{kind:kind.toLowerCase(), file, time:date.getTime()}];
  });
  const items = timed.filter(x => x.kind === 'items').sort((a,b) => b.time-a.time);
  const enemies = timed.filter(x => x.kind === 'enemies');
  const close = (a,b) => Math.abs(a.time-b.time) <= 60000;
  return items.map(item => {
    const nearby = enemies.filter(e => close(item,e));
    const pair = nearby.length === 1 && items.filter(i => close(i,nearby[0])).length === 1;
    return {file:item.file, time:item.time, enemy:pair ? nearby[0].file : null};
  });
}

export const SHOP_CATEGORIES = [
  { id: 'weapons', order: 0, label: 'Оружие и щиты', icon: './assets/randomizer/cat_weapons.png' },
  { id: 'catalysts', order: 1, label: 'Катализаторы и пламя', icon: './assets/randomizer/cat_catalysts.png' },
  { id: 'bows', order: 2, label: 'Луки и арбалеты', icon: './assets/randomizer/cat_bows.png' },
  { id: 'armor', order: 3, label: 'Броня', icon: './assets/randomizer/cat_armor.png' },
  { id: 'rings', order: 4, label: 'Кольца', icon: './assets/randomizer/cat_rings.png' },
  { id: 'ammo', order: 5, label: 'Боеприпасы', icon: './assets/randomizer/cat_ammo.png' },
  { id: 'consumables', order: 6, label: 'Расходники', icon: './assets/randomizer/cat_consumables.png' },
  { id: 'spells', order: 7, label: 'Заклинания', icon: './assets/randomizer/cat_spells.png' },
  { id: 'stones', order: 8, label: 'Камни заточки', icon: './assets/randomizer/cat_stones.png' },
  { id: 'keys', order: 9, label: 'Ключи', icon: './assets/randomizer/cat_keys.png' }
];

const CATEGORY_MAP = Object.fromEntries(SHOP_CATEGORIES.map(c => [c.id, c]));
const NON_KEY_ITEM_IDS = new Set([50880000, 50885000, 50960000, 51010000, 51020000]);

export function getItemCategory(entry) {
  const cat = entry?.category;
  const id = entry?.itemId ?? entry?.equipId ?? 0;
  if (cat === 1) return CATEGORY_MAP.weapons;
  if (cat === 0) {
    if ((id >= 3800000 && id < 4200000) || (id >= 5400000 && id < 5500000)) return CATEGORY_MAP.catalysts;
    if (id >= 4200000 && id < 4800000) return CATEGORY_MAP.bows;
    return CATEGORY_MAP.weapons;
  }
  if (cat >= 2 && cat <= 5) return CATEGORY_MAP.armor;
  if (cat === 7) return CATEGORY_MAP.rings;
  if (cat === 6) return CATEGORY_MAP.ammo;
  if (cat === 9) return CATEGORY_MAP.spells;
  if (cat === 8) {
    if (id >= 60970000 && id <= 61169999) return CATEGORY_MAP.stones;
    if (id >= 50000000 && id < 54000000 && !NON_KEY_ITEM_IDS.has(id)) return CATEGORY_MAP.keys;
    return CATEGORY_MAP.consumables;
  }
  return CATEGORY_MAP.consumables;
}

export function sortShopEntries(entries) {
  return [...entries].sort((a, b) => {
    const ca = getItemCategory(a), cb = getItemCategory(b);
    if (ca.order !== cb.order) return ca.order - cb.order;
    const catA = a.category ?? 99, catB = b.category ?? 99;
    if (catA !== catB) return catA - catB;
    const idA = a.itemId ?? a.equipId ?? 0, idB = b.itemId ?? b.equipId ?? 0;
    if (idA !== idB) return idA - idB;
    return (a.line ?? 0) - (b.line ?? 0);
  });
}
