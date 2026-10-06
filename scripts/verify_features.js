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

  // 1. Verify Header Scale Switcher exists & values
  const headerScaleSelect = await page.$('#header-scale-select');
  if (!headerScaleSelect) throw new Error('Missing #header-scale-select');
  console.log('✔ #header-scale-select found in header');

  const headerResetHint = await page.$('#header-scale-reset-btn');
  if (!headerResetHint) throw new Error('Missing #header-scale-reset-btn');
  console.log('✔ #header-scale-reset-btn found in header');

  // Check scale change
  await page.selectOption('#header-scale-select', '1.5');
  const zoomAfterChange = await page.evaluate(() => document.documentElement.style.zoom);
  console.log(`✔ Scale changed to 1.5 -> document.documentElement.style.zoom = ${zoomAfterChange}`);
  if (zoomAfterChange !== '1.5') throw new Error(`Expected zoom 1.5, got ${zoomAfterChange}`);

  // Test emergency reset Ctrl + 0
  await page.keyboard.press('Control+Digit0');
  const zoomAfterReset = await page.evaluate(() => document.documentElement.style.zoom);
  const selectValAfterReset = await page.evaluate(() => document.getElementById('header-scale-select').value);
  console.log(`✔ Ctrl+0 pressed -> zoom = ${zoomAfterReset}, select value = ${selectValAfterReset}`);
  if (zoomAfterReset !== '1' || selectValAfterReset !== '1') throw new Error('Ctrl+0 did not reset zoom to 1');

  // Test reset hint click
  await page.selectOption('#header-scale-select', '1.25');
  await page.click('#header-scale-reset-btn');
  const zoomAfterHintClick = await page.evaluate(() => document.documentElement.style.zoom);
  console.log(`✔ Reset hint clicked -> zoom = ${zoomAfterHintClick}`);
  if (zoomAfterHintClick !== '1') throw new Error('Reset hint click failed to reset zoom to 1');

  // 2. Test Right-Click Context Menu Blocking
  const rightClickBlocked = await page.evaluate(() => {
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    return !document.body.dispatchEvent(event); // returns false if default was prevented
  });
  console.log(`✔ Right-click contextmenu defaultPrevented: ${rightClickBlocked}`);
  if (!rightClickBlocked) throw new Error('Right-click contextmenu is not prevented');

  // 3. Test Hotkey Blocking (Ctrl+S, Ctrl+P, Ctrl+Wheel)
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

  // 4. Test Accidental Reset Protection (Modal on "НОВЫЙ ЗАБЕГ")
  const confirmModalInitiallyHidden = await page.evaluate(() => {
    const modal = document.getElementById('confirm-modal');
    return modal && modal.classList.contains('modal-hidden');
  });
  console.log(`✔ Confirm modal initially hidden: ${confirmModalInitiallyHidden}`);
  if (!confirmModalInitiallyHidden) throw new Error('Confirm modal should be hidden initially');

  // Click "Новый забег"
  await page.click('#btn-new-run');
  const confirmModalVisibleAfterClick = await page.evaluate(() => {
    const modal = document.getElementById('confirm-modal');
    const title = document.getElementById('confirm-modal-title');
    const msg = document.getElementById('confirm-modal-message');
    return !modal.classList.contains('modal-hidden') && title.textContent === 'НОВЫЙ ЗАБЕГ' && msg.textContent.includes('Вы уверены');
  });
  console.log(`✔ Styled modal opened on "Новый забег": ${confirmModalVisibleAfterClick}`);
  if (!confirmModalVisibleAfterClick) throw new Error('Confirm modal failed to open properly');

  // Cancel with button
  await page.click('#confirm-btn-cancel');
  const confirmModalClosedAfterCancel = await page.evaluate(() => {
    return document.getElementById('confirm-modal').classList.contains('modal-hidden');
  });
  console.log(`✔ Modal closed after cancel: ${confirmModalClosedAfterCancel}`);
  if (!confirmModalClosedAfterCancel) throw new Error('Modal did not close on cancel');

  // 5. Test IndexedDB Storage vs LocalStorage
  const idbTestResult = await page.evaluate(async () => {
    const { storage } = await import('./js/storage.js');
    const { idbStorage } = await import('./js/idb-storage.js');

    // Create a dummy image
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'red';
    ctx.fillRect(0, 0, 100, 100);
    const testDataUrl = canvas.toDataURL('image/webp', 0.8);

    // Save image to first merchant
    const firstMerchant = storage.data.merchants[0];
    if (!firstMerchant) return { success: false, reason: 'No merchants found in storage.data' };

    const firstSlot = firstMerchant.slots[0];
    const key = `merchants_${firstMerchant.id}_${firstSlot.id}`;

    storage.setSlotImage('merchants', firstMerchant.id, firstSlot.id, testDataUrl);

    // Check IndexedDB directly
    const storedInIdb = await idbStorage.getScreenshot(key);
    const isIdbHasData = Boolean(storedInIdb && storedInIdb.startsWith('data:image'));

    // Check LocalStorage directly
    const rawLs = localStorage.getItem('bighat_random_tracker_ds2_v4');
    const parsedLs = JSON.parse(rawLs);
    const lsCard = parsedLs.merchants.find(m => m.id === firstMerchant.id);
    const lsSlot = lsCard.slots.find(s => s.id === firstSlot.id);
    const isLsLightweight = lsSlot.image === 1; // Stripped down to 1 byte boolean flag!

    return {
      success: isIdbHasData && isLsLightweight,
      isIdbHasData,
      isLsLightweight,
      lsSlotImageValue: lsSlot.image,
      merchantName: firstMerchant.name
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
