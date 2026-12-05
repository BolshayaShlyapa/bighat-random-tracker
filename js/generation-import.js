import {generations} from './randomizer-data.js';
import {storage} from './storage.js';
import {idbStorage} from './idb-storage.js';
import {confirmDialog} from './confirm-dialog.js';
import {formatDateTime, getLang, localizeBackendError, subscribeLang, t} from './i18n.js';

const el=id=>document.getElementById(id);
const paramNames=['ShopLineupParam.param','ItemParam.param'];
const pathFor=kind=>localStorage.getItem('bighat_generation_'+kind);
const getDirectoryLabel = kind => kind === 'sheets' ? t('settings.sheetsLabel') : t('settings.paramsLabel');

function setGenerationStatus(message = '', tone = 'info') {
  const statusEl = el('rz-status');
  if (!statusEl) return;
  const text = message ? String(message) : '';
  statusEl.textContent = text;
  if (text) statusEl.dataset.tone = tone;
  else delete statusEl.dataset.tone;
}

function syncConnectionBadge(state) {
  const badge = el('rz-connection-badge');
  if (!badge) return;
  badge.dataset.state = state;
  if (state === 'ready') badge.textContent = t('settings.statusConnected');
  else if (state === 'error') badge.textContent = t('settings.statusError');
  else badge.textContent = t('settings.statusSetup');
}

function invoke(command,args) {
  if (!window.__TAURI__?.core) throw new Error(t('rz.desktopOnly'));
  return window.__TAURI__.core.invoke(command,args);
}
async function inspect(kind) {
  const root=pathFor(kind);
  const status=el('rz-'+kind+'-path');
  try {
    if(!root) throw new Error(t('rz.chooseFolderPrompt', { label: getDirectoryLabel(kind) }));
    const files=await invoke('list_generation_files',{root,kind});
    const missing=kind==='params' ? paramNames.filter(n=>!files.some(f=>f.name===n)) :
      ['items','enemies'].filter(prefix=>!files.some(f=>f.name.startsWith(prefix))).map(prefix=>prefix+'*.txt');
    if(missing.length) throw new Error(t('rz.missingFiles', { files: missing.join(', ') }));
    if (status) {
      status.textContent=root+' · '+t('rz.filesReady');
      status.dataset.state = 'ready';
    }
    return files;
  } catch(err) {
    const localizedErr = localizeBackendError(err?.message || err);
    const message=(root ? root+' — ' : '')+localizedErr;
    if (status) {
      status.textContent=message;
      status.dataset.state = root ? 'error' : 'empty';
    }
    throw new Error(message);
  }
}
async function discover() {
  const results=await Promise.allSettled([inspect('sheets'),inspect('params')]);
  const failed=results.find(r=>r.status==='rejected');
  if(failed) throw failed.reason;
  const [sheets,params]=results.map(r=>r.value);
  const runs=generations(sheets), latest=runs[0];
  const lastEnemy=sheets.filter(s=>s.name.startsWith('enemies')).sort((a,b)=>b.name.localeCompare(a.name))[0];
  if(!latest?.enemy || latest.enemy.name!==lastEnemy?.name) throw new Error(t('rz.noUnambiguousPair'));
  const sources=[latest.file,...paramNames.map(name=>params.find(f=>f.name===name)),latest.enemy]
    .map((f,i)=>({...f,root:f.root ?? pathFor(i===1 || i===2?'params':'sheets')}));
  return {time:latest.time,sources};
}
async function read(source,headerOnly=false) {
  const bytes=await invoke('read_generation_file',{root:source.root,name:source.name,headerOnly});
  return new File([bytes],source.name,{lastModified:source.modified});
}
let revision=0;
let lastDiscoveredTime=null;
let isCheckingFreshness=false;
let outdatedInfo=null;

function formatGenTimestamp(value) {
  if (value === null || value === undefined || value === '') return { date: '--.--.----', time: '--:--' };
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { date: '--.--.----', time: '--:--' };
  const pad = n => String(n).padStart(2, '0');
  return {
    date: `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`
  };
}

function setOutdatedVisualState(outdated, newerTime = null) {
  outdatedInfo = outdated ? { newerTime } : null;
  const block = el('gen-status-block');
  const newRunBtn = el('btn-new-run');
  if (block) block.dataset.genState = outdated ? 'outdated' : 'idle';
  if (newRunBtn) newRunBtn.classList.toggle('btn-new-run-glow', Boolean(outdated));
  updateGenerationStatusBadge();
}

