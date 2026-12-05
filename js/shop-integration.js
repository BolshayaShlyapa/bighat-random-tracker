import {attachGenerationToCurrentRun, bindGenerationSettings, hasConfiguredGenerationFolders, showGenerationError} from './generation-import.js';
import {getItemCategory, getTradeSoulInfo, resolveArenaBosses, sortShopEntries} from './randomizer-data.js';
import {DS2_BOSSES} from './mock-data.js';
import {drawCard} from './shop-cards.js';
import {supportsLocationItems, loadLocationItemCatalog, getLocationEntries, drawLocationCard} from './location-items.js';
import {translateLocationDescription} from './location-translations.js';
import {storage} from './storage.js';
import {getActiveTierlist, isTierlistFavorite, subscribeTierlist} from './tierlists.js';
import {getLang, getShopCategoryLabel, getItemDisplayName, isEn, subscribeLang, t} from './i18n.js';

const merchants = Object.fromEntries(Object.entries({
  staraya_torgovka_melentiya:'Merchant Hag Melentia', torgovets_brony_maglin:'Maughlin the Armourer',
  torgovka_rudoy_hloenn:'Stone Trader Chloanne', agdeyn_khranitel_sklepa:'Grave Warden Agdayne',
  vozhd_vengarl:'Head of Vengarl', grandal_idushchiy_vo_tme:'Darkdiver Grandahl',
  kantsler_vellager:'Chancellor Wellager', karkhillion_fold:'Carhillion of the Fold',
  korolevskiy_mag_navlaan:'Royal Sorcerer Navlaan', kromvel_izbavitel:'Cromwell the Pardoner',
  krysinyy_korol:'The Rat King', kuznets_lenigrast:'Blacksmith Lenigrast',
  lestnichiy_gilligan:'Laddersmith Gilligan', lisiya_iz_lindelta:'Licia of Lindeldt',
  magerold_iz_lanafir:'Magerold of Lanafir', makdaff_tverdaya_ruka:'Steady Hand McDuff',
  malyutka_gren:'Titchy Gren', milaya_shalkuar:'Sweet Shalquoir', odinokiy_gavlan:'Lonesome Gavlan',
  oruzheynik_ornifeks:'Weaponsmith Ornifex', rozabet_iz_melfii:'Rosabeth of Melfia',
  siniy_strazh_targrey:'Blue Sentinel Targray', streyd_iz_olafisa:'Straid of Olaphis', felkin_izgoy:'Felkin the Outcast'
}).map(([slug,name])=>['m_'+slug,name]));
const el=id=>document.getElementById(id);
export const MERCHANT_ID_BY_NAME = new Map(Object.entries(merchants).map(([id, name]) => [name.toLowerCase(), id]));
export { supportsLocationItems };

export function drawTile(entry, options = {}) {
  return entry?.hidePrice ? drawLocationCard(entry, options) : drawCard(entry, options);
}

