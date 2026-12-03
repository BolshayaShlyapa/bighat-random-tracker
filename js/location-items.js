import { bundledIcons, iconBlob } from './bundled-icons.js';
import { sortShopEntries } from './randomizer-data.js';
import { getActiveTierlist, isTierlistFavorite } from './tierlists.js';
import { t } from './i18n.js';

export const locTileWidth = 144;
export const locTileHeight = 138;

const LOCATION_ITEM_RULES = {
  loc_mezhdumire: { roots: ['Things Betwixt'] },
  loc_madzhula: { roots: ['Majula'] },
  loc_les_pavshikh_gigantov: { roots: ['Forest of Fallen Giants'] },
  loc_ognennaia_bashnia_kheida: {
    roots: ["Heide's Tower of Flame", 'Unseen Path to Heide'],
    exclude: /cathedral of blue|targray|old dragonslayer/i
  },
  loc_sobor_lazurnogo_puti: {
    roots: ["Heide's Tower of Flame"],
    include: /cathedral of blue|targray|old dragonslayer/i
  },
  loc_bezliudnaia_pristan: { roots: ["No-man's Wharf"] },
  loc_zabytaia_krepost: {
    roots: ['Lost Bastille'],
    exclude: /belfry luna|sinner's rise|lost sinner/i
  },
  loc_bashnia_luny: {
    roots: ['Lost Bastille'],
    include: /belfry luna/i
  },
  loc_kholm_greshnikov: {
    roots: ['Lost Bastille'],
    include: /sinner's rise|lost sinner/i
  },
  loc_temnolese: {
    roots: ['Path to Shaded Woods', 'Shaded Woods'],
    include: /^Path to Shaded Woods|majula to crossroads/i
  },
  loc_istinnoe_temnolese: {
    roots: ['Shaded Woods'],
    exclude: /majula to crossroads|shrine of winter|path to drangleic castle/i
  },
  loc_mogila_sviatykh: { roots: ['Grave of Saints'] },
  loc_pomoika: {
    roots: ['The Gutter'],
    exclude: /black gulch|rotten's arena/i
  },
  loc_chernaia_rasselina: {
    roots: ['The Gutter'],
    include: /black gulch|rotten's arena/i
  },
  loc_roshcha_ohotnika: {
    roots: ["Huntman's Copse"],
    exclude: /chariot|purgatory/i
  },
  loc_chistilishche_nezhiti: {
    roots: ["Huntman's Copse"],
    include: /chariot|purgatory/i
  },
  loc_dolina_zhatvy: {
    roots: ['Earthen Peak'],
    include: /harvest valley|poison valley|first tunnel|boarded up walls|artificial undead|sunlight altar|solitary room outside earthen peak/i
  },
  loc_zemlianoi_pik: {
    roots: ['Earthen Peak'],
    exclude: /harvest valley|poison valley|first tunnel|boarded up walls|artificial undead|sunlight altar|solitary room outside earthen peak/i
  },
  loc_zheleznaia_tsitadel: {
    roots: ['Iron Keep'],
    exclude: /belfry sol/i
  },
  loc_bashnia_solntsa: {
    roots: ['Iron Keep'],
    include: /belfry sol/i
  },
  loc_dveri_farrosa: { roots: ['Doors of Pharros'] },
  loc_bukhta_braitstoun_tselldora: { roots: ['Brightstone Cove'] },
  loc_lichnye_palaty_lorda: {
    roots: ['Brightstone Cove'],
    include: /freja's pit|lord's private/i
  },
  loc_khram_zimy: {
    roots: ['Shaded Woods'],
    include: /shrine of winter|path to drangleic castle/i
  },
  loc_zamok_dranglik: {
    roots: ['Drangleic Castle'],
    exclude: /after mirror knight|king's passage/i
  },
  loc_korolevskii_prokhod: {
    roots: ['Drangleic Castle'],
    include: /after mirror knight|king's passage/i
  },
  loc_khram_amany: { roots: ['Shrine of Amana'] },
  loc_sklep_nezhiti: { roots: ['Undead Crypt'] },
  loc_tsitadel_aldii: { roots: ["Aldia's Keep"] },
  loc_gnezdo_drakona: {
    roots: ['Dragon Aerie'],
    exclude: /dragon shrine|petrified egg/i
  },
  loc_khram_drakona: {
    roots: ['Dragon Aerie'],
    include: /dragon shrine|petrified egg/i
  },
  loc_pamiat_vammara: {
    roots: ["Giant's Memory"],
    include: /memory of vammar/i
  },
  loc_pamiat_orro: {
    roots: ["Giant's Memory"],
    include: /memory of orro/i
  },
  loc_pamiat_dzheita: {
    roots: ["Giant's Memory"],
    include: /memory of jeigh/i
  },
  loc_shulva_sviashchennyi_gorod: {
    roots: ['Shulva'],
    exclude: /sanctum interior|dragon's sanctum|sanctum knight|priestess room|hidden sanctum|dragonstone|cave of the dead/i
  },
  loc_sviatilishche_drakona: {
    roots: ['Shulva'],
    include: /sanctum interior|dragon's sanctum|sanctum knight|priestess room|hidden sanctum|dragonstone/i,
    exclude: /cave of the dead/i
  },
  loc_peshchera_mertvykh: {
    roots: ['Shulva'],
    include: /cave of the dead/i
  },
  loc_mglistaia_bashnia: {
    roots: ['Brume Tower'],
    exclude: /iron passage|memory of the old iron king/i
  },
  loc_pamiat_starogo_zheleznogo_korolia: {
    roots: ['Brume Tower'],
    include: /memory of the old iron king/i
  },
  loc_zheleznyi_prokhod: {
    roots: ['Brume Tower'],
    include: /iron passage/i
  },
  loc_ledianaia_eleum_lois: {
    roots: ['Eleum Loyce'],
    exclude: /frigid outskirts|alsanna's hall|grand cathedral/i
  },
  loc_bolshoi_sobor: {
    roots: ['Eleum Loyce'],
    include: /alsanna's hall|grand cathedral/i
  },
  loc_kholodnye_okrainy: {
    roots: ['Eleum Loyce'],
    include: /frigid outskirts/i
  }
};