export function isGenerationOutdated() {
  return Boolean(outdatedInfo);
}

export function clearGenerationOutdated() {
  setOutdatedVisualState(false);
}

export function updateGenerationStatusBadge(fallbackTime = null) {
  if (fallbackTime !== null && fallbackTime !== undefined) {
    lastDiscoveredTime = fallbackTime;
  }
  const dateEl = el('gen-status-date');
  const timeEl = el('gen-status-time');
  const block = el('gen-status-block');
  const checkBtn = el('gen-status-check');
  const current = storage.data.randomizer;
  const activeTimestamp = current?.generatedAt ?? lastDiscoveredTime ?? null;
  const { date, time } = formatGenTimestamp(activeTimestamp);
  if (dateEl) dateEl.textContent = date;
  if (timeEl) timeEl.textContent = time;

  let tooltip;
  if (outdatedInfo) {
    const nextFormatted = formatGenTimestamp(outdatedInfo.newerTime);
    tooltip = t('rz.tooltipOutdated', { date: nextFormatted.date, time: nextFormatted.time });
  } else if (current?.generatedAt) {
    tooltip = t('rz.tooltipCurrent', { date, time });
  } else if (lastDiscoveredTime) {
    tooltip = t('rz.tooltipLatest', { date, time });
  } else {
    tooltip = t('rz.tooltipIdle');
  }
  if (checkBtn) checkBtn.setAttribute('aria-label', tooltip);
  else if (block) block.setAttribute('aria-label', tooltip);
}

export async function checkGenerationFreshness() {
  if (isCheckingFreshness) return { status: 'busy' };
  const block = el('gen-status-block');
  isCheckingFreshness = true;
  if (block) block.dataset.genState = 'checking';
  const minBlink = new Promise(resolve => setTimeout(resolve, 480));
  try {
    const [{ time, sources }] = await Promise.all([discover(), minBlink]);
    const seeds = await Promise.all([sources[0], sources[3]].map(async source => {
      const header = await (await read(source, true)).text();
      return header.match(/^#SEED[ \t]+(\d+)\s*$/m)?.[1] || t('rz.seedNotFound');
    }));
    const latestItemName = sources[0]?.name;
    const latestEnemyName = sources[3]?.name;
    const current = storage.data.randomizer;
    let isOutdated = false;
    if (current) {
      const currentTime = new Date(current.generatedAt).getTime();
      isOutdated = Boolean(
        latestItemName !== current.file ||
        latestEnemyName !== current.enemy ||
        seeds[0] !== current.itemSeed ||
        seeds[1] !== current.enemySeed ||
        (Number.isFinite(currentTime) && time > currentTime)
      );
    } else {
      const alreadyPlayed = (storage.data.generationHistory || []).some(
        h => h.itemSeed === seeds[0] && h.enemySeed === seeds[1]
      );
      isOutdated = !alreadyPlayed;
    }
    lastDiscoveredTime = time;
    setOutdatedVisualState(isOutdated, time);
    return { status: isOutdated ? 'outdated' : 'current', time, seeds };
  } catch (err) {
    await minBlink;
    setOutdatedVisualState(false);
    return { status: 'error', message: String(err?.message || err) };
  } finally {
    isCheckingFreshness = false;
  }
}

async function refreshPaths() {
  const current=++revision;
  try {
    const {time,sources}=await discover();
    const seeds=await Promise.all([sources[0],sources[3]].map(async source=>{
      const header=await (await read(source,true)).text();
      return header.match(/^#SEED[ \t]+(\d+)\s*$/m)?.[1] || t('rz.seedNotFound');
    }));
    if(current===revision) {
      const latestEl = el('rz-latest');
      if (latestEl) {
        latestEl.textContent=formatDateTime(time)+
          ' · Item seed '+seeds[0]+' · Enemy seed '+seeds[1];
        latestEl.dataset.state = 'ready';
      }
      syncConnectionBadge('ready');
      updateGenerationStatusBadge(time);
    }
  } catch(err) {
    if(current===revision) {
      lastDiscoveredTime = null;
      const latestEl = el('rz-latest');
      const hasBothFolders = Boolean(pathFor('sheets') && pathFor('params'));
      if (latestEl) {
        if (!hasBothFolders) {
          latestEl.textContent = t('rz.latestSetupHint');
          latestEl.dataset.state = 'empty';
        } else {
          latestEl.textContent = localizeBackendError(err?.message || err);
          latestEl.dataset.state = 'error';
        }
      }
      syncConnectionBadge(hasBothFolders ? 'error' : 'empty');
      updateGenerationStatusBadge();
    }
  }
}
function readImport(data) {
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./randomizer-worker.js',import.meta.url),{type:'module'});
    worker.onerror=e=>{worker.terminate();reject(new Error(e.message));};
    worker.onmessage=({data})=>{worker.terminate();data.error ? reject(new Error(data.error)) : resolve(data.result);};
    worker.postMessage({ ...data, lang: getLang() });
  });
}

