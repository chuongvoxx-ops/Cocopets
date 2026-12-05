// v481 CE: a route through every Sea of Fallen Colours stage (Rift 10): each loads and plays with no page errors; the land is the painted one
// (its floor, walls, cliffs, bridges; its sea 'col*'), its props painted (no old 2D drawn), the exit is the Belfry's door in the rift's theme
// (std / boss), the trials' pieces painted, the prism crystals painted and lit (their six lines), one broken (its beams fire), a prop of each
// kind breaks (debris, burst, walkable tile, bursts clear), the GPU counters in the busiest moment, and every picture / texture given back
// when the stage is left (and the brood's / bosses' GPU buffers, when their layers report them).
// env: HTML; MODE gl (default) | nogl (no WebGL: the 2D fallback) | lowfx; ONLY (comma list of stage numbers)
const { open } = require('./_ce-lib');
const MODE = process.env.MODE || 'gl', ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
(async () => {
  const T = await open({ noGL: MODE === 'nogl', noWebGL: MODE === 'nogl', lowFx: MODE === 'lowfx', fast: true }), M = T.M, res = [], t0 = Date.now();
  const ok = (name, pass, info) => { res.push([name, !!pass]); console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${pass ? 'OK  ' : 'FAIL'} ${name}${info ? ' · ' + info : ''}`); };
  const gpuBuf = () => M(() => { let n = 0; try { if (window.COL_BROOD && COL_BROOD.gpuBuffers) n += COL_BROOD.gpuBuffers() || 0; } catch (e) {} for (const id of ['grisaille', 'xelvara', 'chromatica']) { try { const MD = window.__pp.FIEND_DEFS[id].MODEL; if (MD && MD.kit && MD.kit.stats) n += MD.kit.stats.buffers || 0; } catch (e) {} } return n; });
  try {
    const n = await M(() => window.__pp.RIFT_BY_ID.colours.stages.length); ok('the rift has ten stages', n === 10, String(n));
    for (let S = 0; S < n; S++) { if (ONLY && !ONLY.includes(S)) continue; const e0 = T.errors.length;
      await T.stage(S); await T.freeze(); await T.run(1.5, 30);
      // (in a land, stand by its nearest edge over the sea so the far view is on screen)
      await M(() => { const D = window.__pp.arc.game._dbg, M2 = D.M, me = D.me; if (D.F.fiend) return; let best = null, bd = 1e9; for (let y = 1; y < M2.MH - 1; y++) for (let x = 1; x < M2.MW - 1; x++) if (M2.G[y * M2.MW + x] === 2) { for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { if (!D.walkAt(x + dx, y + dy)) continue; const d = Math.hypot(x - me.x, y - me.y); if (d < bd) { bd = d; best = [x + dx + 0.5, y + dy + 0.5]; } } } if (best) { me.x = best[0]; me.y = best[1]; } });
      const r = await M(async () => { const P = window.__pp, D = P.arc.game._dbg, A = window.COL_PROPS, K = window.COL_SKY, CP = window.COL_PIECES, F = D.F, B = P.BIOMES[F.biome] || {}, fr = () => new Promise(r => requestAnimationFrame(r)), NG = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX;
        const s0 = A.stats, k0 = K.stats, c0 = Object.assign({}, CP.STATS); let frames = 0; const fl0 = NG && NG.stats ? NG.stats.frames : 0, tt = performance.now();
        const me = D.me; if (F.fiend && D.FD && D.FD.S) { const p = (D.FD.S.props || [])[0]; if (p) { me.x = p.x + 0.5; me.y = p.y + 2.5; } }
        const x0 = me.x, y0 = me.y; while (performance.now() - tt < 3000) { await fr(); frames++; me.hp = D.ST.hp; me.x = x0 + Math.sin(frames * 0.05) * 1.5; me.y = y0; }
        const s1 = A.stats, k1 = K.stats, live = window.BEL_DOORS && window.BEL_DOORS.live, props = (D.propList || []).filter(p => !p.broken), cry = D.mons.filter(m => m.type === 'prismcrystal' && !m.dead).length;
        return { nogap: Array.prototype.indexOf.call(D.M.G, 2) < 0, biome: F.biome, kind: F.rift.kind, name: F.rift.name, fiend: !!F.fiend, gap: B.gap, landFn: !!B.floorFn && B.floorUnder === true, land: s1.land - s0.land, pieces: s1.pieces - s0.pieces, draws: s1.draws - s0.draws, painted: s1.painted, tex: s1.textures, sky: k1.frames - k0.frames, seaQuads: k1.seaQuads - k0.seaQuads, arena: k1.arena, arenaFloor: k1.arenaFloor,
          door: live && live.D && live.D.th ? live.D.th.id + '/' + live.kind : null, propKinds: [...new Set(props.map(p => p.kind))], ready: !!(A.L && A.gpuOK()), cry, lines: CP.STATS.lines - c0.lines, crystals: CP.STATS.crystals, aprops: { arena: CP.STATS.arena, fallback: CP.STATS.fallback },
          frames, gl: { flushesPerFrame: NG && NG.stats ? +((NG.stats.frames - fl0) / frames).toFixed(2) : null, passes: +((s1.passes - s0.passes) / frames).toFixed(2), overPasses: +((s1.overPasses - s0.overPasses) / frames).toFixed(2), foldedPerFrame: +((s1.folded - s0.folded) / frames).toFixed(1) } }; });
      console.log('stage ' + S + ' ' + JSON.stringify(r));
      const gpu = MODE !== 'nogl';
      if (!r.fiend) {
        ok(`stage ${S} (${r.name}): the land painted (floor ${r.land} tiles, ${r.tex} textures) and its sea '${r.gap}' (${r.sky} frames, ${r.seaQuads} sea-light quads)`, r.landFn && /^col(gry|ref|dep)$/.test(r.gap) && (r.sky > 0 || r.nogap) && (!gpu || r.seaQuads > 0 || r.nogap));
        ok(`stage ${S}: props painted (${r.draws} draws) of kinds ${r.propKinds.join(',')}`, r.propKinds.length === 0 || r.painted > 0);
        ok(`stage ${S}: the exit is the Belfry's door in the rift's theme (${r.door})`, !!r.door && /^col/.test(r.door) && (r.door.endsWith(S === 1 || S === 4 || S === 8 ? '/boss' : '/std')));
        if (r.kind === 'trial' || r.kind === 'puzzle') ok(`stage ${S}: the trial's pieces ${gpu ? 'painted (' + r.pieces + ')' : 'their old 2D art'}`, gpu ? r.pieces > 0 && r.ready : !r.ready);
        if (r.cry) { const l0 = await M(() => { const D = window.__pp.arc.game._dbg, CP = window.COL_PIECES, me = D.me; let best = null, bd = 1e9; for (const m of D.mons) { if (m.dead || m.type !== 'prismcrystal') continue; const d = Math.hypot(m.x - me.x, m.y - me.y); if (d < bd) { bd = d; best = m; } } if (best) { me.x = best.x + 0.3; me.y = best.y + 2.2; } return CP.STATS.lines; });
          await T.run(1.2, 30); const c1 = await M(() => ({ lines: window.COL_PIECES.STATS.lines, crystals: window.COL_PIECES.STATS.crystals }));
          ok(`stage ${S}: ${r.cry} prism crystals ${gpu ? 'painted and their six lines lit (' + (c1.lines - l0) + ' line quads by one, ' + c1.crystals + ' pictures)' : 'in their old 2D art'}`, gpu ? c1.lines - l0 > 0 && c1.crystals > 0 : c1.lines === 0); }
      } else { ok(`stage ${S} (${r.name}): the arena's far view is the rift's (${r.arena} skies painted, ${r.arenaFloor} floors)`, r.arena > 0 && r.arenaFloor > 0);
        ok(`stage ${S}: the arena's props painted (${JSON.stringify(r.aprops)})`, r.aprops && r.aprops.arena > 0); }
      ok(`stage ${S}: no page errors`, T.errors.length === e0, JSON.stringify(T.errors.slice(e0, e0 + 3)));
      // a prism crystal broken: its beams fire, its remains lie
      if (r.cry) { const b = await M(async () => { const D = window.__pp.arc.game._dbg, CP = window.COL_PIECES, m = D.mons.find(q => q.type === 'prismcrystal' && !q.dead); const f0 = CP.STATS.fired, b0 = CP.STATS.beams; D.me.x = m.x + 0.5; D.me.y = m.y + 2; D.hitMon(m, 1e9, { flat: true }); for (let i = 0; i < 8; i++) await new Promise(r => requestAnimationFrame(r)); return { fired: CP.STATS.fired - f0, beams: CP.STATS.beams - b0, rem: CP.REM.length }; });
        ok(`stage ${S}: a prism crystal breaks: its six beams fire, its remains lie`, gpu ? b.fired > 0 && b.beams > 0 && b.rem > 0 : true, JSON.stringify(b)); }
      // a prop of each kind breaks
      if (!r.fiend && r.propKinds.length) { const b = await M(() => { const D = window.__pp.arc.game._dbg, A = window.COL_PROPS, out = {}; for (const m of D.mons) if (!m.boss) { m.hp = 1e9; m.frozen = 99; }
          for (const kind of A.KINDS) { const p = (D.propList || []).find(q => q.kind === kind && !q.broken); if (!p) continue; let hits = 0; while (!p.broken && hits < 40) { D.RES.hitProp(p, 'gold', 1); hits++; } out[kind] = { hits, broken: !!p.broken, floor: D.walkAt(Math.floor(p.x), Math.floor(p.y)) }; }
          return { out, bursts: A.BURSTS.length, breaks: A.stats.breaks }; });
        ok(`stage ${S}: props break with debris and a burst, the tile walkable`, Object.values(b.out).every(q => q.broken && q.floor) && b.breaks > 0, JSON.stringify(b));
        await T.run(2.2, 30); const cl = await M(() => window.COL_PROPS.BURSTS.length); ok(`stage ${S}: the breaks' bursts clear`, cl === 0, String(cl)); }
      const gIn = await gpuBuf();
      await M(() => window.__pp.closeArcade(true)); await T.page.waitForTimeout(500);
      const rel = await M(() => ({ p: window.COL_PROPS.stats, s: window.COL_SKY.stats, q: window.COL_PROPS.QL.length + window.COL_PROPS.QO.length }));
      const gOut = await gpuBuf();
      ok(`stage ${S}: leaving gives back every picture and texture (props ${rel.p.cached}, textures ${rel.p.textures}, sky ${rel.s.cached}, queued ${rel.q})`, rel.p.cached === 0 && rel.p.textures === 0 && rel.s.cached === 0 && rel.q === 0 && !gOut, `GPU buffers (brood + bosses) in the stage ${gIn}, after leaving ${gOut}`);
    }
  } catch (e) { ok('ran', false, String(e).slice(0, 300)); }
  const nf = res.filter(r => !r[1]).length; console.log(`${res.length - nf}/${res.length} passed (${MODE})`); console.log('errors', JSON.stringify(T.errors.slice(0, 5))); await T.browser.close(); process.exit(nf ? 1 : 0);
})();