const normName = s => String(s || '').replaceAll(',', '').replace(/\s+/g, ' ').trim().toLowerCase();

const ITEM_ID_TO_ICON_ID_ALIAS = new Map([
  [1831000, 1830000],
  [1911000, 1910000],
  [53300000, 64250000],
  [60405010, 60405000],
  [60406010, 60406000],
  [64210000, 64060000],
  [64240000, 64060000],
  [64580000, 64060000],
  [64260000, 64200000],
  [64270000, 64200000],
  [64510000, 64200000],
  [64530000, 64250000],
  [64540000, 64250000],
  [64550000, 64250000]
]);

function resolveFallbackIconId(itemId, iconIdx) {
  if (!Number.isInteger(itemId) || !iconIdx) return null;
  if (iconIdx[itemId]) return itemId;
  const aliased = ITEM_ID_TO_ICON_ID_ALIAS.get(itemId);
  if (aliased != null && iconIdx[aliased]) return aliased;
  if (itemId >= 40000000 && itemId < 41000000) {
    const baseRingId = itemId - (itemId % 10);
    if (iconIdx[baseRingId]) return baseRingId;
  }
  if (itemId >= 64000000 && itemId < 64700000 && iconIdx[64000000]) {
    return 64000000;
  }
  return null;
}

/**
 * Infers ITEM_PARAM category (0..9) from DS2 itemId when loading older saves without stored category.
 */
function inferCategoryFromItemId(itemId) {
  if (!Number.isInteger(itemId)) return 8;
  if (itemId >= 1000000 && itemId < 10000000) return 0;
  if (itemId >= 11000000 && itemId < 12000000) return 1;
  if (itemId >= 21000000 && itemId < 28000000) return 2;
  if (itemId >= 31000000 && itemId < 36000000) return 9;
  if (itemId >= 40000000 && itemId < 43000000) return 7;
  if (itemId >= 60760000 && itemId <= 60960000) return 6;
  return 8;
}

let catalogPromise = null;
let itemCatalog = null;

/**
 * Preloads ItemParam.txt + bundledIcons for location item categorization and legacy icon fallback.
 */