export function hasConfiguredGenerationFolders() {
  return Boolean(window.__TAURI__?.core && pathFor('sheets') && pathFor('params'));
}

async function loadGenerationSnapshot() {
  const before=await discover();
  const files=await Promise.all(before.sources.map(s=>read(s)));
  const history=[...(storage.data.generationHistory || []),storage.data.randomizer].filter(Boolean);
  let snapshot;
  try {
    snapshot=await readImport({file:files[0],shop:files[1],item:files[2],enemy:files[3],time:before.time,
      history:history.map(h=>h.hashes).filter(Array.isArray)});
  } catch(err) {throw err;}
  const after=await discover();
  if(JSON.stringify(before)!==JSON.stringify(after)) throw new Error(t('rz.filesChangedMidRead'));
  snapshot.shops=Object.groupBy(snapshot.entries,e=>e.merchant);
  const entries=snapshot.entries;
  snapshot.report=t('rz.genReport', {
    entries: entries.length,
    priced: entries.filter(e=>e.price!=null).length,
    icons: entries.filter(e=>e.iconFile).length,
    issues: entries.filter(e=>e.issue).length,
    bosses: snapshot.bosses.length,
    locations: snapshot.locations.length,
    method: snapshot.validation.method,
    ms: snapshot.importMs
  });
  delete snapshot.entries;
  return {snapshot, history};
}

export async function attachGenerationToCurrentRun() {
  const {snapshot}=await loadGenerationSnapshot();
  await storage.attachRandomizer(snapshot);
  setGenerationStatus(t('rz.importedToCurrent'), 'success');
  clearGenerationOutdated();
  return snapshot;
}

