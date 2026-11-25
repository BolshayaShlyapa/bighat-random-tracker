import { TIERLIST_MANIFEST } from './tierlists-data.js';

const STORAGE_KEY = 'bighat_active_tierlist';
const normItemName = (s) => String(s || '').toLowerCase().replace(/[,.\-']/g, ' ').replace(/\s+/g, ' ').trim();

const PROFILES = new Map();
for (const group of TIERLIST_MANIFEST.groups || []) {
  for (const profile of group.profiles || []) {
    PROFILES.set(profile.id, {
      ...profile,
      groupId: group.id,
      groupLabel: group.label,
      itemIdSet: new Set(Array.isArray(profile.itemIds) ? profile.itemIds : []),
      nameSet: new Set((Array.isArray(profile.names) ? profile.names : []).map(normItemName).filter(Boolean))
    });
  }
}

const listeners = new Set();

function readStoredId() {
  try {
    if (typeof localStorage === 'undefined') return 'none';
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw && PROFILES.has(raw) ? raw : 'none';
  } catch {
    return 'none';
  }
}

let activeTierlistId = readStoredId();

export function getTierlistGroups() {
  return (TIERLIST_MANIFEST.groups || []).map(group => ({
    ...group,
    profiles: (group.profiles || []).map(p => PROFILES.get(p.id)).filter(Boolean)
  }));
}

export function getTierlistById(id) {
  if (!id || id === 'none') return null;
  return PROFILES.get(id) || null;
}

export function getActiveTierlistId() {
  return activeTierlistId;
}

export function getActiveTierlist() {
  return getTierlistById(activeTierlistId);
}

export function setActiveTierlistId(id) {
  const next = id && PROFILES.has(id) ? id : 'none';
  if (next === activeTierlistId) return activeTierlistId;
  activeTierlistId = next;
  try {
    if (typeof localStorage !== 'undefined') {
      if (next === 'none') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, next);
    }
  } catch {}
  for (const fn of listeners) {
    try {
      fn(activeTierlistId, getActiveTierlist());
    } catch (err) {
      console.error('Tierlist subscriber error:', err);
    }
  }
  return activeTierlistId;
}

export function subscribeTierlist(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isTierlistFavorite(entry, tierlistOverride = undefined) {
  if (!entry) return false;
  const profile = tierlistOverride !== undefined ? tierlistOverride : getActiveTierlist();
  if (!profile) return false;
  const itemId = entry.itemId ?? entry.equipId;
  if (Number.isInteger(itemId) && profile.itemIdSet.has(itemId)) return true;
  const name = normItemName(entry.name);
  if (name && profile.nameSet.has(name)) return true;
  return false;
}