export function supportsShop(card) {
  return Object.hasOwn(merchants, card.id);
}
function summary() {
  const snapshot=storage.data.randomizer;
  if (!snapshot) return t('rz.noGeneration');
  const reportText = formatSnapshotReport(snapshot);
  return [snapshot.file, 'Item seed ' + (snapshot.itemSeed ?? 'Unknown'),
    'Enemy seed ' + (snapshot.enemySeed ?? 'Unknown'), reportText,
    snapshot.trusted ? '' : t('rz.untrustedNote')].filter(Boolean).join('\n');
}
function formatSnapshotReport(snapshot) {
  if (!snapshot) return '';
  if (snapshot.shops && Array.isArray(snapshot.bosses) && Array.isArray(snapshot.locations)) {
    const entries = Object.values(snapshot.shops).flat();
    const method = snapshot.validation?.method;
    const localizedMethod = isEn()
      ? (method === 'Сохранённые SHA-256 и магазинные слоты' ? t('worker.validationKnown') : method === 'Время записи и магазинные слоты' ? t('worker.validationTimestamps') : (method || ''))
      : (method === 'Saved SHA-256 and shop slots' ? t('worker.validationKnown') : method === 'Timestamps and shop slots' ? t('worker.validationTimestamps') : (method || ''));
    return t('rz.genReport', {
      entries: entries.length,
      priced: entries.filter(e => e.price != null).length,
      icons: entries.filter(e => e.iconFile).length,
      issues: entries.filter(e => e.issue).length,
      bosses: snapshot.bosses.length,
      locations: snapshot.locations.length,
      method: localizedMethod,
      ms: snapshot.importMs ?? 0
    });
  }
  return snapshot.report || '';
}
export function initIntegration() {
  const mode=el('rz-mode');
  const scaleInput = el("rz-scale"), scaleValue = el("rz-scale-value");
  function applyScale(val) {
    val = Math.max(48, Math.min(100, Number(val) || 64));
    document.documentElement.style.setProperty("--rz-item-size", val + "px");
    if (scaleInput) scaleInput.value = val;
    if (scaleValue) scaleValue.textContent = val + "px";
    localStorage.setItem("bighat_rz_scale", String(val));
  }
  const savedScale = localStorage.getItem("bighat_rz_scale") || 64;
  applyScale(savedScale);
  if (scaleInput) scaleInput.oninput = () => applyScale(scaleInput.value);
  function refresh() {
    el('rz-stats').textContent=summary();
    const spoiler=mode.value==='spoiler', snapshot=storage.data.randomizer;
    const list=el('rz-report');
    list.hidden=!spoiler || !snapshot;
    list.textContent=spoiler && snapshot ? Object.entries(snapshot.shops).map(([name,entries])=>
      name+'\n'+entries.map(e=>[e.name, e.trade?t('rz.spoonerTrade',{soul:getTradeSoulInfo(e).full}):t('rz.spoonerBuy'), e.trade?'':e.condition, e.price ?? 'Unknown',
        e.issue ? t('rz.spoilerIssueLine',{issue:e.issue,line:e.line,original:e.original,rowId:e.candidates?.join(', ') || 'Unknown'}) : '',
        !e.iconFile?t('rz.spoilerNoIcon',{id:e.iconId ?? 'Unknown'}):''].filter(Boolean).join(' · ')).join('\n')).join('\n\n')+
      '\n'+snapshot.diagnostics.map(d=>d.line+' '+d.raw).join('\n') : '';
  }
  mode.value=localStorage.getItem('bighat_randomizer_mode') || 'discovery';
  mode.onchange=()=>{localStorage.setItem('bighat_randomizer_mode',mode.value);refresh();};
  storage.subscribe(refresh); refresh();
  bindGenerationSettings();
  subscribeTierlist(() => refreshVisibleTierlistStars());
  subscribeLang(() => { refresh(); refreshVisibleTierlistStars(); });
}

const TIER_STAR_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;

export function syncThumbTierStar(thumbEl, entry) {
  if (!thumbEl || !entry) return;
  const fav = isTierlistFavorite(entry);
  const purchased = Boolean(entry.purchased);
  thumbEl.classList.toggle('is-tier-fav', fav);
  thumbEl.classList.toggle('is-purchased', purchased);
  let starEl = thumbEl.querySelector(':scope > .rz-tier-star');
  if (fav) {
    if (!starEl) {
      starEl = document.createElement('span');
      starEl.className = 'rz-tier-star';
      starEl.setAttribute('aria-hidden', 'true');
      starEl.innerHTML = TIER_STAR_SVG;
      thumbEl.append(starEl);
    }
  } else if (starEl) {
    starEl.remove();
  }
}

