import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLACEHOLDER_RE = /^(?:none text|no text|（no text）|\(no text\)|\(name\)|[\u3000\s]+)$/i;

/**
 * Normalizes an English item name into a stable lookup key.
 */
export function normEnItemKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[,.\-']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses a Dark Souls II binary .fmg (ver === 1, UTF-16LE) file into a Map<id, string>.
 */
export function parseFmgFile(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 28 || buf[2] !== 1) {
    throw new Error(`Unsupported FMG binary format (expected ver=1): ${filePath}`);
  }
  const map = new Map();
  const groupCount = buf.readUInt32LE(12);
  const offsetsOffset = buf.readUInt32LE(20);
  for (let i = 0; i < groupCount; i++) {
    const base = 28 + i * 12;
    const offsetIdx = buf.readUInt32LE(base);
    const firstId = buf.readInt32LE(base + 4);
    const lastId = buf.readInt32LE(base + 8);
    for (let id = firstId; id <= lastId; id++) {
      const strOff = buf.readUInt32LE(offsetsOffset + (offsetIdx + (id - firstId)) * 4);
      if (strOff === 0 || strOff >= buf.length) continue;
      let end = strOff;
      while (end + 1 < buf.length && (buf[end] !== 0 || buf[end + 1] !== 0)) {
        end += 2;
      }
      const text = buf.subarray(strOff, end).toString('utf16le');
      if (text) map.set(id, text);
    }
  }
  return map;
}

function isCleanFmgText(str) {
  const trimmed = String(str || '').trim();
  return Boolean(trimmed) && !PLACEHOLDER_RE.test(trimmed);
}

/**
 * Generates js/ds2-localization-ru.js from language_localization/{english,russian}/*.fmg.
 * Returns true if regenerated from FMG sources, or false if FMG sources are absent.
 */
