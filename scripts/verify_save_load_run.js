const { chromium } = require('playwright');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 950 } });
  const page = await context.newPage();

  console.log('1. Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Close startup guide modal
  const guideClose = await page.$('.btn-close-help');
  if (guideClose && await guideClose.isVisible()) {
    await guideClose.click();
    await page.waitForTimeout(300);
  }

  console.log('2. Entering randomizer seeds...');
  await page.fill('#seed-items', '123456789');
  await page.fill('#seed-enemies', '987654321');
  await page.waitForTimeout(200);

  console.log('3. Adding a tag to first merchant card...');
  const addTagBtn = await page.$('.btn-add-tag');
  if (!addTagBtn) throw new Error('No .btn-add-tag found!');
  await addTagBtn.click();
  await page.waitForTimeout(200);
  const presetItems = await page.$$('#tag-quick-list .tag-quick-item');
  await presetItems[1].click(); // 'Кольцо: Дополнительный Урон'
  await page.waitForTimeout(300);

  console.log('4. Adding dummy screenshot to first slot via storage API in browser context...');
  await page.evaluate(async () => {
    // Generate simple 100x100 canvas red square
    const canvas = document.createElement('canvas');
    canvas.width = 120;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ff4444';
    ctx.fillRect(0, 0, 120, 80);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    ctx.fillText('TEST PIC', 20, 45);
    const dataUrl = canvas.toDataURL('image/png');

    const app = window.__bighatApp || null;
    const { storage } = await import('./js/storage.js');
    const firstMerchant = storage.data.merchants[0];
    await storage.setSlotImage('merchants', firstMerchant.id, 's1', dataUrl);
  });
  await page.waitForTimeout(400);

  // Take screenshot of state before saving
  await page.screenshot({ path: 'test_before_save.png' });

  console.log('5. Clicking Save Run button (#btn-save-run)...');
  const saveRunBtn = await page.$('#btn-save-run');
  if (!saveRunBtn) throw new Error('#btn-save-run not found!');
  await saveRunBtn.click();
  await page.waitForTimeout(300);

  console.log('6. Checking confirmation modal asking if user wants to save run...');
  const confirmModalVisible = await page.$eval('#confirm-modal', el => !el.classList.contains('modal-hidden'));
  assert.strictEqual(confirmModalVisible, true, 'Confirm modal should be visible');

  const confirmMsg = await page.$eval('#confirm-modal-message', el => el.textContent.trim());
  console.log('Confirm message:', confirmMsg);
  assert.ok(confirmMsg.includes('Вы уверены, что хотите сохранить ваш забег?'), 'Must ask exact user confirmation message');

  // Click confirm
  console.log('7. Confirming save run...');
  await page.click('#confirm-btn-ok');
  await page.waitForTimeout(1000);

  // Check saves/ folder
  const savesDir = path.join(__dirname, '..', 'saves');
  assert.ok(fs.existsSync(savesDir), 'saves directory should exist');
  const savedFiles = fs.readdirSync(savesDir).filter(f => f.endsWith('.json'));
  console.log('Files in saves/:', savedFiles);
  assert.ok(savedFiles.length > 0, 'At least one save file should exist in saves/');

  // Read newest file
  const latestFile = savedFiles.sort().reverse()[0];
  const fileContent = JSON.parse(fs.readFileSync(path.join(savesDir, latestFile), 'utf-8'));
  console.log('Saved file metadata:', {
    app: fileContent.app,
    formatVersion: fileContent.formatVersion,
    savedAt: fileContent.savedAt,
    seeds: fileContent.seeds
  });
  assert.strictEqual(fileContent.seeds.items, '123456789', 'Items seed must be preserved');
  assert.strictEqual(fileContent.seeds.enemies, '987654321', 'Enemies seed must be preserved');
  assert.ok(fileContent.merchants[0].tags.length > 0, 'Tags must be in save file');
  assert.ok(fileContent.merchants[0].slots[0].image && fileContent.merchants[0].slots[0].image.startsWith('data:image'), 'Slot screenshot must be in save file');

  console.log('8. Testing Reset Run (#btn-new-run) to wipe current data...');
  await page.click('#btn-new-run');
  await page.waitForTimeout(300);
  await page.click('#confirm-btn-ok'); // Confirm reset
  await page.waitForTimeout(600);

  // Verify wiped
  const wipedSeedItems = await page.$eval('#seed-items', el => el.value);
  const wipedTagsCount = await page.$$eval('.tracker-card:first-child .tag-pill', els => els.length);
  const wipedSlotHasImg = await page.$eval('.tracker-card:first-child .screenshot-slot:first-child', el => !el.classList.contains('is-empty'));
  console.log('Wiped state:', { wipedSeedItems, wipedTagsCount, wipedSlotHasImg });
  assert.strictEqual(wipedSeedItems, '', 'Seeds should be cleared on new run');
  assert.strictEqual(wipedTagsCount, 0, 'Tags should be cleared on new run');
  assert.strictEqual(wipedSlotHasImg, false, 'Slot image should be cleared on new run');

  console.log('9. Testing Load Run modal (#btn-load-run)...');
  await page.click('#btn-load-run');
  await page.waitForTimeout(600);

  const loadModalVisible = await page.$eval('#load-run-modal', el => !el.classList.contains('modal-hidden'));
  assert.strictEqual(loadModalVisible, true, 'Load run modal should be visible');

  const runsListed = await page.$$eval('#saved-runs-list .saved-run-item', els => els.length);
  console.log('Saved runs listed in modal:', runsListed);
  assert.ok(runsListed > 0, 'Should display saved runs in modal');

  console.log('10. Clicking load on the first run item in modal...');
  await page.click('#saved-runs-list .saved-run-item:first-child .btn-run-item-load');
  await page.waitForTimeout(300);

  // Confirm load
  await page.click('#confirm-btn-ok');
  await page.waitForTimeout(1000);

  console.log('11. Verifying state after restore...');
  const restoredSeedItems = await page.$eval('#seed-items', el => el.value);
  const restoredSeedEnemies = await page.$eval('#seed-enemies', el => el.value);
  const restoredTagsCount = await page.$$eval('.tracker-card:first-child .tag-pill', els => els.length);
  const restoredSlotHasImg = await page.$eval('.tracker-card:first-child .screenshot-slot:first-child', el => !el.classList.contains('is-empty'));

  console.log('Restored state:', {
    restoredSeedItems,
    restoredSeedEnemies,
    restoredTagsCount,
    restoredSlotHasImg
  });

  assert.strictEqual(restoredSeedItems, '123456789', 'Items seed restored successfully');
  assert.strictEqual(restoredSeedEnemies, '987654321', 'Enemies seed restored successfully');
  assert.ok(restoredTagsCount > 0, 'Tags restored successfully');
  assert.strictEqual(restoredSlotHasImg, true, 'Screenshot slot restored successfully');

  await page.screenshot({ path: 'test_after_load_success.png' });
  console.log('✅ ALL SAVE & LOAD RUN VERIFICATIONS PASSED SUCCESSFULLY!');

  await browser.close();
})();
