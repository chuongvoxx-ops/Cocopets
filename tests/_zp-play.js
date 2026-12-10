// v486 ZP (test only): the abstract sculptures in play in Rift 12's three dungeons. For each dungeon asked: enter it, count the
// sculptures on the floor (by kind) and how they stand (never next to a corridor, never blocking: every floor tile still reached),
// the GPU frames made on the loading screen, a shot near one (idle), one struck (hit), one breaking, and after leaving: nothing held.
//   HTML=<build> node tests/_zp-play.js [light dark storm] (env GL=1 headless GPU, NOWEBGL=1, LOWFX=1, STILL=1, SHOTS=<dir>, DPR)
const { open } = require('/home/claude/work/yc/enter.js');
(async () => {
  const html = process.env.HTML, shots = process.env.SHOTS || '', which = process.argv.slice(2).length ? process.argv.slice(2) : ['light', 'dark', 'storm'];
  const T = await open({ html, gl: process.env.GL ? true : process.env.NOWEBGL ? false : undefined, noWebGL: !!process.env.NOWEBGL, lowFx: !!process.env.LOWFX, dpr: +process.env.DPR || 1 });
  if (process.env.STILL) await T.M(() => { window.__CATH_STILL = 1; });
  let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
  for (const w of which) {
    await T.stage(w); await T.run(1.5);
    if (process.env.GL) for (let i = 0; i < 30; i++) { const left = await T.M(() => { const S = window.CATH_SCULPT, L = S.live; return L ? L.queue.length : 0; }); if (!left) break; await T.run(1, 30); }   /* (SwiftShader: the loading screen's time cap passes before the GPU's jobs: made in play) */
    const r = await T.M(() => { const D = window.__pp.arc.game._dbg, S = window.CATH_SCULPT, M = D.M, mine = D.propList.filter(p => S.DEF[p.kind]), by = {};
      for (const p of mine) by[p.kind] = (by[p.kind] || 0) + 1;
      // walkable reach from the pet over the floor (props are solid): every room tile reached?
      const MW = M.MW, MH = M.MH, G = M.G, walk = k => [0, 1, 0, 1, 1, 1][G[k]] && !(M.props.has(k)), seen = new Uint8Array(MW * MH), s0 = Math.floor(D.me.y) * MW + Math.floor(D.me.x), q = [s0]; seen[s0] = 1;
      for (let h = 0; h < q.length; h++) for (const d of [1, -1, MW, -MW]) { const kk = q[h] + d; if (kk >= 0 && kk < MW * MH && !seen[kk] && walk(kk)) { seen[kk] = 1; q.push(kk); } }
      let unreached = 0; for (let k = 0; k < MW * MH; k++) if (walk(k) && !seen[k]) unreached++;
      // a sculpture's eight neighbours: how many are walkable (a sculpture standing in a doorway would show 2 or fewer)
      const nb = mine.map(p => { let n = 0; for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) { const k = p.k + dy * MW + dx; if (walk(k)) n++; } return n; });
      const all = D.propList.length, L = S.live; return { stage: D.F.biome, total: all, mine: mine.length, by, unreached, minNb: Math.min(...nb), live: L ? L.list.length : 0, el: L && L.el, ready: Object.keys(S.PICS).filter(k => S.PICS[k].ready), mem: S.mem, stats: { baked: S.STATS.baked, frames: S.STATS.frames, bakeMs: Math.round(S.STATS.bakeMs), lazy: S.STATS.lazy, placed: S.STATS.placed, rooms: S.STATS.rooms, fails: S.STATS.fails }, gl: S.glOK(), buffers: S.gpuBuffers() }; });
    console.log(w, JSON.stringify(r));
    ok(r.mine >= 10, w + ': sculptures on the floor ' + r.mine + ' (' + Object.keys(r.by).length + ' kinds)');
    ok(r.unreached === 0, w + ': every walkable tile reached (' + r.unreached + ' cut off)');
    ok(r.minNb >= 3, w + ': each sculpture keeps walkable neighbours (min ' + r.minNb + ')');
    if (process.env.GL) ok(r.ready.length === Object.keys(r.by).length, w + ': all kinds baked on the GPU (' + r.ready.join(',') + ')');
    // go to the nearest sculpture, look at it idle; strike it; break it
    const tgt = await T.M(() => { const D = window.__pp.arc.game._dbg, S = window.CATH_SCULPT; const mine = D.propList.filter(p => S.DEF[p.kind] && !p.broken); mine.sort((a, b) => Math.hypot(a.x - D.me.x, a.y - D.me.y) - Math.hypot(b.x - D.me.x, b.y - D.me.y));
      const p = mine[0]; for (const m of D.mons) if (!m.dead && Math.hypot(m.x - p.x, m.y - p.y) < 9) { m.x = 2; m.y = 2; m.act = 'sleep'; }   /* (the room cleared for the look) */
      const W = D.M.MW; for (const [dx, dy] of [[0, 2], [0, 3], [1, 2], [-1, 2], [0, 1.6]]) { const x = p.x + dx, y = p.y + dy, k = Math.floor(y) * W + Math.floor(x); if ([0, 1, 0, 1, 1, 1][D.M.G[k]] && !D.M.props.has(k)) { D.me.x = x; D.me.y = y; break; } }
      return { kind: p.kind, x: p.x, y: p.y, k: p.k }; });
    await T.run(1.2);
    if (shots) await T.shot(shots + '/' + w + '-idle.png');
    const hit = await T.M(async k => { const D = window.__pp.arc.game._dbg, S = window.CATH_SCULPT, p = D.propList.find(q => q.k === k); const hp0 = p.hp; D.RES.hitProp(p, 'light', 1); await new Promise(r => setTimeout(r, 60)); const s = S.live.list.find(q => q.p === p); return { hp0, hp: p.hp, hit: s ? +s.hit.toFixed(2) : -1, sp: s ? +s.sp.toFixed(2) : -1, vis: s && s.vis }; }, tgt.k);
    console.log(w, 'hit', tgt.kind, JSON.stringify(hit)); ok(hit.hp === hit.hp0 - 1 && (hit.hit > 0 || !process.env.GL), w + ': a hit takes health and starts the hit reaction');
    if (shots) { await T.run(0.12); await T.shot(shots + '/' + w + '-hit.png'); }
    const br = await T.M(async k => { const D = window.__pp.arc.game._dbg, S = window.CATH_SCULPT, p = D.propList.find(q => q.k === k); const b0 = S.STATS.breaks; D.RES.hitProp(p, 'light', 99); await new Promise(r => setTimeout(r, 30)); return { broken: p.broken, tile: D.M.G[p.k], breaks: S.STATS.breaks - b0 }; }, tgt.k);
    console.log(w, 'break', JSON.stringify(br)); ok(br.broken && (br.breaks === 1 || !process.env.GL), w + ': it breaks (its own burst: ' + br.breaks + ')');
    if (shots) { await T.run(0.25); await T.shot(shots + '/' + w + '-break.png'); }
    await T.run(1.0);
  }
  // leave to the map: nothing held
  const after = await T.M(async () => { const P = window.__pp; P.closeArcade(true); await new Promise(r => setTimeout(r, 500)); const S = window.CATH_SCULPT; return { pics: Object.keys(S.PICS).length, mem: S.mem, buffers: S.gpuBuffers(), live: !!S.live }; });
  console.log('after leaving', JSON.stringify(after)); ok(after.pics === 0 && after.buffers === 0 && !after.live, 'nothing held after leaving');
  console.log('page errors:', JSON.stringify(T.errors.slice(0, 5))); ok(!T.errors.length, '0 page errors');
  console.log(bad ? bad + ' FAILED' : 'ALL OK'); await T.browser.close(); process.exit(bad ? 1 : 0);
})();
