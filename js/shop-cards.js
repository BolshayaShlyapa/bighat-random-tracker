import {iconBlob} from './bundled-icons.js';
import {getTradeSoulInfo} from './randomizer-data.js';
import {getActiveTierlist, isTierlistFavorite} from './tierlists.js';
import {getItemDisplayName, t} from './i18n.js';

// Render at twice the normal display density so PNG export keeps text and sprites sharp.
export const tileWidth = 144, tileHeight = 168;

const DS2_ICON_FRAME_W = 82;
const DS2_ICON_BASELINE_NORM_Y = 100 / 128; // 0.78125 universal DS2 saucer shadow baseline
const DS2_ICON_BASELINE_Y = 115;            // lands squarely on pedestal surface (y=83..129)
const DS2_CELL_CLIP = { x: 10, y: 8, w: 124, h: 122 };

const icons = new Map();
const equipTierTextures = new Map();
let textures, ringTierTextures, adaptedCellTile, adaptedCardBg;
export function invalidateIcons() {
  icons.clear();
  equipTierTextures.clear();
  ringTierTextures = null;
  adaptedCellTile = null;
  adaptedCardBg = null;
}
const load = src => new Promise((resolve,reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Failed to load ' + src));
  img.src = src;
});
function getAdaptedCardBg(cardBg) {
  if (adaptedCardBg) return adaptedCardBg;
  const c = document.createElement('canvas');
  c.width = tileWidth; c.height = tileHeight;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Outer 2px dark black border wrapping around the outside of the entire item_ui1 frame
  ctx.fillStyle = '#080808';
  ctx.fillRect(0, 0, tileWidth, tileHeight);
  const sw = cardBg.width, sh = cardBg.height;
  const ox = 2, oy = 2, w = tileWidth - 4, h = tileHeight - 4;
  const s = 12, d = 7;
  // 4 corners
  ctx.drawImage(cardBg, 0, 0, s, s, ox, oy, d, d);
  ctx.drawImage(cardBg, sw - s, 0, s, s, ox + w - d, oy, d, d);
  ctx.drawImage(cardBg, 0, sh - s, s, s, ox, oy + h - d, d, d);
  ctx.drawImage(cardBg, sw - s, sh - s, s, s, ox + w - d, oy + h - d, d, d);
  // Top, bottom, left, right rails
  ctx.drawImage(cardBg, s, 0, sw - s * 2, s, ox + d, oy, w - d * 2, d);
  ctx.drawImage(cardBg, s, sh - s, sw - s * 2, s, ox + d, oy + h - d, w - d * 2, d);
  ctx.drawImage(cardBg, 0, s, s, sh - s * 2, ox, oy + d, d, h - d * 2);
  ctx.drawImage(cardBg, sw - s, s, s, sh - s * 2, ox + w - d, oy + d, d, h - d * 2);
  // Center fill
  ctx.drawImage(cardBg, s, s, sw - s * 2, sh - s * 2, ox + d, oy + d, w - d * 2, h - d * 2);
  adaptedCardBg = c;
  return adaptedCardBg;
}
function getAdaptedCell(cell) {
  if (adaptedCellTile) return adaptedCellTile;
  const targetW = 124, targetH = 122;
  const tileC = document.createElement('canvas');
  tileC.width = targetW; tileC.height = targetH;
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
  adaptedCellTile = tileC;
  return adaptedCellTile;
}
/**
 * Extracts rendering metrics from a decoded icon canvas, keeping the raw uncropped
 * 1:2 Dark Souls II frame intact while trimming only non-1:2 portraits/custom sprites.
 */
export function prepareIconSprite(canvas) {
  if (!canvas.width || !canvas.height) return null;
  if (canvas.height > canvas.width * 1.5) {
    return { canvas, width: canvas.width, height: canvas.height };
  }
  const ctx = canvas.getContext('2d');
  const {data} = ctx.getImageData(0,0,canvas.width,canvas.height);
  let left=canvas.width, top=canvas.height, right=-1, bottom=-1;
  for (let y=0; y<canvas.height; y++) for (let x=0; x<canvas.width; x++) {
    if (data[(y*canvas.width+x)*4+3] < 5) continue;
    left=Math.min(left,x); right=Math.max(right,x); top=Math.min(top,y); bottom=Math.max(bottom,y);
  }
  return right < left ? null : {canvas, width: canvas.width, height: canvas.height, left, top, w:right-left+1, h:bottom-top+1};
}

