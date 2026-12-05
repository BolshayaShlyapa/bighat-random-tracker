import { getTradeSoulInfo } from './randomizer-data.js';
import { resolveLocationCardIdForEntry } from './location-items.js';
import { MERCHANT_ID_BY_NAME } from './shop-integration.js';
import { BOSS_DROP_INFO, getDropIconPathSync } from './boss-drops.js';
import { NPC_GIFT_INFO } from './npc-gifts.js';
import { translateLocationTag, translateLocationDescription } from './location-translations.js';
import { getBossDisplayName, getCardDisplayLocation, getCardDisplayName, getItemDisplayName, getItemRussianName, isEn } from './i18n.js';

const SHOP_CONDITION_EN = {
  '1 Major Boss': 'After 1 Major Boss',
  '2 Major Bosses': 'After 2 Major Bosses',
  '3 Major Bosses': 'After 3 Major Bosses',
  '4 Major Bosses': 'After 4 Major Bosses',
  '5 Major Bosses': 'After 5 Major Bosses',
  '1000 Souls': 'Spend 1,000 Souls',
  '15000 Souls': 'Spend 15,000 Souls',
  'Burnt Ivory King 50 Loyce Souls': 'Burnt Ivory King / 50 Loyce Souls',
  'Earthen Peak': 'After meeting in Earthen Peak',
  'Forest of Fallen Giants': 'In Forest of Fallen Giants',
  'Fume Knight': 'After defeating Fume Knight',
  'Looking Glass Knight': 'After defeating Looking Glass Knight',
  'Lost Sinner': 'After defeating The Lost Sinner',
  'Majula': 'After moving to Majula',
  'Nashandra': 'After defeating Nashandra',
  "No-man's Wharf": "In No-Man's Wharf",
  'Old Iron King': 'After defeating Old Iron King',
  'Royal Rat Authority Royal Rat Vanguard': 'After defeating both Rat bosses',
  'Shrine of Winter': 'After opening Shrine of Winter',
  'Sir Alonne': 'After defeating Sir Alonne',
  'Skeleton Lords': 'After defeating Skeleton Lords',
  'Smelter Demon': 'After defeating Smelter Demon',
  'Thorne Defenders': 'After Throne Defender & Watcher',
  'Velstadt': 'After defeating Velstadt'
};

const SHOP_CONDITION_RU = {
  '1 Major Boss': 'После 1 Великого босса',
  '2 Major Bosses': 'После 2 Великих боссов',
  '3 Major Bosses': 'После 3 Великих боссов',
  '4 Major Bosses': 'После 4 Великих боссов',
  '5 Major Bosses': 'После 5 Великих боссов',
  '1000 Souls': 'Потратить 1 000 душ у торговца',
  '15000 Souls': 'Потратить 15 000 душ у торговца',
  'Burnt Ivory King 50 Loyce Souls': 'После Сгоревшего Короля / 50 душ Лойс',
  'Earthen Peak': 'После встречи в Земляном Пике',
  'Forest of Fallen Giants': 'В Лесу Павших Гигантов',
  'Fume Knight': 'После победы над Дымным Рыцарем',
  'Looking Glass Knight': 'После победы над Зеркальным Рыцарем',
  'Lost Sinner': 'После победы над Забытой Грешницей',
  'Majula': 'После переезда в Маджулу',
  'Nashandra': 'После победы над Нашандрой',
  "No-man's Wharf": 'На Безлюдной Пристани',
  'Old Iron King': 'После победы над Старым Железным Королём',
  'Royal Rat Authority Royal Rat Vanguard': 'После победы над крысиными боссами',
  'Shrine of Winter': 'После открытия Храма Зимы',
  'Sir Alonne': 'После победы над Сэром Алонном',
  'Skeleton Lords': 'После победы над Повелителями Скелетов',
  'Smelter Demon': 'После победы над Демоном из Плавильни',
  'Thorne Defenders': 'После Защитника и Смотрителя трона',
  'Velstadt': 'После победы над Вельстадтом'
};

