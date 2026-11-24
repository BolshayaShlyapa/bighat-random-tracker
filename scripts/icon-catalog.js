import fs from 'node:fs';
import path from 'node:path';
import {iconIndex} from '../js/randomizer-data.js';

export function iconCatalog(root) {
  const files=fs.readdirSync(root,{recursive:true,withFileTypes:true})
    .filter(entry=>entry.isFile() && /\.png$/i.test(entry.name))
    .map(entry=>({name:entry.name,path:path.relative(root,path.join(entry.parentPath,entry.name)).split(path.sep).join('/')}));
  const index=Object.fromEntries([...iconIndex(files)].filter(([,matches])=>matches.length===1)
    .map(([id,[entry]])=>[id,entry]));
  return {files,index};
}
