import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconCatalog } from './icon-catalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');

console.log('Building dist folder for Tauri...');

// Clean dist directory
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir, { recursive: true });

// Copy index.html
fs.copyFileSync(path.join(rootDir, 'index.html'), path.join(distDir, 'index.html'));

// Copy directories: css, js, assets
const dirsToCopy = ['css', 'js', 'assets'];
for (const dir of dirsToCopy) {
  const src = path.join(rootDir, dir);
  const dest = path.join(distDir, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, { recursive: true });
  }
}

const iconRoot = path.join(rootDir, 'Icons_ds2');
const {files,index} = iconCatalog(iconRoot);
if (!files.length) throw new Error('Отсутствуют игровые иконки');
for (const file of files) {
  const target=path.join(distDir,'Icons_ds2',file.path);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(path.join(iconRoot,file.path),target);
}
const indexJson = JSON.stringify(index);
fs.writeFileSync(path.join(rootDir,'assets/randomizer/icon-index.json'),indexJson);
fs.writeFileSync(path.join(distDir,'assets/randomizer/icon-index.json'),indexJson);
console.log('Embedded PNGs:',files.length);

console.log('✔ dist folder successfully prepared for Tauri!');