export function loadLocationItemCatalog() {
  if (itemCatalog) return Promise.resolve(itemCatalog);
  if (catalogPromise) return catalogPromise;
  catalogPromise = Promise.all([
    fetch(new URL('../assets/randomizer/ItemParam.txt', import.meta.url)).then(r => {
      if (!r.ok) throw new Error('ItemParam.txt HTTP ' + r.status);
      return r.text();
    }),
    bundledIcons()
  ]).then(([paramText, iconIdx]) => {
    const byName = new Map();
    const byId = new Map();
    for (const line of paramText.trim().split(/\r?\n/)) {
      const m = line.match(/^(\d+)\s+(.+)$/);
      if (!m) continue;
      const itemId = Number(m[1]);
      const iconId = resolveFallbackIconId(itemId, iconIdx);
      const iconFile = iconId != null ? iconIdx[iconId]?.path : undefined;
      const category = inferCategoryFromItemId(itemId);
      const record = { itemId, iconId, iconFile, category };
      byId.set(itemId, record);
      const key = normName(m[2]);
      if (key && !byName.has(key)) byName.set(key, record);
    }
    itemCatalog = { byName, byId };
    return itemCatalog;
  }).catch(() => {
    catalogPromise = null;
    return null;
  });
  return catalogPromise;
}

export function supportsLocationItems(card) {
  return Boolean(card && Object.hasOwn(LOCATION_ITEM_RULES, card.id));
}

export function resolveLocationCardIdForEntry(entry) {
  if (!entry) return null;
  for (const [cardId, rule] of Object.entries(LOCATION_ITEM_RULES)) {
    if (matchesLocationRule(entry, rule)) return cardId;
  }
  return null;
}

function matchesLocationRule(entry, rule) {
  if (!entry || !rule) return false;
  const loc = String(entry.location || '').trim();
  const root = loc.split(' - ')[0].trim().toLowerCase();
  const rootMatch = rule.roots.some(r => r.toLowerCase() === root);
  if (!rootMatch) return false;

  const haystack = `${loc} ${String(entry.description || '')}`.trim();
  if (rule.include && !rule.include.test(haystack)) return false;
  if (rule.exclude && rule.exclude.test(haystack)) return false;
  return true;
}

/**
 * Resolves and categorizes all randomized pickup items belonging to a location card.
 */
export function getLocationEntries(cardId, snapshot) {
  const rule = LOCATION_ITEM_RULES[cardId];
  if (!rule || !Array.isArray(snapshot?.locations)) return [];

  const out = [];
  snapshot.locations.forEach((entry, idx) => {
    if (!matchesLocationRule(entry, rule)) return;
    const key = normName(entry.name);
    const meta = (Number.isInteger(entry.itemId) ? itemCatalog?.byId.get(entry.itemId) : null)
      || itemCatalog?.byName.get(key)
      || itemCatalog?.byName.get(key.replace(/\s*\+\d+$/, ''))
      || null;

    const itemId = entry.itemId ?? meta?.itemId;
    const iconId = entry.iconId ?? meta?.iconId ?? itemId;
    const iconFile = entry.iconFile ?? meta?.iconFile;
    const category = entry.category ?? meta?.category ?? inferCategoryFromItemId(itemId);

    out.push({
      line: entry.line ?? (100000 + idx),
      name: String(entry.name || '').trim(),
      quantity: entry.quantity ?? 1,
      original: String(entry.original || '').trim(),
      location: entry.location,
      description: String(entry.description || '').trim(),
      itemId,
      iconId,
      iconFile,
      category,
      price: null,
      hidePrice: true,
      isLocationItem: true
    });
  });

  return sortShopEntries(out);
}

const locIcons = new Map();
let locTextures, locCellTile, locCardBg;

const loadImg = src => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Failed to load ' + src));
  img.src = src;
});

