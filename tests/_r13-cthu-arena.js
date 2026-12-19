// (R13 CA) Cthulhu's arena rebuilt (20zzmc4: R13_CTHU_ARENA): the GPU platform (the dais's underside expanded) baked into tiles, the
// ocean / ruins / storm backdrop, the doors under the glass rim. GPU screenshots on SwiftShader (window.__R13_GL = 1, __CTHU_GL = 1):
// the start view (the user's screenshot), the three forms in place, the rim, the arrival's roll at 90 and 180 degrees, a busy attack
// (warnings readable over the floor), and the frame time on the phone viewport (390 x 844). Also checks: the playable shape is unchanged
// (walkable tiles, radius, seal), the arena's tiles bake and are let go when the dungeon closes, lowFx and reduced motion still draw.
// HTML=/tmp/ca.html OUT=/tmp/ca TAG=after node tests/_r13-cthu-arena.js [shots|perf|checks]   (run the same on the base build: TAG=before)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const SECTIONS = (process.argv[2] || 'shots,checks').split(',');
const SHAPE_V588 = { hash: 195673994, walk: 475 };   // (v588: measured on the base build)
(async () => {
  const OUT = process.env.OUT || '/tmp/ca', TAG = process.env.TAG || 'after'; fs.mkdirSync(OUT, { recursive: true });
  const W = 390, H = 844;
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Cthulhu|arena|shader|GLM/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 600)); });
  const CTHU2D = !!process.env.CTHU2D;   // (perf: his model in 2D, so the arena's own cost is not drowned by the software rasteriser drawing him)
  if (process.env.FXGL) await page.addInitScript(() => { window.__NG_GL = 1; });   // (also Cthulhu's attacks on the GPU painter, for combined shots)
  await page.addInitScript(c2 => { window.__R13_GL = 1; window.__R13_NOBUDGET = 1; if (c2) { window.__CTHU_GL = 0; window.__R13_CTHU_GL = 0; } else { window.__CTHU_GL = 1; window.__CTHU_GLHQ = 1; } }, CTHU2D);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp && window.R13_CTHU, null, { timeout: 240000 });
  const M = (f, a) => page.evaluate(f, a);
  const res = { checks: {} }; const ok = (k, v, info) => { res.checks[k] = v ? 'PASS' : 'FAIL'; if (!v) console.log('FAIL', k, JSON.stringify(info || null).slice(0, 1500)); else console.log('pass', k, info !== undefined ? JSON.stringify(info).slice(0, 300) : ''); };
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 1; P.riftState().r13 = { run: 3, die: 4, done: 'fls' }; P.riftState().prog.rlyeh = 4; });
  const frames = n => M(n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const snap = async (n, hold) => { await M(() => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 60; }); await frames(hold ? 3 : 3);
    await page.screenshot({ path: `${OUT}/${TAG}-${n}.png`, timeout: 0 }); await M(() => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 0; }); console.log('snap', n); };
  const waitReady = async () => { for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(500); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(300); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i); await waitReady(); };
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 30000) { await new Promise(r => requestAnimationFrame(r)); if (!window.__pp.arc.game || window.__pp.arc.game._dbg !== D) break; if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null]);
  const T = (f, a) => M(([f, a]) => { const t = window.R13_CTHU.test; return t[f].apply(t, a || []); }, [f, a]);
  const done = async () => { const fails = Object.entries(res.checks).filter(([, v]) => v !== 'PASS'); console.log('checks', Object.keys(res.checks).length, 'fails', fails.length); console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length || fails.length ? 1 : 0); };

  await stage(4); await run(2.5);
  const C = await M(() => { const A = window.R13_CTHU.test.AR; return { x: A.cx, y: A.cy, r: A.R }; });
  const L = { x: C.x, y: C.y + C.r * 0.5 };
  const arenaStats = () => M(() => (typeof R13_CTHU_ARENA !== 'undefined' ? R13_CTHU_ARENA.stats : null));

  for (const SECTION of SECTIONS) {
    if (SECTION === 'shots') {
      await run(1.0, [L.x, L.y]); await snap('01-start');                                         // the user's first screenshot: the pet landed, the seal waiting
      await run(0.5, [C.x - C.r + 1.2, C.y + 1]); await snap('02-rim-west');                      // the chipped edge
      await run(0.5, [C.x + 2, C.y + C.r - 1.0]); await snap('03-rim-south');                     // the glass rim, the doors beneath
      // the arrival's roll (the camera turned 90 / 180 degrees; the module's clock held)
      for (const [n, a] of [['04-roll90', Math.PI / 2], ['05-roll180', Math.PI]]) {
        await M(a => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 60; D.g.roll.a = a; }, a); await frames(3);
        await page.screenshot({ path: `${OUT}/${TAG}-${n}.png`, timeout: 0 }); console.log('snap', n);
        await M(() => { const D = window.__pp.arc.game._dbg; D.g.roll.a = 0; D.g.hitStop = 0; }); }
      // the fight: form 1, a busy attack, form 2, form 3
      const hold = [C.x + 1, C.y + 3];
      await run(1.5, [C.x, C.y]); await T('skipIntro'); await run(0.6, hold); await T('noAI', [true]);
      await snap('06-form1');
      await T('act', ['mosaic']); await run(1.3, hold); await snap('07-form1-mosaic');
      await T('act', ['cross']); await run(1.2, hold); await snap('08-form1-cross'); await run(2.0, hold);
      await T('act', ['claw']); await run(1.2, hold); await snap('09-form1-claw'); await run(2.0, hold);
      await M(() => { const S = window.R13_CTHU.test.S; S.form = 2; }); await run(0.8, hold); await snap('10-form2');
      await T('act', ['tide']); await run(1.2, hold); await snap('11-form2-tide'); await run(2.0, hold);
      await M(() => { const S = window.R13_CTHU.test.S; S.form = 3; }); await run(0.8, hold); await snap('12-form3');
      await T('act', ['judg']); await run(1.4, hold); await snap('13-form3-judg'); await run(2.0, hold);
      console.log('arena', JSON.stringify(await arenaStats()));
    }
    if (SECTION === 'checks') {
      const hasCA = await M(() => typeof R13_CTHU_ARENA !== 'undefined');
      // the playable shape: v588's disc and chip, tile for tile (20zzmc AR), the radius and the seal where the fight starts
      const shape = await M(() => { const A = window.R13_CTHU.test.AR, rows = A.layout.join('\n'); let h = 2166136261, walk = 0; for (let i = 0; i < rows.length; i++) { h ^= rows.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; if (rows[i] === '.' || rows[i] === 'S') walk++; }
        return { hash: h, walk, R: A.R, cx: A.cx, cy: A.cy }; });
      // (v588's layout, measured on the base build: TAG=before prints the same numbers)
      ok('the playable shape is unchanged (v588 tiles, radius 12.3, centre)', shape.hash === SHAPE_V588.hash && shape.walk === SHAPE_V588.walk && shape.R === 12.3 && shape.cx === 21.5 && shape.cy === 23.5, shape);
      if (hasCA) {
        const st0 = await arenaStats(); ok('the platform baked on the GPU into tiles (and the ruins)', st0 && st0.done && st0.tiles >= 9 && st0.gl > 0 && st0.ruinsDone && /g/.test(st0.ruins), st0);
        // the floor stays calm: darker than every danger colour (sampled off the HUD, no attack on)
        await run(0.5, [C.x + 4, C.y + 6]);
        await snap('chk-floor'); const samp = JSON.parse(require('child_process').execFileSync('python3', ['-c', `
import json,sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); W,H=im.size; L=[]
for i in range(60):
    x=int(W*(0.1+0.55*((i*37)%60)/60)); y=int(H*(0.3+0.32*((i*13)%60)/60)); r,g,b=im.getpixel((x,y)); L.append((0.2126*r+0.7152*g+0.0722*b)/255)
L.sort(); print(json.dumps({'mean':round(sum(L)/len(L),3),'p90':round(L[int(len(L)*0.9)],3),'max':round(L[-1],3)}))`, `${OUT}/${TAG}-chk-floor.png`]).toString());
        const warnL = (0.2126 * 255 + 0.7152 * 77 + 0.0722 * 106) / 255;   // (#FF4D6A, the warning red)
        ok('the floor stays calm: its light well under the warning red', samp.mean < warnL * 0.45 && samp.p90 < warnL * 0.75, Object.assign({ warnL: +warnL.toFixed(3) }, samp));
        // lowFx and reduced motion still draw (no lightning, no spray when still)
        await M(() => { window.__pp.st.lowFx = true; }); await run(1.0); const lo = await arenaStats(); ok('lowFx: the arena still drawn (its own coarser set)', lo.done && lo.frames > st0.frames, { key: lo.key, ruins: lo.ruins });
        await M(() => { window.__pp.st.lowFx = false; window.__R13_STILL = 1; }); await run(1.0); const sl = await M(() => { const L = R13_CTHU_ARENA.test.LIVE; return { bolt: !!L.bolt, spray: L.spray.filter(p => p.on).length }; });
        ok('reduced motion: no lightning, no spray', !sl.bolt && sl.spray === 0, sl); await M(() => { window.__R13_STILL = 0; });
        // the dungeon closed: every picture given back
        await M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await page.waitForTimeout(800); const rel = await arenaStats();
        ok('closing the dungeon lets the pictures go', rel && !rel.done && rel.tilePx === 0 && rel.mb < 0.5, rel);
      }
    }
    if (SECTION === 'perf') {
      // the phone viewport: rAF frame times over 120 frames. The machine is shared (other jobs come and go), so the arena's cost is taken
      // A/B in the same page: the rebuilt arena on, then off (window.__CTHU_ARENA = 0: exactly v588's backdrop and platform), three times
      // over, the medians compared; and once against the base build (TAG=before) for the record
      const meas = async label => M(async label => { const ts = []; let p = performance.now(); for (let i = 0; i < 120; i++) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - p); p = n; const D = window.__pp.arc.game._dbg; D.me.hp = D.ST.hp; }
        const s = ts.slice(15).sort((a, b) => a - b), q = f => +s[Math.floor(s.length * f)].toFixed(1); const A = typeof R13_CTHU_ARENA !== 'undefined' ? R13_CTHU_ARENA.stats : null; return { label, median: q(0.5), p90: q(0.9), max: q(0.99), arenaMs: A ? A.ms : null }; }, label);
      const hasCA = await M(() => typeof R13_CTHU_ARENA !== 'undefined');
      const ab = async (label, hold) => { const on = [], offv = []; for (let k = 0; k < 3; k++) { await M(() => { window.__CTHU_ARENA = 1; }); await run(0.3, hold); on.push((await meas(label + ' on')).median); if (!hasCA) continue; await M(() => { window.__CTHU_ARENA = 0; }); await run(0.3, hold); offv.push((await meas(label + ' off')).median); } await M(() => { window.__CTHU_ARENA = 1; });
        const md = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null; return { on, off: offv, medOn: md(on), medOff: md(offv) }; };
      const out = {}; await run(1.0, [L.x, L.y]); await run(7.0, [L.x, L.y]); out.start = await ab('start view', [L.x, L.y]);
      const hold = [C.x + 1, C.y + 3]; await run(1.5, [C.x, C.y]); await T('skipIntro'); await run(0.6, hold); await T('noAI', [true]);
      const busy = async () => { await T('combo', [['cross', 'mosaic']]); await run(1.0, hold); };
      out.busy = { on: [], off: [] }; for (let k = 0; k < 3; k++) { await M(() => { window.__CTHU_ARENA = 1; }); await busy(); out.busy.on.push((await meas('busy on')).median); if (!hasCA) continue; await M(() => { window.__CTHU_ARENA = 0; }); await busy(); out.busy.off.push((await meas('busy off')).median); } await M(() => { window.__CTHU_ARENA = 1; });
      const md = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null; out.busy.medOn = md(out.busy.on); out.busy.medOff = md(out.busy.off);
      out.arena = await arenaStats();
      console.log('PERF', TAG, JSON.stringify(out)); fs.writeFileSync(`${OUT}/perf-${TAG}.json`, JSON.stringify(out, null, 1));
    }
  }
  return done();
})();
