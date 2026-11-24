import fs from 'node:fs/promises';
import path from 'node:path';

// Browser integration tests use the same commands and metadata as the desktop host.
// The release test separately operates the real native picker and Rust reader.
export async function connectTestSource(page, folder) {
  await page.exposeFunction('testSource',async(command,args={})=>{
    if(command==='choose_generation_directory') return folder;
    if(args.root!==folder) throw new Error('Unexpected test directory');
    if(command==='list_generation_files') {
      const names=(await fs.readdir(folder)).filter(n=>args.kind==='params'?n.endsWith('.param'):/^(items|enemies).*\.txt$/.test(n));
      return Promise.all(names.map(async name=>{
        const stat=await fs.stat(path.join(folder,name));
        return {name,size:stat.size,modified:Math.floor(stat.mtimeMs)};
      }));
    }
    if(command==='read_generation_file' && path.basename(args.name)===args.name)
      return (await fs.readFile(path.join(folder,args.name))).toString('base64');
    throw new Error(command);
  });
  await page.addInitScript(()=>{
    window.__TAURI__={core:{invoke:async(command,args)=>{
      const result=await window.testSource(command,args);
      return command==='read_generation_file' ? Uint8Array.from(atob(result),c=>c.charCodeAt(0)).buffer : result;
    }}};
  });
}
export async function configureAndStart(page) {
  await page.locator('#btn-new-run').click();
  await page.locator('#rz-sheets').click();
  await page.locator('#rz-params').click();
  await page.waitForFunction(()=>document.querySelector('#rz-latest').textContent.includes('410883171662446'));
  await page.locator('.btn-close-settings').click();
  await page.locator('#btn-new-run').click();
  await page.waitForFunction(()=>document.querySelector('#seed-items').value==='461494255511659',null,{timeout:10000}).catch(async error=>{
    throw new Error(error.message+' '+await page.locator('#rz-status').textContent());
  });
}