function getAdaptedLocationBg(cardBg) {
  if (locCardBg) return locCardBg;
  const c = document.createElement('canvas');
  c.width = locTileWidth;
  c.height = locTileHeight;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#080808';
  ctx.fillRect(0, 0, locTileWidth, locTileHeight);
  const sw = cardBg.width, sh = cardBg.height;
  const ox = 2, oy = 2, w = locTileWidth - 4, h = locTileHeight - 4;
  const s = 12, d = 7;
  ctx.drawImage(cardBg, 0, 0, s, s, ox, oy, d, d);
  ctx.drawImage(cardBg, sw - s, 0, s, s, ox + w - d, oy, d, d);
  ctx.drawImage(cardBg, 0, sh - s, s, s, ox, oy + h - d, d, d);
  ctx.drawImage(cardBg, sw - s, sh - s, s, s, ox + w - d, oy + h - d, d, d);
  ctx.drawImage(cardBg, s, 0, sw - s * 2, s, ox + d, oy, w - d * 2, d);
  ctx.drawImage(cardBg, s, sh - s, sw - s * 2, s, ox + d, oy + h - d, w - d * 2, d);
  ctx.drawImage(cardBg, 0, s, s, sh - s * 2, ox, oy + d, d, h - d * 2);
  ctx.drawImage(cardBg, sw - s, s, s, sh - s * 2, ox + w - d, oy + d, d, h - d * 2);
  ctx.drawImage(cardBg, s, s, sw - s * 2, sh - s * 2, ox + d, oy + d, w - d * 2, h - d * 2);
  locCardBg = c;
  return locCardBg;
}

function getAdaptedLocationCell(cell) {
  if (locCellTile) return locCellTile;
  const targetW = 124, targetH = 122;
  const tileC = document.createElement('canvas');
  tileC.width = targetW;
  tileC.height = targetH;
  const tctx = tileC.getContext('2d');
  tctx.imageSmoothingEnabled = true;
  tctx.imageSmoothingQuality = 'high';

  const scale = targetH / cell.height;
  const nativeW = Math.min(cell.width, Math.round(targetW / scale));
  const half = Math.floor(nativeW / 2);
  const overlap = Math.min(20, Math.floor((cell.width - half) / 2));
  const sliceW = half + overlap;

  const leftC = document.createElement('canvas');
  leftC.width = sliceW; leftC.height = cell.height;
  leftC.getContext('2d').drawImage(cell, 0, 0, sliceW, cell.height, 0, 0, sliceW, cell.height);

  const rightC = document.createElement('canvas');
  rightC.width = sliceW; rightC.height = cell.height;
  const rctx = rightC.getContext('2d');
  rctx.drawImage(cell, cell.width - sliceW, 0, sliceW, cell.height, 0, 0, sliceW, cell.height);

  const maskC = document.createElement('canvas');
  maskC.width = sliceW; maskC.height = cell.height;
  const mctx = maskC.getContext('2d');
  const grad = mctx.createLinearGradient(0, 0, overlap * 2, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,1)');
  mctx.fillStyle = grad;
  mctx.fillRect(0, 0, overlap * 2, cell.height);
  mctx.fillStyle = 'rgba(0,0,0,1)';
  mctx.fillRect(overlap * 2, 0, sliceW - overlap * 2, cell.height);

  rctx.globalCompositeOperation = 'destination-in';
  rctx.drawImage(maskC, 0, 0);

  const combined = document.createElement('canvas');
  combined.width = nativeW; combined.height = cell.height;
  const cctx = combined.getContext('2d');
  cctx.drawImage(leftC, 0, 0);
  cctx.drawImage(rightC, nativeW - sliceW, 0);

  tctx.drawImage(combined, 0, 0, nativeW, cell.height, 0, 0, targetW, targetH);
  locCellTile = tileC;
  return locCellTile;
}

