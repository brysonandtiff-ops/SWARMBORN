// Browser smoke tests for SWARMBORN.
//   BROWSER=chromium|webkit|firefox (default chromium)
//   THREE_PATH=/path/to/three.min.js  (r128; defaults to node_modules/three/build/three.min.js; without it only 2D runs)
//   SHOTS=dir  to save screenshots
//   REQUIRE_WEBGL=1  fail (instead of skip) when the browser has no WebGL, so a 3D run can never pass by skipping
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const pw = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
// Serve the game over http like a real host (file:// storage in Chromium is unreliable across reloads).
const ROOT = path.join(here, '..');
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(ROOT) || !existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PAGE = `http://127.0.0.1:${server.address().port}/index.html`;
const BROWSER = process.env.BROWSER || 'chromium';
const local3 = path.join(here, '..', 'node_modules', 'three', 'build', 'three.min.js');
const THREE_PATH = process.env.THREE_PATH || (existsSync(local3) ? local3 : '');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const results = [];
let failed = 0, skipped = 0;
let lastPage = null; // the most recent page, screenshotted when a step fails
// A step that needs real WebGL is reported as SKIPPED (never as passed) when the browser has none.
async function step3d(name, fn) {
  if (WEBGL) return step(name, fn);
  if (process.env.REQUIRE_WEBGL) return step(name, () => { throw new Error(HAS_GL ? 'WebGL required but three.js file missing' : 'WebGL required but not available in this browser'); });
  skipped++; results.push(`SKIP ${name}: ${HAS_GL ? 'no three.js file' : `no WebGL in ${BROWSER} here`}; 3D not tested`); console.log(results[results.length - 1]);
}
async function step(name, fn) {
  const t0 = Date.now();
  try { await fn(); results.push(`ok   ${name} (${((Date.now() - t0) / 1000).toFixed(1)}s)`); }
  catch (e) {
    failed++;
    const lines = e.message.split('\n').map((l) => l.trim()).filter(Boolean);
    results.push(`FAIL ${name}: ${lines[0]}`);
    console.log(results[results.length - 1]);
    for (const l of lines.slice(1, 6)) console.log(`       ${l}`);
    if (SHOTS && lastPage && !lastPage.isClosed()) await lastPage.screenshot({ path: path.join(SHOTS, `${BROWSER}-FAIL-${name.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}.png`) }).catch(() => {});
    return;
  }
  console.log(results[results.length - 1]);
}
const assert = (c, m) => { if (!c) throw new Error(m); };

const launchArgs = BROWSER === 'chromium' ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }
  : BROWSER === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false } } : {};
const browser = await pw[BROWSER].launch(launchArgs);
// Does this browser give us real WebGL? Checked once, up front, on a blank page. Without it the game must (and does)
// run in 2D, so 3D-only steps are reported as SKIPPED (never as passed) unless REQUIRE_WEBGL is set.
const HAS_GL = await (async () => {
  const pg = await browser.newPage();
  const ok = await pg.evaluate(() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } });
  await pg.close(); return ok;
})();
const WEBGL = HAS_GL && !!THREE_PATH;
console.log(`${BROWSER}: WebGL ${HAS_GL ? 'available' : 'NOT available'}${THREE_PATH ? '' : ' (no three.js file: 3D steps skipped)'}`);
const phone = pw.devices['iPhone 13'];
const isMobileCapable = BROWSER !== 'firefox'; // Firefox has no isMobile emulation

