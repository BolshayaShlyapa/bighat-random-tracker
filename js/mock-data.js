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

// Predefined Tags System with Categories and Icons
export const TAG_CATEGORIES = [
  {
    id: "weapons",
    name: "Оружие и Щиты",
    icon: "⚔️",
    tags: [
      { id: "sword", name: "Прямой меч", icon: "🗡️", color: "#60a5fa" },
      { id: "greatsword", name: "Двуручный меч", icon: "⚔️", color: "#3b82f6" },
      { id: "ultragreatsword", name: "Ультра-меч", icon: "🗡️", color: "#2563eb" },
      { id: "rapier", name: "Рапира / Колющее", icon: "🤺", color: "#93c5fd" },
      { id: "axe_hammer", name: "Топор / Молот", icon: "🪓", color: "#f97316" },
      { id: "halberd_spear", name: "Копьё / Алебарда", icon: "🔱", color: "#fb923c" },
      { id: "bow", name: "Лук / Арбалет", icon: "🏹", color: "#34d399" },
      { id: "staff", name: "Посох чар", icon: "🪄", color: "#a78bfa" },
      { id: "chime", name: "Священный колокол", icon: "🔔", color: "#fbbf24" },
      { id: "shield", name: "Щит / Баклер", icon: "🛡️", color: "#94a3b8" },
      { id: "greatshield", name: "Большой щит", icon: "🛡️", color: "#cbd5e1" },
      { id: "boss_weapon", name: "Оружие босса", icon: "👑", color: "#e06c27" }
    ]
  },
  {
    id: "armor",
    name: "Броня и Экипировка",
    icon: "🥋",
    tags: [
      { id: "armor_set", name: "Полный сет брони", icon: "🦺", color: "#a3e635" },
      { id: "heavy_armor", name: "Тяжелая броня", icon: "🛡️", color: "#65a30d" },
      { id: "havel", name: "Броня Хавела", icon: "🪨", color: "#84cc16" },
      { id: "jester", name: "Шлем шута", icon: "🎭", color: "#ec4899" },
      { id: "mimic_helm", name: "Символ алчности", icon: "📦", color: "#d946ef" },
      { id: "light_armor", name: "Легкая мантия", icon: "🥋", color: "#a855f7" }
    ]
  },
  {
    id: "spells",
    name: "Заклинания",
    icon: "✨",
    tags: [
      { id: "sorcery", name: "Волшебство", icon: "🔷", color: "#38bdf8" },
      { id: "soul_spear", name: "Копье души", icon: "⚡", color: "#0ea5e9" },
      { id: "miracle", name: "Чудеса", icon: "🟡", color: "#facc15" },
      { id: "lightning_spear", name: "Копье молнии", icon: "⚡", color: "#eab308" },
      { id: "pyromancy", name: "Пиромантия", icon: "🔥", color: "#f97316" },
      { id: "warmth", name: "Тепло (Warmth)", icon: "☀️", color: "#ea580c" },
      { id: "hex", name: "Порча (Hex)", icon: "🟣", color: "#c084fc" },
      { id: "dark_orb", name: "Темная сфера", icon: "🌑", color: "#9333ea" }
    ]
  },
  {
    id: "rings",
    name: "Кольца",
    icon: "💍",
    tags: [
      { id: "ring_blades", name: "Кольцо клинков", icon: "🗡️", color: "#ef4444" },
      { id: "ring_serpent_silver", name: "Серебряный змей (+Души)", icon: "🐍", color: "#94a3b8" },
      { id: "ring_serpent_gold", name: "Золотой змей (+Дроп)", icon: "🐍", color: "#eab308" },
      { id: "ring_chloranthy", name: "Хлоранти (+Стамина)", icon: "🌿", color: "#22c55e" },
      { id: "ring_binding", name: "Кольцо связывания (HP)", icon: "💍", color: "#06b6d4" },
      { id: "ring_dragon", name: "Кольцо дракона", icon: "🐉", color: "#f59e0b" },
      { id: "ring_steel", name: "Кольцо защиты", icon: "🛡️", color: "#64748b" }
    ]
  },
  {
    id: "upgrades",
    name: "Титанит и Угли",
    icon: "💎",
    tags: [
      { id: "titanite_shard", name: "Осколок титанита", icon: "🔹", color: "#38bdf8" },
      { id: "titanite_large", name: "Большой титанит", icon: "🔷", color: "#0284c7" },
      { id: "titanite_chunk", name: "Обломок титанита", icon: "💎", color: "#0369a1" },
      { id: "titanite_slab", name: "Кусок титанита (Slab)", icon: "👑", color: "#d4af37" },
      { id: "twinkling", name: "Мерцающий титанит", icon: "✨", color: "#e0e7ff" },
      { id: "petrified_bone", name: "Кость дракона", icon: "🦴", color: "#fef08a" },
      { id: "faintstone", name: "Камень магии", icon: "🔮", color: "#60a5fa" },
      { id: "firedrake", name: "Огненный камень", icon: "🔥", color: "#f97316" },
      { id: "boltstone", name: "Громовой камень", icon: "⚡", color: "#facc15" },
      { id: "darkstone", name: "Камень тьмы", icon: "🌑", color: "#a855f7" }
    ]
  },
  {
    id: "key_items",
    name: "Ключевые предметы",
    icon: "🗝️",
    tags: [
      { id: "branch", name: "Ветвь былого (Branch)", icon: "🌿", color: "#86efac" },
      { id: "forgotten_key", name: "Забытый ключ", icon: "🗝️", color: "#f59e0b" },
      { id: "king_ring", name: "Королевское кольцо", icon: "👑", color: "#eab308" },
      { id: "soldier_key", name: "Ключ солдата", icon: "🔑", color: "#cbd5e1" },
      { id: "blacksmith_key", name: "Ключ от кузницы", icon: "🔨", color: "#fb923c" },
      { id: "pharro_lockstone", name: "Камень Фарроса", icon: "🗿", color: "#38bdf8" }
    ]
  },
  {
    id: "consumables",
    name: "Расходники & Аскетики",
    icon: "🧪",
    tags: [
      { id: "ascetic", name: "Уголь вражды (Ascetic)", icon: "🔥", color: "#dc2626" },
      { id: "human_effigy", name: "Фигурка человечности", icon: "👤", color: "#60a5fa" },
      { id: "estus_shard", name: "Осколок фляги", icon: "🧪", color: "#22c55e" },
      { id: "sublime_bone", name: "Священная слеза", icon: "🦴", color: "#facc15" },
      { id: "soul_vessel", name: "Сосуд души (Respec)", icon: "🏺", color: "#c084fc" },
      { id: "homeward_bone", name: "Косточка возвращения", icon: "🦴", color: "#e2e8f0" }
    ]
  }
];

