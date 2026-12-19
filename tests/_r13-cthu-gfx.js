// (R13 CTG) Cthulhu's attacks on the GPU (the shared FGFX painter, Cthulhu's kinds 1240..1259): screenshots of every attack at its
// anticipation / live / impact / recovery, the three laser patterns, the four orb waves, DOOM, the Voices' blows, Drowned World, the sword's
// clash and counter, End of Time, the false victory; the FGFX passes, draw calls and quads a frame and the frame time in the busiest moments.
// The real GPU path is forced on SwiftShader (window.__NG_GL = 1, the boss model __CTHU_GL = 1); the stage itself in 2D (__R13_GL = 0).
// Runs on the base build too (its 2D effects) for the before / after sheets.
// HTML=/tmp/cthu.html OUT=/tmp/cthu-gfx node tests/_r13-cthu-gfx.js <sections> [tag]
//   sections (comma list): core (the six core attacks), lasers (sweep, volley, grid), orbs (spiral, fan, ring, cross), states (DOOM, the Voices,
//     Drowned World, the sword, End of Time, the false victory), perf (phone 390x844: the busiest moments' frame time and FGFX load),
//     fallback (window.__R13_CTHU_FXGL = 0: the 2D pictures still drawn, every check of the effects' bookkeeping holds)
//   SHEET=dirBefore,dirAfter node tests/_r13-cthu-gfx.js sheet   writes OUT/sheet-<section>.png before | after pairs (python3 + PIL)
// Prints its checks; exit 1 on a failed check or a page error.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const SECTIONS = (process.argv[2] || 'core').split(','), TAG = process.argv[3] || 'after';
(async () => {
  const OUT = process.env.OUT || '/tmp/cthu-gfx'; fs.mkdirSync(OUT, { recursive: true });
  if (SECTIONS[0] === 'sheet') { // before | after pairs, one sheet a section
    const [A, B] = (process.env.SHEET || '').split(','); const py = `
import sys, os, glob
from PIL import Image, ImageDraw
A, B, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
names = sorted(os.path.basename(f) for f in glob.glob(os.path.join(B, '*.png')) if os.path.exists(os.path.join(A, os.path.basename(f))))
secs = {}
for n in names: secs.setdefault(n.split('-')[0], []).append(n)
for sec, L in secs.items():
    for part in range(0, len(L), 6):
        chunk = L[part:part + 6]; w, h = 300, 650; sheet = Image.new('RGB', (w * 2 * min(3, len(chunk)) + 10, (h + 18) * ((len(chunk) + 2) // 3)), (16, 16, 20)); d = ImageDraw.Draw(sheet)
        for i, n in enumerate(chunk):
            x, y = (i % 3) * (w * 2 + 5), (i // 3) * (h + 18)
            for j, src in enumerate((A, B)):
                im = Image.open(os.path.join(src, n)).convert('RGB'); im = im.resize((w, int(im.height * w / im.width))).crop((0, 0, w, h)); sheet.paste(im, (x + j * w, y + 18))
            d.text((x + 4, y + 3), n[:-4] + '   before | after', fill=(255, 255, 255))
        f = os.path.join(OUT, 'sheet-%s-%d.png' % (sec, part // 6 + 1)); sheet.save(f); print(f)
`; fs.writeFileSync('/tmp/_ctg_sheet.py', py); console.log(cp.execFileSync('python3', ['/tmp/_ctg_sheet.py', A, B, OUT]).toString()); return; }
  const W = 390, H = 844, FALLBACK = SECTIONS.includes('fallback') || process.env.FXGL === '0';
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Cthulhu|shader|GLM|GFX/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 600)); });
  await page.addInitScript(fb => { window.__R13_GL = 0; window.__R13_NOBUDGET = 1; window.__NG_GL = 1; window.__CTHU_GL = 1; window.__CTHU_GLHQ = 1; if (fb) window.__R13_CTHU_FXGL = 0;
    // the painter's load a frame: every pass (begin .. flush) its draw calls and quads, summed over the frame
    const hook = () => { const F = window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX; if (!F || F.__ctg) return !!F; const f0 = F.flush; F.flush = function (c) { const r = f0.apply(this, arguments); const s = F.stats, A = window.__CTG; A.passes++; A.draws += s.draws || 0; A.quads += s.quads || 0; return r; }; F.__ctg = 1; return true; };
    window.__CTG = { passes: 0, draws: 0, quads: 0, frame: null, max: { passes: 0, draws: 0, quads: 0 } };
    const tick = () => { hook(); const A = window.__CTG; A.frame = { passes: A.passes, draws: A.draws, quads: A.quads }; for (const k in A.max) A.max[k] = Math.max(A.max[k], A[k]); A.passes = A.draws = A.quads = 0; requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, FALLBACK);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp && window.R13_CTHU, null, { timeout: 240000 });
  const M = (f, a) => page.evaluate(f, a);
  const res = { checks: {} }; const ok = (k, v, info) => { res.checks[k] = v ? 'PASS' : 'FAIL'; if (!v) console.log('FAIL', k, JSON.stringify(info || null).slice(0, 1500)); else console.log('pass', k, info !== undefined ? JSON.stringify(info).slice(0, 300) : ''); };
  const done = async () => { const fails = Object.entries(res.checks).filter(([, v]) => v !== 'PASS'); fs.writeFileSync(`${OUT}/gfx-${TAG}.json`, JSON.stringify(res, null, 1)); console.log('checks', Object.keys(res.checks).length, 'fails', fails.length); console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length || fails.length ? 1 : 0); };
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 3, die: 4, done: 'fls' }; P.riftState().prog.rlyeh = 4; });
  let SECTION = '', shotN = 0; const frames = {};
  // (the game's clock held while the picture is taken; the painter's load of that frame kept with it)
  const snap = async n => { const f = await M(async () => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 60; await new Promise(r => requestAnimationFrame(r)); await new Promise(r => requestAnimationFrame(r)); return window.__CTG.frame; });
    const name = `${SECTION}-${String(++shotN).padStart(2, '0')}-${n}`; await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 0 }); frames[name] = f; await M(() => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 0; }); };
  const waitReady = async () => { for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(500); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 900000 }); await page.waitForTimeout(300); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i); await waitReady(); };
  const run = (secs, hold, keepHp) => M(async ([s, hold, keepHp]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 40000) { await new Promise(r => requestAnimationFrame(r)); if (!window.__pp.arc.game || window.__pp.arc.game._dbg !== D) break; if (D.me && !D.me.dead) { if (!keepHp) D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null, !!keepHp]);
  const T = (f, a) => M(([f, a]) => { const t = window.R13_CTHU.test; return t[f] ? t[f].apply(t, a || []) : null; }, [f, a]);
  const C = await M(() => { const A = window.R13_CTHU.test.AR; return { x: A.cx, y: A.cy, r: A.R }; });
  const hold = [C.x + 1, C.y + 3];
  const fight = async () => { for (let i = 0; i < 40; i++) { await run(0.5, [C.x, C.y]); await T('skipIntro'); const m = await M(() => { const S = window.R13_CTHU.test.S, D = window.__pp.arc.game && window.__pp.arc.game._dbg; return S && D && S.g === D.g ? S.mode : null; }); if (m === 'fight') break; }
    await run(0.5, hold); await T('noAI', [true]); const m = await M(() => { const S = window.R13_CTHU.test.S; return S ? S.mode : null; }); if (m !== 'fight') { console.log('the fight did not start', m); } };
  const gpuOn = () => M(() => { const F = window.R13_CTHU_FX; return !!(F && F.gfx && F.gfx()); });
  const info = await M(() => { const N = window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX; return { painter: N ? N.info() : null, cthuGpu: !!(window.R13_CTHU_FX && window.R13_CTHU_FX.gfx) }; });
  console.log('painter', JSON.stringify(info));
  for (const sec of SECTIONS) { SECTION = sec; shotN = 0; console.log('== section', sec); await M(() => { window.__pp.st.dun.god = true; window.__pp.st.lowFx = false; }); await stage(4); await fight();
    if (info.cthuGpu) ok(`${sec}: the GPU painter is ${FALLBACK ? 'off (fallback)' : 'on'}`, (await gpuOn()) === !FALLBACK);
    await runSection(sec); }
  res.frames = frames; return done();

  async function runSection(sec) {
    if (sec === 'core' || sec === 'fallback') {
      const KS = process.env.KS ? process.env.KS.split(',') : ['claw', 'judg', 'tide', 'call', 'cross', 'mosaic'];
      for (const k of KS) { const A = await M(k => { const A = window.R13_CTHU.test.act(k); return { dur: A.dur, tell: A.tell || A.t1 || (A.marks ? A.marks[0].at : A.strikes ? A.strikes[0].at : A.pulses ? A.pulses[0].at : 1), t2: A.t2 || 0 }; }, k);
        const t1 = A.tell; await run(t1 * 0.55, hold); await snap(`${k}-a-warning`); await run(t1 * 0.38, hold); await snap(`${k}-b-anticipation`); await run(t1 * 0.07 + 0.03, hold); await snap(`${k}-c-impact`);
        await run(0.22, hold); await snap(`${k}-d-live`); await run(0.7, hold); await snap(`${k}-e-recovery`);
        if (k === 'call') { await run(Math.max(0.05, A.t2 - t1 - 0.95 - 0.25), hold); await snap(`${k}-f-inner-anticipation`); await run(0.3, hold); await snap(`${k}-g-inner-impact`); await run(0.9, hold); }
        else await run(Math.max(0.5, A.dur - t1 - 0.9), hold); }
      const log = await T('impactLog', [true]); const by = {}; for (const e of log) (by[e.kind] = by[e.kind] || []).push(e);
      for (const k of KS) { const L = by[k] || []; ok(`${sec} ${k}: anticipation -> motion -> impact on the hitbox -> recovery`, L.length > 0 && L.every(e => e.onHitbox && e.stages.ant && e.stages.motion && e.stages.impact && e.stages.recover), L.slice(0, 2)); }
      if (sec === 'fallback') { const n = await M(() => { const c = window.R13_CTHU_FX.counts(); return c; }); ok('fallback: the pools still fill (2D pictures)', n.decals > 0 || n.debris > 0 || n.shocks > 0, n); }
      return; }
    if (sec === 'lasers') {
      for (const p of ['sweep', 'volley', 'grid']) {
        const L = await T('laserCast', [p]); await run(L.gather * 0.75, hold); await snap(`${p}-a-gather`); await run(L.gather * 0.25 + L.trace * 0.5, hold); await snap(`${p}-b-traced`);
        await run(L.trace * 0.5 + 0.2, hold); await snap(`${p}-c-firing`); await run(Math.max(0.2, L.fire * 0.5 - 0.2), hold); await snap(`${p}-d-firing-mid`); await run(L.fire * 0.5 + 0.35, hold); await snap(`${p}-e-scorch-debris`); await run(2.0, hold); await snap(`${p}-f-scorch-cooling`); await run(2.5, hold);
        const st = await T('laserLog', [p]); ok(`lasers ${p}: gather -> traced -> firing -> scorch, debris`, st && st.stages.gather && st.stages.trace && st.stages.fire && st.scorch > 0 && st.debris > 0, st); }
      const lf = await M(async () => { const P = window.__pp; P.st.lowFx = true; const t = window.R13_CTHU.test, S = t.S, D = window.__pp.arc.game._dbg; const seen = { beam: 0, trace: 0, orb: 0, tele: 0 }; const watch = async () => { const t0 = D.g.t; while ((S.las || S.orbW) && D.g.t - t0 < 12) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; const d = t.drawn(); for (const k in seen) seen[k] = Math.max(seen[k], d[k] || 0); } };
        t.laserCast('grid'); await watch(); t.orbCast(); await watch(); P.st.lowFx = false; return seen; });
      ok('lowFx: beams, traces, orbs and telegraphs still drawn', lf.beam > 0 && lf.trace > 0 && lf.orb > 0 && lf.tele > 0, lf);
      return; }
    if (sec === 'orbs') {
      for (const pat of ['spiral', 'fan', 'ring', 'cross']) { const w = await T('orbCast', [{ pattern: pat }]); if (!w) { ok(`orbs ${pat}: cast`, false); continue; } await run(w.tele * 0.6, hold); await snap(`${w.pattern}-a-telegraph`); await run(w.tele * 0.4 + 0.6, hold); await snap(`${w.pattern}-b-flight`); await run(0.8, hold); await snap(`${w.pattern}-c-flight-late`); await run(Math.max(0.5, w.end - w.tele - 1.4), hold); }
      // a hit on the pet: the orb bursts on it
      await M(() => window.R13_CTHU.test.orbCast({ aimAtPet: true })); await run(1.6, hold); await snap('fan-d-hit'); await run(2.5, hold);
      return; }
    if (sec === 'states') {
      await T('noAI', [false]);
      await T('hitBars', [60]); await run(0.3, hold); await T('hitBars', [60]); await run(0.5, hold); await T('noAI', [true]); await snap('doom-a-cast'); await T('doomLeft', [6]); await run(1.4, hold); await snap('doom-b-gathering'); await T('noAI', [false]);
      await T('hitBars', [30]); await run(0.4, hold); await snap('doom-c-broken'); await run(3.0, hold); await snap('voices-a-blows'); await run(2.6, hold); await snap('voices-b-blows');
      await T('voicesDead'); await run(6.6, hold); await run(2.5, hold); await T('hitBars', [60]); await run(0.3, hold); await run(3.0, hold); await snap('drowned-a-world'); await T('killThralls', [250]); await run(1.2); await snap('sword-a-drawn'); await run(0.75); await snap('sword-b-clash'); await run(0.35); await snap('sword-c-clash-burst'); await run(1.0); await snap('sword-d-counter'); await run(1.6);
      await T('hitBars', [30]); await run(0.3, hold); await T('hitBars', [27]); await run(0.3, hold); await run(1.0, hold); await snap('false-a-fall'); await run(1.6, hold); await snap('false-b-rise'); await run(4.0, hold);
      await T('hitBars', [75]); await run(0.3, hold); await run(1.2, hold); await snap('eot-a-pulse'); await T('eotLeft', [3.05]); await run(0.12, hold); await snap('eot-b-pulse-late');
      const st = await T('impactLog', [true]); const kinds = new Set(st.map(e => e.kind)); ok('DOOM, the sword and End of Time show their impacts', ['doom', 'clash', 'slash', 'eot'].every(k => kinds.has(k)), [...kinds]);
      return; }
    if (sec === 'perf') {
      await T('noAI', [false]); await T('hitBars', [60]); await run(0.3, hold); await T('hitBars', [60]); await run(0.3, hold); await T('hitBars', [30]); await run(0.3, hold); await T('voicesDead'); await run(6.4, hold); await run(2.5, hold);
      await T('hitBars', [60]); await run(3.0, hold); await T('killThralls', [250]); await run(4.8); await T('hitBars', [30]); await run(0.4, hold); await T('noAI', [true]);
      const meas = label => M(async label => { const ts = [], ld = []; let p = performance.now(); for (let i = 0; i < 70; i++) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - p); p = n; ld.push(window.__CTG.frame); const D = window.__pp.arc.game._dbg; D.me.hp = D.ST.hp; }
        const s = ts.slice(8).sort((a, b) => a - b), q = f => +s[Math.floor(s.length * f)].toFixed(1), L = ld.slice(8).filter(Boolean), mx = k => Math.max(0, ...L.map(f => f[k])), av = k => +(L.reduce((a, f) => a + f[k], 0) / Math.max(1, L.length)).toFixed(1);
        const S = window.R13_CTHU.test.S; return { label, median: q(0.5), p90: q(0.9), max: q(0.99), fgfx: { passes: av('passes'), draws: av('draws'), quads: av('quads'), maxQuads: mx('quads') }, acts: S.acts.map(A => A.kind), orbs: window.R13_CTHU.test.orbsLive(), laser: S.las ? S.las.kind : null, cost: window.R13_CTHU.test.cost() }; }, label);
      const out = {};
      await M(() => window.R13_CTHU.test.combo(['cross', 'mosaic', 'claw'])); await run(1.4, hold); out.combo3 = await meas('three mechanics'); await run(3, hold);
      for (const k of ['grid', 'sweep', 'volley']) { const L = await T('laserCast', [k]); await run(L.gather + L.trace + 0.3, hold); out['laser_' + k] = await meas('laser ' + k + ' firing'); await run(L.fire + 1, hold); }
      out.busyCast = await M(() => window.R13_CTHU.test.comboCast({ busiest: true })); await run(1.9, hold); await snap('busiest'); out.busiest = await meas('mechanics + laser grid + orb wave (as proven)');
      ok('perf: the busiest combined moment was cast (proven)', out.busyCast && out.busyCast.ok, out.busyCast);
      console.log('PERF', TAG, JSON.stringify(out)); fs.writeFileSync(`${OUT}/perf-${TAG}.json`, JSON.stringify(out, null, 1)); res.perf = out;
      return; }
  }
})();
