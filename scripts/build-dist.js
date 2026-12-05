import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconCatalog } from './icon-catalog.js';
import { buildFmgLocalizationModule } from './build-fmg-localization.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');

const normTierName = (s) => String(s || '').toLowerCase().replace(/[,.\-']/g, ' ').replace(/\s+/g, ' ').trim();
const RUSSIAN_ITEM_ALIASES = {
  'кирка': [2610000, 'pickaxe']
};

function buildTierlistsModule() {
  const tierDir = path.join(rootDir, 'tierlists');
  const manifestPath = path.join(tierDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) return;

  const itemRefPath = path.join(rootDir, 'assets', 'randomizer', 'ItemParam.txt');
  const idToName = new Map();
  const nameToIds = new Map();
  if (fs.existsSync(itemRefPath)) {
    for (const line of fs.readFileSync(itemRefPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^(\d+)\s+(.+)$/);
      if (!m) continue;
      const id = Number(m[1]);
      const name = m[2].trim();
      idToName.set(id, name);
      const norm = normTierName(name);
      if (!nameToIds.has(norm)) nameToIds.set(norm, []);
      nameToIds.get(norm).push(id);
    }
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const groups = (manifest.groups || []).map(group => ({
    ...group,
    profiles: (group.profiles || []).map(profile => {
      const itemIds = new Set();
      const names = new Set();
      const filePath = path.join(tierDir, profile.file);
      if (fs.existsSync(filePath)) {
        for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
          const clean = rawLine.replace(/#.*$/, '').trim();
          if (!clean) continue;
          const idMatch = clean.match(/^(\d+)(?:\s+(.+))?$/);
          if (idMatch) {
            const id = Number(idMatch[1]);
            itemIds.add(id);
            const refName = idToName.get(id);
            if (refName) names.add(normTierName(refName));
            if (idMatch[2]) names.add(normTierName(idMatch[2]));
            for (const [alias, target] of Object.entries(RUSSIAN_ITEM_ALIASES)) {
              if (target[0] === id) names.add(alias);
            }
            continue;
          }
          const norm = normTierName(clean);
          names.add(norm);
          const alias = RUSSIAN_ITEM_ALIASES[norm];
          if (alias) {
            itemIds.add(alias[0]);
            names.add(normTierName(alias[1]));
          } else {
            for (const id of nameToIds.get(norm) || []) itemIds.add(id);
          }
        }
      }
      return {
        ...profile,
        itemIds: [...itemIds].sort((a, b) => a - b),
        names: [...names]
      };
    })
  }));

  const header = '// Auto-generated from tierlists/manifest.json by scripts/build-dist.js. Do not edit manually.\n';
  fs.writeFileSync(
    path.join(rootDir, 'js', 'tierlists-data.js'),
    `${header}export const TIERLIST_MANIFEST = ${JSON.stringify({ groups }, null, 2)};\n`
  );
}

console.log('Building dist folder for Tauri...');
buildTierlistsModule();
const fmgStats = buildFmgLocalizationModule(rootDir);
if (fmgStats) {
  console.log(`FMG localization generated (${fmgStats.itemCountById} items, ${fmgStats.descCountRu} descriptions, ${Math.round(fmgStats.byteLength / 1024)} KB)`);
}

// Clean dist directory
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir, { recursive: true });

// Copy index.html
fs.copyFileSync(path.join(rootDir, 'index.html'), path.join(distDir, 'index.html'));

const UNUSED_ASSET_PREFIXES = [
  'images/informaciya_po_rezistam',
  'images/Icon1',
  'images/ds2_sotfs_logo.png',
  'images/Iconca/app_icon.png',
  'images/Iconca/background_logo.png',
  'images/Iconca/bacrkground_logo2.png',
  'images/Iconca/bighat_icon.png'
];

// Copy directories: css, js, assets (tierlists are already compiled into js/tierlists-data.js)
const dirsToCopy = ['css', 'js', 'assets'];
for (const dir of dirsToCopy) {
  const src = path.join(rootDir, dir);
  const dest = path.join(distDir, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, {
      recursive: true,
      filter: dir === 'assets'
        ? (itemPath) => {
            const rel = path.relative(src, itemPath).replace(/\\/g, '/');
            if (!rel) return true;
            return !UNUSED_ASSET_PREFIXES.some(prefix => rel === prefix || rel.startsWith(`${prefix}/`));
          }
        : undefined
    });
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