// Dark Souls 2 Bosses Database (for boss arena randomizer mapping)
export const DS2_BOSSES = [
  { id: "last_giant", name: "Последний Гигант (The Last Giant)", icon: "🗿", category: "Ранняя игра" },
  { id: "pursuer", name: "Преследователь (The Pursuer)", icon: "⚔️", category: "Ранняя игра" },
  { id: "dragonrider", name: "Всадник на Драконе (Dragonrider)", icon: "🛡️", category: "Ранняя игра" },
  { id: "old_dragonslayer", name: "Старый Драконоборец (Old Dragonslayer)", icon: "⚡", category: "Хейд" },
  { id: "flexile_sentry", name: "Гибкий Часовой (Flexile Sentry)", icon: "⚓", category: "Пристань" },
  { id: "ruin_sentinels", name: "Стражи Руин (Ruin Sentinels)", icon: "🛡️", category: "Крепость" },
  { id: "lost_sinner", name: "Забытая Грешница (Lost Sinner)", icon: "🔥", category: "Великая Душа" },
  { id: "belfry_gargoyles", name: "Горгульи Колокольни (Belfry Gargoyles)", icon: "🦇", category: "Опциональный" },
  { id: "skeleton_lords", name: "Повелители Скелетов (Skeleton Lords)", icon: "💀", category: "Роща" },
  { id: "chariot", name: "Колесница Палача (Executioner's Chariot)", icon: "🐎", category: "Чистилище" },
  { id: "covetous_demon", name: "Алчный Демон (Covetous Demon)", icon: "🐛", category: "Долина" },
  { id: "mytha", name: "Мита, Губительная Королева (Mytha)", icon: "🐍", category: "Пик" },
  { id: "smelter_demon", name: "Демон из Плавильни (Smelter Demon)", icon: "🔥", category: "Цитадель" },
  { id: "old_iron_king", name: "Старый Железный Король (Old Iron King)", icon: "👑", category: "Великая Душа" },
  { id: "rotten", name: "Гниющий (The Rotten)", icon: "🥩", category: "Великая Душа" },
  { id: "freja", name: "Фрея, Любимица Герцога (Duke's Dear Freja)", icon: "🕷️", category: "Великая Душа" },
  { id: "looking_glass_knight", name: "Зеркальный Рыцарь (Looking Glass Knight)", icon: "🪞", category: "Дранглик" },
  { id: "demon_of_song", name: "Демон Песни (Demon of Song)", icon: "🐸", category: "Амана" },
  { id: "velstadt", name: "Вельстадт, Королевский Защитник (Velstadt)", icon: "🔔", category: "Склеп" },
  { id: "vendrick", name: "Король Вендрик (King Vendrick)", icon: "👑", category: "Склеп" },
  { id: "guardian_dragon", name: "Двухглавый Дракон (Guardian Dragon)", icon: "🐉", category: "Цитадель" },
  { id: "ancient_dragon", name: "Древний Дракон (Ancient Dragon)", icon: "🐉", category: "Храм" },
  { id: "darklurker", name: "Прячущийся во Тьме (Darklurker)", icon: "🌑", category: "Бездна" },
  { id: "throne_duo", name: "Защитник и Смотритель Трона", icon: "⚔️", category: "Финал" },
  { id: "nashandra", name: "Нашандра (Nashandra)", icon: "💀", category: "Финал" },
  { id: "aldia", name: "Алдия, Ученый Первородного Греха (Aldia)", icon: "🌳", category: "Финал" },
  { id: "fume_knight", name: "Дымный Рыцарь (Fume Knight)", icon: "🗡️", category: "DLC: Мглистая Башня" },
  { id: "sir_alonne", name: "Сэр Алонн (Sir Alonne)", icon: "⚔️", category: "DLC: Мглистая Башня" },
  { id: "sinh", name: "Син, Дремлющий Дракон (Sinh)", icon: "🐉", category: "DLC: Шульва" },
  { id: "elana", name: "Элена, Скверная Королева (Elana)", icon: "🐍", category: "DLC: Шульва" },
  { id: "burnt_ivory_king", name: "Сожженный Белый Король (Burnt Ivory King)", icon: "❄️", category: "DLC: Элеум Лойс" },
  { id: "aava", name: "Аава, Питомец Короля (Aava)", icon: "🐅", category: "DLC: Элеум Лойс" }
];

