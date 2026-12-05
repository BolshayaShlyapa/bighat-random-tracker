/**
 * BigHat RANDOM TRACKER - Internationalization (i18n) Module
 * Supports English ('en', default on fresh install) and Russian ('ru') with live switching.
 */

import {
  DS2_ITEM_RU_BY_ID,
  DS2_ITEM_RU_BY_EN,
  DS2_ITEM_DESC_RU_BY_ID,
  DS2_ITEM_DESC_RU_BY_EN,
  DS2_ITEM_DESC_EN_BY_ID,
  DS2_ITEM_DESC_EN_BY_EN,
  DS2_INFUSION_RU
} from './ds2-localization-ru.js';

export const LANG_STORAGE_KEY = 'bighat_ui_lang';

function readStoredLang() {
  try {
    if (typeof localStorage !== 'undefined') {
      const val = localStorage.getItem(LANG_STORAGE_KEY);
      if (val === 'ru' || val === 'en') return val;
    }
  } catch (_) {}
  return 'en';
}

let currentLang = readStoredLang();
const listeners = new Set();

export function getLang() {
  return currentLang;
}

export function isEn() {
  return currentLang !== 'ru';
}

export function isRu() {
  return currentLang === 'ru';
}

export function setLang(nextLang) {
  const normalized = nextLang === 'ru' ? 'ru' : 'en';
  if (currentLang === normalized) return;
  currentLang = normalized;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LANG_STORAGE_KEY, normalized);
    }
  } catch (_) {}
  if (typeof document !== 'undefined') {
    applyStaticTranslations(document);
  }
  for (const fn of listeners) {
    try {
      fn(normalized);
    } catch (err) {
      console.error('i18n listener error:', err);
    }
  }
}

