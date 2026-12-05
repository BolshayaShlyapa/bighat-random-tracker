/**
 * BigHat RANDOM TRACKER - LocalStorage & State Management
 */
import { getInitialData, TAG_CATEGORIES, DS2_BOSSES, DS2_BOSS_ARENAS_DATA, DS2_LOCATIONS_DATA, REMOVED_NON_MERCHANT_IDS } from './mock-data.js';
import { idbStorage } from './idb-storage.js';
import { sanitizeShopEntries } from './randomizer-data.js';
import { t } from './i18n.js';

const STORAGE_KEY = 'bighat_random_tracker_ds2_v4';

function stripImagesForLocalStorage(data) {
  if (!data) return data;
  const stripCard = (card) => {
    if (!card) return card;
    const strippedSlots = Array.isArray(card.slots) ? card.slots.map(s => ({
      ...s,
      image: s.image ? 1 : null
    })) : [];
    const strippedBlocks = Array.isArray(card.assemblyBlocks) ? card.assemblyBlocks.map(b => ({
      ...b,
      image: b.image ? 1 : null
    })) : [];
    return {
      ...card,
      slots: strippedSlots,
      assemblyBlocks: strippedBlocks
    };
  };

  return {
    randomizer: data.randomizer,
    seeds: data.seeds,
    generationHistory: data.generationHistory,
    merchants: Array.isArray(data.merchants) ? data.merchants.map(stripCard) : [],
    bosses: Array.isArray(data.bosses) ? data.bosses.map(stripCard) : [],
    locations: Array.isArray(data.locations) ? data.locations.map(stripCard) : []
  };
}

function syncBuiltInMerchantsMetadata(merchants) {
  if (!Array.isArray(merchants)) return merchants;
  const initial = getInitialData().merchants;
  const defMap = new Map(initial.map(m => [m.id, m]));
  const orderMap = new Map(initial.map((m, idx) => [m.id, idx]));
  merchants.forEach(m => {
    if (!m) return;
    const def = defMap.get(m.id);
    if (def) {
      m.name = def.name;
      m.role = def.role || null;
      m.location = def.location;
      m.covenant = def.covenant || null;
    }
  });
  merchants.sort((a, b) => {
    const idxA = orderMap.has(a?.id) ? orderMap.get(a.id) : Number.MAX_SAFE_INTEGER;
    const idxB = orderMap.has(b?.id) ? orderMap.get(b.id) : Number.MAX_SAFE_INTEGER;
    return idxA - idxB;
  });
  return merchants;
}

function syncBuiltInBossesMetadata(bosses) {
  if (!Array.isArray(bosses)) return bosses;
  const arenaMap = new Map(DS2_BOSS_ARENAS_DATA.map(a => [`b_${a.id}`, a]));
  const bossMap = new Map(DS2_BOSSES.map(bd => [bd.id, bd]));
  const syncSpawnedEntry = (sb) => {
    if (!sb || !sb.id || sb.id === 'unknown') return sb;
    const liveBoss = bossMap.get(sb.id);
    if (!liveBoss) return sb;
    return {
      ...liveBoss,
      name: sb.customName || liveBoss.name,
      ...(sb.customName ? { customName: sb.customName } : {}),
      ...(sb.count > 1 ? { count: sb.count } : {}),
      ...(sb.fromRandomizer ? { fromRandomizer: true } : {})
    };
  };
  bosses.forEach(b => {
    if (!b) return;
    const arenaDef = arenaMap.get(b.id);
    if (arenaDef) {
      b.name = arenaDef.name;
      b.originalBossName = arenaDef.originalBossName;
      if (!b.avatar || b.avatar.includes('arena_') || b.avatar.includes('bighat_logo') || b.avatar.includes('\u00AD') || b.id === 'b_vendrik' || b.id === 'b_darklurker') {
        const bossDef = bossMap.get(arenaDef.id);
        if (bossDef) b.avatar = bossDef.icon;
      }
    }
    if (b.spawnedBoss && b.spawnedBoss.id && b.spawnedBoss.id !== 'unknown') {
      b.spawnedBoss = syncSpawnedEntry(b.spawnedBoss);
    }
    if (Array.isArray(b.spawnedBosses)) {
      b.spawnedBosses = b.spawnedBosses.map(syncSpawnedEntry).filter(Boolean);
    }
    if (!Array.isArray(b.slots)) b.slots = [];
    for (let i = 1; i <= 3; i++) {
      const slotId = `s${i}`;
      if (!b.slots.some(s => s && s.id === slotId)) {
        b.slots.push({ id: slotId, label: `Слот ${i}`, image: null });
      }
    }
  });
  return bosses;
}

