// (R13 Sadness props) the twenty breakable glass sculptures and miniature buildings of The Rain That Remembers (20zzm7p R13_SAD_PROPS)
//   MODE=studio (default): a studio sheet of all twenty GPU models (on the concept sheet's cream and on the night floor), each with its
//     bake time, its picture's size and a check that nothing is cut at its edge; also the houses dark (their windows out) and the 2D
//     fallbacks (NOGL=1 or the flat sheet)
//   MODE=game: the Sadness stage: counts per kind, every kind present (>= 3 each), placement clear of the wells / platform / start /
//     bridges; normal blows (a shot through a body, a swing), an area and an ult, drops, the enemy counter unchanged, the walks
//     unchanged (no tile touched), revisit (broken stays broken, no second drop), frame time in a crowded view with several breaking
//     (before / after: __R13_SPROPS = 0), screenshots on the street, the lake's underside (the ceiling) and the wall, and breaking
// usage: HTML=<test page> [MODE=studio|game] [OUT=dir] [NOGL=1] [LOW=1] node tests/_r13-sad-props.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const MODE = process.env.MODE || 'studio', OUT = path.resolve(process.env.OUT || '/tmp/r13-sprops'); fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const VW = +(process.env.VW || (MODE === 'studio' ? 900 : 390)), VH = +(process.env.VH || (MODE === 'studio' ? 700 : 844));
  const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +(process.env.DPR || 1) });
  const T0 = Date.now(), lg = s => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s), errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /R13|PROPS|GLM|shader/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 900)); });
  await page.addInitScript(o => { window.__R13_GL = o.nogl ? 0 : 1; window.__R13_NOBUDGET = 1; }, { nogl: !!process.env.NOGL });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML));
  await page.waitForFunction(() => window.__pp, null, { timeout: 900000 }); await page.waitForTimeout(300);
  const M = (f, a) => page.evaluate(f, a);
  if (!await M(() => !!window.R13_SAD_PROPS)) { lg('no R13_SAD_PROPS ' + JSON.stringify(errors.slice(0, 4))); await browser.close(); process.exit(1); }
  const save = (n, url) => fs.writeFileSync(path.join(OUT, n), Buffer.from(url.split(',')[1], 'base64'));

  if (MODE === 'studio') {
    if (!process.env.NOGL) { const ok = await M(async () => { for (let k = 0; k < 300; k++) { try { if (window.R13_SAD_PROPS.stats.glOn) return true; } catch (e) { /* (compiling) */ } await new Promise(r => setTimeout(r, 2000)); } return false; }); lg('GL ready ' + ok); }
    const PX = +(process.env.PX || 120);
    for (const [bg, nm, dark] of [['#F2E8DA', 'studio-cream.png', false], ['#3A4256', 'studio-night.png', false], ['#3A4256', 'studio-houses-dark.png', true]]) {
      const r = await M(async ([PX, bg, dark]) => { const S = window.R13_SAD_PROPS, TY = S.TYPES.filter(T => !dark || T.cls === 'house'), NC = dark ? 4 : 5, CW = Math.round(PX * 2.3), CH = Math.round(PX * 2.0), W = CW * NC, H = (CH + 22) * Math.ceil(TY.length / NC), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
        c.fillStyle = bg; c.fillRect(0, 0, W, H); c.font = 'bold 13px sans-serif'; const info = [];
        TY.forEach((T, i) => { const x = (i % NC) * CW, y = Math.floor(i / NC) * (CH + 22), r = S.timeBake(T.id, PX, dark), p = r.p; let cut = 0;
          if (p) { const g = p.cv.getContext('2d'), w = p.cv.width, h = p.cv.height; for (const d of [g.getImageData(0, 0, w, 1), g.getImageData(0, h - 1, w, 1), g.getImageData(0, 0, 1, h), g.getImageData(w - 1, 0, 1, h)]) for (let q = 3; q < d.data.length; q += 4) cut = Math.max(cut, d.data[q]);
            const k = Math.min(1, (CW - 10) / w, (CH - 6) / h); c.drawImage(p.cv, x + CW / 2 - p.ax * k, y + 22 + CH - 8 - (h - p.ay) * k - p.ay * k, w * k, h * k); }
          c.fillStyle = bg === '#F2E8DA' ? '#2A2A3A' : '#FFFFFF'; c.fillText((i + 1) + ' ' + T.id + (r.gl ? '' : ' (2D)'), x + 6, y + 16); info.push(T.id + ':' + r.ms + 'ms ' + r.w + 'x' + r.h + (cut > 8 ? ' CUT' + cut : '')); });
        return { url: cv.toDataURL('image/png'), info }; }, [PX, bg, dark]);
      save(nm, r.url); lg(nm + ' ' + r.info.join(' | ')); }
    lg('meshes ' + JSON.stringify(await M(() => Object.keys(R13_SAD_PROPS.DEF).map(k => { const G = R13_SAD_PROPS.DEF[k].G; return k.slice(3) + ':' + (G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0) + 't/' + Math.round(G.meshMs) + 'ms'; }).join(' '))));
    // the 2D fallbacks
    const r2 = await M(([PX]) => { const S = window.R13_SAD_PROPS, TY = S.TYPES, NC = 5, CW = Math.round(PX * 2.3), CH = Math.round(PX * 2.0), W = CW * NC, H = (CH + 22) * 4, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.fillStyle = '#3A4256'; c.fillRect(0, 0, W, H); c.font = 'bold 13px sans-serif';
      const sv = window.__R13_GL; window.__R13_GL = 0; TY.forEach((T, i) => { const x = (i % NC) * CW, y = Math.floor(i / NC) * (CH + 22), p = S.bake('sp_' + T.id, PX, false); if (p) { const k = Math.min(1, (CW - 10) / p.cv.width, (CH - 6) / p.cv.height); c.drawImage(p.cv, x + CW / 2 - p.ax * k, y + 22 + CH - 8 - p.cv.height * k, p.cv.width * k, p.cv.height * k); } c.fillStyle = '#FFF'; c.fillText((i + 1) + ' ' + T.id + ' 2D', x + 6, y + 16); }); window.__R13_GL = sv;
      return { url: cv.toDataURL('image/png') }; }, [PX]);
    save('studio-flat.png', r2.url);
    lg('errors ' + JSON.stringify(errors.slice(0, 8))); await browser.close(); process.exit(errors.length ? 1 : 0);
  }

  // ======================= the game =======================
  await M(low => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours', 'choir', 'threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; }, !!process.env.LOW);
  await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 3; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 3); });
  for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { lg('ERR ' + JSON.stringify(errors.slice(0, 4))); await browser.close(); process.exit(1); } await page.waitForTimeout(1000); }
  lg('loaded'); await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) m.frozen = 1e9; if (D.explored) D.explored.fill(1); if (D.revealAll) D.revealAll(); });
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 8000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  const snap = async n => { await page.screenshot({ path: path.join(OUT, n + '.png'), timeout: 0 }); };
  const facts = await M(() => { const S = window.R13_SAD_PROPS, L = S.live, D = window.__pp.arc.game._dbg, st = S.stats; const by = {}; for (const P of L.list) by[P.T.id] = (by[P.T.id] || 0) + 1;
    const marks = D.M.marks, pads = ['a', 'b', 'c', 'd'].map(k => (marks[k] || [])[0]).filter(Boolean); let nearPad = 0, onPlat = 0, nearStart = 9e9, onBridge = 0, offFloor = 0;
    for (const P of L.list) { if (pads.some(p => Math.hypot(p.x - P.fx, p.y - P.fy) < 2.6)) nearPad++; if (P.fx > 6 && P.fx < 22 && P.fy > 24 && P.fy < 38) onPlat++; nearStart = Math.min(nearStart, Math.hypot(P.fx - 10.5, P.fy - 57.5)); const t = D.M.G[Math.floor(P.fy) * D.M.MW + Math.floor(P.fx)]; if (t === 5) onBridge++; if (t !== 1) offFloor++; }
    const surf = { floor: 0, ceiling: 0, wall: 0 }; for (const P of L.list) { const q = Math.round(P.a / (Math.PI / 2)); if (q === 0) surf.floor++; else if (q === 2) surf.ceiling++; else surf.wall++; }
    return { n: L.list.length, kinds: Object.keys(by).length, by, min: Math.min(...Object.values(by)), surf, nearPad, onPlat, nearStart: +nearStart.toFixed(1), onBridge, offFloor, extras: D.RES ? D.RES.extra.length : -1, bodies: D.RES ? D.RES.bodies.length : -1, total: D.g.total, walk: D.M.G.reduce((a, t) => a + (t === 1 || t === 5 ? 1 : 0), 0) }; });
  lg('placed ' + JSON.stringify(facts));
  const tiles0 = await M(() => Array.from(window.__pp.arc.game._dbg.M.G).join(''));
  // the views: on the street (near the start), the lake's underside, the wall, the tower's terraces
  const at = async (x, y, n, secs, zoom) => { await M(([x, y, z]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; D.g.zoomP = z || 1; D.g.zoomT = z ? 99 : 0; }, [x, y, zoom || 0]); await run(secs || 1.6); await snap(n); };
  const near = (q, x, y) => M(([q, x, y]) => { const L = window.R13_SAD_PROPS.live; let b = null, bd = 1e9; for (const P of L.list) { if (Math.round(P.a / (Math.PI / 2)) !== q || P.e.broken) continue; const d = Math.hypot(P.fx - x, P.fy - y); if (d < bd) { bd = d; b = P; } } return b ? { x: b.fx, y: b.fy, id: b.T.id, i: b.i } : null; }, [q, x, y]);
  const views = [['street', 0, 14, 54], ['roofs', 0, 38, 42], ['terraces', 0, 62, 30], ['ceiling', 2, 14, 8], ['wall', 1, 36, 8]];
  for (const [n, q, x, y] of views) { const P = await near(q, x, y); if (!P) { lg('no prop for ' + n); continue; } const u = q === 2 ? [0, 1] : q === 1 ? [1, 0] : [0, -1]; await at(P.x - u[0] * 0.2 + (q === 1 ? 0 : 0.6), P.y - u[1] * 0.2 + (q === 2 ? -1.2 : q === 0 ? 1.4 : 0), n, 2.2);
    lg(n + ' ' + JSON.stringify(await M(() => { const D = window.__pp.arc.game._dbg; return { roll: +D.g.roll.a.toFixed(2), x: +D.me.x.toFixed(1), y: +D.me.y.toFixed(1) }; })) + ' ' + P.id); }
  // ---- hits: a pet shot through a body, a swing, an area, an ult (through the engine's own entry points) ----
  const hitRes = await M(() => { const D = window.__pp.arc.game._dbg, RES = D.RES, L = window.R13_SAD_PROPS.live, coins0 = (D.picks || []).length, out = {};
    const fresh = q => L.list.find(P => !P.e.broken && Math.round(P.a / (Math.PI / 2)) === q && !P.__t && (P.__t = 1));
    // a shot crossing the body (the engine's shotAt -> bodyHit)
    { const P = fresh(0), e = P.e, hp = e.hp; const b = { x: e.x, y: e.y - 0.3, r: 0.15, life: 1, dmg: 10, src: 'basic', el: null }; RES.shotAt(b); out.shot = { id: P.T.id, hp0: hp, hp: e.hp, stopped: b.life === 0 }; }
    { const P = fresh(2), e = P.e, hp = e.hp; const b = { x: e.x, y: e.y - 0.3, r: 0.15, life: 1, dmg: 10, src: 'basic', el: null }; RES.shotAt(b); out.shotCeil = { id: P.T.id, hp0: hp, hp: e.hp }; }
    { const P = fresh(1), e = P.e, hp = e.hp; const b = { x: e.x, y: e.y - 0.3, r: 0.15, life: 1, dmg: 10, src: 'basic', el: null }; RES.shotAt(b); out.shotWall = { id: P.T.id, hp0: hp, hp: e.hp }; }
    // a swing (arcHit) facing it
    { const P = fresh(0), e = P.e, hp = e.hp; const k = RES.arcHit(e.x, e.y + 0.2, 1.4, -Math.PI / 2, 1.2, null, 1); out.swing = { id: P.T.id, hp0: hp, hp: e.hp, k }; }
    // an area (areaHit), an ult area (3 blows)
    { const P = fresh(0), e = P.e, hp = e.hp; RES.areaHit(e.x, e.y - 0.3, 1.2, 50, { el: 'fire' }); out.area = { id: P.T.id, hp0: hp, hp: e.hp }; }
    { const P = fresh(0), e = P.e; RES.areaHit(e.x, e.y - 0.3, 1.2, 50, { el: 'fire', src: 'ult' }); out.ult = { id: P.T.id, broken: e.broken }; }
    out.coinsPicks = [coins0, (D.picks || []).length]; return out; });
  lg('hits ' + JSON.stringify(hitRes));
  // ---- the pet's own Ultimate and Strong next to a few pieces (the real attacks, whatever kit the pet has) ----
  for (const how of ['useUlt', 'useStrong']) { const r = await M(async how => { const D = window.__pp.arc.game._dbg, L = window.R13_SAD_PROPS.live;
      const P = L.list.find(P => !P.e.broken && Math.round(P.a / (Math.PI / 2)) === 0 && !P.__t && L.list.filter(Q => !Q.e.broken && Math.hypot(Q.fx - P.fx, Q.fy - P.fy) < 3.2).length >= 2); if (!P) return null; P.__t = 1;
      D.me.x = P.fx; D.me.y = P.fy + 0.9; D.me.vx = D.me.vy = 0; D.me.mp = 9999; const foe = D.mons.find(m => !m.dead && !m.boss); if (foe) { foe.x = P.fx + 0.6; foe.y = P.fy - 0.2; foe.frozen = 1e9; }   // (a foe beside the pieces, so the attack has a target)
      for (let i = 0; i < 20; i++) await new Promise(r => requestAnimationFrame(r));
      const near = L.list.filter(Q => !Q.e.broken && Math.hypot(Q.fx - P.fx, Q.fy - P.fy) < 3.2), hp0 = near.map(Q => Q.T.id + ':' + Q.e.hp); D[how](); for (let i = 0; i < 160; i++) { await new Promise(r => requestAnimationFrame(r)); D.me.mp = 9999; }
      return { at: P.T.id, near: hp0, after: near.map(Q => Q.T.id + ':' + (Q.e.broken ? 'broken' : Q.e.hp)) }; }, how); lg(how + ' ' + JSON.stringify(r)); }
  // ---- break one of every kind (repeated blows), count drops; the enemy counter and the tiles unchanged ----
  const left0 = await M(() => window.__pp.arc.game._dbg.mons.filter(m => !m.dead).length + (window.__pp.arc.game._dbg.g.reserve || []).length), goal0 = await M(() => window.__pp.arc.game._dbg.RIFT.goal());
  const brk = await M(async () => { const D = window.__pp.arc.game._dbg, RES = D.RES, L = window.R13_SAD_PROPS.live, done = {}, p0 = (D.picks || []).length;
    for (const P of L.list) { if (done[P.T.id] || P.e.broken) continue; done[P.T.id] = 1; let n = 0; while (!P.e.broken && n++ < 9) RES.hitProp(P.e, null, 1); }
    return { kinds: Object.keys(done).length, broken: L.list.filter(P => P.e.broken).length, drops: (D.picks || []).length - p0, stats: (({ hits, breaks, frags, fragPeak }) => ({ hits, breaks, frags, fragPeak }))(window.R13_SAD_PROPS.stats) }; });
  lg('broke ' + JSON.stringify(brk)); await run(0.5);
  const left1 = await M(() => window.__pp.arc.game._dbg.mons.filter(m => !m.dead).length + (window.__pp.arc.game._dbg.g.reserve || []).length);
  const tiles1 = await M(() => Array.from(window.__pp.arc.game._dbg.M.G).join(''));
  lg('enemies ' + left0 + ' -> ' + left1 + ' (unchanged: ' + (left0 === left1) + '), tiles unchanged: ' + (tiles0 === tiles1) + ', goal: ' + JSON.stringify(goal0) + ' -> ' + JSON.stringify(await M(() => window.__pp.arc.game._dbg.RIFT.goal())));
  // ---- revisit: away and back, broken stays broken, hitting again does nothing, no drop ----
  const rv = await M(async () => { const D = window.__pp.arc.game._dbg, RES = D.RES, L = window.R13_SAD_PROPS.live, P = L.list.find(P => P.e.broken); const hx = P.fx, hy = P.fy; D.me.x = 60; D.me.y = 31; for (let i = 0; i < 30; i++) await new Promise(r => requestAnimationFrame(r)); D.me.x = hx; D.me.y = hy + 1; for (let i = 0; i < 30; i++) await new Promise(r => requestAnimationFrame(r));
    const p0 = (D.picks || []).length, r = RES.hitProp(P.e, null, 1); RES.areaHit(P.e.x, P.e.y, 1.5, 50, {}); return { broken: P.e.broken, hitAgain: r, drops: (D.picks || []).length - p0, live: P.live }; });
  lg('revisit ' + JSON.stringify(rv));
  // ---- breaking, seen: a crowded view, several break at once (screenshots mid-break) and the frame time before / after ----
  const crowd = await M(() => { const L = window.R13_SAD_PROPS.live; let best = null, bn = -1; for (const P of L.list) { if (P.e.broken) continue; const n = L.list.filter(Q => !Q.e.broken && Math.hypot(Q.fx - P.fx, Q.fy - P.fy) < 5).length; if (n > bn) { bn = n; best = P; } } return best ? { x: best.fx, y: best.fy, n: bn } : null; });
  lg('crowd ' + JSON.stringify(crowd));
  if (crowd) { await at(crowd.x, crowd.y + 1, 'crowd-before', 1.5);
    const perf = () => M(async () => { const ts = [], S = window.R13_SAD_PROPS, d0 = S.stats.drawMs; let last = performance.now(); for (let i = 0; i < 50; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } ts.sort((a, b) => a - b); return { med: +ts[25].toFixed(1), p90: +ts[45].toFixed(1), propsMsPerFrame: +((S.stats.drawMs - d0) / 50).toFixed(2), frags: S.stats.fragsOn }; });
    const pOn = await perf();
    await M(([x, y]) => { const D = window.__pp.arc.game._dbg, RES = D.RES, L = window.R13_SAD_PROPS.live; for (const P of L.list) if (!P.e.broken && Math.hypot(P.fx - x, P.fy - y) < 5) RES.hitProp(P.e, null, 9); }, [crowd.x, crowd.y]);
    const perfB = () => M(async () => { const S = window.R13_SAD_PROPS, d0 = S.stats.drawMs, ts = []; let last = performance.now(), n = 0; while (S.stats.fragsOn > 0 && n < 60) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; n++; } ts.sort((a, b) => a - b); return { frames: n, med: n ? +ts[n >> 1].toFixed(1) : 0, propsMsPerFrame: n ? +((S.stats.drawMs - d0) / n).toFixed(2) : 0, breakMsEach: +(S.stats.breakMs / Math.max(1, S.stats.breaks)).toFixed(2), fragPeak: S.stats.fragPeak }; });
    await new Promise(r => setTimeout(r, 30)); await snap('crowd-breaking-a'); const pBreak = await perfB(); await snap('crowd-breaking-b'); await run(2.0); await snap('crowd-after');
    await M(() => { window.__R13_SPROPS = 0; }); await run(0.3); const pOff = await perf(); await M(() => { window.__R13_SPROPS = 1; });
    lg('frame ms (swiftshader) props on ' + JSON.stringify(pOn) + ' breaking ' + JSON.stringify(pBreak) + ' off ' + JSON.stringify(pOff)); }
  // ---- one break seen on the ceiling and on the wall ----
  for (const [n, q, x, y] of [['ceiling-break', 2, 18, 10], ['wall-break', 1, 34, 6]]) { const P = await near(q, x, y); if (!P) continue; const u = q === 2 ? [0, 1] : [1, 0]; await at(P.x + (q === 2 ? 0.5 : -0.3), P.y + (q === 2 ? -1.1 : 0.6), n + '-0', 1.8);
    await M(i => { const D = window.__pp.arc.game._dbg, L = window.R13_SAD_PROPS.live; D.RES.hitProp(L.list[i].e, null, 9); }, P.i); await run(0.25); await snap(n + '-1'); }
  lg('stats ' + JSON.stringify(await M(() => { const s = window.R13_SAD_PROPS.stats; return { placed: s.placed, gl: s.gl, flat: s.flat, pics: s.pics, bakeMs: Math.round(s.bakeMs), cuts: s.cuts, log: s.log.slice(0, 30) }; })));
  lg('errors ' + errors.length + ' ' + JSON.stringify(errors.slice(0, 8))); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
