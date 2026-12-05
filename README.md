# BigHat's RandomTracker `v1.0.0`

Десктопный трекер для **Dark Souls 2: Scholar of the First Sin Randomizer**, собранный на базе **Tauri v2** и полностью готовый к автономной работе (все шрифты, иконки и базы предметов встроены в приложение).

> **English documentation, security review summary & build-from-source instructions are below → [English README](#english-documentation)**

---

## Основные возможности

### 1. Автозаполнение из генерации рандомайзера
- В **Настройках** достаточно один раз указать папки `cheatsheets` и `Param` вашего рандомайзера (и включить опцию **Write cheatsheet** перед генерацией сида).
- Приложение автоматически отслеживает новые сиды, проверяет согласованность файлов по SHA-256 / времени и позволяет:
  - открыть любой ассортимент торговца одной кнопкой (**«Заполнить ассортимент»**);
  - раскрыть случайного босса на любой арене (**«Узнать босса»**);
  - посмотреть все рандомизированные предметы, мимиков, кристальных ящериц, преследователей, гнездо Дины и Тилло и фарм-дропы с врагов (**«Показать предметы»**).

### 2. Четыре раздела трекера
- **Торговцы (24 NPC):**
  - Портреты, статусы (`Маджула`, `Открыт`, `Max`, `Подарок`), авто-генерация и ручной режим скриншотов.
  - Просмотр подарков NPC за зажатие **ЛКМ** по карточке/кнопке подарка (17 квестовых NPC, включая пошаговый список Навлаана).
- **Боссы (41 арена):**
  - Медальоны арен, выбор/автоопределение босса с поиском, счетчик **Угля Вражды** (`Bonfire Ascetic`) с пересчётом HP босса и награды в душах, а также просмотр дропа босса при зажатии **ЛКМ**.
- **Локации (43 зоны):**
  - Отслеживание сундуков, подборов, мимиков, ящериц и гнезда Дины и Тилло.
  - **Зажатие ПКМ** по предмету ставит аскетик-метку (автоматически включает статус **«Жаждет угли»** у локации).
  - **Зажатие ЛКМ** на предмете открывает карточку с источником (мимик, ящерица, преследователь, фарм с врага и т. д.).
- **Поиск (Кодекс):**
  - Глобальный поиск любого предмета, оружия, кольца, заклинания, ключа или титанита по всему сиду сразу (с полкой быстрого доступа к ключевым предметам).

### 3. Удобное управление и фильтры
- **Режим Discovery / Spoiler:** скрывайте ещё не открытые спойлеры или просматривайте полную диагностику сида.
- **Тир-листы:** подсветка важных предметов и сборок звёздочкой.
- **Быстрые фильтры:** зажатие **ПКМ** на вкладках слева фильтрует карточки по статусу (`Найден`, `Жаждет угли`, `Важное` и др.), а зажатие **ЛКМ** в строке поиска — по категориям предметов.
- **Ручной режим (Скриншоты + Теги):** вставка фрагментов экрана из буфера обмена (`Win + Shift + S` → `Ctrl + V`), Drag & Drop, полноэкранный просмотр с зумом и система тегов.
- **Сохранение и загрузка забегов:** экспорт/импорт прогресса в JSON (сохранение в папку данных приложения и ручная загрузка с диска).
- **Локализация и масштаб:** мгновенное переключение **Русский / English** и настройка масштаба интерфейса (`100%–200%`, сброс `Ctrl + 0`).

---

## Установка и запуск

1. Скачайте **Portable-архив** (`Dark Souls 2 Randomizer Tracker_1.0.0_portable_x64.zip`) или установщик (`Dark Souls 2 Randomizer Tracker_1.0.0_x64-setup.exe`) со страницы релизов.
2. **Примечание о Windows SmartScreen:** поскольку `.exe` не подписан платным EV-сертификатом, Windows Defender SmartScreen может показать предупреждение при первом запуске — нажмите **«Подробнее» → «Выполнить в любом случае»**.
3. После запуска откроется встроенная **Инструкция** с видеопримером настройки папок рандомайзера.

---

<a id="english-documentation"></a>

## English Documentation

**BigHat's RandomTracker** is a standalone offline desktop companion app for the **Dark Souls 2: Scholar of the First Sin Randomizer**, built with **Tauri v2** (Rust + WebView2, HTML/CSS/JS). All fonts, UI assets, and 1,759 game item icons are bundled directly inside the application.

### Features
- **Randomizer Auto-Fill:** Connect your randomizer's `cheatsheets` and `Param` folders once (with **Write cheatsheet** enabled before generating a seed) to automatically reveal merchant inventories, spawned bosses, world pickups, mimics, crystal lizards, Pursuers, Dyna & Tillo trades, and regular enemy drops.
- **4 Tracker Tabs:** **Merchants** (24 NPCs + Hold-LMB quest gift popovers), **Bosses** (41 arenas + Bonfire Ascetic HP/Souls scaling + boss drops), **Locations** (43 areas + Hold-RMB Bonfire Ascetic marks + source details), and **Search (Codex)** (seed-wide item finder with quick shortcuts).
- **Manual Screenshot & Tag Mode:** Paste screenshots directly (`Win + Shift + S` → `Ctrl + V`), inspect fullscreen with zoom, and organize cards with tags and filters.
- **Bilingual UI (EN / RU):** Instant switching between English and Russian UI and DS2 entity names, plus adjustable UI scale (`100%–200%`, reset `Ctrl + 0`).
- **Save & Load Runs:** Portable JSON run exports stored in `%LOCALAPPDATA%\com.bighat.randomtracker\saves\`.

---

### Security & Privacy (What the Binary Does)

This application is **100% offline** and contains no telemetry, analytics, auto-updaters, background services, or network requests:
- **Strict Local-Only CSP** configured in [`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json): all external origins are blocked (`default-src 'self'`).
- **Narrow, Validated Tauri Commands** in [`src-tauri/src/`](src-tauri/src/):
  - `choose_generation_directory`, `list_generation_files`, `read_generation_file` ([`generation.rs`](src-tauri/src/generation.rs)): **read-only** access strictly allowlisted to `ShopLineupParam.param`, `ItemParam.param`, and dated `items*.txt` / `enemies*.txt` cheatsheet files inside the user-selected randomizer folders.
  - `save_run_file`, `list_saved_runs`, `read_saved_run` ([`saves.rs`](src-tauri/src/saves.rs)): reads/writes `.json` and `.bighat` save files strictly inside the app's local data directory (`%LOCALAPPDATA%\com.bighat.randomtracker\saves\`) with path-traversal validation.
  - `open_external_url` ([`lib.rs`](src-tauri/src/lib.rs)): validates `https://` / `http://` schemes (rejecting all other schemes and control characters) before opening links in the default browser via `ShellExecuteW`.
  - `set_window_min_size`, `set_cursor_position`, `show_main_window`, and dark titlebar styling via Win32 DWM ([`lib.rs`](src-tauri/src/lib.rs)).

