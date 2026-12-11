// v489 DV: the developer's Level chooser (09b-dev.js). Opens the dev sheet, plays Rift 12 stage index 2 (Irix) and Rift 11
// stage index 0 while both rifts are locked and "Unlock all" is off, then a locked Tower floor; checks each run started (the
// right stage/floor reached play), cost no energy, left with 0 page errors, and that "Set checkpoint here" moved a rift's
// checkpoint back (st.rift.prog) and a sealed rift's replay checkpoint (st.rift.replay).
//   HTML=/path/test.html [SHOT=/path/shot.jpg] node tests/_dv-levels.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const html = process.env.HTML || process.argv[2]; if (!html) { console.log('usage: HTML=test.html node tests/_dv-levels.js'); process.exit(1); }
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = [], out = [], fail = [];
  page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('crash', () => { console.log('PAGE CRASHED'); process.exit(3); });
  const M = (f, a) => page.evaluate(f, a);
  const ok = (c, what) => { out.push((c ? 'ok   ' : 'FAIL ') + what); if (!c) fail.push(what); };
  await page.goto('file://' + path.resolve(html));
  await page.waitForFunction(() => window.__pp, null, { timeout: 90000 }); await page.waitForTimeout(300);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.unlockAll = false; P.st.energy = 50; P.st.dun.best = 5;
    const RS = P.riftState(); RS.seals = {}; RS.prog = { choir: 5 }; RS.replay = {}; RS.seals.belfry = 1; RS.replay.belfry = 4; });
  const dismiss = () => M(() => { const w = document.getElementById('giftWrap'); if (w) w.hidden = true; });
  const openDev = async () => { await dismiss(); await M(() => window.__pp.openDev()); await page.waitForFunction(() => window.__pp.sheetKind === 'dev' && document.getElementById('devLv'), null, { timeout: 20000 }); };
  const pick = (k, v) => M(([k, v]) => { const s = document.querySelector(`select[data-dev-lv="${k}"]`); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);
  const click = go => M(go => document.querySelector(`[data-go="${go}"]`).click(), go);
  const playAndLeave = async (label, check) => {
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1800000 });
    const r = await M(check); ok(r.ok, `${label}: ready (${JSON.stringify(r)})`);
    await M(() => window.__pp.beginPlay());
    await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await dismiss();
    await M(async () => { const t0 = performance.now(); let n = 0; while (n < 20 && performance.now() - t0 < 60000) { await new Promise(r => requestAnimationFrame(r)); n++; } });
    const e = await M(() => ({ energy: window.__pp.st.energy, state: window.__pp.arc.state })); ok(e.energy > 49, `${label}: played, no energy charged (${e.energy.toFixed(2)}: only the slow needs drain, not the 3 a start costs; ${e.state})`);
    await M(() => window.__pp.closeArcade()); await page.waitForTimeout(300);
    ok(errors.length === 0, `${label}: page errors ${errors.length}`);
  };
  const rift12Locked = await M(() => !window.__pp.riftOpen('threshold') && !window.__pp.st.unlockAll && !window.__pp.dunFloorOpen(30));
  ok(rift12Locked, 'Rift 12 and Tower floor 30 locked before the test, Unlock all off');

  // 1. Rift 12, stage index 2 (Irix)
  await openDev();
  await pick('rift', 'threshold'); await pick('stage', '2');
  const lbl = await M(() => document.querySelector('[data-go="dev-lvplay"]').textContent.trim()); ok(/stage 3/.test(lbl), `play button: "${lbl}"`);
  await click('dev-lvplay');
  await playAndLeave('Rift 12 Irix', () => { const P = window.__pp, D = P.arc.api && P.arc.api.def, R = D && D.rift; return { ok: !!R && R.id === 'threshold' && R.stage === 2, id: R && R.id, stage: R && R.stage, boss: D && D.bossName }; });
  ok(await M(() => { window.__pp.startRift('threshold', 2); const o = window.__pp.arc.open; if (o) window.__pp.closeArcade(); return !o; }), 'after leaving, the pass is gone (a normal start of locked Rift 12 is refused)');

  // 2. Rift 11 (checkpoint at stage 6): set the checkpoint back to stage 1, then play its stage index 0
  await openDev();
  await pick('rift', 'choir');
  const sel0 = await M(() => document.querySelector('select[data-dev-lv="stage"]').value); ok(sel0 === '5', `Rift 11's stage defaults to its checkpoint (${sel0})`);
  await pick('stage', '0'); await click('dev-lvcheck');
  const ck = await M(() => window.__pp.riftState().prog.choir); ok(ck === 0, `Set checkpoint moved Rift 11's checkpoint back 5 -> ${ck}`);
  // a sealed rift: its replay checkpoint
  await pick('rift', 'belfry'); await pick('stage', '1'); await click('dev-lvcheck');
  const rp = await M(() => window.__pp.riftState().replay.belfry); ok(rp === 1, `Set checkpoint moved sealed Rift 1's replay checkpoint back 4 -> ${rp}`);
  await pick('rift', 'choir'); await pick('stage', '0');
  await click('dev-lvplay');
  await playAndLeave('Rift 11 stage 1', () => { const P = window.__pp, R = P.arc.api && P.arc.api.def && P.arc.api.def.rift; return { ok: !!R && R.id === 'choir' && R.stage === 0, id: R && R.id, stage: R && R.stage }; });

  // 3. a locked Tower floor (best 5): floor 30, a Super Fiend
  await openDev();
  await pick('floor', '30');
  if (process.env.SHOT) { await M(() => document.getElementById('devLv').previousElementSibling.previousElementSibling.scrollIntoView({ block: 'start' })); await page.waitForTimeout(300); await page.screenshot({ path: process.env.SHOT, type: 'jpeg', quality: 85 }); out.push('shot ' + process.env.SHOT); }
  await click('dev-lvfloor');
  await playAndLeave('Tower floor 30', () => { const P = window.__pp, D = P.arc.api && P.arc.api.def; return { ok: !!D && !D.rift && P.arc.s === 30 && D.n === 30, s: P.arc.s, fiend: D && D.fiend && D.fiend.name }; });
  ok(await M(() => window.__pp.st.dun.best === 5 && !window.__pp.st.unlockAll), 'Tower best and Unlock all untouched');

  console.log(out.join('\n'));
  console.log('page errors:', JSON.stringify(errors.slice(0, 5)));
  console.log(fail.length || errors.length ? `FAILED (${fail.length})` : 'PASS');
  await browser.close(); process.exit(fail.length || errors.length ? 1 : 0);
})();