const NPC_NAME_RU = {
  'Alsanna- Silent Oracle': 'Альсанна, Безмолвный Оракул',
  'Ancient Dragon': 'Древний Дракон',
  'Belfry Guard': 'Хранитель колокола',
  'Benhart of Jugo': 'Бенхарт из Джуго',
  'Blacksmith Lenigrast': 'Кузнец Лениграст',
  'Blue Sentinel Targray': 'Синий страж Таргрей',
  'Cale the Cartographer': 'Картограф Кейл',
  'Captain Drummond': 'Капитан Драммонд',
  'Carhillion of the Fold': 'Кархиллион Фолд',
  'Chancellor Wellager': 'Канцлер Веллагер',
  'Creighton the Wanderer': 'Крейтон-Скиталец',
  'Crestfallen Saulden': 'Унылый Солден',
  'Cromwell the Pardoner': 'Кромвель-Избавитель',
  'Darkdiver Grandahl': 'Грандаль, Идущий во Тьме',
  'Emerald Herald': 'Изумрудный Вестник',
  'Felkin the Outcast': 'Фелхин-Изгой',
  'Grave Warden Agdayne': 'Агдейн, Хранитель Склепа',
  'Head of Vengarl': 'Голова Венгарла',
  'Housekeeper Milibeth': 'Экономка Милибет',
  'Laddersmith Gilligan': 'Лестничий Гиллиган',
  'Licia of Lindeldt': 'Лисия из Линдельта',
  'Lonesome Gavlan': 'Одинокий Гавлан',
  'Lucatiel of Mirrah': 'Лукатиэль из Мирры',
  'Magerold of Lanafir': 'Магерольд из Ланафира',
  'Manscorpion Tark': 'Скорпион Тарк',
  'Maughlin the Armourer': 'Маглин (торговец бронёй)',
  'Merchant Hag Melentia': 'Старая торговка Мелентия',
  'Mild-mannered Pate': 'Кроткий Пейт',
  'Milfanito': 'Мильфанито',
  'Rosabeth of Melfia': 'Розабет из Мельфии',
  'Royal Sorcerer Navlaan': 'Королевский маг Навлаан',
  'Steady Hand McDuff': 'МакДафф Твёрдая Рука',
  'Stone Trader Chloanne': 'Хлоанна, торговка рудой',
  'Straid of Olaphis': 'Стрейд из Олафиса',
  'Strowen': 'Старуха Строуэн (Междумирье)',
  'The Rat King': 'Крысиный Король',
  'Titchy Gren': 'Малютка Грен',
  'Unknown': 'Особый NPC'
};

const COVENANT_NAME_RU = {
  'Bell Keepers': 'Хранители Колокола',
  'Blue Sentinels': 'Синие Стражи',
  'Brotherhood of Blood': 'Братство Крови',
  'Company of Champions': 'Общество Чемпионов',
  'Dragon Remnants': 'Реликвии Дракона',
  'Heirs of the Sun': 'Наследники Солнца',
  'Pilgrims of Dark': 'Пилигримы Тьмы',
  'Rat King': 'Орден Крысиного Короля',
  'Way of Blue': 'Лазурный Путь'
};

export const KEY_ITEM_SHORTCUTS = [
  { name: 'Soldier Key', hintRu: 'Двери в Лесу Павших Гигантов', hintEn: 'Forest of Fallen Giants doors' },
  { name: "King's Ring", hintRu: 'Открывает Королевские врата', hintEn: "Opens King's Gates" },
  { name: 'Ashen Mist Heart', hintRu: 'Вход в Воспоминания Гигантов', hintEn: 'Enter Giant Memories' },
  { name: "Giant's Kinship", hintRu: 'Доступ к Трону Желания (финал)', hintEn: 'Unlocks Throne of Want finale' },
  { name: "Lenigrast's Key", hintRu: 'Открывает кузницу Лениграста в Маджуле', hintEn: "Opens Lenigrast's smithy in Majula" },
  { name: 'Dull Ember', hintRu: 'Закалка оружия у МакДаффа', hintEn: 'Unlocks McDuff infusions' },
  { name: 'Fang Key', hintRu: 'Освобождает кузнеца Орнифекс', hintEn: 'Frees Weaponsmith Ornifex' },
  { name: 'Moon Butterfly Skirt', hintRu: 'Увеличивает дальность прыжка', hintEn: 'Extends jump distance' },
  { name: 'Estus Flask Shard', hintRu: '+1 заряд Фляги с Эстусом', hintEn: '+1 Estus Flask charge' },
  { name: 'Sublime Bone Dust', hintRu: 'Усиливает лечение Фляги с Эстусом', hintEn: 'Upgrades Estus healing' },
  { name: 'Fragrant Branch of Yore', hintRu: 'Оживляет окаменевших существ', hintEn: 'Unpetrifies statues' },
  { name: 'Soul Vessel', hintRu: 'Сброс характеристик персонажа', hintEn: 'Respec character stats' },
  { name: 'Dragon Talon', hintRu: 'Ключ к DLC: Шульва', hintEn: 'Sunken King DLC key' },
  { name: 'Heavy Iron Key', hintRu: 'Ключ к DLC: Мглистая Башня', hintEn: 'Old Iron King DLC key' },
  { name: 'Frozen Flower', hintRu: 'Ключ к DLC: Элеум Лойс', hintEn: 'Ivory King DLC key' },
  { name: 'Bonfire Ascetic', hintRu: 'Возрождает боссов и лут у костра', hintEn: 'Respawns bosses & resets chest loot' },
  { name: "Flynn's Ring", hintRu: 'Бонус физ. урона при низкой загрузке', hintEn: 'Physical attack bonus at low max load' },
  { name: 'Crystal Soul Spear', hintRu: 'Мощное заклинание чар', hintEn: 'High-damage piercing sorcery' },
  { name: 'Ice Rapier', hintRu: 'Рапира с дальнобойной силовой атакой', hintEn: 'Thrusting sword with frost projectile' },
  { name: 'Dark Orb', hintRu: 'Боевое заклинание порчи', hintEn: 'Core dark damage hex' }
];

