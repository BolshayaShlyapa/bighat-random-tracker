import fs from 'fs';

let css = fs.readFileSync('css/components.css', 'utf8');

const badBlock = `#rz-grid, .assembly-blocks-list:has(.rz-tile) {
  --item-size: var(--rz-item-size, clamp(60px, 8.5vh, 72px));
.rz-scale-row { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; }
.rz-scale-row input[type="range"] { flex: 1; min-width: 120px; max-width: 180px; accent-color: #c9a44c; cursor: pointer; }
.rz-scale-val { font-variant-numeric: tabular-nums; min-width: 3rem; color: #e5c158; }
  display: grid;
  grid-template-columns: repeat(auto-fill, min(100%, var(--item-size)));
  gap: 2px;
  align-content: start;
  min-width: 0;
  min-height: 0;
  overflow: hidden auto;
  overscroll-behavior: contain;
}`;

const goodBlock = `.rz-scale-row { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; }
.rz-scale-row input[type="range"] { flex: 1; min-width: 120px; max-width: 180px; accent-color: #c9a44c; cursor: pointer; }
.rz-scale-val { font-variant-numeric: tabular-nums; min-width: 3rem; color: #e5c158; }
#rz-grid, .assembly-blocks-list:has(.rz-tile) {
  --item-size: var(--rz-item-size, clamp(60px, 8.5vh, 72px));
  display: grid;
  grid-template-columns: repeat(auto-fill, min(100%, var(--item-size)));
  gap: 2px;
  align-content: start;
  min-width: 0;
  min-height: 0;
  overflow: hidden auto;
  overscroll-behavior: contain;
}`;

css = css.replace(badBlock.replace(/\r?\n/g, '\r\n'), goodBlock.replace(/\r?\n/g, '\r\n'));
fs.writeFileSync('css/components.css', css);
console.log('Fixed css/components.css block placement');
