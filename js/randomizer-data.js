import { getLang, isRu, t } from './i18n.js';

// Scholar PARAM, little-endian extended header and 64-bit row pointers.
// Field offsets correspond to ITEM_PARAM and SHOP_LINEUP_PARAM in the supplied Paramdex.
export function readParam(buffer, type, lang = getLang()) {
  const view = new DataView(buffer);
  const item = type === 'ITEM_PARAM';
  const size = item ? 84 : 36;
  const fail = () => {
    throw new Error(lang === 'ru' ? 'Некорректный формат DS2S ' + type : 'Invalid DS2S ' + type + ' format');
  };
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
  [64000000, 'Soul of the Pursuer', 'Душа Преследователя', ['Душа', 'Преследователя'], 'Soul of the Pursuer', ['Pursuer', 'Soul']],
  [64010000, 'Soul of the Last Giant', 'Душа Последнего Гиганта', ['Душа Последнего', 'Гиганта'], 'Soul of the Last Giant', ['Last Giant', 'Soul']],
  [64020000, 'Dragonrider Soul', 'Душа Драконьего всадника', ['Душа Драконьего', 'всадника'], 'Dragonrider Soul', ['Dragonrider', 'Soul']],
  [64030000, 'Old Dragonslayer Soul', 'Душа Древнего Драконоборца', ['Душа Древнего', 'Драконоборца'], 'Old Dragonslayer Soul', ['Dragonslayer', 'Soul']],
  [64040000, 'Flexile Sentry Soul', 'Душа Гибкого часового', ['Душа Гибкого', 'часового'], 'Flexile Sentry Soul', ['Flexile', 'Sentry Soul']],
  [64050000, 'Ruin Sentinel Soul', 'Душа Стража Руин', ['Душа Стража', 'Руин'], 'Ruin Sentinel Soul', ['Ruin', 'Sentinel Soul']],
  [64060000, 'Soul of the Lost Sinner', 'Душа Забытой Грешницы', ['Душа Забытой', 'Грешницы'], 'Soul of the Lost Sinner', ['Lost Sinner', 'Soul']],
  [64070000, "Executioner's Chariot Soul", 'Душа Колесницы палача', ['Душа Колесницы', 'палача'], "Executioner's Chariot Soul", ['Chariot', 'Soul']],
  [64080000, "Skeleton Lord's Soul", 'Душа Повелителя скелетов', ['Душа Повелителя', 'скелетов'], "Skeleton Lord's Soul", ['Skeleton', "Lord's Soul"]],
  [64090000, 'Covetous Demon Soul', 'Душа Алчного Демона', ['Душа Алчного', 'Демона'], 'Covetous Demon Soul', ['Covetous', 'Demon Soul']],
  [64100000, 'Mytha- the Baneful Queen Soul', 'Душа Миты, Губительной Королевы', ['Душа', 'Миты'], 'Mytha, the Baneful Queen Soul', ['Mytha', 'Soul']],
  [64110000, 'Smelter Demon Soul', 'Душа Демона из Плавильни', ['Душа Демона', 'из Плавильни'], 'Smelter Demon Soul', ['Smelter', 'Demon Soul']],
  [64120000, 'Old Iron King Soul', 'Душа Старого Железного Короля', ['Душа Железного', 'Короля'], 'Old Iron King Soul', ['Old Iron', 'King Soul']],
  [64130000, 'Royal Rat Vanguard Soul', 'Душа Бойца крысиной гвардии', ['Душа Бойца', 'крыс. гвардии'], 'Royal Rat Vanguard Soul', ['Rat Vanguard', 'Soul']],
  [64140000, 'Soul of the Rotten', 'Душа Гниющего', ['Душа', 'Гниющего'], 'Soul of the Rotten', ['The Rotten', 'Soul']],
  [64150000, 'Scorpioness Najka Soul', 'Душа Скорпиона Нажки', ['Душа Скорпиона', 'Нажки'], 'Scorpioness Najka Soul', ['Najka', 'Soul']],
  [64160000, 'Royal Rat Authority Soul', 'Душа Командира крысиной гвардии', ['Душа Командира', 'крыс. гвардии'], 'Royal Rat Authority Soul', ['Rat Authority', 'Soul']],
  [64170000, "Soul of the Duke's Dear Freja", 'Душа Возлюбленной Герцога Фреи', ['Душа', 'Фреи'], "Soul of the Duke's Dear Freja", ['Freja', 'Soul']],
  [64180000, 'Looking Glass Knight Soul', 'Душа Зеркального рыцаря', ['Душа Зеркального', 'рыцаря'], 'Looking Glass Knight Soul', ['Looking Glass', 'Soul']],
  [64190000, 'Demon of Song Soul', 'Душа Демона Песни', ['Душа Демона', 'Песни'], 'Demon of Song Soul', ['Demon of', 'Song Soul']],
  [64200000, 'Soul of Velstadt', 'Душа Вельстадта', ['Душа', 'Вельстадта'], 'Soul of Velstadt', ['Velstadt', 'Soul']],
  [64210000, 'Soul of the King', 'Душа Короля', ['Душа', 'Короля'], 'Soul of the King', ['Soul of', 'the King']],
  [64220000, 'Guardian Dragon Soul', 'Душа Дракона-Стража', ['Душа Дракона-', 'Стража'], 'Guardian Dragon Soul', ['Guardian', 'Dragon Soul']],
  [64230000, 'Ancient Dragon Soul', 'Душа Древнего Дракона', ['Душа Древнего', 'Дракона'], 'Ancient Dragon Soul', ['Ancient', 'Dragon Soul']],
  [64240000, 'Giant Lord Soul', 'Душа Повелителя гигантов', ['Душа Повелителя', 'гигантов'], 'Giant Lord Soul', ['Giant Lord', 'Soul']],
  [64250000, 'Soul of Nashandra', 'Душа Нашандры', ['Душа', 'Нашандры'], 'Soul of Nashandra', ['Nashandra', 'Soul']],
  [64260000, 'Throne Defender Soul', 'Душа Защитника трона', ['Душа Защитника', 'трона'], 'Throne Defender Soul', ['Defender', 'Soul']],
  [64270000, 'Throne Watcher Soul', 'Душа Смотрителя трона', ['Душа Смотрителя', 'трона'], 'Throne Watcher Soul', ['Watcher', 'Soul']],
  [64280000, 'Darklurker Soul', 'Душа Прячущегося во тьме', ['Душа Прячущегося', 'во тьме'], 'Darklurker Soul', ['Darklurker', 'Soul']],
  [64290000, 'Belfry Gargoyle Soul', 'Душа Горгульи с башни', ['Душа Горгульи', 'с башни'], 'Belfry Gargoyle Soul', ['Gargoyle', 'Soul']],
  [64300000, 'Old Witch Soul', 'Душа Старой Ведьмы', ['Душа Старой', 'Ведьмы'], 'Old Witch Soul', ['Old Witch', 'Soul']],
  [64310000, 'Old King Soul', 'Душа Старого Короля', ['Душа Старого', 'Короля'], 'Old King Soul', ['Old King', 'Soul']],
  [64320000, 'Old Dead One Soul', 'Душа Старого Мертвеца', ['Душа Старого', 'Мертвеца'], 'Old Dead One Soul', ['Old Dead', 'One Soul']],
  [64330000, 'Old Paledrake Soul', 'Душа Старого Бледного Дракона', ['Душа Бледного', 'Дракона'], 'Old Paledrake Soul', ['Paledrake', 'Soul']],
  [64500000, 'Soul of Sinh- the Slumbering Dragon', 'Душа Сина, Дремлющего дракона', ['Душа', 'Сина'], 'Soul of Sinh, the Slumbering Dragon', ['Sinh', 'Soul']],
  [64510000, 'Soul of the Fume Knight', 'Душа Дымного рыцаря', ['Душа Дымного', 'рыцаря'], 'Soul of the Fume Knight', ['Fume Knight', 'Soul']],
  [64520000, "Soul of Aava- the King's Pet", 'Душа Аавы, питомца короля', ['Душа', 'Аавы'], "Soul of Aava, the King's Pet", ['Aava', 'Soul']],
  [64530000, 'Soul of Elana- Squalid Queen', 'Душа Скверной королевы Эланы', ['Душа', 'Эланы'], 'Soul of Elana, Squalid Queen', ['Elana', 'Soul']],
  [64540000, 'Soul of Nadalia- Bride of Ash', 'Душа Надалии, Невесты Пепла', ['Душа', 'Надалии'], 'Soul of Nadalia, Bride of Ash', ['Nadalia', 'Soul']],
  [53300000, 'Soul of Nadalia- Bride of Ash', 'Душа Надалии, Невесты Пепла', ['Душа', 'Надалии'], 'Soul of Nadalia, Bride of Ash', ['Nadalia', 'Soul']],
  [64550000, 'Soul of Alsanna- Silent Oracle', 'Душа Альсанны, Немого Оракула', ['Душа', 'Альсанны'], 'Soul of Alsanna, Silent Oracle', ['Alsanna', 'Soul']],
  [64560000, 'Soul of Sir Alonne', 'Душа Сэра Алонна', ['Душа Сэра', 'Алонна'], 'Soul of Sir Alonne', ['Sir Alonne', 'Soul']],
  [64580000, 'Soul of the Ivory King', 'Душа Короля Слоновой Кости', ['Душа Короля', 'Слоновой Кости'], 'Soul of the Ivory King', ['Ivory King', 'Soul']],
  [64590000, "Soul of Zallen- the King's Pet", 'Душа Заллена, питомца короля', ['Душа', 'Заллена'], "Soul of Zallen, the King's Pet", ['Zallen', 'Soul']],
  [64600000, 'Loyce Soul', 'Душа Лойс', ['Душа', 'Лойс'], 'Loyce Soul', ['Loyce', 'Soul']],
  [64610000, "Soul of Lud- the King's Pet", 'Душа Луда, питомца короля', ['Душа', 'Луда'], "Soul of Lud, the King's Pet", ['Lud', 'Soul']],
  [50920000, 'Soul of a Giant', 'Душа гиганта', ['Душа', 'гиганта'], 'Soul of a Giant', ['Giant', 'Soul']],
];