const RU_ITEM_SEARCH_ALIASES = [
  { terms: ['ветвь', 'ароматная ветвь'], match: ['fragrant branch of yore'] },
  { terms: ['род гиганта'], match: ["giant's kinship"] },
  { terms: ['ключ лениграста', 'лениграст'], match: ["lenigrast's key"] },
  { terms: ['юбка бабочки', 'юбка лунной бабочки'], match: ['moon butterfly skirt'] },
  { terms: ['забытый ключ'], match: ['forgotten key'] },
  { terms: ['кольцо короля'], match: ["king's ring"] },
  { terms: ['сердце пепельного', 'пепельный туман'], match: ['ashen mist heart'] },
  { terms: ['тусклый уголь', 'уголь макдаффа'], match: ['dull ember'] },
  { terms: ['ротонда', 'камень ротонды'], match: ['rotunda lockstone'] },
  { terms: ['ключ солдата', 'солдатский ключ'], match: ['soldier key'] },
  { terms: ['ключ бастилии', 'ключ от бастилии'], match: ['bastille key'] },
  { terms: ['ключ клык', 'клык'], match: ['fang key'] },
  { terms: ['ключ алдии'], match: ['aldia key'] },
  { terms: ['осколок эстуса', 'фляга', 'эстус'], match: ['estus flask shard'] },
  { terms: ['прах', 'горящий прах', 'костяной прах'], match: ['sublime bone dust'] },
  { terms: ['фаррос', 'камень фарроса'], match: ["pharros' lockstone"] },
  { terms: ['уголь вражды', 'вражда'], match: ['bonfire ascetic'] },
  { terms: ['клинок плавильни', 'клин плавильни'], match: ['smelter wedge'] },
  { terms: ['глаз жрицы'], match: ['eye of the priestess'] },
  { terms: ['коготь дракона'], match: ['dragon talon'] },
  { terms: ['тяжелый железный ключ', 'железный ключ'], match: ['heavy iron key'] },
  { terms: ['ледяной цветок', 'замерзший цветок', 'замороженный цветок'], match: ['frozen flower'] },
  { terms: ['сосуд души', 'респек', 'сброс'], match: ['soul vessel'] },
  { terms: ['кольцо флинна', 'флинн'], match: ["flynn's ring"] },
  { terms: ['кристальное копье души', 'ккд'], match: ['crystal soul spear'] },
  { terms: ['морозная рапира', 'ледяная рапира'], match: ['ice rapier'] },
  { terms: ['сфера тьмы'], match: ['dark orb'] },
  { terms: ['человеческая фигурка', 'фигурка', 'эффигия'], match: ['human effigy'] },
  { terms: ['самоцвет жизни', 'лайфгем'], match: ['lifegem'] },
  { terms: ['титанит', 'осколок титанита', 'кусок титанита'], match: ['titanite'] },
  { terms: ['мерцающий титанит'], match: ['twinkling titanite'] },
  { terms: ['кость дракона', 'окаменелая кость'], match: ['petrified dragon bone'] },
  { terms: ['огненное семя'], match: ['fire seed'] },
  { terms: ['перчатка пиромантии'], match: ['pyromancy flame'] },
  { terms: ['семя гиганта'], match: ['seed of a tree of giants'] },
  { terms: ['кольцо клинков'], match: ['ring of blades'] },
  { terms: ['кольцо хлоранти'], match: ['chloranthy ring'] },
  { terms: ['кольцо дракона'], match: ['dragon ring'] },
  { terms: ['серебряный змей', 'жадный змей'], match: ['covetous silver serpent ring'] },
  { terms: ['золотой змей'], match: ['covetous gold serpent ring'] },
  { terms: ['рапира'], match: ['rapier', 'estoc', 'espada ropera', 'ice rapier'] },
  { terms: ['кирка'], match: ['pickaxe'] },
  { terms: ['ледяная рапира'], match: ['ice rapier'] },
  { terms: ['колокольчик', 'хима'], match: ['chime'] },
  { terms: ['посох'], match: ['staff'] },
  { terms: ['душа гиганта'], match: ['soul of a giant'] }
];

const BOSS_CARD_BY_LOC_KEY = (() => {
  const map = new Map();
  for (const [cardId, cfg] of Object.entries(BOSS_DROP_INFO)) {
    for (const k of cfg.locationKeys || []) {
      const lower = k.toLowerCase();
      if (!map.has(lower)) map.set(lower, cardId);
    }
  }
  return map;
})();

const NPC_CARD_BY_LOC_KEY = (() => {
  const map = new Map();
  for (const [cardId, cfg] of Object.entries(NPC_GIFT_INFO)) {
    if (cfg.locationKey) map.set(cfg.locationKey.toLowerCase(), { cardId, cfg });
  }
  return map;
})();

const normKey = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const normRu = s => normKey(s).replace(/ё/g, 'е');

