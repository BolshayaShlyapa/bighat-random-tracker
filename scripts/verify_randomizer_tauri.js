// Run against the Windows release build with the tracker closed.
import {chromium} from '@playwright/test';
import {spawn, execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {cp, mkdtemp, readFile, readdir, writeFile, utimes, rename, mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';

const portProbe=createServer();
portProbe.listen(0,'127.0.0.1'); await once(portProbe,'listening');
const port=portProbe.address().port;
await new Promise(done=>portProbe.close(done));
const profile=process.env.BIGHAT_TEST_PROFILE || await mkdtemp(join(tmpdir(),'bighat-webview-'));
console.log('Test profile:',profile);
const powershell=async (code,env={})=>promisify(execFile)('powershell.exe',['-NoProfile','-Command',code],
  {windowsHide:true,timeout:20000,env:{...process.env,...env}});
const source=join(profile,'sources');
if(!process.argv.includes('--restore')) await cp(resolve('test_generation'),source,{recursive:true});
const processHandle=spawn(process.env.BIGHAT_TEST_EXE || resolve('src-tauri/target/release/bighat_random_tracker.exe'),[],{
  cwd:profile,windowsHide:true,stdio:'ignore',env:{...process.env, WEBVIEW2_USER_DATA_FOLDER:profile,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-address=127.0.0.1 --remote-debugging-port='+port}
});
try {
  const origin='http://127.0.0.1:'+port;
  let ready=false;
  for(let i=0;i<100 && !ready;i++) {
    if(processHandle.exitCode!==null) throw new Error('Tracker closed before WebView2 startup');
    try {ready=(await fetch(origin+'/json/version')).ok;} catch {}
    if (!ready) await delay(200);
  }
  assert.ok(ready,'WebView2 endpoint');
  const browser=await chromium.connectOverCDP(origin);
  const context=browser.contexts()[0], page=context.pages()[0] ?? await context.waitForEvent('page');
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.waitForSelector('.tracker-card');
  await page.locator('.btn-close-help').click();
  if(process.argv.includes('--restore')) {
    await verifyNextGeneration(page,source);
  } else {
  await page.locator('#btn-settings').click();
  await page.locator('#rz-sheets').waitFor({state:'visible'});
  assert.ok(await page.locator('.rz-build').count()>0);
  for (const kind of ['sheets','params']) {
    await page.locator('#rz-'+kind).click();
  await powershell(`
    $ErrorActionPreference='Stop'
    Add-Type -Namespace Test -Name Dialog -MemberDefinition @'
      public delegate bool Visit(System.IntPtr hwnd,System.IntPtr lp);
      [System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool EnumWindows(Visit callback,System.IntPtr lp);
      [System.Runtime.InteropServices.DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr hwnd,out int pid);
      [System.Runtime.InteropServices.DllImport("user32.dll")] public static extern System.IntPtr GetDlgItem(System.IntPtr hwnd,int id);
      public static System.IntPtr Locate(int pid) {
        System.IntPtr result=System.IntPtr.Zero;
        EnumWindows(delegate(System.IntPtr h,System.IntPtr ignored) {
          int owner; GetWindowThreadProcessId(h,out owner);
          if(owner==pid) {
            var name=new System.Text.StringBuilder(100);GetClassName(h,name,100);
            if(name.ToString()=="#32770" && FolderEdit(h)!=System.IntPtr.Zero) result=h;
          }
          return true;
        },System.IntPtr.Zero);
        return result;
      }
      [System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool EnumChildWindows(System.IntPtr parent,Visit callback,System.IntPtr lp);
      [System.Runtime.InteropServices.DllImport("user32.dll",CharSet=System.Runtime.InteropServices.CharSet.Unicode)]
      public static extern int GetClassName(System.IntPtr hwnd,System.Text.StringBuilder name,int capacity);
      [System.Runtime.InteropServices.DllImport("user32.dll")] public static extern int GetDlgCtrlID(System.IntPtr hwnd);
      public static System.IntPtr FolderEdit(System.IntPtr dialog) {
        System.IntPtr result=System.IntPtr.Zero;
        EnumChildWindows(dialog,delegate(System.IntPtr h,System.IntPtr ignored) {
          var name=new System.Text.StringBuilder(100);GetClassName(h,name,100);
          if(name.ToString()=="Edit" && GetDlgCtrlID(h)==1152) result=h;
          return true;
        },System.IntPtr.Zero);
        return result;
      }
      [System.Runtime.InteropServices.DllImport("user32.dll",CharSet=System.Runtime.InteropServices.CharSet.Unicode)]
      public static extern System.IntPtr SendMessage(System.IntPtr hwnd,int msg,System.IntPtr wp,string lp);
      [System.Runtime.InteropServices.DllImport("user32.dll")]
      public static extern bool PostMessage(System.IntPtr hwnd,int msg,System.IntPtr wp,System.IntPtr lp);
      [System.Runtime.InteropServices.DllImport("user32.dll")]
      public static extern bool IsWindow(System.IntPtr hwnd);
'@
    for($i=0;$i -lt 50;$i++) {
      $dialogHwnd=[Test.Dialog]::Locate([int]$env:SHOP_TEST_PID)
      if($dialogHwnd -ne [IntPtr]::Zero){break}
      Start-Sleep -Milliseconds 100
    }
    if($dialogHwnd -eq [IntPtr]::Zero){throw 'No folder picker owned by the test process'}
    $editHandle=[Test.Dialog]::FolderEdit($dialogHwnd)
    if($editHandle -eq [IntPtr]::Zero){throw 'Missing native folder field'}
    [Test.Dialog]::SendMessage($editHandle,12,[IntPtr]::Zero,$env:SHOP_TEST_DIRECTORY) | Out-Null
    $buttonHwnd=[Test.Dialog]::GetDlgItem($dialogHwnd,1)
    [Test.Dialog]::PostMessage($dialogHwnd,273,[IntPtr]1,$buttonHwnd) | Out-Null
    for($i=0;$i -lt 8 -and [Test.Dialog]::IsWindow($dialogHwnd);$i++){
      Start-Sleep -Milliseconds 700
      if([Test.Dialog]::IsWindow($buttonHwnd)){
        [Test.Dialog]::PostMessage($buttonHwnd,245,[IntPtr]::Zero,[IntPtr]::Zero) | Out-Null
      }
    }
  `,{SHOP_TEST_PID:String(processHandle.pid),SHOP_TEST_DIRECTORY:source});
    await page.waitForFunction(kind=>document.querySelector('#rz-'+kind+'-path').textContent.includes('Files ready'),kind);
  }
  await page.waitForFunction(()=>document.querySelector('#rz-latest').textContent.includes('410883171662446'));
  await page.locator('#rz-start-generation').click();
  await page.waitForFunction(()=>document.querySelector('#seed-items').value==='461494255511659',null,{timeout:10000}).catch(async err=>{throw new Error(err.message+' '+await page.locator('#rz-status').textContent())});
  const contents=await page.evaluate(async()=>{
    const {storage}=await import('/js/storage.js');
    const s=storage.data.randomizer;return [s.itemSeed,s.enemySeed,s.bosses.length,s.locations.length,s.sources.length];
  });
  console.log('Imported',contents);
  assert.deepEqual(contents.slice(0,3),['461494255511659','410883171662446',54]);
  assert.ok(contents[3]>0 && contents[4]===4);
  await verifyBundle(page);
  assert.equal(await page.evaluate(() => document.documentElement.style.zoom), '1.5');
  await page.evaluate(() => window.bigHatApp.applyUiScale('1', false));
  await page.setViewportSize({width:1360,height:840});
  await page.waitForFunction(()=>innerWidth===1360 && innerHeight===840);
  for(const id of ['m_staraya_torgovka_melentiya','m_torgovets_brony_maglin']){
  const card=page.locator('[data-card-id="'+id+'"].tracker-card');
  await card.locator('.rz-build').click();
  assert.equal(await page.evaluate(() => Boolean(document.querySelector('#rz-preview')?.open)), false);
  await card.locator('.rz-tile').first().waitFor();
  assert.ok(await card.locator('.rz-tile').count()>10);
  assert.equal(await card.locator('.rz-tile .assembly-block-right-actions').count(), 0);
  assert.equal(await card.locator('.assembly-paste-zone').count(), 0);
  const metrics=()=>card.locator('.rz-shop-list').evaluate(list=>{
    const itemsGrid=list.querySelector('.rz-cat-items');
    const tile=list.querySelector('.rz-tile');
    return {
      columns:getComputedStyle(itemsGrid).gridTemplateColumns.split(' ').length,
      width:tile.getBoundingClientRect().width,
      clipped:list.scrollWidth>list.clientWidth+1, rows:list.querySelectorAll('.rz-cat-row').length,
      items:list.querySelectorAll('.rz-tile').length
    };
  });
  const wide=await metrics();
  assert.ok(!wide.clipped && wide.width>=59 && wide.width<=75);
  if(id.includes('melentiya')) {
    const whiteThumb=card.locator('.rz-thumb[aria-label^="White Ring"]');
    await whiteThumb.scrollIntoViewIfNeeded();
    const ring=whiteThumb.locator('canvas');
    await ring.waitFor();
    assert.match(await ring.getAttribute('aria-label'),/1 · 5240/);
    await card.locator('.rz-shop-list').screenshot({path:join(tmpdir(),'bighat-compact-melentia.png')});
  }
  await page.setViewportSize({width:960,height:600});
  await page.waitForFunction(()=>innerWidth===960 && innerHeight===600);
  const small=await metrics();
  console.log(id,wide,small);
  assert.ok(!small.clipped && small.width>=59 && small.width<=75);
  assert.ok(small.columns<wide.columns);
  const editor=await card.evaluate(el=>{
    const list=el.querySelector('.rz-shop-list');
    return {
      columns:getComputedStyle(el.querySelector('.rz-cat-items')).gridTemplateColumns.split(' ').length,
      clipped:list.scrollWidth>list.clientWidth+1,
      scrollHeight:list.scrollHeight,
      clientHeight:list.clientHeight
    };
  });
  assert.ok(editor.columns>1 && !editor.clipped && editor.scrollHeight<=editor.clientHeight+2);
  await page.setViewportSize({width:1360,height:840});
  await page.waitForFunction(()=>innerWidth===1360 && innerHeight===840);
  }
  }
  assert.deepEqual(errors,[]);
  await page.close();
} finally {processHandle.kill();}

if(!process.argv.includes('--restore')) {
  if(processHandle.exitCode===null && processHandle.signalCode===null) await once(processHandle,'exit');
  const restored=await promisify(execFile)(process.execPath,[process.argv[1],'--restore'],{
    windowsHide:true,env:{...process.env,BIGHAT_TEST_PROFILE:profile}
  });
  console.log(restored.stdout);
}

async function verifyBundle(page) {
  const verified=await page.evaluate(async()=>{
    const {bundledIcons}=await import('/js/bundled-icons.js');
    const entries=Object.values(await bundledIcons());
    for(let start=0;start<entries.length;start+=20) {
      await Promise.all(entries.slice(start,start+20).map(async entry=>{
        const res=await fetch('/Icons_ds2/'+entry.path);
        const bytes=new Uint8Array(await res.arrayBuffer());
        if(!res.ok || bytes[0]!==137 || bytes[1]!==80 || bytes[2]!==78 || bytes[3]!==71) throw new Error(entry.path);
      }));
    }
    return entries.length;
  });
  assert.equal(verified,1759);
  console.log('All 1759 PNGs served by the packaged executable.');
}

async function verifyNextGeneration(page,source) {
  const active=()=>page.evaluate(async()=>{
    const {storage}=await import('/js/storage.js');
    return JSON.stringify(storage.data);
  });
  const old=await active();
  const attempt=async message=>{
    if (await page.locator('#settings-modal.modal-hidden').count()) await page.locator('#btn-settings').click();
    await page.locator('#rz-start-generation').click();
    await page.waitForFunction(()=>!document.querySelector('#rz-start-generation').disabled);
    assert.match(await page.locator('#rz-status').textContent(),message);
    await page.locator('.btn-close-settings').click();
    assert.equal(await active(),old);
  };
  await attempt(/already been imported/);
  const moved = source + '-moved';
  await rename(source, moved);
  try {
    await attempt(/Folder unavailable/);
  } finally {
    await rename(moved, source);
  }
  const names=await readdir(source);
  const shop=join(source,'ShopLineupParam.param'), binary=await readFile(shop);
  const itemPath=join(source,'ItemParam.param'),items=await readFile(itemPath);
  const latest=new Date(Math.max(Date.now(),new Date(2026,10,23).getTime())+120000);
  const pad=v=>String(v).padStart(2,'0');
  const stamp=d=>[pad(d.getFullYear()%100),pad(d.getMonth()+1),pad(d.getDate())].join('_')+'-'+
    [pad(d.getHours()),pad(d.getMinutes()),pad(d.getSeconds())].join('_');
  const newSheet=join(source,'items'+stamp(latest)+'.txt'), newEnemy=join(source,'enemies'+stamp(latest)+'.txt');
  const sheet=await readFile(join(source,names.find(n=>n.startsWith('items'))),'utf8');
  const enemy=await readFile(join(source,names.find(n=>n.startsWith('enemies'))),'utf8');
  await writeFile(newSheet,sheet.replace('461494255511659','461494255511660')
    .replace(/White Ring x1(\r?\nSold by\[Merchant Hag Melentia\] Soul Arrow)/,'White Ring x2$1'));
  await writeFile(newEnemy,enemy.replace('410883171662446','410883171662447'));
  for(const file of [newSheet,newEnemy,shop,itemPath]) await utimes(file,latest,latest);
  await attempt(/conflict/i);
  await writeFile(itemPath,items.subarray(0,32));
  await attempt(/ITEM_PARAM/);
  await writeFile(itemPath,items);
  let at=64;
  while(at<64+binary.readUInt16LE(10)*24 && binary.readInt32LE(at)!==75400300) at+=24;
  assert.equal(binary.readInt32LE(at),75400300);
  binary.writeInt32LE(2,binary.readUInt32LE(at+8)+32);
  await writeFile(shop,binary);
  await utimes(shop,new Date(2000,0,1),new Date(2000,0,1));
  await attempt(/Insufficient generation confirmation/);
  await utimes(shop,latest,latest);
  const ambiguous=join(source,'enemies'+stamp(new Date(+latest+2000))+'.txt');
  await writeFile(ambiguous,enemy);
  await attempt(/unambiguous/);
  await rename(ambiguous,ambiguous+'.inactive');
  const beforeNewRun = await page.evaluate(async () => {
    const { storage } = await import('/js/storage.js');
    const { idbStorage } = await import('/js/idb-storage.js');
    return {
      backup: await storage.prepareFullRunExport(),
      archives: (await idbStorage.runArchives()).length
    };
  });
  await page.locator('#gen-status-block').click();
  await page.waitForFunction(() => document.getElementById('gen-status-block')?.dataset.genState === 'outdated');
  assert.equal(await page.locator('#btn-new-run').evaluate(el => el.classList.contains('btn-new-run-glow')), true);
  await page.locator('#btn-new-run').click();
  await page.waitForSelector('#confirm-modal:not(.modal-hidden)');
  await page.locator('#confirm-btn-ok').click();
  await page.waitForFunction(()=>document.querySelector('#seed-items').value==='461494255511660');
  await page.waitForFunction(() => !document.querySelector('#btn-new-run')?.disabled && document.getElementById('gen-status-block')?.dataset.genState === 'idle');
  assert.equal(await page.locator('#btn-new-run').evaluate(el => el.classList.contains('btn-new-run-glow')), false);

  const afterFreshNewRun = await page.evaluate(async () => {
    const { idbStorage } = await import('/js/idb-storage.js');
    return (await idbStorage.runArchives()).length;
  });
  assert.equal(afterFreshNewRun, beforeNewRun.archives, '#btn-new-run must NOT auto-save to archives');

  // Click New Run again WITHOUT generating new files -> keeps seed 461494255511660 and allows autofill without opening settings
  await page.locator('#btn-new-run').click();
  await page.waitForSelector('#confirm-modal:not(.modal-hidden)');
  await page.locator('#confirm-btn-ok').click();
  await page.waitForSelector('#confirm-modal.modal-hidden');
  await page.waitForFunction(() => !document.querySelector('#btn-new-run')?.disabled && document.querySelector('#seed-items').value === '461494255511660');
  const melentiaCard = page.locator('.tracker-card[data-card-id="m_staraya_torgovka_melentiya"]');
  await melentiaCard.locator('.rz-build').click();
  await melentiaCard.locator('.rz-tile').first().waitFor();
  assert.equal(await page.locator('#settings-modal').evaluate(el => el.classList.contains('modal-hidden')), true);
  assert.equal(await melentiaCard.locator('.rz-tile').count(), 27);

  const result=await page.evaluate(async backup=>{
    const {storage}=await import('/js/storage.js');
    const s=storage.data.randomizer,ring=s.shops['Merchant Hag Melentia'].find(e=>e.rowId===75400300);
    const loaded=await storage.loadRun(backup);
    return {quantity:ring.quantity,price:ring.price,loaded:loaded.success,seed:storage.data.randomizer.itemSeed,
      tiles:storage.data.merchants.reduce((n,c)=>n+(c.shopItems?.length || 0),0)};
  }, beforeNewRun.backup);
  assert.deepEqual(result,{quantity:2,price:5240,loaded:true,seed:'461494255511659',tiles:81});
  console.log('Restart, duplicate, new paired seed, ambiguous enemies, corrupt/stale/conflicting PARAM, archive restoration passed.');
}