export function subscribeLang(fn) {
  if (typeof fn !== 'function') return () => {};
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function formatNumber(n) {
  return Number(n || 0).toLocaleString(isRu() ? 'ru-RU' : 'en-US');
}

export function formatDateTime(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(isRu() ? 'ru-RU' : 'en-US');
}

const DICT = {
  en: {
    'app.title': "BigHat's RandomTracker",
    'app.metaDesc': 'Desktop tracker for Dark Souls 2: Scholar of the First Sin Randomizer — track merchants, boss arenas, locations, and search all randomized items.',
    'nav.globalAria': 'Global navigation',
    'nav.sectionsAria': 'Tracker sections',
    'nav.brandAria': 'BigHat DS2 Tracker',
    'nav.merchants': 'Merchants',
    'nav.bosses': 'Bosses',
    'nav.locations': 'Locations',
    'nav.items': 'Search',
    'nav.filterMenuAria': 'Section filter',
    'nav.hotkeysTooltip': 'Hotkeys',
    'nav.hotkeysAria': 'Hotkeys and quick tips',
    'nav.helpTooltip': 'Guide',
    'nav.helpAria': 'Help and guide',
    'toolbar.trackerFallback': 'Tracker',
    'toolbar.searchPlaceholder': 'Search by name or tag...',
    'toolbar.resetCatAria': 'Reset category filter',
    'toolbar.catMenuAria': 'Filter by item category',
    'toolbar.tierlistAria': 'Tier list',
    'toolbar.tierlistActiveAria': 'Tier list: {label}',
    'toolbar.tierlistNoneAria': 'Tier list (None)',
    'toolbar.tierlistMenuAria': 'Select tier list',
    'toolbar.save': 'Save',
    'toolbar.load': 'Load',
    'toolbar.newRun': 'New Run',
    'toolbar.settingsAria': 'Application settings',
    'hints.regionAria': 'Quick tips and hotkeys',
    'hints.title': 'Hotkeys & Screen Capture',
    'hints.capture': 'Region screenshot (Windowed mode)',
    'hints.captureKeys': '<kbd class="kbd-keycap">Win</kbd><kbd class="kbd-keycap">Shift</kbd><kbd class="kbd-keycap">S</kbd> <span class="hint-or">/</span> <kbd class="kbd-keycap">PrtSc</kbd>',
    'hints.paste': 'Paste into selected slot',
    'hints.globalSearch': 'Global search focus',
    'hints.saveRun': 'Save run',
    'hints.markBuy': 'Mark / mark purchased',
    'hints.markBuyKeys': '<kbd class="kbd-keycap">RMB</kbd> <span class="hint-or">/</span> <kbd class="kbd-keycap">2&times;LMB</kbd>',
    'common.close': 'Close',
    'common.cancel': 'Cancel',
    'common.confirm': 'Confirm',
    'common.apply': 'Apply',
    'common.restore': 'Restore',
    'common.delete': 'Delete',
    'common.clear': 'Clear',
    'common.upload': 'Upload',
    'common.download': 'Download',
    'common.back': 'Back',
    'common.load': 'Load',
    'common.refresh': 'Refresh',
    'common.or': 'or',
    'common.souls': 'Souls',
    'common.soulsLower': 'souls',
    'common.unknown': 'Unknown',
    'addCard.title': 'ADD NEW CARD',
    'addCard.tabLabel': 'Tracker section:',
    'addCard.tabMerchants': 'Merchants',
    'addCard.tabBosses': 'Bosses (Arenas)',
    'addCard.tabLocations': 'Locations',
    'addCard.nameLabel': 'Name (Merchant / Arena / Location):',
    'addCard.namePlaceholder': 'e.g.: Straid of Olaphis',
    'addCard.locationLabel': 'Location / Description:',
    'addCard.locationPlaceholder': 'e.g.: Lost Bastille, upper cell',
    'addCard.submit': 'Create Card',
    'addCard.defaultLocation': 'Drangleic',
    'addCard.toastAdded': '✨ New card added: {name}',
    'help.title': 'Guide',
    'help.badge': 'USER GUIDE',
    'help.introTitle': 'How to set up auto-fill and use the tracker',
    'help.introSub': 'Choose your preferred workflow — automatic randomizer integration or manual screenshots:',
    'help.tabAuto': 'Auto-fill',
    'help.tabAutoBadge': 'Recommended',
    'help.tabManual': 'Manual Mode (Screenshots)',
    'help.stepAuto1.title': 'Enable "Write cheatsheet" in the Randomizer',
    'help.stepAuto1.text': 'Before randomizing a seed, make sure the Write cheatsheet option is checked in the randomizer.',
    'help.stepAuto1.alt': 'Enabling the Write cheatsheet checkbox in DS2 Randomizer',
    'help.stepAuto1.note': '<span class="note-icon">📝</span> Without <strong>Write cheatsheet</strong> enabled, the randomizer will not generate the cheatsheet text files required for auto-fill.',
    'help.stepAuto2.title': 'Connect the Cheatsheets and Param Folders',
    'help.stepAuto2.text': 'Open Settings and point the tracker to the cheatsheets and Param folders inside your randomizer directory.',
    'help.stepAuto2.note': '<span class="note-icon">📂</span> As shown in the video above, pick both folders once — after that, new generations will be detected automatically.',
    'help.stepAuto3.title': 'Click "Auto-fill" to See Inventory',
    'help.stepAuto3.text': 'Once the generation is loaded, click the Auto-fill button on any merchant, boss, or location card — the tracker will immediately reveal its randomized inventory, boss, or pickups.',
    'help.stepAuto3.demoCaption': 'Auto-fill buttons on tracker cards:',
    'help.stepAuto3.btnShop': 'Auto-fill shop',
    'help.stepAuto3.btnBoss': 'Identify boss',
    'help.stepAuto3.btnLoc': 'Show items',
    'help.stepAuto3.note': '<span class="note-icon">✨</span> Double-click any item to mark it collected/purchased, right-click to highlight in gold, or <strong>hold RMB</strong> on a location item to flag it for a Bonfire Ascetic. <strong>Hold LMB</strong> on items, NPC gifts, or boss drops for details &amp; source hints; <strong>hold RMB</strong> on sidebar tabs for quick filters, or <strong>hold LMB</strong> on the search bar for category filtering. Use the <strong>Search</strong> tab to locate any item across the entire seed.',
    'help.step1.title': 'Game Windowed Mode',
    'help.step1.text': 'Switch the game to Windowed mode in its graphics settings.',
    'help.step1.alt': 'Enabling Windowed mode in game graphics settings',
    'help.step1.note': '<span class="note-icon">💡</span> In Exclusive Fullscreen mode you cannot capture a screen region or quickly <span class="kbd-badge">Alt + Tab</span> between the game and the tracker.',
    'help.step2.title': 'Capture Shop Region',
    'help.step2.text': 'Take a region screenshot with <span class="kbd-badge">Win + Shift + S</span> or <span class="kbd-badge">PrtSc</span> and select the active merchant inventory area.',
    'help.step2.alt': 'Selecting the active merchant inventory region',
    'help.step2.note': '<span class="note-icon">🎯</span> Capture just the item grid — the screenshot scales cleanly so item icons and prices stay crisp inside the card.',
    'help.step3.title': 'Paste Screenshot into Tracker',
    'help.step3.text': 'Select a screenshot slot and paste with <span class="kbd-badge">Ctrl + V</span>.',
    'help.step3.demoCaption': 'Example of an active slot (waiting for clipboard image):',
    'help.step3.slotTitle': 'Screenshot Slot',
    'help.step3.slotHint': 'Slot active: press <span class="kbd-badge">Ctrl + V</span> to paste',
    'help.step3.waitingBadge': '<span class="instruction-slot-dot"></span>WAITING FOR PASTE',
    'help.step3.note': '<span class="note-icon">🔥</span> Click an empty slot on the desired card once (it will glow gold) and press <span class="kbd-badge">Ctrl + V</span>. Drag & Drop is also supported.',
    'help.step4.title': 'Add Tags for Instant Search',
    'help.step4.text': 'Add tags for quick filtering across merchants and locations.',
    'help.step4.demoCaption': 'Sample item tags for quick card labeling:',
    'help.step4.tag1': 'Ring',
    'help.step4.tag2': 'Weapon',
    'help.step4.tag3': 'Spell',
    'help.step4.tag4': 'Titanite',
    'help.step4.tag5': 'Soul',
    'help.step4.note': '<span class="note-icon">⚡</span> Click <span class="tag-demo-plus">+</span> below the slots on a card to pick a preset tag or type your own. Then filter any merchant or location right from the top search bar!',
    'help.tips': '<strong>Good to know:</strong> Click any saved screenshot on a card to inspect it fullscreen with mouse-wheel zoom. To reopen this guide anytime, click the book icon (<strong style="color:var(--gold-bright);">Guide</strong>) in the sidebar.',
    'help.showHotkeys': 'Show Hotkeys',
    'settings.title': 'Settings',
    'settings.sectionRandomizer': 'Randomizer',
    'settings.sectionInterface': 'Interface & Display',
    'settings.statusConnected': 'Connected',
    'settings.statusSetup': 'Setup required',
    'settings.statusError': 'Check folders',
    'settings.rzHeading': 'Randomizer Integration',
    'settings.chooseFolder': 'Choose folder…',
    'settings.sheetsLabel': 'Cheatsheets',
    'settings.paramsLabel': 'Game Parameters',
    'settings.latestGen': 'Latest detected generation',
    'settings.seedsHeading': 'Manual seeds',
    'settings.seedItems': 'Item seed',
    'settings.seedEnemies': 'Enemy seed',
    'settings.seedPlaceholder': 'Seed…',
    'settings.startGen': 'New Run with Generation',
    'settings.importCurrent': 'Import into Current Run',
    'settings.displayMode': 'Inventory mode',
    'settings.displayModeDesc': 'Hide or show full spoiler diagnostics',
    'settings.shopScale': 'Shop icon size',
    'settings.shopScaleDesc': 'Tile size inside merchant grids',
    'settings.diagnostics': 'Diagnostics & backups',
    'settings.rescan': 'Check folders',
    'settings.archives': 'Saved archives',
    'settings.restoreArchive': 'Restore Run',
    'settings.backupJson': 'Download Run JSON',
    'settings.language': 'Language',
    'settings.languageDesc': 'Interface and Dark Souls 2 entity names',
    'settings.languageAria': 'Application language',
    'settings.langEn': 'English',
    'settings.langRu': 'Русский',
    'settings.toastLangChanged': 'Language switched to English',
    'settings.uiScaleLabel': 'Interface scale',
    'settings.scaleDefault': '150% (Default)',
    'settings.resetScaleHint': 'Reset scale: <span class="kbd-btn">Ctrl</span> <span class="kbd-plus">+</span> <span class="kbd-btn kbd-btn-zero">0</span>',
    'settings.toastScale': '✨ UI scale: {pct}%',
    'settings.toastScaleReset': 'Scale reset to 150% (Ctrl + 0)',
    'loadRun.title': 'Load Run',
    'loadRun.savesHeading': 'Saved runs in saves/ folder:',
    'loadRun.searching': 'Scanning saved runs...',
    'loadRun.emptyFolder': 'No saved runs in saves/ yet. Click "Save" to create one.',
    'loadRun.dropzoneText': 'Drag a <strong>.json</strong> file here or click to browse',
    'loadRun.chooseFile': 'Choose File from Disk',
    'loadRun.fetchError': 'Failed to load saved runs list.',
    'loadRun.confirmTitle': 'LOAD RUN',
    'loadRun.confirmMessage': 'Load this run?',
    'loadRun.confirmDetails': 'File: {name}\nUnsaved tags, statuses, and screenshots will be replaced with this run.',
    'loadRun.confirmFileMessage': 'Load run from file?',
    'loadRun.confirmFileDetails': 'File: {name}\nAll current tags, statuses, and screenshots will be replaced with the selected file.',
    'loadRun.toastLoading': '⏳ Loading saved run and screenshots...',
    'loadRun.toastLoadingFile': '⏳ Loading run data...',
    'loadRun.toastLoaded': '✨ Run loaded: {name}',
    'loadRun.toastLoadedFile': '✨ Run loaded from "{name}"',
    'loadRun.toastError': '❌ Load error: {error}',
    'loadRun.toastReadError': '❌ File read error: {error}',
    'loadRun.invalidFormat': 'invalid file format',
    'loadRun.readFailed': 'failed to read file',
    'saveRun.confirmTitle': 'SAVE RUN',
    'saveRun.confirmMessage': 'Are you sure you want to save your run?',
    'saveRun.confirmDetails': 'All tags, screenshots, statuses, and seeds will be saved to the app saves/ folder.',
    'saveRun.confirmBtn': 'Yes, save',
    'saveRun.toastSaving': '💾 Saving run...',
    'saveRun.toastSavedServer': '✅ Run saved to {path}!',
    'saveRun.toastSavedFile': '💾 Run saved as {name}!',
    'saveRun.toastError': '❌ Failed to save run: {error}',
    'newRun.confirmTitle': 'NEW RUN',
    'newRun.confirmGenMessage': 'Start a new run with the new generation?',
    'newRun.confirmGenDetails': 'All statuses, tags, notes, screenshots, and opened shops will be reset, and the new items and enemies files will be loaded.',
    'newRun.confirmGenBtn': 'Start with New Generation',
    'newRun.confirmResetMessage': 'Are you sure you want to reset the current run?',
    'newRun.confirmResetDetails': 'All statuses, tags, notes, screenshots, and opened shops will be reset. Use "Save" first if you want to keep current progress.',
    'newRun.confirmResetBtn': 'Yes, reset all',
    'newRun.toastStartedFresh': 'New run started with latest generation.',
    'newRun.toastResetWithGen': 'Progress reset. Current generation kept for auto-fill.',
    'newRun.toastReset': 'Progress reset. New run is ready.',
    'newRun.toastGenImported': 'Generation imported. New run is ready.',
    'newRun.toastError': 'Error: {error}',
    'demo.confirmTitle': 'RESTORE DEMO',
    'demo.confirmMessage': 'Restore default demo data?',
    'demo.confirmDetails': 'All manual screenshots and edits will be reset.',
    'demo.toastRestored': '✨ Demo data restored!',
    'demo.toastExported': '💾 Backup JSON exported!',
    'demo.toastImported': '📦 Data imported successfully!',
    'confirm.defaultTitle': 'CONFIRMATION',
    'confirm.defaultMessage': 'Are you sure?',
    'rz.previewRestore': 'Show all entries',
    'rz.busyLabel': 'Generation import',
    'rz.busyText': 'Loading generation files…',
    'rz.desktopOnly': 'Folder selection is only available in the desktop version of the tracker.',
    'rz.chooseFolderPrompt': 'Select folder: {label}',
    'rz.missingFiles': 'Missing {files}',
    'rz.filesReady': 'Files ready',
    'rz.noUnambiguousPair': 'No unambiguous latest items and enemies pair found',
    'rz.latestSetupHint': 'Select Cheatsheets and Game Parameters folders above',
    'rz.seedNotFound': 'not found',
    'rz.filesChangedMidRead': 'Files changed while reading. Please wait for the generator to finish.',
    'rz.alreadyImported': 'This generation has already been imported. No new run found.',
    'rz.importedToCurrent': 'Generation loaded into current run',
    'rz.backupBeforeUpdate': 'Pre-update tracker backup',
    'rz.restoreConfirmTitle': 'Restore Run',
    'rz.restoreConfirmMessage': 'Restore the selected archived run?',
    'rz.restoreConfirmDetails': 'Current progress will be replaced with data from the selected backup.',
    'rz.restoreSuccess': 'Archived run restored',
    'rz.restoreFailed': 'Failed to restore archive',
    'rz.noGeneration': 'No generation imported',
    'rz.untrustedNote': 'File provenance or consistency unverified. Prices are hidden.',
    'rz.needGenShop': 'To auto-fill shops, you need a run with randomizer data. Check the Cheatsheets and Game Parameters folders, then click "Import into Current Run" or "New Run with Generation".',
    'rz.needGenBoss': 'To identify bosses, you need a run with randomizer data. Check the Cheatsheets and Game Parameters folders, then click "Import into Current Run" or "New Run with Generation".',
    'rz.needGenLocation': 'To display location items, you need a run with randomizer data. Check the Cheatsheets and Game Parameters folders, then click "Import into Current Run" or "New Run with Generation".',
    'rz.noMerchantEntries': 'No entries found for this merchant in the current generation.',
    'rz.noBosspitEntry': 'No entry found for this boss arena in the current generation.',
    'rz.noLocationEntries': 'No items found for this location in the current generation.',
    'rz.genReport': 'Shop entries: {entries} · Priced: {priced} · With icons: {icons} · Ambiguous: {issues}\nBoss arenas: {bosses} · World pickups: {locations}\nValidation: {method} · {ms} ms',
    'rz.tooltipOutdated': 'New generation detected ({date} {time}). Click "New Run" to update.',
    'rz.tooltipCurrent': 'Active run generation from {date} {time}. Click to check for new files.',
    'rz.tooltipLatest': 'Latest detected generation from {date} {time}. Click to check for new files.',
    'rz.tooltipIdle': 'Click to check for a new items/enemies generation',
    'rz.toastOutdated': 'New generation found! Click "New Run" to update.',
    'rz.toastUpToDate': 'Up to date — no newer generation files found.',
    'rz.spoonerTrade': 'trade ({soul})',
    'rz.spoonerBuy': 'purchase',
    'rz.spoilerIssueLine': '{issue} (line {line}, {original}; Row ID {rowId})',
    'rz.spoilerNoIcon': 'missing icon {id}',
    'rz.openShopFailed': 'Failed to open merchant shop',
    'rz.openLocFailed': 'Failed to load location items',
    'worker.paramReadError': 'Invalid DS2S {type} format',
    'worker.paramdexUnavailable': 'Paramdex file unavailable: {name}',
    'worker.paramHashMismatch': 'PARAM files do not match this cheatsheet. Generate a new seed or verify the Game Parameters folder.',
    'worker.paramSourceConflict': 'Source conflict: ShopLineupParam matches another known generation while the items file changed',
    'worker.sheetParamConflict': 'Cheatsheet and PARAM conflict: {conflicts} slot mismatches, unparsed lines: {diagnostics}',
    'worker.insufficientProof': 'Insufficient generation confirmation by timestamps and modified shop slots. New run not created.',
    'worker.unknownArena': 'Unknown arena entry: {line}',
    'worker.incompleteSheet': 'Incomplete cheatsheet or missing seed',
    'worker.validationKnown': 'Saved SHA-256 and shop slots',
    'worker.validationTimestamps': 'Timestamps and shop slots',
    'worker.issueMultipleSlots': 'Multiple slots',
    'worker.issueUnmatchedSlot': 'Slot not matched',
    'worker.issueDuplicateSlot': 'Duplicate slot binding',
    'worker.unknownEnemy': 'Unknown enemy',
    'worker.eliteEnemy': 'Elite enemy (randomizer)',
    'tierlist.header': 'Tier List Highlight',
    'tierlist.none': 'None',
    'tierlist.toastActive': '★ Tier list: {label}',
    'tierlist.toastDisabled': 'Tier list highlight disabled',
    'tierlist.inTierlistAria': 'In tier list',
    'tierlist.favLabel': '★ Tier list favorite: {label}',
    'stats.cards': 'Cards',
    'stats.screens': 'Screens',
    'filter.all': 'All',
    'filter.open': 'Opened',
    'filter.closed': 'Closed',
    'filter.badgeOpen': 'Opened ×',
    'filter.badgeClosed': 'Closed ×',
    'cat.noneInLocations': 'none in opened locations',
    'cat.noneInShops': 'none in auto-filled shops',
    'cat.merchantSingular': '{n} merchant',
    'cat.merchantPlural': '{n} merchants',
    'cat.locationSingular': '{n} location',
    'cat.locationPlural': '{n} locations',
    'empty.countOf': '{filtered} of {total}',
    'empty.catLocTitle': 'No locations with this category',
    'empty.catShopTitle': 'No merchants with this category',
    'empty.catLocDesc': 'No opened locations contain "{cat}" yet.',
    'empty.catShopDesc': 'No filled shops contain "{cat}" yet.',
    'empty.resetFilter': 'Reset Filter',
    'empty.openTitle': 'No opened cards',
    'empty.closedTitle': 'No closed cards',
    'empty.openDesc': 'No cards have been opened in this section yet.',
    'empty.closedDesc': 'All cards in this section are already opened.',
    'empty.showAll': 'Show All',
    'empty.searchTitle': 'Nothing found',
    'empty.searchDesc': 'No matches for "{query}" in the current tab.',
    'empty.resetSearch': 'Reset Search',
    'card.foundMerchant': 'Merchant discovered (has shop data or screenshot)',
    'card.notFoundMerchant': 'Merchant not found (paste a screenshot or auto-fill shop)',
    'card.foundLocation': 'Bonfire lit / looted (screenshot added)',
    'card.notFoundLocation': 'Unexplored (add a screenshot to this card)',
    'card.statusFound': 'Found',
    'card.statusGift': 'Gift',
    'card.statusImportant': 'Important',
    'card.statusDefeated': 'Defeated',
    'card.statusAscetic': 'Bonfire Ascetic',
    'card.statusImportantDrop': 'Key Drop',
    'card.statusAsh': 'Bonfire Lit',
    'card.statusExplored': 'Explored',
    'card.statusImportantLoot': 'Key Loot',
    'card.bosspitUnexplored': 'Boss arena unexplored',
    'card.unknownCategory': 'Unknown',
    'card.spawnedBossSingle': 'Spawned boss:',
    'card.spawnedBossMulti': 'Spawned boss · {idx} of {total}:',
    'card.screenshotAlt': 'Screenshot',
    'card.fullSize': 'Full Size',
    'card.loadingScreenshot': 'Loading screenshot...',
    'card.addScreenshot': 'Add Screenshot',
    'card.selectSlotHint': 'Click a slot and press <span class="kbd-badge">Ctrl + V</span>',
    'card.viewShopAria': 'View shop',
    'card.noImage': 'No image',
    'card.roleMerchant': 'Merchant',
    'card.roleBossArena': 'Boss Arena',
    'card.roleLocation': 'Location',
    'card.covenantFmt': '{covenant} Covenant',
    'card.locItemsMode': 'Location Items',
    'card.merchantShopMode': 'Merchant Inventory',
    'card.assemblyModeTag': 'Screenshot Assembly Mode',
    'card.preview': 'Preview',
    'card.previewAssembly': 'Preview Assembly',
    'card.downloadPng': 'Download PNG',
    'card.addTabTitle': 'Add shop tab',
    'card.addTabSub': 'Capture a region (<span class="kbd-badge">Win + Shift + S</span>) and press <span class="kbd-badge">Ctrl + V</span>',
    'card.autoFillShop': 'Auto-fill shop',
    'card.toSlots': 'Regular Slots',
    'card.toAssemblyMode': 'Screenshot Assembly',
    'card.backToBoss': 'Return to Boss',
    'card.markBosspitExplored': 'Identify Spawned Boss',
    'card.showAllItems': 'Show All Items',
    'card.deleteScreenTitle': 'DELETE SCREENSHOT',
    'card.deleteScreenMsg': 'Delete this screenshot?',
    'card.deleteScreenDetails': 'Screenshot will be removed from "{label}".',
    'card.toastScreenDeleted': 'Screenshot deleted',
    'card.toastSlotDeleted': 'Slot deleted',
    'card.toastToSlots': 'Switched to regular slots',
    'card.toastAssemblyOn': 'Screenshot assembly mode enabled',
    'card.toastReturnToShop': 'Returned to merchant inventory',
    'card.fullShopTitle': 'Full Shop',
    'card.locListEmpty': 'Item list is empty',
    'card.shopEmpty': 'Shop inventory is empty',
    'card.locSaved': 'Location items image saved',
    'card.shopSaved': 'Shop image saved',
    'card.clearLocTitle': 'CLEAR ITEMS',
    'card.clearShopTitle': 'CLEAR INVENTORY',
    'card.clearLocMsg': 'Clear the loaded item list for this location?',
    'card.clearShopMsg': 'Clear the auto-filled inventory for this merchant?',
    'card.clearLocDetails': 'You can reload the items anytime with "Show All Items".',
    'card.clearShopDetails': 'You can refill the shop anytime with "Auto-fill shop".',
    'card.toastLocCleared': 'Location items cleared',
    'card.toastShopCleared': 'Inventory cleared',
    'card.assemblyEmpty': 'Assembly is empty — add at least one screenshot',
    'card.clearAssemblyTitle': 'CLEAR ASSEMBLY',
    'card.clearAssemblyMsg': 'Delete all screenshots in this shop assembly?',
    'card.clearAssemblyDetails': 'All added tiers and tabs will be removed.',
    'card.toastAssemblyCleared': 'Assembly cleared',
    'card.toastRemovedFromAssembly': 'Removed screenshot from assembly',
    'popover.giftCondLabel': 'Unlock condition:',
    'popover.giftQuestRewards': 'Quest rewards',
    'popover.giftSingle': 'Gift',
    'popover.giftNotFound': 'No gift data found in this generation',
    'popover.giftNeedGen': 'Import a generation to view gift items',
    'popover.bossDropsPanelLabel': 'Boss Drops',
    'popover.bossDropsPopoverLabel': 'Arena Drops:',
    'popover.dropNotFound': 'No drop data found in this generation',
    'popover.dropNeedGen': 'Import a generation to view boss drops',
    'popover.dropNeedGenArena': 'Import a generation to view arena drops',
    'popover.locWhere': 'Location:',
    'popover.locNoDesc': 'Exact location not specified in cheatsheet',
    'popover.locOriginal': 'Originally here:',
    'popover.locCollectedNote': 'Marked as collected (double-click LMB to undo)',
    'shop.collected': 'Collected',
    'shop.purchased': 'Purchased',
    'shop.tradePrefix': 'Trade: ',
    'shop.collectedZero': 'Collected (quantity: 0)',
    'shop.doubleClickReturnLoc': 'Double-click LMB — return to location list',
    'shop.purchasedZero': 'Purchased (quantity: 0)',
    'shop.doubleClickReturnShop': 'Double-click LMB — return to shop',
    'shop.markedImportantLoc': 'Marked as important (RMB — unmark)',
    'shop.markedAsceticLoc': 'Bonfire Ascetic target (Hold RMB / RMB — toggle)',
    'shop.placePrefix': 'Location: ',
    'shop.qtyPrefix': 'Quantity: ',
    'shop.markedBuyShop': 'Marked to buy (RMB — unmark)',
    'shop.requiresPrefix': 'Requires: ',
    'shop.surcharge': 'Extra cost: {price} souls{free}',
    'shop.freeFirstTrade': ' (first trade free)',
    'shop.noSurcharge': 'No extra soul cost',
    'shop.soulsPrefix': 'Souls: ',
    'shop.tradeFallbackSoul': 'Boss Soul',
    'codex.noGenCount': 'No generation',
    'codex.unavailableTitle': 'Global Item Search unavailable',
    'codex.unavailableDesc': 'Import your randomizer generation files to search exact locations of every item across merchants, world pickups, and bosses.',
    'codex.openSettings': 'Open Generation Settings',
    'codex.itemsCountShort': '{n} items',
    'codex.heroTitle': 'Where to find an item?',
    'codex.heroSub': 'Search across all merchants, locations, bosses, and NPCs in this generation ({items} unique items · {places} placements)',
    'codex.inputPlaceholder': 'Enter item name (e.g. Fragrant Branch, Forgotten Key, Estus...)',
    'codex.clearTitle': 'Clear',
    'codex.clearAria': 'Clear item search',
    'codex.suggestionsAria': 'Item suggestions',
    'codex.noMatches': 'Nothing found for "{q}" in this generation',
    'codex.tierFavTitle': 'Tier list favorite',
    'codex.badgeMerchants': 'Merchants: {n}',
    'codex.badgeLocations': 'Locations: {n}',
    'codex.badgeBosses': 'Bosses: {n}',
    'codex.badgeOther': 'NPC/Event: {n}',
    'codex.badgeEnemies': 'Enemies: {n}',
    'codex.showingFirst': 'Showing first {shown} of {total} matches — narrow your search',
    'codex.shelfTitle': 'Frequently searched:',
    'codex.shelfHint': 'Pick an item below or start typing a name',
    'codex.totalInGen': 'Total in generation: {total} ({places} {placeWord})',
    'codex.placeSingular': 'spot',
    'codex.placePlural': 'spots',
    'codex.summaryMerchants': 'At merchants: {n}',
    'codex.summaryLocations': 'In world: {n}',
    'codex.summaryBosses': 'From bosses: {n}',
    'codex.summaryNpcs': 'From NPCs: {n}',
    'codex.summaryCovenants': 'Covenants: {n}',
    'codex.summaryEvents': 'Events: {n}',
    'codex.backToShelf': 'All Key Items',
    'codex.grpMerchants': 'Merchants',
    'codex.grpLocations': 'World Locations',
    'codex.grpBosses': 'Boss Drops',
    'codex.grpOther': 'NPC Gifts, Covenants & Events',
    'codex.grpEnemies': 'Enemy Drops',
    'codex.enemyDropDesc': 'Random drop from enemy',
    'codex.originalLabel': 'Original:',
    'codex.statusDefeated': 'Defeated',
    'codex.statusMarked': 'Marked ★',
    'codex.soulsAmount': '{n} souls',
    'codex.priceHidden': 'Price hidden',
    'codex.spawnedBossPrefix': 'Spawned boss: {name}',
    'codex.jumpMerchant': 'Show at merchant →',
    'codex.jumpLocation': 'Show in location →',
    'codex.jumpBoss': 'Go to boss →',
    'tagPicker.placeholder': 'Custom tag or search...',
    'tagPicker.empty': 'No matching tags',
    'tagPicker.createCustom': 'Create tag: <strong>"{text}"</strong>',
    'bossPicker.titleDefault': 'Select spawned boss',
    'bossPicker.titleArena': 'Who spawned at: {name}',
    'bossPicker.searchPlaceholder': 'Search boss (Fume Knight, Pursuer, Sinner...)',
    'bossPicker.resetUnexplored': 'Mark as Unexplored',
    'bossPicker.selectedBadge': '&#10003; In Arena',
    'lightbox.titleDefault': 'SCREENSHOT',
    'lightbox.imgAlt': 'Dark Souls 2 Screenshot',
    'lightbox.hint': '&#128070; Mouse wheel: zoom &bull; Hold LMB: pan &bull; Esc: close',
    'lightbox.clearAssemblyMsg': 'Clear the entire assembly for this shop?',
    'paste.slotActiveHint': 'Slot selected: press <span class="kbd-badge">Ctrl + V</span> to paste (or <span class="kbd-badge">Esc</span> to cancel)',
    'paste.assemblyActiveHint': 'Assembly mode active: press <span class="kbd-badge">Ctrl + V</span> to append below (or <span class="kbd-badge">Esc</span> to cancel)',
    'paste.assemblyIdleHint': 'Click here to arm paste or drag & drop files',
    'paste.cardFallback': 'Card',
    'paste.addedToAssembly': 'Screenshot added to assembly: {name}',
    'paste.savedToSlot': 'Screenshot saved to: {name}',
    'paste.processError': '❌ Image processing failed',
    'paste.droppedToSlot': 'Screenshot added: {name}',
    'paste.uploadError': 'Failed to load image',
    'paste.addedManyToAssembly': 'Added {count} screenshots to assembly ({name})',
    'paste.slotLoaded': 'Screenshot loaded',
    'paste.slotUploadError': 'File upload error',
    'storage.slotSaveError': 'Failed to save screenshot {key}',
    'storage.assemblySaveError': 'Failed to save assembly block {key}',
    'storage.invalidSaveFormat': 'Invalid save file format',
    'storage.missingSaveSections': 'Required data sections are missing from save file',
    'storage.serverReadError': 'Failed to read file from server',
    'storage.slotDefault': 'Slot {n}',
    'storage.tabDefault': 'Tab {n}'
  },
  ru: {
    'app.title': "BigHat's RandomTracker",
    'app.metaDesc': 'Десктопный трекер товаров торговцев, наград боссов и локаций для Dark Souls 2 Scholar of the First Sin Randomizer со скриншотами через Ctrl+V и тегами.',
    'nav.globalAria': 'Глобальная навигация',
    'nav.sectionsAria': 'Разделы трекера',
    'nav.brandAria': 'BigHat DS2 Tracker',
    'nav.merchants': 'Торговцы',
    'nav.bosses': 'Боссы',
    'nav.locations': 'Локации',
    'nav.items': 'Поиск',
    'nav.filterMenuAria': 'Сортировка раздела',
    'nav.hotkeysTooltip': 'Горячие клавиши',
    'nav.hotkeysAria': 'Горячие клавиши и подсказки',
    'nav.helpTooltip': 'Инструкция',
    'nav.helpAria': 'Справка и инструкция',
    'toolbar.trackerFallback': 'Трекер',
    'toolbar.searchPlaceholder': 'Поиск по имени или тегу...',
    'toolbar.resetCatAria': 'Сбросить фильтр категории',
    'toolbar.catMenuAria': 'Фильтр по категории товаров',
    'toolbar.tierlistAria': 'Тирлист',
    'toolbar.tierlistActiveAria': 'Тирлист: {label}',
    'toolbar.tierlistNoneAria': 'Тирлист (Нет)',
    'toolbar.tierlistMenuAria': 'Выбор тирлиста',
    'toolbar.save': 'Сохранить',
    'toolbar.load': 'Загрузить',
    'toolbar.newRun': 'Новый забег',
    'toolbar.settingsAria': 'Настройки приложения',
    'hints.regionAria': 'Быстрые подсказки и горячие клавиши',
    'hints.title': 'Горячие клавиши и захват',
    'hints.capture': 'Скриншот области (в оконном режиме)',
    'hints.captureKeys': '<kbd class="kbd-keycap">Win</kbd><kbd class="kbd-keycap">Shift</kbd><kbd class="kbd-keycap">S</kbd> <span class="hint-or">/</span> <kbd class="kbd-keycap">PrtSc</kbd>',
    'hints.paste': 'Вставить в выбранный слот',
    'hints.globalSearch': 'Глобальный поиск',
    'hints.saveRun': 'Сохранить забег',
    'hints.markBuy': 'Пометить / выкупить предмет',
    'hints.markBuyKeys': '<kbd class="kbd-keycap">ПКМ</kbd> <span class="hint-or">/</span> <kbd class="kbd-keycap">2&times;ЛКМ</kbd>',
    'common.close': 'Закрыть',
    'common.cancel': 'Отмена',
    'common.confirm': 'Подтвердить',
    'common.apply': 'Применить',
    'common.restore': 'Восстановить',
    'common.delete': 'Удалить',
    'common.clear': 'Очистить',
    'common.upload': 'Загрузить',
    'common.download': 'Скачать',
    'common.back': 'Назад',
    'common.load': 'Загрузить',
    'common.refresh': 'Обновить',
    'common.or': 'или',
    'common.souls': 'Душ',
    'common.soulsLower': 'душ',
    'common.unknown': 'Неизвестно',
    'addCard.title': 'ДОБАВИТЬ НОВУЮ КАРТОЧКУ',
    'addCard.tabLabel': 'Раздел трекера:',
    'addCard.tabMerchants': 'Торговцы',
    'addCard.tabBosses': 'Боссы (Арены)',
    'addCard.tabLocations': 'Локации',
    'addCard.nameLabel': 'Название (Торговец / Арена / Локация):',
    'addCard.namePlaceholder': 'например: Стрейд из Олафиса',
    'addCard.locationLabel': 'Местоположение / Описание:',
    'addCard.locationPlaceholder': 'например: Забытая Крепость, верхняя камера',
    'addCard.submit': 'Создать карточку',
    'addCard.defaultLocation': 'Дранглик',
    'addCard.toastAdded': '✨ Добавлена новая карточка: {name}',
    'help.title': 'Инструкция',
    'help.badge': 'РУКОВОДСТВО ПОЛЬЗОВАТЕЛЯ',
    'help.introTitle': 'Настройка автозаполнения и работа с трекером',
    'help.introSub': 'Выберите удобный способ работы — автоматическое заполнение из рандомайзера или ручные скриншоты:',
    'help.tabAuto': 'Автозаполнение',
    'help.tabAutoBadge': 'Рекомендуется',
    'help.tabManual': 'Ручной режим (Скриншоты)',
    'help.stepAuto1.title': 'Включите «Write cheatsheet» в рандомайзере',
    'help.stepAuto1.text': 'Перед генерацией сида обязательно отметьте галочку Write cheatsheet в настройках рандомайзера.',
    'help.stepAuto1.alt': 'Включение опции Write cheatsheet в настройках рандомайзера',
    'help.stepAuto1.note': '<span class="note-icon">📝</span> Если не включить настройку <strong>Write cheatsheet</strong>, рандомайзер не создаст текстовые файлы генерации, и автозаполнение работать не будет.',
    'help.stepAuto2.title': 'Укажите папки Cheatsheets и Param в настройках',
    'help.stepAuto2.text': 'Откройте настройки трекера и выберите папки cheatsheets и Param внутри каталога с рандомайзером.',
    'help.stepAuto2.note': '<span class="note-icon">📂</span> На видео показано, как найти и выбрать нужные папки — достаточно сделать это один раз, дальше новые генерации подхватываются автоматически.',
    'help.stepAuto3.title': 'Нажмите кнопку автозаполнения',
    'help.stepAuto3.text': 'После импорта генерации нажмите кнопку автозаполнения на карточке торговца, босса или локации — и вы сразу увидите весь ассортимент, замену босса или предметы.',
    'help.stepAuto3.demoCaption': 'Кнопки автозаполнения на карточках:',
    'help.stepAuto3.btnShop': 'Заполнить ассортимент',
    'help.stepAuto3.btnBoss': 'Узнать босса',
    'help.stepAuto3.btnLoc': 'Показать предметы',
    'help.stepAuto3.note': '<span class="note-icon">✨</span> Двойной клик по предмету отмечает его собранным/купленным, ПКМ подсвечивает золотом, а <strong>зажатие ПКМ</strong> на предмете в Локациях ставит метку под Уголь Вражды («Жаждет угли»). <strong>Зажатие ЛКМ</strong> на предмете, подарке NPC или дропе босса показывает источник и условия; <strong>зажатие ПКМ</strong> на вкладках слева открывает быстрые фильтры, а <strong>зажатие ЛКМ</strong> в поиске — фильтр категорий. Во вкладке <strong>Поиск</strong> можно найти любой предмет по всему сиду.',
    'help.step1.title': 'Оконный режим игры',
    'help.step1.text': 'Переведите игру в оконный режим, через настройки графики.',
    'help.step1.alt': 'Включение оконного режима в настройках графики игры',
    'help.step1.note': '<span class="note-icon">💡</span> В полноэкранном режиме вы не сможете делать скриншоты с выделением области, а так же быстро переключаться <span class="kbd-badge">Alt + Tab</span> между игрой и трекером.',
    'help.step2.title': 'Захват области магазина',
    'help.step2.text': 'Сделайте скриншот комбинацией <span class="kbd-badge">Win + Shift + S</span>, либо же <span class="kbd-badge">prt sc</span> и выделите активную область магазина с предметами.',
    'help.step2.alt': 'Выделение активной области магазина с предметами',
    'help.step2.note': '<span class="note-icon">🎯</span> Выделяйте именно сетку товаров - скриншот аккуратно масштабируется и будет четко читаться в карточке торговца.',
    'help.step3.title': 'Вставка скриншота в трекер',
    'help.step3.text': 'Активируйте слот для скриншотов и вставьте комбинацией <span class="kbd-badge">Ctrl + V</span>.',
    'help.step3.demoCaption': 'Наглядный пример выбранного слота (ожидает вставку изображения):',
    'help.step3.slotTitle': 'Слот для скриншота',
    'help.step3.slotHint': 'Слот активен: нажмите <span class="kbd-badge">Ctrl + V</span> для вставки',
    'help.step3.waitingBadge': '<span class="instruction-slot-dot"></span>ОЖИДАЕТ ВСТАВКИ',
    'help.step3.note': '<span class="note-icon">🔥</span> Достаточно один раз кликнуть по пустому слоту нужной карточки (он загорится тлеющим свечением) и нажать <span class="kbd-badge">Ctrl + V</span>. Также поддерживается перетаскивание картинок (Drag & Drop).',
    'help.step4.title': 'Добавление тегов для быстрого поиска',
    'help.step4.text': 'Добавьте теги для удобного поиска.',
    'help.step4.demoCaption': 'Примеры категорий предметов для быстрого присвоения карточкам:',
    'help.step4.tag1': 'Кольцо',
    'help.step4.tag2': 'Оружие',
    'help.step4.tag3': 'Спелл',
    'help.step4.tag4': 'Титанит',
    'help.step4.tag5': 'Душа',
    'help.step4.note': '<span class="note-icon">⚡</span> Нажмите <span class="tag-demo-plus">+</span> под скриншотами в карточке и выберите нужный тег из списка либо введите свой. В дальнейшем нужный торговец или локация мгновенно фильтруется через поиск в шапке!',
    'help.tips': '<strong>Полезно знать:</strong> Нажмите на любой сохраненный скриншот в карточке, чтобы открыть его в полноэкранном режиме с зумом колесиком мыши. Чтобы снова открыть эту инструкцию в любой момент — нажмите иконку книги (<strong style="color:var(--gold-bright);">Инструкция</strong>) в левой панели.',
    'help.showHotkeys': 'Показать быстрые клавиши',
    'settings.title': 'Настройки',
    'settings.sectionRandomizer': 'Рандомайзер',
    'settings.sectionInterface': 'Интерфейс и отображение',
    'settings.statusConnected': 'Подключено',
    'settings.statusSetup': 'Нужна настройка',
    'settings.statusError': 'Проверьте папки',
    'settings.rzHeading': 'Интеграция с рандомайзером',
    'settings.chooseFolder': 'Выбрать папку…',
    'settings.sheetsLabel': 'Cheatsheets',
    'settings.paramsLabel': 'Параметры игры',
    'settings.latestGen': 'Последняя обнаруженная генерация',
    'settings.seedsHeading': 'Сиды забега',
    'settings.seedItems': 'Сид предметов',
    'settings.seedEnemies': 'Сид врагов',
    'settings.seedPlaceholder': 'Сид…',
    'settings.startGen': 'Новый забег с генерацией',
    'settings.importCurrent': 'Импортировать в текущий забег',
    'settings.displayMode': 'Режим витрины',
    'settings.displayModeDesc': 'Скрывать или показывать спойлер-отчёт',
    'settings.shopScale': 'Размер иконок витрины',
    'settings.shopScaleDesc': 'Размер слотов в сетке торговцев',
    'settings.diagnostics': 'Диагностика и резервные копии',
    'settings.rescan': 'Проверить папки',
    'settings.archives': 'Сохранённый прогресс',
    'settings.restoreArchive': 'Восстановить забег',
    'settings.backupJson': 'Скачать забег JSON',
    'settings.language': 'Язык',
    'settings.languageDesc': 'Язык интерфейса и названий из игры',
    'settings.languageAria': 'Язык приложения',
    'settings.langEn': 'English',
    'settings.langRu': 'Русский',
    'settings.toastLangChanged': 'Язык изменён на русский',
    'settings.uiScaleLabel': 'Масштаб интерфейса',
    'settings.scaleDefault': '150% (По умолчанию)',
    'settings.resetScaleHint': 'Сброс масштаба: <span class="kbd-btn">Ctrl</span> <span class="kbd-plus">+</span> <span class="kbd-btn kbd-btn-zero">0</span>',
    'settings.toastScale': '✨ Масштаб интерфейса: {pct}%',
    'settings.toastScaleReset': 'Масштаб сброшен на 150% (Ctrl + 0)',
    'loadRun.title': 'Загрузить забег',
    'loadRun.savesHeading': 'Сохранённые забеги в папке saves/:',
    'loadRun.searching': 'Поиск сохранённых забегов...',
    'loadRun.emptyFolder': 'В папке saves/ пока нет сохранённых забегов. Нажмите «Сохранить», чтобы создать файл.',
    'loadRun.dropzoneText': 'Перетащите файл <strong>.json</strong> сюда или нажмите для выбора',
    'loadRun.chooseFile': 'Выбрать файл с диска',
    'loadRun.fetchError': 'Не удалось загрузить список сохранённых забегов.',
    'loadRun.confirmTitle': 'ЗАГРУЗКА ЗАБЕГА',
    'loadRun.confirmMessage': 'Загрузить этот забег?',
    'loadRun.confirmDetails': 'Файл: {name}\nТекущие несохранённые теги и скриншоты будут заменены данными из этого забега.',
    'loadRun.confirmFileMessage': 'Загрузить забег из файла?',
    'loadRun.confirmFileDetails': 'Файл: {name}\nВсе текущие теги, статусы и скриншоты будут заменены данными из выбранного файла.',
    'loadRun.toastLoading': '⏳ Загрузка сохранённого забега и скриншотов...',
    'loadRun.toastLoadingFile': '⏳ Загрузка данных забега...',
    'loadRun.toastLoaded': '✨ Забег успешно загружен: {name}!',
    'loadRun.toastLoadedFile': '✨ Забег успешно загружен из "{name}"!',
    'loadRun.toastError': '❌ Ошибка загрузки: {error}',
    'loadRun.toastReadError': '❌ Ошибка чтения файла: {error}',
    'loadRun.invalidFormat': 'некорректный формат файла',
    'loadRun.readFailed': 'не удалось прочитать файл',
    'saveRun.confirmTitle': 'СОХРАНЕНИЕ ЗАБЕГА',
    'saveRun.confirmMessage': 'Вы уверены, что хотите сохранить ваш забег?',
    'saveRun.confirmDetails': 'Все прописанные теги, скриншоты, статусы и сиды будут сохранены в папку saves/ внутри приложения.',
    'saveRun.confirmBtn': 'Да, сохранить',
    'saveRun.toastSaving': '💾 Сохранение забега...',
    'saveRun.toastSavedServer': '✅ Забег успешно сохранён в {path}!',
    'saveRun.toastSavedFile': '💾 Забег сохранён как {name}!',
    'saveRun.toastError': '❌ Ошибка при сохранении забега: {error}',
    'newRun.confirmTitle': 'НОВЫЙ ЗАБЕГ',
    'newRun.confirmGenMessage': 'Начать новый забег с новой генерацией?',
    'newRun.confirmGenDetails': 'Все статусы, теги, заметки, скриншоты и открытые магазины будут сброшены, а в трекер загрузятся новые файлы items и enemies.',
    'newRun.confirmGenBtn': 'Начать с новой генерацией',
    'newRun.confirmResetMessage': 'Вы уверены, что хотите сбросить текущий забег?',
    'newRun.confirmResetDetails': 'Все статусы, теги, заметки, скриншоты и открытые магазины будут сброшены. Если текущий прогресс нужен — сохраните его заранее кнопкой «Сохранить».',
    'newRun.confirmResetBtn': 'Да, сбросить всё',
    'newRun.toastStartedFresh': 'Новый забег начат с актуальной генерацией.',
    'newRun.toastResetWithGen': 'Прогресс сброшен. Текущая генерация оставлена для автозаполнения.',
    'newRun.toastReset': 'Прогресс сброшен. Новый забег готов.',
    'newRun.toastGenImported': 'Генерация импортирована. Новый забег готов.',
    'newRun.toastError': 'Ошибка: {error}',
    'demo.confirmTitle': 'ВОССТАНОВЛЕНИЕ ДЕМО',
    'demo.confirmMessage': 'Восстановить исходные демо-данные?',
    'demo.confirmDetails': 'Все добавленные вручную скриншоты и изменения будут сброшены.',
    'demo.toastRestored': '✨ Демо-данные успешно восстановлены!',
    'demo.toastExported': '💾 Бэкап рандомайзера экспортирован!',
    'demo.toastImported': '📦 Данные рандомайзера успешно импортированы!',
    'confirm.defaultTitle': 'ПОДТВЕРЖДЕНИЕ',
    'confirm.defaultMessage': 'Вы уверены?',
    'rz.previewRestore': 'Показать все позиции',
    'rz.busyLabel': 'Импорт генерации',
    'rz.busyText': 'Загрузка файлов генерации…',
    'rz.desktopOnly': 'Выбор папок доступен в настольной версии трекера',
    'rz.chooseFolderPrompt': 'Выберите папку {label}',
    'rz.missingFiles': 'Отсутствуют {files}',
    'rz.filesReady': 'Файлы доступны',
    'rz.noUnambiguousPair': 'Нет однозначной последней пары items и enemies',
    'rz.latestSetupHint': 'Выберите папки Cheatsheets и «Параметры игры» выше',
    'rz.seedNotFound': 'не найден',
    'rz.filesChangedMidRead': 'Файлы изменились во время чтения. Дождитесь завершения генерации.',
    'rz.alreadyImported': 'Эта генерация уже импортирована. Нового забега нет.',
    'rz.importedToCurrent': 'Генерация загружена в текущий забег',
    'rz.backupBeforeUpdate': 'Копия до обновления трекера',
    'rz.restoreConfirmTitle': 'Восстановление забега',
    'rz.restoreConfirmMessage': 'Восстановить выбранный архивный забег?',
    'rz.restoreConfirmDetails': 'Текущий прогресс будет заменён данными из выбранной резервной копии.',
    'rz.restoreSuccess': 'Архивный забег восстановлен',
    'rz.restoreFailed': 'Не удалось восстановить архив',
    'rz.noGeneration': 'Генерация не импортирована',
    'rz.untrustedNote': 'Происхождение или согласованность файлов не подтверждены. Цены скрыты.',
    'rz.needGenShop': 'Для автозаполнения нужен забег с данными рандомайзера. Проверьте папки Cheatsheets и Param, затем нажмите «Импортировать в текущий забег» или «Новый забег с генерацией».',
    'rz.needGenBoss': 'Для определения босса нужен забег с данными рандомайзера. Проверьте папки Cheatsheets и Param, затем нажмите «Импортировать в текущий забег» или «Новый забег с генерацией».',
    'rz.needGenLocation': 'Для отображения предметов локации нужен забег с данными рандомайзера. Проверьте папки Cheatsheets и Param, затем нажмите «Импортировать в текущий забег» или «Новый забег с генерацией».',
    'rz.noMerchantEntries': 'В этой генерации для торговца нет позиций.',
    'rz.noBosspitEntry': 'В текущей генерации не найдена запись для этого босспита.',
    'rz.noLocationEntries': 'В этой генерации для локации не найдено предметов.',
    'rz.genReport': 'Магазинных позиций: {entries} · Цен: {priced} · С иконкой: {icons} · Неоднозначных: {issues}\nАрен: {bosses} · Находок по локациям: {locations}\nПроверка: {method} · {ms} мс',
    'rz.tooltipOutdated': 'Найдена новая генерация ({date} {time}). Нажмите «Новый забег», чтобы обновить таблицы.',
    'rz.tooltipCurrent': 'Генерация активного забега от {date} {time}. Нажмите для проверки новых файлов.',
    'rz.tooltipLatest': 'Последняя найденная генерация от {date} {time}. Нажмите для проверки новых файлов.',
    'rz.tooltipIdle': 'Нажмите, чтобы проверить наличие новой генерации items и enemies',
    'rz.toastOutdated': 'Найдена новая генерация! Нажмите «Новый забег», чтобы обновить таблицы.',
    'rz.toastUpToDate': 'Данные актуальны — новых файлов генерации не найдено.',
    'rz.spoonerTrade': 'обмен ({soul})',
    'rz.spoonerBuy': 'покупка',
    'rz.spoilerIssueLine': '{issue} (строка {line}, {original}; Row ID {rowId})',
    'rz.spoilerNoIcon': 'нет иконки {id}',
    'rz.openShopFailed': 'Не удалось открыть магазин торговца',
    'rz.openLocFailed': 'Не удалось загрузить предметы локации',
    'worker.paramReadError': 'Некорректный формат DS2S {type}',
    'worker.paramdexUnavailable': 'Файл Paramdex недоступен: {name}',
    'worker.paramHashMismatch': 'Файлы PARAM не совпадают с этим cheatsheet. Сгенерируйте новый забег или проверьте папку «Параметры игры».',
    'worker.paramSourceConflict': 'Конфликт источников: ShopLineupParam совпадает с другой известной генерацией, а items-файл изменился',
    'worker.sheetParamConflict': 'Конфликт Cheatsheet и PARAM: {conflicts} несовпадений слотов, строк неизвестного формата: {diagnostics}',
    'worker.insufficientProof': 'Недостаточно подтверждений общей генерации по времени и изменённым магазинным слотам. Новый забег не создан.',
    'worker.unknownArena': 'Неизвестная запись арены: {line}',
    'worker.incompleteSheet': 'Неполный Cheatsheet или отсутствует seed',
    'worker.validationKnown': 'Сохранённые SHA-256 и магазинные слоты',
    'worker.validationTimestamps': 'Время записи и магазинные слоты',
    'worker.issueMultipleSlots': 'Несколько слотов',
    'worker.issueUnmatchedSlot': 'Слот не сопоставлен',
    'worker.issueDuplicateSlot': 'Повторная привязка к слоту',
    'worker.unknownEnemy': 'Неизвестный враг',
    'worker.eliteEnemy': 'Элитный враг (рандомайзер)',
    'tierlist.header': 'Подсветка тирлиста',
    'tierlist.none': 'Нет',
    'tierlist.toastActive': '★ Тирлист: {label}',
    'tierlist.toastDisabled': 'Подсветка тирлиста отключена',
    'tierlist.inTierlistAria': 'В тир-листе',
    'tierlist.favLabel': '★ Фаворит тирлиста: {label}',
    'stats.cards': 'Карточек',
    'stats.screens': 'Скринов',
    'filter.all': 'Все',
    'filter.open': 'Открытые',
    'filter.closed': 'Закрытые',
    'filter.badgeOpen': 'Открытые ×',
    'filter.badgeClosed': 'Закрытые ×',
    'cat.noneInLocations': 'нет в открытых локациях',
    'cat.noneInShops': 'нет в открытых магазинах',
    'empty.countOf': '{filtered} из {total}',
    'empty.catLocTitle': 'Нет локаций с этой категорией',
    'empty.catShopTitle': 'Нет торговцев с этой категорией',
    'empty.catLocDesc': 'В открытых локациях пока нет категории «{cat}».',
    'empty.catShopDesc': 'В заполненных магазинах пока нет категории «{cat}».',
    'empty.resetFilter': 'Сбросить фильтр',
    'empty.openTitle': 'Нет открытых карточек',
    'empty.closedTitle': 'Нет закрытых карточек',
    'empty.openDesc': 'В этом разделе пока нет ни одной открытой карточки.',
    'empty.closedDesc': 'Все карточки в этом разделе уже открыты.',
    'empty.showAll': 'Показать все',
    'empty.searchTitle': 'Ничего не найдено',
    'empty.searchDesc': 'По запросу «{query}» в текущей вкладке ничего нет.',
    'empty.resetSearch': 'Сбросить поиск',
    'card.foundMerchant': 'Торговец найден (есть данные или скриншот)',
    'card.notFoundMerchant': 'Торговец не найден (загрузите скриншот или заполните ассортимент)',
    'card.foundLocation': 'Жаждет угли (скриншот загружен)',
    'card.notFoundLocation': 'Жаждет угли (загрузите скриншот в карточку)',
    'card.statusFound': 'Найден',
    'card.statusGift': 'Подарок',
    'card.statusImportant': 'Важный',
    'card.statusDefeated': 'Повержен',
    'card.statusAscetic': 'Уголь Вражды',
    'card.statusImportantDrop': 'Важный дроп',
    'card.statusAsh': 'Жаждет угли',
    'card.statusExplored': 'Исследовано',
    'card.statusImportantLoot': 'Важный лут',
    'card.bosspitUnexplored': 'Босспит не исследован',
    'card.unknownCategory': 'Неизвестно',
    'card.spawnedBossSingle': 'Заспавнившийся босс:',
    'card.spawnedBossMulti': 'Заспавнившийся босс · {idx} из {total}:',
    'card.screenshotAlt': 'Скриншот',
    'card.fullSize': 'Полный размер',
    'card.loadingScreenshot': 'Загрузка скриншота...',
    'card.addScreenshot': 'Добавить скриншот',
    'card.selectSlotHint': 'Выберите слот и нажмите <span class="kbd-badge">Ctrl + V</span>',
    'card.viewShopAria': 'Просмотр магазина',
    'card.noImage': 'Изображение отсутствует',
    'card.roleMerchant': 'Торговец',
    'card.roleBossArena': 'Арена босса',
    'card.roleLocation': 'Локация',
    'card.covenantFmt': 'Ковенант «{covenant}»',
    'card.locItemsMode': 'Предметы в локации',
    'card.merchantShopMode': 'Ассортимент торговца',
    'card.assemblyModeTag': 'Режим сборки скриншота',
    'card.preview': 'Просмотр',
    'card.previewAssembly': 'Просмотр сборки',
    'card.downloadPng': 'Скачать PNG',
    'card.addTabTitle': 'Добавить вкладку магазина',
    'card.addTabSub': 'Скопируйте область (<span class="kbd-badge">Win + Shift + S</span>) и нажмите <span class="kbd-badge">Ctrl + V</span>',
    'card.autoFillShop': 'Автоматически заполнить ассортимент',
    'card.toSlots': 'В обычные слоты',
    'card.toAssemblyMode': 'В режим сборки скриншота',
    'card.backToBoss': 'Вернуться к боссу',
    'card.markBosspitExplored': 'Отметить босспит исследованным',
    'card.showAllItems': 'Отобразить все предметы',
    'card.deleteScreenTitle': 'УДАЛЕНИЕ СКРИНШОТА',
    'card.deleteScreenMsg': 'Удалить этот скриншот?',
    'card.deleteScreenDetails': 'Скриншот будет удалён из слота «{label}».',
    'card.toastScreenDeleted': 'Скриншот удалён',
    'card.toastSlotDeleted': 'Слот удалён',
    'card.toastToSlots': 'Переключено в обычные слоты',
    'card.toastAssemblyOn': 'Включен режим сборки скриншота',
    'card.toastReturnToShop': 'Возврат к ассортименту торговца',
    'card.fullShopTitle': 'Полный магазин',
    'card.locListEmpty': 'Список предметов пуст',
    'card.shopEmpty': 'Ассортимент пуст',
    'card.locSaved': 'Скриншот предметов сохранён',
    'card.shopSaved': 'Скриншот магазина сохранён',
    'card.clearLocTitle': 'ОЧИСТКА ПРЕДМЕТОВ',
    'card.clearShopTitle': 'ОЧИСТКА АССОРТИМЕНТА',
    'card.clearLocMsg': 'Вы уверены, что хотите очистить загруженный список предметов локации?',
    'card.clearShopMsg': 'Вы уверены, что хотите очистить автозаполненный ассортимент торговца?',
    'card.clearLocDetails': 'Предметы снова можно будет загрузить кнопкой «Отобразить все предметы».',
    'card.clearShopDetails': 'Магазин снова можно будет заполнить кнопкой автозаполнения.',
    'card.toastLocCleared': 'Список предметов очищен',
    'card.toastShopCleared': 'Ассортимент очищен',
    'card.assemblyEmpty': 'Сборка пуста - добавьте хотя бы один скриншот',
    'card.clearAssemblyTitle': 'ОЧИСТКА СБОРКИ',
    'card.clearAssemblyMsg': 'Вы уверены, что хотите удалить все скриншоты в сборке магазина?',
    'card.clearAssemblyDetails': 'Все добавленные уровни и вкладки будут удалены.',
    'card.toastAssemblyCleared': 'Сборка очищена',
    'card.toastRemovedFromAssembly': 'Скриншот удалён из сборки',
    'popover.giftCondLabel': 'Условие получения:',
    'popover.giftQuestRewards': 'Награды за квесты',
    'popover.giftSingle': 'Подарок',
    'popover.giftNotFound': 'Данные о подарке не найдены в этой генерации',
    'popover.giftNeedGen': 'Импортируйте генерацию, чтобы увидеть предметы',
    'popover.bossDropsPanelLabel': 'Дроп с босса',
    'popover.bossDropsPopoverLabel': 'Дроп с босспита:',
    'popover.dropNotFound': 'Данные о дропе не найдены в этой генерации',
    'popover.dropNeedGen': 'Импортируйте генерацию, чтобы увидеть дроп с босса',
    'popover.dropNeedGenArena': 'Импортируйте генерацию, чтобы увидеть дроп с босспита',
    'popover.locWhere': 'Где лежит:',
    'popover.locNoDesc': 'Точное описание не указано в читшите',
    'popover.locOriginal': 'В оригинале на этом месте:',
    'popover.locCollectedNote': 'Отмечено как собранное (двойной клик ЛКМ — вернуть)',
    'shop.collected': 'Собрано',
    'shop.purchased': 'Выкуплено',
    'shop.tradePrefix': 'Обмен: ',
    'shop.collectedZero': 'Собрано (количество: 0)',
    'shop.doubleClickReturnLoc': 'Двойной клик ЛКМ — вернуть в список локации',
    'shop.purchasedZero': 'Выкуплено (количество: 0)',
    'shop.doubleClickReturnShop': 'Двойной клик ЛКМ — вернуть в ассортимент',
    'shop.markedImportantLoc': 'Отмечено как важное (ПКМ — снять)',
    'shop.markedAsceticLoc': 'Под уголь вражды (ПКМ — снять)',
    'shop.placePrefix': 'Место: ',
    'shop.qtyPrefix': 'Количество: ',
    'shop.markedBuyShop': 'Отмечено для покупки (ПКМ — снять)',
    'shop.requiresPrefix': 'Требуется: ',
    'shop.surcharge': 'Доплата: {price} душ{free}',
    'shop.freeFirstTrade': ' (первый обмен — бесплатно)',
    'shop.noSurcharge': 'Без доплаты',
    'shop.soulsPrefix': 'Души: ',
    'shop.tradeFallbackSoul': 'Душа босса',
    'codex.noGenCount': 'Нет генерации',
    'codex.unavailableTitle': 'Глобальный поиск предметов недоступен',
    'codex.unavailableDesc': 'Чтобы искать точное расположение предметов по всем торговцам, локациям и боссам, импортируйте файлы генерации рандомайзера.',
    'codex.openSettings': 'Открыть настройки генерации',
    'codex.itemsCountShort': '{n} предм.',
    'codex.heroTitle': 'Где найти нужный предмет?',
    'codex.heroSub': 'Поиск по всем торговцам, локациям, боссам и NPC текущей генерации ({items} уник. предметов · {places} мест)',
    'codex.inputPlaceholder': 'Введите название предмета (например: Ароматная ветвь, Забытый ключ, Кольцо Клоранти...)',
    'codex.clearTitle': 'Очистить',
    'codex.clearAria': 'Очистить поиск предметов',
    'codex.suggestionsAria': 'Подсказки предметов',
    'codex.noMatches': 'В текущей генерации ничего не найдено по «{q}»',
    'codex.tierFavTitle': 'Фаворит тирлиста',
    'codex.badgeMerchants': 'Торговцы: {n}',
    'codex.badgeLocations': 'Локации: {n}',
    'codex.badgeBosses': 'Боссы: {n}',
    'codex.badgeOther': 'NPC/Соб.: {n}',
    'codex.badgeEnemies': 'Враги: {n}',
    'codex.showingFirst': 'Показаны первые {shown} из {total} совпадений — уточните запрос',
    'codex.shelfTitle': 'Часто ищут:',
    'codex.shelfHint': 'Выберите предмет ниже или начните вводить название',
    'codex.totalInGen': 'Всего в генерации: {total} ({places} {placeWord})',
    'codex.summaryMerchants': 'У торговцев: {n}',
    'codex.summaryLocations': 'В локациях: {n}',
    'codex.summaryBosses': 'С боссов: {n}',
    'codex.summaryNpcs': 'От NPC: {n}',
    'codex.summaryCovenants': 'Ковенанты: {n}',
    'codex.summaryEvents': 'События: {n}',
    'codex.backToShelf': 'К списку ключевых',
    'codex.grpMerchants': 'У торговцев',
    'codex.grpLocations': 'В локациях мира',
    'codex.grpBosses': 'Дроп с боссов',
    'codex.grpOther': 'Подарки NPC, ковенанты и события',
    'codex.grpEnemies': 'Дроп с врагов',
    'codex.enemyDropDesc': 'Случайный дроп с врага',
    'codex.originalLabel': 'В оригинале:',
    'codex.statusDefeated': 'Побеждён',
    'codex.statusMarked': 'Отмечено ★',
    'codex.soulsAmount': '{n} душ',
    'codex.priceHidden': 'Цена скрыта',
    'codex.spawnedBossPrefix': 'Заспавнившийся босс: {name}',
    'codex.jumpMerchant': 'Показать у торговца →',
    'codex.jumpLocation': 'Показать в локации →',
    'codex.jumpBoss': 'Перейти к боссу →',
    'tagPicker.placeholder': 'Свой тег или поиск...',
    'tagPicker.empty': 'Нет подходящих тегов',
    'tagPicker.createCustom': 'Создать тег: <strong>«{text}»</strong>',
    'bossPicker.titleDefault': 'Выберите заспавнившегося босса',
    'bossPicker.titleArena': 'Кто заспавнился: {name}',
    'bossPicker.searchPlaceholder': 'Поиск босса (Дымный, Преследователь, Грешница...)',
    'bossPicker.resetUnexplored': 'Оставить не исследованной',
    'bossPicker.selectedBadge': '&#10003; На арене',
    'lightbox.titleDefault': 'СКРИНШОТ',
    'lightbox.imgAlt': 'Скриншот Dark Souls 2',
    'lightbox.hint': '&#128070; Колесо мыши: масштаб &bull; Зажмите ЛКМ: перетаскивание &bull; Esc: закрыть',
    'lightbox.clearAssemblyMsg': 'Очистить всю сборку этого магазина?',
    'paste.slotActiveHint': 'Слот выбран: нажмите <span class="kbd-badge">Ctrl + V</span> для вставки (или <span class="kbd-badge">Esc</span> для отмены)',
    'paste.assemblyActiveHint': 'Режим сборки активен: нажмите <span class="kbd-badge">Ctrl + V</span> для добавления скриншота ниже (или <span class="kbd-badge">Esc</span> для отмены)',
    'paste.assemblyIdleHint': 'Нажмите сюда для активации вставки или перетащите файл',
    'paste.cardFallback': 'Карточка',
    'paste.addedToAssembly': 'Скриншот добавлен в сборку: {name}',
    'paste.savedToSlot': 'Скриншот сохранён в: {name}',
    'paste.processError': '❌ Ошибка обработки изображения',
    'paste.droppedToSlot': 'Скриншот добавлен: {name}',
    'paste.uploadError': 'Ошибка при загрузке изображения',
    'paste.addedManyToAssembly': 'Добавлено в сборку: {count} скриншотов ({name})',
    'paste.slotLoaded': 'Скриншот загружен',
    'paste.slotUploadError': 'Ошибка загрузки файла',
    'storage.slotSaveError': 'Не удалось сохранить скриншот {key}',
    'storage.assemblySaveError': 'Не удалось сохранить блок сборки {key}',
    'storage.invalidSaveFormat': 'Некорректный формат файла сохранения',
    'storage.missingSaveSections': 'В файле сохранения отсутствуют необходимые разделы данных',
    'storage.serverReadError': 'Ошибка чтения файла с сервера',
    'storage.slotDefault': 'Слот {n}',
    'storage.tabDefault': 'Вкладка {n}'
  }
};

export function t(key, params = {}) {
  const langTable = DICT[currentLang] || DICT.en;
  let str = langTable[key] ?? DICT.en[key] ?? key;
  for (const [k, v] of Object.entries(params)) {
    str = str.replaceAll(`{${k}}`, String(v ?? ''));
  }
  return str;
}

export function pluralizeRuPlaces(n) {
  if (n === 1) return 'место';
  if (n < 5) return 'места';
  return 'мест';
}

export function pluralizeCategoryCount(count, tab) {
  if (isRu()) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (tab === 'locations') {
      if (count <= 0) return t('cat.noneInLocations');
      if (mod10 === 1 && mod100 !== 11) return `${count} локация`;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} локации`;
      return `${count} локаций`;
    }
    if (count <= 0) return t('cat.noneInShops');
    if (mod10 === 1 && mod100 !== 11) return `${count} торговец`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} торговца`;
    return `${count} торговцев`;
  }
  if (tab === 'locations') {
    if (count <= 0) return t('cat.noneInLocations');
    return count === 1 ? t('cat.locationSingular', { n: count }) : t('cat.locationPlural', { n: count });
  }
  if (count <= 0) return t('cat.noneInShops');
  return count === 1 ? t('cat.merchantSingular', { n: count }) : t('cat.merchantPlural', { n: count });
}