export function parseOriginalItemsList(rawOriginal, rawDescription = '') {
  const orig = String(rawOriginal || '').trim();
  if (!orig) return [];
  const parsed = [];
  if (/^x3$/i.test(orig) && /wooden chest in the cathedral of blue/i.test(String(rawDescription || ''))) {
    parsed.push({ name: 'Cracked Blue Eye Orb', qty: '3' });
    return parsed;
  }
  for (const rawPart of orig.split(/\s*,\s*/).map(s => s.trim()).filter(Boolean)) {
    const orphanQty = rawPart.match(/^x(\d+)$/i);
    if (orphanQty && parsed.length && !parsed[parsed.length - 1].qty) {
      parsed[parsed.length - 1].qty = orphanQty[1];
      continue;
    }
    const m = rawPart.match(/^(.+?)(?:\s+x(\d+))?$/i);
    if (m) parsed.push({ name: m[1].trim(), qty: m[2] || null });
  }
  return parsed;
}

export function translateShopCondition(condition) {
  const clean = String(condition || '').trim();
  if (!clean) return isEn() ? 'Available immediately' : 'Доступно сразу';
  return isEn() ? (SHOP_CONDITION_EN[clean] || clean) : (SHOP_CONDITION_RU[clean] || clean);
}

function formatCovenantRu(loc) {
  const rest = loc.replace(/^Covenant\s*-\s*/i, '').trim();
  const m = rest.match(/^(.+?)\s+(\d+)$/);
  if (!m) return isEn() ? `Covenant: ${rest}` : `Ковенант: ${rest}`;
  const rawCov = m[1].trim();
  const covName = isEn() ? rawCov : (COVENANT_NAME_RU[rawCov] || rawCov);
  const rank = Number(m[2]);
  if (isEn()) {
    return rank === 0 ? `${covName} — Join Covenant` : `${covName} — Rank ${rank}`;
  }
  return rank === 0 ? `${covName} — Вступление в ковенант` : `${covName} — Ранг ${rank}`;
}

function formatPlainEventHint(original, rawLoc) {
  const loc = String(rawLoc || '').trim();
  if (loc !== 'Event') return translateLocationTag(loc);
  const orig = String(original || '').trim();
  if (isEn()) {
    if (/Soul of Nadalia/i.test(orig)) return 'Event — Soul of Nadalia Fragment (Ashen Idol in Brume Tower)';
    if (/Aldia Key/i.test(orig)) return "Event — Dragon Skeleton in Aldia's Keep (4 sconces)";
    if (/Smelter Wedge/i.test(orig)) return 'Event — Smelter Wedges in Brume Tower';
    if (/Scorching Iron Scepter/i.test(orig)) return 'Event — Brume Tower Throne Room';
    if (/Rotunda Lockstone/i.test(orig)) return 'Event — Licia of Lindeldt (Crushed Eye Orb invasion / kill)';
    if (/Seed of a Tree of Giants/i.test(orig)) return 'Event — Seed of a Tree of Giants (Forest of Fallen Giants)';
    if (/Key to the Embedded/i.test(orig)) return 'Event — Demon of Song (Shrine of Amana)';
    if (/Crown of the Old Iron King/i.test(orig)) return 'Event — Crown after Fume Knight (Brume Tower)';
    if (/Crown of the Ivory King/i.test(orig)) return 'Event — Crown in Frozen Eleum Loyce';
    if (/Soul of Aava/i.test(orig)) return 'Event — Hall before Aava / Garrison Ward Key (Eleum Loyce)';
    return 'World Event';
  }
  if (/Soul of Nadalia/i.test(orig)) return 'Событие — Осколок души Надалии (Пепельный идол в Мглистой Башне)';
  if (/Aldia Key/i.test(orig)) return 'Событие — Скелет дракона в Цитадели Алдии (после 4 светильников)';
  if (/Smelter Wedge/i.test(orig)) return 'Событие — Клинки плавильни в Мглистой Башне';
  if (/Scorching Iron Scepter/i.test(orig)) return 'Событие — Тронный зал Мглистой Башни';
  if (/Rotunda Lockstone/i.test(orig)) return 'Событие — Лисия из Линдельта (вторжение / убийство)';
  if (/Seed of a Tree of Giants/i.test(orig)) return 'Событие — Семя дерева гигантов (Лес Павших Гигантов)';
  if (/Key to the Embedded/i.test(orig)) return 'Событие — Демон Песни (Храм Аманы)';
  if (/Crown of the Old Iron King/i.test(orig)) return 'Событие — Корона после Дымного Рыцаря (Мглистая Башня)';
  if (/Crown of the Ivory King/i.test(orig)) return 'Событие — Корона в Ледяной Элеум Лойс';
  if (/Soul of Aava/i.test(orig)) return 'Событие — Зал перед Аавой / Ключ от гарнизона (Элеум Лойс)';
  return 'Событие в мире игры';
}