function sanitizeStoredShops(data) {
  if (!data || typeof data !== 'object') return data;
  if (data.randomizer?.shops && typeof data.randomizer.shops === 'object') {
    for (const [merchant, entries] of Object.entries(data.randomizer.shops)) {
      if (Array.isArray(entries)) {
        data.randomizer.shops[merchant] = sanitizeShopEntries(entries);
      }
    }
  }
  if (Array.isArray(data.merchants)) {
    data.merchants.forEach(card => {
      if (!card || !Array.isArray(card.shopItems) || !card.shopItems.length) return;
      const entries = [];
      const nonShopBlocks = [];
      for (const block of card.shopItems) {
        if (block?.shopEntry) entries.push(block.shopEntry);
        else if (block) nonShopBlocks.push(block);
      }
      if (!entries.length) return;
      const clean = sanitizeShopEntries(entries);
      card.shopItems = [...clean.map(e => ({ id: 'rz_' + e.line, shopEntry: e })), ...nonShopBlocks];
      if (Array.isArray(card.shopLines)) {
        card.shopLines = clean.map(e => e.line);
      }
    });
  }
  return data;
}

function migrateLegacyShopBlocks(data) {
  if (!data || !Array.isArray(data.merchants)) return data;
  data.merchants.forEach(card => {
    if (!card || !Array.isArray(card.assemblyBlocks)) return;
    const legacyShop = card.assemblyBlocks.filter(b => b && b.shopEntry);
    if (legacyShop.length > 0 && !Array.isArray(card.shopItems)) {
      card.shopItems = legacyShop;
      card.assemblyBlocks = card.assemblyBlocks.filter(b => !b?.shopEntry);
      if (card.isAssemblyMode && card.assemblyBlocks.length === 0) {
        card.isAutoShop = true;
        card.isAssemblyMode = false;
      }
    }
  });
  return data;
}

class StorageService {
  constructor() {
    this.data = this.loadData();
    this.listeners = [];
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    this.saveData(this.data);
    this.listeners.forEach(fn => fn(this.data));
  }

  notifyListenersOnly() {
    this.listeners.forEach(fn => fn(this.data));
  }

  loadData() {
    try {
      let stored = localStorage.getItem(STORAGE_KEY);
      // Migrate from v3 if v4 doesn't exist yet
      if (!stored) {
        const v3Stored = localStorage.getItem('bighat_random_tracker_ds2_v3');
        if (v3Stored) {
          try {
            const v3Parsed = JSON.parse(v3Stored);
            const initial = getInitialData();
            stored = JSON.stringify({
              merchants: initial.merchants,
              bosses: v3Parsed.bosses || initial.bosses,
              locations: v3Parsed.locations || initial.locations
            });
          } catch (_) {}
        }
      }

      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.merchants && parsed.bosses && parsed.locations) {
          // Strip removed non-merchant NPC cards from stored runs, and reset if stored merchants are legacy mock data
          if (Array.isArray(parsed.merchants)) {
            parsed.merchants = parsed.merchants.filter(m => m && !REMOVED_NON_MERCHANT_IDS.has(m.id));
          }
          if (!Array.isArray(parsed.merchants) || parsed.merchants.length < 24 || parsed.merchants.some(m => m.id === 'm_melentia')) {
            parsed.merchants = getInitialData().merchants;
          }
          if (Array.isArray(parsed.merchants)) {
            syncBuiltInMerchantsMetadata(parsed.merchants);
            parsed.merchants.forEach(m => {
              if (!m.status) m.status = {};
              if (m.status.hasGift === undefined) m.status.hasGift = false;
              if (m.status.isImportant === undefined) m.status.isImportant = false;
            });
          }
          // If stored bosses list has old mock data (fewer than 41 or missing latest arena IDs)
          if (!Array.isArray(parsed.bosses) || parsed.bosses.length < 41 || !parsed.bosses.some(b => b.id === 'b_burnt_ivory_king')) {
            const initialBosses = getInitialData().bosses;
            const existingMap = new Map((Array.isArray(parsed.bosses) ? parsed.bosses : []).map(b => [b.id, b]));
            parsed.bosses = initialBosses.map(ib => {
              const prev = existingMap.get(ib.id);
              if (prev && prev.slots && prev.slots.some(s => s.image)) {
                return {
                  ...ib,
                  status: { ...ib.status, ...(prev.status || {}) },
                  spawnedBoss: prev.spawnedBoss !== undefined ? prev.spawnedBoss : ib.spawnedBoss,
                  slots: prev.slots,
                  tags: Array.isArray(prev.tags) ? prev.tags : ib.tags
                };
              }
              return ib;
            });
          }
          if (Array.isArray(parsed.bosses)) {
            syncBuiltInBossesMetadata(parsed.bosses);
            parsed.bosses.forEach(b => {
              if (!b.status) b.status = {};
              if (b.status.defeated === undefined) b.status.defeated = false;
              if (b.status.asceticCount === undefined) b.status.asceticCount = 0;
              if (b.status.isImportant === undefined) b.status.isImportant = false;
            });
          }
          // If stored locations list has old mock data (fewer than 43 or missing latest location IDs)
          if (!Array.isArray(parsed.locations) || parsed.locations.length < 43 || !parsed.locations.some(l => l.id === 'loc_kholodnye_okrainy')) {
            const initialLocations = getInitialData().locations;
            const existingMap = new Map((Array.isArray(parsed.locations) ? parsed.locations : []).map(l => [l.id, l]));
            parsed.locations = initialLocations.map(il => {
              const prev = existingMap.get(il.id);
              if (prev) {
                return {
                  ...il,
                  status: { ...il.status, ...(prev.status || {}) },
                  slots: prev.slots && prev.slots.length ? prev.slots : il.slots,
                  tags: Array.isArray(prev.tags) ? prev.tags : il.tags
                };
              }
              return il;
            });
          }
          if (Array.isArray(parsed.locations)) {
            const initialMap = new Map(getInitialData().locations.map(il => [il.id, il]));
            parsed.locations.forEach(l => {
              if (!l.status) l.status = {};
              if (l.status.explored === undefined) l.status.explored = Boolean(l.status.cleared);
              if (l.status.isImportant === undefined) l.status.isImportant = false;
              const def = initialMap.get(l.id);
              if (def) {
                if (!l.avatar || l.avatar.includes('location_majula') || l.avatar.includes('location_forest')) {
                  l.avatar = def.avatar;
                }
                if (def.dlc) {
                  l.dlc = def.dlc;
                }
                l.name = def.name;
              }
            });
          }
          migrateLegacyShopBlocks(parsed);
          sanitizeStoredShops(parsed);
          this.saveData(parsed);
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse stored tracker data, restoring initial mock data:', e);
    }
    const initial = getInitialData();
    this.saveData(initial);
    return initial;
  }