/**
 * Draws a prepared DS2 item sprite onto the card pedestal, preserving native relative
 * scale, saucer shadow baseline, and cell bounds clipping.
 */
export function drawSpriteOnPedestal(ctx, icon, destTileWidth) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(DS2_CELL_CLIP.x, DS2_CELL_CLIP.y, DS2_CELL_CLIP.w, DS2_CELL_CLIP.h);
  ctx.clip();
  const isDs2Frame = icon.height > icon.width * 1.5;
  if (isDs2Frame) {
    const destW = DS2_ICON_FRAME_W;
    const destH = destW * (icon.height / icon.width);
    const dx = (destTileWidth - destW) / 2;
    const dy = DS2_ICON_BASELINE_Y - destH * DS2_ICON_BASELINE_NORM_Y;
    ctx.drawImage(icon.canvas, 0, 0, icon.width, icon.height, dx, dy, destW, destH);
  } else {
    const scale = Math.min(92 / icon.w, 92 / icon.h);
    const w = icon.w * scale;
    const h = icon.h * scale;
    ctx.drawImage(icon.canvas, icon.left, icon.top, icon.w, icon.h, (destTileWidth - w) / 2, 113 - h, w, h);
  }
  ctx.restore();
}

/**
 * Lazily loads and caches the +1/+2/+3 golden ring tier emblems.
 */
export function loadRingTierTextures() {
  ringTierTextures ??= Promise.all(
    ['item_tier_1', 'item_tier_2', 'item_tier_3'].map(n => load('./assets/randomizer/' + n + '.png').catch(() => null))
  );
  return ringTierTextures;
}

/**
 * Lazily loads and caches an individual +1..+10 golden equipment reinforcement emblem.
 */
export function loadEquipTierTexture(lvl) {
  if (!Number.isInteger(lvl) || lvl < 1 || lvl > 10) return Promise.resolve(null);
  if (!equipTierTextures.has(lvl)) {
    equipTierTextures.set(lvl, load(`./assets/randomizer/equip_tier_${lvl}.png`).catch(() => null));
  }
  return equipTierTextures.get(lvl);
}

/**
 * Resolves the appropriate golden tier emblem texture for an entry (rings +1..+3 or weapons/armor +1..+10).
 */
export function loadUpgradeBadgeTexture(entry) {
  const lvl = getItemUpgradeLevel(entry);
  if (lvl == null) return Promise.resolve(null);
  if (isRingEntry(entry) && lvl >= 1 && lvl <= 3) {
    return loadRingTierTextures().then(arr => arr?.[lvl - 1] ?? null);
  }
  if (!isRingEntry(entry) && lvl >= 1 && lvl <= 10) {
    return loadEquipTierTexture(lvl);
  }
  return Promise.resolve(null);
}

/**
 * Extracts the integer reinforcement/upgrade level (1..15) from an entry
 * or item name suffix, ignoring non-upgrade suffixes like "NG+2".
 */
export function getItemUpgradeLevel(entry) {
  const rawNum = Number(entry?.upgrade ?? entry?.reinforce);
  if (Number.isInteger(rawNum) && rawNum >= 1 && rawNum <= 15) {
    return rawNum;
  }
  const name = String(entry?.name || '').trim();
  if (/\bNG\s*\+\s*\d+$/i.test(name)) return null;
  const match = name.match(/\+(\d{1,2})$/);
  if (!match) return null;
  const lvl = Number(match[1]);
  return Number.isInteger(lvl) && lvl >= 1 && lvl <= 15 ? lvl : null;
}

/**
 * Extracts a normalized reinforcement/upgrade label (e.g. "+2", "+3", "+10").
 */
export function getItemUpgradeBadge(entry) {
  const lvl = getItemUpgradeLevel(entry);
  return lvl != null ? `+${lvl}` : null;
}

/**
 * Returns true if an entry represents a Dark Souls II ring (eligible for golden tier emblems).
 */