const normSoul = s => String(s || '').toLowerCase().replace(/[,.\-']/g, ' ').replace(/\s+/g, ' ').trim();
const SOUL_BY_ID = new Map();
const SOUL_BY_NAME = new Map();
for (const [id, enRaw, ruFull, ruLines, enFull, enLines] of SOUL_TRANSLATIONS) {
  const info = { ru: { full: ruFull, lines: ruLines }, en: { full: enFull, lines: enLines } };
  SOUL_BY_ID.set(id, info);
  SOUL_BY_NAME.set(normSoul(enRaw), info);
  SOUL_BY_NAME.set(normSoul(enFull), info);
  SOUL_BY_NAME.set(normSoul(ruFull), info);
}

/**
 * Resolves the localized boss-soul label (`full` and compact 1-2 `lines`) for a trade entry.
 */
export function getTradeSoulInfo(entry, lang = getLang()) {
  const key = lang === 'ru' ? 'ru' : 'en';
  if (Number.isInteger(entry?.material) && SOUL_BY_ID.has(entry.material)) {
    return SOUL_BY_ID.get(entry.material)[key];
  }
  for (const candidate of [entry?.materialName, entry?.condition]) {
    const found = SOUL_BY_NAME.get(normSoul(candidate));
    if (found) return found[key];
  }
  const fallback = String(entry?.materialName || entry?.condition || (key === 'ru' ? 'Душа босса' : 'Boss Soul')).trim();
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

export function matchShops(sheet, shopRows, items, shopRef, itemRef, icons, provenance, lang = getLang()) {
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
      }, lang).full;
    } else {
      candidates.forEach(row=>unresolvedRows.add(row.rowId));
      if (referenced.length && !matches.length) conflicts++;
      e.issue = matches.length
        ? (lang === 'ru' ? 'Несколько слотов' : 'Multiple slots')
        : (lang === 'ru' ? 'Слот не сопоставлен' : 'Slot not matched');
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
    for (const entry of group) entry.issue = lang === 'ru' ? 'Повторная привязка к слоту' : 'Duplicate slot binding';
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

const normBossKey = s => String(s || '')
  .toLowerCase()
  .replace(/['’`,.\-/]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

// Map normalized Enemy Randomizer ARENA labels (single & multi-slot arenas) to tracker card IDs
const ARENA_NAME_TO_CARD_ID = Object.entries({
  'last giant': 'b_last_giant',
  'dragonrider': 'b_dragonrider',
  'lost sinner': 'b_lost_sinner',
  'the lost sinner': 'b_lost_sinner',
  'scorpioness najka': 'b_scorpioness_najka',
  'the congregation': 'b_prowling_magus',
  'prowling magus': 'b_prowling_magus',
  'prowling magus and congregation': 'b_prowling_magus',
  'the dukes dear freja': 'b_freja',
  'the duke s dear freja': 'b_freja',
  'dukes dear freja': 'b_freja',
  'skeleton lords 1': 'b_skeleton_lords',
  'skeleton lords 2': 'b_skeleton_lords',
  'skeleton lords 3': 'b_skeleton_lords',
  'skeleton lords': 'b_skeleton_lords',
  'covetous demon': 'b_covetous_demon',
  'mytha the baneful queen': 'b_mytha',
  'old iron king': 'b_old_iron_king',
  'the rotten': 'b_rotten',
  'twin dragonrider halberd': 'b_twin_dragonriders',
  'twin dragonrider bow': 'b_twin_dragonriders',
  'twin dragonriders': 'b_twin_dragonriders',
  'looking glass knight': 'b_looking_glass_knight',
  'demon of song': 'b_demon_of_song',
  'velstadt the royal aegis': 'b_velstadt',
  'guardian dragon': 'b_guardian_dragon',
  'giant lord': 'b_giant_lord',
  'throne defender': 'b_throne_duo',
  'throne watcher': 'b_throne_duo',
  'nashandra': 'b_nashandra',
  'the pursuer': 'b_pursuer',
  'pursuer': 'b_pursuer',
  'old dragonslayer': 'b_old_dragonslayer',
  'flexile sentry': 'b_flexile_sentry',
  'ruin sentinels 1': 'b_ruin_sentinels',
  'ruin sentinels 2': 'b_ruin_sentinels',
  'ruin sentinels 3': 'b_ruin_sentinels',
  'ruin sentinels': 'b_ruin_sentinels',
  'belfry gargoyles 1': 'b_belfry_gargoyles',
  'belfry gargoyles 2': 'b_belfry_gargoyles',
  'belfry gargoyles 3': 'b_belfry_gargoyles',
  'belfry gargoyles 4': 'b_belfry_gargoyles',
  'belfry gargoyles 5': 'b_belfry_gargoyles',
  'belfry gargoyles': 'b_belfry_gargoyles',
  'executioner chariot': 'b_chariot',
  'executioner s chariot': 'b_chariot',
  'royal rat authority': 'b_royal_rat_authority',
  'royal rat vanguard': 'b_royal_rat_vanguard',
  'smelter demon': 'b_smelter_demon',
  'ancient dragon': 'b_ancient_dragon',
  'darklurker': 'b_darklurker',
  'vendrick': 'b_vendrik',
  'aldia scholar of the first sin': 'b_aldia',
  'ganksquad rhoy': 'b_gank_squad',
  'ganksquad varg': 'b_gank_squad',
  'ganksquad graverobber': 'b_gank_squad',
  'ganksquad cerah': 'b_gank_squad',
  'elana the squalid queen': 'b_elana',
  'sinh the slumbering dragon': 'b_sinh',
  'fume knight': 'b_fume_knight',
  'sir alonne': 'b_sir_alonne',
  'blue smelter demon': 'b_blue_smelter_demon',
  'aged smelter demon': 'b_blue_smelter_demon',
  'aava the king s pet': 'b_aava',
  'lud the king s pet': 'b_lud_and_zallen',
  'zallen the king s pet': 'b_lud_and_zallen',
  'lud and zallen': 'b_lud_and_zallen',
  'burnt ivory king': 'b_burnt_ivory_king'
}).reduce((map, [k, v]) => map.set(normBossKey(k), v), new Map());

const REPLACEMENT_SPEC_LIST = [
  ['last giant', { bossId: 'last_giant', paramIds: [3096] }],
  ['the last giant', { bossId: 'last_giant', paramIds: [3096] }],
  ['dragonrider', { bossId: 'dragonrider', paramIds: [6115] }],
  ['the lost sinner', { bossId: 'lost_sinner', paramIds: [6260] }],
  ['lost sinner', { bossId: 'lost_sinner', paramIds: [6260] }],
  ['scorpioness najka', { bossId: 'scorpioness_najka', paramIds: [5030] }],
  ['prowling magus', { bossId: 'prowling_magus' }],
  ['the congregation', { bossId: 'prowling_magus' }],
  ['prowling magus and congregation', { bossId: 'prowling_magus' }],
  ['the duke s dear freja', { bossId: 'freja' }],
  ['dukes dear freja', { bossId: 'freja' }],
  ['freja', { bossId: 'freja' }],
  ['skeleton lord', { bossId: 'skeleton_lords', paramIds: [1540], customName: 'Повелитель скелетов' }],
  ['skeleton lords', { bossId: 'skeleton_lords' }],
  ['covetous demon', { bossId: 'covetous_demon' }],
  ['mytha the baneful queen', { bossId: 'mytha' }],
  ['old iron king', { bossId: 'old_iron_king', paramIds: [6070] }],
  ['the rotten', { bossId: 'rotten', paramIds: [3260] }],
  ['rotten', { bossId: 'rotten', paramIds: [3260] }],
  ['twin dragonriders', { bossId: 'twin_dragonriders' }],
  ['looking glass knight', { bossId: 'looking_glass_knight', paramIds: [5040] }],
  ['demon of song', { bossId: 'demon_of_song' }],
  ['velstadt the royal aegis', { bossId: 'velstadt', paramIds: [3330] }],
  ['guardian dragon', { bossId: 'guardian_dragon', paramIds: [2120] }],
  ['giant lord', { bossId: 'giant_lord', paramIds: [3097] }],
  ['throne defender', { bossId: 'throne_duo', paramIds: [3320], customName: 'Защитник трона' }],
  ['throne watcher', { bossId: 'throne_duo', paramIds: [3340], customName: 'Смотритель трона' }],
  ['nashandra', { bossId: 'nashandra' }],
  ['the pursuer', { bossId: 'pursuer', paramIds: [3180] }],
  ['pursuer', { bossId: 'pursuer', paramIds: [3180] }],
  ['old dragonslayer', { bossId: 'old_dragonslayer', paramIds: [6250] }],
  ['flexile sentry', { bossId: 'flexile_sentry', paramIds: [3033] }],
  ['ruin sentinel', { bossId: 'ruin_sentinels', customName: 'Страж Руин' }],
  ['ruin sentinels', { bossId: 'ruin_sentinels' }],
  ['belfry gargoyle', { bossId: 'belfry_gargoyles', customName: 'Горгулья с башни' }],
  ['belfry gargoyles', { bossId: 'belfry_gargoyles' }],
  ['executioner chariot', { bossId: 'chariot' }],
  ['executioner s chariot', { bossId: 'chariot' }],
  ['royal rat authority', { bossId: 'royal_rat_authority' }],
  ['royal rat vanguard', { bossId: 'royal_rat_vanguard' }],
  ['smelter demon', { bossId: 'smelter_demon', paramIds: [3050] }],
  ['ancient dragon', { bossId: 'ancient_dragon' }],
  ['darklurker', { bossId: 'darklurker', paramIds: [5061] }],
  ['vendrick', { bossId: 'vendrik', paramIds: [5146] }],
  ['aldia scholar of the first sin', { bossId: 'aldia', paramIds: [6920] }],
  ['ganksquad', { bossId: 'gank_squad' }],
  ['elana squalid queen', { bossId: 'elana', paramIds: [6820] }],
  ['elana the squalid queen', { bossId: 'elana', paramIds: [6820] }],
  ['sinh the slumbering dragon', { bossId: 'sinh', paramIds: [6810] }],
  ['fume knight', { bossId: 'fume_knight' }],
  ['sir alonne', { bossId: 'sir_alonne', paramIds: [6800] }],
  ['blue smelter demon', { bossId: 'blue_smelter_demon', paramIds: [3052] }],
  ['aged smelter demon', { bossId: 'blue_smelter_demon' }],
  ['aava the king s pet', { bossId: 'aava', paramIds: [6791] }],
  ['lud zallen the king s pets', { bossId: 'lud_and_zallen', paramIds: [6790], customName: 'Луд и Заллен, питомцы короля' }],
  ['lud and zallen', { bossId: 'lud_and_zallen', paramIds: [6790], customName: 'Луд и Заллен, питомцы короля' }],
  ['lud the king s pet', { bossId: 'lud_and_zallen', customName: 'Луд, питомец короля' }],
  ['zallen the king s pet', { bossId: 'lud_and_zallen', customName: 'Заллен, питомец короля' }],
  ['burnt ivory king', { bossId: 'burnt_ivory_king', paramIds: [6900] }]
];

const REPLACEMENT_BY_NAME = new Map();
const REPLACEMENT_BY_PARAM_ID = new Map();
for (const [label, spec] of REPLACEMENT_SPEC_LIST) {
  REPLACEMENT_BY_NAME.set(normBossKey(label), spec);
  if (Array.isArray(spec.paramIds)) {
    for (const pid of spec.paramIds) REPLACEMENT_BY_PARAM_ID.set(pid, spec);
  }
}

/**
 * Resolves all bosses spawned in an arena from parsed Enemy Randomizer cheatsheet entries.
 */
export function resolveArenaBosses(cardId, parsedBosses, ds2Bosses) {
  if (!cardId || !Array.isArray(parsedBosses) || !parsedBosses.length) return [];
  const bossById = new Map((Array.isArray(ds2Bosses) ? ds2Bosses : []).map(b => [b.id, b]));
  const matchingEntries = parsedBosses.filter(entry => ARENA_NAME_TO_CARD_ID.get(normBossKey(entry?.arena)) === cardId);
  if (!matchingEntries.length) return [];

  const collapsed = new Map();
  for (const entry of matchingEntries) {
    const spec = REPLACEMENT_BY_NAME.get(normBossKey(entry.replacement)) ||
      (Number.isInteger(entry.replacementId) ? REPLACEMENT_BY_PARAM_ID.get(entry.replacementId) : null);
    const baseBoss = spec ? bossById.get(spec.bossId) : null;

    let resolvedObj;
    if (baseBoss) {
      const displayName = spec.customName || baseBoss.name;
      resolvedObj = {
        ...baseBoss,
        name: displayName,
        ...(spec.customName ? { customName: spec.customName } : {}),
        fromRandomizer: true
      };
    } else {
      const fallbackName = String(entry.replacement || t('worker.unknownEnemy')).trim();
      resolvedObj = {
        id: 'custom_rz_' + (entry.replacementId || normBossKey(fallbackName).replace(/\s+/g, '_')),
        name: fallbackName,
        icon: './assets/images/channel_logo.jpg',
        category: t('worker.eliteEnemy'),
        resistances: null,
        fromRandomizer: true
      };
    }

    const dedupeKey = `${resolvedObj.id}::${resolvedObj.name}`;
    const existing = collapsed.get(dedupeKey);
    if (existing) {
      existing.count = (existing.count || 1) + 1;
    } else {
      collapsed.set(dedupeKey, { ...resolvedObj, count: 1 });
    }
  }

  return Array.from(collapsed.values());
}