const GLTF_LOADER = THREE_PATH ? path.join(path.dirname(THREE_PATH), '..', 'examples', 'js', 'loaders', 'GLTFLoader.js') : '';
async function open({ device = 'phone', three = 'serve', delay = 0, settings = { speed: 'fast', sound: false, timing: false }, save = null, pad = false, models = null } = {}) {
  const opts = device === 'phone' ? (isMobileCapable ? { ...phone } : { viewport: { width: 390, height: 844 }, hasTouch: true })
    : device === 'ipad' ? (isMobileCapable ? { ...pw.devices['iPad (gen 7)'] } : { viewport: { width: 810, height: 1080 } })
    : device === 'fold' ? { viewport: { width: 1104, height: 832 }, hasTouch: true } // approx. unfolded Galaxy Fold, landscape (viewport emulation only)
    : { viewport: { width: 1920, height: 1080 } };
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  lastPage = page;
  const errors = [];
  page.on('pageerror', (e) => { if (!errors.length) console.log(`       first page error: ${(e.stack || e.message).split('\n').slice(0, 4).join(' <- ')}`); errors.push(e.message); });
  page.on('crash', () => console.log(`       ! ${BROWSER} page crashed`));
  await page.route('**/fonts.googleapis.com/**', (r) => r.abort());
  await page.route('**/fonts.gstatic.com/**', (r) => r.abort());
  await page.route('https://cdn.jsdelivr.net/**', (r) => (GLTF_LOADER && existsSync(GLTF_LOADER) ? r.fulfill({ path: GLTF_LOADER, contentType: 'application/javascript' }) : r.abort()));
  if (models) {
    await page.route('**/models/manifest.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(models.manifest) }));
    for (const [name, file] of Object.entries(models.files)) await page.route(`**/models/${name}`, (r) => r.fulfill({ path: file, contentType: 'model/gltf-binary' }));
  }
  await page.route('https://cdnjs.cloudflare.com/**', async (r) => {
    if (three === 'block' || !THREE_PATH) return r.abort();
    if (delay) await new Promise((res) => setTimeout(res, delay));
    return r.fulfill({ path: THREE_PATH, contentType: 'application/javascript' });
  });
  await page.addInitScript(([settings, save, pad]) => {
    try { localStorage.setItem('swarmborn.settings.v1', JSON.stringify(settings)); if (save !== null) localStorage.setItem('swarmborn.save.v1', save); } catch (e) { /* ignore */ }
    if (pad) {
      const btn = () => ({ pressed: false, value: 0 });
      window.__pad = { id: 'Test controller', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn) };
      Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value: () => [window.__pad] });
    }
  }, [settings, save, pad]);
  await page.goto(PAGE);
  return { ctx, page, errors };
}
const shot = (page, n) => SHOTS ? page.screenshot({ path: path.join(SHOTS, `${BROWSER}-${n}.png`) }) : null;