export function isRingEntry(entry) {
  if (!entry) return false;
  if (entry.category === 'rings') return true;
  if (/^AS_IC_/i.test(String(entry.iconFile || ''))) return true;
  for (const cand of [entry.itemId, entry.equipId, entry.iconId]) {
    const num = Number(cand);
    if (Number.isInteger(num) && num >= 40000000 && num < 50000000) return true;
  }
  return /\b(Ring|Band)\b/i.test(String(entry.name || ''));
}

const RING_TIER_LAYOUT = {
  1: { h: 30, right: 130, top: 11 },
  2: { h: 30, right: 130, top: 11 },
  3: { h: 31, right: 130, top: 10 }
};

const EQUIP_TIER_LAYOUT = {
  1: { h: 30, right: 130, top: 11 },
  2: { h: 30, right: 130, top: 11 },
  3: { h: 30, right: 130, top: 11 },
  4: { h: 30, right: 130, top: 11 },
  5: { h: 30, right: 130, top: 11 },
  6: { h: 30, right: 130, top: 11 },
  7: { h: 30, right: 130, top: 11 },
  8: { h: 30, right: 130, top: 11 },
  9: { h: 30, right: 130, top: 11 },
  10: { h: 28, right: 130, top: 11 }
};

/**
 * Renders either the ornate golden emblem (for rings +1/+2/+3 or equipment +1..+10)
 * or a crisp white reinforcement badge ("+11..+15") in the top-right corner of an item tile.
 */
export function drawUpgradeBadgeOnTile(ctx, entry, purchased = false, upgradeAsset = null) {
  const lvl = getItemUpgradeLevel(entry);
  if (lvl == null) return;
  const ring = isRingEntry(entry);
  const tierImg = Array.isArray(upgradeAsset)
    ? ((ring && lvl >= 1 && lvl <= 3) ? upgradeAsset[lvl - 1] : null)
    : upgradeAsset;
  const layout = ring ? RING_TIER_LAYOUT[lvl] : EQUIP_TIER_LAYOUT[lvl];
  if (tierImg && layout) {
    const h = layout.h;
    const w = h * (tierImg.width / tierImg.height);
    const x = layout.right - w;
    const y = layout.top;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    if (purchased) ctx.filter = 'grayscale(1) brightness(0.55)';
    ctx.drawImage(tierImg, x, y, w, h);
    ctx.restore();
    return;
  }

  const badge = `+${lvl}`;
  ctx.save();
  ctx.font = '700 26px Inter, "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#14110d';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1;
  ctx.strokeText(badge, 128, 33, 84);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = purchased ? '#9e988e' : '#f3efe6';
  ctx.fillText(badge, 128, 33, 84);
  ctx.restore();
}

