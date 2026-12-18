// (R13 Love props) Evermore's twenty breakable props: a studio sheet of the twenty models, then in game: every type on the map (counts),
// normal / area / swing hits, drops, the stump on a revisit, the enemy counter and every tile untouched, frame time in a crowded view
// with several breaking at once, screenshots on the root (floor), the fern shelf (ceiling) and the trunk (wall).
// usage: HTML=<test page> OUT=<dir> node tests/_r13-love-props.js     (NOGL=1 the 2D pictures; LOW=1 lowFx; NOSTUDIO=1 skip the sheet; SPX=px per tile on the sheet)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13lp'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const VW = +(process.env.VW || 390), VH = +(process.env.VH || 844);
  const page = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +(process.env.DPR || 1), reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/LOVE_PROPS|GLM|shader|compile/i.test(t)) { console.log('console', t.slice(0, 400)); if (/LOVE_PROPS/.test(t)) errors.push(t.slice(0, 300)); } } });
  await page.addInitScript(o => { window.__R13_GL = o.nogl ? 0 : 1; window.__R13_NOBUDGET = 1; }, { nogl: !!process.env.NOGL });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  const T0 = Date.now(), lg = s => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s);
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  if (!await M(() => !!window.R13_LOVE_PROPS)) { console.log('no R13_LOVE_PROPS', errors); await b.close(); process.exit(1); }
  // ---- the studio sheet: the twenty pictures at their true relative sizes on the root floor's colour ----
  if (!process.env.NOSTUDIO) {
    const r = await M(async ([spx, flat]) => { const LP = window.R13_LOVE_PROPS, T = LP.TYPES, NC = 5, cw = Math.round(spx * 2.3), ch = Math.round(spx * 2.7), W = cw * NC + 20, H = (ch + 22) * Math.ceil(T.length / NC) + 10, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      c.fillStyle = '#5E4A34'; c.fillRect(0, 0, W, H); c.font = 'bold 12px sans-serif'; const out = [];
      for (let i = 0; i < T.length; i++) { const t = T[i]; let url = null, tries = 0; const t0 = performance.now(); while (!url && tries++ < 30) { url = LP.picURL(t.id, spx, flat); if (!url) await new Promise(q => setTimeout(q, 1500)); }
        const ms = Math.round(performance.now() - t0); const img = new Image(); if (url) { img.src = url; await img.decode(); }
        const cx = 10 + cw * (i % NC), cy = 22 + (ch + 22) * Math.floor(i / NC), hang = t.mode === 'hang';
        c.fillStyle = hang ? '#173A3A' : t.mode === 'water' ? '#1F8A8C' : '#57452F'; c.fillRect(cx + 2, cy, cw - 4, ch);
        const p = LP.DEF[t.id] && url ? img : null; if (p) { const sc = Math.min(1, (cw - 8) / img.width, (ch - 6) / img.height); const w = img.width * sc, h = img.height * sc; c.drawImage(img, cx + (cw - w) / 2, hang ? cy + 4 : cy + ch - h - 4, w, h); }
        c.fillStyle = '#FFFFFF'; c.fillText((i + 1) + ' ' + t.name, cx + 4, cy - 6); out.push(t.id + ':' + (url ? img.width + 'x' + img.height : 'none') + ':' + ms + 'ms'); }
      return { url: cv.toDataURL('image/png'), out, tris: LP.tris(), st: LP.stats }; }, [+(process.env.SPX || 90), !!process.env.NOGL]);
    fs.writeFileSync(`${OUT}/studio-love-props.png`, Buffer.from(r.url.split(',')[1], 'base64'));
    lg('studio ' + r.out.join(' ')); lg('tris ' + JSON.stringify(r.tris)); lg('pics gl ' + r.st.gl + ' flat ' + r.st.flat + ' bakeMs ' + Math.round(r.st.bakeMs));
    if (process.env.STUDIO_ONLY) { console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length ? 1 : 0); }
  }
  lg('earlier floors (props + pots per 100 walkable tiles) ' + JSON.stringify(await M(() => window.R13_LOVE_PROPS.floorDensity([3, 8, 14, 23, 31, 47, 66, 88]))));
  // ---- into Evermore ----
  await M(low => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; }, !!process.env.LOW);
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 8000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 2; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 2); });
  for (let k = 0; k < 1500; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
  lg('loaded; pictures ' + JSON.stringify(await M(() => { const s = window.R13_LOVE_PROPS.stats; return { picN: s.picN, gl: s.gl, flat: s.flat }; })));
  await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) m.frozen = 1e9; if (D.explored) D.explored.fill(1); });
  // ---- every type on the map ----
  const inv = await M(() => { const LP = window.R13_LOVE_PROPS, L = LP.live, D = window.__pp.arc.game._dbg; if (!L) return null; const by = {}, surf = { floor: 0, ceiling: 0, wall: 0, slope: 0 }, modes = {};
    for (const P of L.list) { by[P.t.id] = (by[P.t.id] || 0) + 1; const a = ((P.ang % 6.283) + 6.283) % 6.283; if (a < 0.05 || a > 6.23) surf.floor++; else if (Math.abs(a - Math.PI) < 0.05) surf.ceiling++; else if (Math.abs(a - Math.PI / 2) < 0.05) surf.wall++; else surf.slope++; modes[P.md] = (modes[P.md] || 0) + 1; }
    const s = LP.stats; return { per100: +(L.list.length / s.walk * 100).toFixed(1), n: L.list.length, types: Object.keys(by).length, by, surf, modes, tags: s.tags, walk: s.walk, cands: s.cands, extras: D.RES.extra.filter(e => e.lp).length, bodies: D.RES.bodies.filter(e => e.lp).length, total: D.g.total, left: D.mons.filter(m => !m.dead && !m.boss).length + ((D.g.reserve || []).length) }; });
  lg('inventory ' + JSON.stringify(inv));
  if (!inv || inv.types !== 20) errors.push('not all 20 types placed: ' + (inv && inv.types));
  const G0 = await M(() => Array.from(window.__pp.arc.game._dbg.M.G).join(''));
  // ---- screenshots: the root near the start, the fern shelf (the ceiling), the trunk (the wall) ----
  const go = async (x, y, z) => { await M(([x, y, z]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; D.g.zoomP = z || 1; D.g.zoomT = z ? 99 : 0; }, [x, y, z || 0]); await run(1.6); };
  const near = (sx, sy, cond) => M(([sx, sy, cond]) => { const L = window.R13_LOVE_PROPS.live; let best = null, bd = 1e9; for (const P of L.list) { if (P.e.broken) continue; const a = ((P.ang % 6.283) + 6.283) % 6.283; if (cond === 'floor' && !(a < 0.05 || a > 6.23)) continue; if (cond === 'ceiling' && Math.abs(a - Math.PI) > 0.05) continue; if (cond === 'wall' && Math.abs(a - Math.PI / 2) > 0.05) continue; const d = Math.hypot(P.x - sx, P.y - sy); if (d < bd) { bd = d; best = P; } } return best ? { x: P_x(best), y: best.y, tx: best.tx + 0.5, ty: best.ty + 0.5, id: best.t.id, i: L.list.indexOf(best) } : null; function P_x(P) { return P.x; } }, [sx, sy, cond]);
  const views = [['root', 13, 54, 'floor'], ['ring', 26, 34, 'floor'], ['shelf', 15, 9, 'ceiling'], ['bough', 56, 10, 'ceiling'], ['trunk', 6.5, 22, 'wall']];
  for (const [n, x, y, cond] of views) { const P = await near(x, y, cond); if (!P) { lg('no prop for ' + n); continue; } await go(P.tx, P.ty); await snap('view-' + n); lg('view ' + n + ' at ' + JSON.stringify(P) + ' roll ' + (await M(() => window.__pp.arc.game._dbg.g.roll.a.toFixed(2)))); }
  // ---- hits: a shot through its body (normal), an area (strong), a swing; the breaks ----
  const before = await M(() => { const D = window.__pp.arc.game._dbg; return { total: D.g.total, left: D.mons.filter(m => !m.dead && !m.boss).length + ((D.g.reserve || []).length), goal: D.RIFT && D.RIFT.goal ? D.RIFT.goal() : '' }; });
  const hitRes = await M(() => { const D = window.__pp.arc.game._dbg, R = D.RES, L = window.R13_LOVE_PROPS.live, out = { shot: 0, area: 0, swing: 0, coinsBefore: D.picks.filter(p => p.kind === 'coin').length };
    const pool = L.list.filter(P => !P.e.broken); const pick = n => pool.splice(0, n);
    for (const P of pick(8)) { const e = P.e; for (let k = 0; k < 6 && !e.broken; k++) { const b = { x: e.x, y: e.y - 0.3, r: 0.12, el: 'fire', dmg: 10, life: 1, src: 'normal' }; R.shotAt(b); } if (e.broken) out.shot++; }
    for (const P of pick(8)) { const e = P.e; for (let k = 0; k < 4 && !e.broken; k++) R.areaHit(e.x, e.y - 0.3, 1.0, 10, { el: 'leaf', src: 'strong' }); if (e.broken) out.area++; }
    for (const P of pick(6)) { const e = P.e; for (let k = 0; k < 6 && !e.broken; k++) R.arcHit(e.x, e.y + 0.6, 1.4, -Math.PI / 2, 1.2, 'gold', 1); if (e.broken) out.swing++; }
    out.broken = L.list.filter(P => P.e.broken).length; return out; });
  await run(1.0);
  const after = await M(() => { const D = window.__pp.arc.game._dbg, L = window.R13_LOVE_PROPS.live; return { coins: D.picks.filter(p => p.kind === 'coin').length, total: D.g.total, left: D.mons.filter(m => !m.dead && !m.boss).length + ((D.g.reserve || []).length), stats: (s => ({ breaks: s.breaks, hits: s.hits, frags: s.frags, fragPeak: s.fragPeak, fragLive: s.fragLive }))(window.R13_LOVE_PROPS.stats) }; });
  lg('hits ' + JSON.stringify(hitRes) + ' after ' + JSON.stringify(after));
  if (hitRes.shot < 6 || hitRes.area < 6 || hitRes.swing < 4) errors.push('hits did not break: ' + JSON.stringify(hitRes));
  after.goal = await M(() => { const D = window.__pp.arc.game._dbg; return D.RIFT && D.RIFT.goal ? D.RIFT.goal() : ''; }); lg('counter ' + JSON.stringify([before, { total: after.total, left: after.left, goal: after.goal }]));
  if (after.total !== before.total || after.left !== before.left || after.goal !== before.goal) errors.push('the enemy counter moved: ' + JSON.stringify([before, after.total, after.left, after.goal]));
  const G1 = await M(() => Array.from(window.__pp.arc.game._dbg.M.G).join('')); if (G0 !== G1) errors.push('tiles changed by breaking props');
  // ---- break one of each kind in view, screenshots mid-burst (root, shelf, trunk) ----
  for (const [n, x, y, cond] of [['root', 13, 54, 'floor'], ['shelf', 15, 9, 'ceiling'], ['trunk', 6.5, 22, 'wall']]) { const P = await near(x, y, cond); if (!P) continue; await go(P.tx, P.ty);
    await M(i => { const D = window.__pp.arc.game._dbg, L = window.R13_LOVE_PROPS.live, Q = L.list[i]; let n = 0; for (const P of L.list) { if (P.e.broken || Math.hypot(P.x - Q.x, P.y - Q.y) > 6 || n >= 3) continue; n++; for (let k = 0; k < 6 && !P.e.broken; k++) D.RES.hitProp(P.e, 'fire', 1); } }, P.i);
    await run(0.22); await snap('break-' + n); await run(1.6); await snap('after-' + n); }
  // ---- revisit: walk away and back: still broken, still its stump, never registered twice ----
  const rv = await M(() => { const L = window.R13_LOVE_PROPS.live; const br = L.list.filter(P => P.e.broken).map(P => L.list.indexOf(P)); return br; });
  await go(60, 39); await go(13, 54);
  const rv2 = await M(br => { const D = window.__pp.arc.game._dbg, L = window.R13_LOVE_PROPS.live; return { still: br.every(i => L.list[i].e.broken), extras: D.RES.extra.filter(e => e.lp).length }; }, rv);
  lg('revisit ' + JSON.stringify({ broken: rv.length, ...rv2 })); if (!rv2.still || rv2.extras !== inv.extras) errors.push('revisit: ' + JSON.stringify(rv2));
  await snap('revisit-root');
  // ---- frame time: a crowded view (the most props in one view), idle, then with six breaking at once ----
  const crowd = await M(() => { const L = window.R13_LOVE_PROPS.live; let best = null, bn = 0; for (const P of L.list) { if (P.e.broken) continue; const n = L.list.filter(Q => !Q.e.broken && Math.abs(Q.x - P.x) < 4.5 && Math.abs(Q.y - P.y) < 8).length; if (n > bn) { bn = n; best = P; } } return best ? { x: best.tx + 0.5, y: best.ty + 0.5, n: bn } : null; });
  await go(crowd.x, crowd.y); await snap('crowd');
  const perf = (brk) => M(async brk => { const D = window.__pp.arc.game._dbg, L = window.R13_LOVE_PROPS.live; let dt = 0; const wrap = []; for (const P of L.list) { const d0 = P.o.draw; P.o.draw = function () { const t = performance.now(); const r = d0.apply(this, arguments); dt += performance.now() - t; return r; }; wrap.push([P, d0]); }
    if (brk) { let n = 0; for (const P of L.list) { if (P.e.broken || !P.vis || n >= 6) continue; n++; for (let k = 0; k < 6 && !P.e.broken; k++) D.RES.hitProp(P.e, 'fire', 1); } }
    const ts = []; let last = performance.now(); for (let i = 0; i < 40; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; }
    for (const [P, d0] of wrap) P.o.draw = d0; ts.sort((a, b) => a - b); return { med: +ts[20].toFixed(1), p90: +ts[36].toFixed(1), propsDraw: +(dt / 40).toFixed(2), vis: window.R13_LOVE_PROPS.stats.vis, frags: window.R13_LOVE_PROPS.stats.fragLive }; }, brk);
  lg('crowd ' + JSON.stringify(crowd)); lg('perf idle ' + JSON.stringify(await perf(false))); lg('perf breaking ' + JSON.stringify(await perf(true)));
  await M(() => { const L = window.R13_LOVE_PROPS.live, objs = L.objs; for (const P of L.list) { const i = objs.indexOf(P.o); if (i >= 0) objs.splice(i, 1); P.inObjs = false; } L.__hold = L.list; L.list = []; });
  lg('perf without props ' + JSON.stringify(await M(async () => { const ts = []; let last = performance.now(); for (let i = 0; i < 40; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } ts.sort((a, b) => a - b); return { med: +ts[20].toFixed(1), p90: +ts[36].toFixed(1) }; })));
  await M(() => { const L = window.R13_LOVE_PROPS.live; L.list = L.__hold; });
  lg('stats ' + JSON.stringify(await M(() => { const s = window.R13_LOVE_PROPS.stats; return { placed: s.placed, picN: s.picN, gl: s.gl, flat: s.flat, bakeMs: Math.round(s.bakeMs), breaks: s.breaks, frags: s.frags, fragPeak: s.fragPeak, err: s.err, log: s.log.slice(0, 24) }; })));
  await M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await page.waitForTimeout(500);
  lg('after close ' + JSON.stringify(await M(() => { const s = window.R13_LOVE_PROPS.stats; return { live: s.live, picN: s.picN, released: s.released }; })));
  console.log('errors', errors.length, errors.slice(0, 8)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
