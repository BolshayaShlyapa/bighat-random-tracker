import {attachGenerationToCurrentRun, bindGenerationSettings, hasConfiguredGenerationFolders, showGenerationError} from './generation-import.js';
import {getItemCategory, sortShopEntries} from './randomizer-data.js';
import {drawCard} from './shop-cards.js';
import {storage} from './storage.js';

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
export function supportsShop(card) {
  return Object.hasOwn(merchants, card.id);
}
function summary() {
  const snapshot=storage.data.randomizer;
  if (!snapshot) return 'Генерация не импортирована';
  return [snapshot.file, 'Item seed ' + (snapshot.itemSeed ?? 'Unknown'),
    'Enemy seed ' + (snapshot.enemySeed ?? 'Unknown'), snapshot.report,
    snapshot.trusted ? '' : 'Происхождение или согласованность файлов не подтверждены. Цены скрыты.'].filter(Boolean).join('\n');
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
      name+'\n'+entries.map(e=>[e.name, e.trade?'обмен':'покупка', e.condition, e.price ?? 'Unknown',
        e.issue ? e.issue+' (строка '+e.line+', '+e.original+'; Row ID '+(e.candidates?.join(', ') || 'Unknown')+')' : '',
        !e.iconFile?'нет иконки '+(e.iconId ?? 'Unknown'):''].filter(Boolean).join(' · ')).join('\n')).join('\n\n')+
      '\n'+snapshot.diagnostics.map(d=>d.line+' '+d.raw).join('\n') : '';
  }
  mode.value=localStorage.getItem('bighat_randomizer_mode') || 'discovery';
  mode.onchange=()=>{localStorage.setItem('bighat_randomizer_mode',mode.value);refresh();};
  storage.subscribe(refresh); refresh();
  bindGenerationSettings();
}

