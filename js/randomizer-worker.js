import {readParam, matchShops} from './randomizer-data.js';
import {bundledIcons} from './bundled-icons.js';
import {t, getLang} from './i18n.js';

async function digest(buffer) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buffer)),
    byte => byte.toString(16).padStart(2, '0')).join('');
}
async function reference(name, lang) {
  const res = await fetch(new URL('../assets/randomizer/' + name + '.txt', import.meta.url));
  if (!res.ok) {
    throw new Error(lang === 'ru' ? 'Файл Paramdex недоступен: ' + name : 'Paramdex file unavailable: ' + name);
  }
  return res.text();
}
const control = ['2f083366aa635d1d2bb62160114d63630a11a0d901a2e9a4fe046a3688fd2188',
  'd25fe8840dd96c8ef1227c072b436ff030c5e81a48bdd48de06244182e5bf33f',
  'f51428d3419b9f565f39db576b4eb1a4c012a41a85412cf9fdb95d8f6d0d3aaf'];
self.onmessage = async ({data}) => {
  const lang = data?.lang === 'ru' ? 'ru' : getLang();
  const ru = lang === 'ru';
  try {
    const start = performance.now();
    const {file, enemy, shop, item, time, history} = data;
    const sources=[file,shop,item,enemy];
    const buffers = await Promise.all(sources.map(f => f.arrayBuffer()));
    const hashes = await Promise.all(buffers.map(digest));
    const fingerprints=[control,...history];
    const prior = fingerprints.find(h=>h[0]===hashes[0]);
    const known = prior && prior[1]===hashes[1] && prior[2]===hashes[2];
    if (prior && !known) throw new Error(ru ? 'Файлы PARAM не совпадают с этим cheatsheet. Сгенерируйте новый забег или проверьте папку «Параметры игры».' : 'PARAM files do not match this cheatsheet. Generate a new seed or verify the Game Parameters folder.');
    const nearGeneration=f=>Math.abs(f.lastModified-time)<=5*60*1000;
    const coherentTimes=[file,enemy,shop].every(nearGeneration);
    const sheet = new TextDecoder().decode(buffers[0]);
    const shops = readParam(buffers[1], 'SHOP_LINEUP_PARAM', lang);
    const items = readParam(buffers[2], 'ITEM_PARAM', lang);
    if(!prior && fingerprints.some(h=>h[1]===hashes[1]))
      throw new Error(ru ? 'Конфликт источников: ShopLineupParam совпадает с другой известной генерацией, а items-файл изменился' : 'Source conflict: ShopLineupParam matches another known generation while the items file changed');
    const index = new Map(Object.entries(await bundledIcons()).map(([id,entry])=>[Number(id),[entry]]));
    const refs = await Promise.all(['ShopLineupParam','ItemParam'].map(n => reference(n, lang)));
    const result = matchShops(sheet, shops, items, ...refs, index, known || coherentTimes, lang);
    const sales=result.entries.filter(e=>!e.trade && !e.paramOnly);
    if(result.conflicts || result.diagnostics.length) {
      throw new Error(ru
        ? 'Конфликт Cheatsheet и PARAM: '+result.conflicts+' несовпадений слотов, строк неизвестного формата: '+result.diagnostics.length
        : 'Cheatsheet and PARAM conflict: '+result.conflicts+' slot mismatches, unparsed lines: '+result.diagnostics.length);
    }
    if(!result.trusted || !sales.length || sales.some(e=>!e.rowId || e.issue || !e.itemId) ||
        (!known && new Set(sales.filter(e=>e.name!==e.original).map(e=>e.merchant)).size<3))
      throw new Error(ru
        ? 'Недостаточно подтверждений общей генерации по времени и изменённым магазинным слотам. Новый забег не создан.'
        : 'Insufficient generation confirmation by timestamps and modified shop slots. New run not created.');
    const enemySheet = new TextDecoder().decode(buffers[3]);
    const seed = s => s.match(/^#SEED[ \t]+(\d+)[ \t]*\r?$/m)?.[1];
    const itemSeed=seed(sheet), enemySeed=seed(enemySheet);
    const bossLines=enemySheet.split(/\r?\n/).filter(l=>l.startsWith('ARENA:'));
    const bosses=bossLines.map(line=>{
      const m=line.match(/^ARENA:\s*(.+?)\s+(\d+)\s+REPLACEMENT:\s*(\d+)\s+(.+?)\s*$/);
      if(!m) throw new Error((ru ? 'Неизвестная запись арены: ' : 'Unknown arena entry: ')+line);
      return {arena:m[1],arenaId:Number(m[2]),replacementId:Number(m[3]),replacement:m[4]};
    });
    if(!itemSeed || !enemySeed || !bosses.length || !enemySheet.includes('---BOSS CHEATSHEET---') ||
       !sheet.includes('---ITEM CHEATSHEET---')) throw new Error(ru ? 'Неполный Cheatsheet или отсутствует seed' : 'Incomplete cheatsheet or missing seed');
    const normItemKey = s => String(s || '').replaceAll(',', '').replace(/\s+/g, ' ').trim().toLowerCase();
    const itemNameToId = new Map();
    for (const line of refs[1].trim().split(/\r?\n/)) {
      const m = line.match(/^(\d+)\s+(.+)$/);
      if (!m) continue;
      const key = normItemKey(m[2]);
      if (key && !itemNameToId.has(key)) itemNameToId.set(key, Number(m[1]));
    }
    const resolveItemMeta = (name) => {
      const nk = normItemKey(name);
      const bk = nk.replace(/\s*\+\d{1,2}$/, '').trim();
      const uk = bk.replace(/^(?:fire|magic|lightning|dark|poison|bleed|raw|enchanted|mundane)\s*/i, '').trim();
      const itemId = itemNameToId.get(nk)
        ?? (bk ? itemNameToId.get(bk) : null)
        ?? (uk ? itemNameToId.get(uk) : null)
        ?? null;
      const itemParam = itemId != null ? items.get(itemId) : null;
      const iconId = itemParam?.iconId ?? itemId;
      const iconEntry = (iconId != null ? index.get(iconId)?.[0] : null) ?? (itemId != null ? index.get(itemId)?.[0] : null);
      return {
        ...(itemParam?.category != null ? { category: itemParam.category } : {}),
        ...(itemId != null ? { itemId } : {}),
        ...(iconId != null ? { iconId } : {}),
        ...(iconEntry?.path ? { iconFile: iconEntry.path } : {})
      };
    };

    const parseSpecialDropTag = (rawTag) => {
      const description = String(rawTag || '').trim();
      let location = description;
      if (/dragon sanctum|sanctum interior/i.test(description)) location = "Shulva - Dragon's Sanctum";
      else if (/shulva/i.test(description)) location = 'Shulva';
      else if (/eleum loyce/i.test(description)) location = 'Eleum Loyce';
      else if (/brume tower/i.test(description)) location = 'Brume Tower';
      else if (/things betwixt/i.test(description)) location = 'Things Betwixt';
      else if (/majula/i.test(description)) location = 'Majula';
      else if (/forest of fallen giants/i.test(description)) location = 'Forest of Fallen Giants';
      else if (/heide/i.test(description)) location = "Heide's Tower of Flame";
      else if (/no[- ]?man'?s?\s*wa?rf|wharf/i.test(description)) location = "No-man's Wharf";
      else if (/bastille/i.test(description)) location = 'Lost Bastille';
      else if (/shaded/i.test(description)) location = 'Shaded Woods';
      else if (/grave of saints/i.test(description)) location = 'Grave of Saints';
      else if (/harvest valley/i.test(description)) location = 'Earthen Peak - Harvest Valley';
      else if (/gutter/i.test(description)) location = 'The Gutter';
      else if (/copse/i.test(description)) location = "Huntman's Copse";
      else if (/iron keep/i.test(description)) location = 'Iron Keep';
      else if (/doors of pharros/i.test(description)) location = 'Doors of Pharros';
      else if (/tseldora|brightstone/i.test(description)) location = 'Brightstone Cove';
      else if (/castle|drangleic/i.test(description)) location = 'Drangleic Castle';
      else if (/amana/i.test(description)) location = 'Shrine of Amana';
      else if (/undead crypt/i.test(description)) location = 'Undead Crypt';
      else if (/aldia/i.test(description)) location = "Aldia's Keep";
      else if (/aerie/i.test(description)) location = 'Dragon Aerie';
      return { location, description };
    };

    const locations = [];
    const enemyDrops = [];
    const dynaSeen = new Set();
    const lines = sheet.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const rawCur = lines[i].trim();
      if (i > 0) {
        const rawPrev = lines[i - 1].trim();
        const rawNext = (lines[i + 1] || '').trim();
        const place = rawCur.match(/^\[([^\]]+)\]\s*(.*)$/);
        const product = rawPrev.match(/^(.+?)\s+x(\d+)$/);
        if (place && product) {
          const name = product[1].trim();
          const meta = resolveItemMeta(name);
          if (rawNext.startsWith('Replaces ')) {
            locations.push({
              line: i,
              location: place[1].trim(),
              description: place[2].trim(),
              name,
              quantity: Number(product[2]),
              original: rawNext.slice(9).trim(),
              ...meta
            });
          } else {
            const { location, description } = parseSpecialDropTag(place[1].trim());
            locations.push({
              line: i,
              location,
              description,
              name,
              quantity: Number(product[2]),
              original: '',
              specialDrop: true,
              ...meta
            });
          }
          continue;
        }
      }
      const db = rawCur.match(/^(.+?)\s+dropped by(?:\s+\[([^\]]+)\])?\s*$/i);
      if (db) {
        const name = db[1].trim();
        enemyDrops.push({
          line: i + 1,
          name,
          enemy: (db[2] || '').trim(),
          quantity: 1,
          ...resolveItemMeta(name)
        });
        continue;
      }
      const dyna = rawCur.match(/^(.+?)\s+Dyna & Tillo\s+.+?\s+drop$/i);
      if (dyna) {
        const name = dyna[1].trim();
        const nk = normItemKey(name);
        if (nk && !dynaSeen.has(nk)) {
          dynaSeen.add(nk);
          locations.push({
            line: i + 1,
            location: 'Event - Dyna & Tillo',
            description: 'Dyna & Tillo Nest (Things Betwixt)',
            name,
            quantity: 1,
            original: '',
            specialDrop: true,
            ...resolveItemMeta(name)
          });
        }
      }
    }
    Object.assign(result, {file:file.name, enemy:enemy.name, itemSeed,enemySeed,bosses,locations,enemyDrops,parserVersion:2,
      generatedAt:new Date(time).toISOString(),sources:sources.map((f,i)=>({name:f.name,modified:f.lastModified,sha256:hashes[i]})),
      validation:{
        method:known
          ? (ru ? 'Сохранённые SHA-256 и магазинные слоты' : 'Saved SHA-256 and shop slots')
          : (ru ? 'Время записи и магазинные слоты' : 'Timestamps and shop slots'),
        sales:sales.length
      },
      hashes, indexedIcons:index.size,
      importMs:Math.round(performance.now()-start)});
    self.postMessage({result});
  } catch (err) { self.postMessage({error:err.message}); }
};
