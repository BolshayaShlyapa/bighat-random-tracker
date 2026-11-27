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
const SOUL_TRANSLATIONS = [
  [64000000, 'Soul of the Pursuer', 'Душа Преследователя', ['Душа', 'Преследователя']],
  [64010000, 'Soul of the Last Giant', 'Душа Последнего Гиганта', ['Душа Последнего', 'Гиганта']],
  [64020000, 'Dragonrider Soul', 'Душа Драконьего всадника', ['Душа Драконьего', 'всадника']],
  [64030000, 'Old Dragonslayer Soul', 'Душа Древнего Драконоборца', ['Душа Древнего', 'Драконоборца']],
  [64040000, 'Flexile Sentry Soul', 'Душа Гибкого часового', ['Душа Гибкого', 'часового']],
  [64050000, 'Ruin Sentinel Soul', 'Душа Стража Руин', ['Душа Стража', 'Руин']],
  [64060000, 'Soul of the Lost Sinner', 'Душа Забытой Грешницы', ['Душа Забытой', 'Грешницы']],
  [64070000, "Executioner's Chariot Soul", 'Душа Колесницы палача', ['Душа Колесницы', 'палача']],
  [64080000, "Skeleton Lord's Soul", 'Душа Повелителя скелетов', ['Душа Повелителя', 'скелетов']],
  [64090000, 'Covetous Demon Soul', 'Душа Алчного Демона', ['Душа Алчного', 'Демона']],
  [64100000, 'Mytha- the Baneful Queen Soul', 'Душа Миты, Губительной Королевы', ['Душа', 'Миты']],
  [64110000, 'Smelter Demon Soul', 'Душа Демона из Плавильни', ['Душа Демона', 'из Плавильни']],
  [64120000, 'Old Iron King Soul', 'Душа Старого Железного Короля', ['Душа Железного', 'Короля']],
  [64130000, 'Royal Rat Vanguard Soul', 'Душа Бойца крысиной гвардии', ['Душа Бойца', 'крыс. гвардии']],
  [64140000, 'Soul of the Rotten', 'Душа Гниющего', ['Душа', 'Гниющего']],
  [64150000, 'Scorpioness Najka Soul', 'Душа Скорпиона Нажки', ['Душа Скорпиона', 'Нажки']],
  [64160000, 'Royal Rat Authority Soul', 'Душа Командира крысиной гвардии', ['Душа Командира', 'крыс. гвардии']],
  [64170000, "Soul of the Duke's Dear Freja", 'Душа Возлюбленной Герцога Фреи', ['Душа', 'Фреи']],
  [64180000, 'Looking Glass Knight Soul', 'Душа Зеркального рыцаря', ['Душа Зеркального', 'рыцаря']],
  [64190000, 'Demon of Song Soul', 'Душа Демона Песни', ['Душа Демона', 'Песни']],
  [64200000, 'Soul of Velstadt', 'Душа Вельстадта', ['Душа', 'Вельстадта']],
  [64210000, 'Soul of the King', 'Душа Короля', ['Душа', 'Короля']],
  [64220000, 'Guardian Dragon Soul', 'Душа Дракона-Стража', ['Душа Дракона-', 'Стража']],
  [64230000, 'Ancient Dragon Soul', 'Душа Древнего Дракона', ['Душа Древнего', 'Дракона']],
  [64240000, 'Giant Lord Soul', 'Душа Повелителя гигантов', ['Душа Повелителя', 'гигантов']],
  [64250000, 'Soul of Nashandra', 'Душа Нашандры', ['Душа', 'Нашандры']],
  [64260000, 'Throne Defender Soul', 'Душа Защитника трона', ['Душа Защитника', 'трона']],
  [64270000, 'Throne Watcher Soul', 'Душа Смотрителя трона', ['Душа Смотрителя', 'трона']],
  [64280000, 'Darklurker Soul', 'Душа Прячущегося во тьме', ['Душа Прячущегося', 'во тьме']],
  [64290000, 'Belfry Gargoyle Soul', 'Душа Горгульи с башни', ['Душа Горгульи', 'с башни']],
  [64300000, 'Old Witch Soul', 'Душа Старой Ведьмы', ['Душа Старой', 'Ведьмы']],
  [64310000, 'Old King Soul', 'Душа Старого Короля', ['Душа Старого', 'Короля']],
  [64320000, 'Old Dead One Soul', 'Душа Старого Мертвеца', ['Душа Старого', 'Мертвеца']],
  [64330000, 'Old Paledrake Soul', 'Душа Старого Бледного Дракона', ['Душа Бледного', 'Дракона']],
  [64500000, 'Soul of Sinh- the Slumbering Dragon', 'Душа Сина, Дремлющего дракона', ['Душа', 'Сина']],
  [64510000, 'Soul of the Fume Knight', 'Душа Дымного рыцаря', ['Душа Дымного', 'рыцаря']],
  [64520000, "Soul of Aava- the King's Pet", 'Душа Аавы, питомца короля', ['Душа', 'Аавы']],
  [64530000, 'Soul of Elana- Squalid Queen', 'Душа Скверной королевы Эланы', ['Душа', 'Эланы']],
  [64540000, 'Soul of Nadalia- Bride of Ash', 'Душа Надалии, Невесты Пепла', ['Душа', 'Надалии']],
  [53300000, 'Soul of Nadalia- Bride of Ash', 'Душа Надалии, Невесты Пепла', ['Душа', 'Надалии']],
  [64550000, 'Soul of Alsanna- Silent Oracle', 'Душа Альсанны, Немого Оракула', ['Душа', 'Альсанны']],
  [64560000, 'Soul of Sir Alonne', 'Душа Сэра Алонна', ['Душа Сэра', 'Алонна']],
  [64580000, 'Soul of the Ivory King', 'Душа Короля Слоновой Кости', ['Душа Короля', 'Слоновой Кости']],
  [64590000, "Soul of Zallen- the King's Pet", 'Душа Заллена, питомца короля', ['Душа', 'Заллена']],
  [64600000, 'Loyce Soul', 'Душа Лойс', ['Душа', 'Лойс']],
  [64610000, "Soul of Lud- the King's Pet", 'Душа Луда, питомца короля', ['Душа', 'Луда']],
  [50920000, 'Soul of a Giant', 'Душа гиганта', ['Душа', 'гиганта']],
];

