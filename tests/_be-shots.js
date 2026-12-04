// v478 BE: shots of the Basilica of the Veiled Eye's lands, props, trial pieces, doors, hazards and arenas -> shots/v478-BE/<TAG>-<scene>.png
// env: HTML, TAG (after), DPR (3), ONLY (comma list), LOWFX, NOGL, OFF=1 (__BASP = 0, __BSKY = 0), FR (frames before a shot), DIR
const { open } = require('./_be-lib');
const near = kinds => ['prop', kinds];
const SCENES = [
  ['cloister-wide', 0, null], ['cloister-sky', 0, 'skytop'], ['cloister-props', 0, near(['narrowpillar', 'stonebanner', 'beaststatue'])], ['cloister-props2', 0, near(['eyelidmonolith', 'eyepylon', 'calcitecairn'])], ['cloister-bridge', 0, 'bridge'], ['cloister-laser', 0, 'laser'], ['door-cloister', 0, 'door'],
  ['pilgrimage', 1, 'pilg'], ['pilgrimage-shadow', 1, 'pilgshadow'], ['pilgrimage-latch', 1, 'pilglatch'], ['door-boss-cloister', 1, 'door'],
  ['ossuary', 2, 'boss'], ['ossuary-prop', 2, 'aprop0'],
  ['containment', 3, 'contain'], ['containment-door', 3, 'containdoor'],
  ['courtyard-wide', 4, null], ['courtyard-sky', 4, 'skytop'], ['courtyard-props', 4, near(['purifybasin', 'veilarch'])], ['courtyard-props2', 4, near(['veilshard', 'eyespire', 'splitmonolith'])], ['courtyard-bridge', 4, 'bridge'], ['door-boss-courtyard', 4, 'door'],
  ['reliquary', 5, 'boss'], ['reliquary-prop', 5, 'aprop0'],
  ['avenue-wide', 6, null], ['avenue-sky', 6, 'skytop'], ['avenue-props', 6, near(['hornpillar', 'petrifiedplant', 'eyeshrine'])], ['avenue-props2', 6, near(['basaltblock', 'beaststatue', 'stonebanner'])], ['avenue-bridge', 6, 'bridge'], ['door-avenue', 6, 'door'],
  ['procession', 7, 'proc'], ['procession-latch', 7, 'proclatch'], ['door-boss-sanctuary', 7, 'door'],
  ['sanctum', 8, 'boss'], ['sanctum-eye', 8, 'walleye'],
  ['broken', 0, 'broken'], ['broken-court', 4, 'broken'], ['broken-sanct', 6, 'broken'],
];
(async () => {
  const tag = process.env.TAG || 'after', only = process.env.ONLY ? process.env.ONLY.split(',') : null, dir = process.env.DIR || 'v478-BE';
  const T = await open({ dpr: +(process.env.DPR || 3), lowFx: !!process.env.LOWFX, noGL: !!process.env.NOGL, noWebGL: !!process.env.NOGL, off: process.env.OFF === '1', fast: process.env.FULL !== '1' });
  let last = -1;
  // (a session's first stage under heavy SwiftShader load can come up with the canvas's layers at two scales (a picture-in-picture ghost);
  //  seen with every BE layer off too: a test-machine artifact, not the art. WARM=1 enters another stage first)
  if (process.env.WARM === '1') { await T.stage(1); await T.run(0.5, 8); }
  const mod = () => 'window.__pp.arc.game._dbg.RIFT.self.mod';
  for (const [name, si, what] of SCENES) { if (only && !only.includes(name)) continue;
    const t0 = Date.now();
    try {
      if (si !== last || what === 'broken' || what === 'door') { await T.stage(si); last = si; }
      await T.freeze();
      if (Array.isArray(what)) { const r = await T.toProp(what[1]); console.log(name, JSON.stringify(r)); await T.run(0.5, 8); }
      else if (what === null) { await T.move(4, -3); await T.run(0.5, 8); }
      else if (what === 'bridge') { const r = await T.M(() => { const D = window.__pp.arc.game._dbg, M = D.M, me = D.me; let best = null, bd = 1e9; for (let y = 0; y < M.MH; y++) for (let x = 0; x < M.MW; x++) if (M.G[y * M.MW + x] === 5) { const d = Math.hypot(x - me.x, y - me.y); if (d < bd) { bd = d; best = [x, y]; } } if (!best) return null; me.x = best[0] + 0.5; me.y = best[1] + 0.5; if (D.cam) { D.cam.x = me.x; D.cam.y = me.y; } return best; }); console.log(name, JSON.stringify(r)); await T.run(0.5, 8); }
      else if (what === 'laser') { const r = await T.M(() => { const D = window.__pp.arc.game._dbg, L = (D.hazards || D.HZ || []).filter(h => h.area); const h = L[0]; if (!h) return { n: 0 }; const rm = D.M.rooms && D.M.rooms[h.room]; if (rm) { D.me.x = rm.x + rm.w / 2; D.me.y = rm.y + rm.h / 2; } h.t = 0.05; return { n: L.length, kind: h.kind }; }); console.log(name, JSON.stringify(r)); await T.run(0.3, 8); }
      else if (what === 'door') { await T.M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.dead) D.hitMon(m, 1e9, { flat: true }); }); await T.run(2.5, 12);
        await T.M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.dead) D.hitMon(m, 1e9, { flat: true }); D.RIFT.self.done = true; const md = D.RIFT.self.mod; if (md && md.door && md.door.open1) md.door.open1(); if (md && md.arch && md.arch.open1) md.arch.open1(); }); await T.run(1.5, 12);
        await T.M(() => { const D = window.__pp.arc.game._dbg, e = D.RIFT.exit; for (const q of D.mons) if (!q.dead) q.frozen = 99; if (e) { let best = null; for (const [dx, dy] of [[0, 3], [0, 2.5], [1, 3], [-1, 3], [0, 4]]) if (!best && D.walkAt(Math.floor(e.x + dx), Math.floor(e.y + dy))) best = [e.x + dx, e.y + dy]; if (best) { D.me.x = best[0]; D.me.y = best[1]; } if (D.cam) { D.cam.x = e.x; D.cam.y = e.y + 1; } } });
        await T.run(1.2, 12); }
      else if (what === 'skytop') { await T.M(() => { const D = window.__pp.arc.game._dbg, M = D.M; for (let y = 0; y < M.MH; y++) { let hit = null; for (let x = 0; x < M.MW; x++) if (D.walkAt(x, y)) { hit = x; break; } if (hit != null) { D.me.x = hit + 0.5; D.me.y = y + 1.5; break; } } if (D.cam) { D.cam.x = D.me.x; D.cam.y = D.me.y - 5; } }); await T.run(0.8, 10); }
      else if (what === 'pilg' || what === 'pilgshadow') { await T.run(1.6, 10); await T.M(w => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.secs) return; md.S.intro = false; const sc = md.secs[0]; if (w === 'pilgshadow') { sc.scr.goTo(sc.good); D.me.x = sc.p.x + 0.4; D.me.y = sc.p.y + 4.2; } else { D.me.x = sc.scr.x; D.me.y = sc.scr.y + 2.2; } if (D.cam) { D.cam.x = sc.p.x; D.cam.y = sc.p.y + 3; } }, what); await T.run(1.4, 12); }
      else if (what === 'pilglatch') { await T.run(1.6, 10); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.secs) return; md.S.intro = false; md.S.crossed = 2; const sc = md.secs[2]; sc.scr.goTo(sc.good); D.me.x = md.latch.x + 1.2; D.me.y = md.latch.y + 1.6; }); await T.run(1.4, 12); }
      else if (what === 'contain') { await T.run(1.6, 10); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.basins) return; md.S.intro = false; md.basins[0].pure = true; md.basins[0].k = 1; const b = md.basins[1]; md.S.stones.push({ x: b.x + 3.2, y: b.y + 1, t: 0 }); D.me.x = b.x + 1.5; D.me.y = b.y + 3.6; }); await T.run(1.0, 12); }
      else if (what === 'containdoor') { await T.run(1.6, 10); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.locks) return; md.S.intro = false; md.locks[0] = 1; md.locks[1] = 0.5; const E = D.M.marks.E[0]; D.me.x = E.x; D.me.y = E.y + 5; if (D.cam) { D.cam.x = E.x; D.cam.y = E.y + 3; } }); await T.run(0.8, 10); }
      else if (what === 'proc' || what === 'proclatch') { await T.run(1.6, 10); await T.M(w => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.S) return; md.S.intro = false; const s = md.scr || (md.screens && md.screens[0]); if (w === 'proclatch' && md.latches) { const L = md.latches[0]; D.me.x = L.x + 1.4; D.me.y = L.y + 1.2; } else if (s) { D.me.x = s.x; D.me.y = s.y + 1.6; } }, what); await T.run(1.4, 12); }
      else if (what === 'walleye') { await T.run(2.5, 12); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.wallEye) return; D.me.x = md.wallEye.x; D.me.y = md.wallEye.y + 6; for (const m of D.mons) m.frozen = 99; }); await T.run(1.0, 12); }
      else if (what === 'boss') { await T.run(2.5, 12); }
      else if (what.startsWith('aprop')) { const k = +what.slice(5); await T.run(1.5, 12); const r = await T.M(k => { const D = window.__pp.arc.game._dbg, FD = D.FD, S = FD && FD.S; if (!S) return null; const L = S.props || [], p = L[Math.max(0, k) % Math.max(1, L.length)]; if (!p) return { n: 0 }; D.me.x = p.x + 0.5; D.me.y = p.y + 2.6; for (const m of D.mons) m.frozen = 99; return { kind: p.kind, n: L.length }; }, k); console.log(name, JSON.stringify(r)); await T.run(0.8, 10); }
      else if (what === 'broken') { const r = await T.toProp(null); console.log(name, JSON.stringify(r));
        await T.M(() => { const D = window.__pp.arc.game._dbg, me = D.me, L = D.propList || []; let best = null, bd = 1e9; for (const p of L) { if (p.broken) continue; const d = Math.hypot(p.x - me.x, p.y - me.y); if (d < bd) { bd = d; best = p; } } if (best) { let n = 0; while (!best.broken && n++ < 30) D.RES.hitProp(best, 'gold', 1); } });
        await T.run(0.3, 8); }
      await T.frames(+(process.env.FR || 14));
      await T.M(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); await T.frames(2);
      await T.shot(dir, `${tag}-${name}`);
    } catch (e) { console.log(name, 'ERR', String(e).slice(0, 300)); }
    console.log(name, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  void mod;
  console.log('errors', JSON.stringify(T.errors.slice(0, 6)));
  await T.browser.close();
})();