  async startRun(snapshot, { archive = false } = {}) {
    const backup = archive ? await this.prepareFullRunExport(true) : null;
    const next=this.freshRun();
    const history=[...(this.data.generationHistory || [])];
    for (const source of [this.data.randomizer,snapshot]) {
      if(source && !history.some(h=>h.itemSeed===source.itemSeed && h.enemySeed===source.enemySeed)) {
        history.push({itemSeed:source.itemSeed,enemySeed:source.enemySeed,hashes:source.hashes});
      }
    }
    next.generationHistory=history;
    next.randomizer=snapshot;
    next.seeds={items:snapshot?.itemSeed || '',enemies:snapshot?.enemySeed || ''};
    const serialized=JSON.stringify(next);
    if (backup) {
      // Archive first. The current run has a single localStorage commit point.
      await idbStorage.cacheRandomizer([['run/'+backup.savedAt+'/'+crypto.randomUUID(),backup]]);
      await idbStorage.pruneRunArchives(10);
    }
    if (next.randomizer?.locations?.length) {
      await idbStorage.cacheRandomizer([['active-randomizer-locations', next.randomizer.locations]]);
    }
    if (next.randomizer?.enemyDrops?.length) {
      await idbStorage.cacheRandomizer([['active-randomizer-enemy-drops', next.randomizer.enemyDrops]]);
    }
    this.saveData(next);
    this.data=next;
    for(const [kind,seed] of Object.entries(next.seeds)) {
      const field=document.getElementById('seed-'+kind);
      if(field) field.value=seed;
      if(seed) localStorage.setItem('bighat_seed-'+kind, seed);
      else localStorage.removeItem('bighat_seed-'+kind);
    }
    await idbStorage.clearAll();
    this.notifyListenersOnly();
  }

  async attachRandomizer(snapshot, { silent = false } = {}) {
    this.data.randomizer = snapshot;
    this.data.seeds = { items: snapshot?.itemSeed || '', enemies: snapshot?.enemySeed || '' };
    const history = [...(this.data.generationHistory || [])];
    if (snapshot && !history.some(h => h.itemSeed === snapshot.itemSeed && h.enemySeed === snapshot.enemySeed)) {
      history.push({ itemSeed: snapshot.itemSeed, enemySeed: snapshot.enemySeed, hashes: snapshot.hashes });
    }
    this.data.generationHistory = history;
    const mode = localStorage.getItem('bighat_randomizer_mode') || 'discovery';
    const nextGen = snapshot?.hashes?.[0];
    if (mode === 'discovery' && nextGen) {
      [this.data.merchants, this.data.locations].forEach(list => {
        if (!Array.isArray(list)) return;
        list.forEach(card => {
          const hasShopItems = Array.isArray(card.shopItems) && card.shopItems.length > 0;
          if ((card.shopGeneration && card.shopGeneration !== nextGen) || (!card.shopGeneration && hasShopItems)) {
            card.shopItems = [];
            card.isAutoShop = false;
            delete card.shopGeneration;
            delete card.shopLines;
            delete card.assemblyReturnToAutoShop;
          }
        });
      });
    }
    for (const [kind, seed] of Object.entries(this.data.seeds)) {
      const field = document.getElementById('seed-' + kind);
      if (field) field.value = seed;
      if (seed) localStorage.setItem('bighat_seed-' + kind, seed);
      else localStorage.removeItem('bighat_seed-' + kind);
    }
    if (snapshot?.locations) {
      await idbStorage.cacheRandomizer([['active-randomizer-locations', snapshot.locations]]);
    }
    if (snapshot?.enemyDrops) {
      await idbStorage.cacheRandomizer([['active-randomizer-enemy-drops', snapshot.enemyDrops]]);
    }
    if (silent) {
      this.saveData(this.data);
    } else {
      this.notify();
    }
  }