export function buildFmgLocalizationModule(rootDir) {
  const locDir = path.join(rootDir, 'language_localization');
  const enItemPath = path.join(locDir, 'english', 'itemname.fmg');
  const ruItemPath = path.join(locDir, 'russian', 'itemname.fmg');
  const enSimplePath = path.join(locDir, 'english', 'simpleexplanation.fmg');
  const ruSimplePath = path.join(locDir, 'russian', 'simpleexplanation.fmg');
  const enCommonPath = path.join(locDir, 'english', 'common.fmg');
  const ruCommonPath = path.join(locDir, 'russian', 'common.fmg');

  if (!fs.existsSync(enItemPath) || !fs.existsSync(ruItemPath)) {
    return false;
  }

  const enItems = parseFmgFile(enItemPath);
  const ruItems = parseFmgFile(ruItemPath);
  const enSimple = fs.existsSync(enSimplePath) ? parseFmgFile(enSimplePath) : new Map();
  const ruSimple = fs.existsSync(ruSimplePath) ? parseFmgFile(ruSimplePath) : new Map();
  const enCommon = fs.existsSync(enCommonPath) ? parseFmgFile(enCommonPath) : new Map();
  const ruCommon = fs.existsSync(ruCommonPath) ? parseFmgFile(ruCommonPath) : new Map();

  const itemRuById = {};
  const itemRuByEn = {};
  const descRuById = {};
  const descRuByEn = {};
  const descEnById = {};
  const descEnByEn = {};

  for (const [id, rawEn] of enItems) {
    const rawRu = ruItems.get(id);
    if (!isCleanFmgText(rawEn) || !isCleanFmgText(rawRu)) continue;
    const cleanEn = rawEn.trim().replace(/\s+/g, ' ');
    const cleanRu = rawRu.trim().replace(/\s+/g, ' ');
    itemRuById[id] = cleanRu;
    const enKey = normEnItemKey(cleanEn);
    if (enKey && !Object.hasOwn(itemRuByEn, enKey)) {
      itemRuByEn[enKey] = cleanRu;
    }

    const rawSimpleRu = ruSimple.get(id);
    const rawSimpleEn = enSimple.get(id);
    if (isCleanFmgText(rawSimpleRu)) {
      const cleanDescRu = rawSimpleRu.trim().replace(/\s+/g, ' ');
      descRuById[id] = cleanDescRu;
      if (enKey && !Object.hasOwn(descRuByEn, enKey)) {
        descRuByEn[enKey] = cleanDescRu;
      }
    }
    if (isCleanFmgText(rawSimpleEn)) {
      const cleanDescEn = rawSimpleEn.trim().replace(/\s+/g, ' ');
      descEnById[id] = cleanDescEn;
      if (enKey && !Object.hasOwn(descEnByEn, enKey)) {
        descEnByEn[enKey] = cleanDescEn;
      }
    }
  }

  // Fallback pass for simpleexplanation IDs present outside enItems keys (if any)
  for (const [id, rawSimpleRu] of ruSimple) {
    if (!isCleanFmgText(rawSimpleRu) || Object.hasOwn(descRuById, id)) continue;
    descRuById[id] = rawSimpleRu.trim().replace(/\s+/g, ' ');
  }
  for (const [id, rawSimpleEn] of enSimple) {
    if (!isCleanFmgText(rawSimpleEn) || Object.hasOwn(descEnById, id)) continue;
    descEnById[id] = rawSimpleEn.trim().replace(/\s+/g, ' ');
  }

  // Known DS2 Item Randomizer cheatsheet spelling typos
  const CHEATSHEET_TYPO_ALIASES = [
    ['royal soldier gauntlet', 'royal soldier gauntlets'],
    ['white sing soapstone', 'white sign soapstone']
  ];
  for (const [typoKey, canonicalKey] of CHEATSHEET_TYPO_ALIASES) {
    if (Object.hasOwn(itemRuByEn, canonicalKey) && !Object.hasOwn(itemRuByEn, typoKey)) {
      itemRuByEn[typoKey] = itemRuByEn[canonicalKey];
    }
    if (Object.hasOwn(descRuByEn, canonicalKey) && !Object.hasOwn(descRuByEn, typoKey)) {
      descRuByEn[typoKey] = descRuByEn[canonicalKey];
    }
    if (Object.hasOwn(descEnByEn, canonicalKey) && !Object.hasOwn(descEnByEn, typoKey)) {
      descEnByEn[typoKey] = descEnByEn[canonicalKey];
    }
  }

  // Extract official infusion suffixes from common.fmg (20059202..20059210)
  const infusionRu = {};
  for (let id = 20059202; id <= 20059210; id++) {
    const enFmt = String(enCommon.get(id) || '').trim();
    const ruFmt = String(ruCommon.get(id) || '').trim();
    const enMatch = enFmt.match(/^([A-Za-z]+)\s+%s$/);
    const ruMatch = ruFmt.match(/^%s\s+(.+)$/);
    if (enMatch && ruMatch) {
      infusionRu[enMatch[1].toLowerCase()] = ruMatch[1].trim();
    }
  }

  const outPath = path.join(rootDir, 'js', 'ds2-localization-ru.js');
  const header = '// Auto-generated from language_localization/{english,russian}/*.fmg by scripts/build-fmg-localization.js. Do not edit manually.\n';
  const content =
    header +
    `export const DS2_ITEM_RU_BY_ID = ${JSON.stringify(itemRuById)};\n` +
    `export const DS2_ITEM_RU_BY_EN = ${JSON.stringify(itemRuByEn)};\n` +
    `export const DS2_ITEM_DESC_RU_BY_ID = ${JSON.stringify(descRuById)};\n` +
    `export const DS2_ITEM_DESC_RU_BY_EN = ${JSON.stringify(descRuByEn)};\n` +
    `export const DS2_ITEM_DESC_EN_BY_ID = ${JSON.stringify(descEnById)};\n` +
    `export const DS2_ITEM_DESC_EN_BY_EN = ${JSON.stringify(descEnByEn)};\n` +
    `export const DS2_INFUSION_RU = ${JSON.stringify(infusionRu)};\n`;

  fs.writeFileSync(outPath, content, 'utf8');
  return {
    outPath,
    itemCountById: Object.keys(itemRuById).length,
    itemCountByEn: Object.keys(itemRuByEn).length,
    descCountRu: Object.keys(descRuById).length,
    descCountEn: Object.keys(descEnById).length,
    infusions: Object.keys(infusionRu).length,
    byteLength: Buffer.byteLength(content, 'utf8')
  };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const stats = buildFmgLocalizationModule(rootDir);
  console.log('Generated ds2-localization-ru.js:', stats);
}