function buildLiveCardItemStateMap(storageData) {
  const merchantStates = new Map();
  const locationStates = new Map();

  for (const card of storageData?.merchants || []) {
    if (!Array.isArray(card.shopItems)) continue;
    const byLine = new Map();
    for (const blk of card.shopItems) {
      if (blk?.shopEntry?.line != null) {
        byLine.set(blk.shopEntry.line, {
          purchased: Boolean(blk.shopEntry.purchased),
          marked: Boolean(blk.shopEntry.marked),
          asceticMarked: Boolean(blk.shopEntry.asceticMarked)
        });
      }
    }
    if (byLine.size) merchantStates.set(card.id, byLine);
  }

  for (const card of storageData?.locations || []) {
    if (!Array.isArray(card.shopItems)) continue;
    const byLine = new Map();
    for (const blk of card.shopItems) {
      if (blk?.shopEntry?.line != null) {
        byLine.set(blk.shopEntry.line, {
          purchased: Boolean(blk.shopEntry.purchased),
          marked: Boolean(blk.shopEntry.marked),
          asceticMarked: Boolean(blk.shopEntry.asceticMarked)
        });
      }
    }
    if (byLine.size) locationStates.set(card.id, byLine);
  }

  return { merchantStates, locationStates };
}

const SOURCE_ORDER = {
  merchant: 1,
  location: 2,
  boss: 3,
  npc: 4,
  covenant: 5,
  event: 6,
  enemy: 7
};

const ENEMY_NAME_RU = {
  'Abandoned Hollow': 'Брошенный полый',
  'Acid Horn Beetle': 'Кислотный жук-рогач',
  'Alonne Captain': 'Капитан Алонна',
  'Alonne Knight': 'Рыцарь Алонна',
  'Amana Aberration': 'Тварь Аманы',
  'Amana Shrine Maiden': 'Жрица Аманы',
  'Artificial Undead': 'Искусственная нежить',
  'Ashen Warrior': 'Пепельный воин',
  'Barrel Carrier': 'Носильщик бочек',
  'Basilisk': 'Василиск',
  'Black Hollow Mage': 'Чёрный полый маг',
  'Corpse Rat': 'Трупная крыса',
  'Crystal Golem': 'Кристальный голем',
  'Dark Priestess': 'Тёмная жрица',
  'Dark Stalker': 'Тёмный сталкер',
  'Darksucker': 'Пожиратель тьмы',
  'Desert Sorceress': 'Пустынная волшебница',
  'Dragon Acolyte': 'Аколит дракона',
  'Drakekeeper': 'Драконий страж',
  'Forest Grotesque': 'Лесной гротеск',
  'Forest Spirit': 'Лесной дух',
  'Forgotten Giant': 'Забытый гигант',
  'Frozen Reindeer': 'Ледяной олень',
  'Fume Sorcerer': 'Дымный маг',
  'Giant': 'Гигант',
  'Giant Acid Horn Beetle': 'Гигантский кислотный жук',
  'Giant Basilisk': 'Гигантский василиск',
  'Giant Undead Boar': 'Гигантский кабан-нежить',
  'Grave Warden': 'Страж могил',
  'Gyrm': 'Гирм',
  'Gyrm Warrior': 'Воин гирмов',
  'Headless Vengarl': 'Безголовый Венгарл',
  'Heide Knight': 'Рыцарь Хейда',
  'Hollow Falconer': 'Полый сокольничий',
  'Hollow Infantry': 'Полый пехотинец',
  'Hollow Priest': 'Полый жрец',
  'Hollow Rogue': 'Полый разбойник',
  'Hollow Soldier': 'Полый солдат',
  'Hunting Dog': 'Охотничий пёс',
  'Imperfect': 'Несовершенный',
  'Imperious Knight': 'Властный рыцарь',
  'Infantry': 'Пехотинец',
  'Iron Warrior': 'Железный воин',
  'Ironclad Soldier': 'Железный воин (Черепаха)',
  'Kobold': 'Кобольд',
  'Leydia Pyromancer': 'Пиромант Лейдии',
  'Lindelt Cleric': 'Клирик Линдельта',
  'Lion Clan Mage': 'Маг клана львов',
  'Lion Clan Warrior': 'Воин клана львов',
  'Manikin': 'Манекен',
  'Mongrel Rat': 'Крыса-дворняга',
  'Mounted Overseer': 'Надзиратель-наездник',
  'Ogre': 'Огр',
  'Old Knight': 'Старый рыцарь',
  'Parasite Spider': 'Паук-паразит',
  'Parasitized Undead': 'Заражённая нежить',
  'Poison Horn Beetle': 'Ядовитый жук-рогач',
  'Poison Moth': 'Ядовитый мотылёк',
  'Poison Statue Cluster': 'Скопление ядовитых статуй',
  'Rampart Golem': 'Голем бастиона',
  'Rampart Hedgehog': 'Ледяной ёж',
  'Razorback Nightcrawler': 'Колючий ползун',
  'Rotten Vermin': 'Гниющая тварь',
  'Royal Soldier': 'Королевский солдат',
  'Rupturing Hollow': 'Взрывающийся полый',
  'Sanctum Priestess': 'Жрица святилища',
  'Sanctum Soldier': 'Воин святилища',
  'Skeleton': 'Скелет',
  'Skeleton Lords - Skeleton': 'Скелет (Повелители скелетов)',
  'Stone Knight': 'Каменный рыцарь',
  'Stone Soldier': 'Каменный солдат',
  'Stray Dog': 'Бродячий пёс',
  'Suspicious Shadow': 'Подозрительная тень',
  'Syan Knight': 'Рыцарь Сиана',
  'Torturer': 'Палач',
  'Undead Aberration': 'Искажённая нежить',
  'Undead Jailer': 'Нежить-тюремщик',
  'Undead Peasant': 'Полый крестьянин',
  'Undead Steelworker': 'Рабочий-нежить',
  'Undead Traveler': 'Странник-нежить',
  'Undead with Head Bandage': 'Нежить с повязкой на голове',
  'Varangian Sailor': 'Варангианский моряк',
  'Wall Ghost': 'Призрак стены',
  'White Hollow Mage': 'Белый полый маг'
};