export function applyStaticTranslations(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return;

  if (root === document && document.documentElement) {
    document.documentElement.lang = getLang();
    document.title = t('app.title');
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', t('app.metaDesc'));
  }

  root.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  root.querySelectorAll('[data-i18n-html]').forEach(el => {
    const key = el.getAttribute('data-i18n-html');
    if (key) el.innerHTML = t(key);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => {
    const key = el.getAttribute('data-i18n-aria');
    if (key) el.setAttribute('aria-label', t(key));
  });
  root.querySelectorAll('[data-i18n-tooltip]').forEach(el => {
    const key = el.getAttribute('data-i18n-tooltip');
    if (key) el.setAttribute('data-tooltip', t(key));
  });
  root.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key));
  });
  root.querySelectorAll('[data-i18n-alt]').forEach(el => {
    const key = el.getAttribute('data-i18n-alt');
    if (key) el.setAttribute('alt', t(key));
  });
}

export const MERCHANT_EN = {
  m_torgovets_brony_maglin: { name: 'Maughlin', fullName: 'Maughlin the Armourer', role: 'Armourer', location: 'Majula' },
  m_staraya_torgovka_melentiya: { name: 'Melentia', fullName: 'Merchant Hag Melentia', role: 'Merchant Hag', location: 'Forest of Fallen Giants' },
  m_torgovka_rudoy_hloenn: { name: 'Chloanne', fullName: 'Stone Trader Chloanne', role: 'Stone Trader', location: 'Earthen Peak' },
  m_agdeyn_khranitel_sklepa: { name: 'Agdayne', fullName: 'Grave Warden Agdayne', role: 'Grave Warden', location: 'Undead Crypt' },
  m_vozhd_vengarl: { name: 'Vengarl', fullName: 'Head of Vengarl', role: 'Head of Vengarl', location: 'Shaded Woods' },
  m_grandal_idushchiy_vo_tme: { name: 'Grandahl', fullName: 'Darkdiver Grandahl', role: 'Pilgrims of Dark Covenant', location: 'Drangleic Castle', covenant: 'Pilgrims of Dark' },
  m_kantsler_vellager: { name: 'Wellager', fullName: 'Chancellor Wellager', role: 'Chancellor', location: 'Drangleic Castle' },
  m_karkhillion_fold: { name: 'Carhillion', fullName: 'Carhillion of the Fold', role: 'Sorcery Merchant', location: "No-Man's Wharf" },
  m_korolevskiy_mag_navlaan: { name: 'Navlaan', fullName: 'Royal Sorcerer Navlaan', role: 'Royal Sorcerer', location: "Aldia's Keep" },
  m_kromvel_izbavitel: { name: 'Cromwell', fullName: 'Cromwell the Pardoner', role: 'Pardoner', location: 'Brightstone Cove Tseldora' },
  m_krysinyy_korol: { name: 'Rat King', fullName: 'The Rat King', role: 'Rat King Covenant', location: 'Grave of Saints', covenant: 'Rat King' },
  m_kuznets_lenigrast: { name: 'Lenigrast', fullName: 'Blacksmith Lenigrast', role: 'Blacksmith', location: 'Majula' },
  m_lestnichiy_gilligan: { name: 'Gilligan', fullName: 'Laddersmith Gilligan', role: 'Laddersmith', location: 'Earthen Peak' },
  m_lisiya_iz_lindelta: { name: 'Licia', fullName: 'Licia of Lindeldt', role: 'Miracle Merchant', location: "Heide's Tower of Flame" },
  m_magerold_iz_lanafir: { name: 'Magerold', fullName: 'Magerold of Lanafir', role: 'Merchant', location: 'Iron Keep' },
  m_makdaff_tverdaya_ruka: { name: 'McDuff', fullName: 'Steady Hand McDuff', role: 'Blacksmith', location: 'The Lost Bastille' },
  m_malyutka_gren: { name: 'Titchy Gren', fullName: 'Titchy Gren', role: 'Brotherhood of Blood Covenant', location: 'Undead Purgatory', covenant: 'Brotherhood of Blood' },
  m_milaya_shalkuar: { name: 'Shalquoir', fullName: 'Sweet Shalquoir', role: 'Merchant', location: 'Majula' },
  m_odinokiy_gavlan: { name: 'Gavlan', fullName: 'Lonesome Gavlan', role: 'Merchant', location: "No-Man's Wharf" },
  m_oruzheynik_ornifeks: { name: 'Ornifex', fullName: 'Weaponsmith Ornifex', role: 'Boss Weaponsmith', location: 'Brightstone Cove Tseldora' },
  m_rozabet_iz_melfii: { name: 'Rosabeth', fullName: 'Rosabeth of Melfia', role: 'Pyromancy Merchant', location: 'Majula' },
  m_siniy_strazh_targrey: { name: 'Targray', fullName: 'Blue Sentinel Targray', role: 'Blue Sentinels Covenant', location: 'Cathedral of Blue', covenant: 'Blue Sentinels' },
  m_streyd_iz_olafisa: { name: 'Straid', fullName: 'Straid of Olaphis', role: 'Boss Weaponsmith', location: 'The Lost Bastille' },
  m_felkin_izgoy: { name: 'Felkin', fullName: 'Felkin the Outcast', role: 'Hex Merchant', location: "Huntsman's Copse" }
};