async function localIcon(id, hint, fallbackIds) {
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
  return prepareIconSprite(canvas);
}
export async function drawCard(entry, options = {}) {
  textures ??= Promise.all(['item_card_bg','cell','pedestal','infinity_4'].map(n => load('./assets/randomizer/' + n + '.png')));
  const id = entry.iconId;
  const key = Number.isInteger(id) ? id : entry.iconFile || null;
  if (key != null && !icons.has(key)) {
    const pending = localIcon(id, entry.iconFile, [entry.equipId, entry.itemId]).then(res => {
      if (!res && icons.get(key) === pending) icons.delete(key);
      return res;
    }).catch(() => {
      if (icons.get(key) === pending) icons.delete(key);
      return null;
    });
    icons.set(key, pending);
  }
  const [[cardBg, cell, pedestal, infinityIcon], upgradeBadgeImg, icon] = await Promise.all([
    textures,
    loadUpgradeBadgeTexture(entry),
    key != null ? icons.get(key) : null
  ]);
  const canvas = document.createElement('canvas');
  canvas.width=tileWidth; canvas.height=tileHeight;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const purchased = Boolean(entry.purchased);
  ctx.drawImage(getAdaptedCardBg(cardBg), 0, 0);
  ctx.drawImage(getAdaptedCell(cell), 10, 8);
  if (purchased) ctx.filter = 'grayscale(1) brightness(0.55)';
  ctx.drawImage(pedestal,21,83,102,46);
  if (icon) {
    drawSpriteOnPedestal(ctx, icon, tileWidth);
  } else {
    ctx.font='40px Georgia'; ctx.fillStyle='#a9a192'; ctx.textAlign='center'; ctx.fillText('◇',72,83);
  }
  ctx.filter = 'none';
  function caption(value,x,y,font,align,color,width) {
    ctx.font=font+'px Georgia'; ctx.textAlign=align; ctx.lineWidth=3; ctx.strokeStyle='#15120e';
    ctx.strokeText(value,x,y,width); ctx.fillStyle=color; ctx.fillText(value,x,y,width);
  }
  if (purchased) {
    caption('0',129,123,34,'right','#a8a399',116);
  } else if (entry.quantity === '∞' && infinityIcon) {
    ctx.drawImage(infinityIcon, 91, 95, 48, 32);
  } else {
    caption(String(entry.quantity ?? '?'),129,123,34,'right','#e3dfd4',116);
  }
  drawUpgradeBadgeOnTile(ctx, entry, purchased, upgradeBadgeImg);
  function drawCanvasTierStar(cx, cy, outerR, innerR, dim) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const sx = cx + Math.cos(angle) * r;
      const sy = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#15120e';
    if (!dim) {
      ctx.shadowColor = 'rgba(255, 224, 115, 0.9)';
      ctx.shadowBlur = 9;
    }
    ctx.stroke();
    ctx.fillStyle = dim ? '#7a6c45' : '#ffe48a';
    ctx.fill();
    ctx.restore();
  }
  const activeTier = isTierlistFavorite(entry) ? getActiveTierlist() : null;
  if (options.includeTierStar && activeTier) {
    drawCanvasTierStar(22, 22, 9.5, 4.3, purchased);
  }
  function drawTradeSoulCaption(lines) {
    const prevJoin = ctx.lineJoin;
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#15120e';
    ctx.fillStyle = '#e5c158';
    if (lines.length === 1) {
      let size = 17;
      ctx.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
      while (size > 13 && ctx.measureText(lines[0]).width > 122) {
        size -= 1;
        ctx.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
      }
      ctx.lineWidth = 3;
      ctx.strokeText(lines[0], 72, 152, 124);
      ctx.fillText(lines[0], 72, 152, 124);
    } else {
      let size = 14.5;
      ctx.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
      while (size > 12 && lines.some(line => ctx.measureText(line).width > 122)) {
        size -= 0.5;
        ctx.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
      }
      ctx.lineWidth = 2.6;
      const ys = [143, 158];
      lines.slice(0, 2).forEach((line, idx) => {
        ctx.strokeText(line, 72, ys[idx], 124);
        ctx.fillText(line, 72, ys[idx], 124);
      });
    }
    ctx.lineJoin = prevJoin;
  }
  const soulInfo = entry.trade ? getTradeSoulInfo(entry) : null;
  if (!purchased) {
    if (entry.trade) {
      drawTradeSoulCaption(soulInfo.lines);
    } else {
      caption(String(entry.price ?? 'Unknown'),131,156,30,'right','#e3dfd4',120);
    }
  }
  canvas.setAttribute('role','img');
  const tradeDesc = entry.trade ? t('shop.tradePrefix') + soulInfo.full : '';
  canvas.setAttribute('aria-label',[
    getItemDisplayName(entry),
    purchased ? '0' : (entry.quantity ?? '?'),
    purchased ? t('shop.purchased') : (tradeDesc || (entry.price ?? 'Unknown')),
    activeTier ? '★ ' + activeTier.label : ''
  ].filter(Boolean).join(' · '));
  return canvas;
}

// Only consecutive imported tiles share a row. Screenshots retain their original dimensions.
export async function shopRows(blocks,columns=10) {
  const result=[];
  let row=[];
  async function flush() {
    if (!row.length) return;
    const tiles=await Promise.all(row.map(b=>drawCard(b.shopEntry,{includeTierStar:true})));
    const canvas=document.createElement('canvas');
    canvas.width=tiles.length*tileWidth; canvas.height=tileHeight;
    const ctx=canvas.getContext('2d');
    tiles.forEach((tile,i)=>ctx.drawImage(tile,tileWidth*i,0));
    result.push({image:canvas.toDataURL()});
    row=[];
  }
  for (const block of blocks) {
    if (block.shopEntry) {
      row.push(block);
      if (row.length===columns) await flush();
    } else { await flush(); result.push(block); }
  }
  await flush();
  return result;
}