async function fight(page, max = 400) {
  for (let i = 0; i < max; i++) {
    if (await page.isVisible('#doneBtn')) return page.textContent('.endcard h1');
    if (await page.isVisible('#coverGo')) { await page.click('#coverGo'); continue; }
    const windup = await page.locator('#hud-e .c-wind').count();
    const order = windup ? ['guard'] : ['ultimate', 'special', 'strike'];
    for (const m of order) {
      const b = page.locator(`#moves .move[data-m="${m}"]:not([disabled])`);
      if (await b.count()) { await b.click({ timeout: 2000 }).catch(() => {}); break; }
    }
    await page.waitForTimeout(120);
  }
  throw new Error('fight did not finish');
}
async function onboard(page, starter = 'spider') {
  await page.fill('#pname', 'Tester');
  await page.click(`.starter[data-sp="${starter}"]`);
  await page.click('#startBtn');
  const r = await fight(page); assert(r, 'tutorial ended');
  await page.click('#doneBtn');
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

await step('full playthrough on phone (all modes)', async () => {
  const { ctx, page, errors } = await open();
  await shot(page, '01-onboard');
  await onboard(page);
  if (WEBGL) assert(await page.evaluate(() => window.G3.ok), '3D should be ready');
  await page.click('#quickBtn'); await page.waitForTimeout(1500); await shot(page, '02-battle');
  await fight(page); await shot(page, '03-end'); await page.click('#doneBtn');
  for (let i = 0; i < 4; i++) { await page.click('#quickBtn'); await fight(page); await page.click('#doneBtn'); }
  await page.click('[data-tab="bugs"]'); await page.click('.bugrow'); await shot(page, '04-detail');
  assert((await page.evaluate(() => location.hash)).startsWith('#bug-'), 'detail route in hash');
  await page.goBack(); await page.waitForTimeout(200);
  assert(await page.isVisible('.bugrow'), 'Back returns to the bug list');
  await page.click('[data-tab="arena"]'); await page.click('#storyBtn'); await page.click('[data-b="0"]'); await fight(page); await page.click('#doneBtn');
  await page.evaluate(() => { const S = SWUI.state; S.amber += 300; S.bugs.forEach((b) => { if (b.level < 3) b.level = 3; }); if (S.bugs.length < 2) S.bugs.push({ id: S.nextId++, sp: 'wasp', hy: null, level: 3, xp: 0, stage: 0, talents: { power: 0, shell: 0, speed: 0 }, name: null }); SWUI.render(); });
  await page.click('[data-tab="lab"]');
  if (await page.isVisible('#coachOk')) await page.click('#coachOk');
  await page.locator('.pick').nth(0).click(); await page.locator('.pick').nth(1).click();
  const before = await page.evaluate(() => SWUI.state.bugs.length);
  await page.click('#spliceBtn'); await page.click('#spliceBtn', { timeout: 500 }).catch(() => {});
  assert(await page.evaluate(() => SWUI.state.bugs.length) === before + 1, 'double tap splices once');
  await shot(page, '05-hybrid'); await page.click('.sheet [data-close]');
  await page.click('[data-tab="trade"]'); if (await page.isVisible('#coachOk')) await page.click('#coachOk');
  await page.click('#sendBtn'); await page.locator('.sheet .pick').last().click(); await page.click('#confirmPick');
  const code = await page.inputValue('#codeOut'); assert(code.startsWith('SWB1-'), 'trade code'); await page.click('.sheet [data-close]');
  await page.click('[data-tab="arena"]'); await page.click('#vsBtn'); await page.click('#vsGo'); await fight(page, 800); await page.click('#doneBtn');
  await page.click('#chaosBtn'); await fight(page); await page.click('#doneBtn');
  await page.click('#dailyBtn'); await fight(page); await page.click('#doneBtn');
  // settings: backup + restore round trip
  await page.click('#setBtn'); await shot(page, '06-settings');
  await page.click('#sExport'); const saveCode = await page.inputValue('#saveOut');
  await page.click('#sImport'); await page.fill('#saveIn', saveCode); await page.click('#saveCheck'); await page.click('#saveApply');
  assert(await noOverflow(page), 'no horizontal overflow');
  const persistBefore = await page.evaluate(() => ({ w: SWUI.state.wins, raw: (localStorage.getItem('swarmborn.save.v1') || '').length, keys: Object.keys(localStorage), href: location.href }));
  await page.waitForTimeout(1500); // let the browser flush storage, as it would before any real reload
  await page.reload();
  const after = await page.evaluate(() => ({ w: SWUI.state.wins, raw: (localStorage.getItem('swarmborn.save.v1') || '').length, keys: Object.keys(localStorage), href: location.href }));
  assert(after.w === persistBefore.w, `progress persists (before ${JSON.stringify(persistBefore)}, after ${JSON.stringify(after)})`);
  assert(!errors.length, `page errors (${errors.length}): ` + [...new Set(errors)].join(' | '));
  await ctx.close();
});

await step('battle v2: tutorial wind-up + perfect guard, timing ring, ultimate', async () => {
  const { ctx, page, errors } = await open({ settings: { speed: 'fast', sound: false, timing: true } });
  await page.fill('#pname', 'Coach'); await page.click('.starter[data-sp="scorpion"]'); await page.click('#startBtn');
  await page.waitForSelector('#moves .move.glow[data-m="strike"]');
  await page.click('#moves [data-m="strike"]');
  // One bounded observer: press in the same task the ring turns gold (so a slow frame can't make the press late), then
  // check the real result below. The press must happen within 5 s or the step fails.
  await page.evaluate(() => new Promise((resolve, reject) => {
    const press = () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); resolve(); };
    if (document.querySelector('.qte.hot')) return press();
    const mo = new MutationObserver(() => { if (document.querySelector('.qte.hot')) { mo.disconnect(); clearTimeout(timer); press(); } });
    const timer = setTimeout(() => { mo.disconnect(); reject(new Error('timing ring never turned gold')); }, 5000);
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
  }));
  await page.waitForSelector('.qte.perfect', { timeout: 2000 });
  await page.waitForSelector('#hud-e .c-wind', { timeout: 8000 });
  await page.waitForSelector('.hint.warn', { timeout: 8000 }); // shown once the turn finishes
  assert(await page.locator('#moves .move.glow[data-m="guard"]').count() === 1, 'guard is highlighted');
  await page.click('#moves [data-m="guard"]');
  await page.waitForFunction(() => SWUI.battle && !SWUI.battle.busy && SWUI.battle.B.p.focus >= 30, null, { timeout: 8000 });
  if (await page.isVisible('#doneBtn')) throw new Error('tutorial ended before the ultimate check');
  await page.evaluate(() => { SWUI.battle.B.p.focus = 100; SWUI.redrawBattle(); });
  await page.waitForSelector('#moves .move.ultimate:not([disabled])');
  await page.click('#moves [data-m="ultimate"]');
  await page.waitForSelector('.qte', { timeout: 3000 });
  await page.waitForFunction(() => !SWUI.battle || SWUI.battle.B.p.focus < 100, null, { timeout: 10000 });
  await shot(page, '10-v2-battle');
  assert(!errors.length, errors.join(' | ')); await ctx.close();
});

