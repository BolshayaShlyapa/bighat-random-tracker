/**
 * Gift unlock requirements and cheatsheet location keys strictly for the 17 specified NPC merchants.
 */
export const NPC_GIFT_INFO = {
  m_torgovets_brony_maglin: {
    condition: 'Потратить 15к душ, и быть без душ.',
    locationKey: 'NPC - Maughlin the Armourer'
  },
  m_staraya_torgovka_melentiya: {
    condition: 'Потратить 10к душ.',
    locationKey: 'NPC - Merchant Hag Melentia'
  },
  m_torgovka_rudoy_hloenn: {
    condition: 'Потратить 20к душ.',
    locationKey: 'NPC - Stone Trader Chloanne'
  },
  m_agdeyn_khranitel_sklepa: {
    condition: 'Очистить босспит Вельстадта и добыть Королевское Кольцо.',
    locationKey: 'NPC - Grave Warden Agdayne'
  },
  m_vozhd_vengarl: {
    condition: 'Выслушать все диалоги.',
    locationKey: 'NPC - Head of Vengarl'
  },
  m_grandal_idushchiy_vo_tme: {
    condition: 'Пройти квест с очисткой бездны.',
    locationKey: 'NPC - Darkdiver Grandahl'
  },
  m_kantsler_vellager: {
    condition: 'Очистить босспит Повелителя Гигантов.',
    locationKey: 'NPC - Chancellor Wellager'
  },
  m_karkhillion_fold: {
    condition: 'Иметь 30 интеллекта.',
    locationKey: 'NPC - Carhillion of the Fold'
  },
  m_korolevskiy_mag_navlaan: {
    condition: 'Выполнить квесты с добычей предметов.',
    locationKey: 'NPC - Royal Sorcerer Navlaan',
    questGroups: [
      { match: 'Dispelling Ring', label: '1. Лестница Гиллигана' },
      { match: "Simpleton's Spice", label: '2. Шлем Кейла' },
      { match: 'Forbidden Sun', label: '3. Посох Фелкина' },
      { match: 'Unleash Magic', label: '4. Перо Вестника' },
      { match: 'Chaos Hood', label: 'Финальная награда' }
    ]
  },
  m_kromvel_izbavitel: {
    condition: 'Иметь 35 веры.',
    locationKey: 'NPC - Cromwell the Pardoner'
  },
  m_kuznets_lenigrast: {
    condition: 'Усилить оружие на сумму 8к душ.',
    locationKey: 'NPC - Blacksmith Lenigrast'
  },
  m_lestnichiy_gilligan: {
    condition: 'Установить самую дорогую лестницу за 12к душ.',
    locationKey: 'NPC - Laddersmith Gilligan'
  },
  m_lisiya_iz_lindelta: {
    condition: 'Иметь 30 веры.',
    locationKey: 'NPC - Licia of Lindeldt'
  },
  m_magerold_iz_lanafir: {
    condition: 'Потратить 10к душ.',
    locationKey: 'NPC - Magerold of Lanafir'
  },
  m_odinokiy_gavlan: {
    condition: 'Потратить 16к душ.',
    locationKey: 'NPC - Lonesome Gavlan'
  },
  m_streyd_iz_olafisa: {
    condition: 'Обменять 4 души на предметы.',
    locationKey: 'NPC - Straid of Olaphis'
  },
  m_felkin_izgoy: {
    condition: 'Иметь 20 интеллекта и веры.',
    locationKey: 'NPC - Felkin the Outcast'
  }
};

/**
 * Returns true if the given card ID belongs to one of the 17 NPCs with a gift-peek popover.
 */
export function hasNpcGiftInfo(cardId) {
  return Boolean(cardId && Object.hasOwn(NPC_GIFT_INFO, cardId));
}

/**
 * Resolves the unlock condition and randomized gift items (original English names) for an NPC.
 */
export function getNpcGiftData(cardId, randomizerSnapshot) {
  if (!hasNpcGiftInfo(cardId)) return null;
  const cfg = NPC_GIFT_INFO[cardId];
  const hasGeneration = Boolean(randomizerSnapshot);
  const locs = Array.isArray(randomizerSnapshot?.locations) ? randomizerSnapshot.locations : [];
  const targetKey = cfg.locationKey.toLowerCase();

  const items = locs
    .filter(entry => entry && String(entry.location || '').trim().toLowerCase() === targetKey)
    .map(entry => ({
      name: String(entry.name || '').trim(),
      quantity: entry.quantity ?? 1,
      original: String(entry.original || '').trim(),
      ...(entry.itemId != null ? { itemId: entry.itemId } : {}),
      ...(entry.iconId != null ? { iconId: entry.iconId } : {}),
      ...(entry.iconFile ? { iconFile: entry.iconFile } : {})
    }));

  if (Array.isArray(cfg.questGroups)) {
    const groups = [];
    const used = new Set();

    for (const group of cfg.questGroups) {
      const needle = group.match.toLowerCase();
      const groupItems = [];
      items.forEach((item, idx) => {
        if (!used.has(idx) && item.original.toLowerCase().includes(needle)) {
          used.add(idx);
          groupItems.push(item);
        }
      });
      if (groupItems.length) {
        groups.push({ label: group.label, items: groupItems });
      }
    }

    const extra = items.filter((_, idx) => !used.has(idx));
    if (extra.length) {
      groups.push({ label: 'Дополнительно', items: extra });
    }

    return {
      condition: cfg.condition,
      hasGeneration,
      isMultiQuest: true,
      groups
    };
  }

  return {
    condition: cfg.condition,
    hasGeneration,
    isMultiQuest: false,
    groups: items.length ? [{ label: null, items }] : []
  };
}