export const BOSS_EN = {
  last_giant: { name: 'The Last Giant', location: 'Forest of Fallen Giants' },
  dragonrider: { name: 'Dragonrider', location: "Heide's Tower of Flame" },
  lost_sinner: { name: 'The Lost Sinner', location: 'The Lost Bastille' },
  scorpioness_najka: { name: 'Scorpioness Najka', location: 'Shaded Woods' },
  prowling_magus: { name: 'Prowling Magus', location: 'Brightstone Cove Tseldora' },
  freja: { name: 'Freja', location: 'Brightstone Cove Tseldora' },
  skeleton_lords: { name: 'Skeleton Lords', location: "Huntsman's Copse" },
  covetous_demon: { name: 'Covetous Demon', location: 'Earthen Peak' },
  mytha: { name: 'Mytha', location: 'Earthen Peak' },
  old_iron_king: { name: 'Old Iron King', location: 'Iron Keep' },
  rotten: { name: 'The Rotten', location: 'Black Gulch' },
  twin_dragonriders: { name: 'Twin Dragonriders', location: 'Drangleic Castle' },
  looking_glass_knight: { name: 'Looking Glass Knight', location: 'Drangleic Castle' },
  demon_of_song: { name: 'Demon of Song', location: 'Shrine of Amana' },
  velstadt: { name: 'Velstadt', location: 'Undead Crypt' },
  guardian_dragon: { name: 'Guardian Dragon', location: 'Dragon Shrine' },
  giant_lord: { name: 'Giant Lord', location: 'Memory of Jeigh' },
  throne_duo: { name: 'Defender & Watcher', location: 'Throne of Want' },
  nashandra: { name: 'Nashandra', location: 'Throne of Want' },
  pursuer: { name: 'The Pursuer', location: 'Forest of Fallen Giants' },
  old_dragonslayer: { name: 'Old Dragonslayer', location: "Heide's Tower of Flame" },
  flexile_sentry: { name: 'Flexile Sentry', location: "No-Man's Wharf" },
  ruin_sentinels: { name: 'Ruin Sentinels', location: 'The Lost Bastille' },
  belfry_gargoyles: { name: 'Belfry Gargoyles', location: 'The Lost Bastille' },
  chariot: { name: "Executioner's Chariot", location: 'Undead Purgatory' },
  royal_rat_authority: { name: 'Royal Rat Authority', location: 'Doors of Pharros' },
  royal_rat_vanguard: { name: 'Royal Rat Vanguard', location: 'Grave of Saints' },
  smelter_demon: { name: 'Smelter Demon', location: 'Iron Keep' },
  ancient_dragon: { name: 'Ancient Dragon', location: 'Dragon Shrine' },
  darklurker: { name: 'Darklurker', location: 'Dark Chasm of Old' },
  vendrik: { name: 'Vendrick', location: 'Undead Crypt' },
  aldia: { name: 'Aldia', location: 'Throne of Want' },
  gank_squad: { name: 'Graverobber Trio', location: 'Cave of the Dead' },
  elana: { name: 'Elana', location: "Dragon's Sanctum" },
  sinh: { name: 'Sinh the Dragon', location: "Dragon's Sanctum" },
  fume_knight: { name: 'Fume Knight', location: 'Brume Tower' },
  sir_alonne: { name: 'Sir Alonne', location: 'Memory of the Old Iron King' },
  blue_smelter_demon: { name: 'Aged Smelter Demon', location: 'Iron Passage' },
  aava: { name: 'Aava', location: 'Frozen Eleum Loyce' },
  lud_and_zallen: { name: 'Lud & Zallen', location: 'Frigid Outskirts' },
  burnt_ivory_king: { name: 'Burnt Ivory King', location: 'The Old Chaos' }
};