async function loadLocationSprite(id, hint, fallbackIds) {
  const file = await iconBlob(id, hint, fallbackIds);
  if (!file) return null;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  try {
    const bitmap = await createImageBitmap(file);
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      ctx.drawImage(img, 0, 0);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  if (!canvas.width || !canvas.height) return null;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let left = canvas.width, top = canvas.height, right = -1, bottom = -1;
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    if (data[(y * canvas.width + x) * 4 + 3] < 5) continue;
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  return right < left ? null : { canvas, left, top, w: right - left + 1, h: bottom - top + 1 };
}

/**
 * Renders a compact DS2 item tile without bottom price caption for location loot grids.
 */
export async function drawLocationCard(entry, options = {}) {
  locTextures ??= Promise.all(['item_card_bg', 'cell', 'pedestal', 'infinity_4'].map(n => loadImg('./assets/randomizer/' + n + '.png')));
  const id = entry.iconId;
  const key = Number.isInteger(id) ? id : entry.iconFile || null;
  if (key != null && !locIcons.has(key)) {
    const pending = loadLocationSprite(id, entry.iconFile, [entry.itemId]).then(res => {
      if (!res && locIcons.get(key) === pending) locIcons.delete(key);
      return res;
    }).catch(() => {
      if (locIcons.get(key) === pending) locIcons.delete(key);
      return null;
    });
    locIcons.set(key, pending);
  }

  const [[cardBg, cell, pedestal, infinityIcon], icon] = await Promise.all([locTextures, key != null ? locIcons.get(key) : null]);
  const canvas = document.createElement('canvas');
  canvas.width = locTileWidth;
  canvas.height = locTileHeight;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const purchased = Boolean(entry.purchased);
  ctx.drawImage(getAdaptedLocationBg(cardBg), 0, 0);
  ctx.drawImage(getAdaptedLocationCell(cell), 10, 8);
  if (purchased) ctx.filter = 'grayscale(1) brightness(0.55)';
  ctx.drawImage(pedestal, 21, 83, 102, 46);
  if (icon) {
    const scale = Math.min(100 / icon.w, 102 / icon.h);
    const w = icon.w * scale, h = icon.h * scale;
    ctx.drawImage(icon.canvas, icon.left, icon.top, icon.w, icon.h, (locTileWidth - w) / 2, 113 - h, w, h);
  } else {
    ctx.font = '40px Georgia';
    ctx.fillStyle = '#a9a192';
    ctx.textAlign = 'center';
    ctx.fillText('◇', 72, 83);
  }
  ctx.filter = 'none';

  const drawQty = (value, color) => {
    ctx.font = '34px Georgia';
    ctx.textAlign = 'right';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#15120e';
    ctx.strokeText(value, 129, 123, 116);
    ctx.fillStyle = color;
    ctx.fillText(value, 129, 123, 116);
  };
  if (purchased) {
    drawQty('0', '#a8a399');
  } else if (entry.quantity === '∞' && infinityIcon) {
    ctx.drawImage(infinityIcon, 91, 95, 48, 32);
  } else {
    drawQty(String(entry.quantity ?? '?'), '#e3dfd4');
  }

  const activeTier = isTierlistFavorite(entry) ? getActiveTierlist() : null;
  if (options.includeTierStar && activeTier) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 9.5 : 4.3;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const sx = 22 + Math.cos(angle) * r;
      const sy = 22 + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#15120e';
    if (!purchased) {
      ctx.shadowColor = 'rgba(255, 224, 115, 0.9)';
      ctx.shadowBlur = 9;
    }
    ctx.stroke();
    ctx.fillStyle = purchased ? '#7a6c45' : '#ffe48a';
    ctx.fill();
    ctx.restore();
  }

  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', [
    entry.name,
    purchased ? '0' : (entry.quantity ?? '?'),
    purchased ? t('shop.collected') : '',
    activeTier ? '★ ' + activeTier.label : ''
  ].filter(Boolean).join(' · '));
  return canvas;
}

/**
 * Stitches location tiles into rows for full-grid PNG export/preview.
 */
export async function locationRows(blocks, columns = 10) {
  const result = [];
  let row = [];
  async function flush() {
    if (!row.length) return;
    const tiles = await Promise.all(row.map(b => drawLocationCard(b.shopEntry, { includeTierStar: true })));
    const canvas = document.createElement('canvas');
    canvas.width = tiles.length * locTileWidth;
    canvas.height = locTileHeight;
    const ctx = canvas.getContext('2d');
    tiles.forEach((tile, i) => ctx.drawImage(tile, locTileWidth * i, 0));
    result.push({ image: canvas.toDataURL() });
    row = [];
  }
  for (const block of blocks) {
    if (block.shopEntry) {
      row.push(block);
      if (row.length === columns) await flush();
    } else {
      await flush();
      result.push(block);
    }
  }
  await flush();
  return result;
}
