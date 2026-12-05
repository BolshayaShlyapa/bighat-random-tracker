import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { readFileSync, readdirSync } from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import { once } from 'node:events';
import { connectTestSource, configureAndStart } from './generation-test-source.js';
import { generations, iconIndex, matchShops, readParam } from '../js/randomizer-data.js';

console.log('=== STARTING 20 SCENARIOS VERIFICATION ===\n');

// Scenarios 2, 3, 4, 5, 6, 9, 10: Data parsing, indexing, pricing, Ornifex & trades
const icons = iconIndex(readdirSync('Icons_ds2').map(name => ({ name })));
assert.ok(icons.size >= 1700, `Expected at least 1700 indexed icons, got ${icons.size}`);
console.log(`[PASS] Scenario 5: Indexed Icons_ds2 (${icons.size} unique IDs)`);

const [run] = generations(readdirSync('test_generation').map(name => ({ name })));
assert.ok(run && run.file, 'Expected control run generation found');
const sheetText = readFileSync(path.join('test_generation', run.file.name), 'utf8');
const shopRows = readParam(Uint8Array.from(readFileSync('test_generation/ShopLineupParam.param')).buffer, 'SHOP_LINEUP_PARAM');
const itemRows = readParam(Uint8Array.from(readFileSync('test_generation/ItemParam.param')).buffer, 'ITEM_PARAM');
const shopRef = readFileSync('assets/randomizer/ShopLineupParam.txt', 'utf8');
const itemRef = readFileSync('assets/randomizer/ItemParam.txt', 'utf8');

const matchResult = matchShops(sheetText, shopRows, itemRows, shopRef, itemRef, icons, true);
assert.ok(matchResult.trusted, 'Expected matchResult to be trusted');
assert.equal(matchResult.entries.filter(e => e.issue).length, 0, 'Expected 0 unresolved shop entries');
console.log(`[PASS] Scenario 2: Import control generation (trusted = true, ${matchResult.entries.length} items, 0 unresolved)`);

const whiteRing = matchResult.entries.find(e => e.rowId === 75400300);
assert.ok(whiteRing, 'White Ring entry found');
assert.equal(whiteRing.name, 'White Ring');
assert.equal(whiteRing.equipId, 40550000);
assert.equal(whiteRing.base, 10000);
assert.equal(whiteRing.price, 5240);
assert.equal(whiteRing.iconFile, 'AS_IC_0040550000.png');
console.log(`[PASS] Scenario 3: White Ring matched (row 75400300, AS_IC_0040550000.png, 5240 souls)`);

const controlPrices = [416, 463, 1901, 2972, 5124, 548, 1536, 19113, 7620, 4000, 12000, 1000];
for (const val of controlPrices) {
  assert.ok(matchResult.entries.some(e => e.price === val), `Control price ${val} found`);
}
console.log(`[PASS] Scenario 4: All 12 control prices verified`);

const blackWitchItem = itemRows.get(21500102);
assert.ok(blackWitchItem, 'Item 21500102 in ItemParam');
assert.equal(icons.get(blackWitchItem.iconId)[0].name, 'AM_IC_0021500102.png');
console.log(`[PASS] Scenario 6: Black Witch Gloves (21500102) mapped to AM_IC_0021500102.png`);

const infiniteStock = matchResult.entries.filter(e => e.quantity === '∞');
assert.ok(infiniteStock.length > 0, 'Found infinite stock entries');
console.log(`[PASS] Scenario 9: Infinite stock items handled (${infiniteStock.length} items)`);

const withConditions = matchResult.entries.filter(e => e.condition && e.condition.length > 0);
assert.ok(withConditions.some(e => e.condition.includes('Majula')));
assert.ok(withConditions.some(e => e.condition.includes('1000 Souls')));
console.log(`[PASS] Scenario 10: Unlock conditions handled (Majula, 1000 Souls, boss souls)`);

const ornifexTrades = matchResult.entries.filter(e => e.merchant === 'Weaponsmith Ornifex' && e.trade);
assert.equal(ornifexTrades.length, 38, `Expected 38 deduplicated Ornifex trades, got ${ornifexTrades.length}`);
assert.ok(ornifexTrades.every(e => !e.issue && e.materialName && /soul/i.test(e.materialName)), 'All Ornifex trades resolved with English materialName by default');
console.log(`[PASS] Special Case: All ${ornifexTrades.length} deduplicated Ornifex trades resolved with English soul names`);