/**
 * Builds a complete searchable index of every randomized item in the current generation snapshot,
 * mapping each unique item to all merchants, world locations, boss drops, NPC gifts, covenants, and events.
 */
export function buildGlobalItemIndex(snapshot, storageData) {
  if (!snapshot) {
    return { items: [], byKey: new Map(), counts: { totalItems: 0, totalPlacements: 0 } };
  }

  const byKey = new Map();
  const merchantsById = new Map((storageData?.merchants || []).map(c => [c.id, c]));
  const bossesById = new Map((storageData?.bosses || []).map(c => [c.id, c]));
  const locationsById = new Map((storageData?.locations || []).map(c => [c.id, c]));
  const { merchantStates, locationStates } = buildLiveCardItemStateMap(storageData);

  let totalPlacements = 0;

  const ensureGroup = (rawEntry) => {
    const cleanName = String(rawEntry.name || '').trim();
    const key = normKey(cleanName);
    if (!key) return null;
    let group = byKey.get(key);
    if (!group) {
      const ruName = getItemRussianName(rawEntry);
      group = {
        key,
        name: cleanName,
        ruName,
        ruKey: normRu(ruName),
        itemId: rawEntry.itemId ?? null,
        iconId: rawEntry.iconId ?? null,
        iconFile: rawEntry.iconFile || null,
        totalQuantity: 0,
        hasInfinite: false,
        counts: { merchant: 0, location: 0, boss: 0, npc: 0, covenant: 0, event: 0, enemy: 0 },
        sources: []
      };
      byKey.set(key, group);
    } else {
      if (group.itemId == null && rawEntry.itemId != null) group.itemId = rawEntry.itemId;
      if (group.iconId == null && rawEntry.iconId != null) group.iconId = rawEntry.iconId;
      if (!group.iconFile && rawEntry.iconFile) group.iconFile = rawEntry.iconFile;
    }
    return group;
  };

  const addSource = (rawEntry, sourceObj) => {
    const group = ensureGroup(rawEntry);
    if (!group) return;
    totalPlacements++;
    const qty = rawEntry.quantity ?? 1;
    if (qty === '∞') {
      group.hasInfinite = true;
    } else if (Number.isFinite(Number(qty))) {
      group.totalQuantity += Number(qty);
    }
    group.counts[sourceObj.sourceType] = (group.counts[sourceObj.sourceType] || 0) + 1;
    group.sources.push(sourceObj);
  };

  // 1. Index all merchant shop slots
  for (const [merchantEng, entries] of Object.entries(snapshot.shops || {})) {
    if (!Array.isArray(entries)) continue;
    const cardId = MERCHANT_ID_BY_NAME.get(merchantEng.toLowerCase()) || null;
    const card = cardId ? merchantsById.get(cardId) : null;
    const cardStates = cardId ? merchantStates.get(cardId) : null;

    for (const entry of entries) {
      if (!entry || !entry.name) continue;
      const soulInfo = entry.trade ? getTradeSoulInfo(entry) : null;
      const liveState = entry.line != null ? cardStates?.get(entry.line) : null;

      addSource(entry, {
        sourceType: 'merchant',
        cardId,
        cardName: card ? getCardDisplayName(card, 'merchants') : merchantEng,
        cardLocation: card ? getCardDisplayLocation(card, 'merchants') : '',
        avatar: card?.avatar || '',
        itemName: String(entry.name || '').trim(),
        entryLine: entry.line ?? null,
        quantity: entry.quantity ?? 1,
        price: entry.price ?? null,
        trade: Boolean(entry.trade),
        tradeSoulRu: soulInfo?.full || '',
        freeFirstTrade: Boolean(entry.freeFirstTrade),
        unlockConditionRu: entry.trade
          ? (isEn() ? 'Boss Soul Trade' : 'Обмен души босса')
          : translateShopCondition(entry.condition),
        original: String(entry.original || '').trim(),
        rawDescription: '',
        purchased: Boolean(liveState?.purchased),
        marked: Boolean(liveState?.marked),
        asceticMarked: Boolean(liveState?.asceticMarked)
      });
    }
  }

  // 2. Index all world pickups, boss drops, NPC gifts, covenants, and events
  const locEntries = Array.isArray(snapshot.locations) ? snapshot.locations : [];
  for (let idx = 0; idx < locEntries.length; idx++) {
    const entry = locEntries[idx];
    if (!entry || !entry.name) continue;
    const rawLoc = String(entry.location || '').trim();
    const rawDesc = String(entry.description || '').trim();
    const lowerLoc = rawLoc.toLowerCase();
    const root = rawLoc.split(' - ')[0].trim();

    if (root === 'Boss' || (rawLoc === 'Event' && /key to the embedded/i.test(String(entry.original || '')))) {
      let cardId = BOSS_CARD_BY_LOC_KEY.get(lowerLoc) || null;
      if (!cardId && rawLoc === 'Event' && /key to the embedded/i.test(String(entry.original || ''))) {
        cardId = 'b_demon_of_song';
      }
      const card = cardId ? bossesById.get(cardId) : null;
      const bossCfg = cardId ? BOSS_DROP_INFO[cardId] : null;
      addSource(entry, {
        sourceType: 'boss',
        cardId,
        cardName: card ? getCardDisplayName(card, 'bosses') : rawLoc.replace(/^Boss\s*-\s*/i, ''),
        cardLocation: card ? getCardDisplayLocation(card, 'bosses') : '',
        avatar: card?.avatar || '',
        spawnedBossName: card?.spawnedBoss && card.spawnedBoss.id !== 'unknown' ? getBossDisplayName(card.spawnedBoss) : '',
        bossNote: isEn() ? (bossCfg?.noteEn || bossCfg?.note || '') : (bossCfg?.note || ''),
        entryLine: entry.line ?? null,
        quantity: entry.quantity ?? 1,
        original: String(entry.original || '').trim(),
        rawDescription: rawDesc,
        purchased: Boolean(card?.status?.defeated),
        marked: false
      });
      continue;
    }

    if (root === 'NPC') {
      const engNpc = rawLoc.replace(/^NPC\s*-\s*/i, '').trim();
      const npcMeta = NPC_CARD_BY_LOC_KEY.get(lowerLoc) || null;
      const cardId = npcMeta?.cardId || MERCHANT_ID_BY_NAME.get(engNpc.toLowerCase()) || null;
      const card = cardId ? merchantsById.get(cardId) : null;
      let questStepLabel = '';
      if (npcMeta?.cfg?.questGroups && entry.original) {
        const matchGroup = npcMeta.cfg.questGroups.find(g => entry.original.toLowerCase().includes(g.match.toLowerCase()));
        if (matchGroup) {
          questStepLabel = isEn() ? (matchGroup.labelEn || matchGroup.label) : matchGroup.label;
        }
      }
      const npcDisplay = isEn()
        ? (engNpc === 'Unknown' ? 'Special NPC' : engNpc)
        : (NPC_NAME_RU[engNpc] || engNpc);
      addSource(entry, {
        sourceType: 'npc',
        cardId,
        cardName: card ? getCardDisplayName(card, 'merchants') : npcDisplay,
        npcNameRu: npcDisplay,
        npcConditionRu: isEn()
          ? (npcMeta?.cfg?.conditionEn || npcMeta?.cfg?.condition || 'NPC gift / quest')
          : (npcMeta?.cfg?.condition || 'Подарок / квест NPC'),
        questStepLabel,
        cardLocation: card ? getCardDisplayLocation(card, 'merchants') : '',
        avatar: card?.avatar || '',
        entryLine: entry.line ?? null,
        quantity: entry.quantity ?? 1,
        original: String(entry.original || '').trim(),
        rawDescription: rawDesc,
        purchased: false,
        marked: false
      });
      continue;
    }

    if (root === 'Covenant') {
      addSource(entry, {
        sourceType: 'covenant',
        cardId: null,
        covenantLabelRu: formatCovenantRu(rawLoc),
        entryLine: entry.line ?? null,
        quantity: entry.quantity ?? 1,
        original: String(entry.original || '').trim(),
        rawDescription: rawDesc,
        purchased: false,
        marked: false
      });
      continue;
    }

    if (root === 'Event') {
      addSource(entry, {
        sourceType: 'event',
        cardId: null,
        eventLabelRu: formatPlainEventHint(entry.original, rawLoc),
        entryLine: entry.line ?? null,
        quantity: entry.quantity ?? 1,
        original: String(entry.original || '').trim(),
        rawDescription: rawDesc,
        purchased: false,
        marked: false
      });
      continue;
    }

    // World location pickup
    const cardId = resolveLocationCardIdForEntry(entry);
    const card = cardId ? locationsById.get(cardId) : null;
    const cardStates = cardId ? locationStates.get(cardId) : null;
    const liveState = entry.line != null ? cardStates?.get(entry.line) : null;

    addSource(entry, {
      sourceType: 'location',
      cardId,
      cardName: card ? getCardDisplayName(card, 'locations') : translateLocationTag(root),
      avatar: card?.avatar || '',
      itemName: String(entry.name || '').trim(),
      locationTagRu: translateLocationTag(rawLoc),
      descriptionRu: rawDesc
        ? translateLocationDescription(rawDesc)
        : (isEn() ? 'Exact location not specified in cheatsheet.' : 'Точное описание не указано в читшите'),
      rawLocation: rawLoc,
      rawDescription: rawDesc,
      entryLine: entry.line ?? (100000 + idx),
      quantity: entry.quantity ?? 1,
      original: String(entry.original || '').trim(),
      purchased: Boolean(liveState?.purchased),
      marked: Boolean(liveState?.marked),
      asceticMarked: Boolean(liveState?.asceticMarked)
    });
  }

  // 3. Index regular enemy drops (<Item> dropped by [<Enemy>])
  const enemyDrops = Array.isArray(snapshot.enemyDrops) ? snapshot.enemyDrops : [];
  for (const drop of enemyDrops) {
    if (!drop || !drop.name) continue;
    const rawEnemy = String(drop.enemy || '').trim();
    const enemyNameRu = rawEnemy
      ? (isEn() ? rawEnemy : (ENEMY_NAME_RU[rawEnemy] || rawEnemy))
      : (isEn() ? 'Unspecified Enemy' : 'Неуказанный враг');
    addSource(drop, {
      sourceType: 'enemy',
      cardId: null,
      enemyName: rawEnemy,
      enemyNameRu,
      entryLine: drop.line ?? null,
      quantity: drop.quantity ?? 1,
      original: '',
      rawDescription: '',
      purchased: false,
      marked: false
    });
  }

  const items = Array.from(byKey.values());
  const sortLocale = isEn() ? 'en' : 'ru';
  for (const item of items) {
    item.sources.sort((a, b) => {
      const ordDiff = (SOURCE_ORDER[a.sourceType] || 99) - (SOURCE_ORDER[b.sourceType] || 99);
      if (ordDiff !== 0) return ordDiff;
      const nameA = String(a.cardName || a.npcNameRu || a.covenantLabelRu || a.eventLabelRu || '');
      const nameB = String(b.cardName || b.npcNameRu || b.covenantLabelRu || b.eventLabelRu || '');
      return nameA.localeCompare(nameB, sortLocale);
    });
  }

  items.sort((a, b) => getItemDisplayName(a).localeCompare(getItemDisplayName(b), sortLocale));

  return {
    items,
    byKey,
    counts: {
      totalItems: items.length,
      totalPlacements
    }
  };
}