export function refreshVisibleTierlistStars() {
  const active = getActiveTierlist();
  document.querySelectorAll('.rz-thumb').forEach(thumb => {
    const entry = thumb.shopEntry;
    if (!entry) return;
    syncThumbTierStar(thumb, entry);
    const desc = itemDescription(entry);
    thumb.setAttribute('aria-label', desc);
    const canvas = thumb.querySelector('canvas');
    if (canvas) {
      const purchased = Boolean(entry.purchased);
      const soulFull = entry.trade ? getTradeSoulInfo(entry).full : '';
      const tradeDesc = entry.trade ? t('shop.tradePrefix') + soulFull : '';
      const fav = isTierlistFavorite(entry, active);
      canvas.setAttribute('aria-label', [
        getItemDisplayName(entry),
        purchased ? '0' : (entry.quantity ?? '?'),
        purchased ? (entry.hidePrice ? t('shop.collected') : t('shop.purchased')) : (entry.hidePrice ? '' : (tradeDesc || (entry.price ?? 'Unknown'))),
        fav && active ? '★ ' + active.label : ''
      ].filter(Boolean).join(' · '));
    }
  });
}

export function itemDescription(entry) {
  const displayName = getItemDisplayName(entry);
  if (entry.purchased) {
    if (entry.hidePrice) {
      return [
        displayName,
        entry.asceticMarked ? t('shop.markedAsceticLoc') : '',
        entry.marked ? t('shop.markedImportantLoc') : '',
        t('shop.collectedZero'),
        t('shop.doubleClickReturnLoc')
      ].filter(Boolean).join('\n');
    }
    return [
      displayName,
      t('shop.purchasedZero'),
      t('shop.doubleClickReturnShop')
    ].join('\n');
  }
  const soulFull = entry.trade ? getTradeSoulInfo(entry).full : '';
  const activeTier = isTierlistFavorite(entry) ? getActiveTierlist() : null;
  if (entry.hidePrice) {
    return [
      displayName,
      activeTier ? t('tierlist.favLabel', { label: activeTier.label }) : '',
      entry.asceticMarked ? t('shop.markedAsceticLoc') : '',
      entry.marked ? t('shop.markedImportantLoc') : '',
      entry.description ? t('shop.placePrefix') + translateLocationDescription(entry.description) : '',
      t('shop.qtyPrefix') + (entry.quantity ?? '?')
    ].filter(Boolean).join('\n');
  }
  return [
    displayName,
    activeTier ? t('tierlist.favLabel', { label: activeTier.label }) : '',
    entry.marked ? t('shop.markedBuyShop') : '',
    entry.trade ? t('shop.requiresPrefix') + soulFull : '',
    t('shop.qtyPrefix') + (entry.quantity ?? '?'),
    entry.trade ? (entry.price != null ? t('shop.surcharge', { price: entry.price, free: entry.freeFirstTrade ? t('shop.freeFirstTrade') : '' }) : t('shop.noSurcharge')) : t('shop.soulsPrefix') + (entry.price ?? 'Unknown')
  ].filter(Boolean).join('\n');
}

export async function previewShop(card) {
  let snapshot=storage.data.randomizer;
  if (!snapshot) {
    if (hasConfiguredGenerationFolders()) {
      const busy=el('rz-busy');
      busy?.showModal();
      try {
        snapshot=await attachGenerationToCurrentRun();
      } catch (err) {
        showGenerationError(err);
        return false;
      } finally {
        busy?.close();
      }
    } else {
      showGenerationError(t('rz.needGenShop'));
      return false;
    }
  }
  const rawEntries=snapshot.shops?.[merchants[card.id]];
  if (!rawEntries?.length) throw new Error(t('rz.noMerchantEntries'));
  const entries=sortShopEntries(rawEntries);
  if (snapshot!==storage.data.randomizer || !storage.data.merchants.includes(card)) return false;
  const generation=snapshot.hashes[0], same=card.shopGeneration===generation;
  const existing=Array.isArray(card.shopItems) ? card.shopItems : [];
  const present=new Set(existing.filter(b=>b.shopEntry).map(b=>b.shopEntry.line));
  const previous=new Set(card.shopLines ?? present);
  const added=entries.filter(e=>!previous.has(e.line));
  const itemsByLine=new Map(entries.map(e=>[e.line,e]));
  const makeBlock=e=>({id:'rz_'+e.line,shopEntry:e});
  const fullMode = !same || present.size === 0;
  card.shopItems=fullMode ? entries.map(makeBlock) :
    [...existing.filter(b=>b.shopEntry && itemsByLine.has(b.shopEntry.line))
      .map(b=>{
        const fresh = itemsByLine.get(b.shopEntry.line);
        return {...b,shopEntry: {
          ...fresh,
          ...(b.shopEntry.purchased ? {purchased: true} : {}),
          ...(b.shopEntry.marked && !b.shopEntry.purchased ? {marked: true} : {})
        }};
      }),...added.map(makeBlock)];
  card.shopLines=entries.map(e=>e.line);
  card.shopGeneration=generation; card.isAutoShop=true; card.isAssemblyMode=false;
  storage.notify();
  return true;
}