await step('2D fallback when three.js is blocked', async () => {
  const { ctx, page, errors } = await open({ three: 'block' });
  await onboard(page);
  assert(!(await page.evaluate(() => window.G3.ok)), 'should stay 2D');
  await page.click('#quickBtn'); assert(await page.locator('#f-p svg').count() === 1, '2D pit'); await fight(page);
  assert(!errors.length, errors.join(' | ')); await ctx.close();
});

{
  await step3d('slow CDN: boots in 2D, upgrades to 3D', async () => {
    const { ctx, page, errors } = await open({ delay: 2500 });
    assert(await page.isVisible('#startBtn'), 'page usable before three.js arrives');
    await onboard(page);
    await page.waitForFunction(() => window.G3.ok, null, { timeout: 15000 });
    await page.waitForSelector('#app .v3d canvas', { timeout: 5000 });
    assert(!errors.length, errors.join(' | ')); await ctx.close();
  });

  await step3d('WebGL context loss mid-fight falls back to 2D', async () => {
    const { ctx, page, errors } = await open();
    await onboard(page);
    await page.click('#quickBtn'); await page.waitForSelector('#pit canvas');
    await page.evaluate(() => { const c = document.querySelector('#pit canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); gl.getExtension('WEBGL_lose_context').loseContext(); });
    await page.waitForSelector('#f-p svg', { timeout: 5000 });
    const r = await fight(page); assert(r, 'fight finished in 2D');
    assert(!errors.length, errors.join(' | ')); await ctx.close();
  });
}

{
  await step3d('imported GLB model replaces the procedural bug (Meshy drop-in)', async () => {
    assert(GLTF_LOADER && existsSync(GLTF_LOADER), 'GLTFLoader file missing (node_modules/three r128 examples): the GLB check cannot run');
    const fixture = path.join(here, 'fixtures', 'test-bug.glb');
    const { ctx, page, errors } = await open({ models: { manifest: { 'scorpion-0': { file: 'test-bug.glb' }, 'bogus-9': { file: '../escape.glb' } }, files: { 'test-bug.glb': fixture } } });
    await page.waitForFunction(() => window.G3.ok && window.G3.importedModels && window.G3.importedModels().includes('scorpion-0'), null, { timeout: 15000 });
    assert((await page.evaluate(() => G3.importedModels())).length === 1, 'invalid manifest entries are ignored');
    await page.fill('#pname', 'Meshy'); await page.click('.starter[data-sp="scorpion"]'); await page.click('#startBtn');
    await page.waitForSelector('#pit canvas', { timeout: 10000 }); await page.waitForTimeout(1500);
    const plans = await page.evaluate(() => G3.Arena.plans());
    assert(plans && plans.p === 'imported' && plans.e !== 'imported', `player uses the imported model, enemy stays procedural (${JSON.stringify(plans)})`);
    await shot(page, '11-imported-model');
    const r = await fight(page); assert(r, 'fight finished with an imported model');
    assert(!errors.length, errors.join(' | ')); await ctx.close();
  });
}

{
  await step3d('every species pairing builds a 3D portrait (81 pairings)', async () => {
    const { ctx, page, errors } = await open();
    await page.waitForFunction(() => window.G3.ok, null, { timeout: 15000 });
    const n = await page.evaluate(() => { let n = 0; for (const a of SW.SPECIES_IDS) for (const b of SW.SPECIES_IDS) { G3.portrait(a === b ? SW.SPECIES[a].look : SW.bugLook({ hy: { a, b } }), 0); n++; } return n; });
    assert(n === 81, `built ${n}`);
    assert(!errors.length, `page errors (${errors.length}): ` + [...new Set(errors)].join(' | ')); await ctx.close();
  });
}

await step('corrupt save loads safely', async () => {
  const { ctx, page, errors } = await open({ save: '{"v":1,"onboarded":true,"bugs":[{"id":"x","sp":"nope"},{"id":2,"sp":"ant","level":"999"}],"amber":"lots","eggs":"no"}' });
  assert(await page.isVisible('#quickBtn'), 'arena shows');
  const st = await page.evaluate(() => ({ n: SWUI.state.bugs.length, lv: SWUI.state.bugs[0].level, amber: SWUI.state.amber }));
  assert(st.n === 1 && st.lv === 20 && st.amber === 60, JSON.stringify(st));
  const { ctx: c2, page: p2 } = await open({ save: 'not json at all' });
  assert(await p2.isVisible('#startBtn'), 'garbage save starts fresh'); await c2.close();
  assert(!errors.length, errors.join(' | ')); await ctx.close();
});

// Every species and every two-parent hybrid builds and animates in 3D without a page error.
// (Regression: a centipede+scorpion hybrid used to throw on every frame.)
await step3d('every species and hybrid model animates in the 3D viewer (81 models)', async () => {
  const { ctx, page, errors } = await open({ device: 'tv' });
  await page.waitForFunction(() => window.G3.ok, null, { timeout: 15000 });
  const n = await page.evaluate(async () => {
    const looks = SW.SPECIES_IDS.map((a) => SW.bugLook(SW.makeBug(a, 5)));
    for (const a of SW.SPECIES_IDS) for (const c of SW.SPECIES_IDS) if (a !== c) looks.push(SW.bugLook(SW.splice(SW.makeBug(a, 5), SW.makeBug(c, 5))));
    for (const look of looks) {
      const host = document.createElement('div'); host.className = 'v3d'; host.style.cssText = 'width:120px;height:120px'; document.body.appendChild(host);
      window.G3.Viewer.mount(host, look, 2); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); host.remove();
    }
    return looks.length;
  });
  assert(n === 81, `checked ${n} models`);
  assert(!errors.length, errors.slice(0, 3).join(' | ')); await ctx.close();
});

// Quick Duel in the Amber Pit: Scorpion vs Spider, full-screen 3D, real rules, victory / defeat sequence.
await step3d('quick duel 3D: Amber Pit, scorpion vs spider, full-screen, KO sequence', async () => {
  const { ctx, page, errors } = await open();
  await onboard(page, 'scorpion');
  await page.waitForFunction(() => window.G3.ok, null, { timeout: 15000 });
  const gpu = await page.evaluate(() => window.G3.gpu());
  console.log(`   WebGL renderer: ${gpu && gpu.renderer} (${gpu && gpu.version})`);
  assert(/Scorpion/.test(await page.textContent('#duelBtn')) && /Spider/.test(await page.textContent('#duelBtn')), 'duel card names the matchup');
  await page.click('#duelBtn');
  await page.waitForSelector('#battle .bt.immersive #pit canvas');
  const info = await page.evaluate(() => window.G3.Arena.info());
  assert(info.theme === 'amberpit' && info.open && !info.tankVisible, 'open Amber Pit arena, no glass tank: ' + JSON.stringify(info));
  assert(info.kinds.p === 'scorpion' && info.kinds.e === 'spider', 'signature move sets: ' + JSON.stringify(info.kinds));
  const pit = await page.evaluate(() => { const r = document.querySelector('#pit').getBoundingClientRect(); return { w: r.width / innerWidth, h: r.height / innerHeight }; });
  assert(pit.w > 0.99 && pit.h > 0.99, 'arena fills the screen: ' + JSON.stringify(pit));
  assert(/Turn 1/.test(await page.textContent('#turnPill')), 'turn indicator');
  await page.waitForTimeout(2000); await shot(page, '11-duel');
  // play it out; the end card waits for the knockout to play
  for (let i = 0; i < 400 && !(await page.evaluate(() => SWUI.battle && SWUI.battle.B.over)); i++) {
    const order = (await page.locator('#hud-e .c-wind').count()) ? ['guard'] : ['ultimate', 'special', 'strike'];
    for (const m of order) { const b = page.locator(`#moves .move[data-m="${m}"]:not([disabled])`); if (await b.count()) { await b.click({ timeout: 2000 }).catch(() => {}); break; } }
    await page.waitForTimeout(120);
  }
  const loser = await page.evaluate(() => SWUI.battle.B.winner === 'p' ? 'e' : 'p');
  assert(!(await page.isVisible('#doneBtn')), 'end card waits for the KO sequence');
  await page.waitForFunction((l) => window.G3.Arena.info().dead[l], loser, { timeout: 3000 });
  await page.waitForSelector('#doneBtn', { timeout: 8000 }); await shot(page, '12-duel-end');
  assert(await noOverflow(page), 'no horizontal overflow');
  await page.click('#doneBtn'); assert(await page.isVisible('#duelBtn'), 'back to the arena');
  assert(!errors.length, errors.join(' | ')); await ctx.close();
});

await step3d('quick duel 3D on a Fold-size landscape screen: controls beside the arena', async () => {
  const { ctx, page, errors } = await open({ device: 'fold' });
  await onboard(page, 'scorpion'); await page.waitForFunction(() => window.G3.ok, null, { timeout: 15000 });
  await page.click('#duelBtn'); await page.waitForSelector('#battle .bt.immersive #pit canvas');
  const side = await page.evaluate(() => { const r = document.querySelector('.bt-side').getBoundingClientRect(); return { left: r.left / innerWidth, w: r.width / innerWidth }; });
  assert(side.left > 0.55 && side.w < 0.45, 'controls sit in a right-hand column: ' + JSON.stringify(side));
  const big = await page.evaluate(() => Math.min(...[...document.querySelectorAll('#moves .move')].map((b) => b.getBoundingClientRect().height)));
  assert(big >= 64, 'move buttons stay large: ' + big);
  await page.waitForTimeout(2000); await shot(page, '13-duel-fold');
  assert(await noOverflow(page), 'no overflow'); assert(!errors.length, errors.join(' | ')); await ctx.close();
});

await step('quick duel without 3D: genuine 2D fallback', async () => {
  const { ctx, page, errors } = await open({ three: 'block' });
  await onboard(page, 'spider');
  assert(/Scorpion/.test(await page.textContent('#duelBtn')), 'a spider meets a rival scorpion');
  await page.click('#duelBtn');
  assert(await page.locator('#f-p svg').count() === 1 && !(await page.locator('#battle .bt.immersive').count()), '2D pit, standard layout');
  assert(/Turn 1/.test(await page.textContent('#turnPill')), 'turn indicator in 2D');
  const r = await fight(page); assert(r, 'duel finishes in 2D');
  assert(!errors.length, errors.join(' | ')); await ctx.close();
});

await step('keyboard only: onboarding, fight, tabs, back', async () => {
  const { ctx, page, errors } = await open({ device: 'tv' });
  await page.click('#pname'); await page.keyboard.type('Keys');
  await page.keyboard.press('Escape'); await page.keyboard.press('ArrowDown');
  for (let i = 0; i < 12 && (await page.evaluate(() => document.activeElement.id)) !== 'startBtn'; i++) await page.keyboard.press('ArrowDown');
  assert((await page.evaluate(() => document.activeElement.id)) === 'startBtn', 'reached start with arrows');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 300 && !(await page.isVisible('#doneBtn')); i++) { await page.keyboard.press('1'); await page.waitForTimeout(100); }
  await page.keyboard.press('Escape'); // closes the end card
  assert(await page.isVisible('#quickBtn'), 'back in the arena');
  await shot(page, '07-tv-arena');
  await page.click('#quickBtn'); await page.waitForTimeout(1500); await shot(page, '08-tv-battle');
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  assert(await page.isHidden('#battle'), 'Esc twice leaves the fight');
  assert(await noOverflow(page), 'no overflow at 1920x1080');
  assert(!errors.length, errors.join(' | ')); await ctx.close();
});

await step('controller only (Xbox layout): navigate, fight, switch tabs', async () => {
  const { ctx, page, errors } = await open({ device: 'tv', pad: true });
  // hold each button for two rendered frames, so slow frames (software 3D in CI) can't miss a press
  const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const press = async (i) => { await page.evaluate((i) => { window.__pad.buttons[i] = { pressed: true, value: 1 }; }, i); await frames(); await page.evaluate((i) => { window.__pad.buttons[i] = { pressed: false, value: 0 }; }, i); await frames(); };
  await page.evaluate(() => window.dispatchEvent(new Event('gamepadconnected')));
  await page.waitForTimeout(200);
  for (let i = 0; i < 12 && (await page.evaluate(() => document.activeElement.id)) !== 'startBtn'; i++) await press(13);
  assert((await page.evaluate(() => document.activeElement.id)) === 'startBtn', 'D-pad reached start');
  await press(0);
  for (let i = 0; i < 300 && !(await page.isVisible('#doneBtn')); i++) { await press(2); }
  assert(await page.isVisible('#doneBtn'), 'fight finished with the controller');
  await press(0);
  await page.waitForSelector('#quickBtn', { timeout: 5000 }).catch(() => {});
  assert(await page.isVisible('#quickBtn'), 'A on Continue returns to arena');
  await press(5); assert((await page.evaluate(() => location.hash)) === '#bugs', 'RB switches tab');
  await press(1); assert((await page.evaluate(() => location.hash)) === '#arena', 'B goes back to arena');
  await press(9); assert(await page.isVisible('.sheet'), 'Menu opens settings'); await press(1);
  assert(!(await page.isVisible('.sheet')), 'B closes settings');
  assert(!errors.length, errors.join(' | ')); await ctx.close();
});

await step('iPad layout has no overflow', async () => {
  const { ctx, page } = await open({ device: 'ipad' });
  await onboard(page); await shot(page, '09-ipad');
  assert(await noOverflow(page), 'no overflow on iPad'); await ctx.close();
});

await browser.close(); server.close();
const ran = results.length - skipped;
console.log(`\n${BROWSER}: ${ran - failed}/${ran} passed, ${failed} failed, ${skipped} skipped (WebGL ${WEBGL ? 'yes' : 'no'})${THREE_PATH ? '' : ' (no three.js file)'}`);
process.exit(failed ? 1 : 0);
