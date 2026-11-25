/**
 * BigHat RANDOM TRACKER - Mock Data & Game Databases
 * Dark Souls 2: Scholar of the First Sin Randomizer
 */

// Procedural SVG Generator for authentic DS2-style mock screenshots
function createDs2MockScreenshot({ title, subtitle, items = [], souls = "42,850", type = "shop" }) {
  const width = 800;
  const height = 450;
  
  const itemRowsSvg = items.map((item, idx) => {
    const y = 110 + idx * 56;
    const isSelected = idx === 0 ? 'fill="#2a2318" stroke="#d4af37" stroke-width="1.5"' : 'fill="#15181f" stroke="#2e3846" stroke-width="1"';
    return `
      <g transform="translate(40, ${y})">
        <rect width="720" height="48" rx="4" ${isSelected} opacity="0.9" />
        <rect x="6" y="6" width="36" height="36" rx="3" fill="#0d0e12" stroke="#4a3f28" />
        <text x="24" y="30" font-family="'Cinzel', serif" font-size="20" text-anchor="middle" fill="#f59e0b">${item.icon || '⚔️'}</text>
        <text x="56" y="26" font-family="'Outfit', sans-serif" font-size="16" font-weight="600" fill="#f1f5f9">${item.name}</text>
        <text x="56" y="42" font-family="'Outfit', sans-serif" font-size="12" fill="#94a3b8">${item.category || 'Предмет'} &bull; ${item.rarity || 'Редкий'}</text>
        <rect x="580" y="10" width="130" height="28" rx="3" fill="#0b0d11" stroke="#334155" />
        <text x="698" y="29" font-family="'Cinzel', serif" font-size="14" text-anchor="end" fill="#fcd34d">${item.cost || '1,500'} <tspan font-size="11" fill="#ea580c">&#128293; Душ</tspan></text>
      </g>
    `;
  }).join('');

  const typeHeader = type === "boss" ? "ПОБЕДА НАД ВРАГОМ" : type === "chest" ? "ПОЛУЧЕНЫ ПРЕДМЕТЫ" : "МАГАЗИН ТОРГОВЦА";
  const headerColor = type === "boss" ? "#e06c27" : type === "chest" ? "#38bdf8" : "#d4af37";

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">
    <defs>
      <linearGradient id="bgGrad_${title.replace(/\s+/g,'_')}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0a0c10" />
        <stop offset="50%" stop-color="#121620" />
        <stop offset="100%" stop-color="#07080a" />
      </linearGradient>
      <linearGradient id="goldBanner" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#d4af37" stop-opacity="0" />
        <stop offset="25%" stop-color="#d4af37" stop-opacity="0.8" />
        <stop offset="50%" stop-color="#fef08a" stop-opacity="1" />
        <stop offset="75%" stop-color="#d4af37" stop-opacity="0.8" />
        <stop offset="100%" stop-color="#d4af37" stop-opacity="0" />
      </linearGradient>
    </defs>
    <!-- Background -->
    <rect width="${width}" height="${height}" fill="url(#bgGrad_${title.replace(/\s+/g,'_')})" />
    <rect width="${width}" height="${height}" fill="none" stroke="#2b3342" stroke-width="3" />
    
    <!-- Dark Souls Ornate Header Bar -->
    <rect x="20" y="20" width="760" height="60" rx="4" fill="#0d1117" stroke="#374151" stroke-width="1.5" />
    <path d="M 30 78 L 770 78" stroke="url(#goldBanner)" stroke-width="2" />
    <text x="40" y="44" font-family="'Cinzel', serif" font-size="12" letter-spacing="3" fill="${headerColor}">${typeHeader}</text>
    <text x="40" y="66" font-family="'Cinzel', serif" font-size="20" font-weight="bold" fill="#f8fafc">${title}</text>
    
    <text x="760" y="45" font-family="'Outfit', sans-serif" font-size="12" text-anchor="end" fill="#94a3b8">${subtitle}</text>
    <text x="760" y="66" font-family="'Cinzel', serif" font-size="18" text-anchor="end" fill="#fcd34d">${souls} <tspan font-size="12" fill="#ea580c">&#128293; Душ</tspan></text>

    <!-- Item list / Drop list -->
    ${itemRowsSvg}

    <!-- Footer info -->
    <g transform="translate(40, 400)">
      <rect width="720" height="34" rx="3" fill="#0c0e12" stroke="#262d3a" />
      <text x="20" y="22" font-family="'Outfit', sans-serif" font-size="12" fill="#64748b">DS2: SotFS Item Randomizer Seed: #849204-NG</text>
      <text x="700" y="22" font-family="'Outfit', sans-serif" font-size="12" text-anchor="end" fill="#38bdf8">Ctrl+V для замены скриншота</text>
    </g>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Predefined 27 Tags System with authentic icon images matching DS2 SotFS
export const PRESET_TAGS = [
  { id: "Kolco", name: "Кольцо", icon: "./assets/images/ikonki_tegov/kolco.png", hint: "Бафф или эффекты" },
  { id: "Kolco_na_uron", name: "Кольцо", icon: "./assets/images/ikonki_tegov/kolco_na_uron.png", hint: "Дополнительный Урон" },
  { id: "Spell_na_uron", name: "Спелл", icon: "./assets/images/ikonki_tegov/spell_na_uron.png", hint: "Заклинание наносящее урон" },
  { id: "Spell_na_baff", name: "Спелл", icon: "./assets/images/ikonki_tegov/spell_na_baff.png", hint: "Заклинание баффов или лечения" },
  { id: "bronyua", name: "Броня", icon: "./assets/images/ikonki_tegov/bronyua.png", hint: "Тяжелый элемент брони" },
  { id: "oruzhie", name: "Оружие", icon: "./assets/images/ikonki_tegov/oruzhie.png", hint: "Ближнего боя" },
  { id: "oruzhie_dalnego", name: "Оружие", icon: "./assets/images/ikonki_tegov/oruzhie_dalnego.png", hint: "Дальнего боя" },
  { id: "katalizator", name: "Катализатор", icon: "./assets/images/ikonki_tegov/katalizator.png", hint: "Для заклинаний" },
  { id: "shiti", name: "Щит", icon: "./assets/images/ikonki_tegov/shiti.png", hint: "С хорошими резистами" },
  { id: "dusha", name: "Душа", icon: "./assets/images/ikonki_tegov/dusha.png", hint: "Твердый бустер" },
  { id: "obizhni_titanit", name: "Титанит", icon: "./assets/images/ikonki_tegov/obizhni_titanit.png", hint: "Обычный" },
  { id: "merzaushi_titanit", name: "Мерцающий", icon: "./assets/images/ikonki_tegov/merzaushi_titanit.png", hint: "Для уникального оружия" },
  { id: "kost_drakona", name: "Кость Дракона", icon: "./assets/images/ikonki_tegov/kost_drakona.png", hint: "Для оружия из душ" },
  { id: "Ognennoe_seme4ko", name: "Огненное семя", icon: "./assets/images/ikonki_tegov/Ognennoe_seme4ko.png", hint: "Для перчатки пиромантии" },
  { id: "lifegeme", name: "Расходник", icon: "./assets/images/ikonki_tegov/lifegeme.png", hint: "Хилящий или бафф расходник" },
  { id: "ugoldvrashdi", name: "Уголь Вражды", icon: "./assets/images/ikonki_tegov/ugoldvrashdi.png", hint: "Для абуза предметов и душ" },
  { id: "kamen_zakalki", name: "Закалка", icon: "./assets/images/ikonki_tegov/kamen_zakalki.png", hint: "Камень для закалки в элемент" },
  { id: "vetkabilogo", name: "Ароматная Ветвь", icon: "./assets/images/ikonki_tegov/vetkabilogo.png", hint: "Для ревила каменных статуй" },
  { id: "boepripazi", name: "Боеприпасы", icon: "./assets/images/ikonki_tegov/boepripazi.png", hint: "Для луков и арбалетов" },
  { id: "obmen", name: "Обмен", icon: "./assets/images/ikonki_tegov/obmen.png", hint: "Для абуза предметов в гнезде" },
  { id: "kluchevoui", name: "Ключевое", icon: "./assets/images/ikonki_tegov/kluchevoui.png", hint: "Мейнквест предмет" },
  { id: "ozkolok_estusa", name: "Осколок Эстуса", icon: "./assets/images/ikonki_tegov/ozkolok_estusa.png", hint: "Для углубления фляги" },
  { id: "gor_oskolok", name: "Горящий Осколок", icon: "./assets/images/ikonki_tegov/gor_oskolok.png", hint: "Для усиления фляги" },
  { id: "bronyua_legkauya", name: "Броня", icon: "./assets/images/ikonki_tegov/bronyua_legkauya.png", hint: "Легкие элементы брони" },
  { id: "rashodnilk_nehil", name: "Расходник", icon: "./assets/images/ikonki_tegov/rashodnilk_nehil.png", hint: "Атакующие и статусные расходники" },
  { id: "silny_vrag", name: "Сильный Враг", icon: "./assets/images/ikonki_tegov/silny_vrag.png", hint: "Опасный противник" },
  { id: "poleznoe", name: "Полезное", icon: "./assets/images/ikonki_tegov/poleznoe.png", hint: "Что - то важное" }
];

export const LEGACY_TAG_MAP = {
  sword: "oruzhie",
  greatsword: "oruzhie",
  ultragreatsword: "oruzhie",
  rapier: "oruzhie",
  axe_hammer: "oruzhie",
  halberd_spear: "oruzhie",
  bow: "oruzhie_dalnego",
  staff: "katalizator",
  chime: "katalizator",
  shield: "shiti",
  greatshield: "shiti",
  boss_weapon: "oruzhie",
  armor_set: "bronyua",
  heavy_armor: "bronyua",
  havel: "bronyua",
  light_armor: "bronyua_legkauya",
  jester: "poleznoe",
  mimic_helm: "poleznoe",
  sorcery: "Spell_na_uron",
  soul_spear: "Spell_na_uron",
  miracle: "Spell_na_baff",
  lightning_spear: "Spell_na_uron",
  pyromancy: "Spell_na_uron",
  warmth: "Spell_na_baff",
  hex: "Spell_na_uron",
  dark_orb: "Spell_na_uron",
  ring_blades: "Kolco_na_uron",
  ring_serpent_silver: "Kolco",
  ring_serpent_gold: "Kolco",
  ring_chloranthy: "Kolco",
  ring_binding: "Kolco",
  ring_dragon: "Kolco",
  ring_steel: "Kolco",
  titanite_shard: "obizhni_titanit",
  titanite_large: "obizhni_titanit",
  titanite_chunk: "obizhni_titanit",
  titanite_slab: "obizhni_titanit",
  twinkling: "merzaushi_titanit",
  petrified_bone: "kost_drakona",
  faintstone: "kamen_zakalki",
  firedrake: "kamen_zakalki",
  boltstone: "kamen_zakalki",
  darkstone: "kamen_zakalki",
  branch: "vetkabilogo",
  forgotten_key: "kluchevoui",
  king_ring: "Kolco",
  soldier_key: "kluchevoui",
  blacksmith_key: "kluchevoui",
  pharro_lockstone: "poleznoe",
  ascetic: "ugoldvrashdi",
  human_effigy: "lifegeme",
  estus_shard: "ozkolok_estusa",
  sublime_bone: "gor_oskolok",
  soul_vessel: "poleznoe",
  homeward_bone: "lifegeme"
};

export const TAG_CATEGORIES = [
  {
    id: "presets",
    name: "Все теги",
    icon: "./assets/images/ikonki_tegov/poleznoe.png",
    tags: PRESET_TAGS
  }
];

export const RESISTANCE_GROUPS = [
  {
    id: "magic",
    name: "Магические",
    items: [
      { key: "magic", label: "Магия", icon: "./assets/images/ikonki_rezistov/magicheskiy_rezist.png" },
      { key: "lightning", label: "Молния", icon: "./assets/images/ikonki_rezistov/rezist_k_molniyam.png" },
      { key: "fire", label: "Огонь", icon: "./assets/images/ikonki_rezistov/rezist_k_ognu.png" },
      { key: "dark", label: "Тьма", icon: "./assets/images/ikonki_rezistov/rezist_k_tme.png" }
    ]
  },
  {
    id: "phys",
    name: "Физические",
    items: [
      { key: "slash", label: "Режущий", icon: "./assets/images/ikonki_rezistov/zaschita_ot_rezhuschego_udara.png" },
      { key: "strike", label: "Удар", icon: "./assets/images/ikonki_rezistov/zaschita_ot_udara.png" },
      { key: "thrust", label: "Выпад", icon: "./assets/images/ikonki_rezistov/zaschita_ot_vypada.png" }
    ]
  },
  {
    id: "status",
    name: "Статусы",
    items: [
      { key: "poison", label: "Отравление", icon: "./assets/images/ikonki_rezistov/rezist_ot_otravleniya.png" },
      { key: "bleed", label: "Кровотечение", icon: "./assets/images/ikonki_rezistov/rezist_ot_krovotecheniya.png" }
    ]
  }
];

export const RESISTANCE_TYPES = [
  ...RESISTANCE_GROUPS[0].items,
  ...RESISTANCE_GROUPS[1].items,
  ...RESISTANCE_GROUPS[2].items
];

function renderChipHtml(item, val) {
  const rawVal = val || "0%";
  const isImmune = rawVal.toLowerCase().includes("иммун");
  const numVal = parseInt(rawVal, 10);
  let extraClass = "";
  let displayVal = rawVal;
  if (isImmune) {
    extraClass = "is-immune";
    displayVal = "Имм.";
  } else if (!isNaN(numVal) && numVal < 0) {
    extraClass = "is-weak";
  } else if (!isNaN(numVal) && numVal >= 50) {
    extraClass = "is-high";
  }
  return `
    <div class="resist-chip ${extraClass}" title="${item.label}: ${rawVal}">
      <img src="${item.icon}" alt="${item.label}" class="resist-chip-icon" />
      <span class="resist-chip-val">${displayVal}</span>
    </div>
  `;
}

export function renderResistancesHtml(resistances) {
  if (!resistances) return "";
  
  // Support both dual mode ({ melee, ranged }) and legacy flat mode
  const meleeData = resistances.melee || resistances;
  const rangedData = resistances.ranged || resistances;

  const renderGroup = (groupId, data, modeTitle) => {
    const groupDef = RESISTANCE_GROUPS.find(g => g.id === groupId);
    if (!groupDef) return "";
    return `
      <div class="resist-group frame-${groupId}" title="${groupDef.name} (${modeTitle})">
        ${groupDef.items.map(it => renderChipHtml(it, data[it.key])).join("")}
      </div>
    `;
  };

  return `
    <div class="boss-resists-table">
      <!-- Line 1: Melee (Ближний бой) -->
      <div class="resists-line resists-line-melee">
        <span class="combat-mode-badge badge-melee" title="Ближний бой">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"></polyline>
            <line x1="13" y1="19" x2="19" y2="13"></line>
            <line x1="16" y1="16" x2="20" y2="20"></line>
          </svg>
        </span>
        ${renderGroup("magic", meleeData, "Ближний бой")}
        ${renderGroup("phys", meleeData, "Ближний бой")}
        ${renderGroup("status", meleeData, "Статус-эффекты")}
      </div>
      <!-- Line 2: Ranged (Дальний бой) -->
      <div class="resists-line resists-line-ranged">
        <span class="combat-mode-badge badge-ranged" title="Дальний бой">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9"></circle>
            <circle cx="12" cy="12" r="3"></circle>
            <line x1="12" y1="3" x2="12" y2="6"></line>
            <line x1="12" y1="18" x2="12" y2="21"></line>
          </svg>
        </span>
        ${renderGroup("magic", rangedData, "Дальний бой")}
        ${renderGroup("phys", rangedData, "Дальний бой")}
        ${renderGroup("status", rangedData, "Статус-эффекты")}
      </div>
    </div>
  `;
}

/**
 * Splits location string by comma and renders each location part in its own framed badge.
 * e.g. "Колокольня Луны, Башня Солнца" -> [Колокольня Луны] [Башня Солнца]
 */
export function renderLocationBadgesHtml(locationStr) {
  if (!locationStr || typeof locationStr !== 'string' || !locationStr.trim()) return '';
  const parts = locationStr.split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length === 0) return '';

  return parts.map(part => `<span class="card-location-frame">${part}</span>`).join('');
}