export const BOSS_RU_SHORT = {
  aldia: 'Алдия',
  burnt_ivory_king: 'Король Слоновой Кости',
  lud_and_zallen: 'Луд и Заллен',
  sinh: 'Дракон Син',
  gank_squad: 'Разорители гробниц',
  throne_duo: 'Защитник и Смотритель',
  velstadt: 'Вельстадт',
  prowling_magus: 'Странствующий маг',
  freja: 'Фрея',
  mytha: 'Королева Мита',
  royal_rat_authority: 'Командир крыс',
  royal_rat_vanguard: 'Крысиная гвардия',
  blue_smelter_demon: 'Синий Демон Плавильни',
  elana: 'Королева Элана',
  old_iron_king: 'Железный Король',
  twin_dragonriders: 'Драконьи всадники',
  aava: 'Аава'
};

export const CUSTOM_BOSS_NAME_RU = {
  'Луд и Заллен, питомцы короля': 'Луд и Заллен',
  'Луд, питомец короля': 'Луд',
  'Заллен, питомец короля': 'Заллен'
};

export const CUSTOM_BOSS_NAME_EN = {
  'Повелитель скелетов': 'Skeleton Lord',
  'Защитник трона': 'Throne Defender',
  'Смотритель трона': 'Throne Watcher',
  'Страж Руин': 'Ruin Sentinel',
  'Горгулья с башни': 'Belfry Gargoyle',
  'Луд и Заллен, питомцы короля': 'Lud & Zallen',
  'Луд, питомец короля': 'Lud',
  'Заллен, питомец короля': 'Zallen',
  'Босспит не исследован': 'Boss arena unexplored'
};

