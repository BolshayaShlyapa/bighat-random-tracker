import fs from 'fs';

// 1. Update css/components.css
let css = fs.readFileSync('css/components.css', 'utf8');
const oldGrid = '--item-size: clamp(60px, 8.5vh, 72px);';
const newGrid = '--item-size: var(--rz-item-size, clamp(60px, 8.5vh, 72px));';
if (css.includes(oldGrid)) {
  css = css.replace(oldGrid, newGrid + '\r\n.rz-scale-row { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; }\r\n.rz-scale-row input[type="range"] { flex: 1; min-width: 120px; max-width: 180px; accent-color: #c9a44c; cursor: pointer; }\r\n.rz-scale-val { font-variant-numeric: tabular-nums; min-width: 3rem; color: #e5c158; }');
  fs.writeFileSync('css/components.css', css);
  console.log('css/components.css updated');
} else {
  console.log('css/components.css already updated or pattern not found');
}

// 2. Update index.html
let html = fs.readFileSync('index.html', 'utf8');
const targetMode = '<label>Показ ассортимента <select id="rz-mode" class="settings-select"><option value="discovery">Discovery Mode</option><option value="spoiler">Spoiler Mode</option></select></label>';
const scaleHtml = targetMode + '\r\n            <div class="rz-scale-row"><label for="rz-scale">Масштаб витрины магазина</label><input id="rz-scale" type="range" min="48" max="100" step="2" value="64"><span id="rz-scale-value" class="rz-scale-val">64px</span></div>';
if (html.includes(targetMode) && !html.includes('id="rz-scale"')) {
  html = html.replace(targetMode, scaleHtml);
  fs.writeFileSync('index.html', html);
  console.log('index.html updated');
} else {
  console.log('index.html already updated or pattern not found');
}

// 3. Update js/shop-integration.js
let js = fs.readFileSync('js/shop-integration.js', 'utf8');
const targetInit = 'initIconDirectory(()=>{invalidateIcons(); storage.notifyListenersOnly();});';
const scaleJs = targetInit + '\r\n  const scaleInput = el("rz-scale"), scaleValue = el("rz-scale-value");\r\n  function applyScale(val) {\r\n    val = Math.max(48, Math.min(100, Number(val) || 64));\r\n    document.documentElement.style.setProperty("--rz-item-size", val + "px");\r\n    if (scaleInput) scaleInput.value = val;\r\n    if (scaleValue) scaleValue.textContent = val + "px";\r\n    localStorage.setItem("bighat_rz_scale", String(val));\r\n  }\r\n  const savedScale = localStorage.getItem("bighat_rz_scale") || 64;\r\n  applyScale(savedScale);\r\n  if (scaleInput) scaleInput.oninput = () => applyScale(scaleInput.value);';
if (js.includes(targetInit) && !js.includes('bighat_rz_scale')) {
  js = js.replace(targetInit, scaleJs);
}

const newDesc = `function itemDescription(entry) {
  return [
    entry.name,
    entry.trade ? 'Обмен: ' + (entry.materialName || entry.condition || 'Боссова душа') : '',
    entry.condition && !entry.trade ? entry.condition : '',
    'Количество: ' + (entry.quantity ?? '?'),
    entry.trade ? (entry.price != null ? 'Доплата: ' + entry.price + ' душ' : 'Без доплаты') : 'Души: ' + (entry.price ?? 'Unknown')
  ].filter(Boolean).join('\\n');
}`;

if (js.includes("entry.trade ? 'Обмен' : ''")) {
  js = js.replace(/function itemDescription\(entry\)[\s\S]*?\.join\('\\n'\);\r?\n\}/, newDesc);
}
fs.writeFileSync('js/shop-integration.js', js);
console.log('js/shop-integration.js updated');
