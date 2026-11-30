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
    note: 'Оба Демона из Плавильни указаны под общим тегом в cheatsheet.'
  },
  b_ancient_dragon: {
    locationKeys: ['Boss - Ancient Dragon'],
    emptyNote: 'У Древнего Дракона нет отдельного рандомизированного дропа за убийство.'
  },
  b_darklurker: {
    locationKeys: ['Boss - Darklurker']
  },
  b_vendrik: {
    locationKeys: ['Boss - Vendrick'],
    emptyNote: 'У Вендрика нет дропа за убийство (Кольцо Короля лежит на арене).'
  },
  b_aldia: {
    locationKeys: ['Boss - Aldia- Scholar of the First Sin', 'Boss - Aldia, Scholar of the First Sin', 'Boss - Aldia'],
    emptyNote: 'У Алдии нет дропа за убийство.'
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
    fallbackNote: 'Оба Демона из Плавильни указаны под общим тегом в cheatsheet.'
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
export function hasBossDropInfo(cardId) {
  return Boolean(cardId && Object.hasOwn(BOSS_DROP_INFO, cardId));
}

function toDropItem(entry) {
  return {
    name: String(entry.name || '').trim(),
    quantity: entry.quantity ?? 1,
    original: String(entry.original || '').trim()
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

  let note = cfg.note || null;
  if (!entries.length && Array.isArray(cfg.fallbackLocationKeys) && cfg.fallbackLocationKeys.length) {
    const fallbackSet = new Set(cfg.fallbackLocationKeys.map(k => k.toLowerCase()));
    entries = locs.filter(entry => entry && fallbackSet.has(String(entry.location || '').trim().toLowerCase()));
    if (entries.length && cfg.fallbackNote) {
      note = cfg.fallbackNote;
    }
  }

  return {
    hasGeneration,
    items: entries.map(toDropItem),
    note,
    emptyNote: cfg.emptyNote || null
  };
}