export const LOCATION_EN = {
  loc_mezhdumire: 'Things Betwixt',
  loc_madzhula: 'Majula',
  loc_les_pavshikh_gigantov: 'Forest of Fallen Giants',
  loc_ognennaia_bashnia_kheida: "Heide's Tower of Flame",
  loc_sobor_lazurnogo_puti: 'Cathedral of Blue',
  loc_bezliudnaia_pristan: "No-Man's Wharf",
  loc_zabytaia_krepost: 'The Lost Bastille',
  loc_bashnia_luny: 'Belfry Luna',
  loc_kholm_greshnikov: "Sinners' Rise",
  loc_temnolese: 'Shaded Woods',
  loc_istinnoe_temnolese: 'Shaded Ruins',
  loc_mogila_sviatykh: 'Grave of Saints',
  loc_pomoika: 'The Gutter',
  loc_chernaia_rasselina: 'Black Gulch',
  loc_roshcha_ohotnika: "Huntsman's Copse",
  loc_chistilishche_nezhiti: 'Undead Purgatory',
  loc_dolina_zhatvy: 'Harvest Valley',
  loc_zemlianoi_pik: 'Earthen Peak',
  loc_zheleznaia_tsitadel: 'Iron Keep',
  loc_bashnia_solntsa: 'Belfry Sol',
  loc_dveri_farrosa: 'Doors of Pharros',
  loc_bukhta_braitstoun_tselldora: 'Brightstone Cove Tseldora',
  loc_lichnye_palaty_lorda: "Lord's Private Chamber",
  loc_khram_zimy: 'Shrine of Winter',
  loc_zamok_dranglik: 'Drangleic Castle',
  loc_korolevskii_prokhod: "King's Passage",
  loc_khram_amany: 'Shrine of Amana',
  loc_sklep_nezhiti: 'Undead Crypt',
  loc_tsitadel_aldii: "Aldia's Keep",
  loc_gnezdo_drakona: 'Dragon Aerie',
  loc_khram_drakona: 'Dragon Shrine',
  loc_pamiat_vammara: 'Memory of Vammar',
  loc_pamiat_orro: 'Memory of Orro',
  loc_pamiat_dzheita: 'Memory of Jeigh',
  loc_shulva_sviashchennyi_gorod: 'Shulva, Sanctum City',
  loc_sviatilishche_drakona: "Dragon's Sanctum",
  loc_peshchera_mertvykh: 'Cave of the Dead',
  loc_mglistaia_bashnia: 'Brume Tower',
  loc_pamiat_starogo_zheleznogo_korolia: 'Memory of the Old Iron King',
  loc_zheleznyi_prokhod: 'Iron Passage',
  loc_ledianaia_eleum_lois: 'Frozen Eleum Loyce',
  loc_bolshoi_sobor: 'Grand Cathedral',
  loc_kholodnye_okrainy: 'Frigid Outskirts'
};

