// (R13 VO) Rift 13 · Cthulhu's Phase 4: the Three Voices of R'lyeh (20zzmc2: R13_VOICES, 20zzmc2a: R13_VOICES_GL).
// A plain arena: the Fear stage (Rift 13's first door) with its two hundred beaten and its teleporter held back (R13 RM), the encounter begun on
// Whiskling Cliff (the map's broadest level ground) with two traps chosen here, the stage module's update and drawing chained to
// R13_VOICES as Cthulhu's fight does. Checks: a trap holds one target (the real channel, H.obj, closes it); a linked death rebuilds;
// the link breaks when one is led out of reach; an isolated death is final; release works; all dead calls onAllDead exactly once and
// clears the traps; stop() clears everything (records, objects); no page error. Screenshots: each model (the studio, GPU), the
// opening, each attack's warning, a trap closing, the links (one breaking), a rebuild, the deaths, the 2D fallback.
// HTML=/tmp/voices.html OUT=/tmp/vo-shots node tests/_r13-voices.js   (GL=1: the GPU pictures on SwiftShader for every screenshot)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/vo-shots'; fs.mkdirSync(OUT, { recursive: true });
  const W = +(process.env.W || 390), H = +(process.env.H || 844), GLON = !!process.env.GL;
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' && /Voices/.test(m.text())) errors.push('warn: ' + m.text()); });
  await page.addInitScript(() => { window.__R13_GL = 0; window.__AZA_GL = 0; window.__VO_GL = 0; window.__R13_NOBUDGET = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  const res = {}, fails = []; const check = (name, ok, info) => { res[name] = ok ? 'ok' : 'FAIL'; if (!ok) fails.push(name + ' ' + JSON.stringify(info || '')); console.log(ok ? 'ok  ' : 'FAIL', name, info ? JSON.stringify(info) : ''); };

  // ---- the models alone (the studio): each voice, the trap open and shut, on the GPU
  if (GLON) { await M(() => { window.__VO_GL = 1; });
    const st = await M(() => { const G = window.R13_VOICES_GL, cv = document.createElement('canvas'); cv.width = 390; cv.height = 844; cv.id = 'voStudio'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99999'; document.body.appendChild(cv);
      const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 844); g.addColorStop(0, '#163C44'); g.addColorStop(1, '#08181C'); c.fillStyle = g; c.fillRect(0, 0, 390, 844); const out = [];
      out.push(G.studio(c, 'reef', 195, 230, 62, { hd: 1.2, t: 2 })); out.push(G.studio(c, 'cant', 110, 520, 58, { hd: Math.PI / 2, t: 3 })); out.push(G.studio(c, 'rav', 290, 470, 56, { hd: 2.2, spd: 1, walk: 0.3 }));
      out.push(G.studio(c, 'trap', 105, 760, 44, { close: 0, glow: 1.8 })); out.push(G.studio(c, 'trap', 290, 760, 44, { close: 1, glow: 1.2 })); return { out, info: G.info() }; });
    console.log('studio', JSON.stringify(st)); await page.screenshot({ path: `${OUT}/v00-studio.png` }); await M(() => { document.getElementById('voStudio').remove(); window.__VO_GL = 0; }); }

  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; });
  const snap = async n => { if (GLON) { await M(() => { window.__VO_GL = 1; }); await M(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); }
    await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); if (GLON) await M(() => { window.__VO_GL = 0; }); console.log('snap', n, GLON ? 'gl' : '2d'); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400); };
  // game seconds (the pet's health topped up; hold: the pet held at a place)
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 20000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null]);
  const I = () => M(() => window.R13_VOICES.test.info());

  // (R13 RM) the Fear stage's teleporter held back (Azathoth now waits in its own room): its maker hands us the stage's X, H and self
  // (Cthulhu's fight has its own), the arena Whiskling Cliff as before (the map's G); the two hundred beaten
  await M(() => { window.__voCap = null; const R = window.R13_ROOMS, p0 = R.porter; R.porter = function (X, self, H, o) { const p = p0.apply(this, arguments); const G = X.M.marks.G[0]; window.__voCap = { X, H, self, arena: { cx: G.x, cy: G.y, r: 7.6 } }; p.update = () => false; return p; }; });
  await stage(1); await run(0.6);
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) { if (!m.dead && !m.boss) { m.hp = 0; m.dead = true; } } D.g.reserve.length = 0; });
  await run(0.4);
  const cap = await M(() => !!window.__voCap); if (!cap) { console.log('NO CAPTURE'); console.log(errors); await b.close(); process.exit(1); }
  // the arena: Whiskling Cliff (r 7.8); two traps on its western half, 4.8 apart; the stage module chained to R13_VOICES (as R13_CTHU does)
  const A = await M(() => { const C = window.__voCap, G = C.arena, A = { cx: G.cx, cy: G.cy, r: 7.8, traps: [{ x: G.cx - 4.2, y: G.cy - 2.4 }, { x: G.cx - 4.2, y: G.cy + 2.4 }] };
    const mod = C.self.mod, V = window.R13_VOICES, u0 = mod.update, g0 = mod.drawGround, o0 = mod.drawOver; mod.update = function (dt) { const r = u0 ? u0.call(this, dt) : undefined; V.update(dt); return r; };
    mod.drawGround = function (c) { if (g0) g0.call(this, c); V.drawGround(c); }; mod.drawOver = function (c) { if (o0) o0.call(this, c); V.drawOver(c); };
    C.self.done = false;   // (Azathoth's place taken: no way out of the stage while we test on the cliff)
    const D = window.__pp.arc.game._dbg; D.g.zoomP = 0.62; D.me.x = A.cx - 6.2; D.me.y = A.cy + 0.2; window.__voDead = 0; window.__voArena = A; return A; });
  await run(0.3, [A.cx - 6.2, A.cy + 0.2]);
  res.mons0 = await M(() => window.__pp.arc.game._dbg.RIFT.goal());
  const began = await M(() => { const C = window.__voCap, A = window.__voArena; return window.R13_VOICES.begin(C.X, C.H, A, { onAllDead: () => { window.__voDead++; } }); });
  check('begin', began);
  const hold0 = [A.cx - 6.2, A.cy + 0.2];
  await run(1.2, hold0); let inf = await I(); console.log('start', JSON.stringify(inf));
  check('three spawned, linked', inf.voices.length === 3 && inf.voices.every(v => v.linked && v.st === 'fight') && inf.links.length === 3, inf.voices.map(v => v.kind + ':' + v.linked));
  check('not counted as stage monsters', await M(() => { const D = window.__pp.arc.game._dbg; return D.mons.filter(m => !m.dead && !m.boss && !m.optional).length === 0 && D.mons.filter(m => m.voice && !m.dead).length === 3; }));
  await snap('v01-three-voices');
  // every attack's warning (frozen in place, one at a time), then its strike
  await M(() => { window.R13_VOICES.test.noAI(true); window.R13_VOICES.test.freeze(true); const A = window.__voArena; window.R13_VOICES.test.put('reef', A.cx + 1.5, A.cy - 1.5); window.R13_VOICES.test.put('cant', A.cx + 3.5, A.cy + 2.5); window.R13_VOICES.test.put('rav', A.cx + 0.5, A.cy + 2.8); });
  const holdA = [A.cx - 2.5, A.cy + 0.5];
  for (const [k, a, w1] of [['reef', 'charge', 0.8], ['reef', 'slam', 0.7], ['cant', 'circles', 0.9], ['cant', 'beam', 0.7], ['rav', 'lunge', 0.4], ['rav', 'sweep', 0.4]]) {
    if (a === 'sweep' || a === 'slam') await M(([k]) => { const D = window.__pp.arc.game._dbg, v = window.R13_VOICES.S.voices.find(q => q.kind === k); D.me.x = v.m.x - 2.0; D.me.y = v.m.y + 0.3; }, [k]);
    const hp = a === 'sweep' || a === 'slam' ? await M(([k]) => { const v = window.R13_VOICES.S.voices.find(q => q.kind === k); return [v.m.x - 2.0, v.m.y + 0.3]; }, [k]) : holdA;
    await run(0.1, hp); const st = await M(([k, a]) => window.R13_VOICES.test.act(k, a), [k, a]); await run(w1, hp); await snap(`v1-${k}-${a}-tell`); await run(0.5, hp); if (a === 'beam' || a === 'circles' || a === 'sweep') await snap(`v1-${k}-${a}-hit`); await run(1.2, hp);
    if (!st) check('attack ' + a, false); }
  res.hits = (await I()).stat.inside; check('attacks land on the warned spot (the pet inside each when it strikes)', ['charge', 'slam', 'circle', 'beam', 'lunge', 'sweep'].every(k => res.hits[k] >= 1), res.hits);
  await M(() => { const A = window.__voArena; window.R13_VOICES.test.put('reef', A.cx + 1.5, A.cy - 1.5); window.R13_VOICES.test.put('cant', A.cx + 2.5, A.cy + 1.5); window.R13_VOICES.test.put('rav', A.cx + 0.5, A.cy + 3.0); });
  await run(0.4, holdA);
  // their own minds draw them in: the pet waiting at a trap's far edge, each voice in turn comes on until it stands in the circle
  await M(() => window.R13_VOICES.test.freeze(false));
  for (const [k, ti] of [['cant', 1], ['reef', 0], ['rav', 1]]) { const Tr = A.traps[ti], hold = [Tr.x - 1.9, Tr.y + (ti ? 0.3 : -0.3)];
    await M(([k]) => window.R13_VOICES.test.still(['reef', 'cant', 'rav'].filter(q => q !== k)), [k]);
    await M(([k, A]) => { for (const q of ['reef', 'cant', 'rav']) window.R13_VOICES.test.put(q, q === k ? A.cx + 3.5 : A.cx + 5.5, q === k ? A.cy : (q === 'reef' ? A.cy - 4.5 : A.cy + 4.5)); }, [k, A]);
    const trace = []; let got = null; for (let i = 0; i < 24 && got !== 'trapped'; i++) { await run(0.5, hold); trace.push(await M(([k, ti]) => { const S = window.R13_VOICES.S, T = S.traps[ti], v = S.voices.find(q => q.kind === k), me = S.me; return [+(v.m.x - T.x).toFixed(1), +(v.m.y - T.y).toFixed(1), +(me.x - T.x).toFixed(1), +(me.y - T.y).toFixed(1), v.st, v.act ? v.act.kind : '', T.cool.toFixed(1), !!T.held, +(Math.abs(me.vx) + Math.abs(me.vy)).toFixed(2), T.obj.ch.toFixed(2)]; }, [k, ti])); got = await M(([k, ti]) => { const S = window.R13_VOICES.S, T = S.traps[ti], v = S.voices.find(q => q.kind === k); return T.held === v ? 'trapped' : T.ready && Math.hypot(v.m.x - T.x, v.m.y - T.y) < window.R13_VOICES.TUNE.catchR ? 'in' : null; }, [k, ti]); }
    check(`its own moves bring the ${k} into a trap, the pet's stand closes it`, got === 'trapped', got === 'trapped' ? got : trace);
    await M(() => { for (let i = 0; i < 2; i++) window.R13_VOICES.test.release(i); for (const T of window.R13_VOICES.S.traps) T.cool = 0; }); }
  await M(() => { window.R13_VOICES.test.freeze(true); window.R13_VOICES.test.still([]); window.R13_VOICES.test.noAI(true); });
  await M(() => { const A = window.__voArena; window.R13_VOICES.test.put('reef', A.cx + 1.5, A.cy - 1.5); window.R13_VOICES.test.put('cant', A.cx + 2.5, A.cy + 1.5); window.R13_VOICES.test.put('rav', A.cx + 0.5, A.cy + 3.0); });
  await run(0.4, holdA);
  // the real contextual control: the Cantor in trap 1's circle, the pet standing in it still (the rift's channel) -> trapped
  const T1 = A.traps[1], T0 = A.traps[0];
  await M(([x, y]) => window.R13_VOICES.test.put('cant', x + 0.3, y - 0.2), [T1.x, T1.y]); await run(0.3, [T1.x - 0.4, T1.y + 0.3]);
  inf = await I(); check('trap ready when a voice stands in it', inf.traps[1].ready, inf.traps);
  await snap('v2-trap-ready');
  await run(1.3, [T1.x - 0.4, T1.y + 0.3]); inf = await I();
  check('the pet channel closes the trap on it', inf.traps[1].held === 'cant' && inf.voices.find(v => v.kind === 'cant').trap === 1, inf.traps);
  await run(0.8, [T1.x - 2.2, T1.y + 1.2]); await snap('v2-trap-closed');
  // trap 0 on the Reefbreaker (as the channel does); the Ravager pushed into trap 0's circle too: it stays free (each holds one)
  await M(() => window.R13_VOICES.test.trap(0, 'reef')); await M(([x, y]) => window.R13_VOICES.test.put('rav', x + 0.4, y + 0.3), [T0.x, T0.y]); await run(0.4, [T0.x + 2.5, T0.y - 1.4]);
  inf = await I(); check('a trap holds one target', inf.traps[0].held === 'reef' && inf.voices.find(v => v.kind === 'rav').trap === -1 && !inf.traps[0].ready, inf.traps);
  await M(() => window.R13_VOICES.test.put('rav', window.__voArena.cx + 1, window.__voArena.cy)); await run(0.3, [A.cx - 1.8, A.cy + 0.2]);
  // a linked death rebuilds: the Ravager (free, linked to both held) brought to nothing
  await M(() => window.R13_VOICES.test.kill('rav')); await run(0.3, [A.cx - 1.5, A.cy + 2.6]); inf = await I();
  check('linked death: shattered, not dead', inf.voices.find(v => v.kind === 'rav').st === 'broken' && !inf.voices.find(v => v.kind === 'rav').dead, inf.voices.find(v => v.kind === 'rav'));
  await run(1.8, [A.cx - 1.5, A.cy + 2.6]); await snap('v3-rebuilding');
  await run(3.4, [A.cx - 1.5, A.cy + 2.6]); inf = await I(); const rv = inf.voices.find(v => v.kind === 'rav');
  check('linked death: rebuilt at full health', rv.st === 'fight' && rv.own === rv.max, rv);
  // the third led out of reach: both links break (shown), it is isolated
  await M(() => { const A = window.__voArena; window.R13_VOICES.test.put('rav', A.cx + 2.2, A.cy); }); await run(0.3, [A.cx + 4, A.cy + 1.5]); await snap('v4-links-straining');
  await M(() => { const A = window.__voArena; window.R13_VOICES.test.put('rav', A.cx + 5.6, A.cy + 0.6); }); await run(0.25, [A.cx + 6, A.cy + 2.4]); await snap('v4-link-breaking');
  inf = await I(); const rv2 = inf.voices.find(v => v.kind === 'rav');
  check('led out of reach: the link breaks, isolated', !rv2.linked && rv2.iso && inf.stat.breaks >= 2 && inf.links.length === 1, { rv2, links: inf.links, breaks: inf.stat.breaks, link: inf.link });
  await run(0.6, [A.cx + 6, A.cy + 2.4]); await snap('v4-isolated');
  // an isolated kill is final
  await M(() => window.R13_VOICES.test.kill('rav')); await run(0.5, [A.cx + 6, A.cy + 2.4]); await snap('v5-isolated-kill');
  await run(6.0, [A.cx + 6, A.cy + 2.4]); inf = await I();
  check('isolated death is permanent', inf.voices.find(v => v.kind === 'rav').st === 'dead' && inf.stat.final === 1, inf.voices.find(v => v.kind === 'rav'));
  check('onAllDead not yet', await M(() => window.__voDead === 0));
  // the two held are still linked to each other: the trapped Reefbreaker killed in place rebuilds
  inf = await I(); check('the two held stay linked', inf.links.length === 1, inf.links);
  await M(() => window.R13_VOICES.test.kill('reef')); await run(0.3, [A.cx - 1.8, A.cy + 0.2]); inf = await I(); check('held and linked: it rebuilds', inf.voices.find(v => v.kind === 'reef').st === 'broken', inf.voices);
  await run(5.4, [A.cx - 1.8, A.cy + 0.2]); inf = await I(); check('rebuilt, still held', inf.voices.find(v => v.kind === 'reef').st === 'fight' && inf.traps[0].held === 'reef', inf.traps);
  // release the Cantor (the real channel: the pet stands in trap 1), draw it away from the Reefbreaker, kill it alone
  inf = await I(); const L1 = [inf.traps[1].lx, inf.traps[1].ly]; await run(1.3, [T1.x + 0.6, T1.y - 0.2]); inf = await I(); check('standing at a held trap (a melee fight) never releases it', inf.traps[1].held === 'cant', inf.traps);
  await run(1.3, L1); inf = await I(); check('release (the channel at its rune stone)', inf.traps[1].held === null && inf.voices.find(v => v.kind === 'cant').trap === -1, inf.traps);
  await snap('v6-released');
  // the pet leads the released Cantor away (its own moves follow): the last link breaks
  await M(() => { window.R13_VOICES.test.still(['reef']); window.R13_VOICES.test.freeze(false); });
  for (let i = 0; i < 16; i++) { await run(0.5, [A.cx + 5.5, A.cy + 3.4]); inf = await I(); if (!inf.links.length) break; }
  await M(() => { window.R13_VOICES.test.freeze(true); window.R13_VOICES.test.still([]); });
  check('separated: the last link breaks', inf.links.length === 0 && inf.voices.filter(v => v.st !== 'dead').every(v => !v.linked), inf.links);
  await M(() => window.R13_VOICES.test.kill('cant')); await run(0.6, [A.cx + 5.5, A.cy + 3.4]); inf = await I(); check('the Cantor dies for good', inf.voices.find(v => v.kind === 'cant').st === 'dead');
  await snap('v7-cantor-dead');
  // the Reefbreaker, alone in its trap: isolated, final; then every voice dead: onAllDead once, the traps cleared
  await M(() => window.R13_VOICES.test.kill('reef')); await run(0.4, [A.cx - 1.8, A.cy + 0.2]); await snap('v8-all-dead');
  inf = await I(); check('all dead: onAllDead exactly once', await M(() => window.__voDead === 1) && inf.allDead, { dead: await M(() => window.__voDead), allDead: inf.allDead });
  check('all dead: the traps cleared', inf.traps.every(T => T.gone && !T.held) && await M(() => !window.__pp.arc.game._dbg.RIFT.objs.some(o => o.kind === 'voTrap' || o.kind === 'voTrapF')), inf.traps);
  await run(2.5, [A.cx - 1.8, A.cy + 0.2]); check('onAllDead still once, over', await M(() => window.__voDead === 1 && !window.R13_VOICES.active()));
  // stop(): a retry clears everything (begun again mid-fight, a trap closed, then stopped)
  await M(() => { const C = window.__voCap; window.R13_VOICES.begin(C.X, C.H, window.__voArena, { onAllDead: () => { window.__voDead += 100; } }); window.R13_VOICES.test.trap(1, 'rav'); window.R13_VOICES.test.act('reef', 'charge'); });
  await run(0.5, [A.cx - 1.8, A.cy + 0.2]); await M(() => window.R13_VOICES.stop()); await run(0.3, [A.cx - 1.8, A.cy + 0.2]);
  const after = await M(() => { const D = window.__pp.arc.game._dbg; return { S: !!window.R13_VOICES.S, active: window.R13_VOICES.active(), voices: D.mons.filter(m => m.voice).length, objs: D.RIFT.objs.filter(o => /^vo/.test(o.kind || '')).length, dead: window.__voDead }; });
  check('stop() clears everything', !after.S && !after.active && after.voices === 0 && after.objs === 0 && after.dead === 1, after);
  // the 2D pictures (no GPU): a fresh encounter, one trapped
  await M(() => { const C = window.__voCap; window.__VO_GL0 = 1; window.R13_VOICES.begin(C.X, C.H, window.__voArena, {}); window.R13_VOICES.test.trap(0, 'reef'); window.R13_VOICES.test.freeze(true); const A = window.__voArena; window.R13_VOICES.test.put('cant', A.cx + 2, A.cy + 2); window.R13_VOICES.test.put('rav', A.cx + 1.5, A.cy - 1.5); });
  await run(1.0, [A.cx - 1.5, A.cy + 2.5]); await page.screenshot({ path: `${OUT}/v9-2d-fallback.png` }); console.log('snap v9-2d-fallback 2d');
  await M(() => window.R13_VOICES.stop());
  console.log('RESULT', JSON.stringify(res)); console.log('fails', fails.length, JSON.stringify(fails)); console.log('errors', JSON.stringify(errors.slice(0, 6)));
  await b.close(); process.exit(fails.length || errors.length ? 1 : 0);
})();