export function itemDescription(entry) {
  if (entry.purchased) {
    return [
      entry.name,
      'Выкуплено (количество: 0)',
      'Двойной клик ЛКМ — вернуть в ассортимент'
    ].join('\n');
  }
  return [
    entry.name,
    entry.trade ? 'Обмен: ' + (entry.materialName || entry.condition || 'Боссова душа') : '',
    entry.condition && !entry.trade ? entry.condition : '',
    'Количество: ' + (entry.quantity ?? '?'),
    entry.trade ? (entry.price != null ? 'Доплата: ' + entry.price + ' душ' : 'Без доплаты') : 'Души: ' + (entry.price ?? 'Unknown')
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
        return;
      } finally {
        busy?.close();
      }
    } else {
      showGenerationError('Для автозаполнения нужен забег с данными рандомайзера. Проверьте папки Cheatsheets и Param, затем нажмите «Импортировать в текущий забег» или «Новый забег».');
      return;
    }
  }
  const start=performance.now();
  const rawEntries=snapshot.shops?.[merchants[card.id]];
  if (!rawEntries?.length) throw new Error('В этой генерации для торговца нет позиций.');
  const entries=sortShopEntries(rawEntries);
  const lookup=performance.now()-start;
  const dialog=el('rz-preview'), grid=el('rz-grid');
  dialog.showModal(); grid.replaceChildren();
  const apply=el('rz-apply'); apply.disabled=true;
  const generation=snapshot.hashes[0], same=card.shopGeneration===generation;
  const existing=card.assemblyBlocks || [];
  const present=new Set(existing.filter(b=>b.shopEntry).map(b=>b.shopEntry.line));
  const previous=new Set(card.shopLines ?? present);
  const added=entries.filter(e=>!previous.has(e.line));
  const itemsByLine=new Map(entries.map(e=>[e.line,e]));
  const chosen=same ? [...existing.filter(b=>b.shopEntry && itemsByLine.has(b.shopEntry.line))
    .map(b=>{
      const fresh=itemsByLine.get(b.shopEntry.line);
      return b.shopEntry.purchased ? {...fresh, purchased: true} : fresh;
    }),...added] : entries;
  el('rz-title').textContent=card.name;
  const baseNote=same ? 'Обновление сохранит порядок и удалённые позиции.' :
    'Применение заменит ранее собранные автопозиции этого торговца. Ручные скриншоты сохранятся.';
  el('rz-note').textContent=baseNote+(snapshot.trusted ? '' : ' Согласованность файлов не подтверждена. Цены скрыты.');
  const restoreBtn=el('rz-restore-items');
  if (restoreBtn) restoreBtn.hidden=!(same && chosen.length < entries.length);
  let selected=chosen;
  const makeCatMarker=cat=>{
    const marker=document.createElement('div');
    marker.className='rz-cat-marker';
    marker.title=cat.label;
    const img=document.createElement('img');
    img.src=cat.icon;
    img.alt=cat.label;
    marker.append(img);
    return marker;
  };
  const makeCatRow=cat=>{
    const row=document.createElement('div');
    row.className='rz-cat-row';
    row.dataset.category=cat.id;
    const itemsGrid=document.createElement('div');
    itemsGrid.className='rz-cat-items';
    row.append(makeCatMarker(cat), itemsGrid);
    return {row, itemsGrid};
  };
  const renderPreview=async list=>{
    selected=list;
    apply.disabled=true;
    grid.replaceChildren();
    const t0=performance.now();
    const token=Symbol(); dialog.previewToken=token;
    const tiles=await Promise.all(selected.map(drawCard));
    if (!dialog.open || token!==dialog.previewToken) return;
    const groups=new Map();
    tiles.forEach((tile,i)=>{
      const entry=selected[i];
      const cat=getItemCategory(entry);
      if (!groups.has(cat.id)) groups.set(cat.id,{cat,items:[]});
      tile.title=itemDescription(entry);
      const wrap=document.createElement('div');
      wrap.className='rz-preview-tile';
      wrap.append(tile);
      groups.get(cat.id).items.push(wrap);
    });
    for (const {cat,items} of [...groups.values()].sort((a,b)=>a.cat.order-b.cat.order)) {
      const created=makeCatRow(cat);
      created.itemsGrid.append(...items);
      grid.append(created.row);
    }
    el('rz-note').textContent=baseNote+(snapshot.trusted ? '' : ' Согласованность файлов не подтверждена. Цены скрыты.')+
      ' Поиск '+lookup.toFixed(1)+' мс · Карточки '+Math.round(performance.now()-t0)+' мс';
    apply.disabled=false;
  };
  if (restoreBtn) restoreBtn.onclick=()=>{
    restoreBtn.hidden=true;
    void renderPreview(entries);
  };
  await renderPreview(chosen);
  apply.onclick=()=>{
    if (snapshot!==storage.data.randomizer || !storage.data.merchants.includes(card)) {dialog.close();return;}
    const makeBlock=e=>({id:'rz_'+e.line,shopEntry:e});
    const fullMode = !same || selected === entries;
    card.assemblyBlocks=fullMode ? [...existing.filter(b=>!b.shopEntry),...selected.map(makeBlock)] :
      [...existing.filter(b=>!b.shopEntry || itemsByLine.has(b.shopEntry.line))
        .map(b=>b.shopEntry ? {...b,shopEntry: b.shopEntry.purchased ? {...itemsByLine.get(b.shopEntry.line), purchased: true} : itemsByLine.get(b.shopEntry.line)} : b),...added.map(makeBlock)];
    card.shopLines=entries.map(e=>e.line);
    card.shopGeneration=generation; card.isAssemblyMode=true;
    dialog.close(); storage.notify();
  };
}

const lazyTiles=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) if(isIntersecting) {
    lazyTiles.unobserve(target);
    drawCard(target.shopEntry).then(tile=>target.replaceChildren(tile)).catch(()=>{target.textContent=target.shopEntry.name;});
  }
});
export function detachShopTiles() {lazyTiles.disconnect();}
export function attachShopTiles(cardEl,card) {
  const list=cardEl.querySelector('.assembly-blocks-list');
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
    const block=card.assemblyBlocks[Number(itemEl.dataset.index)];
    const cat=getItemCategory(block.shopEntry);
    if (!groups.has(cat.id)) groups.set(cat.id,{cat,items:[]});
    groups.get(cat.id).items.push(itemEl);
    tile.shopEntry=block.shopEntry;
    tile.title=itemDescription(block.shopEntry);
    tile.setAttribute('aria-label',tile.title);
    lazyTiles.observe(tile);
  }
  for (const {cat,items} of [...groups.values()].sort((a,b)=>a.cat.order-b.cat.order)) {
    const row=document.createElement('div');
    row.className='rz-cat-row';
    row.dataset.category=cat.id;
    const marker=document.createElement('div');
    marker.className='rz-cat-marker';
    marker.title=cat.label;
    const img=document.createElement('img');
    img.src=cat.icon;
    img.alt=cat.label;
    marker.append(img);
    const itemsGrid=document.createElement('div');
    itemsGrid.className='rz-cat-items';
    itemsGrid.append(...items);
    row.append(marker, itemsGrid);
    list.insertBefore(row, anchor);
  }
  anchor.remove();
}