export function canAutoExploreBosspit() {
  return Boolean(storage.data.randomizer?.bosses?.length || hasConfiguredGenerationFolders());
}

export async function exploreBossArena(card) {
  if (!card) return { status: 'error' };
  if (card.spawnedBoss && card.spawnedBoss.id && card.spawnedBoss.id !== 'unknown' && card.isBossSlotsMode) {
    storage.setBossSlotsMode(card.id, false);
    return { status: 'resolved' };
  }
  let snapshot = storage.data.randomizer;
  if (!snapshot?.bosses?.length) {
    if (hasConfiguredGenerationFolders()) {
      const busy = el('rz-busy');
      busy?.showModal();
      try {
        snapshot = await attachGenerationToCurrentRun();
      } catch (err) {
        showGenerationError(err);
        return { status: 'error' };
      } finally {
        busy?.close();
      }
    } else {
      showGenerationError(t('rz.needGenBoss'));
      return { status: 'error' };
    }
  }
  const resolved = resolveArenaBosses(card.id, snapshot?.bosses, DS2_BOSSES);
  if (!resolved.length) {
    showGenerationError(t('rz.noBosspitEntry'));
    return { status: 'error' };
  }
  storage.setSpawnedBoss(card.id, resolved);
  return { status: 'resolved', bosses: resolved };
}

/**
 * Populates a location card with all randomized items grouped by category (without prices).
 */
export async function previewLocationItems(card) {
  if (!card) return false;
  let snapshot = storage.data.randomizer;
  if (!snapshot) {
    if (hasConfiguredGenerationFolders()) {
      const busy = el('rz-busy');
      busy?.showModal();
      try {
        snapshot = await attachGenerationToCurrentRun();
      } catch (err) {
        showGenerationError(err);
        return false;
      } finally {
        busy?.close();
      }
    } else {
      showGenerationError(t('rz.needGenLocation'));
      return false;
    }
  }
  await loadLocationItemCatalog();
  const entries = getLocationEntries(card.id, snapshot);
  if (!entries.length) throw new Error(t('rz.noLocationEntries'));
  if (snapshot !== storage.data.randomizer || !storage.data.locations.includes(card)) return false;

  const generation = snapshot.hashes?.[0] || 'legacy';
  const same = card.shopGeneration === generation;
  const existing = Array.isArray(card.shopItems) ? card.shopItems : [];
  const present = new Set(existing.filter(b => b.shopEntry).map(b => b.shopEntry.line));
  const previous = new Set(card.shopLines ?? present);
  const added = entries.filter(e => !previous.has(e.line));
  const itemsByLine = new Map(entries.map(e => [e.line, e]));
  const makeBlock = e => ({ id: 'rz_' + e.line, shopEntry: e });
  const fullMode = !same || present.size === 0;
  card.shopItems = fullMode ? entries.map(makeBlock) : [
    ...existing.filter(b => b.shopEntry && itemsByLine.has(b.shopEntry.line)).map(b => {
      const fresh = itemsByLine.get(b.shopEntry.line);
      return {
        ...b,
        shopEntry: {
          ...fresh,
          ...(b.shopEntry.purchased ? { purchased: true } : {}),
          ...(b.shopEntry.marked && !b.shopEntry.purchased ? { marked: true } : {}),
          ...(b.shopEntry.asceticMarked ? { asceticMarked: true } : {})
        }
      };
    }),
    ...added.map(makeBlock)
  ];
  card.shopLines = entries.map(e => e.line);
  card.shopGeneration = generation;
  card.isAutoShop = true;
  card.isAssemblyMode = false;
  storage.notify();
  return true;
}

