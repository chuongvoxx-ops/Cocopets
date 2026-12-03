// v476 HE: shots of the Hollow Moon's lands, props, trial pieces, doors, hazards and arenas -> shots/v476-HE/<TAG>-<scene>.png
// env: HTML, TAG (after), DPR (3), ONLY (comma list), LOWFX, NOGL, OFF=1 (__MOONP = 0, __MSKY = 0), FR (frames before a shot), DIR
const { open } = require('./_he-lib');
const near = kinds => ['prop', kinds];
const SCENES = [
  ['mare-wide', 0, null], ['mare-sky', 0, 'skytop'], ['mare-props', 0, near(['obelisk', 'geodecleft'])], ['mare-props2', 0, near(['moonrock', 'moonspire'])], ['mare-bridge', 0, 'bridge'], ['mare-laser', 0, 'laser'], ['mare-geode', 0, 'geode'], ['door-mare', 0, 'door'],
  ['weighing', 1, 'weigh'], ['weighing-gate', 1, 'weighgate'], ['door-boss-mare', 1, 'door'],
  ['crater', 2, 'boss'], ['crater-rock', 2, 'aprop0'],
  ['tiderun', 3, 'tide'],
  ['shafts-wide', 4, null], ['shafts-sky', 4, 'skytop'], ['shafts-props', 4, near(['moonstone', 'gravring'])], ['shafts-props2', 4, near(['floatrock', 'geodecleft', 'moonspire'])], ['shafts-bridge', 4, 'bridge'], ['door-shafts', 4, 'door'],
  ['balance', 5, 'boss'], ['balance-ring', 5, 'aprop9'],
  ['siege', 6, 'siege'],
  ['castle-wide', 7, null], ['castle-sky', 7, 'skytop'], ['castle-props', 7, near(['minaret', 'chhatri', 'cypress'])], ['castle-props2', 7, near(['tajdome', 'pishtaq', 'fountain'])], ['castle-props3', 8, near(['jali', 'moonlantern'])], ['castle-bridge', 7, 'bridge'], ['door-castle', 7, 'door'], ['door-boss-castle', 8, 'door'],
  ['heart', 9, 'boss'], ['heart-lantern', 9, 'aprop0'],
  ['broken', 0, 'broken'], ['broken-shafts', 4, 'broken'], ['broken-castle', 7, 'broken'],
];
(async () => {
  const tag = process.env.TAG || 'after', only = process.env.ONLY ? process.env.ONLY.split(',') : null, dir = process.env.DIR || 'v476-HE';
  const T = await open({ dpr: +(process.env.DPR || 3), lowFx: !!process.env.LOWFX, noGL: !!process.env.NOGL, noWebGL: !!process.env.NOGL, off: process.env.OFF === '1', fast: process.env.FULL !== '1' });
  let last = -1;
  const mod = () => T.M(() => { const D = window.__pp.arc.game._dbg; return !!(D.RIFT && D.RIFT.self && D.RIFT.self.mod); });
  for (const [name, si, what] of SCENES) { if (only && !only.includes(name)) continue;
    const t0 = Date.now();
    try {
      if (si !== last || what === 'broken' || what === 'door') { await T.stage(si); last = si; }
      await T.freeze();
      if (Array.isArray(what)) { const r = await T.toProp(what[1]); console.log(name, JSON.stringify(r)); await T.run(0.5, 8); }
      else if (what === null) { await T.move(4, -3); await T.run(0.5, 8); }
      else if (what === 'bridge') { const r = await T.M(() => { const D = window.__pp.arc.game._dbg, M = D.M, me = D.me; let best = null, bd = 1e9; for (let y = 0; y < M.MH; y++) for (let x = 0; x < M.MW; x++) if (M.G[y * M.MW + x] === 5) { const d = Math.hypot(x - me.x, y - me.y); if (d < bd) { bd = d; best = [x, y]; } } if (!best) return null; me.x = best[0] + 0.5; me.y = best[1] + 0.5; if (D.cam) { D.cam.x = me.x; D.cam.y = me.y; } return best; }); console.log(name, JSON.stringify(r)); await T.run(0.6, 8); }
      else if (what === 'laser') { const r = await T.M(() => { const D = window.__pp.arc.game._dbg, L = (D.hazards || D.HZ || []).filter(h => h.area); const h = L[0]; if (!h) return { n: 0 }; const rm = D.M.rooms && D.M.rooms[h.room]; if (rm) { D.me.x = rm.x + rm.w / 2; D.me.y = rm.y + rm.h / 2; } h.t = 0.05; return { n: L.length, kind: h.kind }; }); console.log(name, JSON.stringify(r)); await T.run(0.6, 8); }
      else if (what === 'geode') { const r = await T.M(() => { const D = window.__pp.arc.game._dbg, me = D.me, L = D.mons.filter(m => m.type === 'gravgeode' && !m.dead); const q = L.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; if (!q) return null; me.x = q.x + 1.5; me.y = q.y + 2.0; if (D.cam) { D.cam.x = q.x; D.cam.y = q.y; } return { x: q.x, y: q.y }; }); console.log(name, JSON.stringify(r)); await T.run(0.6, 8); }
      else if (what === 'door') { await T.M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.dead) D.hitMon(m, 1e9, { flat: true }); const md = D.RIFT.self.mod; if (md && md.S) { if (md.plates) md.plates.forEach(p => { p.w = 3; p.lock = true; }); } }); await T.run(2.5, 12);
        await T.M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.dead) D.hitMon(m, 1e9, { flat: true }); D.RIFT.self.done = true; }); await T.run(1.5, 12);
        await T.M(() => { const D = window.__pp.arc.game._dbg, e = D.RIFT.exit; for (const q of D.mons) if (!q.dead) q.frozen = 99; if (e) { let best = null; for (const [dx, dy] of [[0, 3], [0, 2.5], [1, 3], [-1, 3], [0, 4]]) if (!best && D.walkAt(Math.floor(e.x + dx), Math.floor(e.y + dy))) best = [e.x + dx, e.y + dy]; if (best) { D.me.x = best[0]; D.me.y = best[1]; } if (D.cam) { D.cam.x = e.x; D.cam.y = e.y + 1; } } });
        await T.run(1.2, 12); }
      else if (what === 'skytop') { await T.M(() => { const D = window.__pp.arc.game._dbg, M = D.M; for (let y = 0; y < M.MH; y++) { let hit = null; for (let x = 0; x < M.MW; x++) if (D.walkAt(x, y)) { hit = x; break; } if (hit != null) { D.me.x = hit + 0.5; D.me.y = y + 1.5; break; } } if (D.cam) { D.cam.x = D.me.x; D.cam.y = D.me.y - 5; } }); await T.run(0.8, 10); }
      else if (what === 'weigh') { await T.run(1.6, 10); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.plates) return; md.plates[0].w = 2; md.plates[1].w = 3; md.plates[1].lock = true; md.plates[1].lockK = 1; const p = md.plates[2]; D.me.x = p.x + 0.3; D.me.y = p.y + 0.2; if (D.cam) { D.cam.x = p.x; D.cam.y = p.y - 3; } }); await T.run(0.8, 10); }
      else if (what === 'weighgate') { await T.run(1.6, 10); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.plates) return; md.plates[0].w = 3; md.plates[0].lock = true; md.S.locked = 1; const E = D.M.marks.E[0]; D.me.x = E.x; D.me.y = E.y + 5; if (D.cam) { D.cam.x = E.x; D.cam.y = E.y + 3; } }); await T.run(0.6, 10); }
      else if (what === 'tide') { await T.run(1.6, 10); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.S) return; const gt = md.gates[0]; D.me.x = (gt.x0 + gt.x1) / 2 - 1; D.me.y = gt.y + 4; md.S.intro = false; md.S.started = true; md.S.grace = 0; md.S.tideY = D.me.y + 3.2; if (D.cam) { D.cam.x = D.me.x; D.cam.y = D.me.y - 1; } }); await T.run(0.5, 10); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; md.S.tideY = D.me.y + 3.2; }); }
      else if (what === 'siege') { await T.run(1.6, 10); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.lotus) return; md.lotus[0].ch = 1; md.lotus[1].ch = 0.6; md.lamp.light = 70; md.S.intro = false; md.S.waveT = 0.1; D.me.x = md.lamp.x - 2; D.me.y = md.lamp.y + 2.5; }); await T.run(3.0, 14); await T.M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.boss) m.frozen = 99; }); }
      else if (what === 'boss') { await T.run(2.5, 12); }
      else if (what.startsWith('aprop')) { const k = +what.slice(5); await T.run(1.5, 12); const r = await T.M(k => { const D = window.__pp.arc.game._dbg, FD = D.FD, S = FD && FD.S; if (!S) return null; const L = S.props || [], p = L[Math.max(0, k) % Math.max(1, L.length)]; if (!p) return { n: 0 }; D.me.x = p.x + 0.5; D.me.y = p.y + 2.6; for (const m of D.mons) m.frozen = 99; return { kind: p.kind, n: L.length }; }, k); console.log(name, JSON.stringify(r)); await T.run(1.0, 12); }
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
