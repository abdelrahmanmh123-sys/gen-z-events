import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from 'playwright';

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}/`;

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until preview server is listening
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server at ${url} did not respond within ${timeoutMs}ms`);
}

async function runSmoke() {
  const viteCli = path.resolve(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');
  const server = spawn(
    process.execPath,
    [viteCli, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      stdio: 'pipe',
      shell: false,
    },
  );

  let browser;
  try {
    await waitForServer(BASE_URL);
    browser = await chromium.launch({ headless: true });

    const pageErrors = [];
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // 1. Desktop English load
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForFunction(() => Boolean(window.__GENZ_BOOTED__), { timeout: 15000 });
    await page.waitForSelector('header', { timeout: 10000 });
    await page.waitForSelector('main#main-content', { timeout: 10000 });
    await page.waitForSelector('footer', { timeout: 10000 });

    const desktopState = await page.evaluate(() => ({
      dir: document.documentElement.dir,
      lang: document.documentElement.lang,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    }));
    assert.equal(desktopState.dir, 'ltr', 'Default direction should be LTR');
    assert.equal(desktopState.lang, 'en', 'Default language should be EN');
    assert.ok(desktopState.overflowX <= 1, `Desktop horizontal overflow detected: ${desktopState.overflowX}px`);

    // 1b. Verify Venue Map section sits above Pass Tiers, loads image, and lightbox toggles cleanly
    const venueSection = page.locator('#venue-map');
    await venueSection.scrollIntoViewIfNeeded();
    const sectionOrder = await page.evaluate(() => {
      const venueEl = document.getElementById('venue-map');
      const passesEl = document.getElementById('passes');
      return {
        hasBoth: Boolean(venueEl && passesEl),
        venueAbovePasses: Boolean(
          venueEl &&
            passesEl &&
            venueEl.getBoundingClientRect().top < passesEl.getBoundingClientRect().top,
        ),
      };
    });
    assert.ok(
      sectionOrder.hasBoth && sectionOrder.venueAbovePasses,
      `Expected #venue-map above #passes, got ${JSON.stringify(sectionOrder)}`,
    );

    await page.waitForFunction(() => {
      const img = document.querySelector('#venue-map img');
      return Boolean(img && img.complete && img.naturalWidth >= 512);
    }, { timeout: 10000 });

    await page.locator('#venue-map button').first().click();
    const lightbox = page.locator('[role="dialog"]');
    await lightbox.waitFor({ state: 'visible', timeout: 5000 });
    await page.keyboard.press('Escape');
    await lightbox.waitFor({ state: 'hidden', timeout: 5000 });

    // 2. Desktop Arabic RTL switch & Egyptian Arabic copy + numeral check
    const desktopLangBtn = page.locator('header button:visible', { hasText: 'العربية' }).first();
    await desktopLangBtn.click();
    await page.waitForFunction(() => document.documentElement.dir === 'rtl', { timeout: 5000 });

    const desktopArState = await page.evaluate(() => {
      const bodyText = document.body.innerText || '';
      return {
        dir: document.documentElement.dir,
        lang: document.documentElement.lang,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        hasEgyptianNav: bodyText.includes('خريطة الحفلة'),
        hasEgyptianHeroCta: bodyText.includes('شوف الحفلات'),
        hasArabicIndicDigits: /[٠-٩]/.test(bodyText),
      };
    });
    assert.equal(desktopArState.dir, 'rtl');
    assert.equal(desktopArState.lang, 'ar');
    assert.ok(
      desktopArState.overflowX <= 1,
      `Desktop AR RTL horizontal overflow detected: ${desktopArState.overflowX}px`,
    );
    assert.equal(desktopArState.hasEgyptianNav, true, 'Expected Egyptian Arabic nav label "خريطة الحفلة"');
    assert.equal(desktopArState.hasEgyptianHeroCta, true, 'Expected Egyptian Arabic hero CTA "شوف الحفلات"');
    assert.equal(
      desktopArState.hasArabicIndicDigits,
      false,
      'Expected unified Western numerals (no Arabic-Indic digits) in rendered Arabic DOM',
    );

    // 3. Mobile 375px Arabic RTL check
    await page.setViewportSize({ width: 375, height: 812 });
    const mobileArOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(mobileArOverflow <= 1, `Mobile AR RTL horizontal overflow detected: ${mobileArOverflow}px`);

    // 4. Switch back to Mobile 375px English check
    const mobileEnBtn = page.locator('header button:visible', { hasText: 'EN' }).first();
    await mobileEnBtn.click();
    await page.waitForFunction(() => document.documentElement.dir === 'ltr', { timeout: 5000 });
    const mobileEnOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(mobileEnOverflow <= 1, `Mobile EN horizontal overflow detected: ${mobileEnOverflow}px`);

    assert.equal(pageErrors.length, 0, `Uncaught browser page errors: ${pageErrors.join(' | ')}`);
    console.log(
      'Browser smoke check PASSED (Desktop EN + AR RTL, Mobile 375px AR RTL + EN, Egyptian Arabic copy & unified numerals, 0 page errors).',
    );
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}

runSmoke().catch((err) => {
  console.error('Browser smoke check FAILED:', err);
  process.exit(1);
});
