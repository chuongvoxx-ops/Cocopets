// v485 YE: Rift 12's three elemental dungeons (stages 0 / 3 / 6): enter each, stand by a pack with the abyss in view, a shot.
// env: HTML, STAGES (default 0,3,6), TAG, NOGL=1, LOWFX=1, STILL=1, OFF=1, DPR, SECS, LEAVE=1 (enter stage 1 after: counts what is held)
const { open } = require('./_xe-lib');
(async () => {
  const stages = (process.env.STAGES || '0,3,6').split(',').map(Number), tag = process.env.TAG || 'gpu', dir = 'v485-YE';
  const T = await open({ dpr: +(process.env.DPR || 2), noGL: process.env.NOGL === '1' || process.env.NOWEBGL === '1', noWebGL: process.env.NOWEBGL === '1', lowFx: process.env.LOWFX === '1', off: process.env.OFF === '1', fast: true });
  if (process.env.STILL === '1') await T.M(() => { window.__CATH_STILL = 1; });
  if (process.env.HOLD) await T.M(h => { window.__YE_HOLD = h; }, +process.env.HOLD);
  await T.M(() => { const s = window.__pp.st.dun; s.seen = s.seen || {}; for (const t of ['paradoxmite', 'choirlessmouth', 'worldleech', 'unbornpilgrim', 'coffinrunner']) s.seen[t] = 1; });   // (no new-monster cards over the shots)
  const out = {};
  for (const i of stages) {
    const t0 = Date.now(); await T.stage(i); await T.run(+(process.env.SECS || 1.2), 4);
    const info = await T.M(() => { const D = window.__pp.arc.game._dbg, me = D.me, M = D.M; const live = D.mons.filter(m => !m.dead && !m.boss);
      // (a pack well inside a room, the pet three tiles south of it; the camera on the pet)
      const TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, gaps = (x0, y0) => { let n = 0; for (let y = Math.floor(y0) - 5; y <= y0 + 7; y++) for (let x = Math.floor(x0) - 5; x <= x0 + 5; x++) if (x >= 0 && y >= 0 && x < M.MW && y < M.MH && M.G[y * M.MW + x] === TG) n++; return n; };
      let best = null, bs = -1; for (const m of live) { let n = 0; for (const q of live) if (Math.hypot(q.x - m.x, q.y - m.y) < 4) n++; const sc = Math.min(n, 4) * 30 + Math.min(gaps(m.x, m.y), 50); if (sc > bs) { bs = sc; best = m; } }   // (a pack with the abyss in view)
      if (best) { for (const [dx, dy] of [[0, 3], [1, 3], [-1, 3], [0, 2.4], [2, 2], [-2, 2]]) if (D.walkAt(Math.floor(best.x + dx), Math.floor(best.y + dy))) { me.x = best.x + dx; me.y = best.y + dy; break; } if (D.cam) { D.cam.x = me.x; D.cam.y = me.y - 1; } }
      for (const m of live) { m.frozen = 0.8; }
      const P = window.CATH_PROPS, S = window.CATH_SKY; let props = 0, kinds = {}; if (M && M.props) M.props.forEach(k => { props++; kinds[k] = (kinds[k] || 0) + 1; });
      return { biome: D.F && D.F.biome, kind: D.F && D.F.rift && D.F.rift.kind, mons: live.length, props, kinds, live: !!(P && P.L && P.live(P.L.X)), L: P && P.L ? P.L.L : null, land: S && S.LIVE ? S.LIVE.land : null }; });
    await T.run(+(process.env.SECS2 || 0.6), 4); if (process.env.FLASH !== '0') { await T.M(() => { if (window.CATH_SKY && window.CATH_SKY.flashNow) { window.CATH_SKY.flashNow(); if (window.__YE_HOLD) window.CATH_SKY.FLASH.hold = window.__YE_HOLD; } }); await T.frames(2); }
    const st = await T.M(() => { const P = window.CATH_PROPS, S = window.CATH_SKY; const a = P.stats, b = S.stats; return { passes: a.passes, over: a.overPasses, deep: a.deep, rim: a.rim || 0, flames: a.flames, lights: a.lights, tex: a.textures, cached: a.cached, skyCached: b.cached, dark: b.darkQuads, flashes: b.flashes || 0, items: b.items, frames: b.frames, misses: a.misses }; });
    await T.shot(dir, `${tag}-s${i}`);
    if (process.env.TRAPS === '1') { const tr = await T.M(() => { const D = window.__pp.arc.game._dbg, me = D.me, M = D.M, L = (M.traps || []).slice().sort((a, b) => ['fence', 'saw', 'mine'].indexOf(a.kind) - ['fence', 'saw', 'mine'].indexOf(b.kind)); const t = L[0]; if (!t) return null;
        for (const [dx, dy] of [[0, 2], [1, 2], [-1, 2], [0, 3], [2, 1]]) if (D.walkAt(Math.floor(t.x + dx), Math.floor(t.y + dy))) { me.x = t.x + dx; me.y = t.y + dy; break; } if (D.cam) { D.cam.x = me.x; D.cam.y = me.y - 1; } for (const m of D.mons) m.frozen = 2;
        const kinds = {}; for (const q of M.traps || []) kinds[q.kind] = (kinds[q.kind] || 0) + 1; return { kind: t.kind, kinds }; });
      await T.run(1.0, 4); if (tr) { await T.shot(dir, `${tag}-trap-s${i}`); } console.log('  trap', JSON.stringify(tr)); } out[i] = Object.assign(info, st, { secs: Math.round((Date.now() - t0) / 1000) }); console.log('stage', i, JSON.stringify(out[i]));
  }
  if (process.env.LEAVE === '1') { await T.stage(1); await T.run(0.5, 4); console.log('after leaving (stage 1):', JSON.stringify(await T.M(() => { const P = window.CATH_PROPS.stats, S = window.CATH_SKY.stats; return { cached: P.cached, tex: P.textures, rim: P.rim, sky: S.cached }; }))); }
  if (process.env.LEAVE === 'map') { await T.M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await T.page.waitForTimeout(1500); console.log('after leaving (map):', JSON.stringify(await T.M(() => { const P = window.CATH_PROPS.stats, S = window.CATH_SKY.stats; return { cached: P.cached, tex: P.textures, px: P.px, sky: S.cached, skyPx: S.px, ql: window.CATH_PROPS.QL.length, qo: window.CATH_PROPS.QO.length, L: !!window.CATH_PROPS.L }; }))); }
  if (process.env.SMOKE === '1') { await T.stage(1); await T.run(1.5, 4); await T.shot(dir, tag + '-coffin'); console.log('coffin (stage 1):', JSON.stringify(await T.M(() => { const S = window.CATH_SKY; return { land: S.LIVE && S.LIVE.land, coffin: S.LIVE && S.LIVE.coffin, ent: !!(S.LIVE && S.LIVE.ent), items: S.stats.items }; })));
    await T.stageRift('choir', 0); await T.run(1.0, 4); await T.shot(dir, tag + '-choir0'); console.log('choir 0 entered'); }
  console.log('errors', T.errors.length, JSON.stringify(T.errors.slice(0, 6)));
  await T.browser.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