export const PRESET_TAG_EN = {
  Kolco: { name: 'Ring', hint: 'Buff or utility effect' },
  Kolco_na_uron: { name: 'Ring', hint: 'Damage boost' },
  Spell_na_uron: { name: 'Spell', hint: 'Offensive spell' },
  Spell_na_baff: { name: 'Spell', hint: 'Buff or healing spell' },
  bronyua: { name: 'Armor', hint: 'Heavy armor piece' },
  oruzhie: { name: 'Weapon', hint: 'Melee weapon' },
  oruzhie_dalnego: { name: 'Weapon', hint: 'Ranged weapon' },
  katalizator: { name: 'Catalyst', hint: 'For casting spells' },
  shiti: { name: 'Shield', hint: 'High resistances' },
  dusha: { name: 'Soul', hint: 'Boss / consumable soul' },
  obizhni_titanit: { name: 'Titanite', hint: 'Standard upgrade material' },
  merzaushi_titanit: { name: 'Twinkling', hint: 'For unique weapons' },
  kost_drakona: { name: 'Dragon Bone', hint: 'For boss weapons' },
  Ognennoe_seme4ko: { name: 'Fire Seed', hint: 'Upgrades Pyromancy Flame' },
  lifegeme: { name: 'Consumable', hint: 'Healing or buff item' },
  ugoldvrashdi: { name: 'Bonfire Ascetic', hint: 'Respawns bosses & loot' },
  kamen_zakalki: { name: 'Infusion', hint: 'Elemental infusion stone' },
  vetkabilogo: { name: 'Fragrant Branch', hint: 'Unpetrifies statues' },
  boepripazi: { name: 'Ammo', hint: 'Arrows and bolts' },
  obmen: { name: 'Trade', hint: 'Dyna & Tillo nest trade' },
  kluchevoui: { name: 'Key Item', hint: 'Main progression item' },
  ozkolok_estusa: { name: 'Estus Shard', hint: 'Increases Estus charges' },
  gor_oskolok: { name: 'Bone Dust', hint: 'Boosts Estus healing' },
  bronyua_legkauya: { name: 'Armor', hint: 'Light armor piece' },
  rashodnilk_nehil: { name: 'Consumable', hint: 'Offensive / status item' },
  silny_vrag: { name: 'Strong Foe', hint: 'Dangerous enemy' },
  poleznoe: { name: 'Useful', hint: 'Something noteworthy' }
};

export const SHOP_CATEGORY_EN = {
  weapons: 'Weapons & Shields',
  catalysts: 'Catalysts & Chimes',
  bows: 'Bows & Crossbows',
  armor: 'Armor',
  rings: 'Rings',
  ammo: 'Ammunition',
  consumables: 'Consumables',
  spells: 'Spells',
  stones: 'Upgrade Materials',
  keys: 'Key Items'
};

export const RESISTANCE_LABEL_EN = {
  magic: 'Magic',
  lightning: 'Lightning',
  fire: 'Fire',
  dark: 'Dark',
  slash: 'Slash',
  strike: 'Strike',
  thrust: 'Thrust',
  poison: 'Poison',
  bleed: 'Bleed'
};

const COVENANT_EN = {
  'Пилигримы Тьмы': 'Pilgrims of Dark',
  'Орден Крыс': 'Rat King',
  'Братство Крови': 'Brotherhood of Blood',
  'Синие Стражи': 'Blue Sentinels'
};

const TIERLIST_GROUP_EN = {
  creators: 'Creators',
  community: 'Community'
};

export function getShopCategoryLabel(catId, ruFallback = '') {
  if (isEn() && SHOP_CATEGORY_EN[catId]) return SHOP_CATEGORY_EN[catId];
  return ruFallback || SHOP_CATEGORY_EN[catId] || catId;
}

export function getResistanceLabel(key, ruFallback = '') {
  if (isEn() && RESISTANCE_LABEL_EN[key]) return RESISTANCE_LABEL_EN[key];
  return ruFallback || RESISTANCE_LABEL_EN[key] || key;
}

export function getTierlistGroupLabel(group) {
  if (!group) return '';
  if (isEn() && TIERLIST_GROUP_EN[group.id]) return TIERLIST_GROUP_EN[group.id];
  return group.label || group.id || '';
}