const lazyTiles=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) if(isIntersecting) {
    lazyTiles.unobserve(target);
    drawTile(target.shopEntry).then(tile=>{
      target.replaceChildren(tile);
      syncThumbTierStar(target, target.shopEntry);
    }).catch(()=>{target.textContent=target.shopEntry.name;});
  }
});
export function shopTileCacheKey(card, entry) {
  return [
    getLang(),
    card?.id || '',
    card?.shopGeneration || '',
    entry?.line ?? '',
    entry?.purchased ? 1 : 0,
    entry?.quantity ?? '',
    entry?.price ?? '',
    entry?.iconId ?? '',
    entry?.name ?? ''
  ].join('|');
}

export function collectRenderedShopCanvases(rootEl) {
  const map = new Map();
  if (!rootEl) return map;
  rootEl.querySelectorAll('.rz-thumb[data-rz-cache-key]').forEach(thumb => {
    const key = thumb.dataset.rzCacheKey;
    const canvas = thumb.querySelector(':scope > canvas');
    if (key && canvas) {
      map.set(key, canvas);
    }
  });
  return map;
}

export function detachShopTiles() {lazyTiles.disconnect();}
export function attachShopTiles(cardEl,card,preservedCanvases=null) {
  const list=cardEl.querySelector('.rz-shop-list');
  if (!list) return;
  const tileEls=Array.from(cardEl.querySelectorAll('.rz-thumb'));
  if (!tileEls.length) return;
  const firstItem=tileEls[0].closest('[data-index]');
  const anchor=document.createComment('rz-cat-anchor');
  if (firstItem && firstItem.parentNode===list) list.insertBefore(anchor, firstItem);
  else list.append(anchor);
  const groups=new Map();
  for(const tile of tileEls) {
    const itemEl=tile.closest('[data-index]');
    const block=card.shopItems?.[Number(itemEl.dataset.index)];
    if (!block?.shopEntry) continue;
    const cat=getItemCategory(block.shopEntry);
    if (!groups.has(cat.id)) groups.set(cat.id,{cat,items:[]});
    groups.get(cat.id).items.push(itemEl);
    tile.shopEntry=block.shopEntry;
    const cacheKey = shopTileCacheKey(card, block.shopEntry);
    tile.dataset.rzCacheKey = cacheKey;
    tile.classList.toggle('is-marked', Boolean(block.shopEntry.marked && !block.shopEntry.purchased && !block.shopEntry.asceticMarked));
    tile.classList.toggle('is-ascetic-marked', Boolean(block.shopEntry.asceticMarked));
    tile.setAttribute('aria-label', itemDescription(block.shopEntry));
    const cachedCanvas = preservedCanvases?.get(cacheKey);
    if (cachedCanvas) {
      preservedCanvases.delete(cacheKey);
      tile.replaceChildren(cachedCanvas);
      syncThumbTierStar(tile, block.shopEntry);
    } else {
      syncThumbTierStar(tile, block.shopEntry);
      lazyTiles.observe(tile);
    }
  }
  for (const {cat,items} of [...groups.values()].sort((a,b)=>a.cat.order-b.cat.order)) {
    const row=document.createElement('div');
    row.className='rz-cat-row';
    row.dataset.category=cat.id;
    const catLabel = getShopCategoryLabel(cat.id, cat.label);
    const marker=document.createElement('div');
    marker.className='rz-cat-marker';
    marker.setAttribute('aria-label', catLabel);
    const img=document.createElement('img');
    img.decoding='sync';
    img.src=cat.icon;
    img.alt=catLabel;
    marker.append(img);
    const itemsGrid=document.createElement('div');
    itemsGrid.className='rz-cat-items';
    itemsGrid.append(...items);
    row.append(marker, itemsGrid);
    list.insertBefore(row, anchor);
  }
  anchor.remove();
}