  saveData(data) {
    try {
      const lightweight = stripImagesForLocalStorage(data);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(lightweight));
      } catch (quotaErr) {
        if (lightweight?.randomizer?.locations) {
          idbStorage.cacheRandomizer([['active-randomizer-locations', lightweight.randomizer.locations]]).catch(() => {});
          if (lightweight?.randomizer?.enemyDrops) {
            idbStorage.cacheRandomizer([['active-randomizer-enemy-drops', lightweight.randomizer.enemyDrops]]).catch(() => {});
          }
          const slim = {
            ...lightweight,
            randomizer: {
              ...lightweight.randomizer,
              locationsOffloaded: true,
              locations: [],
              ...(lightweight.randomizer.enemyDrops ? { enemyDropsOffloaded: true, enemyDrops: [] } : {})
            }
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
        } else {
          throw quotaErr;
        }
      }
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  async initIdbSync() {
    try {
      if (this.data?.randomizer?.locationsOffloaded && (!this.data.randomizer.locations || !this.data.randomizer.locations.length)) {
        const savedLocations = await idbStorage.getRandomizer('active-randomizer-locations');
        if (Array.isArray(savedLocations)) {
          this.data.randomizer.locations = savedLocations;
        }
      }
      if (this.data?.randomizer?.enemyDropsOffloaded && (!this.data.randomizer.enemyDrops || !this.data.randomizer.enemyDrops.length)) {
        const savedDrops = await idbStorage.getRandomizer('active-randomizer-enemy-drops');
        if (Array.isArray(savedDrops)) {
          this.data.randomizer.enemyDrops = savedDrops;
        }
      }
      const map = await idbStorage.getAllScreenshotsMap();
      let migratedCount = 0;
      ['merchants', 'bosses', 'locations'].forEach(tab => {
        if (Array.isArray(this.data[tab])) {
          this.data[tab].forEach(card => {
            if (Array.isArray(card.slots)) {
              card.slots.forEach(slot => {
                const key = `${tab}_${card.id}_${slot.id}`;
                if (slot.image && map.has(key)) {
                  slot.image = map.get(key);
                } else if (slot.image && typeof slot.image === 'string' && slot.image.startsWith('data:image')) {
                  // Migrate legacy base64 from localStorage to IndexedDB
                  idbStorage.setScreenshot(key, slot.image);
                  migratedCount++;
                } else if (slot.image!==1 && slot.image!==true) {
                  slot.image = null;
                }
              });
            }
            if (Array.isArray(card.assemblyBlocks)) {
              card.assemblyBlocks.forEach(block => {
                const key = `${tab}_${card.id}_assembly_${block.id}`;
                if (block.image && map.has(key)) {
                  block.image = map.get(key);
                } else if (block.image && typeof block.image === 'string' && block.image.startsWith('data:image')) {
                  idbStorage.setScreenshot(key, block.image);
                  migratedCount++;
                } else if (block.image!==1 && block.image!==true) {
                  block.image = null;
                }
              });
            }
          });
        }
      });

      if (migratedCount > 0) {
        this.saveData(this.data);
      }
      this.notifyListenersOnly();
    } catch (err) {
      console.error('Failed to sync IndexedDB screenshots:', err);
    }
  }

  resetToDemo() {
    idbStorage.clearAll();
    this.data = getInitialData();
    this.notify();
  }

  freshRun() {
    const next=stripImagesForLocalStorage(this.data);
    delete next.randomizer;
    ['merchants', 'bosses', 'locations'].forEach(tab => {
      if (Array.isArray(next[tab])) {
        next[tab].forEach(card => {
          // 1. Сброс всех тегов
          card.tags = [];

          // 2. Сброс слотов к стартовым значениям (3 слота)
          card.slots = [
            { id: "s1", label: "Слот 1", image: null },
            { id: "s2", label: "Слот 2", image: null },
            { id: "s3", label: "Слот 3", image: null }
          ];

          // 3. Сброс сборки скриншотов и автомагазина
          card.assemblyBlocks = [];
          card.shopItems = [];
          delete card.shopGeneration;
          delete card.shopLines;
          delete card.assemblyReturnToAutoShop;
          card.isAssemblyMode = false;
          card.isAutoShop = false;

          // 4. Сброс всех статусов
          if (tab === 'merchants') {
            card.status = { hasGift: false, isImportant: false, importantTier: null };
          } else if (tab === 'bosses') {
            card.status = { defeated: false, asceticCount: 0, isImportant: false, importantTier: null };
            card.spawnedBoss = { id: "unknown", name: "Босспит не исследован", icon: "❓", category: "Неизвестно" };
            delete card.spawnedBosses;
            delete card.activeSpawnedIndex;
            delete card.isBossSlotsMode;
          } else if (tab === 'locations') {
            card.status = { explored: false, isImportant: false, importantTier: null };
          } else {
            card.status = { isImportant: false, importantTier: null };
          }
        });
      }
    });

    return next;
  }

  // Prepare complete JSON data payload containing all tags, statuses, seeds, and full base64 screenshots
  async prepareFullRunExport(requireComplete=false) {
    const map = await idbStorage.getAllScreenshotsMap();
    const seedItems = document.getElementById('seed-items')?.value ?? this.data.seeds?.items ?? localStorage.getItem('bighat_seed-items') ?? '';
    const seedEnemies = document.getElementById('seed-enemies')?.value ?? this.data.seeds?.enemies ?? localStorage.getItem('bighat_seed-enemies') ?? '';

    const exportData = {
      app: 'BigHat Random Tracker',
      formatVersion: 4,
      randomizer: this.data.randomizer,
      savedAt: new Date().toISOString(),
      seeds: {
        items: seedItems,
        enemies: seedEnemies
      },
      merchants: [],
      bosses: [],
      locations: []
    };

    ['merchants', 'bosses', 'locations'].forEach(tab => {
      if (Array.isArray(this.data[tab])) {
        exportData[tab] = this.data[tab].map(card => {
          const fullSlots = (card.slots || []).map(s => {
            const key = `${tab}_${card.id}_${s.id}`;
            let img = s.image;
            if ((img === 1 || img === true) && map.has(key)) {
              img = map.get(key);
            }
            if(requireComplete && (img===1 || img===true)) throw new Error(t('storage.slotSaveError', { key }));
            return {
              ...s,
              image: (typeof img === 'string' && (img.startsWith('data:image') || img.startsWith('blob:') || img.startsWith('http') || img.startsWith('./') || img.startsWith('/'))) ? img : null
            };
          });

          const fullBlocks = (card.assemblyBlocks || []).map(b => {
            const key = `${tab}_${card.id}_assembly_${b.id}`;
            let img = b.image;
            if ((img === 1 || img === true) && map.has(key)) {
              img = map.get(key);
            }
            if(requireComplete && (img===1 || img===true)) throw new Error(t('storage.assemblySaveError', { key }));
            return {
              ...b,
              image: (typeof img === 'string' && (img.startsWith('data:image') || img.startsWith('blob:') || img.startsWith('http') || img.startsWith('./') || img.startsWith('/'))) ? img : null
            };
          });

          return {
            ...card,
            slots: fullSlots,
            assemblyBlocks: fullBlocks
          };
        });
      }
    });

    return exportData;
  }

  // Save full run into saves/ directory on server/Tauri & download local file copy
  async saveRun() {
    const exportData = await this.prepareFullRunExport();
    let serverSaved = false;
    let savedInfo = null;

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const timeStamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
    const seedsStr = [exportData.seeds?.items ? `items_${exportData.seeds.items}` : '', exportData.seeds?.enemies ? `enemies_${exportData.seeds.enemies}` : ''].filter(Boolean).join('_');
    const fallbackFilename = `bighat_run_${timeStamp}${seedsStr ? '_' + seedsStr : ''}.json`;
    const serialized = JSON.stringify(exportData, null, 2);

    if (window.__TAURI__?.core?.invoke) {
      try {
        savedInfo = await window.__TAURI__.core.invoke('save_run_file', { filename: fallbackFilename, content: serialized });
        if (savedInfo?.success) serverSaved = true;
      } catch (err) {
        console.warn('Could not save run via Tauri:', err);
      }
    }

    if (!serverSaved) {
      try {
        const response = await fetch('/api/save-run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(exportData)
        });
        if (response.ok) {
          savedInfo = await response.json();
          if (savedInfo.success) {
            serverSaved = true;
          }
        }
      } catch (err) {
        console.warn('Could not save run directly to server saves/ folder:', err);
      }
    }

    // Download fallback copy in browser only when not saved on desktop/server
    if (!serverSaved) {
      try {
        const blob = new Blob([serialized], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = savedInfo?.filename || fallbackFilename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } catch (e) {
        console.warn('Fallback browser download error:', e);
      }
    }

    return {
      success: true,
      serverSaved,
      filename: savedInfo?.filename || fallbackFilename,
      relativePath: savedInfo?.relativePath || `saves/${fallbackFilename}`,
      fullPath: savedInfo?.fullPath || `saves/${fallbackFilename}`
    };
  }

  // Restore run data completely: slots, assembly blocks, tags, statuses, and seeds
  async loadRun(jsonInput) {
    try {
      let parsed = typeof jsonInput === 'string' ? JSON.parse(jsonInput) : jsonInput;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error(t('storage.invalidSaveFormat'));
      }

      if (!parsed.merchants || !parsed.bosses || !parsed.locations) {
        throw new Error(t('storage.missingSaveSections'));
      }

      if (Array.isArray(parsed.merchants)) {
        parsed.merchants = parsed.merchants.filter(m => m && !REMOVED_NON_MERCHANT_IDS.has(m.id));
        syncBuiltInMerchantsMetadata(parsed.merchants);
      }
      if (Array.isArray(parsed.bosses)) {
        syncBuiltInBossesMetadata(parsed.bosses);
      }

      // 1. Clear current IndexedDB screenshots
      await idbStorage.clearAll();

      // 2. Restore screenshots from the saved file into IndexedDB
      const setPromises = [];
      ['merchants', 'bosses', 'locations'].forEach(tab => {
        if (Array.isArray(parsed[tab])) {
          parsed[tab].forEach(card => {
            if (Array.isArray(card.slots)) {
              card.slots.forEach(slot => {
                if (slot.image && typeof slot.image === 'string' && (slot.image.startsWith('data:image') || slot.image.startsWith('blob:') || slot.image.startsWith('http') || slot.image.startsWith('.'))) {
                  setPromises.push(idbStorage.setScreenshot(`${tab}_${card.id}_${slot.id}`, slot.image));
                }
              });
            }
            if (Array.isArray(card.assemblyBlocks)) {
              card.assemblyBlocks.forEach(block => {
                if (block.image && typeof block.image === 'string' && (block.image.startsWith('data:image') || block.image.startsWith('blob:') || block.image.startsWith('http') || block.image.startsWith('.'))) {
                  setPromises.push(idbStorage.setScreenshot(`${tab}_${card.id}_assembly_${block.id}`, block.image));
                }
              });
            }
          });
        }
      });
      await Promise.all(setPromises);

      // 3. Restore seeds
      if (parsed.seeds) {
        if (parsed.seeds.items !== undefined) {
          const itemInput = document.getElementById('seed-items');
          if (itemInput) itemInput.value = parsed.seeds.items;
          localStorage.setItem('bighat_seed-items', String(parsed.seeds.items));
        }
        if (parsed.seeds.enemies !== undefined) {
          const enemyInput = document.getElementById('seed-enemies');
          if (enemyInput) enemyInput.value = parsed.seeds.enemies;
          localStorage.setItem('bighat_seed-enemies', String(parsed.seeds.enemies));
        }
      }

      // 4. Update memory state and localStorage
      migrateLegacyShopBlocks(parsed);
      sanitizeStoredShops(parsed);
      parsed.generationHistory=this.data.generationHistory || [];
      this.data = parsed;
      this.notify();

      return { success: true };
    } catch (err) {
      console.error('Failed to load run:', err);
      return { success: false, error: err.message };
    }
  }

