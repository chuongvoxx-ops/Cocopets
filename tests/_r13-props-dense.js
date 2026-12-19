// (R13 PD) Rift 13 · breakable prop density (docs/RIFT13-BRIEF-3.md section 2), in each door's dungeon (Fear 1, Love 2, Sadness 3):
//   census:  every stage still holds all 20 kinds; the rim props as before (Fear 80, Love 58, Sadness 71) plus the new clusters
//            (2..5 each, mixed kinds, varied scale); the new total about twice the old
//   clear:   no cluster prop within 3.4 tiles of a well's pad (its approach and landing) or 3 of the start, every cluster prop a full tile
//            in from any edge or change of surface (never on a narrow way: the dodge lanes), its centre on a broad floor
//   packs:   clusters sit near the brood's packs (their centres at the stage's start): most within 4 tiles
//   fight:   the pet put by a cluster near a pack, the pack woken; normal attacks AIMED AT THE MONSTERS (taps on them, the real tap path)
//            for a few seconds: several props break on the way; the 200-counter moves only with monster deaths
//   cost:    the same crowded view, a fight on, with several props breaking at once: frame time and the props' own ms per frame, with the
//            clusters (default) and without (window.__R13_PROPS_MORE = 0, the old count): screenshots of both
// HTML=/tmp/x.html OUT=/tmp/pd [STAGES=1,2,3] [MORE0=1: the run without clusters only (for the cost comparison)]
//   /home/claude/work/slot.sh node tests/_r13-props-dense.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/pd', MORE0 = !!process.env.MORE0; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|PROPS|BREAK/i.test(t)) errors.push('console: ' + t.slice(0, 300)); } });
  await page.addInitScript(o => { window.__R13_GL = o.gl; window.__R13_NOBUDGET = 1; if (o.more0) window.__R13_PROPS_MORE = 0; }, { gl: +(process.env.GL || 0), more0: MORE0 });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; P.riftState().r13 = { run: 1, die: 1, done: '' }; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; });
  const checks = [], res = {};
  const ok = (name, v, info) => { checks.push([name, !!v]); console.log((v ? 'ok   ' : 'FAIL ') + name + ' ' + JSON.stringify(info === undefined ? null : info).slice(0, 700)); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(300); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 10000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  // the props of the stage, one shape for the three files: { id, type, x, y, q, cl (cluster, -1 a rim prop), k (scale), broken }
  const PROPS = { 1: 'R13_FEAR_PROPS', 2: 'R13_LOVE_PROPS', 3: 'R13_SAD_PROPS' }, NAME = { 1: 'fear', 2: 'love', 3: 'sad' }, BASEN = { 1: 80, 2: 58, 3: 71 };
  const defs = () => M(() => { window.__props = st => { const P = window[{ 1: 'R13_FEAR_PROPS', 2: 'R13_LOVE_PROPS', 3: 'R13_SAD_PROPS' }[st]], L = P && P.live; if (!L) return null; const q4 = a => ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4;
      return L.list.map((I, i) => st === 1 ? { i, type: I.t, x: I.x, y: I.y, q: q4(I.a), cl: I.cl != null ? I.cl : -1, k: I.k || 1, broken: !!(I.e && I.e.broken), e: I.e }
        : st === 2 ? { i, type: I.t.id, x: I.x, y: I.y, q: q4(I.ang), cl: I.tag === 'cluster' ? I.cl : -1, k: I.k, broken: !!(I.e && I.e.broken), e: I.e }
        : { i, type: I.T.id, x: I.fx, y: I.fy, q: q4(I.a), cl: I.cl === 2 ? I.grp : -1, k: I.ks || 1, broken: !!(I.e && I.e.broken), e: I.e }).filter(p => p.e); };
    window.__costMs = st => { const S = window[{ 1: 'R13_FEAR_PROPS', 2: 'R13_LOVE_PROPS', 3: 'R13_SAD_PROPS' }[st]].stats; return (S.updMs || 0) + (S.drawMs || 0) + (S.breakMs || 0) - (S.bakeMs || 0); };   /* (a picture's first bake, once a kind and zoom, spread over frames by the budget, left out: the steady cost) */ });
  const STAGES = (process.env.STAGES || '1,2,3').split(',').map(Number);
  for (const st of STAGES) { const tag = NAME[st]; await stage(st); await defs(); res[tag] = {};
    // ---- the census and the clear zones (the packs read at once: the brood still where it was put)
    const cen = await M(st => { const D = window.__pp.arc.game._dbg, X = D.X, L = window.__props(st), mod = D.RIFT.self.mod, pads = ['a', 'b', 'c', 'd'].map(c => (D.M.marks[c] || [])[0]).filter(Boolean), start = D.M.start, packs = window.R13.packsOf(X);
      const types = {}; for (const p of L) types[p.type] = (types[p.type] || 0) + 1; const cl = L.filter(p => p.cl >= 0), rim = L.filter(p => p.cl < 0);
      const MW = D.M.MW, G = D.M.G, TF = 1, qAt = (x, y) => { const a = mod.surfAt(x + 0.5, y + 0.5) || 0, q = Math.round(a / (Math.PI / 2)); return Math.abs(a - q * Math.PI / 2) < 0.02 ? ((q % 4) + 4) % 4 : -1; };
      const fl = (x, y) => x >= 0 && y >= 0 && x < MW && y < D.M.MH && G[y * MW + x] === TF;
      const inset = p => { const tx = Math.floor(p.x), ty = Math.floor(p.y), q = qAt(tx, ty); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!fl(tx + dx, ty + dy) || qAt(tx + dx, ty + dy) !== q) return false; return true; };
      const groups = {}; for (const p of cl) (groups[p.cl] = groups[p.cl] || []).push(p);
      const G2 = Object.values(groups), sizes = G2.map(g => g.length), mixed = G2.every(g => new Set(g.map(p => p.type)).size === g.length), ks = cl.map(p => p.k);
      const cents = G2.map(g => ({ x: g.reduce((s, p) => s + p.x, 0) / g.length, y: g.reduce((s, p) => s + p.y, 0) / g.length })), dp = c => Math.min(99, ...packs.map(p => Math.hypot(p.x - c.x, p.y - c.y)));
      const badPad = cl.filter(p => pads.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 3.4)), badStart = cl.filter(p => Math.hypot(start.x - p.x, start.y - p.y) < 3), badEdge = cl.filter(p => { const tx = Math.floor(p.x), ty = Math.floor(p.y); return !fl(tx, ty) || qAt(tx, ty) !== p.q; });
      const rimPad = Math.min(99, ...rim.map(p => Math.min(...pads.map(q => Math.hypot(q.x - p.x, q.y - p.y)))));
      let walk = 0; for (let i = 0; i < G.length; i++) if (G[i] === TF) walk++;
      return { total: L.length, rim: rim.length, clustered: cl.length, clusters: G2.length, kinds: Object.keys(types).length, types, sizes: [Math.min(...sizes), Math.max(...sizes)], hist: [2, 3, 4, 5].map(n => sizes.filter(s => s === n).length), mixed, k: [+Math.min(...ks).toFixed(2), +Math.max(...ks).toFixed(2)], surf: [0, 1, 2, 3].map(q => cl.filter(p => p.q === q).length),
        badPad: badPad.length, badStart: badStart.length, badEdge: badEdge.map(p => [p.type, +p.x.toFixed(1), +p.y.toFixed(1)]).slice(0, 6), rimPadMin: +rimPad.toFixed(2), packs: packs.length, packD: cents.map(dp).map(d => +d.toFixed(1)), walk, per100: +(L.length / walk * 100).toFixed(1),
        cents: cents.map(c => [+c.x.toFixed(1), +c.y.toFixed(1)]), lanes: (() => { const Pm = window[{ 1: 'R13_FEAR_PROPS', 2: 'R13_LOVE_PROPS', 3: 'R13_SAD_PROPS' }[st]], CLs = st === 1 ? Pm.live.clusters : Pm.stats.clusterList; return (CLs || []).map(c => c.lane); })(), st: window[{ 1: 'R13_FEAR_PROPS', 2: 'R13_LOVE_PROPS', 3: 'R13_SAD_PROPS' }[st]].stats.clusterSt }; }, st);
    res[tag].census = cen; console.log(tag, 'census', JSON.stringify(cen).slice(0, 1200));
    if (!MORE0) {
      ok(`${tag} census: all 20 kinds, the rim props as before (${BASEN[st]}), clusters added (~2x)`, cen.kinds === 20 && cen.rim === BASEN[st] && cen.total >= BASEN[st] * 1.7, { total: cen.total, rim: cen.rim, clustered: cen.clustered, kinds: cen.kinds });
      ok(`${tag} clusters: 2..5 each, mixed kinds, varied scale`, cen.sizes[0] >= 2 && cen.sizes[1] <= 5 && cen.mixed && cen.k[1] - cen.k[0] > 0.2, { sizes: cen.sizes, hist: cen.hist, k: cen.k });
      ok(`${tag} clear zones: none by a pad (3.4) or the start (3); a free lane of 2 tiles beside every cluster`, !cen.badPad && !cen.badStart && !cen.badEdge.length && cen.lanes.length && cen.lanes.every(l => l >= 2), { badPad: cen.badPad, badStart: cen.badStart, badEdge: cen.badEdge, lanes: cen.lanes });
      const nearN = cen.packD.filter(d => d < 4).length; ok(`${tag} clusters by the packs: ${nearN}/${cen.packD.length} within 4 tiles of a pack`, nearN >= cen.packD.length * 0.6, cen.packD); }
    await run(0.6);
    // ---- the fight: a cluster near a pack; the pet beyond the cluster from the pack; taps on the monsters (the real tap path)
    if (process.env.CENSUS) continue;
    if (!MORE0) { const f = await M(async st => { const D = window.__pp.arc.game._dbg, X = window[{ 1: 'R13_FEAR_PROPS', 2: 'R13_LOVE_PROPS', 3: 'R13_SAD_PROPS' }[st]].live.X, me = D.me, L = window.__props(st), packs = window.R13.packsOf(X), frame = () => new Promise(r => requestAnimationFrame(r));
        const groups = {}; for (const p of L.filter(p => p.cl >= 0 && !p.broken)) (groups[p.cl] = groups[p.cl] || []).push(p);
        let best = null; for (const g of Object.values(groups)) { if (g.length < 3) continue; const c = { x: g.reduce((s, p) => s + p.x, 0) / g.length, y: g.reduce((s, p) => s + p.y, 0) / g.length }; if (g.some(p => p.q !== 0)) continue;
          for (const pk of packs) { const d = Math.hypot(pk.x - c.x, pk.y - c.y); if (d < 1.5 || d > 4.5) continue; const ux = (c.x - pk.x) / d, uy = (c.y - pk.y) / d, px = c.x + ux * 2.2, py = c.y + uy * 2.2; if (!D.walkAt(Math.floor(px), Math.floor(py))) continue; if (!best || g.length > best.g.length || d < best.d) best = { g, c, pk, d, px, py }; } }
        if (!best) return { none: true };
        const mons = D.mons.concat(D.g.reserve || []).filter(m => !m.dead && m.r13 && Math.hypot(m.x - best.pk.x, m.y - best.pk.y) < 2.5);
        for (const m of D.mons) if (!m.dead && !mons.includes(m) && Math.hypot(m.x - best.c.x, m.y - best.c.y) < 9) { m.hp = 0; m.dead = true; }   // (only this pack in the fight)
        me.x = best.px; me.y = best.py; me.vx = me.vy = 0; for (const m of mons) m.aggro = true;
        const g0 = D.RIFT.goal(), dead0 = D.mons.filter(m => m.dead && m.r13).length, near = L.filter(p => !p.broken && Math.hypot(p.x - best.c.x, p.y - best.c.y) < 4), b0 = near.filter(p => p.e.broken).length, t0 = D.g.t; let taps = 0;
        while (D.g.t - t0 < 7 && mons.some(m => !m.dead)) { me.hp = D.ST.hp; const tg = mons.filter(m => !m.dead).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
          if (tg) { const sx = X.sx(tg.x), sy = X.sy(tg.y - 0.3), ra = D.g.roll.a, W = X.W(), H = X.H(), ca = Math.cos(-ra), sa = Math.sin(-ra), dx = sx - W / 2, dy = sy - H / 2; D.tapAt(W / 2 + dx * ca - dy * sa, H / 2 + dx * sa + dy * ca); taps++; }
          for (let i = 0; i < 6; i++) await frame(); }
        const broke = near.filter(p => p.e.broken).length - b0, killed = mons.filter(m => m.dead).length;   // (the pack's own deaths: dead monsters leave D.mons)
        return { cluster: best.g.length, packD: +best.d.toFixed(1), mons: mons.length, near: near.length, broke, killed, monsLeft: mons.filter(m => !m.dead).length, taps, goal0: g0, goal1: D.RIFT.goal(), at: [+best.c.x.toFixed(1), +best.c.y.toFixed(1)] }; }, st);
      res[tag].fight = f; await page.screenshot({ path: `${OUT}/${tag}-fight.png` });
      ok(`${tag} fight: attacks aimed at a pack break several props on the way`, !f.none && f.broke >= 2, f);
      const m0 = /(\d+)\/200/.exec(f.goal0 || ''), m1 = /(\d+)\/200/.exec(f.goal1 || ''); ok(`${tag} fight: the counter moved by the monsters only`, !f.none && m0 && m1 && +m1[1] - +m0[1] === f.killed, { goal0: f.goal0, goal1: f.goal1, killed: f.killed }); }
    // ---- the cost: the most crowded view (the standing prop with the most standing props within 6 tiles, on the floor), a pack of ten
    //      awake round the pet, then six props broken at once: frame intervals and the props' own ms per frame
    // (the run without clusters measures the same spot as the run with them: OUT/dense.json's)
    let AT = null; try { AT = JSON.parse(fs.readFileSync(path.join(OUT, 'dense.json'))).hasOwnProperty(tag) && MORE0 ? JSON.parse(fs.readFileSync(path.join(OUT, 'dense.json')))[tag].cost.at : null; } catch (e) { AT = null; }
    const cost = await M(async ([st, AT]) => { const D = window.__pp.arc.game._dbg, me = D.me, L = window.__props(st).filter(p => !p.broken && p.q === 0), frame = () => new Promise(r => requestAnimationFrame(r));
      let best = null, bn = -1; if (AT) { best = { x: AT[0] - 1, y: AT[1] }; bn = L.filter(q => Math.hypot(q.x - AT[0], q.y - AT[1]) < 6).length; } else for (const p of L) { const n = L.filter(q => Math.hypot(q.x - p.x, q.y - p.y) < 6).length; if (n > bn && D.walkAt(Math.floor(p.x + 1), Math.floor(p.y))) { bn = n; best = p; } }
      me.x = best.x + 1; me.y = best.y; me.vx = me.vy = 0;
      // ten of the brood brought round the pet and woken (a crowded fight; god mode)
      const live = D.mons.filter(m => !m.dead && m.r13 && !m.boss).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, 10);
      live.forEach((m, i) => { const a = i / live.length * 6.283, r = 2 + (i % 3) * 0.8, x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r; if (D.walkAt(Math.floor(x), Math.floor(y))) { m.x = x; m.y = y; } m.aggro = true; });
      for (let i = 0; i < 90; i++) { await frame(); me.hp = D.ST.hp; }
      const meas = async (n, brk) => { const near = window.__props(st).filter(p => !p.broken && Math.hypot(p.x - me.x, p.y - me.y) < 7); let nb = 0; if (brk) for (const p of near.slice(0, 6)) { p.e.hp = 1; D.RES.hitProp(p.e, 'gold', 1); nb++; }
        const ts = []; let last = performance.now(); const c0 = window.__costMs(st); for (let i = 0; i < n; i++) { await frame(); me.hp = D.ST.hp; const t = performance.now(); ts.push(t - last); last = t; } ts.sort((a, b) => a - b);
        return { near: near.length, broke: nb, med: +ts[n >> 1].toFixed(1), p90: +ts[Math.floor(n * 0.9)].toFixed(1), propsMs: +((window.__costMs(st) - c0) / n).toFixed(2), bakes: window[{ 1: 'R13_FEAR_PROPS', 2: 'R13_LOVE_PROPS', 3: 'R13_SAD_PROPS' }[st]].stats.pics }; };
      const idle = await meas(40, false), brk = await meas(40, true);
      return { at: [+(best.x + 1).toFixed(2), +best.y.toFixed(2)], crowd: bn, mons: live.length, idle, brk }; }, [st, AT]);
    res[tag].cost = cost; await page.screenshot({ path: `${OUT}/${tag}-crowd${MORE0 ? '-more0' : ''}.png` }); console.log(tag, 'cost', JSON.stringify(cost));
    if (!MORE0) ok(`${tag} cost: the props' own time per frame in the crowded fight with six breaking stays small (< 2.5 ms here, 2D software)`, cost.brk.propsMs < 2.5 && cost.idle.propsMs < 2.5, cost);
  }
  fs.writeFileSync(path.join(OUT, `dense${MORE0 ? '-more0' : ''}.json`), JSON.stringify(res, null, 1));
  const bad = checks.filter(c => !c[1]).length; console.log(`checks ${checks.length - bad}/${checks.length}`); console.log('errors', errors.length, errors.slice(0, 6));
  await b.close(); process.exit(errors.length || bad ? 1 : 0);
})();
