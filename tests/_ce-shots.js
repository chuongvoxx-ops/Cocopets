// v481 CE: shots of the Sea of Fallen Colours' lands, props, prism crystals, trial pieces, doors, hazards and arenas -> shots/v481-CE/<TAG>-<scene>.png
// env: HTML, TAG (after), DPR (3), ONLY (comma list), LOWFX, NOGL, OFF=1 (__COLP = 0, __CSKY = 0), FR (frames before a shot), DIR, WARM
const { open } = require('./_ce-lib');
const near = kinds => ['prop', kinds];
const SCENES = [   // (each stage's views first, the destructive ones (a crystal fired, a prop broken, the door opened) last: one stage load each)
  ['shore-wide', 0, null], ['shore-sky', 0, 'skytop'], ['shore-props', 0, near(['bleachcoral', 'driftwood', 'greyrock'])], ['shore-props2', 0, near(['prismshard', 'greylighthouse'])], ['shore-bridge', 0, 'bridge'], ['shore-laser', 0, 'laser'], ['shore-crystal', 0, 'crystal'], ['shore-crystal-fire', 0, 'crystalfire'], ['broken', 0, 'broken'], ['door-shore', 0, 'door'],
  ['horde', 1, 'horde'], ['horde-gate', 1, 'hordegate'], ['door-boss-shore', 1, 'door'],
  ['cove', 2, 'boss'], ['cove-prop', 2, 'aprop0'],
  ['lenses', 3, 'lenses'], ['lenses-lit', 3, 'lenseslit'],
  ['reef-wide', 4, null], ['reef-sky', 4, 'skytop'], ['reef-props', 4, near(['glasscoral', 'crystalarch', 'prismspire'])], ['reef-props2', 4, near(['lightkelp', 'glassurchin'])], ['reef-wave', 4, 'wave'], ['reef-bridge', 4, 'bridge'], ['reef-crystal', 4, 'crystal'], ['broken-reef', 4, 'broken'], ['door-boss-reef', 4, 'door'],
  ['lagoon', 5, 'boss'], ['lagoon-prop', 5, 'aprop0'],
  ['colourfall', 6, 'fall'], ['door-fall', 6, 'door'],
  ['deep-wide', 7, null], ['deep-sky', 7, 'skytop'], ['deep-props', 7, near(['huebloom', 'meteorshard', 'starcoral'])], ['deep-props2', 7, near(['voidpearl', 'huecolumn'])], ['deep-bridge', 7, 'bridge'], ['deep-crystal', 7, 'crystal'], ['broken-deep', 7, 'broken'], ['door-deep', 7, 'door'],
  ['blooming', 8, null], ['door-boss-deep', 8, 'door'],
  ['lake', 9, 'boss'],
];
(async () => {
  const tag = process.env.TAG || 'after', only = process.env.ONLY ? process.env.ONLY.split(',') : null, dir = process.env.DIR || 'v481-CE';
  const T = await open({ dpr: +(process.env.DPR || 3), lowFx: !!process.env.LOWFX, noGL: !!process.env.NOGL, noWebGL: !!process.env.NOGL, off: process.env.OFF === '1', fast: process.env.FULL !== '1', lens: process.env.LENS === '1' });
  let last = -1;
  if (process.env.WARM === '1') { await T.stage(1); await T.run(0.5, 8); }
  for (const [name, si, what] of SCENES) { if (only && !only.includes(name)) continue;
    const t0 = Date.now();
    try {
      if (si !== last) { await T.stage(si); last = si; }
      await T.freeze();
      if (Array.isArray(what)) { const r = await T.toProp(what[1]); console.log(name, JSON.stringify(r)); await T.run(0.5, 8); }
      else if (what === null) { await T.move(4, -3); await T.run(0.5, 8); }
      else if (what === 'bridge') { const r = await T.M(() => { const D = window.__pp.arc.game._dbg, M = D.M, me = D.me; let best = null, bd = 1e9; for (let y = 0; y < M.MH; y++) for (let x = 0; x < M.MW; x++) if (M.G[y * M.MW + x] === 5) { const d = Math.hypot(x - me.x, y - me.y); if (d < bd) { bd = d; best = [x, y]; } } if (!best) return null; me.x = best[0] + 0.5; me.y = best[1] + 0.5; if (D.cam) { D.cam.x = me.x; D.cam.y = me.y; } return best; }); console.log(name, JSON.stringify(r)); await T.run(0.5, 8); }
      else if (what === 'laser') { const r = await T.M(() => { const D = window.__pp.arc.game._dbg, L = (D.hazards || D.HZ || []).filter(h => h.area); const h = L[0]; if (!h) return { n: 0 }; const rm = D.M.rooms && D.M.rooms[h.room]; if (rm) { D.me.x = rm.x + rm.w / 2; D.me.y = rm.y + rm.h / 2; } h.t = 0.05; return { n: L.length, kind: h.kind }; }); console.log(name, JSON.stringify(r)); await T.run(0.3, 8); }
      else if (what === 'crystal' || what === 'crystalfire') { await T.run(0.6, 8); const r = await T.M(f => { const D = window.__pp.arc.game._dbg, me = D.me; let best = null, bd = 1e9; for (const m of D.mons) { if (m.dead || m.type !== 'prismcrystal') continue; const d = Math.hypot(m.x - me.x, m.y - me.y); if (d < bd) { bd = d; best = m; } } if (!best) return null; me.x = best.x + 0.3; me.y = best.y + 2.2; if (D.cam) { D.cam.x = best.x; D.cam.y = best.y + 0.5; } for (const m of D.mons) if (m !== best && !m.dead && Math.hypot(m.x - best.x, m.y - best.y) < 12 && m.type !== 'prismcrystal') { m.x = best.x + 3 + Math.random(); m.y = best.y + (Math.random() - 0.5) * 2; } if (f) { D.hitMon(best, 1e9, { flat: true }); } return { x: best.x, y: best.y, rot: best.rot }; }, what === 'crystalfire'); console.log(name, JSON.stringify(r)); await T.frames(what === 'crystalfire' ? 4 : 10); }
      else if (what === 'door') { await T.M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.dead) D.hitMon(m, 1e9, { flat: true }); }); await T.run(2.5, 12);
        await T.M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.dead) D.hitMon(m, 1e9, { flat: true }); D.RIFT.self.done = true; const md = D.RIFT.self.mod; if (md && md.S) { md.S.done = true; md.S.open = true; } }); await T.run(1.5, 12);
        await T.M(() => { const D = window.__pp.arc.game._dbg, e = D.RIFT.exit; for (const q of D.mons) if (!q.dead) q.frozen = 99; if (e) { let best = null; for (const [dx, dy] of [[0, 3], [0, 2.5], [1, 3], [-1, 3], [0, 4]]) if (!best && D.walkAt(Math.floor(e.x + dx), Math.floor(e.y + dy))) best = [e.x + dx, e.y + dy]; if (best) { D.me.x = best[0]; D.me.y = best[1]; } if (D.cam) { D.cam.x = e.x; D.cam.y = e.y + 1; } } });
        await T.run(1.2, 12); }
      else if (what === 'wave') { await T.run(1.0, 8); await T.M(() => { const D = window.__pp.arc.game._dbg, me = D.me; let i = 0; for (const m of D.mons) { if (m.dead || m.boss || m.type === 'prismcrystal') continue; const a = i * 2.4, r = 2.5 + (i % 5), x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r; if (D.walkAt(Math.floor(x), Math.floor(y))) { m.x = x; m.y = y; } m.aggro = true; if (++i > 24) break; } }); await T.run(2.0, 12); }   // (a busy wave: the stage's monsters round the pet, their tells up)
      else if (what === 'skytop') { await T.M(() => { const D = window.__pp.arc.game._dbg, M = D.M; for (let y = 0; y < M.MH; y++) { let hit = null; for (let x = 0; x < M.MW; x++) if (D.walkAt(x, y)) { hit = x; break; } if (hit != null) { D.me.x = hit + 0.5; D.me.y = y + 1.5; break; } } if (D.cam) { D.cam.x = D.me.x; D.cam.y = D.me.y - 5; } }); await T.run(0.8, 10); }
      else if (what === 'horde' || what === 'hordegate') { await T.run(1.6, 10); await T.M(w => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.S) return; md.S.intro = false; const f = md.fonts[0]; if (w === 'hordegate') { D.me.x = 14.5; D.me.y = 9; md.S.wave = 1; } else { D.me.x = f.x + 1.6; D.me.y = f.y + 1.2; md.S.paint = 'R'; } }, what); await T.run(2.0, 12); await T.freeze(); await T.run(0.4, 8); }
      else if (what === 'lenses' || what === 'lenseslit') { await T.run(1.6, 10); await T.M(w => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.lenses) return; md.S.intro = false; const l = md.lenses[0]; if (w === 'lenseslit') { md.lenses[0].lit = true; md.lenses[1].n = 1; D.me.x = l.x + 2; D.me.y = l.y + 1; } else { D.me.x = l.x + 2.2; D.me.y = l.y + 0.3; } }, what); await T.run(2.0, 12); }
      else if (what === 'fall') { await T.run(4, 14); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.S) return; md.S.got = 5; for (let i = 0; i < 5; i++) md.S.petals.push({ col: ['#FF5C7A', '#FF9F43', '#FFE37A', '#5FE0A0', '#4FB8FF'][i], t: 1 }); }); await T.run(1.5, 12); }
      else if (what === 'boss') { await T.run(2.5, 12); }
      else if (what.startsWith('aprop')) { const k = +what.slice(5); await T.run(1.5, 12); const r = await T.M(k => { const D = window.__pp.arc.game._dbg, FD = D.FD, S = FD && FD.S; if (!S) return null; const L = S.props || [], p = L[Math.max(0, k) % Math.max(1, L.length)]; if (!p) return { n: 0 }; D.me.x = p.x + 0.5; D.me.y = p.y + 2.6; for (const m of D.mons) m.frozen = 99; return { kind: p.kind, n: L.length }; }, k); console.log(name, JSON.stringify(r)); await T.run(0.8, 10); }
      else if (what === 'broken') { const r = await T.toProp(null); console.log(name, JSON.stringify(r));
        await T.M(() => { const D = window.__pp.arc.game._dbg, me = D.me, L = D.propList || []; let best = null, bd = 1e9; for (const p of L) { if (p.broken) continue; const d = Math.hypot(p.x - me.x, p.y - me.y); if (d < bd) { bd = d; best = p; } } if (best) { let n = 0; while (!best.broken && n++ < 30) D.RES.hitProp(best, 'gold', 1); } });
        await T.run(0.3, 8); }
      if (what !== 'crystalfire') await T.frames(+(process.env.FR || 14));
      await T.M(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); await T.frames(2);
      await T.shot(dir, `${tag}-${name}`);
    } catch (e) { console.log(name, 'ERR', String(e).slice(0, 300)); }
    console.log(name, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  console.log('errors', JSON.stringify(T.errors.slice(0, 6)));
  await T.browser.close();
})();