  // List saved runs available in saves/ folder on the server or Tauri
  async listSavedRuns() {
    if (window.__TAURI__?.core?.invoke) {
      try {
        const runs = await window.__TAURI__.core.invoke('list_saved_runs');
        if (Array.isArray(runs)) return runs;
      } catch (e) {
        console.warn('Could not list saved runs via Tauri:', e);
      }
    }
    try {
      const res = await fetch('/api/list-runs');
      if (res.ok) {
        const data = await res.json();
        return data.runs || [];
      }
    } catch (e) {
      console.warn('Could not list saved runs from server:', e);
    }
    return [];
  }

  // Load specific run file from server or Tauri saves/ folder
  async loadRunFromServer(filename) {
    if (window.__TAURI__?.core?.invoke) {
      try {
        const text = await window.__TAURI__.core.invoke('read_saved_run', { filename });
        if (typeof text === 'string') return await this.loadRun(text);
      } catch (e) {
        console.warn('Could not load run via Tauri:', e);
      }
    }
    try {
      const res = await fetch(`/api/load-run?file=${encodeURIComponent(filename)}`);
      if (!res.ok) throw new Error(t('storage.serverReadError'));
      const text = await res.text();
      return await this.loadRun(text);
    } catch (err) {
      console.error('Failed to load run from server:', err);
      return { success: false, error: err.message };
    }
  }

