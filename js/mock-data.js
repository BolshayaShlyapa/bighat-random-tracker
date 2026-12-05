/**
 * BigHat RANDOM TRACKER - Mock Data & Game Databases
 * Dark Souls 2: Scholar of the First Sin Randomizer
 */
import { isEn, getResistanceLabel } from './i18n.js';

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

function formatResistCell(val) {
  const rawVal = val || "0%";
  const isImmune = rawVal.toLowerCase().includes("иммун");
  const numVal = parseInt(rawVal, 10);
  let extraClass = "";
  let displayVal = rawVal;
  if (isImmune) {
    extraClass = "is-immune";
    displayVal = isEn() ? "Imm." : "Имм.";
  } else if (!isNaN(numVal) && numVal < 0) {
    extraClass = "is-weak";
  } else if (!isNaN(numVal) && numVal === 0) {
    extraClass = "is-zero";
  } else if (!isNaN(numVal) && numVal >= 50) {
    extraClass = "is-high";
  }
  return { extraClass, displayVal };
}

export function renderResistancesHtml(resistances) {
  if (!resistances) return "";

  // Support both dual mode ({ melee, ranged }) and legacy flat mode
  const meleeData = resistances.melee || resistances;
  const rangedData = resistances.ranged || resistances;

  const renderGroup = (group) => `
    <div class="resist-matrix-group group-${group.id}">
      ${group.items.map(item => {
        const melee = formatResistCell(meleeData[item.key]);
        const ranged = formatResistCell(rangedData[item.key]);
        const itemLabel = getResistanceLabel(item.key, item.label);
        return `
          <div class="resist-col">
            <div class="resist-col-head">
              <img src="${item.icon}" alt="${itemLabel}" class="resist-col-icon" decoding="sync" />
            </div>
            <span class="resist-val ${melee.extraClass}">${melee.displayVal}</span>
            <span class="resist-val ${ranged.extraClass}">${ranged.displayVal}</span>
          </div>
        `;
      }).join("")}
    </div>
  `;

  return `
    <div class="boss-resists-table">
      <div class="resists-matrix-modes">
        <span class="resists-mode-spacer" aria-hidden="true"></span>
        <span class="combat-mode-icon mode-melee">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"></polyline>
            <line x1="13" y1="19" x2="19" y2="13"></line>
            <line x1="16" y1="16" x2="20" y2="20"></line>
          </svg>
        </span>
        <span class="combat-mode-icon mode-ranged">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3.5c-1.1.4-1.5 1.3-1 2.2 2.4 1.8 4 4 4 6.3s-1.6 4.5-4 6.3c-.5.9-.1 1.8 1 2.2"></path>
            <polyline points="11 5.5 5 12 11 18.5"></polyline>
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <polyline points="17.5 8.5 21 12 17.5 15.5"></polyline>
          </svg>
        </span>
      </div>
      ${RESISTANCE_GROUPS.map(renderGroup).join('<div class="resist-matrix-divider" aria-hidden="true"></div>')}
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
    "icon": "./assets/images/ikonki_bossov/pryachuschiysya_vo_tme.jpg",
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

export const REMOVED_NON_MERCHANT_IDS = new Set([
  "m_lukatiel_iz_mirry",
  "m_alsanna_nemoy_orakul",
  "m_benhart_iz_dzhugo",
  "m_vendrik_iz_proshlogo",
  "m_dobrodushnyy_peyt",
  "m_zashchitnik_kolokolni",
  "m_izumrudnyy_vestnik",
  "m_kapitan_drammond",
  "m_kartograf_keyl",
  "m_kreiton_skitalets",
  "m_milibet",
  "m_milfanito",
  "m_poluskorpion_tark",
  "m_unylyy_solden",
  "m_nasledniki_solntsa",
  "m_obshchestvo_chempionov"
]);

export const DS2_MERCHANTS_DATA = [
  {
    slug: "torgovets_brony_maglin",
    name: "Маглин",
    role: "Торговец броней",
    location: "Маджула"
  },
  {
    slug: "milaya_shalkuar",
    name: "Шалкуар",
    role: "Торговец",
    location: "Маджула"
  },
  {
    slug: "lisiya_iz_lindelta",
    name: "Лисия",
    role: "Торговец",
    location: "Башня Хейда"
  },
  {
    slug: "karkhillion_fold",
    name: "Кархиллион Фолд",
    role: "Маг-торговец",
    location: "Безлюдная пристань"
  },
  {
    slug: "felkin_izgoy",
    name: "Фелкин",
    role: "Темный маг-торговец",
    location: "Роща охотника"
  },
  {
    slug: "staraya_torgovka_melentiya",
    name: "Мелентия",
    role: "Торговка",
    location: "Лес павших гигантов"
  },
  {
    slug: "kuznets_lenigrast",
    name: "Лениграст",
    role: "Кузнец",
    location: "Маджула"
  },
  {
    slug: "rozabet_iz_melfii",
    name: "Розабет",
    role: "Торговец-пиромант",
    location: "Маджула"
  },
  {
    slug: "vozhd_vengarl",
    name: "Венгарл",
    role: "Вождь",
    location: "Темнолесье"
  },
  {
    slug: "kantsler_vellager",
    name: "Веллагер",
    role: "Канцлер",
    location: "Замок Дранглик"
  },
  {
    slug: "torgovka_rudoy_hloenn",
    name: "Хлоэнн",
    role: "Торговка рудой",
    location: "Земляной пик"
  },
  {
    slug: "agdeyn_khranitel_sklepa",
    name: "Агдейн",
    role: "Хранитель склепа",
    location: "Склеп нежити"
  },
  {
    slug: "grandal_idushchiy_vo_tme",
    name: "Грандал",
    role: "Ковенант «Пилигримы Тьмы»",
    location: "Замок Дранглик",
    covenant: "Пилигримы Тьмы"
  },
  {
    slug: "korolevskiy_mag_navlaan",
    name: "Навлаан",
    role: "Королевский маг",
    location: "Цитадель Алдии"
  },
  {
    slug: "kromvel_izbavitel",
    name: "Кромвель",
    role: "Торговец",
    location: "Церковь в бухте"
  },
  {
    slug: "krysinyy_korol",
    name: "Крысиный Король",
    role: "Ковенант «Орден Крыс»",
    location: "Могила святых",
    covenant: "Орден Крыс"
  },
  {
    slug: "lestnichiy_gilligan",
    name: "Гиллиган",
    role: "Лестничий",
    location: "Земляной пик"
  },
  {
    slug: "magerold_iz_lanafir",
    name: "Магеролд",
    role: "Торговец",
    location: "Железная цитадель"
  },
  {
    slug: "makdaff_tverdaya_ruka",
    name: "МакДафф",
    role: "Кузнец",
    location: "Забытая крепость"
  },
  {
    slug: "malyutka_gren",
    name: "Малютка Грен",
    role: "Ковенант «Братство Крови»",
    location: "Колизей крови",
    covenant: "Братство Крови"
  },
  {
    slug: "odinokiy_gavlan",
    name: "Гавлан",
    role: "Торговец",
    location: "Безлюдная пристань"
  },
  {
    slug: "oruzheynik_ornifeks",
    name: "Орнифекс",
    role: "Кузнец-оружейник",
    location: "Бухта Брайтстоун-Тселдора"
  },
  {
    slug: "siniy_strazh_targrey",
    name: "Таргрей",
    role: "Ковенант «Синие Стражи»",
    location: "Собор Хейда",
    covenant: "Синие Стражи"
  },
  {
    slug: "streyd_iz_olafisa",
    name: "Стрэйд",
    role: "Кузнец-оружейник",
    location: "Забытая крепость"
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

// Dark Souls 2 Boss Arenas Database (41 Arenas with locations, base NG solo souls, and bosspit metadata)
export const DS2_ASCETIC_SOUL_MULTIPLIERS = [1, 2, 2.5, 2.75, 3, 3.25, 3.5, 4, 4];

export const DS2_BOSS_ARENAS_DATA = [
  {
    id: "last_giant",
    name: "Последний гигант",
    originalBossName: "Последний гигант",
    location: "Лес Павших Гигантов",
    baseSouls: 10000
  },
  {
    id: "dragonrider",
    name: "Драконий всадник",
    originalBossName: "Драконий всадник",
    location: "Башня Хейда",
    baseSouls: 12000
  },
  {
    id: "lost_sinner",
    name: "Забытая Грешница",
    originalBossName: "Забытая Грешница",
    location: "Забытая Крепость",
    baseSouls: 40000
  },
  {
    id: "scorpioness_najka",
    name: "Скорпион Нажка",
    originalBossName: "Скорпион Нажка",
    location: "Темнолесье",
    baseSouls: 23000
  },
  {
    id: "prowling_magus",
    name: "Странствующий маг и прихожане",
    originalBossName: "Странствующий маг и прихожане",
    location: "Бухта Брайт-Стоун Тселдора",
    baseSouls: 7000
  },
  {
    id: "freja",
    name: "Фрея, Возлюбленная Герцога",
    originalBossName: "Фрея Возлюбленная Герцога",
    location: "Бухта Брайт-Стоун Тселдора",
    baseSouls: 42000
  },
  {
    id: "skeleton_lords",
    name: "Повелители скелетов",
    originalBossName: "Повелители скелетов",
    location: "Роща Охотника",
    baseSouls: 15000
  },
  {
    id: "covetous_demon",
    name: "Алчный Демон",
    originalBossName: "Алчный Демон",
    location: "Земляной пик",
    baseSouls: 13000
  },
  {
    id: "mytha",
    name: "Мита, Губительная Королева",
    originalBossName: "Мита Губительная Королева",
    location: "Земляной пик",
    baseSouls: 20000
  },
  {
    id: "old_iron_king",
    name: "Старый Железный Король",
    originalBossName: "Старый Железный Король",
    location: "Железная Цитадель",
    baseSouls: 48000
  },
  {
    id: "rotten",
    name: "Гниющий",
    originalBossName: "Гниющий",
    location: "Черная Расселина",
    baseSouls: 47000
  },
  {
    id: "twin_dragonriders",
    name: "Два Драконьих всадника",
    originalBossName: "Два Драконьих всадника",
    location: "Замок Дранглик",
    baseSouls: 26000
  },
  {
    id: "looking_glass_knight",
    name: "Зеркальный рыцарь",
    originalBossName: "Зеркальный рыцарь",
    location: "Замок Дранглик",
    baseSouls: 34000
  },
  {
    id: "demon_of_song",
    name: "Демон песни",
    originalBossName: "Демон песни",
    location: "Храм Аманы",
    baseSouls: 26000
  },
  {
    id: "velstadt",
    name: "Вельстадт, Королевский защитник",
    originalBossName: "Вельстадт королевский защитник",
    location: "Склеп Нежити",
    baseSouls: 50000
  },
  {
    id: "guardian_dragon",
    name: "Дракон-страж",
    originalBossName: "Дракон Страж",
    location: "Храм Дракона",
    baseSouls: 37000
  },
  {
    id: "giant_lord",
    name: "Повелитель гигантов",
    originalBossName: "Повелитель гигантов",
    location: "Память Джейта",
    baseSouls: 75000
  },
  {
    id: "throne_duo",
    name: "Защитник и Смотритель трона",
    originalBossName: "Защитник трона и Смотритель трона",
    location: "Трон Желания",
    baseSouls: 68000
  },
  {
    id: "nashandra",
    name: "Нашандра",
    originalBossName: "Нашандра",
    location: "Трон Желания",
    baseSouls: 90000
  },
  {
    id: "pursuer",
    name: "Преследователь",
    originalBossName: "Преследователь",
    location: "Лес павших Гигантов",
    baseSouls: 17000
  },
  {
    id: "old_dragonslayer",
    name: "Древний Драконоборец",
    originalBossName: "Древний Драконоборец",
    location: "Башня Хейда",
    baseSouls: 20000
  },
  {
    id: "flexile_sentry",
    name: "Гибкий часовой",
    originalBossName: "Гибкий часовой",
    location: "Безлюдная Пристань",
    baseSouls: 14000
  },
  {
    id: "ruin_sentinels",
    name: "Стражи Руин",
    originalBossName: "Стражи Руин",
    location: "Забытая Крепость",
    baseSouls: 33000
  },
  {
    id: "belfry_gargoyles",
    name: "Горгульи с башни",
    originalBossName: "Горгульи с башни",
    location: "Забытая Крепость",
    baseSouls: 25000
  },
  {
    id: "chariot",
    name: "Колесница палача",
    originalBossName: "Колесница палача",
    location: "Колизей Крови",
    baseSouls: 19000
  },
  {
    id: "royal_rat_authority",
    name: "Командир крысиной гвардии",
    originalBossName: "Командир крысиной гвардии",
    location: "Двери Фарроса",
    baseSouls: 14000
  },
  {
    id: "royal_rat_vanguard",
    name: "Боец крысиной гвардии",
    originalBossName: "Боец крысиной гвардии",
    location: "Могила Святых",
    baseSouls: 11000
  },
  {
    id: "smelter_demon",
    name: "Демон из Плавильни",
    originalBossName: "Демон из Плавильни",
    location: "Железная Крепость",
    baseSouls: 32000
  },
  {
    id: "ancient_dragon",
    name: "Древний Дракон",
    originalBossName: "Древний Дракон",
    location: "Храм Дракона",
    baseSouls: 120000
  },
  {
    id: "darklurker",
    name: "Прячущийся во тьме",
    originalBossName: "Прячущийся во тьме",
    location: "Бездна Былого",
    baseSouls: 22000
  },
  {
    id: "vendrik",
    name: "Вендрик",
    originalBossName: "Вендрик",
    location: "Склеп Нежити",
    baseSouls: 90000
  },
  {
    id: "aldia",
    name: "Алдия, ученый Первородного Греха",
    originalBossName: "Алдия ученый Первородного Греха",
    location: "Трон Желания",
    baseSouls: 0
  },
  {
    id: "gank_squad",
    name: "Варг, Церах и Разорительница Гробниц",
    originalBossName: "Варг, Церах и Разорительница Гробниц",
    location: "Пещера Мертвых",
    baseSouls: 45000
  },
  {
    id: "elana",
    name: "Скверная королева Элана",
    originalBossName: "Скверная королева Элана",
    location: "Убежище Дракона",
    baseSouls: 72000
  },
  {
    id: "sinh",
    name: "Син, Дремлющий дракон",
    originalBossName: "Син Дремлющий дракон",
    location: "Убежище Дракона",
    baseSouls: 96000
  },
  {
    id: "fume_knight",
    name: "Дымный рыцарь",
    originalBossName: "Дымный рыцарь",
    location: "Мглистая Башня",
    baseSouls: 84000
  },
  {
    id: "sir_alonne",
    name: "Сэр Алонн",
    originalBossName: "Сэр Алонн",
    location: "Память Старого Железного Короля",
    baseSouls: 80000
  },
  {
    id: "blue_smelter_demon",
    name: "Старый Демон из Плавильни",
    originalBossName: "Старый Демон из Плавильни",
    location: "Железный Проход",
    baseSouls: 75000
  },
  {
    id: "aava",
    name: "Аава, питомец короля",
    originalBossName: "Аава питомец короля",
    location: "Ледяная Элеум Лойс",
    baseSouls: 78000
  },
  {
    id: "lud_and_zallen",
    name: "Луд и Заллен, питомцы короля",
    originalBossName: "Луд питомец короля и Заллен питомец короля",
    location: "Холодные Окраины",
    baseSouls: 56000
  },
  {
    id: "burnt_ivory_king",
    name: "Сгоревший Король Слоновой Кости",
    originalBossName: "Сгоревший Король Слоновой Кости",
    location: "Предвечный Хаос",
    baseSouls: 92000
  }
];

export const DS2_BOSS_HP = {
  last_giant: 2530,
  dragonrider: 3050,
  lost_sinner: 3560,
  scorpioness_najka: 5741,
  prowling_magus: 5200,
  freja: 4220,
  skeleton_lords: 2080,
  covetous_demon: 4440,
  mytha: 3570,
  old_iron_king: 6070,
  rotten: 7080,
  twin_dragonriders: 5140,
  looking_glass_knight: 6540,
  demon_of_song: 6180,
  velstadt: 6290,
  guardian_dragon: 5270,
  giant_lord: 5970,
  throne_duo: 6670,
  nashandra: 8770,
  pursuer: 3110,
  old_dragonslayer: 2880,
  flexile_sentry: 3150,
  ruin_sentinels: 6990,
  belfry_gargoyles: 7000,
  chariot: 4140,
  royal_rat_authority: 4330,
  royal_rat_vanguard: 1410,
  smelter_demon: 5970,
  ancient_dragon: 19840,
  darklurker: 5770,
  vendrik: 11500,
  aldia: 6800,
  gank_squad: 3110,
  elana: 9280,
  sinh: 10030,
  fume_knight: 10100,
  sir_alonne: 10140,
  blue_smelter_demon: 9260,
  aava: 8930,
  lud_and_zallen: 10140,
  burnt_ivory_king: 8040
};

export const DS2_CUSTOM_BOSS_HP = {
  'Защитник трона': 3910,
  'Смотритель трона': 2760,
  'Повелитель скелетов': 780,
  'Страж Руин': 2330,
  'Горгулья с башни': 1400,
  'Луд, питомец короля': 5070,
  'Заллен, питомец короля': 5070
};

export const DS2_ASCETIC_HP_CYCLE_FACTORS = [1, 1.0, 1.2, 1.4, 1.5, 1.6, 1.7, 1.9, 1.9];

export const DS2_BOSS_NG1_HP_MULT = {
  last_giant: 2.1,
  dragonrider: 2.1,
  pursuer: 2.0,
  old_dragonslayer: 2.0,
  flexile_sentry: 2.0,
  skeleton_lords: 2.0,
  belfry_gargoyles: 1.9,
  covetous_demon: 1.9,
  mytha: 1.9,
  royal_rat_vanguard: 1.9,
  lost_sinner: 1.8,
  ruin_sentinels: 1.8,
  chariot: 1.8,
  scorpioness_najka: 1.75,
  old_iron_king: 1.7,
  freja: 1.6,
  prowling_magus: 1.6,
  royal_rat_authority: 1.6,
  twin_dragonriders: 1.6,
  rotten: 1.5,
  smelter_demon: 1.4,
  looking_glass_knight: 1.4,
  gank_squad: 1.4,
  elana: 1.4,
  sinh: 1.4,
  fume_knight: 1.4,
  sir_alonne: 1.4,
  blue_smelter_demon: 1.4,
  aava: 1.4,
  lud_and_zallen: 1.4,
  burnt_ivory_king: 1.4,
  demon_of_song: 1.3,
  velstadt: 1.3,
  guardian_dragon: 1.3,
  vendrik: 1.3,
  giant_lord: 1.2,
  throne_duo: 1.2,
  nashandra: 1.2,
  ancient_dragon: 1.2,
  darklurker: 1.2,
  aldia: 1.2
};

export const DS2_CUSTOM_BOSS_NG1_HP_MULT = {
  'Защитник трона': 1.2,
  'Смотритель трона': 1.2,
  'Повелитель скелетов': 2.0,
  'Страж Руин': 1.8,
  'Горгулья с башни': 1.9,
  'Луд, питомец короля': 1.4,
  'Заллен, питомец короля': 1.4
};

/**
 * Computes boss HP and multiplier for a boss or replacement enemy scaled by Bonfire Ascetic level (0..8).
 */
export function getBossHpInfo(bossObj, asceticCount = 0) {
  if (!bossObj) return null;
  const customKey = bossObj.customName || bossObj.name;
  let baseHp = null;
  if (customKey && Object.hasOwn(DS2_CUSTOM_BOSS_HP, customKey)) {
    baseHp = DS2_CUSTOM_BOSS_HP[customKey];
  } else if (bossObj.id && Object.hasOwn(DS2_BOSS_HP, bossObj.id)) {
    baseHp = DS2_BOSS_HP[bossObj.id];
  }
  if (baseHp == null) return null;

  const level = Math.max(0, Math.min(Math.trunc(Number(asceticCount) || 0), DS2_ASCETIC_HP_CYCLE_FACTORS.length - 1));
  if (level === 0) {
    return { baseHp, asceticCount: 0, multiplier: 1, hp: baseHp };
  }

  let ng1Mult = 1.4;
  if (customKey && Object.hasOwn(DS2_CUSTOM_BOSS_NG1_HP_MULT, customKey)) {
    ng1Mult = DS2_CUSTOM_BOSS_NG1_HP_MULT[customKey];
  } else if (bossObj.id && Object.hasOwn(DS2_BOSS_NG1_HP_MULT, bossObj.id)) {
    ng1Mult = DS2_BOSS_NG1_HP_MULT[bossObj.id];
  }

  const rawMult = ng1Mult * DS2_ASCETIC_HP_CYCLE_FACTORS[level];
  return {
    baseHp,
    asceticCount: level,
    multiplier: Number(rawMult.toFixed(2)),
    hp: Math.round(baseHp * rawMult)
  };
}

/**
 * Returns HP for a boss or specific replacement enemy, optionally scaled by Bonfire Ascetic level (0..8).
 */
export function getBossHp(bossObj, asceticCount = 0) {
  return getBossHpInfo(bossObj, asceticCount)?.hp ?? null;
}

/**
 * Computes soul reward for a built-in boss arena scaled by Bonfire Ascetic level (0..8).
 */
export function getBossArenaSouls(cardId, asceticCount = 0) {
  const arenaDef = DS2_BOSS_ARENAS_DATA.find(a => `b_${a.id}` === cardId);
  if (!arenaDef || typeof arenaDef.baseSouls !== 'number') return null;
  const level = Math.max(0, Math.min(Math.trunc(Number(asceticCount) || 0), DS2_ASCETIC_SOUL_MULTIPLIERS.length - 1));
  const multiplier = DS2_ASCETIC_SOUL_MULTIPLIERS[level];
  return {
    baseSouls: arenaDef.baseSouls,
    asceticCount: level,
    multiplier,
    souls: Math.round(arenaDef.baseSouls * multiplier)
  };
}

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
    role: m.role || null,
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
      avatar: bossDef.icon || './assets/images/channel_logo.jpg',
      status: { defeated: false, asceticCount: 0, isImportant: false },
      spawnedBoss: null,
      slots: [
        { id: "s1", label: "Слот 1", image: null },
        { id: "s2", label: "Слот 2", image: null },
        { id: "s3", label: "Слот 3", image: null }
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
