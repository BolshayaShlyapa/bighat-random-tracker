import { chromium } from '@playwright/test';

async function runVerification() {
  console.log('--- STARTING VERIFICATION TEST ---');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.error('PAGE ERROR:', msg.text());
    }
  });

  page.on('pageerror', err => {
    console.error('UNCAUGHT EXCEPTION:', err);
  });

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  console.log('Page loaded successfully.');

  // Close startup instruction modal if visible
  const helpCloseBtn = await page.$('.btn-close-help');
  if (helpCloseBtn && await helpCloseBtn.isVisible()) {
    await helpCloseBtn.click();
    console.log('✔ Startup instruction modal closed.');
  }

  // 1. Verify header NO LONGER has the scale select or reset hint
  const headerScaleSelect = await page.$('#header-scale-select');
  if (headerScaleSelect) throw new Error('#header-scale-select should NOT be in header');
  console.log('✔ Verified: scale switcher is removed from the header (main page)');

  // 2. Open Settings Modal (шестеренка)
  await page.click('#btn-settings');
  await page.waitForTimeout(200);

  const settingsModalVisible = await page.evaluate(() => {
    const modal = document.getElementById('settings-modal');
    return modal && !modal.classList.contains('modal-hidden');
  });
  console.log(`✔ Settings modal opened: ${settingsModalVisible}`);
  if (!settingsModalVisible) throw new Error('Settings modal failed to open');

  // Verify scale dropdown and emergency reset hint exist in settings
  const settingsScaleSelect = await page.$('#select-ui-scale');
  if (!settingsScaleSelect) throw new Error('Missing #select-ui-scale in settings modal');
  console.log('✔ #select-ui-scale found in settings modal');

  const settingsResetHint = await page.$('#settings-scale-reset-btn');
  if (!settingsResetHint) throw new Error('Missing #settings-scale-reset-btn in settings modal');
  console.log('✔ #settings-scale-reset-btn found in settings modal');

  // Check scale change in settings
  await page.selectOption('#select-ui-scale', '1.25');
  const zoomAfterChange = await page.evaluate(() => document.documentElement.style.zoom);
  console.log(`✔ Scale changed to 1.25 in settings -> document.documentElement.style.zoom = ${zoomAfterChange}`);
  if (zoomAfterChange !== '1.25') throw new Error(`Expected zoom 1.25, got ${zoomAfterChange}`);

  // Test emergency reset Ctrl + 0 (resets to default 150%)
  await page.keyboard.press('Control+Digit0');
  const zoomAfterReset = await page.evaluate(() => document.documentElement.style.zoom);
  const selectValAfterReset = await page.evaluate(() => document.getElementById('select-ui-scale').value);
  console.log(`✔ Ctrl+0 pressed -> zoom = ${zoomAfterReset}, select value = ${selectValAfterReset}`);
  if (zoomAfterReset !== '1.5' || selectValAfterReset !== '1.5') throw new Error('Ctrl+0 did not reset zoom to 1.5');

  // Test reset hint click in settings
  await page.selectOption('#select-ui-scale', '1.25');
  await page.click('#settings-scale-reset-btn');
  const zoomAfterHintClick = await page.evaluate(() => document.documentElement.style.zoom);
  console.log(`✔ Reset hint clicked in settings -> zoom = ${zoomAfterHintClick}`);
  if (zoomAfterHintClick !== '1.5') throw new Error('Reset hint click failed to reset zoom to 1.5');

  // Close settings modal
  await page.click('#btn-close-settings-x');

  // Test scale persistence across reloads / reopen
  await page.click('#btn-settings');
  await page.selectOption('#select-ui-scale', '1.25');
  await page.click('#btn-close-settings-x');

  // Reload the page to simulate closing and reopening the app
  await page.reload({ waitUntil: 'networkidle' });

  // Close startup instruction modal if visible
  const helpCloseBtn2 = await page.$('.btn-close-help');
  if (helpCloseBtn2 && await helpCloseBtn2.isVisible()) {
    await helpCloseBtn2.click();
  }

  const zoomAfterReload = await page.evaluate(() => document.documentElement.style.zoom);
  const selectValAfterReload = await page.evaluate(() => document.getElementById('select-ui-scale').value);
  console.log(`✔ Scale persistence across reopen: zoom = ${zoomAfterReload}, select = ${selectValAfterReload}`);
  if (zoomAfterReload !== '1.25' || selectValAfterReload !== '1.25') {
    throw new Error(`Scale persistence failed! Expected 1.25, got zoom: ${zoomAfterReload}, select: ${selectValAfterReload}`);
  }

  // Reset back to 150% default using Ctrl+0
  await page.keyboard.press('Control+Digit0');
  const zoomAfterResetBack = await page.evaluate(() => document.documentElement.style.zoom);
  console.log(`✔ Ctrl+0 reset back to 1: ${zoomAfterResetBack}`);

  // 3. Test Right-Click Context Menu Blocking
  const rightClickBlocked = await page.evaluate(() => {
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    return !document.body.dispatchEvent(event);
  });
  console.log(`✔ Right-click contextmenu defaultPrevented: ${rightClickBlocked}`);
  if (!rightClickBlocked) throw new Error('Right-click contextmenu is not prevented');

  // 4. Test Hotkey Blocking (Ctrl+S, Ctrl+P, Ctrl+Wheel)
  const ctrlSBlocked = await page.evaluate(() => {
    const event = new KeyboardEvent('keydown', { key: 's', code: 'KeyS', ctrlKey: true, bubbles: true, cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
  console.log(`✔ Ctrl+S defaultPrevented: ${ctrlSBlocked}`);
  if (!ctrlSBlocked) throw new Error('Ctrl+S is not prevented');

  const ctrlPBlocked = await page.evaluate(() => {
    const event = new KeyboardEvent('keydown', { key: 'p', code: 'KeyP', ctrlKey: true, bubbles: true, cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
  console.log(`✔ Ctrl+P defaultPrevented: ${ctrlPBlocked}`);
  if (!ctrlPBlocked) throw new Error('Ctrl+P is not prevented');

  const ctrlWheelBlocked = await page.evaluate(() => {
    const event = new WheelEvent('wheel', { ctrlKey: true, bubbles: true, cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
  console.log(`✔ Ctrl+Wheel defaultPrevented: ${ctrlWheelBlocked}`);
  if (!ctrlWheelBlocked) throw new Error('Ctrl+Wheel is not prevented');

  // 5. Test Accidental Reset Protection (Modal on "НОВЫЙ ЗАБЕГ")
  await page.click('#btn-new-run');
  const confirmModalVisibleAfterClick = await page.evaluate(() => {
    const modal = document.getElementById('confirm-modal');
    const title = document.getElementById('confirm-modal-title');
    const msg = document.getElementById('confirm-modal-message');
    return !modal.classList.contains('modal-hidden') && title.textContent === 'НОВЫЙ ЗАБЕГ' && msg.textContent.includes('Вы уверены');
  });
  console.log(`✔ Styled modal opened on "Новый забег": ${confirmModalVisibleAfterClick}`);
  if (!confirmModalVisibleAfterClick) throw new Error('Confirm modal failed to open properly');

  await page.click('#confirm-btn-cancel');

  // 6. Test IndexedDB Storage vs LocalStorage
  const idbTestResult = await page.evaluate(async () => {
    const { storage } = await import('./js/storage.js');
    const { idbStorage } = await import('./js/idb-storage.js');

    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'red';
    ctx.fillRect(0, 0, 100, 100);
    const testDataUrl = canvas.toDataURL('image/webp', 0.8);

    const firstMerchant = storage.data.merchants[0];
    const firstSlot = firstMerchant.slots[0];
    const key = `merchants_${firstMerchant.id}_${firstSlot.id}`;

    storage.setSlotImage('merchants', firstMerchant.id, firstSlot.id, testDataUrl);

    const storedInIdb = await idbStorage.getScreenshot(key);
    const isIdbHasData = Boolean(storedInIdb && storedInIdb.startsWith('data:image'));

    const rawLs = localStorage.getItem('bighat_random_tracker_ds2_v4');
    const parsedLs = JSON.parse(rawLs);
    const lsCard = parsedLs.merchants.find(m => m.id === firstMerchant.id);
    const lsSlot = lsCard.slots.find(s => s.id === firstSlot.id);
    const isLsLightweight = lsSlot.image === 1;

    return {
      success: isIdbHasData && isLsLightweight,
      isIdbHasData,
      isLsLightweight,
      lsSlotImageValue: lsSlot.image
    };
  });

  console.log('✔ IndexedDB Storage Verification:', idbTestResult);
  if (!idbTestResult.success) throw new Error(`IndexedDB storage test failed: ${JSON.stringify(idbTestResult)}`);

  console.log('--- ALL TESTS PASSED SUCCESSFULLY! ---');
  await browser.close();
}

runVerification().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