export function getBossDisplayName(bossObj) {
  if (!bossObj) return t('card.bosspitUnexplored');
  if (!isEn()) {
    if (bossObj.id === 'unknown') return 'Босспит не исследован';
    if (bossObj.customName) return CUSTOM_BOSS_NAME_RU[bossObj.customName] || bossObj.customName;
    if (bossObj.name && CUSTOM_BOSS_NAME_RU[bossObj.name]) return CUSTOM_BOSS_NAME_RU[bossObj.name];
    if (bossObj.id && BOSS_RU_SHORT[bossObj.id]) return BOSS_RU_SHORT[bossObj.id];
    return bossObj.name || 'Босспит не исследован';
  }
  if (bossObj.id === 'unknown') return 'Boss arena unexplored';
  if (bossObj.customName && CUSTOM_BOSS_NAME_EN[bossObj.customName]) {
    return CUSTOM_BOSS_NAME_EN[bossObj.customName];
  }
  if (bossObj.name && CUSTOM_BOSS_NAME_EN[bossObj.name]) {
    return CUSTOM_BOSS_NAME_EN[bossObj.name];
  }
  if (bossObj.id && BOSS_EN[bossObj.id]) {
    return BOSS_EN[bossObj.id].name;
  }
  return bossObj.name || 'Boss arena unexplored';
}

export function getBossDisplayCategory(bossObj) {
  if (!bossObj) return '';
  if (!isEn()) return bossObj.category || '';
  if (bossObj.category === 'Элитный враг (рандомайзер)') return t('worker.eliteEnemy');
  if (bossObj.category === 'Неизвестно') return t('card.unknownCategory');
  if (bossObj.id && BOSS_EN[bossObj.id]) return BOSS_EN[bossObj.id].location;
  return bossObj.category || '';
}

export function getCardDisplayName(card, tab) {
  if (!card) return '';
  if (!isEn()) return card.name || '';
  if (tab === 'merchants' && MERCHANT_EN[card.id]) {
    return MERCHANT_EN[card.id].name;
  }
  if (tab === 'bosses' && typeof card.id === 'string' && card.id.startsWith('b_')) {
    const bossId = card.id.slice(2);
    if (BOSS_EN[bossId]) return BOSS_EN[bossId].name;
  }
  if (tab === 'locations' && LOCATION_EN[card.id]) {
    return LOCATION_EN[card.id];
  }
  return card.name || '';
}

export function getCardDisplayRole(card, tab) {
  if (!card) return '';
  if (!isEn()) return card.role || '';
  if (tab === 'merchants' && MERCHANT_EN[card.id]) {
    return MERCHANT_EN[card.id].role;
  }
  return card.role || '';
}

export function getCardDisplayCovenant(card) {
  if (!card?.covenant) return '';
  if (!isEn()) return card.covenant;
  if (MERCHANT_EN[card.id]?.covenant) return MERCHANT_EN[card.id].covenant;
  return COVENANT_EN[card.covenant] || card.covenant;
}

export function getCardDisplayLocation(card, tab) {
  if (!card?.location) return '';
  if (!isEn()) return card.location;
  if (tab === 'merchants' && MERCHANT_EN[card.id]) {
    return MERCHANT_EN[card.id].location;
  }
  if (tab === 'bosses' && typeof card.id === 'string' && card.id.startsWith('b_')) {
    const bossId = card.id.slice(2);
    if (BOSS_EN[bossId]) return BOSS_EN[bossId].location;
  }
  if (card.location === 'Дранглик') return 'Drangleic';
  return card.location;
}

export function getCardSearchHaystack(card, tab) {
  const parts = [
    card.name,
    card.role,
    card.originalBossName,
    card.location,
    card.covenant,
    card.dlc
  ];
  if (tab === 'merchants' && MERCHANT_EN[card.id]) {
    const m = MERCHANT_EN[card.id];
    parts.push(m.name, m.fullName, m.role, m.location, m.covenant);
  }
  if (tab === 'bosses' && typeof card.id === 'string' && card.id.startsWith('b_')) {
    const bossId = card.id.slice(2);
    if (BOSS_EN[bossId]) parts.push(BOSS_EN[bossId].name, BOSS_EN[bossId].location);
  }
  if (tab === 'locations' && LOCATION_EN[card.id]) {
    parts.push(LOCATION_EN[card.id]);
  }
  return parts.filter(Boolean).join(' ');
}

export function getBossSearchText(bossObj) {
  if (!bossObj) return '';
  const parts = [bossObj.name, bossObj.customName, bossObj.category];
  if (bossObj.id && BOSS_RU_SHORT[bossObj.id]) {
    parts.push(BOSS_RU_SHORT[bossObj.id]);
  }
  if (bossObj.id && BOSS_EN[bossObj.id]) {
    parts.push(BOSS_EN[bossObj.id].name, BOSS_EN[bossObj.id].location);
  }
  if (bossObj.customName && CUSTOM_BOSS_NAME_RU[bossObj.customName]) {
    parts.push(CUSTOM_BOSS_NAME_RU[bossObj.customName]);
  }
  if (bossObj.name && CUSTOM_BOSS_NAME_RU[bossObj.name]) {
    parts.push(CUSTOM_BOSS_NAME_RU[bossObj.name]);
  }
  if (bossObj.customName && CUSTOM_BOSS_NAME_EN[bossObj.customName]) {
    parts.push(CUSTOM_BOSS_NAME_EN[bossObj.customName]);
  }
  if (bossObj.name && CUSTOM_BOSS_NAME_EN[bossObj.name]) {
    parts.push(CUSTOM_BOSS_NAME_EN[bossObj.name]);
  }
  return parts.filter(Boolean).join(' ');
}

export function getTagDisplay(tagObj) {
  if (!tagObj) return { name: '', hint: '', searchName: '', searchHint: '' };
  const enDef = tagObj.id ? PRESET_TAG_EN[tagObj.id] : null;
  const ruName = tagObj.name || '';
  const ruHint = tagObj.hint || '';
  const displayName = (isEn() && enDef) ? enDef.name : ruName;
  const displayHint = (isEn() && enDef) ? enDef.hint : ruHint;
  return {
    name: displayName,
    hint: displayHint,
    searchText: [ruName, ruHint, enDef?.name, enDef?.hint].filter(Boolean).join(' ')
  };
}

export function getSlotDisplayLabel(rawLabel) {
  const s = String(rawLabel || '').trim();
  if (!s) return t('card.screenshotAlt');
  if (isEn()) {
    const m = s.match(/^Слот\s+(\d+)$/i);
    if (m) return `Slot ${m[1]}`;
    const tMatch = s.match(/^Вкладка\s+(\d+)$/i);
    if (tMatch) return `Tab ${tMatch[1]}`;
  }
  return s;
}

/**
 * Translates Tauri Rust backend error strings into English when UI is set to English.
 */
export function localizeBackendError(rawMessage) {
  const msg = String(rawMessage || '');
  if (!isEn() || !msg) return msg;

  let m = msg.match(/^Папка недоступна:\s*(.+?)\.\s*Выберите новый путь в настройках\.\s*\((.+)\)$/);
  if (m) return `Folder unavailable: ${m[1]}. Choose a new path in Settings. (${m[2]})`;

  if (msg === 'Недопустимый файл генерации') return 'Invalid generation file';
  m = msg.match(/^Некорректный файл\s+(.+)$/);
  if (m) return `Invalid file ${m[1]}`;

  if (msg === 'Нативный выбор папки доступен в Windows-сборке') return 'Native folder picker is only available in the Windows build';
  if (msg === 'Некорректное имя файла сохранения') return 'Invalid save filename';
  if (msg === 'Недопустимый путь файла сохранения') return 'Invalid save file path';
  if (msg === 'Поддерживаются только файлы .json и .bighat') return 'Only .json and .bighat files are supported';
  if (msg === 'Указанный объект не является файлом') return 'Target path is not a file';

  m = msg.match(/^Не удалось создать папку saves:\s*(.+)$/);
  if (m) return `Failed to create saves folder: ${m[1]}`;
  m = msg.match(/^Не удалось определить папку данных приложения:\s*(.+)$/);
  if (m) return `Failed to resolve app data directory: ${m[1]}`;
  m = msg.match(/^Не удалось записать файл сохранения:\s*(.+)$/);
  if (m) return `Failed to write save file: ${m[1]}`;
  m = msg.match(/^Ошибка чтения папки saves:\s*(.+)$/);
  if (m) return `Failed to read saves folder: ${m[1]}`;
  m = msg.match(/^Файл сохранения не найден:\s*(.+)$/);
  if (m) return `Save file not found: ${m[1]}`;
  m = msg.match(/^Ошибка чтения файла сохранения:\s*(.+)$/);
  if (m) return `Failed to read save file: ${m[1]}`;

  return msg;
}

const INFUSION_PREFIX_RE = /^(fire|magic|lightning|dark|poison|bleed|raw|enchanted|mundane)\s+(.+)$/i;

function normEnItemKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[,.\-']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractItemNameAndId(itemOrName) {
  if (itemOrName && typeof itemOrName === 'object') {
    const rawName = String(itemOrName.name || itemOrName.itemName || '').trim();
    const rawId = itemOrName.itemId ?? itemOrName.equipId ?? null;
    const numId = rawId != null && Number.isFinite(Number(rawId)) ? Number(rawId) : null;
    return { rawName, numId };
  }
  return { rawName: String(itemOrName || '').trim(), numId: null };
}

function parseUpgradeSuffix(rawName) {
  if (!rawName || /\bNG\s*\+\s*\d+$/i.test(rawName)) return { base: rawName, plus: '' };
  const m = rawName.match(/^(.+?)\s*\+(\d{1,2})$/);
  if (!m) return { base: rawName, plus: '' };
  return { base: m[1].trim(), plus: m[2] };
}

/**
 * Resolves the official Dark Souls II: SotFS Russian item name (from itemname.fmg),
 * preserving weapon/ring upgrade suffixes (+N) and elemental infusions.
 */
export function getItemRussianName(itemOrName) {
  const { rawName, numId } = extractItemNameAndId(itemOrName);
  const { base, plus } = parseUpgradeSuffix(rawName);

  // 1. Exact ID lookup (exact-match IDs such as +1/+2/+3 rings already include "+N")
  if (numId != null && Object.hasOwn(DS2_ITEM_RU_BY_ID, numId)) {
    const byId = DS2_ITEM_RU_BY_ID[numId];
    if (plus && !/\+\s*\d+$/.test(byId)) {
      return `${byId} +${plus}`;
    }
    return byId;
  }

  // 2. Exact normalized EN name match (covers Base, Ring+N, Fire Orb, Dark Greatsword, etc.)
  const fullKey = normEnItemKey(rawName);
  if (fullKey && Object.hasOwn(DS2_ITEM_RU_BY_EN, fullKey)) {
    return DS2_ITEM_RU_BY_EN[fullKey];
  }

  // 3. Base name lookup preserving +N suffix
  if (plus) {
    const baseKey = normEnItemKey(base);
    if (baseKey && Object.hasOwn(DS2_ITEM_RU_BY_EN, baseKey)) {
      return `${DS2_ITEM_RU_BY_EN[baseKey]} +${plus}`;
    }
  }

  // 4. Infused item fallback (ONLY after exact matches fail, so Dark Greatsword etc. stay exact)
  const targetForInfusion = plus ? base : rawName;
  const infMatch = targetForInfusion.match(INFUSION_PREFIX_RE);
  if (infMatch) {
    const infTag = DS2_INFUSION_RU[infMatch[1].toLowerCase()];
    const subKey = normEnItemKey(infMatch[2]);
    if (infTag && subKey && Object.hasOwn(DS2_ITEM_RU_BY_EN, subKey)) {
      const infName = `${DS2_ITEM_RU_BY_EN[subKey]} ${infTag}`;
      return plus ? `${infName} +${plus}` : infName;
    }
  }

  return rawName;
}

/**
 * Returns the localized display name for an item: strictly original English in EN mode,
 * or official in-game Russian in RU mode.
 */
export function getItemDisplayName(itemOrName) {
  const { rawName } = extractItemNameAndId(itemOrName);
  if (isEn()) return rawName;
  return getItemRussianName(itemOrName) || rawName;
}

/**
 * Returns a concise 1-line item effect/summary from official simpleexplanation.fmg if available.
 */
export function getItemSimpleDescription(itemOrName) {
  const { rawName, numId } = extractItemNameAndId(itemOrName);
  const byId = isEn() ? DS2_ITEM_DESC_EN_BY_ID : DS2_ITEM_DESC_RU_BY_ID;
  const byEn = isEn() ? DS2_ITEM_DESC_EN_BY_EN : DS2_ITEM_DESC_RU_BY_EN;

  if (numId != null && Object.hasOwn(byId, numId)) {
    return byId[numId];
  }

  const fullKey = normEnItemKey(rawName);
  if (fullKey && Object.hasOwn(byEn, fullKey)) {
    return byEn[fullKey];
  }

  const { base, plus } = parseUpgradeSuffix(rawName);
  if (plus) {
    const baseKey = normEnItemKey(base);
    if (baseKey && Object.hasOwn(byEn, baseKey)) {
      return byEn[baseKey];
    }
  }

  return '';
}
