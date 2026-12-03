import { bundledIcons } from './bundled-icons.js';
import { isEn } from './i18n.js';

/**
 * Boss arena drop keys in DS2: SotFS Item Randomizer cheatsheet (`items*.txt`).
 * In DS2 Item Randomizer, boss drops are tied to each bosspit/arena (`[Boss - ...]`),
 * independent of which randomized enemy spawned inside that arena.
 */
export const BOSS_DROP_INFO = {
  b_last_giant: {
    locationKeys: ['Boss - The Last Giant']
  },
  b_dragonrider: {
    locationKeys: ['Boss - Heide Dragonrider', 'Boss - Dragonrider']
  },
  b_lost_sinner: {
    locationKeys: ['Boss - The Lost Sinner', 'Boss - Lost Sinner']
  },
  b_scorpioness_najka: {
    locationKeys: ['Boss - Scorpioness Najka']
  },
  b_prowling_magus: {
    locationKeys: ['Boss - Prowling Magus & Congregation', 'Boss - Prowling Magus']
  },
  b_freja: {
    locationKeys: ["Boss - The Duke's Dear Freja", "Boss - Duke's Dear Freja"]
  },
  b_skeleton_lords: {
    locationKeys: ['Boss - Skeleton Lords']
  },
  b_covetous_demon: {
    locationKeys: ['Boss - Covetous Demon']
  },
  b_mytha: {
    locationKeys: ['Boss - Mytha- the Baneful Queen', 'Boss - Mytha, the Baneful Queen']
  },
  b_old_iron_king: {
    locationKeys: ['Boss - Old Iron King']
  },
  b_rotten: {
    locationKeys: ['Boss - The Rotten', 'Boss - Rotten']
  },
  b_twin_dragonriders: {
    locationKeys: ['Boss - Twin Dragonriders']
  },
  b_looking_glass_knight: {
    locationKeys: ['Boss - Looking Glass Knight']
  },
  b_demon_of_song: {
    locationKeys: ['Boss - Demon of Song'],
    matchEventOriginal: 'key to the embedded'
  },
  b_velstadt: {
    locationKeys: ['Boss - Velstadt- the Royal Aegis', 'Boss - Velstadt, the Royal Aegis', 'Boss - Velstadt']
  },
  b_guardian_dragon: {
    locationKeys: ['Boss - Guardian Dragon']
  },
  b_giant_lord: {
    locationKeys: ['Boss - Giant Lord']
  },
  b_throne_duo: {
    locationKeys: ['Boss - Throne Defender & Throne Watcher', 'Boss - Throne Defender and Throne Watcher']
  },
  b_nashandra: {
    locationKeys: ['Boss - Nashandra']
  },
  b_pursuer: {
    locationKeys: ['Boss - Pursuer', 'Boss - The Pursuer']
  },
  b_old_dragonslayer: {
    locationKeys: ['Boss - Old Dragonslayer']
  },
  b_flexile_sentry: {
    locationKeys: ['Boss - Flexile Sentry']
  },
  b_ruin_sentinels: {
    locationKeys: ['Boss - Ruin Sentinels']
  },
  b_belfry_gargoyles: {
    locationKeys: ['Boss - Belfry Gargoyles']
  },
  b_chariot: {
    locationKeys: ["Boss - Executioner's Chariot", 'Boss - Executioner Chariot']
  },
  b_royal_rat_authority: {
    locationKeys: ['Boss - Royal Rat Authority']
  },
  b_royal_rat_vanguard: {
    locationKeys: ['Boss - Royal Rat Vanguard']
  },
  b_smelter_demon: {
    locationKeys: ['Boss - Smelter Demon'],
    note: 'Оба Демона из Плавильни указаны под общим тегом в cheatsheet.',
    noteEn: 'Both Smelter Demons share a combined tag in the cheatsheet.'
  },
  b_ancient_dragon: {
    locationKeys: ['Boss - Ancient Dragon'],
    emptyNote: 'У Древнего Дракона нет отдельного рандомизированного дропа за убийство.',
    emptyNoteEn: 'Ancient Dragon has no separate randomized kill drop.'
  },
  b_darklurker: {
    locationKeys: ['Boss - Darklurker']
  },
  b_vendrik: {
    locationKeys: ['Boss - Vendrick'],
    emptyNote: 'У Вендрика нет дропа за убийство (Кольцо Короля лежит на арене).',
    emptyNoteEn: "Vendrick has no kill drop (the King's Ring pickup is in the arena)."
  },
  b_aldia: {
    locationKeys: ['Boss - Aldia- Scholar of the First Sin', 'Boss - Aldia, Scholar of the First Sin', 'Boss - Aldia'],
    emptyNote: 'У Алдии нет дропа за убийство.',
    emptyNoteEn: 'Aldia has no kill drop.'
  },
  b_gank_squad: {
    locationKeys: [
      'Boss - Afflicted Graverobber- Ancient Soldier Varg & Cerah the Old Explorer',
      'Boss - Afflicted Graverobber, Ancient Soldier Varg & Cerah the Old Explorer'
    ]
  },
  b_elana: {
    locationKeys: ['Boss - Elana- the Squalid Queen', 'Boss - Elana, the Squalid Queen', 'Boss - Elana- Squalid Queen']
  },
  b_sinh: {
    locationKeys: ['Boss - Sinh- the Slumbering Dragon', 'Boss - Sinh, the Slumbering Dragon']
  },
  b_fume_knight: {
    locationKeys: ['Boss - Fume Knight']
  },
  b_sir_alonne: {
    locationKeys: ['Boss - Sir Alonne']
  },
  b_blue_smelter_demon: {
    locationKeys: ['Boss - Blue Smelter Demon', 'Boss - Aged Smelter Demon'],
    fallbackLocationKeys: ['Boss - Smelter Demon'],
    fallbackNote: 'Оба Демона из Плавильни указаны под общим тегом в cheatsheet.',
    fallbackNoteEn: 'Both Smelter Demons share a combined tag in the cheatsheet.'
  },
  b_aava: {
    locationKeys: ["Boss - Aava- the King's Pet", "Boss - Aava, the King's Pet"]
  },
  b_lud_and_zallen: {
    locationKeys: ["Boss - Lud & Zallen- the King's Pets", "Boss - Lud & Zallen, the King's Pets"]
  },
  b_burnt_ivory_king: {
    locationKeys: ['Boss - Burnt Ivory King']
  }
};

