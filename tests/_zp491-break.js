// v491 ZP: every standing piece of Rift 12 breaks, but the machines, the doors and the puzzles' pieces.
// On each of the eight stages: list everything standing; hit every breakable piece AS A PLAYER (the pet put beside it, a tap on its
// PICTURE: tapAt -> the pet's own normal attack) until it breaks; report any that cannot be broken, any standing thing that is neither
// breakable nor on the allowed list, any break that joins two walkable areas (a way off an island / through a lot), and page errors.
//   HTML=<test.html> /home/claude/work/slot.sh node tests/_zp491-break.js [stages=0,1,2,3,4,5,6,7]
//   env: NOWEBGL=1 (no WebGL at all) · LOWFX=1 · RM=1 (reduced motion) · GL=1 (GPU painter: slow) · KIT=claw|zap|boom (the normal
//        attack swapped for the shadow claw / spark / boomerang) · MAX=n (pieces tried per stage, default all) · SHOT=<png> (a still)
const { open } = require('/home/claude/work/wc/enter.js');
const ALLOWED = { isle: 'traversal device (zip / launch / zoom end)', cathdoors: 'door to the next level', cathwindow: 'puzzle: a district window (shows its turn)', cathcoffin: 'puzzle: the model coffin',
  station: 'puzzle control (station / plinth / socket / dais / seal / stair)', gate: 'puzzle: Irix\'s gate', ped: 'puzzle: a pedestal', feedpylon: 'puzzle: Ulthess\'s pylon', cathgate: 'puzzle: Orryg\'s gate', cathped: 'puzzle: Orryg\'s pedestal',
  cathanchor: 'puzzle: Orryg\'s anchor', corpse: 'the fallen boss', remains: 'the fallen boss', shrine: 'interaction: a shrine (walked into)', trap: 'hazard (trap)', exit: 'door to the next level' };