// Initial Mock Data (2 Cards per Tab, fully detailed with screenshots & tags)
export function getInitialData() {
  // Pre-generate SVG mock screenshots
  const melentiaScreen1 = createDs2MockScreenshot({
    title: "Мелентия — Оружие & Расходники",
    subtitle: "Лес Павших Гигантов",
    souls: "12,400",
    items: [
      { name: "Огненный длинный меч +2", icon: "🗡️", category: "Оружие", rarity: "Рандомизировано", cost: "3,200" },
      { name: "Осколок титанита x5", icon: "🔹", category: "Титанит", rarity: "Материал", cost: "1,000" },
      { name: "Ветвь былого (Branch)", icon: "🌿", category: "Ключевой", rarity: "Критично", cost: "6,500" },
      { name: "Человеческая фигурка x3", icon: "👤", category: "Расходник", rarity: "Ценный", cost: "1,500" }
    ]
  });

  const melentiaScreen2 = createDs2MockScreenshot({
    title: "Мелентия — Заклинания & Кольца",
    subtitle: "После переезда в Маджулу",
    souls: "28,900",
    items: [
      { name: "Кольцо Серебряного Змея +1", icon: "🐍", category: "Кольцо", rarity: "Души +20%", cost: "5,000" },
      { name: "Копье души (Soul Spear)", icon: "⚡", category: "Волшебство", rarity: "Мощное", cost: "7,500" },
      { name: "Уголь вражды (Bonfire Ascetic) x1", icon: "🔥", category: "Расходник", rarity: "Абуз", cost: "4,000" }
    ]
  });

  const maughlinScreen1 = createDs2MockScreenshot({
    title: "Маглин — Броня и Сеты",
    subtitle: "Лавка в Маджуле",
    souls: "35,100",
    items: [
      { name: "Сет Алвы (Alva Set)", icon: "🦺", category: "Сет брони", rarity: "Высокая защита", cost: "8,200" },
      { name: "Шлем Шута (Jester's Cap)", icon: "🎭", category: "Шлем", rarity: "Повышает дроп", cost: "3,500" },
      { name: "Большой щит Дранглика", icon: "🛡️", category: "Щит", rarity: "100% блок", cost: "4,200" }
    ]
  });

  const bossGiantScreen = createDs2MockScreenshot({
    title: "Арена Гиганта — Дроп: Дымный Рыцарь",
    subtitle: "Босс повержен: Fume Knight",
    souls: "84,000",
    type: "boss",
    items: [
      { name: "Душа Дымного Рыцаря", icon: "👑", category: "Душа босса", rarity: "Транспозиция", cost: "40,000" },
      { name: "Дымный Меч (Fume Ultra Greatsword)", icon: "🗡️", category: "Оружие", rarity: "S-скейл", cost: "Дроп" },
      { name: "Мерцающий титанит x3", icon: "✨", category: "Материал", rarity: "Улучшение", cost: "Дроп" }
    ]
  });

  const bossDragonriderScreen = createDs2MockScreenshot({
    title: "Арена Хейда — Дроп: Преследователь",
    subtitle: "Босс повержен: The Pursuer",
    souls: "24,500",
    type: "boss",
    items: [
      { name: "Кольцо Клинков +1 (Ring of Blades)", icon: "🗡️", category: "Кольцо", rarity: "+35 физ.урон", cost: "Дроп" },
      { name: "Душа Преследователя", icon: "👑", category: "Душа босса", rarity: "Оружие / Щит", cost: "10,000" },
      { name: "Мерцающий титанит x1", icon: "✨", category: "Материал", rarity: "Улучшение", cost: "Дроп" }
    ]
  });

  const locMajulaScreen1 = createDs2MockScreenshot({
    title: "Маджула: Особняк и Колодец",
    subtitle: "Фарм через Bonfire Ascetic #1",
    souls: "15,200",
    type: "chest",
    items: [
      { name: "Осколок фляги с эстусом (Estus Shard)", icon: "🧪", category: "Улучшение", rarity: "Колодец", cost: "Лут" },
      { name: "Сосуд души (Soul Vessel x2)", icon: "🏺", category: "Респек", rarity: "Подвал особняка", cost: "Лут" },
      { name: "Уголь вражды x1", icon: "🔥", category: "Аскетик", rarity: "Сундук", cost: "Лут" }
    ]
  });

  const locForestScreen1 = createDs2MockScreenshot({
    title: "Лес Павших Гигантов: Баллиста и Подвал",
    subtitle: "Фарм через Bonfire Ascetic #1",
    souls: "8,900",
    type: "chest",
    items: [
      { name: "Кольцо восстановления (Ring of Restoration)", icon: "💍", category: "Кольцо", rarity: "Реген HP", cost: "Лут" },
      { name: "Обломок титанита x3 (Titanite Chunk)", icon: "💎", category: "Титанит", rarity: "Абуз аскетиком", cost: "Лут" },
      { name: "Ключ солдата (Soldier Key)", icon: "🔑", category: "Ключ", rarity: "Открывает двери", cost: "Лут" }
    ]
  });

  return {
    merchants: [
      {
        id: "m_melentia",
        name: "Старуха Мелентия",
        location: "Лес Павших Гигантов → Маджула",
        avatar: "./assets/images/merchant_melentia.jpg",
        status: { movedToMajula: true, unlocked: true, maxInventory: true },
        slots: [
          { id: "s1", label: "Слот 1: Товары ранней игры", image: melentiaScreen1 },
          { id: "s2", label: "Слот 2: Товары после Маджулы", image: melentiaScreen2 },
          { id: "s3", label: "Слот 3: Дополнительные расходники", image: null }
        ],
        tags: ["sword", "titanite_shard", "branch", "human_effigy", "ascetic", "ring_serpent_silver"]
      },
      {
        id: "m_maughlin",
        name: "Маглин из Вольгена",
        location: "Маджула (Лавка Брони)",
        avatar: "./assets/images/merchant_maughlin.jpg",
        status: { movedToMajula: true, unlocked: true, maxInventory: false },
        slots: [
          { id: "s1", label: "Слот 1: Комплекты доспехов", image: maughlinScreen1 },
          { id: "s2", label: "Слот 2: Уникальные шлемы и щиты", image: null },
          { id: "s3", label: "Слот 3: Босс-сеты (после 16к душ)", image: null }
        ],
        tags: ["armor_set", "jester", "shield", "greatshield", "heavy_armor"]
      }
    ],
    bosses: [
      {
        id: "b_last_giant",
        name: "Арена Последнего Гиганта",
        location: "Лес Павших Гигантов (Подвал)",
        avatar: "./assets/images/arena_last_giant.jpg",
        status: { defeated: true, asceticCount: 1, lootCollected: true },
        spawnedBoss: {
          id: "fume_knight",
          name: "Дымный Рыцарь (Fume Knight)",
          icon: "🗡️",
          category: "DLC: Мглистая Башня"
        },
        slots: [
          { id: "s1", label: "Слот 1: Дроп с босса и душа", image: bossGiantScreen }
        ],
        tags: ["boss_weapon", "ultragreatsword", "twinkling", "fume_knight"]
      },
      {
        id: "b_dragonrider",
        name: "Арена Всадника на Драконе",
        location: "Башня Хейда (Круглая арена у моря)",
        avatar: "./assets/images/arena_dragonrider.jpg",
        status: { defeated: true, asceticCount: 0, lootCollected: true },
        spawnedBoss: {
          id: "pursuer",
          name: "Преследователь (The Pursuer)",
          icon: "⚔️",
          category: "Ранняя игра"
        },
        slots: [
          { id: "s1", label: "Слот 1: Дроп с босса и душа", image: bossDragonriderScreen }
        ],
        tags: ["ring_blades", "boss_weapon", "twinkling"]
      }
    ],
    locations: [
      {
        id: "l_majula",
        name: "Маджула (Majula)",
        location: "Главный хаб Дранглика",
        avatar: "./assets/images/location_majula.jpg",
        status: { asceticCount: 2, cleared: true, farmable: true },
        slots: [
          { id: "s1", label: "Слот 1: Сундуки в Особняке и Колодец", image: locMajulaScreen1 },
          { id: "s2", label: "Слот 2: Проход к Гигантам и Побережье", image: null },
          { id: "s3", label: "Слот 3: Яма Маджулы (Gutter Drop)", image: null }
        ],
        tags: ["estus_shard", "soul_vessel", "ascetic", "ring_binding"]
      },
      {
        id: "l_forest",
        name: "Лес Павших Гигантов",
        location: "Вторая костёрная зона (Башня кардинала)",
        avatar: "./assets/images/location_forest.jpg",
        status: { asceticCount: 1, cleared: false, farmable: true },
        slots: [
          { id: "s1", label: "Слот 1: Комната с баллистами и сундуки", image: locForestScreen1 },
          { id: "s2", label: "Слот 2: Трупы на крышах и дерево гиганта", image: null },
          { id: "s3", label: "Слот 3: Деревянный сундук у костра", image: null }
        ],
        tags: ["ring_chloranthy", "titanite_chunk", "soldier_key", "titanite_shard"]
      }
    ]
  };
}