/**
 * Returns true if the given card ID belongs to a boss arena with drop-peek metadata.
 */
const normDropItemName = s => String(s || '').replaceAll(',', '').replace(/\s+/g, ' ').trim().toLowerCase();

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

let dropIconByName = null;
let dropIconLookupPromise = null;

/**
 * Preloads ItemParam.txt + bundled icon index for fallback drop icon resolution
 * when a saved generation snapshot predates stored iconFile metadata.
 */
export function preloadDropIconLookup() {
  if (dropIconByName) return Promise.resolve(true);
  if (dropIconLookupPromise) return dropIconLookupPromise;
  dropIconLookupPromise = Promise.all([
    fetch(new URL('../assets/randomizer/ItemParam.txt', import.meta.url)).then(r => {
      if (!r.ok) throw new Error('ItemParam.txt HTTP ' + r.status);
      return r.text();
    }),
    bundledIcons()
  ]).then(([paramText, iconIdx]) => {
    const map = new Map();
    for (const line of paramText.trim().split(/\r?\n/)) {
      const m = line.match(/^(\d+)\s+(.+)$/);
      if (!m) continue;
      const id = Number(m[1]);
      const iconId = resolveFallbackIconId(id, iconIdx);
      const iconPath = iconId != null ? iconIdx[iconId]?.path : null;
      const key = normDropItemName(m[2]);
      if (key && iconPath && !map.has(key)) {
        map.set(key, iconPath);
      }
    }
    dropIconByName = map;
    return true;
  }).catch(() => {
    dropIconLookupPromise = null;
    return false;
  });
  return dropIconLookupPromise;
}

const DROP_NAME_ALIASES = new Map([
  ['white sing soapstone', 'white sign soapstone']
]);

/**
 * Synchronously resolves a relative Icons_ds2 PNG path for a randomized drop item.
 */
export function getDropIconPathSync(item) {
  if (!item) return null;
  if (item.iconFile) return String(item.iconFile);
  if (!dropIconByName) return null;
  const rawKey = normDropItemName(item.name);
  if (!rawKey) return null;
  const key = DROP_NAME_ALIASES.get(rawKey) || rawKey;
  const base = key.replace(/\s*\+\d+$/, '');
  const uninfused = base.replace(/^(?:fire|dark|poison|lightning|magic|enchanted|raw|bleed|mundane)\s*/, '');
  return (
    dropIconByName.get(key) ||
    dropIconByName.get(base) ||
    (uninfused && dropIconByName.get(uninfused)) ||
    null
  );
}

export function hasBossDropInfo(cardId) {
  return Boolean(cardId && Object.hasOwn(BOSS_DROP_INFO, cardId));
}

function toDropItem(entry) {
  return {
    name: String(entry.name || '').trim(),
    quantity: entry.quantity ?? 1,
    original: String(entry.original || '').trim(),
    ...(entry.itemId != null ? { itemId: entry.itemId } : {}),
    ...(entry.iconId != null ? { iconId: entry.iconId } : {}),
    ...(entry.iconFile ? { iconFile: entry.iconFile } : {})
  };
}

/**
 * Resolves the randomized drops bound to a boss arena from the active generation cheatsheet.
 */
export function getBossDropData(cardId, randomizerSnapshot) {
  if (!hasBossDropInfo(cardId)) return null;
  const cfg = BOSS_DROP_INFO[cardId];
  const hasGeneration = Boolean(randomizerSnapshot);
  const locs = Array.isArray(randomizerSnapshot?.locations) ? randomizerSnapshot.locations : [];

  const primarySet = new Set(cfg.locationKeys.map(k => k.toLowerCase()));
  let entries = locs.filter(entry => {
    if (!entry) return false;
    const loc = String(entry.location || '').trim().toLowerCase();
    if (primarySet.has(loc)) return true;
    if (cfg.matchEventOriginal && loc === 'event') {
      return String(entry.original || '').toLowerCase().includes(cfg.matchEventOriginal);
    }
    return false;
  });

  const en = isEn();
  let note = (en ? (cfg.noteEn || cfg.note) : cfg.note) || null;
  if (!entries.length && Array.isArray(cfg.fallbackLocationKeys) && cfg.fallbackLocationKeys.length) {
    const fallbackSet = new Set(cfg.fallbackLocationKeys.map(k => k.toLowerCase()));
    entries = locs.filter(entry => entry && fallbackSet.has(String(entry.location || '').trim().toLowerCase()));
    const fbNote = en ? (cfg.fallbackNoteEn || cfg.fallbackNote) : cfg.fallbackNote;
    if (entries.length && fbNote) {
      note = fbNote;
    }
  }

  return {
    hasGeneration,
    items: entries.map(toDropItem),
    note,
    emptyNote: (en ? (cfg.emptyNoteEn || cfg.emptyNote) : cfg.emptyNote) || null
  };
}
