import {connectTestSource, configureAndStart} from './generation-test-source.js';
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
import http from 'node:http';
import {once} from 'node:events';
const root=path.resolve('dist');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4'};
const server=http.createServer(async (req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if (!file.startsWith(root+path.sep)) {res.writeHead(403).end();return;}
  try {
    const bytes=await fs.readFile(file);
    res.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream'}).end(bytes);
  } catch {res.writeHead(404).end();}
});
server.listen(0,'127.0.0.1'); await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;

const browser=await chromium.launch({channel:'chromium'});
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text());});
  await connectTestSource(page,path.resolve('test_generation'));
  await page.goto(origin);
  await page.waitForSelector('.tracker-card');
  await page.locator('.btn-close-help').click();
  const id='m_staraya_torgovka_melentiya';
  const card=page.locator('.tracker-card[data-card-id="'+id+'"]');
  const state=()=>page.evaluate(async id=>{
    const {storage}=await import('/js/storage.js');
    return storage.data.merchants.find(m=>m.id===id);
  },id);
  const legacy=await page.evaluate(async id=>{
    const {storage}=await import('/js/storage.js');
    const c=storage.data.merchants.find(m=>m.id===id);
    c.status.isImportant=true; c.tags.push('test-tag');
    const canvas=document.createElement('canvas');
    storage.addAssemblyBlock('merchants',id,canvas.toDataURL(),'Manual');
    return storage.prepareFullRunExport();
  },id);
  await configureAndStart(page);
  // A new run is clean; the prior full snapshot remains available for restoration.
  const archived=await page.evaluate(async()=>{
    const {idbStorage}=await import('/js/idb-storage.js');
    return idbStorage.getRandomizer((await idbStorage.runArchives())[0]);
  });
  assert.deepEqual(archived.merchants,legacy.merchants);
  assert.equal((await state()).assemblyBlocks.length,0);
  await page.evaluate(async id=>{
    const {storage}=await import('/js/storage.js');
    const c=storage.data.merchants.find(m=>m.id===id);
    c.status.isImportant=true;c.tags.push('test-tag');
    storage.addAssemblyBlock('merchants',id,document.createElement('canvas').toDataURL(),'Manual');
  },id);
  await page.locator('#btn-settings').click();
  await page.locator('.rz-settings details summary').click();
  assert.equal(await page.locator('#rz-report').isVisible(),false);
  assert.equal(await page.locator('.rz-tile').count(),0);
  await page.locator('#rz-mode').selectOption('spoiler');
  assert.match(await page.locator('#rz-report').innerText(),/White Ring.*5240/);
  await page.locator('#rz-mode').selectOption('discovery');
  await page.locator('.btn-close-settings').click();
  await card.locator('.rz-build').click();
  assert.equal(await page.evaluate(() => Boolean(document.querySelector('#rz-preview')?.open)), false);
  await card.locator('.rz-tile').first().waitFor();
  const whiteThumb = card.locator('.rz-thumb[aria-label^="White Ring"]');
  await whiteThumb.scrollIntoViewIfNeeded();
  const whiteCanvas = whiteThumb.locator('canvas');
  await whiteCanvas.waitFor();
  await whiteCanvas.screenshot({path:path.join(os.tmpdir(),'bighat-white-ring.png')});
  const originalTile=await whiteCanvas.evaluate(c=>{
    const out=document.createElement('canvas');
    out.width=c.width; out.height=c.height;
    const ctx=out.getContext('2d');
    ctx.fillStyle='#070a0f';
    ctx.fillRect(0,0,out.width,out.height);
    ctx.drawImage(c,0,0);
    return out.toDataURL();
  });
  const initial=await state();
  assert.ok(initial.status.isImportant && initial.tags.includes('test-tag'));
  assert.equal(initial.assemblyBlocks[0].label,'Manual');
  assert.equal(initial.isAutoShop, true);
  assert.equal(initial.isAssemblyMode, false);
  assert.ok(initial.shopItems.length > 10);
  assert.equal(await card.locator('.rz-tile .assembly-block-right-actions').count(), 0);
  assert.equal(await card.locator('.assembly-paste-zone').count(), 0);
  assert.equal(await card.locator('.rz-build').count(), 0);
  await card.locator('.btn-exit-auto-shop').click();
  assert.equal(await card.locator('.rz-build').count(), 1);
  await card.locator('.rz-build').click();
  await card.locator('.rz-tile').first().waitFor();
  assert.equal(await card.locator('.rz-build').count(), 0);
  assert.equal((await state()).shopItems.length, initial.shopItems.length);
  const download=page.waitForEvent('download');
  const columns=await card.locator('.rz-cat-items').first().evaluate(grid=>getComputedStyle(grid).gridTemplateColumns.split(' ').length);
  await card.locator('.btn-rz-shop-download').click();
  const png=await fs.readFile(await (await download).path());
  assert.equal(png.toString('ascii',1,4),'PNG'); assert.equal(png.readUInt32BE(16),columns*144+20);
  const whiteIndex=initial.shopItems.findIndex(b=>b.shopEntry.name==='White Ring');
  const cropped=await page.evaluate(async ({base64,i,columns})=>{
    const img=new Image(); img.src='data:image/png;base64,'+base64; await img.decode();
    const canvas=document.createElement('canvas'); canvas.width=144; canvas.height=168;
    canvas.getContext('2d').drawImage(img,10+i%columns*144,10+Math.floor(i/columns)*174,144,168,0,0,144,168);
    return canvas.toDataURL();
  },{base64:png.toString('base64'),i:whiteIndex,columns});
  assert.equal(cropped,originalTile,'Exported White Ring must match the preview pixel for pixel');
  await page.locator('#btn-settings').click();
  await page.locator('#rz-start-generation').click();
  await page.waitForFunction(()=>document.querySelector('#rz-status').textContent.includes('already been imported'));
  await page.locator('.btn-close-settings').click();
  assert.deepEqual((await state()).shopItems.map(b=>b.id),initial.shopItems.map(b=>b.id));
  await page.reload(); await page.waitForSelector('.rz-tile');
  const portable=await page.evaluate(async()=> (await import('/js/storage.js')).storage.prepareFullRunExport());
  assert.ok(portable.merchants.find(m=>m.id===id).shopItems.filter(b=>b.shopEntry).every(b=>!b.image));
  assert.equal(portable.merchants.find(m=>m.id===id).assemblyBlocks[0].label, 'Manual');
  const recipient=await browser.newPage(); await recipient.goto(origin);
  await recipient.waitForSelector('.tracker-card');
  const load=async data=>recipient.evaluate(async d=>(await import('/js/storage.js')).storage.loadRun(d),data);
  assert.ok((await load(portable)).success);
  await recipient.locator('.rz-thumb').first().scrollIntoViewIfNeeded();
  await recipient.waitForSelector('.rz-thumb canvas');
  assert.ok((await load(legacy)).success);
  const autofill=recipient.getByRole('button',{name:'Auto-fill shop',exact:true}).first();
  await recipient.locator('.btn-close-help:visible').click({timeout:500}).catch(()=>{});
  await autofill.click();
  assert.match(await recipient.locator('#rz-status').innerText(),/New Run with Generation/);
  assert.deepEqual(errors,[]);
  console.log('Discovery, spoiler view, preview, controls, PNG, offline reload, portable and legacy saves passed');
} finally { await browser.close(); server.close(); }