export async function upgradeActiveGenerationIfNeeded() {
  if (!hasConfiguredGenerationFolders()) return false;
  try {
    const current = storage.data.randomizer;
    if (!current || (current.parserVersion || 0) >= 2) return false;
    const { sources } = await discover();
    const seeds = await Promise.all([sources[0], sources[3]].map(async source => {
      const header = await (await read(source, true)).text();
      return header.match(/^#SEED[ \t]+(\d+)\s*$/m)?.[1] || '';
    }));
    if (seeds[0] !== current.itemSeed || seeds[1] !== current.enemySeed) return false;
    const { snapshot } = await loadGenerationSnapshot();
    await storage.attachRandomizer(snapshot, { silent: true });
    return true;
  } catch {
    return false;
  }
}

export async function loadNewerGenerationIfAvailable() {
  if (!hasConfiguredGenerationFolders()) return null;
  try {
    const { time, sources } = await discover();
    const seeds = await Promise.all([sources[0], sources[3]].map(async source => {
      const header = await (await read(source, true)).text();
      return header.match(/^#SEED[ \t]+(\d+)\s*$/m)?.[1] || t('rz.seedNotFound');
    }));
    const current = storage.data.randomizer;
    let hasNewer = false;
    if (current) {
      const currentTime = new Date(current.generatedAt).getTime();
      hasNewer = Boolean(
        sources[0]?.name !== current.file ||
        sources[3]?.name !== current.enemy ||
        seeds[0] !== current.itemSeed ||
        seeds[1] !== current.enemySeed ||
        (Number.isFinite(currentTime) && time > currentTime)
      );
    } else {
      hasNewer = !(storage.data.generationHistory || []).some(
        h => h.itemSeed === seeds[0] && h.enemySeed === seeds[1]
      );
    }
    if (!hasNewer) return null;
    const { snapshot } = await loadGenerationSnapshot();
    return snapshot;
  } catch {
    return null;
  }
}

export async function startGeneration({ archive = false } = {}) {
  const {snapshot, history}=await loadGenerationSnapshot();
  if(history.some(h=>h.itemSeed===snapshot.itemSeed && h.enemySeed===snapshot.enemySeed))
    throw new Error(t('rz.alreadyImported'));
  await storage.startRun(snapshot, { archive });
  clearGenerationOutdated();
}

export function showGenerationError(error) {
  el('settings-modal').classList.remove('modal-hidden');
  setGenerationStatus(localizeBackendError(error?.message || error), 'error');
  void refreshPaths();
  void archives();
}

async function archives() {
  const keys=await idbStorage.runArchives();
  const list=el('rz-archives');
  list.replaceChildren(...keys.map(key=>new Option(formatDateTime(key.split('/')[1]),key)));
  if(await idbStorage.getRandomizer('backup')) list.add(new Option(t('rz.backupBeforeUpdate'),'backup'));
  const hasArchives = list.options.length > 0;
  el('rz-backup').disabled = !hasArchives;
  const restoreBtn = el('rz-restore-archive');
  if (restoreBtn) restoreBtn.disabled = !hasArchives;
}
export function bindGenerationSettings() {
  for(const kind of ['sheets','params']) el('rz-'+kind).onclick=async()=>{
    try {
      const root=await invoke('choose_generation_directory');
      if(root) {
        localStorage.setItem('bighat_generation_'+kind,root);
        setGenerationStatus('');
        await refreshPaths();
      }
    } catch(err) {showGenerationError(err);}
  };
  el('rz-rescan').onclick=refreshPaths;
  el('btn-settings').addEventListener('click',()=>{setGenerationStatus('');void refreshPaths();void archives();});
  const startGenBtn=el('rz-start-generation');
  if (startGenBtn) startGenBtn.onclick=async()=>{
    if (startGenBtn.disabled) return;
    const busy=el('rz-busy');
    startGenBtn.disabled=true;
    const busyTimer=setTimeout(()=>{ if(busy && !busy.open) busy.showModal(); }, 250);
    try {
      await startGeneration({ archive: true });
      setGenerationStatus('');
      el('settings-modal').classList.add('modal-hidden');
      window.dispatchEvent(new CustomEvent('bighat:generation-started'));
    } catch(err) {
      showGenerationError(err);
    } finally {
      clearTimeout(busyTimer);
      if (busy?.open) busy.close();
      startGenBtn.disabled=false;
    }
  };
  const importCurrentBtn=el('rz-import-current');
  if (importCurrentBtn) importCurrentBtn.onclick=async()=>{
    const busy=el('rz-busy');
    const busyTimer=setTimeout(()=>{ if(busy && !busy.open) busy.showModal(); }, 250);
    try {
      await attachGenerationToCurrentRun();
      el('settings-modal').classList.add('modal-hidden');
    } catch(err) {showGenerationError(err);} finally {
      clearTimeout(busyTimer);
      if (busy?.open) busy.close();
    }
  };
  el('rz-backup').onclick=async()=>{
    const backup=await idbStorage.getRandomizer(el('rz-archives').value);
    if(!backup) return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(backup)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;
    link.download='bighat-'+backup.savedAt.replace(/:/g,'-')+'.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const restoreBtn = el('rz-restore-archive');
  if (restoreBtn) restoreBtn.onclick = async () => {
    const key = el('rz-archives').value;
    if (!key) return;
    const backup = await idbStorage.getRandomizer(key);
    if (!backup) return;
    if (!await confirmDialog.confirm({
      title: t('rz.restoreConfirmTitle'),
      message: t('rz.restoreConfirmMessage'),
      details: t('rz.restoreConfirmDetails'),
      confirmText: t('common.restore'),
      cancelText: t('common.cancel')
    })) return;
    const res = await storage.loadRun(backup);
    if (res.success) {
      setGenerationStatus(t('rz.restoreSuccess'), 'success');
      el('settings-modal').classList.add('modal-hidden');
    } else {
      showGenerationError(res.error || t('rz.restoreFailed'));
    }
  };
  storage.subscribe(() => updateGenerationStatusBadge());
  subscribeLang(() => {
    updateGenerationStatusBadge();
    void refreshPaths();
    void archives();
  });
  updateGenerationStatusBadge();
  void refreshPaths();
  void archives();
}