// UI & Browser Scenarios against dist/
const root = path.resolve('dist');
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  try {
    const bytes = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }).end(bytes);
  } catch { res.writeHead(404).end(); }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') pageErrors.push(msg.text()); });

  await connectTestSource(page, path.resolve('test_generation'));
  await page.goto(origin);
  await page.waitForSelector('.tracker-card');
  const merchantCount = await page.locator('.tracker-card').count();
  assert.equal(merchantCount, 24, `Expected 24 real merchant cards after removing 16 non-merchants, got ${merchantCount}`);
  const removedPresent = await page.evaluate(async () => {
    const { REMOVED_NON_MERCHANT_IDS } = await import('/js/mock-data.js');
    return Array.from(REMOVED_NON_MERCHANT_IDS).filter(id => document.querySelector(`.tracker-card[data-card-id="${id}"]`));
  });
  assert.deepEqual(removedPresent, [], `Removed non-merchant cards must not render: ${removedPresent.join(', ')}`);
  const merchantMetaCheck = await page.evaluate(() => {
    const readCard = (id) => {
      const el = document.querySelector(`.tracker-card[data-card-id="${id}"]`);
      if (!el) return null;
      return {
        name: el.querySelector('.card-entity-name')?.textContent?.trim(),
        role: el.querySelector('.char-role-meta')?.textContent?.trim(),
        location: el.querySelector('.card-entity-locations')?.textContent?.trim()
      };
    };
    return {
      maglin: readCard('m_torgovets_brony_maglin'),
      chloanne: readCard('m_torgovka_rudoy_hloenn'),
      straid: readCard('m_streyd_iz_olafisa'),
      grandahl: readCard('m_grandal_idushchiy_vo_tme'),
      felkin: readCard('m_felkin_izgoy')
    };
  });
  assert.deepEqual(merchantMetaCheck, {
    maglin: { name: 'Maughlin', role: 'Armourer', location: 'Majula' },
    chloanne: { name: 'Chloanne', role: 'Stone Trader', location: 'Earthen Peak' },
    straid: { name: 'Straid', role: 'Boss Weaponsmith', location: 'The Lost Bastille' },
    grandahl: { name: 'Grandahl', role: 'Pilgrims of Dark Covenant', location: 'Drangleic Castle' },
    felkin: { name: 'Felkin', role: 'Hex Merchant', location: "Huntsman's Copse" }
  });
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'Default language on fresh install must be English');
  assert.equal(await page.evaluate(() => document.documentElement.style.zoom), '1.5', 'Default UI scale on fresh install must be 150% (1.5)');
  assert.equal(await page.locator('#select-ui-scale').inputValue(), '1.5', 'Default #select-ui-scale value must be 1.5');
  console.log('[PASS] Scenario 1: App loaded in English & 150% UI scale by default, 24 tracker cards rendered (16 non-merchants excluded, updated metadata verified)');

  await page.locator('.btn-close-help').click();
  // Verify desktop shell interactions: Ctrl+K search focus, compact pinned sidebar, quick hints popover
  await page.keyboard.press('Control+KeyK');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'search-input', 'Ctrl+K must focus #search-input');
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('search-input')).outlineStyle), 'none', 'Focused #search-input must not show an inner rectangular outline');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#btn-toggle-sidebar').count(), 0, 'Sidebar expand toggle button must be removed');
  await page.evaluate(() => localStorage.setItem('bighat_sidebar_expanded', 'true'));
  await page.reload();
  await page.waitForSelector('.tracker-card');
  await page.locator('.btn-close-help:visible').click({ timeout: 1000 }).catch(() => {});
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('sidebar-expanded')), false, 'Sidebar must remain permanently compact even if legacy storage key is set');

  for (const zoomValue of [1, 1.25]) {
    await page.evaluate((z) => {
      document.documentElement.style.zoom = String(z);
      window.scrollTo(0, 0);
    }, zoomValue);
    await page.waitForTimeout(80);
    const topState = await page.evaluate(() => {
      const footer = document.querySelector('.sidebar-footer').getBoundingClientRect();
      const help = document.getElementById('btn-help').getBoundingClientRect();
      return { ih: window.innerHeight, footer, help };
    });
    assert.ok(topState.footer.top >= 0 && topState.footer.bottom <= topState.ih + 1, `Sidebar footer must stay inside viewport bottom at top (zoom=${zoomValue})`);
    assert.ok(topState.help.bottom <= topState.ih + 1, `Sidebar utility buttons must stay visible at top (zoom=${zoomValue})`);

    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(80);
    const scrolledState = await page.evaluate(() => {
      const footer = document.querySelector('.sidebar-footer').getBoundingClientRect();
      const help = document.getElementById('btn-help').getBoundingClientRect();
      return { ih: window.innerHeight, footer, help };
    });
    assert.ok(scrolledState.footer.top >= 0 && scrolledState.footer.bottom <= scrolledState.ih + 1, `Sidebar footer must stay pinned at viewport bottom when scrolled (zoom=${zoomValue})`);
    assert.ok(scrolledState.help.bottom <= scrolledState.ih + 1, `Sidebar utility buttons must stay visible when scrolled (zoom=${zoomValue})`);
  }
  await page.evaluate(() => {
    window.bigHatApp.applyUiScale('1', false);
    window.scrollTo(0, 0);
  });

  assert.equal(await page.locator('#btn-quick-hints').count(), 0, 'Hotkeys icon button must be removed from sidebar');
  assert.equal(await page.locator('#btn-restore-banner').count(), 0, 'Show Hotkeys button must be removed from guide footer');

  const melentiaId = 'm_staraya_torgovka_melentiya';
  const legacyRun = await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    const c = storage.data.merchants.find(m => m.id === id);
    c.status.isImportant = true;
    c.tags.push('favorite');
    c.customNote = 'Do not lose this note';
    return storage.prepareFullRunExport();
  }, melentiaId);

  // Scenario 17 & 18: Works cleanly before import
  const melentiaCard = page.locator(`.tracker-card[data-card-id="${melentiaId}"]`);
  await melentiaCard.locator('.rz-build').click();
  await page.waitForSelector('#settings-modal:not(.modal-hidden)');
  assert.match(await page.locator('#rz-status').innerText(), /need a run|Select folder/i);
  console.log('[PASS] Scenarios 17 & 18: Works cleanly without active generation import');

  // Test autofill directly after picking folders (WITHOUT clicking "New Run")
  await page.locator('#rz-sheets').click();
  await page.locator('#rz-params').click();
  await page.waitForFunction(() => document.querySelector('#rz-latest').textContent.includes('410883171662446'));
  await page.locator('.btn-close-settings').click();
  await melentiaCard.locator('.rz-build').click();
  await melentiaCard.locator('.rz-tile').first().waitFor();
  assert.equal(await page.evaluate(() => Boolean(document.querySelector('#rz-preview')?.open)), false);
  assert.ok(await melentiaCard.locator('.rz-tile').count() >= 20);
  const preservedAfterAutofill = await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    const c = storage.data.merchants.find(m => m.id === id);
    const seed = document.getElementById('seed-items')?.value;
    storage.resetToDemo();
    localStorage.removeItem('bighat_generation_sheets');
    localStorage.removeItem('bighat_generation_params');
    localStorage.removeItem('bighat_seed-items');
    localStorage.removeItem('bighat_seed-enemies');
    if (document.getElementById('seed-items')) document.getElementById('seed-items').value = '';
    if (document.getElementById('seed-enemies')) document.getElementById('seed-enemies').value = '';
    return { isImportant: c.status.isImportant, tags: c.tags, note: c.customNote, seed };
  }, melentiaId);
  assert.equal(preservedAfterAutofill.isImportant, true);
  assert.ok(preservedAfterAutofill.tags.includes('favorite'));
  assert.equal(preservedAfterAutofill.note, 'Do not lose this note');
  assert.equal(preservedAfterAutofill.seed, '461494255511659');
  console.log('[PASS] Autofill with configured folders imports generation into current run without resetting progress');

  await configureAndStart(page);
  const toolbarUiCheck = await page.evaluate(() => ({
    kbdBadges: document.querySelectorAll('.search-wrapper .search-kbd-group').length,
    tierlistVisible: Boolean(document.getElementById('btn-tierlist')?.offsetParent),
    titleSize: parseFloat(getComputedStyle(document.getElementById('toolbar-section-title')).fontSize),
    dateText: document.getElementById('gen-status-date')?.textContent.trim(),
    timeText: document.getElementById('gen-status-time')?.textContent.trim(),
    genState: document.getElementById('gen-status-block')?.dataset.genState
  }));
  assert.equal(toolbarUiCheck.kbdBadges, 0, 'Search shortcut badges must be removed');
  assert.equal(toolbarUiCheck.tierlistVisible, true, 'Tierlist button must be visible');
  assert.ok(toolbarUiCheck.titleSize >= 24, `Section title font-size should be enlarged, got ${toolbarUiCheck.titleSize}`);
  assert.match(toolbarUiCheck.dateText, /^\d{2}\.\d{2}\.\d{4}$/);
  assert.match(toolbarUiCheck.timeText, /^\d{2}:\d{2}$/);
  assert.equal(toolbarUiCheck.genState, 'idle');

  await page.locator('#gen-status-block').click();
  await page.waitForFunction(() => document.getElementById('gen-status-block')?.dataset.genState === 'idle');
  assert.equal(await page.locator('#btn-new-run').evaluate(el => el.classList.contains('btn-new-run-glow')), false);
  assert.equal(await page.locator('#btn-gen-seeds-toggle').count(), 0, 'Seeds popover toggle should not appear on main header');
  assert.equal(await page.locator('#seed-items').inputValue(), '461494255511659');

  assert.equal(await page.locator('.rz-tile').count(), 0, 'Discovery Mode must start with 0 pre-filled shop tiles');
  // Also verify attachRandomizer clears shop tiles from another generation in Discovery Mode
  const staleCleared = await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    const c = storage.data.merchants.find(m => m.id === id);
    c.shopItems = [{ id: 'rz_stale', shopEntry: { name: 'Stale Sword', iconId: 1000000, line: 1 } }];
    c.shopGeneration = 'old_hash_123';
    c.isAutoShop = true;
    await storage.attachRandomizer(storage.data.randomizer);
    return { count: document.querySelectorAll('.rz-tile').length, blocks: c.shopItems.length, mode: c.isAutoShop };
  }, melentiaId);
  assert.equal(staleCleared.count, 0);
  assert.equal(staleCleared.blocks, 0);
  assert.equal(staleCleared.mode, false);
  console.log('[PASS] Generation imported via native source flow (Discovery Mode leaves shops empty until filled)');

  // Scenario 11: Scale adjustment
  await page.locator('#btn-settings').click();
  const scaleInput = page.locator('#rz-scale');
  await scaleInput.fill('72');
  await scaleInput.dispatchEvent('input');
  assert.equal(await page.locator('#rz-scale-value').innerText(), '72px');
  await scaleInput.fill('64');
  await scaleInput.dispatchEvent('input');
  assert.equal(await page.locator('#rz-scale-value').innerText(), '64px');
  // Verify Obsidian & Gold default and absence of palette switcher in Settings
  assert.equal(await page.locator('#select-tracker-palette').count(), 0);
  const defaultPaletteCheck = await page.evaluate(() => ({
    attr: document.documentElement.dataset.palette,
    accent: getComputedStyle(document.documentElement).getPropertyValue('--gold-primary').trim().toLowerCase()
  }));
  assert.equal(defaultPaletteCheck.attr, undefined);
  assert.equal(defaultPaletteCheck.accent, '#d8b26e');
  await page.locator('.btn-close-settings').click();
  console.log('[PASS] Scenario 11: Obsidian & Gold default and shop icon scale slider verified');

  // Scenario 7: Melentia + category markers + double-click purchase toggle
  await melentiaCard.locator('.rz-build').click();
  await melentiaCard.locator('.rz-tile').first().waitFor();
  assert.equal(await page.evaluate(() => Boolean(document.querySelector('#rz-preview')?.open)), false);
  const melentiaTiles = await melentiaCard.locator('.rz-tile').count();
  const rowCount = await melentiaCard.locator('.rz-cat-row').count();
  const markerCount = await melentiaCard.locator('.rz-cat-marker').count();
  assert.ok(melentiaTiles >= 20 && rowCount >= 5 && rowCount === markerCount, `Expected >=20 tiles and >=5 category rows, got ${melentiaTiles} / ${rowCount}`);
  assert.equal(await melentiaCard.locator('.rz-tile .assembly-block-right-actions').count(), 0);
  assert.equal(await melentiaCard.locator('.assembly-paste-zone').count(), 0);

  const firstThumb = melentiaCard.locator('.rz-thumb').first();
  const secondThumb = melentiaCard.locator('.rz-thumb').nth(1);
  await firstThumb.scrollIntoViewIfNeeded();
  await page.waitForSelector('.rz-thumb canvas');
  // Single LMB click on shop tile must NOT open Lightbox
  await firstThumb.click();
  await page.waitForTimeout(300);
  assert.ok(await page.locator('#bighat-lightbox-modal').evaluate(el => el.classList.contains('lightbox-modal-hidden')), 'Single LMB click must not open Lightbox');
  // Double LMB marks as purchased; RMB marks second tile with shimmering gold border
  await firstThumb.dblclick();
  await page.waitForFunction(() => document.querySelector('.rz-thumb canvas')?.getAttribute('aria-label')?.includes('Purchased'));
  const purchasedAria = await firstThumb.locator('canvas').getAttribute('aria-label');
  assert.match(purchasedAria, /0 · Purchased/);
  await secondThumb.click({ button: 'right' });
  await page.waitForFunction(() => document.querySelectorAll('.rz-thumb')[1]?.classList.contains('is-marked'));
  await page.reload();
  await page.locator('.btn-close-help:visible').click({ timeout: 1000 }).catch(() => {});
  const reloadedMelentia = page.locator(`.tracker-card[data-card-id="${melentiaId}"]`);
  await reloadedMelentia.locator('.rz-thumb').first().scrollIntoViewIfNeeded();
  await reloadedMelentia.locator('.rz-thumb canvas').first().waitFor();
  const reloadedAria = await reloadedMelentia.locator('.rz-thumb').first().locator('canvas').getAttribute('aria-label');
  assert.match(reloadedAria, /0 · Purchased/);
  assert.equal(await reloadedMelentia.locator('.rz-thumb').nth(1).evaluate(el => el.classList.contains('is-marked')), true, 'RMB gold mark must persist across reload');
  // Verify strictly one row per category even if shopItems are stored unsorted
  const uniqueCheck = await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    const card = storage.data.merchants.find(m => m.id === id);
    const orig = card.shopItems.slice();
    card.shopItems.reverse();
    storage.notify();
    await new Promise(r => setTimeout(r, 50));
    const cats = Array.from(document.querySelectorAll(`.tracker-card[data-card-id="${id}"] .rz-cat-row`)).map(r => r.dataset.category);
    card.shopItems = orig;
    storage.notify();
    await new Promise(r => setTimeout(r, 50));
    return { cats, unique: new Set(cats).size === cats.length };
  }, melentiaId);
  assert.ok(uniqueCheck.unique, `Expected strictly 1 row per category even when unsorted, got: ${uniqueCheck.cats.join(', ')}`);
  await reloadedMelentia.locator('.rz-thumb canvas').first().waitFor();
  await reloadedMelentia.locator('.rz-shop-list').screenshot({ path: path.join(os.tmpdir(), 'melentia_purchased_check.png') });
  // Toggle both back so remaining tests see standard state
  await reloadedMelentia.locator('.rz-thumb').nth(1).click({ button: 'right' });
  await page.waitForFunction(() => !document.querySelectorAll('.rz-thumb')[1]?.classList.contains('is-marked'));
  await reloadedMelentia.locator('.rz-thumb').first().dblclick();
  await page.waitForFunction(() => !document.querySelector('.rz-thumb canvas')?.getAttribute('aria-label')?.includes('Purchased'));

  // Verify sticky merchant avatar follows the top edge below .app-header when scrolled down (using Maughlin's taller 54-item card)
  const maughlinId = 'm_torgovets_brony_maglin';
  const maughlinCard = page.locator(`.tracker-card[data-card-id="${maughlinId}"]`);
  await maughlinCard.locator('.rz-build').click();
  await maughlinCard.locator('.rz-tile').first().waitFor();
  const maughlinTiles = await maughlinCard.locator('.rz-tile').count();
  assert.equal(maughlinTiles, 54, `Expected 54 accurate Maughlin tiles, got ${maughlinTiles}`);
  assert.equal(await page.locator('.rz-tier-star').count(), 0, 'Default tierlist "None" must not show any stars');

  // Verify Hold-LMB Gift Popover (condition + English randomized gifts) for the 17 specified NPCs and exclusion for others
  const holdGiftAndInspect = async (cardId) => {
    const giftBtn = page.locator(`.tracker-card[data-card-id="${cardId}"] .status-box-gift`);
    await giftBtn.scrollIntoViewIfNeeded();
    const box = await giftBtn.boundingBox();
    assert.ok(box, `Missing boundingBox for .status-box-gift on ${cardId}`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(250);
    const duringHold = await page.evaluate(() => {
      const pop = document.getElementById('gift-info-popover');
      return {
        peeking: document.documentElement.classList.contains('is-gift-peeking'),
        visible: Boolean(pop && !pop.classList.contains('dropdown-hidden')),
        text: pop ? pop.innerText : ''
      };
    });
    await page.mouse.up({ button: 'left' });
    await page.waitForTimeout(40);
    const afterUp = await page.evaluate((id) => {
      const pop = document.getElementById('gift-info-popover');
      const card = document.querySelector(`.tracker-card[data-card-id="${id}"] .status-box-gift`);
      return {
        peeking: document.documentElement.classList.contains('is-gift-peeking'),
        visible: Boolean(pop && !pop.classList.contains('dropdown-hidden')),
        hasGiftActive: Boolean(card && card.classList.contains('active'))
      };
    }, cardId);
    return { duringHold, afterUp };
  };

  const maughlinGift = await holdGiftAndInspect(maughlinId);
  assert.equal(maughlinGift.duringHold.peeking, true, 'Holding Gift on Maughlin must hide cursor via is-gift-peeking');
  assert.equal(maughlinGift.duringHold.visible, true, 'Holding Gift on Maughlin must show #gift-info-popover');
  assert.match(maughlinGift.duringHold.text, /Unlock condition:/i);
  assert.match(maughlinGift.duringHold.text, /Spend 15k souls and talk with 0 souls held\./);
  assert.match(maughlinGift.duringHold.text, /Skeptic's Spice/);
  assert.match(maughlinGift.duringHold.text, /x2/);
  assert.equal(maughlinGift.afterUp.peeking, false, 'Releasing Gift must restore cursor');
  assert.equal(maughlinGift.afterUp.visible, false, 'Releasing Gift must hide #gift-info-popover');
  assert.equal(maughlinGift.afterUp.hasGiftActive, false, 'Hold-peek Gift must NOT toggle hasGift');

  // Quick click toggles hasGift without opening #gift-info-popover
  await maughlinCard.locator('.status-box-gift').click();
  assert.equal(await maughlinCard.locator('.status-box-gift').evaluate(el => el.classList.contains('active')), true, 'Quick click must activate hasGift');
  assert.equal(await page.evaluate(() => !document.getElementById('gift-info-popover')?.classList.contains('dropdown-hidden')), false);
  await maughlinCard.locator('.status-box-gift').click();
  assert.equal(await maughlinCard.locator('.status-box-gift').evaluate(el => el.classList.contains('active')), false, 'Second quick click must deactivate hasGift');

  const melentiaGift = await holdGiftAndInspect(melentiaId);
  assert.equal(melentiaGift.duringHold.visible, true);
  assert.match(melentiaGift.duringHold.text, /Spend 10k souls\./);
  assert.match(melentiaGift.duringHold.text, /Iron Greatarrow/);
  assert.match(melentiaGift.duringHold.text, /x10/);
  assert.match(melentiaGift.duringHold.text, /Dragon Charm/);
  assert.match(melentiaGift.duringHold.text, /x3/);

  const navlaanGift = await holdGiftAndInspect('m_korolevskiy_mag_navlaan');
  assert.equal(navlaanGift.duringHold.visible, true);
  assert.match(navlaanGift.duringHold.text, /Complete assassination \/ item request quests\./);
  assert.match(navlaanGift.duringHold.text, /1\. Gilligan's Ladder/);
  assert.match(navlaanGift.duringHold.text, /Final Reward/);
  assert.match(navlaanGift.duringHold.text, /Old Ironclad Gauntlets/);
  assert.match(navlaanGift.duringHold.text, /Flame Quartz Ring\+2/);
  assert.match(navlaanGift.duringHold.text, /Lightning Bolt/);

  const mcduffGift = await holdGiftAndInspect('m_makdaff_tverdaya_ruka');
  assert.equal(mcduffGift.duringHold.peeking, false, 'Excluded NPC (McDuff) must NOT trigger is-gift-peeking');
  assert.equal(mcduffGift.duringHold.visible, false, 'Excluded NPC (McDuff) must NOT open #gift-info-popover');
  console.log('[PASS] Hold-LMB Gift Popover verified for specified NPCs (Maughlin, Melentia, Navlaan) and excluded for others (McDuff)');

  // Verify tierlist dropdown (None / Creators -> BigHat / Community -> Community) and glowing Pickaxe star
  await page.locator('#btn-tierlist').click();
  await page.waitForSelector('#tierlist-dropdown-menu:not(.dropdown-hidden)');
  const menuText = await page.locator('#tierlist-dropdown-menu').innerText();
  assert.match(menuText, /None/);
  assert.match(menuText, /Creators/);
  assert.match(menuText, /BigHat/);
  assert.match(menuText, /Community/);
  assert.equal(await page.locator('#tierlist-dropdown-menu .tierlist-menu-option.is-selected').getAttribute('data-tierlist-id'), 'none');

  await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    const c = storage.data.merchants.find(m => m.id === id);
    if (c?.shopItems?.[0]?.shopEntry) {
      window.__origMaughlinSlot0 = structuredClone(c.shopItems[0].shopEntry);
      c.shopItems[0].shopEntry = {
        ...c.shopItems[0].shopEntry,
        itemId: 2610000,
        equipId: 2610000,
        iconId: 2610000,
        iconFile: 'HQ_WP_IC_0002610000.png',
        name: 'Pickaxe'
      };
      storage.notify();
    }
  }, maughlinId);

  await page.locator('#tierlist-dropdown-menu .tierlist-menu-option[data-tierlist-id="bighat"]').click();
  await page.waitForFunction(() => document.querySelector('#btn-tierlist')?.classList.contains('has-active-tierlist'));
  await maughlinCard.locator('.rz-thumb.is-tier-fav .rz-tier-star').first().waitFor();
  assert.equal(await maughlinCard.locator('.rz-thumb.is-tier-fav').count(), 1, 'Only Pickaxe should get the BigHat star');
  assert.match(await maughlinCard.locator('.rz-thumb.is-tier-fav').first().getAttribute('aria-label'), /★ Tier list favorite: BigHat/);

  // Switch back to None and verify stars disappear cleanly
  await page.locator('#btn-tierlist').click();
  await page.locator('#tierlist-dropdown-menu .tierlist-menu-option[data-tierlist-id="none"]').click();
  await page.waitForFunction(() => !document.querySelector('#btn-tierlist')?.classList.contains('has-active-tierlist'));
  assert.equal(await maughlinCard.locator('.rz-tier-star').count(), 0);
  await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    const c = storage.data.merchants.find(m => m.id === id);
    if (c?.shopItems?.[0] && window.__origMaughlinSlot0) {
      c.shopItems[0].shopEntry = window.__origMaughlinSlot0;
      delete window.__origMaughlinSlot0;
      storage.notify();
    }
  }, maughlinId);
  await maughlinCard.locator('.rz-tile').first().waitFor();

  // Verify shop canvases remain synchronously preserved without flicker on Important/Gift toggle
  await maughlinCard.locator('.rz-thumb canvas').first().waitFor();
  const renderedBeforeToggle = await maughlinCard.locator('.rz-thumb canvas').count();
  assert.ok(renderedBeforeToggle > 0);
  await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    storage.toggleStatus('merchants', id, 'hasGift');
  }, maughlinId);
  const canvasesImmediateAfterGift = await maughlinCard.locator('.rz-thumb canvas').count();
  assert.equal(canvasesImmediateAfterGift, renderedBeforeToggle, 'Shop canvases must persist synchronously across hasGift toggle');
  await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    storage.toggleStatus('merchants', id, 'hasGift');
    storage.toggleStatus('merchants', id, 'isImportant');
  }, maughlinId);
  const canvasesImmediateAfterImportant = await maughlinCard.locator('.rz-thumb canvas').count();
  assert.equal(canvasesImmediateAfterImportant, renderedBeforeToggle, 'Shop canvases must persist synchronously across isImportant toggle');
  await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    storage.toggleStatus('merchants', id, 'isImportant');
  }, maughlinId);
  assert.equal(await maughlinCard.locator('.rz-thumb canvas').count(), renderedBeforeToggle);

  console.log(`[PASS] Scenario 8: Auto-build Maughlin shop (${maughlinTiles} items) & Tierlist dropdown/star highlight verified`);

  const stickyCheck = await page.evaluate(id => {
    const card = document.querySelector(`.tracker-card[data-card-id="${id}"]`);
    const rect = card.getBoundingClientRect();
    const sticky = card.querySelector('.card-left-sticky');
    const stickyH = sticky.getBoundingClientRect().height;
    const offset = Math.min(450, Math.max(140, Math.floor((rect.height - stickyH) * 0.5)));
    const targetY = Math.max(0, window.scrollY + rect.top + offset);
    window.scrollTo(0, targetY);
    const headerRect = document.querySelector('.app-header').getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const stickyRect = sticky.getBoundingClientRect();
    return { headerRect, cardRect, stickyRect };
  }, maughlinId);
  assert.ok(stickyCheck.cardRect.top < stickyCheck.headerRect.bottom - 100, `Expected card top scrolled past header, got cardTop=${stickyCheck.cardRect.top}, headerBottom=${stickyCheck.headerRect.bottom}`);
  assert.ok(stickyCheck.stickyRect.top >= stickyCheck.headerRect.bottom - 2 && stickyCheck.stickyRect.top <= stickyCheck.headerRect.bottom + 24, `Expected sticky avatar pinned right below header (${stickyCheck.headerRect.bottom}), got top=${stickyCheck.stickyRect.top}`);
  assert.ok(stickyCheck.stickyRect.bottom <= stickyCheck.cardRect.bottom + 2, `Expected sticky avatar inside card bounds, got stickyBottom=${stickyCheck.stickyRect.bottom}, cardBottom=${stickyCheck.cardRect.bottom}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  console.log(`[PASS] Scenario 7: Auto-build Melentia shop (${melentiaTiles} items, ${markerCount} category markers, LMB silent, RMB gold mark + DBL purchase persisted, sticky avatar pinned @ top=${Math.round(stickyCheck.stickyRect.top)}px)`);

  // Verify Hold-LMB Search Category Picker (pointer hide, category + merchant filtering, double-Escape & click reset)
  const holdSearchAndSelectCategory = async (targetCatId) => {
    const searchBox = await page.locator('.search-wrapper').boundingBox();
    assert.ok(searchBox, 'Missing .search-wrapper boundingBox');
    const startX = searchBox.x + searchBox.width / 2;
    const startY = searchBox.y + searchBox.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(240);
    const openState = await page.evaluate(() => {
      const wrap = document.querySelector('.search-wrapper');
      const menu = document.getElementById('search-category-menu');
      const opts = Array.from(document.querySelectorAll('#search-category-menu .search-cat-option'));
      const hovIdx = opts.findIndex(o => o.classList.contains('is-hovered'));
      const wrapRect = wrap?.getBoundingClientRect();
      const menuRect = menu?.getBoundingClientRect();
      return {
        scrubbing: document.documentElement.classList.contains('is-search-cat-scrubbing'),
        visible: Boolean(menu && !menu.classList.contains('dropdown-hidden')),
        optionCount: opts.length,
        hoveredIdx: hovIdx,
        catIds: opts.map(o => o.dataset.categoryId),
        wrapRect: wrapRect ? { left: wrapRect.left, width: wrapRect.width } : null,
        menuRect: menuRect ? { left: menuRect.left, width: menuRect.width } : null
      };
    });
    assert.equal(openState.scrubbing, true, 'Holding LMB on search bar must hide cursor via is-search-cat-scrubbing');
    assert.equal(openState.visible, true, 'Holding LMB on search bar must show #search-category-menu');
    assert.ok(openState.wrapRect && openState.menuRect);
    assert.ok(Math.abs(openState.menuRect.width - openState.wrapRect.width) <= 2, `Expected menu width (${openState.menuRect.width}) to match search bar (${openState.wrapRect.width})`);
    assert.ok(Math.abs(openState.menuRect.left - openState.wrapRect.left) <= 2, `Expected menu left (${openState.menuRect.left}) to align with search bar (${openState.wrapRect.left})`);
    assert.ok(openState.optionCount >= 9, `Expected >=9 category options, got ${openState.optionCount}`);
    const targetIdx = openState.catIds.indexOf(targetCatId);
    assert.ok(targetIdx >= 0, `Target category ${targetCatId} missing`);
    const dx = (targetIdx - openState.hoveredIdx) * 34;
    await page.mouse.move(startX + dx, startY, { steps: 6 });
    await page.waitForTimeout(40);
    await page.mouse.up({ button: 'left' });
    await page.waitForTimeout(60);
  };

  await holdSearchAndSelectCategory('rings');
  const afterRingFilter = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.tracker-card'));
    const chip = document.getElementById('search-category-chip');
    return {
      scrubbing: document.documentElement.classList.contains('is-search-cat-scrubbing'),
      menuVisible: !document.getElementById('search-category-menu')?.classList.contains('dropdown-hidden'),
      chipVisible: chip ? getComputedStyle(chip).display !== 'none' : false,
      chipLabel: chip?.querySelector('.search-category-chip-label')?.textContent?.trim(),
      cardIds: cards.map(c => c.dataset.cardId),
      catsPerCard: cards.map(c => Array.from(c.querySelectorAll('.rz-cat-row')).map(r => r.dataset.category))
    };
  });
  assert.equal(afterRingFilter.scrubbing, false);
  assert.equal(afterRingFilter.menuVisible, false);
  assert.equal(afterRingFilter.chipVisible, true);
  assert.equal(afterRingFilter.chipLabel, 'Rings');
  assert.deepEqual(afterRingFilter.cardIds.sort(), [melentiaId, maughlinId].sort());
  for (const cats of afterRingFilter.catsPerCard) {
    assert.deepEqual(cats, ['rings'], `Each filtered merchant card must only show "rings" category row, got: ${cats.join(', ')}`);
  }

  // Double Escape resets category filter and restores all 24 merchants & full shop rows
  await page.keyboard.press('Escape');
  await page.waitForTimeout(60);
  await page.keyboard.press('Escape');
  await page.waitForFunction((id) => {
    const cards = document.querySelectorAll('.tracker-card').length;
    const mel = document.querySelector(`.tracker-card[data-card-id="${id}"]`);
    return cards === 24 && mel && mel.querySelectorAll('.rz-cat-row').length >= 5;
  }, melentiaId);

  // Also verify manual click reset via #search-category-chip
  await holdSearchAndSelectCategory('rings');
  assert.equal(await page.locator('.tracker-card').count(), 2);
  await page.locator('#search-category-chip').click();
  await page.waitForFunction((id) => {
    const cards = document.querySelectorAll('.tracker-card').length;
    const mel = document.querySelector(`.tracker-card[data-card-id="${id}"]`);
    return cards === 24 && mel && mel.querySelectorAll('.rz-cat-row').length >= 5;
  }, melentiaId);
  console.log('[PASS] Hold-LMB Search Category Picker (filter merchants + single category, double-Escape & chip click reset) verified');

  // Verify Ornifex & Straid English soul trade tiles + Gavlan accurate inventory
  const gavlanCard = page.locator('.tracker-card[data-card-id="m_odinokiy_gavlan"]');
  await gavlanCard.locator('.rz-build').click();
  await gavlanCard.locator('.rz-tile').first().waitFor();
  assert.equal(await gavlanCard.locator('.rz-tile').count(), 5, 'Gavlan must have exactly 5 randomized items');

  for (const [mId, expectedCount] of [['m_oruzheynik_ornifeks', 53], ['m_streyd_iz_olafisa', 47]]) {
    const tCard = page.locator(`.tracker-card[data-card-id="${mId}"]`);
    await tCard.locator('.rz-build').click();
    await tCard.locator('.rz-tile').first().waitFor();
    const tCount = await tCard.locator('.rz-tile').count();
    assert.equal(tCount, expectedCount, `Expected ${expectedCount} tiles for ${mId}, got ${tCount}`);
    const firstTradeCanvas = tCard.locator('.rz-thumb[aria-label*="Requires: "]').first().locator('canvas');
    await firstTradeCanvas.waitFor();
    const aria = await firstTradeCanvas.getAttribute('aria-label');
    assert.match(aria, /Trade: .*Soul/i);
  }
  console.log('[PASS] Ornifex (53 items, 38 unique trades), Straid (47 items), and Gavlan (5 items) verified with English Boss Soul labels');

  // Scenario 12: Responsiveness
  await page.setViewportSize({ width: 960, height: 600 });
  const smallMetrics = await maughlinCard.locator('.rz-cat-items').first().evaluate(grid => ({
    columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
    scrollWidth: grid.scrollWidth,
    clientWidth: grid.clientWidth
  }));
  assert.ok(smallMetrics.scrollWidth <= smallMetrics.clientWidth + 2);
  const narrowStickyPos = await maughlinCard.locator('.card-left-sticky').evaluate(el => getComputedStyle(el).position);
  assert.equal(narrowStickyPos, 'static', 'Expected .card-left-sticky to revert to static on narrow viewport');
  await page.setViewportSize({ width: 1440, height: 1000 });
  console.log(`[PASS] Scenario 12: Responsive grid (${smallMetrics.columns} cols, no horizontal scroll)`);

  // Scenario 15 & separation from manual screenshot assembly
  const countBeforeClear = await melentiaCard.locator('.rz-tile').count();
  assert.equal(await melentiaCard.locator('.rz-build').count(), 0);
  await melentiaCard.locator('.btn-toggle-assembly-mode').click();
  await melentiaCard.locator('.assembly-canvas-container').waitFor();
  assert.equal(await melentiaCard.locator('.rz-tile').count(), 0);
  assert.equal(await melentiaCard.locator('.card-slot-actions-row button').count(), 1);
  assert.equal((await melentiaCard.locator('.card-slot-actions-row button').innerText()).trim(), 'Back');
  assert.equal(await melentiaCard.locator('.rz-build').count(), 0);
  await melentiaCard.locator('.btn-toggle-assembly-mode').click();
  await melentiaCard.locator('.rz-tile').first().waitFor();
  assert.equal(await melentiaCard.locator('.rz-tile').count(), countBeforeClear);
  assert.equal(await melentiaCard.locator('.rz-build').count(), 0);
  await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    storage.clearAutoShop('merchants', id);
  }, melentiaId);
  assert.equal(await melentiaCard.locator('.rz-tile').count(), 0);
  assert.equal(await melentiaCard.locator('.rz-build').count(), 1);
  await melentiaCard.locator('.btn-toggle-assembly-mode').click();
  await melentiaCard.locator('.assembly-canvas-container').waitFor();
  assert.equal(await melentiaCard.locator('.card-slot-actions-row button').count(), 1);
  assert.equal((await melentiaCard.locator('.card-slot-actions-row button').innerText()).trim(), 'Back');
  assert.equal(await melentiaCard.locator('.rz-build').count(), 0);
  await melentiaCard.locator('.btn-toggle-assembly-mode').click();
  await melentiaCard.locator('.screenshot-slots-container').waitFor();
  assert.equal(await melentiaCard.locator('.screenshot-slots-container').count(), 1);
  assert.equal(await melentiaCard.locator('.rz-tile').count(), 0);
  assert.equal(await melentiaCard.locator('.rz-build').count(), 1);
  await melentiaCard.locator('.rz-build').click();
  await melentiaCard.locator('.rz-tile').first().waitFor();
  assert.equal(await melentiaCard.locator('.rz-tile').count(), countBeforeClear);
  assert.equal(await melentiaCard.locator('.rz-build').count(), 0);
  console.log('[PASS] Scenario 15: Dedicated auto-shop mode separates from manual assembly and restores cleanly');

  // Scenario 16: Preview and Download PNG buttons removed from auto-shop toolbar (Clear remains)
  assert.equal(await melentiaCard.locator('.btn-rz-shop-preview').count(), 0);
  assert.equal(await melentiaCard.locator('.btn-rz-shop-download').count(), 0);
  assert.equal(await melentiaCard.locator('.btn-rz-shop-clear').count(), 1);
  console.log('[PASS] Scenario 16: Preview & Download PNG buttons removed from auto-shop toolbar');

  // Scenarios 13, 14, 19: Save, reload, legacy restore & archive restore
  const savedRun = await page.evaluate(async () => (await import('/js/storage.js')).storage.prepareFullRunExport());
  await page.reload();
  await page.waitForSelector('.tracker-card');
  const reloadRes = await page.evaluate(async data => (await import('/js/storage.js')).storage.loadRun(data), savedRun);
  assert.ok(reloadRes.success);
  await page.waitForSelector('.rz-tile');
  console.log('[PASS] Scenarios 13 & 14: Saved run reloaded with tiles');

  await page.locator('.btn-close-help:visible').click({ timeout: 1000 }).catch(() => {});
  const archivesBeforeReset = await page.evaluate(async () => (await import('/js/idb-storage.js')).idbStorage.runArchives());
  await page.locator('#btn-new-run').click();
  await page.waitForSelector('#confirm-modal:not(.modal-hidden)');
  await page.locator('#confirm-btn-ok').click();
  await page.waitForSelector('#confirm-modal.modal-hidden');
  await page.waitForFunction(() => !document.querySelector('#btn-new-run')?.disabled && document.querySelectorAll('.rz-tile').length === 0);
  const resetState = await page.evaluate(async () => {
    const { storage } = await import('/js/storage.js');
    const { idbStorage } = await import('/js/idb-storage.js');
    return {
      archives: (await idbStorage.runArchives()).length,
      itemSeed: storage.data.randomizer?.itemSeed || '',
      tiles: document.querySelectorAll('.rz-tile').length
    };
  });
  assert.equal(resetState.archives, archivesBeforeReset.length, '#btn-new-run must not auto-save to archives');
  assert.equal(resetState.itemSeed, '461494255511659', '#btn-new-run without new files must keep previous generation');
  assert.equal(resetState.tiles, 0, 'All opened shop tiles must reset on New Run');
  await melentiaCard.locator('.rz-build').click();
  await melentiaCard.locator('.rz-tile').first().waitFor();
  assert.equal(await page.locator('#settings-modal').evaluate(el => el.classList.contains('modal-hidden')), true, 'Autofill after reset without new files must NOT open Settings');
  assert.equal(await melentiaCard.locator('.rz-tile').count(), 27, 'Autofill after reset without new files must reuse previous generation');
  console.log('[PASS] New Run without new generation files resets run without auto-saving and preserves previous generation for autofill');

  // Verify hold-RMB sidebar tab filter menu (Все / Открытые / Закрытые) on Merchants, Bosses, Locations
  const holdRmbSelectFilter = async (tab, filterKey) => {
    const tabBtn = page.locator(`#tab-btn-${tab}`);
    const box = await tabBtn.boundingBox();
    assert.ok(box, `Missing boundingBox for #tab-btn-${tab}`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down({ button: 'right' });
    const menu = page.locator('#tab-filter-menu');
    await menu.waitFor({ state: 'visible' });
    await page.waitForTimeout(140);
    const menuBox = await menu.boundingBox();
    assert.ok(menuBox, `Missing boundingBox for #tab-filter-menu`);
    assert.ok(
      Math.abs((menuBox.y + menuBox.height / 2) - (box.y + box.height / 2)) <= 4,
      `Menu vertical center mismatch for ${tab}: menu=${menuBox.y + menuBox.height / 2}, btn=${box.y + box.height / 2}`
    );
    assert.ok(
      menuBox.x - (box.x + box.width) >= 0 && menuBox.x - (box.x + box.width) <= 20,
      `Menu horizontal offset mismatch for ${tab}: gap=${menuBox.x - (box.x + box.width)}`
    );
    const opt = menu.locator(`.tab-filter-option[data-filter="${filterKey}"]`);
    const optBox = await opt.boundingBox();
    assert.ok(optBox, `Missing boundingBox for filter option ${filterKey}`);
    await page.mouse.move(optBox.x + optBox.width / 2, optBox.y + optBox.height / 2);
    await page.waitForFunction((f) => {
      const el = document.querySelector(`#tab-filter-menu .tab-filter-option[data-filter="${f}"]`);
      return Boolean(el && el.classList.contains('is-hovered'));
    }, filterKey);
    await page.mouse.up({ button: 'right' });
    await menu.waitFor({ state: 'hidden' });
  };

  // Merchants: Melentia opened, rest closed (also verify alignment at zoom 1.25)
  const totalMerchants = await page.locator('.tracker-card').count();
  await page.evaluate(() => window.bigHatApp.applyUiScale('1.25', false));
  await holdRmbSelectFilter('merchants', 'open');
  await page.evaluate(() => window.bigHatApp.applyUiScale('1', false));
  assert.equal(await page.locator('.tracker-card').count(), 1);
  assert.equal(await page.locator('.tracker-card').first().getAttribute('data-card-id'), melentiaId);
  await holdRmbSelectFilter('merchants', 'closed');
  assert.equal(await page.locator('.tracker-card').count(), totalMerchants - 1);
  await holdRmbSelectFilter('merchants', 'all');
  assert.equal(await page.locator('.tracker-card').count(), totalMerchants);

  // Bosses: spawnedBoss selected => Открытые === 1, Закрытые === total - 1
  await page.locator('#tab-btn-bosses').click();
  const totalBosses = await page.locator('.tracker-card').count();
  const firstBossId = await page.locator('.tracker-card').first().getAttribute('data-card-id');
  await page.evaluate(async (bossCardId) => {
    const { storage } = await import('/js/storage.js');
    storage.setSpawnedBoss(bossCardId, { id: 'last_giant', name: 'Последний гигант', category: 'Обычный' });
  }, firstBossId);
  await holdRmbSelectFilter('bosses', 'open');
  assert.equal(await page.locator('.tracker-card').count(), 1);
  assert.equal(await page.locator('.tracker-card').first().getAttribute('data-card-id'), firstBossId);
  await holdRmbSelectFilter('bosses', 'closed');
  assert.equal(await page.locator('.tracker-card').count(), totalBosses - 1);
  await holdRmbSelectFilter('bosses', 'all');
  assert.equal(await page.locator('.tracker-card').count(), totalBosses);
  await page.evaluate(async (bossCardId) => {
    const { storage } = await import('/js/storage.js');
    storage.setSpawnedBoss(bossCardId, null);
  }, firstBossId);

  // Locations: screenshot inserted => Открытые === 1, Закрытые === total - 1
  await page.locator('#tab-btn-locations').click();
  const totalLocations = await page.locator('.tracker-card').count();
  const firstLocId = await page.locator('.tracker-card').first().getAttribute('data-card-id');
  await page.evaluate(async (locId) => {
    const { storage } = await import('/js/storage.js');
    storage.setSlotImage('locations', locId, 's1', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
  }, firstLocId);
  await holdRmbSelectFilter('locations', 'open');
  assert.equal(await page.locator('.tracker-card').count(), 1);
  assert.equal(await page.locator('.tracker-card').first().getAttribute('data-card-id'), firstLocId);
  await holdRmbSelectFilter('locations', 'closed');
  assert.equal(await page.locator('.tracker-card').count(), totalLocations - 1);
  await holdRmbSelectFilter('locations', 'all');
  assert.equal(await page.locator('.tracker-card').count(), totalLocations);
  await page.evaluate(async (locId) => {
    const { storage } = await import('/js/storage.js');
    storage.setSlotImage('locations', locId, 's1', null);
  }, firstLocId);
  await page.locator('#tab-btn-merchants').click();
  console.log('[PASS] Hold-RMB sidebar filter menu (Все / Открытые / Закрытые) verified on all 3 tabs');

  const legacyReload = await page.evaluate(async data => (await import('/js/storage.js')).storage.loadRun(data), legacyRun);
  assert.ok(legacyReload.success);
  const restoredMelentia = await page.evaluate(async id => (await import('/js/storage.js')).storage.data.merchants.find(m => m.id === id), melentiaId);
  assert.equal(restoredMelentia.status.isImportant, true);
  assert.ok(restoredMelentia.tags.includes('favorite'));
  assert.equal(restoredMelentia.customNote, 'Do not lose this note');
  console.log('[PASS] Scenario 19: Legacy run preserved');

  // Verify #btn-new-run opens confirm modal (never settings modal), cancels cleanly, and resets on confirm
  await page.locator('.btn-close-help:visible').click({ timeout: 1000 }).catch(() => {});
  await page.locator('#btn-new-run').click();
  await page.waitForSelector('#confirm-modal:not(.modal-hidden)');
  assert.equal(await page.locator('#settings-modal').evaluate(el => el.classList.contains('modal-hidden')), true, '#btn-new-run must NOT open Settings modal');
  await page.locator('#confirm-btn-cancel').click();
  await page.waitForSelector('#confirm-modal.modal-hidden');
  const afterCancel = await page.evaluate(async id => (await import('/js/storage.js')).storage.data.merchants.find(m => m.id === id), melentiaId);
  assert.equal(afterCancel.status.isImportant, true, 'Canceling New Run must keep progress');

  await page.locator('#btn-new-run').click();
  await page.waitForSelector('#confirm-modal:not(.modal-hidden)');
  await page.locator('#confirm-btn-ok').click();
  await page.waitForSelector('#confirm-modal.modal-hidden');
  await page.waitForFunction(id => {
    const c = document.querySelector(`.tracker-card[data-card-id="${id}"]`);
    return c && !document.getElementById('seed-items')?.value;
  }, melentiaId);
  assert.equal(await page.locator('#settings-modal').evaluate(el => el.classList.contains('modal-hidden')), true, 'Confirming New Run must NOT open Settings modal');
  const afterConfirm = await page.evaluate(async id => {
    const { storage } = await import('/js/storage.js');
    const c = storage.data.merchants.find(m => m.id === id);
    return { isImportant: c.status.isImportant, tags: c.tags.length, seed: storage.data.seeds.items };
  }, melentiaId);
  assert.equal(afterConfirm.isImportant, false);
  assert.equal(afterConfirm.tags, 0);
  assert.equal(afterConfirm.seed, '');
  console.log('[PASS] New Run button strictly resets run via confirmation modal without opening settings');

  // Verify zero stray Cyrillic in default English UI across tabs/modals + live Language Switcher (EN <-> RU)
  const checkNoCyrillic = (text, label) => {
    const cleaned = String(text || '').replace(/Русский/g, '');
    const match = cleaned.match(/[А-ЯЁа-яё]{2,}/);
    assert.equal(match, null, `Found untranslated Russian text in ${label}: "${match?.[0]}"`);
  };
  for (const tab of ['merchants', 'bosses', 'locations', 'items']) {
    await page.locator(`#tab-btn-${tab}`).click();
    await page.waitForTimeout(80);
    const bodyText = await page.evaluate(() => document.body.innerText);
    checkNoCyrillic(bodyText, `${tab} tab (EN)`);
  }
  await page.locator('#tab-btn-merchants').click();
  await page.locator('#btn-settings').click();
  await page.waitForSelector('#settings-modal:not(.modal-hidden)');
  assert.equal(await page.locator('#select-ui-lang').inputValue(), 'en');
  checkNoCyrillic(await page.locator('#settings-modal').innerText(), 'Settings modal (EN)');

  // Switch live to Russian
  await page.selectOption('#select-ui-lang', 'ru');
  await page.waitForFunction(() => document.documentElement.lang === 'ru');
  assert.equal(await page.locator('#toolbar-section-title').innerText(), 'Торговцы');
  assert.equal(await page.locator(`.tracker-card[data-card-id="${melentiaId}"] .card-entity-name`).innerText(), 'Мелентия');
  await page.locator('.btn-close-settings').click();
  await page.reload();
  await page.waitForSelector('.tracker-card');
  await page.locator('.btn-close-help:visible').click({ timeout: 1000 }).catch(() => {});
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'ru', 'Russian language selection must persist across reload');
  assert.equal(await page.locator('#toolbar-section-title').innerText(), 'Торговцы');

  // Switch back to English
  await page.locator('#btn-settings').click();
  await page.waitForSelector('#settings-modal:not(.modal-hidden)');
  assert.equal(await page.locator('#select-ui-lang').inputValue(), 'ru');
  await page.selectOption('#select-ui-lang', 'en');
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  assert.equal(await page.locator('#toolbar-section-title').innerText(), 'Merchants');
  assert.equal(await page.locator(`.tracker-card[data-card-id="${melentiaId}"] .card-entity-name`).innerText(), 'Melentia');
  await page.locator('.btn-close-settings').click();
  console.log('[PASS] English default (zero stray Cyrillic) & Settings live Language Switcher (EN <-> RU) verified');

  // Scenario 20: Zero errors
  assert.deepEqual(pageErrors, [], `Browser errors: ${pageErrors.join('; ')}`);
  console.log('[PASS] Scenario 20: Zero runtime errors');

  await page.close();
} finally {
  await browser.close();
  server.close();
}

console.log('\n=== ALL 20 SCENARIOS VERIFIED SUCCESSFULLY! ===');