  async exportJson() {
    return await this.saveRun();
  }

  async importJson(jsonString) {
    const res = await this.loadRun(jsonString);
    return res.success;
  }

  // Find card in specific tab
  getCard(tab, cardId) {
    if (!this.data[tab]) return null;
    return this.data[tab].find(c => c.id === cardId);
  }

  // Update image in a card slot
  setSlotImage(tab, cardId, slotId, imageDataUrl) {
    const card = this.getCard(tab, cardId);
    if (!card) return false;
    const slot = card.slots.find(s => s.id === slotId);
    if (slot) {
      slot.image = imageDataUrl;
      idbStorage.setScreenshot(`${tab}_${cardId}_${slotId}`, imageDataUrl);
      this.notify();
      return true;
    }
    return false;
  }

  // Remove image from slot
  removeSlotImage(tab, cardId, slotId) {
    const card = this.getCard(tab, cardId);
    if (!card) return false;
    const slot = card.slots.find(s => s.id === slotId);
    if (slot) {
      slot.image = null;
      idbStorage.deleteScreenshot(`${tab}_${cardId}_${slotId}`);
      this.notify();
      return true;
    }
    return false;
  }

  // Add new screenshot slot to a card
  addSlot(tab, cardId, customLabel) {
    const card = this.getCard(tab, cardId);
    if (!card) return null;
    const nextNum = card.slots.length + 1;
    const newSlot = {
      id: `s_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      label: customLabel || `Слот ${nextNum}`,
      image: null
    };
    card.slots.push(newSlot);
    this.notify();
    return newSlot;
  }

  // Delete slot from card
  deleteSlot(tab, cardId, slotId) {
    const card = this.getCard(tab, cardId);
    if (!card || card.slots.length <= 1) return false;
    card.slots = card.slots.filter(s => s.id !== slotId);
    idbStorage.deleteScreenshot(`${tab}_${cardId}_${slotId}`);
    this.notify();
    return true;
  }

  // Add tag to card
  addTag(tab, cardId, tagId) {
    const card = this.getCard(tab, cardId);
    if (!card) return false;
    if (!card.tags) card.tags = [];
    if (!card.tags.includes(tagId)) {
      card.tags.push(tagId);
      this.notify();
      return true;
    }
    return false;
  }

  // Remove tag from card
  removeTag(tab, cardId, tagId) {
    const card = this.getCard(tab, cardId);
    if (!card || !card.tags) return false;
    card.tags = card.tags.filter(t => t !== tagId);
    this.notify();
    return true;
  }

  // Set spawned boss(es) in boss arena
  setSpawnedBoss(cardId, bossOrList) {
    const card = this.getCard('bosses', cardId);
    if (!card) return false;
    delete card.isBossSlotsMode;
    if (!bossOrList) {
      card.spawnedBoss = null;
      delete card.spawnedBosses;
      delete card.activeSpawnedIndex;
    } else if (Array.isArray(bossOrList)) {
      card.spawnedBoss = bossOrList[0] || null;
      if (bossOrList.length > 1) {
        card.spawnedBosses = bossOrList;
      } else {
        delete card.spawnedBosses;
      }
      card.activeSpawnedIndex = 0;
    } else {
      card.spawnedBoss = bossOrList;
      delete card.spawnedBosses;
      delete card.activeSpawnedIndex;
    }
    this.notify();
    return true;
  }

  setBossSlotsMode(cardId, enabled) {
    const card = this.getCard('bosses', cardId);
    if (!card) return false;
    card.isBossSlotsMode = Boolean(enabled);
    this.notify();
    return true;
  }

  setActiveSpawnedBossIndex(cardId, index) {
    const card = this.getCard('bosses', cardId);
    if (!card) return false;
    const count = Array.isArray(card.spawnedBosses) ? card.spawnedBosses.length : 1;
    card.activeSpawnedIndex = Math.max(0, Math.min(Number(index) || 0, count - 1));
    this.notify();
    return true;
  }

  // Toggle status indicator (e.g. checkbox in card)
  toggleStatus(tab, cardId, statusKey, delta = 1) {
    const card = this.getCard(tab, cardId);
    if (!card) return false;
    if (!card.status) card.status = {};

    if (statusKey === 'isImportant') {
      const nextVal = !card.status.isImportant;
      card.status.isImportant = nextVal;
      card.status.importantTier = null;
      card.status.importantAt = nextVal ? Date.now() : 0;
    } else if (statusKey === 'asceticCount') {
      const current = typeof card.status.asceticCount === 'number' ? card.status.asceticCount : 0;
      if (delta < 0) {
        if (current <= 0) return false;
        card.status.asceticCount = current - 1;
      } else {
        card.status.asceticCount = current >= 8 ? 0 : current + 1;
      }
    } else if (statusKey === 'defeated') {
      card.status.defeated = !card.status.defeated;
    } else if (typeof card.status[statusKey] === 'boolean') {
      card.status[statusKey] = !card.status[statusKey];
    } else if (typeof card.status[statusKey] === 'number') {
      card.status[statusKey] = (card.status[statusKey] + 1) % 9; // ascetic level up to 8
    } else {
      card.status[statusKey] = true;
    }
    this.notify();
    return true;
  }

  // Set importance tier ('A' | 'B' | 'C' | 'D' | null) cleanly
  setImportantTier(tab, cardId, tier) {
    const card = this.getCard(tab, cardId);
    if (!card) return false;
    if (!card.status) card.status = {};

    const normalized = ['A', 'B', 'C', 'D'].includes(tier) ? tier : null;
    if (card.status.isImportant === true && (card.status.importantTier || null) === normalized) {
      return false;
    }

    card.status.isImportant = true;
    card.status.importantTier = normalized;
    card.status.importantAt = Date.now();
    this.notify();
    return true;
  }

  // Add custom card
  addCard(tab, cardData) {
    if (!this.data[tab]) return false;
    const starterSlots = [
      { id: "s1", label: "Слот 1", image: null },
      { id: "s2", label: "Слот 2", image: null },
      { id: "s3", label: "Слот 3", image: null }
    ];

    const newCard = {
      id: `${tab[0]}_${Date.now()}`,
      slots: starterSlots,
      tags: [],
      ...cardData
    };
    this.data[tab].push(newCard);
    this.notify();
    return newCard;
  }

  // Delete card
  deleteCard(tab, cardId) {
    if (!this.data[tab]) return false;
    const card = this.getCard(tab, cardId);
    if (card) {
      if (Array.isArray(card.slots)) {
        card.slots.forEach(s => idbStorage.deleteScreenshot(`${tab}_${cardId}_${s.id}`));
      }
      if (Array.isArray(card.assemblyBlocks)) {
        card.assemblyBlocks.forEach(b => idbStorage.deleteScreenshot(`${tab}_${cardId}_assembly_${b.id}`));
      }
    }
    this.data[tab] = this.data[tab].filter(c => c.id !== cardId);
    this.notify();
    return true;
  }

  // --- SCREENSHOT ASSEMBLY MODE METHODS ---

  // Toggle assembly mode for a card
  toggleAssemblyMode(tab, cardId, forcedState) {
    if (tab !== 'merchants') return false;
    const card = this.getCard(tab, cardId);
    if (!card) return false;
    const nextAssembly = forcedState !== undefined ? Boolean(forcedState) : !card.isAssemblyMode;
    if (nextAssembly) {
      card.assemblyReturnToAutoShop = Boolean(card.isAutoShop && Array.isArray(card.shopItems) && card.shopItems.length > 0);
      card.isAssemblyMode = true;
      card.isAutoShop = false;
    } else {
      const shouldReturnToAutoShop = Boolean(card.assemblyReturnToAutoShop && Array.isArray(card.shopItems) && card.shopItems.length > 0);
      card.isAssemblyMode = false;
      card.isAutoShop = shouldReturnToAutoShop;
      delete card.assemblyReturnToAutoShop;
    }
    if (!Array.isArray(card.assemblyBlocks)) {
      card.assemblyBlocks = [];
    }
    this.notify();
    return card.isAssemblyMode;
  }

  setAutoShopMode(tab, cardId, enabled) {
    if (tab !== 'merchants' && tab !== 'locations') return false;
    const card = this.getCard(tab, cardId);
    if (!card) return false;
    card.isAutoShop = Boolean(enabled);
    if (card.isAutoShop) card.isAssemblyMode = false;
    delete card.assemblyReturnToAutoShop;
    this.notify();
    return card.isAutoShop;
  }

  clearAutoShop(tab, cardId) {
    if (tab !== 'merchants' && tab !== 'locations') return false;
    const card = this.getCard(tab, cardId);
    if (!card) return false;
    card.shopItems = [];
    card.isAutoShop = false;
    delete card.shopGeneration;
    delete card.shopLines;
    delete card.assemblyReturnToAutoShop;
    this.notify();
    return true;
  }

  // Add a new screenshot block to the card assembly (places on level below)
  addAssemblyBlock(tab, cardId, imageDataUrl, customLabel) {
    if (tab !== 'merchants') return null;
    const card = this.getCard(tab, cardId);
    if (!card) return null;
    if (!Array.isArray(card.assemblyBlocks)) {
      card.assemblyBlocks = [];
    }
    const blockId = `ab_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const newBlock = {
      id: blockId,
      image: imageDataUrl,
      label: customLabel || `Вкладка ${card.assemblyBlocks.length + 1}`
    };
    card.assemblyBlocks.push(newBlock);
    idbStorage.setScreenshot(`${tab}_${cardId}_assembly_${blockId}`, imageDataUrl);
    this.notify();
    return newBlock;
  }

  // Delete a specific block from the card assembly
  deleteAssemblyBlock(tab, cardId, blockId) {
    const card = this.getCard(tab, cardId);
    if (!card || !Array.isArray(card.assemblyBlocks)) return false;
    card.assemblyBlocks = card.assemblyBlocks.filter(b => b.id !== blockId);
    idbStorage.deleteScreenshot(`${tab}_${cardId}_assembly_${blockId}`);
    this.notify();
    return true;
  }

  // Move block up (-1) or down (+1) in assembly sequence
  moveAssemblyBlock(tab, cardId, blockId, delta) {
    const card = this.getCard(tab, cardId);
    if (!card || !Array.isArray(card.assemblyBlocks)) return false;
    const index = card.assemblyBlocks.findIndex(b => b.id === blockId);
    if (index === -1) return false;
    const newIndex = index + delta;
    if (newIndex < 0 || newIndex >= card.assemblyBlocks.length) return false;
    const [moved] = card.assemblyBlocks.splice(index, 1);
    card.assemblyBlocks.splice(newIndex, 0, moved);
    this.notify();
    return true;
  }

  // Clear all blocks in card assembly
  clearAssembly(tab, cardId) {
    const card = this.getCard(tab, cardId);
    if (!card || !Array.isArray(card.assemblyBlocks)) return false;
    card.assemblyBlocks.forEach(b => {
      idbStorage.deleteScreenshot(`${tab}_${cardId}_assembly_${b.id}`);
    });
    card.assemblyBlocks = [];
    this.notify();
    return true;
  }
}

export const storage = new StorageService();