const normSoul = s => String(s || '').toLowerCase().replace(/[,.\-']/g, ' ').replace(/\s+/g, ' ').trim();
const SOUL_BY_ID = new Map();
const SOUL_BY_NAME = new Map();
for (const [id, en, full, lines] of SOUL_TRANSLATIONS) {
  const info = { full, lines };
  SOUL_BY_ID.set(id, info);
  SOUL_BY_NAME.set(normSoul(en), info);
  SOUL_BY_NAME.set(normSoul(full), info);
}

/**
 * Resolves the Russian boss-soul label (`full` and compact 1-2 `lines`) for a trade entry.
 */
export function getTradeSoulInfo(entry) {
  if (Number.isInteger(entry?.material) && SOUL_BY_ID.has(entry.material)) {
    return SOUL_BY_ID.get(entry.material);
  }
  for (const candidate of [entry?.materialName, entry?.condition]) {
    const found = SOUL_BY_NAME.get(normSoul(candidate));
    if (found) return found;
  }
  const fallback = String(entry?.materialName || entry?.condition || 'Душа босса').trim();
  const words = fallback.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const mid = Math.ceil(words.length / 2);
    return { full: fallback, lines: [words.slice(0, mid).join(' '), words.slice(mid).join(' ')] };
  }
  return { full: fallback, lines: [fallback] };
}

/**
 * Drops disabled ShopLineupParam rows (`enable === 1`) and Ornifex's free-first-trade
 * mirror slots (`77602000..77602999`), merging state onto primary rows and refreshing Russian soul names.
 */
export function sanitizeShopEntries(entries) {
  if (!Array.isArray(entries)) return [];
  const byRowId = new Map();
  const filtered = [];
  for (const entry of entries) {
    if (!entry || entry.enable === 1) continue;
    const next = { ...entry };
    if (next.trade) next.materialName = getTradeSoulInfo(next).full;
    filtered.push(next);
    if (Number.isInteger(next.rowId)) byRowId.set(next.rowId, next);
  }
  const drop = new Set();
  for (const entry of filtered) {
    if (!entry.trade || !Number.isInteger(entry.rowId)) continue;
    if (entry.rowId >= 77602000 && entry.rowId < 77603000) {
      const primary = byRowId.get(entry.rowId - 1000);
      if (primary && primary.trade && primary.equipId === entry.equipId && primary.material === entry.material) {
        primary.freeFirstTrade = true;
        if (entry.purchased) primary.purchased = true;
        if (entry.marked && !primary.purchased) primary.marked = true;
        drop.add(entry);
      }
    }
  }
  return filtered.filter(entry => !drop.has(entry));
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
    const candidates = referenced.map(id => shopRows.get(id)).filter(row => row && row.enable !== 1);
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
      if (e.trade) e.materialName = getTradeSoulInfo({
        material: chosen.material,
        materialName: names.get(chosen.material),
        condition: e.condition
      }).full;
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
  // Only include active (enable !== 1) named ordinary rows corroborated by both the reference and binary item ID.
  if (trusted) for (const [id, label] of shopNames) {
    const row=shopRows.get(id), slot=label.match(/^\[([^\]]+)\] (.+)$/);
    if (!row || !slot || row.enable===1 || claims.has(id) || unresolvedRows.has(id) || row.material!==0 || names.get(row.equipId)!==slot[2]) continue;
    const item=items.get(row.equipId);
    if (!item) continue;
    const [merchant,...conditions]=slot[1].split(' - ');
    const files=icons.get(item.iconId);
    entries.push({...row,...item,name:slot[2], original:slot[2], merchant,condition:conditions.join(' - '),
      slot:label,raw:'ShopLineupParam '+id+' '+label,line:-id,paramOnly:true,trade:false,
      quantity:row.quantity===255?'∞':row.quantity,iconFile:files?.length===1?files[0].name:undefined});
  }
  for (const e of entries) e.price = trusted && !e.issue && Number.isInteger(e.base) ? price(e.base, e.rate) : null;
  return {entries: sanitizeShopEntries(entries), diagnostics, conflicts, trusted};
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
  { id: 'catalysts', order: 1, label: 'Катализаторы', icon: './assets/randomizer/cat_catalysts.png' },
  { id: 'bows', order: 2, label: 'Луки и арбалеты', icon: './assets/randomizer/cat_bows.png' },
  { id: 'armor', order: 3, label: 'Броня', icon: './assets/randomizer/cat_armor.png' },
  { id: 'rings', order: 4, label: 'Кольца', icon: './assets/randomizer/cat_rings.png' },
  { id: 'ammo', order: 5, label: 'Боеприпасы', icon: './assets/randomizer/cat_ammo.png' },
  { id: 'consumables', order: 6, label: 'Расходники', icon: './assets/randomizer/cat_consumables.png' },
  { id: 'spells', order: 7, label: 'Заклинания', icon: './assets/randomizer/cat_spells.png' },
  { id: 'stones', order: 8, label: 'Кузнечные камни', icon: './assets/randomizer/cat_stones.png' },
  { id: 'keys', order: 9, label: 'Ключевые предметы', icon: './assets/randomizer/cat_keys.png' }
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
