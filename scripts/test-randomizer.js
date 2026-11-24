import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generations,iconIndex,matchShops,parseSheet,price,readParam} from '../js/randomizer-data.js';

const names=folder=>fs.readdirSync(folder).map(name=>({name}));
const [run]=generations(names('test_generation'));
assert.equal(run.enemy.name,'enemies26_11_22-22_35_18.txt');
assert.equal(generations([run.file,run.enemy,{name:'items26_11_22-22_35_19.txt'}])[0].enemy,null);
const read=n=>fs.readFileSync('test_generation/'+n);
const parse=(n,type)=>readParam(Uint8Array.from(read(n+'.param')).buffer,type);
const shops=parse('ShopLineupParam','SHOP_LINEUP_PARAM'),items=parse('ItemParam','ITEM_PARAM');
assert.equal(shops.size,692); assert.equal(items.size,1275);
assert.throws(()=>readParam(new ArrayBuffer(70),'ITEM_PARAM'));
const sheet=read(run.file.name).toString();
const logs=parseSheet(sheet);
assert.equal(logs.entries.filter(e=>e.trade).length,106);
assert.equal(logs.entries.filter(e=>!e.trade).length,383);
assert.equal(logs.diagnostics.length,0);
assert.equal(parseSheet('Bad\nSold by[Unknown]').diagnostics.length,1);
const ref=n=>fs.readFileSync('assets/randomizer/'+n+'.txt','utf8');
const icons=iconIndex(names('Icons_ds2'));
const match=(text,provenance,index=icons)=>matchShops(text,shops,items,ref('ShopLineupParam'),ref('ItemParam'),index,provenance);
const result=match(sheet,true);
assert.ok(result.trusted);
const white=result.entries.find(e=>e.rowId===75400300);
assert.deepEqual([white.name,white.equipId,white.base,white.price],['White Ring',40550000,10000,5240]);
assert.equal(white.rate,Math.fround(0.524066985));
assert.equal(white.iconFile,'AS_IC_0040550000.png');
assert.ok(result.entries.some(e=>e.condition==='Majula' && e.quantity==='∞'));
assert.ok(result.entries.some(e=>e.condition==='1000 Souls'));
for (const value of [416,463,1901,2972,5124,548,1536,19113,7620,4000,12000,1000])
  assert.ok(result.entries.some(e=>e.price===value),String(value));
for (const [base,rate,expected] of [[10,0,0],[0,3,0],[10,-1,null],[-1,1,null],[10,NaN,null],[10,Infinity,null]])
  assert.equal(price(base,rate),expected);
assert.equal(icons.get(items.get(21500102).iconId)[0].name,'AM_IC_0021500102.png');
for (const prefix of ['HQ_WP','AS','AM','IT','MA','HQ_SD'])
  assert.ok(result.entries.some(e=>e.iconFile?.startsWith(prefix+'_IC_')),prefix);
const mismatch=match(sheet.replace('White Ring x1\r\nSold by','Wrong Ring x1\r\nSold by')
  .replace('White Ring x1\nSold by','Wrong Ring x1\nSold by'),true);
assert.ok(!mismatch.trusted && mismatch.entries.every(e=>e.price===null));
assert.ok(match(sheet,false).entries.every(e=>e.price===null));
assert.ok(match(sheet,true,new Map()).entries.every(e=>!e.iconFile));
const unresolved=result.entries.filter(e=>e.issue);
assert.ok(unresolved.every(e=>e.trade && e.price===null));
console.log({sales:383,trades:106,paramOnly:result.entries.filter(e=>e.paramOnly).length,
  indexed:icons.size,withIcon:result.entries.filter(e=>e.iconFile).length,
  priced:result.entries.filter(e=>e.price!==null).length,unresolved:unresolved.length});