---

### Build from Source (Windows 10/11 x64)

#### Prerequisites
1. **Node.js 20+** (includes `npm`)
2. **Rust stable toolchain** (`rustup` / `cargo`, targeting `x86_64-pc-windows-msvc`)
3. **Microsoft Visual Studio C++ Build Tools** (workload: *Desktop development with C++*)
4. **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 10/11)

#### Steps
```bash
# 1. Clone the repository
git clone https://github.com/<YOUR_USERNAME>/bighat-random-tracker.git
cd bighat-random-tracker

# 2. Install Node dev dependencies (@tauri-apps/cli)
npm ci

# 3. Run Rust unit tests (optional check)
cargo test --manifest-path src-tauri/Cargo.toml

# 4. Prepare frontend bundle (dist/) and build the Tauri release binary & NSIS installer
npm run tauri:build
```

#### Build Outputs
After `npm run tauri:build` finishes cleanly:
- **Standalone portable executable:**
  `src-tauri/target/release/bighat_random_tracker.exe`
- **NSIS Windows installer:**
  `src-tauri/target/release/bundle/nsis/Dark Souls 2 Randomizer Tracker_1.0.0_x64-setup.exe`

You can also run a quick local dev session with `npm run tauri:dev` or build only the static frontend bundle (`dist/`) with `npm run build`.

---

### Disclaimer & License
- Free, non-commercial, open-source fan tool released under the [MIT License](LICENSE).
- *Dark Souls II: Scholar of the First Sin* names and icons are property of FromSoftware / Bandai Namco Entertainment.