(async () => {
  const html = process.env.HTML || '/home/claude/work/zp/test-zp491.html', stages = (process.argv[2] || '0,1,2,3,4,5,6,7').split(',').map(Number), KIT = process.env.KIT || '';
  const T = await open({ html, gl: process.env.GL ? true : process.env.NOWEBGL ? false : undefined, noWebGL: !!process.env.NOWEBGL, lowFx: !!process.env.LOWFX, rm: !!process.env.RM, dpr: +process.env.DPR || 1 });
  let bad = 0; const sum = [];
  for (const st of stages) {
    await T.stage(st); await T.run(1.2); await T.killAll();
    // (the dungeons hold most of their monsters back and send them in as the live ones fall: none held back, the field cleared again,
    //  so every tap goes to the piece and not to a monster crowding the pet)
    await T.M(() => { const D = window.__pp.arc.game._dbg; if (D.g.reserve) D.g.reserve.length = 0; }); await T.killAll(); await T.run(0.6);
    if (KIT) await T.M(k => { const D = window.__pp.arc.game._dbg, key = { claw: 'shadowclaw', zap: 'sparkzap', boom: 'n_boomerang' }[k]; D.setKit('normal', Object.assign({}, D.KITR.normal, { key })); }, KIT);
    // the city's buildings stand inside the model: go down into it (guards cleared)
    if (st === 1) { await T.M(() => { const D = window.__pp.arc.game._dbg, mod = D.RIFT.self.mod; if (mod && mod.descend) { mod.S.where = 'gallery'; mod.descend(); } }); await T.run(2); }
    const inv = await T.M(() => { const D = window.__pp.arc.game._dbg, R = D.RIFT, cnt = a => { const o = {}; for (const k of a) o[k] = (o[k] || 0) + 1; return o; };
      const ex = D.RES && D.RES.extra ? D.RES.extra : [];
      const objs = R.objs.map(o => (o.cathSculpt ? 'sculpt(prop)' : o.zpE ? 'cathbld(extra)' : o.isStation ? (o.kind === 'cathseal' || o.kind === 'cathstair' || o.kind === 'cathback' ? 'station' : 'station') : o.kind || '?'));
      return { name: R.self.S.name, biome: D.F.biome, props: cnt(D.propList.map(p => p.kind)), bodies: D.RES && D.RES.bodies ? D.RES.bodies.length : -1, pots: cnt(D.pots.map(p => p.kind)), extras: ex.length, objs: cnt(objs),
        fd: D.FD ? cnt(D.FD.S.props.map(p => p.kind)) : {}, shrines: D.shrines.length, traps: cnt(D.traps.map(t => t.kind)), exit: !!R.exit }; });
    // standing things that are neither breakable nor allowed
    const unknown = []; for (const k in inv.objs) { if (k === 'sculpt(prop)' || k === 'cathbld(extra)') continue; if (!ALLOWED[k]) unknown.push(k); } for (const k in inv.fd) if (!ALLOWED[k]) unknown.push('fiend:' + k);
    const before = await T.M(() => { const D = window.__pp.arc.game._dbg, M = D.M, MW = M.MW, MH = M.MH, lab = new Int32Array(MW * MH).fill(-1); let n = 0;
      for (let k = 0; k < MW * MH; k++) { if (lab[k] >= 0 || !D.walkAt(k % MW, (k / MW) | 0)) continue; const q = [k]; lab[k] = n; while (q.length) { const c = q.pop(), x = c % MW, y = (c / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue; const kk = yy * MW + xx; if (lab[kk] < 0 && D.walkAt(xx, yy)) { lab[kk] = n; q.push(kk); } } } n++; }
      window.__zpLab = lab; const solid = []; if (D.RES && D.RES.extra) for (let k = 0; k < MW * MH; k++) if (M.props.get(k) === 'blank') solid.push(k); window.__zpBlank = solid; return { comps: n, blank: solid.length }; });
    // hit every breakable as a player
    const res = await T.M(async ([MAX, KITK]) => { const D = window.__pp.arc.game._dbg, M = D.M, me = D.me, B = window.CATH_BREAKS, X = (B && B.live && B.live.X) || (window.CATH_PROPS && window.CATH_PROPS.L && window.CATH_PROPS.L.X), BF = window.BREAK_FX;
      const frame = () => new Promise(r => requestAnimationFrame(r)), wait = async s => { const g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 8000) { await frame(); me.hp = D.ST.hp; } };
      const scr = (wx, wy) => X ? [X.sx(wx), X.sy(wy)] : null;
      const picH = (k, v) => { try { const CS = window.CATH_SCULPT, CP = window.CATH_PROPS; if (CS && CS.DEF && CS.DEF[k]) return (CS.DEF[k].ext || [1, 2])[1]; if (CP && CP.DEF && CP.DEF[k] && CP.DEF[k].box) return Math.max(0.6, -CP.DEF[k].box(CP.vOf ? CP.vOf(k, v).pv : 0)[1]); } catch (e) {} return 0.6; };
      const list = D.propList.filter(p => !p.broken).map(p => ({ p, what: p.kind, kind: 'prop' })).concat(D.pots.filter(p => !p.broken).map(p => ({ p, what: p.kind, kind: 'pot' }))).concat((D.RES.extra || []).filter(e => !e.broken).map(e => ({ p: e, what: e.kind, kind: 'extra' })));
      const out = { tried: 0, broke: 0, fail: [], side: 0, south: 0, react: 0, fx: 0, solidKept: 0, solidLost: 0, ms: 0 }; const t0 = performance.now();
      const n = Math.min(list.length, MAX || 1e9);
      for (let i = 0; i < n; i++) { const L = list[i], p = L.p; out.tried++;
        const h = L.kind === 'extra' ? (p.B ? p.B.h : 1.5) : picH(p.kind, p.v | 0), cy = p.y - Math.min(2.2, h * 0.55);   // (the middle of its PICTURE, whatever the build knows of bodies)
        // spots: beside it first (the picture is tapped from the side), then below it; floor the pet can stand on
        const R0 = L.kind === 'extra' ? [2.4, 3.2, 4.2] : KITK === 'claw' ? [1.3, 1.7] : [1.8, 2.6, 3.4];
        const spots = []; for (const r of R0) for (const [dx, dy, tag] of [[1, -0.2, 'side'], [-1, -0.2, 'side'], [0.7, 0.7, 'south'], [-0.7, 0.7, 'south'], [0, 1, 'south'], [1, 0.5, 'side'], [-1, 0.5, 'side'], [0, -1, 'north']]) { const x = p.x + dx * r, y = p.y - 0.3 + dy * r; if (D.walkAt(Math.floor(x), Math.floor(y)) && D.walkAt(Math.floor(x + 0.3), Math.floor(y)) && D.walkAt(Math.floor(x - 0.3), Math.floor(y))) spots.push([x, y, tag]); }
        if (L.kind === 'extra' && p.B && D.RIFT.self.mod && D.RIFT.self.mod.DC) { const P0 = D.RIFT.self.mod.DC[p.B.d]; for (const [dx, dy] of [[0, 0], [-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) spots.push([P0.x + dx, P0.y + dy, 'plaza']); }   // (the city: from its district's plaza)
        let ok = false, how = null, hp0 = p.hp, reacted = false;
        for (const [x, y, tag] of spots) { if (p.broken) break; me.x = x; me.y = y; me.vx = me.vy = 0; await wait(0.25); const hpS = p.hp;
          for (let k = 0; k < 30 && !p.broken; k++) { const s = scr(p.x, cy); if (!s) break; D.tapAt(s[0], s[1]); await wait(0.36); if (p.flash > 0 || p.hp < hp0) reacted = true; if (k >= (L.kind === 'extra' ? 14 : 5) && p.hp === hpS) break; }
          if (p.broken) { ok = true; how = tag; } }
        if (!ok) { await wait(0.6); if (p.broken) { ok = true; how = 'late'; } }   // (a shot still in the air)
        if (reacted) out.react++;
        if (ok) { out.broke++; out[how] = (out[how] || 0) + 1; } else out.fail.push(L); L.note = L.what + '@' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ' hp ' + p.hp + ' spots ' + spots.length; }
      // (a city building can fall to the shots aimed at a later one: its lot's nearest standing building takes each shot)
      await wait(0.6); out.fail = out.fail.filter(L => { if (L.p.broken) { out.broke++; out.later = (out.later || 0) + 1; return false; } return true; }).map(L => L.note);
      if (BF && BF.stats) out.fx = BF.stats().t > 0 ? 1 : 0;
      // the lots of the broken buildings stay solid
      if (window.__zpBlank) for (const k of window.__zpBlank) { if (M.props.get(k) !== 'blank') continue; if (!D.walkAt(k % M.MW, (k / M.MW) | 0)) out.solidKept++; else out.solidLost++; }
      out.ms = Math.round(performance.now() - t0); out.cb = B ? Object.assign({}, B.STATS) : null; out.cp = window.CATH_PROPS ? { breaks: window.CATH_PROPS.STATS.breaks } : null; return out; }, [+process.env.MAX || 0, KIT]);
    // no break joined two walkable areas that were apart
    const joins = await T.M(() => { const D = window.__pp.arc.game._dbg, M = D.M, MW = M.MW, MH = M.MH, lab = window.__zpLab, out = [];
      for (const p of D.propList) { if (!p.broken) continue; const x = p.k % MW, y = (p.k / MW) | 0, ls = new Set(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue; const l = lab[yy * MW + xx]; if (l >= 0) ls.add(l); } if (ls.size > 1) out.push(p.kind + '@' + x + ',' + y + ' joins ' + [...ls].join('+')); }
      const I = M.isles; let isl = null; if (I && I.of) { isl = []; for (const p of D.propList) { if (!p.broken) continue; const x = p.k % MW, y = (p.k / MW) | 0, ids = new Set(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const kk = (y + dy) * MW + x + dx; if (D.walkAt(x + dx, y + dy) && I.of[kk] >= 0) ids.add(I.of[kk]); } if (ids.size > 1) isl.push(p.kind + '@' + x + ',' + y); } }
      return { joins: out, isl }; });
    if (process.env.SHOT && st === stages[0]) await T.shot(process.env.SHOT);
    const fails = res.fail.length + unknown.length + joins.joins.length + (joins.isl ? joins.isl.length : 0) + res.solidLost;
    bad += fails;
    console.log(`stage ${st} ${inv.name} (${inv.biome}) props ${JSON.stringify(inv.props)} bodies ${inv.bodies} pots ${JSON.stringify(inv.pots)} extras ${inv.extras}`);
    console.log(`   standing objects ${JSON.stringify(inv.objs)} fiend ${JSON.stringify(inv.fd)} shrines ${inv.shrines} traps ${JSON.stringify(inv.traps)} exit ${inv.exit}`);
    console.log(`   hit as a player: ${res.broke}/${res.tried} broke (side ${res.side || 0}, south ${res.south || 0}, north ${res.north || 0}, plaza ${res.plaza || 0}, late ${res.late || 0}, by a later piece's shots ${res.later || 0}), reacted ${res.react}, ${res.ms} ms; lots kept solid ${res.solidKept}${res.solidLost ? ' LOST ' + res.solidLost : ''}; CATH_BREAKS ${JSON.stringify(res.cb)}`);
    if (res.fail.length) console.log('   CANNOT BREAK: ' + res.fail.join(' | '));
    if (unknown.length) console.log('   NEITHER BREAKABLE NOR ALLOWED: ' + unknown.join(', '));
    if (joins.joins.length) console.log('   A BREAK JOINS AREAS: ' + joins.joins.join(' | '));
    if (joins.isl && joins.isl.length) console.log('   A BREAK JOINS ISLANDS: ' + joins.isl.join(' | '));
    sum.push([st, res.broke + '/' + res.tried, fails]);
  }
  console.log('page errors:', JSON.stringify(T.errors.slice(0, 5)));
  console.log(bad || T.errors.length ? 'FAIL ' + JSON.stringify(sum) : 'ALL OK ' + JSON.stringify(sum));
  await T.browser.close();
})();