// Dark Souls 2 Bosses Database (41 Bosses with icons & dual melee/ranged resistances)
export const DS2_BOSSES = [
  {
    "id": "last_giant",
    "name": "Последний гигант",
    "icon": "./assets/images/ikonki_bossov/posledniy_gigant.jpg",
    "category": "Лес Павших Гигантов",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "30%",
        "dark": "10%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "41%",
        "fire": "41%",
        "dark": "24%",
        "slash": "15%",
        "strike": "15%",
        "thrust": "15%",
        "poison": "30%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "dragonrider",
    "name": "Драконий всадник",
    "icon": "./assets/images/ikonki_bossov/drakoniy_vsadnik.jpg",
    "category": "Башня Хейда",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "15%",
        "dark": "30%",
        "slash": "7%",
        "strike": "-20%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "28%",
        "dark": "41%",
        "slash": "21%",
        "strike": "-2%",
        "thrust": "15%",
        "poison": "30%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "lost_sinner",
    "name": "Забытая Грешница",
    "icon": "./assets/images/ikonki_bossov/zabytaya_greshnitsa.jpg",
    "category": "Холм Грешников",
    "resistances": {
      "melee": {
        "magic": "15%",
        "lightning": "30%",
        "fire": "50%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "50%",
        "bleed": "50%"
      },
      "ranged": {
        "magic": "28%",
        "lightning": "51%",
        "fire": "58%",
        "dark": "41%",
        "slash": "10%",
        "strike": "10%",
        "thrust": "10%",
        "poison": "50%",
        "bleed": "50%"
      }
    }
  },
  {
    "id": "scorpioness_najka",
    "name": "Скорпион Нажка",
    "icon": "./assets/images/ikonki_bossov/skorpion_nazhka.jpg",
    "category": "Темнолесье",
    "resistances": {
      "melee": {
        "magic": "50%",
        "lightning": "30%",
        "fire": "15%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "-35%",
        "poison": "Иммунитет",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "58%",
        "lightning": "41%",
        "fire": "28%",
        "dark": "41%",
        "slash": "15%",
        "strike": "15%",
        "thrust": "-15%",
        "poison": "Иммунитет",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "prowling_magus",
    "name": "Странствующий маг и прихожане",
    "icon": "./assets/images/ikonki_bossov/stranstvuyuschiy_mag_i_prihozhane.jpg",
    "category": "Бухта Брайт-Стоун Тселдора",
    "resistances": {
      "melee": {
        "magic": "50%",
        "lightning": "10%",
        "fire": "30%",
        "dark": "50%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "50%",
        "lightning": "10%",
        "fire": "30%",
        "dark": "50%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "freja",
    "name": "Фрея Возлюбленная Герцога",
    "icon": "./assets/images/ikonki_bossov/freya_vozlyublennaya_gertcoga.jpg",
    "category": "Бухта Брайт-Стоун Тселдора",
    "resistances": {
      "melee": {
        "magic": "50%",
        "lightning": "50%",
        "fire": "30%",
        "dark": "50%",
        "slash": "7%",
        "strike": "-10%",
        "thrust": "30%",
        "poison": "Иммунитет",
        "bleed": "15%"
      },
      "ranged": {
        "magic": "58%",
        "lightning": "58%",
        "fire": "41%",
        "dark": "58%",
        "slash": "16%",
        "strike": "1%",
        "thrust": "37%",
        "poison": "Иммунитет",
        "bleed": "15%"
      }
    }
  },
  {
    "id": "skeleton_lords",
    "name": "Повелители скелетов",
    "icon": "./assets/images/ikonki_bossov/poveliteli_skeletov.jpg",
    "category": "Роща Охотника",
    "resistances": {
      "melee": {
        "magic": "50%",
        "lightning": "30%",
        "fire": "10%",
        "dark": "30%",
        "slash": "0%",
        "strike": "-50%",
        "thrust": "40%",
        "poison": "Иммунитет",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "58%",
        "lightning": "41%",
        "fire": "24%",
        "dark": "41%",
        "slash": "10%",
        "strike": "-35%",
        "thrust": "46%",
        "poison": "Иммунитет",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "covetous_demon",
    "name": "Алчный Демон",
    "icon": "./assets/images/ikonki_bossov/alchnyy_demon.jpg",
    "category": "Долина Жатвы",
    "resistances": {
      "melee": {
        "magic": "15%",
        "lightning": "50%",
        "fire": "15%",
        "dark": "30%",
        "slash": "-10%",
        "strike": "30%",
        "thrust": "-35%",
        "poison": "85%",
        "bleed": "15%"
      },
      "ranged": {
        "magic": "28%",
        "lightning": "58%",
        "fire": "28%",
        "dark": "41%",
        "slash": "7%",
        "strike": "41%",
        "thrust": "-15%",
        "poison": "85%",
        "bleed": "15%"
      }
    }
  },
  {
    "id": "mytha",
    "name": "Мита Губительная Королева",
    "icon": "./assets/images/ikonki_bossov/mita_gubitelnaya_koroleva.jpg",
    "category": "Земляной Пик",
    "resistances": {
      "melee": {
        "magic": "50%",
        "lightning": "50%",
        "fire": "15%",
        "dark": "30%",
        "slash": "7%",
        "strike": "-10%",
        "thrust": "-20%",
        "poison": "Иммунитет",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "58%",
        "lightning": "58%",
        "fire": "28%",
        "dark": "41%",
        "slash": "21%",
        "strike": "7%",
        "thrust": "-2%",
        "poison": "Иммунитет",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "old_iron_king",
    "name": "Старый Железный Король",
    "icon": "./assets/images/ikonki_bossov/staryy_zheleznyy_korol.jpg",
    "category": "Железная Цитадель",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "85%",
        "dark": "30%",
        "slash": "0%",
        "strike": "-20%",
        "thrust": "0%",
        "poison": "50%",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "87%",
        "dark": "41%",
        "slash": "15%",
        "strike": "-2%",
        "thrust": "15%",
        "poison": "50%",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "rotten",
    "name": "Гниющий",
    "icon": "./assets/images/ikonki_bossov/gnoyuschiy.jpg",
    "category": "Черная Расселина",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "30%",
        "dark": "50%",
        "slash": "-10%",
        "strike": "15%",
        "thrust": "-35%",
        "poison": "70%",
        "bleed": "15%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "41%",
        "dark": "58%",
        "slash": "7%",
        "strike": "28%",
        "thrust": "-15%",
        "poison": "70%",
        "bleed": "15%"
      }
    }
  },
  {
    "id": "twin_dragonriders",
    "name": "Два Драконьих всадника",
    "icon": "./assets/images/ikonki_bossov/dva_drakonikh_vsadnika.jpg",
    "category": "Замок Дранглик",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "15%",
        "dark": "30%",
        "slash": "7%",
        "strike": "-20%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "28%",
        "dark": "41%",
        "slash": "21%",
        "strike": "-2%",
        "thrust": "15%",
        "poison": "30%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "looking_glass_knight",
    "name": "Зеркальный рыцарь",
    "icon": "./assets/images/ikonki_bossov/zerkalnyy_rytsar.jpg",
    "category": "Замок Дранглик",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "55%",
        "fire": "60%",
        "dark": "30%",
        "slash": "7%",
        "strike": "-20%",
        "thrust": "7%",
        "poison": "50%",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "62%",
        "fire": "66%",
        "dark": "41%",
        "slash": "16%",
        "strike": "-8%",
        "thrust": "16%",
        "poison": "50%",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "demon_of_song",
    "name": "Демон песни",
    "icon": "./assets/images/ikonki_bossov/demon_pesni.jpg",
    "category": "Храм Аманы",
    "resistances": {
      "melee": {
        "magic": "15%",
        "lightning": "15%",
        "fire": "60%",
        "dark": "15%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "50%",
        "bleed": "15%"
      },
      "ranged": {
        "magic": "28%",
        "lightning": "28%",
        "fire": "66%",
        "dark": "28%",
        "slash": "10%",
        "strike": "10%",
        "thrust": "10%",
        "poison": "50%",
        "bleed": "15%"
      }
    }
  },
  {
    "id": "velstadt",
    "name": "Вельстадт королевский защитник",
    "icon": "./assets/images/ikonki_bossov/velstadt_korolevskiy_zaschitnik.jpg",
    "category": "Склеп Нежити",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "30%",
        "dark": "50%",
        "slash": "7%",
        "strike": "-10%",
        "thrust": "7%",
        "poison": "50%",
        "bleed": "50%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "41%",
        "dark": "58%",
        "slash": "21%",
        "strike": "7%",
        "thrust": "21%",
        "poison": "50%",
        "bleed": "50%"
      }
    }
  },
  {
    "id": "guardian_dragon",
    "name": "Дракон Страж",
    "icon": "./assets/images/ikonki_bossov/drakon_strazh.jpg",
    "category": "Цитадель Алдии",
    "resistances": {
      "melee": {
        "magic": "10%",
        "lightning": "30%",
        "fire": "50%",
        "dark": "10%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "24%",
        "lightning": "41%",
        "fire": "58%",
        "dark": "24%",
        "slash": "10%",
        "strike": "10%",
        "thrust": "10%",
        "poison": "30%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "giant_lord",
    "name": "Повелитель гигантов",
    "icon": "./assets/images/ikonki_bossov/povelitel_gigantov.jpg",
    "category": "Память Джейка",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "30%",
        "dark": "10%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "41%",
        "fire": "41%",
        "dark": "24%",
        "slash": "15%",
        "strike": "15%",
        "thrust": "15%",
        "poison": "30%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "throne_duo",
    "name": "Защитник трона и Смотритель трона",
    "icon": "./assets/images/ikonki_bossov/zaschitnik_trona_i_smotreltel_trona.jpg",
    "category": "Трон Желания",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "30%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "50%",
        "bleed": "50%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "41%",
        "dark": "41%",
        "slash": "15%",
        "strike": "15%",
        "thrust": "15%",
        "poison": "50%",
        "bleed": "50%"
      }
    }
  },
  {
    "id": "nashandra",
    "name": "Нашандра",
    "icon": "./assets/images/ikonki_bossov/nashandra.jpg",
    "category": "Трон Желания",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "30%",
        "dark": "50%",
        "slash": "0%",
        "strike": "-10%",
        "thrust": "0%",
        "poison": "70%",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "41%",
        "dark": "58%",
        "slash": "15%",
        "strike": "7%",
        "thrust": "15%",
        "poison": "70%",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "pursuer",
    "name": "Преследователь",
    "icon": "./assets/images/ikonki_bossov/presledovatel.jpg",
    "category": "Лес Павших Гигантов",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "10%",
        "fire": "30%",
        "dark": "50%",
        "slash": "7%",
        "strike": "-20%",
        "thrust": "7%",
        "poison": "50%",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "24%",
        "fire": "41%",
        "dark": "58%",
        "slash": "21%",
        "strike": "-2%",
        "thrust": "21%",
        "poison": "50%",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "old_dragonslayer",
    "name": "Древний Драконоборец",
    "icon": "./assets/images/ikonki_bossov/drevniy_drakonoborec.jpg",
    "category": "Собор Лазурного Пути",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "30%",
        "dark": "50%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "41%",
        "fire": "41%",
        "dark": "58%",
        "slash": "15%",
        "strike": "15%",
        "thrust": "15%",
        "poison": "30%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "flexile_sentry",
    "name": "Гибкий часовой",
    "icon": "./assets/images/ikonki_bossov/gibkiy_chasovoy.jpg",
    "category": "Безлюдная Пристань",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "45%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "53%",
        "dark": "41%",
        "slash": "15%",
        "strike": "15%",
        "thrust": "15%",
        "poison": "30%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "ruin_sentinels",
    "name": "Стражи Руин",
    "icon": "./assets/images/ikonki_bossov/strazhi_ruin.jpg",
    "category": "Забытая Крепость",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "30%",
        "dark": "30%",
        "slash": "7%",
        "strike": "-35%",
        "thrust": "7%",
        "poison": "30%",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "41%",
        "dark": "41%",
        "slash": "16%",
        "strike": "-22%",
        "thrust": "16%",
        "poison": "30%",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "belfry_gargoyles",
    "name": "Горгульи с башни",
    "icon": "./assets/images/ikonki_bossov/gorguli_s_bashni.jpg",
    "category": "Колокольня Луны",
    "resistances": {
      "melee": {
        "magic": "15%",
        "lightning": "30%",
        "fire": "30%",
        "dark": "30%",
        "slash": "7%",
        "strike": "-35%",
        "thrust": "7%",
        "poison": "50%",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "28%",
        "lightning": "41%",
        "fire": "41%",
        "dark": "41%",
        "slash": "16%",
        "strike": "-22%",
        "thrust": "16%",
        "poison": "50%",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "chariot",
    "name": "Колесница палача",
    "icon": "./assets/images/ikonki_bossov/kolesnica_palacha.jpg",
    "category": "Чистилище Нежити",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "15%",
        "dark": "50%",
        "slash": "0%",
        "strike": "15%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "15%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "28%",
        "dark": "58%",
        "slash": "15%",
        "strike": "28%",
        "thrust": "15%",
        "poison": "30%",
        "bleed": "15%"
      }
    }
  },
  {
    "id": "royal_rat_authority",
    "name": "Командир крысиной гвардии",
    "icon": "./assets/images/ikonki_bossov/komandir_krysinoi_gvardii.jpg",
    "category": "Двери Фарроса",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "10%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "70%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "41%",
        "fire": "24%",
        "dark": "41%",
        "slash": "10%",
        "strike": "10%",
        "thrust": "10%",
        "poison": "70%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "royal_rat_vanguard",
    "name": "Боец крысиной гвардии",
    "icon": "./assets/images/ikonki_bossov/boec_krysinoi_gvardii.jpg",
    "category": "Могила Святых",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "10%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "70%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "10%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "70%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "smelter_demon",
    "name": "Демон из Плавильни",
    "icon": "./assets/images/ikonki_bossov/demon_iz_plavilni.jpg",
    "category": "Железная Цитадель",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "70%",
        "dark": "30%",
        "slash": "7%",
        "strike": "-10%",
        "thrust": "7%",
        "poison": "30%",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "41%",
        "fire": "75%",
        "dark": "41%",
        "slash": "21%",
        "strike": "7%",
        "thrust": "21%",
        "poison": "30%",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "ancient_dragon",
    "name": "Древний Дракон",
    "icon": "./assets/images/ikonki_bossov/drevniy_drakon.jpg",
    "category": "Храм Дракона",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "85%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "70%",
        "bleed": "50%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "41%",
        "fire": "87%",
        "dark": "41%",
        "slash": "15%",
        "strike": "15%",
        "thrust": "15%",
        "poison": "70%",
        "bleed": "50%"
      }
    }
  },
  {
    "id": "darklurker",
    "name": "Прячущийся во тьме",
    "icon": "./assets/images/ikonki_bossov/pryachuschiy­sya_vo_tme.jpg",
    "category": "Темная Бездна Былого",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "15%",
        "fire": "30%",
        "dark": "70%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "Иммунитет",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "28%",
        "fire": "41%",
        "dark": "75%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "Иммунитет",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "vendrik",
    "name": "Вендрик",
    "icon": "./assets/images/ikonki_bossov/vendrik.jpg",
    "category": "Склеп Нежити",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "30%",
        "dark": "50%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "Иммунитет",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "41%",
        "lightning": "41%",
        "fire": "41%",
        "dark": "58%",
        "slash": "15%",
        "strike": "15%",
        "thrust": "15%",
        "poison": "Иммунитет",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "aldia",
    "name": "Алдия ученый Первородного Греха",
    "icon": "./assets/images/ikonki_bossov/aldiya_uchenyy_pervorodnogo_greha.jpg",
    "category": "Трон Желания",
    "resistances": {
      "melee": {
        "magic": "37%",
        "lightning": "30%",
        "fire": "51%",
        "dark": "51%",
        "slash": "-10%",
        "strike": "30%",
        "thrust": "7%",
        "poison": "79%",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "70%",
        "lightning": "70%",
        "fire": "73%",
        "dark": "72%",
        "slash": "12%",
        "strike": "44%",
        "thrust": "26%",
        "poison": "79%",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "gank_squad",
    "name": "Варг, Церах и Разорительница Гробниц",
    "icon": "./assets/images/ikonki_bossov/varg_cerah_i_razoritelnica_grobnic.jpg",
    "category": "DLC: Шульва",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "30%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "30%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "67%",
        "lightning": "70%",
        "fire": "61%",
        "dark": "60%",
        "slash": "20%",
        "strike": "20%",
        "thrust": "20%",
        "poison": "30%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "elana",
    "name": "Скверная королева Элана",
    "icon": "./assets/images/ikonki_bossov/skvernaya_koroleva_elana.jpg",
    "category": "DLC: Шульва",
    "resistances": {
      "melee": {
        "magic": "16%",
        "lightning": "30%",
        "fire": "30%",
        "dark": "51%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "Иммунитет",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "60%",
        "lightning": "70%",
        "fire": "61%",
        "dark": "72%",
        "slash": "20%",
        "strike": "20%",
        "thrust": "20%",
        "poison": "Иммунитет",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "sinh",
    "name": "Син Дремлющий дракон",
    "icon": "./assets/images/ikonki_bossov/sin_dremlyuschiy_drakon.jpg",
    "category": "DLC: Шульва",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "16%",
        "fire": "51%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "Иммунитет",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "67%",
        "lightning": "64%",
        "fire": "73%",
        "dark": "60%",
        "slash": "20%",
        "strike": "20%",
        "thrust": "20%",
        "poison": "Иммунитет",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "fume_knight",
    "name": "Дымный рыцарь",
    "icon": "./assets/images/ikonki_bossov/dymnyy_rycar.jpg",
    "category": "DLC: Мглистая Башня",
    "resistances": {
      "melee": {
        "magic": "37%",
        "lightning": "37%",
        "fire": "80%",
        "dark": "37%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "Иммунитет",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "70%",
        "lightning": "73%",
        "fire": "88%",
        "dark": "64%",
        "slash": "20%",
        "strike": "20%",
        "thrust": "20%",
        "poison": "Иммунитет",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "sir_alonne",
    "name": "Сэр Алонн",
    "icon": "./assets/images/ikonki_bossov/ser_alonn.jpg",
    "category": "DLC: Память Старого Железного Короля",
    "resistances": {
      "melee": {
        "magic": "30%",
        "lightning": "30%",
        "fire": "44%",
        "dark": "30%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "86%",
        "bleed": "50%"
      },
      "ranged": {
        "magic": "67%",
        "lightning": "70%",
        "fire": "69%",
        "dark": "60%",
        "slash": "20%",
        "strike": "20%",
        "thrust": "20%",
        "poison": "86%",
        "bleed": "50%"
      }
    }
  },
  {
    "id": "blue_smelter_demon",
    "name": "Старый Демон из Плавильни",
    "icon": "./assets/images/ikonki_bossov/staryy_demon_iz_plavilni.jpg",
    "category": "DLC: Железный Проход",
    "resistances": {
      "melee": {
        "magic": "72%",
        "lightning": "30%",
        "fire": "44%",
        "dark": "30%",
        "slash": "7%",
        "strike": "-10%",
        "thrust": "7%",
        "poison": "30%",
        "bleed": "Иммунитет"
      },
      "ranged": {
        "magic": "87%",
        "lightning": "70%",
        "fire": "69%",
        "dark": "60%",
        "slash": "26%",
        "strike": "12%",
        "thrust": "26%",
        "poison": "30%",
        "bleed": "Иммунитет"
      }
    }
  },
  {
    "id": "aava",
    "name": "Аава питомец короля",
    "icon": "./assets/images/ikonki_bossov/aava_pitomec_korolya.jpg",
    "category": "DLC: Элеум Лойс",
    "resistances": {
      "melee": {
        "magic": "37%",
        "lightning": "30%",
        "fire": "23%",
        "dark": "30%",
        "slash": "0%",
        "strike": "7%",
        "thrust": "-10%",
        "poison": "79%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "70%",
        "lightning": "70%",
        "fire": "57%",
        "dark": "60%",
        "slash": "20%",
        "strike": "26%",
        "thrust": "12%",
        "poison": "79%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "lud_and_zallen",
    "name": "Луд питомец короля и Заллен питомец короля",
    "icon": "./assets/images/ikonki_bossov/lud_pitomec_korolya_i_zallen_pitomec_korolya.jpg",
    "category": "DLC: Ледяная Окраина",
    "resistances": {
      "melee": {
        "magic": "37%",
        "lightning": "30%",
        "fire": "23%",
        "dark": "30%",
        "slash": "0%",
        "strike": "7%",
        "thrust": "-10%",
        "poison": "79%",
        "bleed": "30%"
      },
      "ranged": {
        "magic": "70%",
        "lightning": "70%",
        "fire": "57%",
        "dark": "60%",
        "slash": "20%",
        "strike": "26%",
        "thrust": "12%",
        "poison": "79%",
        "bleed": "30%"
      }
    }
  },
  {
    "id": "burnt_ivory_king",
    "name": "Сгоревший Король Слоновой Кости",
    "icon": "./assets/images/ikonki_bossov/sgorevshiy_korol_slonovoy_kosti.jpg",
    "category": "DLC: Старый Хаос",
    "resistances": {
      "melee": {
        "magic": "44%",
        "lightning": "30%",
        "fire": "44%",
        "dark": "44%",
        "slash": "0%",
        "strike": "0%",
        "thrust": "0%",
        "poison": "79%",
        "bleed": "51%"
      },
      "ranged": {
        "magic": "73%",
        "lightning": "70%",
        "fire": "69%",
        "dark": "68%",
        "slash": "20%",
        "strike": "20%",
        "thrust": "20%",
        "poison": "79%",
        "bleed": "51%"
      }
    }
  }
];

export const DS2_MERCHANTS_DATA = [
  {
    slug: "torgovets_brony_maglin",
    name: "Торговец броней Маглин",
    location: "Маджула"
  },
  {
    slug: "staraya_torgovka_melentiya",
    name: "Старая торговка Мелентия",
    location: "Лес Павших Гигантов, Маджула"
  },
  {
    slug: "torgovka_rudoy_hloenn",
    name: "Торговка рудой Хлоэнн",
    location: "Долина Жатвы, Маджула"
  },
  {
    slug: "agdeyn_khranitel_sklepa",
    name: "Агдейн Хранитель склепа",
    location: "Склеп Нежити"
  },
  {
    slug: "alsanna_nemoy_orakul",
    name: "Альсанна немой оракул",
    location: "Храм Зимы"
  },
  {
    slug: "benhart_iz_dzhugo",
    name: "Бенхарт из Джуго",
    location: "Маджула, Дальние Земли"
  },
  {
    slug: "vendrik_iz_proshlogo",
    name: "Вендрик из прошлого",
    location: "Склеп Нежити"
  },
  {
    slug: "vozhd_vengarl",
    name: "Вождь Венгарл",
    location: "Темные Руины"
  },
  {
    slug: "grandal_idushchiy_vo_tme",
    name: "Грандал идущий во Тьме",
    location: "Темнолесье, Дальние Земли",
    covenant: "Пилигримы Тьмы"
  },
  {
    slug: "dobrodushnyy_peyt",
    name: "Добродушный Пэйт",
    location: "Лес Павших Гигантов, Дальние Земли"
  },
  {
    slug: "zashchitnik_kolokolni",
    name: "Защитник Колокольни",
    location: "Колокольня Луны, Башня Солнца",
    covenant: "Хранители Колокола"
  },
  {
    slug: "kantsler_vellager",
    name: "Канцлер Веллагер",
    location: "Замок Дранглик"
  },
  {
    slug: "izumrudnyy_vestnik",
    name: "Изумрудный Вестник",
    location: "Маджула, Гнездо Дракона"
  },
  {
    slug: "kapitan_drammond",
    name: "Капитан Драммонд",
    location: "Память Ваммара"
  },
  {
    slug: "kartograf_keyl",
    name: "Картограф Кейл",
    location: "Лес Павших Гигантов, Маджула"
  },
  {
    slug: "karkhillion_fold",
    name: "Кархиллион Фолд",
    location: "Безлюдная пристань, Маджула"
  },
  {
    slug: "korolevskiy_mag_navlaan",
    name: "Королевский маг Навлаан",
    location: "Цитадель Алдии"
  },
  {
    slug: "kreiton_skitalets",
    name: "Крейтон Скиталец",
    location: "Темнолесье, Дальние Земли"
  },
  {
    slug: "kromvel_izbavitel",
    name: "Кромвель Избавитель",
    location: "Бухта Брайт-Стоун Тселдора"
  },
  {
    slug: "krysinyy_korol",
    name: "Крысиный Король",
    location: "Яма Маджулы, Двери Фарроса",
    covenant: "Орден Крысиного Короля"
  },
  {
    slug: "kuznets_lenigrast",
    name: "Кузнец Лениграст",
    location: "Маджула"
  },
  {
    slug: "lestnichiy_gilligan",
    name: "Лестничий Гиллиган",
    location: "Земляной пик, Маджула"
  },
  {
    slug: "lisiya_iz_lindelta",
    name: "Лисия из Линдельта",
    location: "Башня Хейда, Механизм Ротонды"
  },
  {
    slug: "lukatiel_iz_mirry",
    name: "Лукатиэль из Мирры",
    location: "Забытая Крепость, Дальние Земли"
  },
  {
    slug: "magerold_iz_lanafir",
    name: "Магеролд из Ланафира",
    location: "Железная Цитадель",
    covenant: "Реликвии Дракона"
  },
  {
    slug: "makdaff_tverdaya_ruka",
    name: "МакДафф Твердая Рука",
    location: "Забытая Крепость"
  },
  {
    slug: "malyutka_gren",
    name: "Малютка Грен",
    location: "Чистилище Нежити",
    covenant: "Братство Крови"
  },
  {
    slug: "milaya_shalkuar",
    name: "Милая Шалкуар",
    location: "Маджула"
  },
  {
    slug: "milibet",
    name: "Милибет",
    location: "Междумирье"
  },
  {
    slug: "milfanito",
    name: "Мильфанито",
    location: "Храм Аманы, Замок Дранглик"
  },
  {
    slug: "odinokiy_gavlan",
    name: "Одинокий Гавлан",
    location: "Безлюдная Пристань, Дальние Земли"
  },
  {
    slug: "oruzheynik_ornifeks",
    name: "Оружейник Орнифекс",
    location: "Темнолесье, Бухта Брайт-Стоун Тселдора"
  },
  {
    slug: "poluskorpion_tark",
    name: "Полускорпион Тарк",
    location: "Темнолесье"
  },
  {
    slug: "rozabet_iz_melfii",
    name: "Розабет из Мельфии",
    location: "Маджула"
  },
  {
    slug: "siniy_strazh_targrey",
    name: "Синий Страж Таргрей",
    location: "Башня Хейда",
    covenant: "Синие Стражи"
  },
  {
    slug: "streyd_iz_olafisa",
    name: "Стрэйд из Олафиса",
    location: "Забытая Крепость"
  },
  {
    slug: "unylyy_solden",
    name: "Унылый Солден",
    location: "Маджула",
    covenant: "Лазурный Путь"
  },
  {
    slug: "felkin_izgoy",
    name: "Фелкин Изгой",
    location: "Роща Охотника"
  },
  {
    slug: "nasledniki_solntsa",
    name: "Наследники Солнца",
    location: "Разрушенная статуя, Земляной Пик"
  },
  {
    slug: "obshchestvo_chempionov",
    name: "Общество Чемпионов",
    location: "Камень чемпионов, Маджула"
  }
];

/**
 * Removes Russian grammatical endings for fuzzy search matching across grammatical cases.
 */
export function stemRussianWord(word) {
  if (!word) return '';
  if (word.length > 3) {
    word = word.replace(/(ого|его|ому|ему|ыми|ими|ей|ой|ий|ый|ое|ее|ая|яя|ом|ем|ам|ям|ах|ях|ов|ев|ие|ые|ам|ям|а|я|у|ю|е|о|ы|и)$/, '');
  }
  return word.replace(/ь$/, '');
}

// Dark Souls 2 Boss Arenas Database (41 Arenas with locations and bosspit metadata)
export const DS2_BOSS_ARENAS_DATA = [
  {
    id: "last_giant",
    name: "Арена Последнего Гиганта",
    originalBossName: "Последний гигант",
    location: "Лес Павших Гигантов"
  },
  {
    id: "dragonrider",
    name: "Арена Драконьего Всадника",
    originalBossName: "Драконий всадник",
    location: "Башня Хейда"
  },
  {
    id: "lost_sinner",
    name: "Арена Забытой Грешницы",
    originalBossName: "Забытая Грешница",
    location: "Забытая Крепость"
  },
  {
    id: "scorpioness_najka",
    name: "Арена Скорпиона Нажки",
    originalBossName: "Скорпион Нажка",
    location: "Темнолесье"
  },
  {
    id: "prowling_magus",
    name: "Арена Странствующего Мага и Прихожан",
    originalBossName: "Странствующий маг и прихожане",
    location: "Бухта Брайт-Стоун Тселдора"
  },
  {
    id: "freja",
    name: "Арена Фреи Возлюбленной Герцога",
    originalBossName: "Фрея Возлюбленная Герцога",
    location: "Бухта Брайт-Стоун Тселдора"
  },
  {
    id: "skeleton_lords",
    name: "Арена Повелителей Скелетов",
    originalBossName: "Повелители скелетов",
    location: "Роща Охотника"
  },
  {
    id: "covetous_demon",
    name: "Арена Алчного Демона",
    originalBossName: "Алчный Демон",
    location: "Земляной пик"
  },
  {
    id: "mytha",
    name: "Арена Миты Губительной Королевы",
    originalBossName: "Мита Губительная Королева",
    location: "Земляной пик"
  },
  {
    id: "old_iron_king",
    name: "Арена Старого Железного Короля",
    originalBossName: "Старый Железный Король",
    location: "Железная Цитадель"
  },
  {
    id: "rotten",
    name: "Арена Гниющего",
    originalBossName: "Гниющий",
    location: "Черная Расселина"
  },
  {
    id: "twin_dragonriders",
    name: "Арена Двух Драконьих Всадников",
    originalBossName: "Два Драконьих всадника",
    location: "Замок Дранглик"
  },
  {
    id: "looking_glass_knight",
    name: "Арена Зеркального Рыцаря",
    originalBossName: "Зеркальный рыцарь",
    location: "Замок Дранглик"
  },
  {
    id: "demon_of_song",
    name: "Арена Демона Песни",
    originalBossName: "Демон песни",
    location: "Храм Аманы"
  },
  {
    id: "velstadt",
    name: "Арена Вельстадта Королевского Защитника",
    originalBossName: "Вельстадт королевский защитник",
    location: "Склеп Нежити"
  },
  {
    id: "guardian_dragon",
    name: "Арена Дракона Стража",
    originalBossName: "Дракон Страж",
    location: "Храм Дракона"
  },
  {
    id: "giant_lord",
    name: "Арена Повелителя Гигантов",
    originalBossName: "Повелитель гигантов",
    location: "Память Джейта"
  },
  {
    id: "throne_duo",
    name: "Арена Защитника и Смотрителя Трона",
    originalBossName: "Защитник трона и Смотритель трона",
    location: "Трон Желания"
  },
  {
    id: "nashandra",
    name: "Арена Нашандры",
    originalBossName: "Нашандра",
    location: "Трон Желания"
  },
  {
    id: "pursuer",
    name: "Арена Преследователя",
    originalBossName: "Преследователь",
    location: "Лес павших Гигантов"
  },
  {
    id: "old_dragonslayer",
    name: "Арена Древнего Драконоборца",
    originalBossName: "Древний Драконоборец",
    location: "Башня Хейда"
  },
  {
    id: "flexile_sentry",
    name: "Арена Гибкого Часового",
    originalBossName: "Гибкий часовой",
    location: "Безлюдная Пристань"
  },
  {
    id: "ruin_sentinels",
    name: "Арена Стражей Руин",
    originalBossName: "Стражи Руин",
    location: "Забытая Крепость"
  },
  {
    id: "belfry_gargoyles",
    name: "Арена Горгулий с Башни",
    originalBossName: "Горгульи с башни",
    location: "Забытая Крепость"
  },
  {
    id: "chariot",
    name: "Арена Колесницы Палача",
    originalBossName: "Колесница палача",
    location: "Колизей Крови"
  },
  {
    id: "royal_rat_authority",
    name: "Арена Командира Крысиной Гвардии",
    originalBossName: "Командир крысиной гвардии",
    location: "Двери Фарроса"
  },
  {
    id: "royal_rat_vanguard",
    name: "Арена Бойца Крысиной Гвардии",
    originalBossName: "Боец крысиной гвардии",
    location: "Могила Святых"
  },
  {
    id: "smelter_demon",
    name: "Арена Демона из Плавильни",
    originalBossName: "Демон из Плавильни",
    location: "Железная Крепость"
  },
  {
    id: "ancient_dragon",
    name: "Арена Древнего Дракона",
    originalBossName: "Древний Дракон",
    location: "Храм Дракона"
  },
  {
    id: "darklurker",
    name: "Арена Прячущегося во Тьме",
    originalBossName: "Прячущийся во тьме",
    location: "Бездна Былого"
  },
  {
    id: "vendrik",
    name: "Арена Вендрика",
    originalBossName: "Вендрик",
    location: "Склеп Нежити"
  },
  {
    id: "aldia",
    name: "Арена Алдии Ученого Первородного Греха",
    originalBossName: "Алдия ученый Первородного Греха",
    location: "Трон Желания"
  },
  {
    id: "gank_squad",
    name: "Арена Варга, Цераха и Разорительницы Гробниц",
    originalBossName: "Варг, Церах и Разорительница Гробниц",
    location: "Пещера Мертвых"
  },
  {
    id: "elana",
    name: "Арена Скверной Королевы Эланы",
    originalBossName: "Скверная королева Элана",
    location: "Убежище Дракона"
  },
  {
    id: "sinh",
    name: "Арена Сина Дремлющего Дракона",
    originalBossName: "Син Дремлющий дракон",
    location: "Убежище Дракона"
  },
  {
    id: "fume_knight",
    name: "Арена Дымного Рыцаря",
    originalBossName: "Дымный рыцарь",
    location: "Мглистая Башня"
  },
  {
    id: "sir_alonne",
    name: "Арена Сэра Алонна",
    originalBossName: "Сэр Алонн",
    location: "Память Старого Железного Короля"
  },
  {
    id: "blue_smelter_demon",
    name: "Арена Старого Демона из Плавильни",
    originalBossName: "Старый Демон из Плавильни",
    location: "Железный Проход"
  },
  {
    id: "aava",
    name: "Арена Аавы Питомца Короля",
    originalBossName: "Аава питомец короля",
    location: "Ледяная Элеум Лойс"
  },
  {
    id: "lud_and_zallen",
    name: "Арена Луда и Заллена Питомцев Короля",
    originalBossName: "Луд питомец короля и Заллен питомец короля",
    location: "Холодные Окраины"
  },
  {
    id: "burnt_ivory_king",
    name: "Арена Сгоревшего Короля Слоновой Кости",
    originalBossName: "Сгоревший Король Слоновой Кости",
    location: "Предвечный Хаос"
  }
];

// Dark Souls 2 Locations Database (43 Locations)
export const DS2_LOCATIONS_DATA = [
  { id: "loc_mezhdumire", name: "Междумирье", avatar: "./assets/images/ikonki_lokaciy/Mezhdumire.jpg" },
  { id: "loc_madzhula", name: "Маджула", avatar: "./assets/images/ikonki_lokaciy/Madzhula.jpg" },
  { id: "loc_les_pavshikh_gigantov", name: "Лес Павших Гигантов", avatar: "./assets/images/ikonki_lokaciy/Les_Pavshikh_Gigantov.jpg" },
  { id: "loc_ognennaia_bashnia_kheida", name: "Огненная Башня Хейда", avatar: "./assets/images/ikonki_lokaciy/Ognennaia_Bashnia_Kheida.jpg" },
  { id: "loc_sobor_lazurnogo_puti", name: "Собор Лазурного Пути", avatar: "./assets/images/ikonki_lokaciy/Sobor_Lazurnogo_Puti.jpg" },
  { id: "loc_bezliudnaia_pristan", name: "Безлюдная Пристань", avatar: "./assets/images/ikonki_lokaciy/Bezliudnaia_Pristan.jpg" },
  { id: "loc_zabytaia_krepost", name: "Забытая Крепость", avatar: "./assets/images/ikonki_lokaciy/Zabytaia_Krepost.jpg" },
  { id: "loc_bashnia_luny", name: "Башня Луны", avatar: "./assets/images/ikonki_lokaciy/Bashnia_Luny.jpg" },
  { id: "loc_kholm_greshnikov", name: "Холм Грешников", avatar: "./assets/images/ikonki_lokaciy/Kholm_Greshnikov.jpg" },
  { id: "loc_temnolese", name: "Темнолесье", avatar: "./assets/images/ikonki_lokaciy/Temnolese.jpg" },
  { id: "loc_istinnoe_temnolese", name: "Истинное Темнолесье", avatar: "./assets/images/ikonki_lokaciy/Istinnoe_Temnolese.jpg" },
  { id: "loc_mogila_sviatykh", name: "Могила Святых", avatar: "./assets/images/ikonki_lokaciy/Mogila_Sviatykh.jpg" },
  { id: "loc_pomoika", name: "Помойка", avatar: "./assets/images/ikonki_lokaciy/Pomoika.jpg" },
  { id: "loc_chernaia_rasselina", name: "Черная Расселина", avatar: "./assets/images/ikonki_lokaciy/Chernaia_Rasselina.jpg" },
  { id: "loc_roshcha_ohotnika", name: "Роща Охотника", avatar: "./assets/images/ikonki_lokaciy/Roshcha_Ohotnika.jpg" },
  { id: "loc_chistilishche_nezhiti", name: "Чистилище Нежити", avatar: "./assets/images/ikonki_lokaciy/Chistilishche_Nezhiti.jpg" },
  { id: "loc_dolina_zhatvy", name: "Долина Жатвы", avatar: "./assets/images/ikonki_lokaciy/Dolina_Zhatvy.jpg" },
  { id: "loc_zemlianoi_pik", name: "Земляной Пик", avatar: "./assets/images/ikonki_lokaciy/Zemlianoi_Pik.jpg" },
  { id: "loc_zheleznaia_tsitadel", name: "Железная Цитадель", avatar: "./assets/images/ikonki_lokaciy/Zheleznaia_Tsitadel.jpg" },
  { id: "loc_bashnia_solntsa", name: "Башня Солнца", avatar: "./assets/images/ikonki_lokaciy/Bashnia_Solntsa.jpg" },
  { id: "loc_dveri_farrosa", name: "Двери Фарроса", avatar: "./assets/images/ikonki_lokaciy/Dveri_Farrosa.jpg" },
  { id: "loc_bukhta_braitstoun_tselldora", name: "Бухта Брайтстоун-Тселдора", avatar: "./assets/images/ikonki_lokaciy/Bukhta_Braitstoun_Tselldora.jpg" },
  { id: "loc_lichnye_palaty_lorda", name: "Личные Палаты Лорда", avatar: "./assets/images/ikonki_lokaciy/Lichnye_Palaty_Lorda.jpg" },
  { id: "loc_khram_zimy", name: "Храм Зимы", avatar: "./assets/images/ikonki_lokaciy/Khram_Zimy.jpg" },
  { id: "loc_zamok_dranglik", name: "Замок Дранглик", avatar: "./assets/images/ikonki_lokaciy/Zamok_Dranglik.jpg" },
  { id: "loc_korolevskii_prokhod", name: "Королевский проход", avatar: "./assets/images/ikonki_lokaciy/Korolevskii_prokhod.jpg" },
  { id: "loc_khram_amany", name: "Храм Аманы", avatar: "./assets/images/ikonki_lokaciy/Khram_Amany.jpg" },
  { id: "loc_sklep_nezhiti", name: "Склеп Нежити", avatar: "./assets/images/ikonki_lokaciy/Sklep_Nezhiti.jpg" },
  { id: "loc_tsitadel_aldii", name: "Цитадель Алдии", avatar: "./assets/images/ikonki_lokaciy/Tsitadel_Aldii.jpg" },
  { id: "loc_gnezdo_drakona", name: "Гнездо Дракона", avatar: "./assets/images/ikonki_lokaciy/Gnezdo_Drakona.jpg" },
  { id: "loc_khram_drakona", name: "Храм Дракона", avatar: "./assets/images/ikonki_lokaciy/Khram_Drakona.jpg" },
  { id: "loc_pamiat_vammara", name: "Память Ваммара", avatar: "./assets/images/ikonki_lokaciy/Pamiat_Vammara.jpg" },
  { id: "loc_pamiat_orro", name: "Память Орро", avatar: "./assets/images/ikonki_lokaciy/Pamiat_Orro.jpg" },
  { id: "loc_pamiat_dzheita", name: "Память Джейта", avatar: "./assets/images/ikonki_lokaciy/Pamiat_Dzheita.jpg" },
  // Crown of the Sunken King
  { id: "loc_shulva_sviashchennyi_gorod", name: "Шульва, Священный город", avatar: "./assets/images/ikonki_lokaciy/Shulva_Sviashchennyi_gorod.jpg", dlc: "Crown of the Sunken King" },
  { id: "loc_sviatilishche_drakona", name: "Святилище дракона", avatar: "./assets/images/ikonki_lokaciy/Sviatilishche_drakona.jpg", dlc: "Crown of the Sunken King" },
  { id: "loc_peshchera_mertvykh", name: "Пещера мертвых", avatar: "./assets/images/ikonki_lokaciy/Peshchera_mertvykh.jpg", dlc: "Crown of the Sunken King" },
  // Crown of the Old Iron King
  { id: "loc_mglistaia_bashnia", name: "Мглистая Башня", avatar: "./assets/images/ikonki_lokaciy/Mglistaia_Bashnia.jpg", dlc: "Crown of the Old Iron King" },
  { id: "loc_pamiat_starogo_zheleznogo_korolia", name: "Память старого железного короля", avatar: "./assets/images/ikonki_lokaciy/Pamiat_starogo_zheleznogo_korolia.jpg", dlc: "Crown of the Old Iron King" },
  { id: "loc_zheleznyi_prokhod", name: "Железный проход", avatar: "./assets/images/ikonki_lokaciy/Zheleznyi_prokhod.jpg", dlc: "Crown of the Old Iron King" },
  // Crown of the Ivory King
  { id: "loc_ledianaia_eleum_lois", name: "Ледяная Элеум Лойс", avatar: "./assets/images/ikonki_lokaciy/Ledianaia_Eleum_Lois.jpg", dlc: "Crown of the Ivory King" },
  { id: "loc_bolshoi_sobor", name: "Большой собор", avatar: "./assets/images/ikonki_lokaciy/Bolshoi_sobor.jpg", dlc: "Crown of the Ivory King" },
  { id: "loc_kholodnye_okrainy", name: "Холодные окраины", avatar: "./assets/images/ikonki_lokaciy/Kholodnye_okrainy.jpg", dlc: "Crown of the Ivory King" }
];

// Initial Data Generator
export function getInitialData() {
  const merchants = DS2_MERCHANTS_DATA.map(m => ({
    id: `m_${m.slug}`,
    name: m.name,
    location: m.location,
    covenant: m.covenant || null,
    avatar: `./assets/images/personazhi_torgovtsy/${m.slug}.jpg`,
    status: { hasGift: false, isImportant: false },
    slots: [
      { id: "s1", label: "Слот 1", image: null },
      { id: "s2", label: "Слот 2", image: null },
      { id: "s3", label: "Слот 3", image: null }
    ],
    tags: []
  }));

  const bosses = DS2_BOSS_ARENAS_DATA.map(arena => {
    const bossDef = DS2_BOSSES.find(b => b.id === arena.id) || {};
    return {
      id: `b_${arena.id}`,
      name: arena.name,
      originalBossName: arena.originalBossName,
      location: arena.location,
      avatar: bossDef.icon || './assets/images/bighat_logo.jpg',
      status: { asceticCount: 0, isImportant: false },
      spawnedBoss: null,
      slots: [
        { id: "s1", label: "Слот 1", image: null }
      ],
      tags: []
    };
  });

  const locations = DS2_LOCATIONS_DATA.map(loc => ({
    id: loc.id,
    name: loc.name,
    avatar: loc.avatar,
    dlc: loc.dlc || null,
    status: { explored: false, isImportant: false },
    slots: [
      { id: "s1", label: "Слот 1", image: null },
      { id: "s2", label: "Слот 2", image: null },
      { id: "s3", label: "Слот 3", image: null }
    ],
    tags: []
  }));

  return {
    merchants,
    bosses,
    locations
  };
}
