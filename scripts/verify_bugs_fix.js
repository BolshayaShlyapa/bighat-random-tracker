const { chromium } = require('playwright');
const assert = require('assert');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Close startup guide modal if open
  const guideClose = await page.$('.btn-close-help');
  if (guideClose && await guideClose.isVisible()) {
    await guideClose.click();
    await page.waitForTimeout(300);
  }

  // TEST 1: POSITIONING UNDER DIFFERENT SCALES
  const testScales = ['1', '1.25', '1.5', '1.75', '2'];
  for (const scale of testScales) {
    console.log(`\n--- Testing Scale: ${scale * 100}% ---`);
    await page.evaluate((s) => {
      window.scrollTo(0, 0);
      window.bigHatApp.applyUiScale(s, false);
    }, scale);
    await page.waitForTimeout(200);

    // Scroll first card's + button into comfortable view
    const addTagBtn = await page.$('.btn-add-tag');
    await addTagBtn.scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);

    await addTagBtn.click();
    await page.waitForTimeout(200);

    const pos = await page.evaluate(() => {
      const btn = document.querySelector('.btn-add-tag');
      const dropdown = document.getElementById('tag-quick-dropdown');
      const bRect = btn.getBoundingClientRect();
      const dRect = dropdown.getBoundingClientRect();
      const zoom = parseFloat(document.documentElement.style.zoom) || 1;
      const isUpwards = dropdown.classList.contains('open-upwards');
      return {
        zoom,
        isUpwards,
        btn: { left: bRect.left, right: bRect.right, top: bRect.top, bottom: bRect.bottom },
        dropdown: { left: dRect.left, right: dRect.right, top: dRect.top, bottom: dRect.bottom }
      };
    });

    console.log(`Btn rect: left=${pos.btn.left.toFixed(1)}, top=${pos.btn.top.toFixed(1)}, bottom=${pos.btn.bottom.toFixed(1)}`);
    console.log(`Dropdown rect: left=${pos.dropdown.left.toFixed(1)}, top=${pos.dropdown.top.toFixed(1)}, bottom=${pos.dropdown.bottom.toFixed(1)} (flipped: ${pos.isUpwards})`);

    const horizontalDelta = Math.abs(pos.btn.left - pos.dropdown.left);
    console.log(`Horizontal delta: ${horizontalDelta.toFixed(1)}px`);

    // Under all zoom scales, left should match within 2.5px
    assert.ok(horizontalDelta <= 2.5, `Left alignment failed at scale ${scale}: delta is ${horizontalDelta}px`);

    // Vertical check: if below, dropdown.top is adjacent to btn.bottom; if flipped, dropdown.bottom is adjacent to btn.top
    const expectedGap = 6 * parseFloat(scale);
    if (!pos.isUpwards) {
      const verticalDelta = Math.abs(pos.dropdown.top - pos.btn.bottom);
      console.log(`Vertical delta (below button): ${verticalDelta.toFixed(1)}px vs expected ${expectedGap.toFixed(1)}px`);
      assert.ok(Math.abs(verticalDelta - expectedGap) <= 3, `Top alignment below failed at scale ${scale}`);
    } else {
      const verticalDelta = Math.abs(pos.btn.top - pos.dropdown.bottom);
      console.log(`Vertical delta (above button): ${verticalDelta.toFixed(1)}px vs expected ${expectedGap.toFixed(1)}px`);
      assert.ok(Math.abs(verticalDelta - expectedGap) <= 3, `Top alignment above failed at scale ${scale}`);
    }

    console.log(`✔ Scale ${scale * 100}% positioning is 100% accurate!`);

    await page.screenshot({ path: `tag_menu_scale_${scale.replace('.', '_')}.png` });

    // Close dropdown
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
  }

  // Reset scale back to 100%
  await page.evaluate(() => window.bigHatApp.applyUiScale('1', true));
  await page.waitForTimeout(200);

  // TEST 2: WHEEL AND SCROLL LOCKING BEHAVIOR
  console.log('\n--- Testing Scroll Locking Behavior ---');
  // Scroll page slightly
  await page.evaluate(() => window.scrollTo(0, 150));
  await page.waitForTimeout(100);
  const initialScrollY = await page.evaluate(() => window.scrollY);
  console.log('Initial page scrollY before opening menu:', initialScrollY);

  const addTagBtn = await page.$('.btn-add-tag');
  await addTagBtn.click();
  await page.waitForTimeout(200);

  // 1. Wheel outside dropdown: mouse at (1000, 500)
  await page.mouse.move(1000, 500);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(100);
  const scrollYAfterOutsideWheel = await page.evaluate(() => window.scrollY);
  console.log('Page scrollY after wheeling OUTSIDE dropdown:', scrollYAfterOutsideWheel);
  assert.strictEqual(scrollYAfterOutsideWheel, initialScrollY, 'Page must not scroll when wheeling outside tag dropdown');

  // 2. Wheel inside dropdown list: list should scroll, page must NOT scroll
  const listRect = await page.$eval('#tag-quick-list', el => el.getBoundingClientRect());
  await page.mouse.move(listRect.x + 50, listRect.y + 50);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(100);

  const listScrollTop = await page.evaluate(() => document.getElementById('tag-quick-list').scrollTop);
  const scrollYAfterInsideWheel = await page.evaluate(() => window.scrollY);
  console.log('List scrollTop after wheeling inside list:', listScrollTop);
  console.log('Page scrollY after wheeling INSIDE list:', scrollYAfterInsideWheel);

  assert.ok(listScrollTop > 0, 'Tag list must scroll internally');
  assert.strictEqual(scrollYAfterInsideWheel, initialScrollY, 'Page must not scroll while wheeling inside tag list');

  // 3. Wheel heavily past the bottom of list: page must still NOT scroll
  await page.mouse.wheel(0, 2000);
  await page.waitForTimeout(100);
  const scrollYAfterMaxListWheel = await page.evaluate(() => window.scrollY);
  console.log('Page scrollY after wheeling past list bottom:', scrollYAfterMaxListWheel);
  assert.strictEqual(scrollYAfterMaxListWheel, initialScrollY, 'Page must not scroll even when reaching list boundary');

  // 4. Close dropdown
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);

  // 5. Now wheel on page: page SHOULD scroll normally again
  await page.mouse.move(1000, 500);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(100);
  const scrollYAfterClosedWheel = await page.evaluate(() => window.scrollY);
  console.log('Page scrollY after closing dropdown and wheeling:', scrollYAfterClosedWheel);
  assert.ok(scrollYAfterClosedWheel > initialScrollY, 'Page should scroll normally after dropdown is closed');

  console.log('\n✔ ALL BUG FIX TESTS PASSED WITH 100% SUCCESS!');
  await browser.close();
})().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