/**
 * Searches the global item index by English name or Russian alias keywords and returns ranked matches.
 */
export function searchGlobalItems(index, rawQuery, limit = 40) {
  const q = normRu(rawQuery);
  if (!q || !index?.items?.length) {
    return { matches: [], totalMatches: 0, matchedAliasNote: '' };
  }

  const aliasTargets = [];
  let matchedAliasNote = '';
  for (const alias of RU_ITEM_SEARCH_ALIASES) {
    if (alias.terms.some(term => term.includes(q) || q.includes(term))) {
      for (const target of alias.match) aliasTargets.push(target);
      if (!matchedAliasNote) matchedAliasNote = alias.terms[0];
    }
  }

  const queryTokens = q.split(/\s+/).filter(Boolean);
  const scored = [];

  const scoreField = (haystack) => {
    if (!haystack) return 0;
    if (haystack === q) return 100;
    if (haystack.startsWith(q)) return 85;
    if (haystack.indexOf(' ' + q) !== -1) return 75;
    if (haystack.includes(q)) return 62;
    if (queryTokens.length > 1 && queryTokens.every(tok => haystack.includes(tok))) return 52;
    return 0;
  };

  for (const item of index.items) {
    const lowerName = item.key;
    let score = Math.max(scoreField(lowerName), scoreField(item.ruKey));

    let matchedByAlias = false;
    if (score === 0 && aliasTargets.length) {
      for (const target of aliasTargets) {
        if (lowerName === target) {
          score = 80;
          matchedByAlias = true;
          break;
        }
        if (lowerName.includes(target)) {
          score = Math.max(score, 58);
          matchedByAlias = true;
        }
      }
    }

    if (score > 0) {
      scored.push({ item, score, matchedByAlias });
    }
  }

  const sortLocale = isEn() ? 'en' : 'ru';
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return getItemDisplayName(a.item).localeCompare(getItemDisplayName(b.item), sortLocale);
  });

  const sliced = scored.slice(0, limit).map(entry => ({
    ...entry.item,
    matchedByAlias: entry.matchedByAlias,
    iconPath: getDropIconPathSync(entry.item)
  }));

  return {
    matches: sliced,
    totalMatches: scored.length,
    matchedAliasNote
  };
}

/**
 * Returns curated key progression / utility items that exist in the active generation index.
 */
export function getQuickKeyItems(index) {
  if (!index?.byKey) return [];
  const en = isEn();
  const out = [];
  for (const cfg of KEY_ITEM_SHORTCUTS) {
    const key = normKey(cfg.name);
    const item = index.byKey.get(key);
    if (item) {
      out.push({
        ...item,
        hintRu: en ? cfg.hintEn : cfg.hintRu,
        iconPath: getDropIconPathSync(item)
      });
    } else {
      out.push({
        key,
        name: cfg.name,
        totalQuantity: 0,
        hasInfinite: false,
        sources: [],
        counts: { merchant: 0, location: 0, boss: 0, npc: 0, covenant: 0, event: 0, enemy: 0 },
        isAbsent: true,
        hintRu: en ? cfg.hintEn : cfg.hintRu,
        iconPath: getDropIconPathSync({ name: cfg.name })
      });
    }
  }
  return out;
}
