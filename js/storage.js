/**
 * BigHat RANDOM TRACKER - LocalStorage & State Management
 */
import { getInitialData, TAG_CATEGORIES, DS2_BOSSES, DS2_BOSS_ARENAS_DATA, DS2_LOCATIONS_DATA } from './mock-data.js';
import { idbStorage } from './idb-storage.js';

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
    merchants: Array.isArray(data.merchants) ? data.merchants.map(stripCard) : [],
    bosses: Array.isArray(data.bosses) ? data.bosses.map(stripCard) : [],
    locations: Array.isArray(data.locations) ? data.locations.map(stripCard) : []
  };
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
          // If stored merchants list has old mock data (fewer than 40 or old test IDs)
          if (!Array.isArray(parsed.merchants) || parsed.merchants.length < 40 || parsed.merchants.some(m => m.id === 'm_melentia')) {
            parsed.merchants = getInitialData().merchants;
          }
          if (Array.isArray(parsed.merchants)) {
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
            parsed.bosses.forEach(b => {
              if (!b.status) b.status = {};
              if (b.status.asceticCount === undefined) b.status.asceticCount = 0;
              if (b.status.isImportant === undefined) b.status.isImportant = false;
              const arenaDef = DS2_BOSS_ARENAS_DATA.find(a => `b_${a.id}` === b.id);
              if (arenaDef) {
                if (!b.originalBossName) b.originalBossName = arenaDef.originalBossName;
                if (!b.avatar || b.avatar.includes('arena_') || b.avatar.includes('bighat_logo') || b.id === 'b_vendrik') {
                  const bossDef = DS2_BOSSES.find(bd => bd.id === arenaDef.id);
                  if (bossDef) b.avatar = bossDef.icon;
                }
              }
              if (b.spawnedBoss && b.spawnedBoss.id && b.spawnedBoss.id !== 'unknown') {
                const liveBoss = DS2_BOSSES.find(db => db.id === b.spawnedBoss.id);
                if (liveBoss) {
                  b.spawnedBoss = { ...liveBoss };
                }
              }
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

  saveData(data) {
    try {
      const lightweight = stripImagesForLocalStorage(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lightweight));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  async initIdbSync() {
    try {
      const map = await idbStorage.getAllScreenshotsMap();
      let migratedCount = 0;
      ['merchants', 'bosses', 'locations'].forEach(tab => {
        if (Array.isArray(this.data[tab])) {
          this.data[tab].forEach(card => {
            if (Array.isArray(card.slots)) {
              card.slots.forEach(slot => {
                const key = `${tab}_${card.id}_${slot.id}`;
                if (map.has(key)) {
                  slot.image = map.get(key);
                } else if (slot.image && typeof slot.image === 'string' && slot.image.startsWith('data:image')) {
                  // Migrate legacy base64 from localStorage to IndexedDB
                  idbStorage.setScreenshot(key, slot.image);
                  migratedCount++;
                } else {
                  slot.image = null;
                }
              });
            }
            if (Array.isArray(card.assemblyBlocks)) {
              card.assemblyBlocks.forEach(block => {
                const key = `${tab}_${card.id}_assembly_${block.id}`;
                if (map.has(key)) {
                  block.image = map.get(key);
                } else if (block.image && typeof block.image === 'string' && block.image.startsWith('data:image')) {
                  idbStorage.setScreenshot(key, block.image);
                  migratedCount++;
                } else {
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

  resetRun() {
    idbStorage.clearAll();
    ['merchants', 'bosses', 'locations'].forEach(tab => {
      if (Array.isArray(this.data[tab])) {
        this.data[tab].forEach(card => {
          // 1. Сброс всех тегов
          card.tags = [];

          // 2. Сброс слотов к стартовым значениям (1 слот для боссов, 3 слота для торговцев и локаций)
          if (tab === 'bosses') {
            card.slots = [
              { id: "s1", label: "Слот 1", image: null }
            ];
          } else {
            card.slots = [
              { id: "s1", label: "Слот 1", image: null },
              { id: "s2", label: "Слот 2", image: null },
              { id: "s3", label: "Слот 3", image: null }
            ];
          }

          // 3. Сброс сборки скриншотов
          if (Array.isArray(card.assemblyBlocks)) {
            card.assemblyBlocks.forEach(b => idbStorage.deleteScreenshot(`${tab}_${card.id}_assembly_${b.id}`));
          }
          card.assemblyBlocks = [];
          card.isAssemblyMode = false;

          // 4. Сброс всех статусов
          if (tab === 'merchants') {
            card.status = { hasGift: false, isImportant: false };
          } else if (tab === 'bosses') {
            card.status = { asceticCount: 0, isImportant: false };
            card.spawnedBoss = { id: "unknown", name: "Не исследован (Нажмите для выбора)", icon: "❓", category: "Неизвестно" };
          } else if (tab === 'locations') {
            card.status = { explored: false, isImportant: false };
          } else {
            card.status = { isImportant: false };
          }
        });
      }
    });

    this.notify();
  }

  exportJson() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.data, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    const date = new Date().toISOString().slice(0, 10);
    downloadAnchor.setAttribute("download", `bighat_random_tracker_backup_${date}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  async importJson(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.merchants && parsed.bosses && parsed.locations) {
        await idbStorage.clearAll();
        ['merchants', 'bosses', 'locations'].forEach(tab => {
          if (Array.isArray(parsed[tab])) {
            parsed[tab].forEach(card => {
              if (Array.isArray(card.slots)) {
                card.slots.forEach(slot => {
                  if (slot.image && typeof slot.image === 'string' && slot.image.startsWith('data:image')) {
                    idbStorage.setScreenshot(`${tab}_${card.id}_${slot.id}`, slot.image);
                  }
                });
              }
              if (Array.isArray(card.assemblyBlocks)) {
                card.assemblyBlocks.forEach(block => {
                  if (block.image && typeof block.image === 'string' && block.image.startsWith('data:image')) {
                    idbStorage.setScreenshot(`${tab}_${card.id}_assembly_${block.id}`, block.image);
                  }
                });
              }
            });
          }
        });
        this.data = parsed;
        this.notify();
        return true;
      }
      throw new Error('Некорректная структура файла');
    } catch (err) {
      console.error('Import error:', err);
      return false;
    }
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

  // Set spawned boss in boss arena
  setSpawnedBoss(cardId, boss) {
    const card = this.getCard('bosses', cardId);
    if (!card) return false;
    card.spawnedBoss = boss;
    this.notify();
    return true;
  }

  // Toggle status indicator (e.g. checkbox in card)
  toggleStatus(tab, cardId, statusKey) {
    const card = this.getCard(tab, cardId);
    if (!card) return false;
    if (!card.status) card.status = {};

    if (statusKey === 'isImportant') {
      const nextVal = !card.status.isImportant;
      card.status.isImportant = nextVal;
      card.status.importantAt = nextVal ? Date.now() : 0;
    } else if (statusKey === 'asceticCount') {
      const current = typeof card.status.asceticCount === 'number' ? card.status.asceticCount : 0;
      card.status.asceticCount = current >= 8 ? 0 : current + 1;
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

  // Add custom card
  addCard(tab, cardData) {
    if (!this.data[tab]) return false;
    const starterSlots = tab === 'bosses'
      ? [{ id: "s1", label: "Слот 1", image: null }]
      : [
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
    card.isAssemblyMode = forcedState !== undefined ? Boolean(forcedState) : !card.isAssemblyMode;
    if (!Array.isArray(card.assemblyBlocks)) {
      card.assemblyBlocks = [];
    }
    this.notify();
    return card.isAssemblyMode;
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
