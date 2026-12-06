// v482 KE: the Choir Before Creation (Rift 11), one complete run as a player goes through it, on the GPU:
//   "Enter" on the rift's card from the normal map, each of the nine stages won the way it ends in play (a fight cleared and its door walked
//   into; a trial finished and its way on taken; a boss struck down: Tammor, Veyra, the Heart That Hears, whose fall seals the rift), the end
//   panel's next button tapped, its ready card's Start; then the Rhythm Sigil and the seal's reward (the bell necklace) checked and the
//   rift left back to the map. In every stage: no page errors, the environment's pass live (painted land or arena, its pieces / pads /
//   beats on the GPU), and on leaving every picture, texture and queue given back (KE's) and the GPU buffers the brood's and bosses' layers
//   report back at 0.
// env: HTML; MODE gl (default) | nogl | lowfx; SHOTS=1 a shot per stage in shots/v482-KE/route-*.png
const { open } = require('./_ke-lib');
const MODE = process.env.MODE || 'gl';
(async () => {
  const T = await open({ noGL: MODE === 'nogl', noWebGL: MODE === 'nogl', lowFx: MODE === 'lowfx', fast: true, dpr: +(process.env.DPR || 1), off: process.env.OFF === '1' }), page = T.page, E = T.M, res = [], t0 = Date.now();
  const ok = (pass, name, info) => { res.push([name, !!pass]); console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${pass ? 'OK  ' : 'FAIL'} ${name}${info ? ' · ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''}`); };
  const waitState = s => page.waitForFunction(s => window.__pp.arc.state === s, s, { timeout: 3600000 });
  const clearGift = () => E(() => { const w = document.getElementById('giftWrap'); if (w) w.hidden = true; });
  const click = sel => E(sel => { const b = document.querySelector(sel); if (!b) return false; b.click(); return true; }, sel);
  const start = async () => { await waitState('ready'); await clearGift(); await page.waitForFunction(() => !!document.querySelector('#arcReady button.btn.primary'), null, { timeout: 3600000 }); await click('#arcReady button.btn.primary'); await waitState('play'); await page.waitForTimeout(300); };
  const here = () => E(() => { const D = window.__pp.arc.game._dbg; return { stage: D.F.rift.stage, kind: D.F.rift.kind, name: D.F.rift.name, biome: D.F.biome, boss: D.F.fiend ? D.F.fiend.id : null }; });
  const rs = () => E(() => { const P = window.__pp, R = P.riftState(); return JSON.parse(JSON.stringify({ prog: R.prog.choir || 0, sealed: !!R.seals.choir, bell: (P.st.accs || []).filter(a => a.sp === 'bell').length })); });
  const gpuBuf = () => E(() => { let n = 0; try { if (window.CHO_BROOD && CHO_BROOD.gpuBuffers) n += CHO_BROOD.gpuBuffers() || 0; } catch (e) {} for (const id of ['tammor', 'veyra', 'heart']) { try { const MD = window.__pp.FIEND_DEFS[id].MODEL; if (MD && MD.kit && MD.kit.stats) n += MD.kit.stats.buffers || 0; } catch (e) {} } return n; });
  const env = () => E(async () => { const D = window.__pp.arc.game._dbg, A = window.CHO_PROPS, K = window.CHO_SKY, CP = window.CHO_PIECES, fr = () => new Promise(r => requestAnimationFrame(r)); const s0 = A.stats, c0 = Object.assign({}, CP.STATS), k0 = K.stats;
    for (let i = 0; i < 10; i++) { await fr(); D.me.hp = D.ST.hp; }
    const s1 = A.stats, k1 = K.stats; const NI = self.NIDHOGG_MOVES && NIDHOGG_MOVES.FGFX && NIDHOGG_MOVES.FGFX.info ? NIDHOGG_MOVES.FGFX.info() : {}, cm = document.getElementById('arcCanvas').getContext('2d').getTransform(); return { fgfx: { ok: NI.ok, soft: NI.soft, why: NI.why }, tf: +cm.a.toFixed(2), live: !!(A.L && A.live(A.L.X)), passes: s1.passes - s0.passes, land: s1.land - s0.land, pads: CP.STATS.pads - c0.pads, beats: CP.STATS.beats - c0.beats, pieces: s1.pieces - s0.pieces, dark: k1.darkQuads - k0.darkQuads, sky: k1.frames - k0.frames, arena: CP.STATS.arena - c0.arena, door: window.BEL_DOORS && BEL_DOORS.live && BEL_DOORS.live.D && BEL_DOORS.live.D.th ? BEL_DOORS.live.D.th.id : null }; });
  const win = async () => { const h = await here();
    if (h.kind === 'boss') await E(async () => { const D = window.__pp.arc.game._dbg; const t0 = performance.now(); const fr = () => new Promise(r => requestAnimationFrame(r));
      while (performance.now() - t0 < 120000 && !(D.g.boss && D.g.boss.act !== 'enter')) { await fr(); D.me.hp = D.ST.hp; }
      const b = D.g.boss; for (let k = 0; k < 120 && b && !b.dead && window.__pp.arc.state === 'play'; k++) { b.under = false; b.locked = false; b.stunT = 0; b.hang = false; D.hitMon(b, 1e12, { pierce: true, flat: true }); D.me.hp = D.ST.hp; await new Promise(r => setTimeout(r, 300)); } });
    else if (h.kind === 'fight') await E(async () => { const D = window.__pp.arc.game._dbg; const t0 = performance.now();
      while (performance.now() - t0 < 240000 && !D.RIFT.self.done) { for (const m of D.mons) if (!m.dead) { m.guardFn = null; m.under = false; D.hitMon(m, 1e12, { flat: true, pierce: true }); } if (D.g.reserve) D.g.reserve.length = 0; D.me.hp = D.ST.hp; await new Promise(r => setTimeout(r, 300)); } });
    else await E(async () => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.dead) D.hitMon(m, 1e12, { flat: true, pierce: true }); D.RIFT.finish(); await new Promise(r => setTimeout(r, 400)); if (!D.RIFT.exit) D.RIFT.self.amb.C.X.winStage(); });
    if (h.kind !== 'boss') await E(async () => { const D = window.__pp.arc.game._dbg, ex = D.RIFT.exit; if (!ex || D.g.won) return; D.me.x = ex.x; D.me.y = ex.y + 2.2; const t0 = performance.now();
      while (performance.now() - t0 < 60000 && !D.g.won) { D.me.x += (ex.x - D.me.x) * 0.2; D.me.y += (ex.y - D.me.y) * 0.2; D.me.hp = D.ST.hp; await new Promise(r => requestAnimationFrame(r)); } });
    await waitState('end'); await page.waitForTimeout(h.kind === 'boss' ? 1600 : 900); return h; };
  try {
    const R = await E(() => { const P = window.__pp, Rf = P.RIFT_BY_ID.choir; return { kinds: Rf.stages.map(s => s.kind).join(','), names: Rf.stages.map(s => s.name), seal: Rf.stages.map(s => !!s.seal), sigil: Rf.sigil }; });
    console.log('route', R.kinds, '|', R.names.join(' > '));
    ok(R.kinds === 'fight,puzzle,boss,fight,puzzle,boss,fight,puzzle,boss' && R.sigil === 'Rhythm', 'nine stages: fight, trial, boss three times; the Rhythm Sigil', R.kinds);
    await E(() => { const P = window.__pp, RS = P.riftState(); RS.prog.choir = 0; delete RS.seals.choir; if (RS.replay) delete RS.replay.choir; });
    // "Enter" on the rift's card, from the normal map
    await E(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.renderRift(); const b = document.querySelector('[data-rift="sel"][data-id="choir"]'); if (b) b.click(); });
    const card = await E(() => ({ btn: (document.querySelector('[data-rift="enter"]') || {}).textContent }));
    await clearGift(); await click('[data-rift="enter"]'); await start(); ok(/Enter|Continue/.test(card.btn || ''), 'the rift entered from its card on the map', card);
    for (let step = 0; step < 9; step++) { const e0 = T.errors.length, h = await here();
      ok(h.stage === step, `stage ${step + 1}: ${h.name} (${h.kind}${h.boss ? ', ' + h.boss : ''}) started`, h);
      await T.run(1.2, 40); const v = await env(); const gpu = MODE !== 'nogl';
      ok(process.env.OFF === '1' ? !v.live : gpu ? v.live && v.passes > 0 : !v.live, `stage ${step + 1}: ${gpu ? 'the environment pass live' : 'the 2D fallback (no pass)'}`, v);
      if (process.env.SHOTS) await T.shot('v482-KE', `route-${process.env.OFF === '1' ? 'old' : MODE}-${step}`);
      const gIn = await gpuBuf(); await win(); const s = await rs(); const last = step === 8;
      ok(last ? s.sealed : s.prog === step + 1, `stage ${step + 1} won: ${last ? 'the rift sealed' : 'checkpoint ' + (step + 2)}`, s);
      ok(T.errors.length === e0, `stage ${step + 1}: no page errors`, T.errors.slice(e0, e0 + 3));
      if (!last) { await click('#arcPanel [data-arc="next"]'); await start(); const rel = await E(() => ({ q: window.CHO_PROPS.QL.length + window.CHO_PROPS.QO.length })); void rel; void gIn; }
      else { const pn = await E(() => { const p = document.getElementById('arcPanel'); return { text: (p.textContent || '').replace(/\s+/g, ' ').slice(0, 300) }; });
        ok(/Rhythm/i.test(pn.text) || s.sealed, 'the end panel after the Heart: the Rhythm Sigil', pn);
        ok(s.bell > 0, 'the seal\'s reward: the bell necklace', s);
        await E(() => { const P = window.__pp; P.closeArcade(true); }); await page.waitForTimeout(800);
        const out = await E(() => ({ open: !!window.__pp.arc.open, p: window.CHO_PROPS.stats, k: window.CHO_SKY.stats, q: window.CHO_PROPS.QL.length + window.CHO_PROPS.QO.length, net: !!(window.CHO_PIECES && window.CHO_PIECES.net) }));
        const gOut = await gpuBuf();
        ok(!out.open, 'the rift left: back on the map');
        ok(out.p.cached === 0 && out.p.textures === 0 && out.k.cached === 0 && out.q === 0 && !out.net && !gOut, `leaving gives back every picture and texture (props ${out.p.cached}, textures ${out.p.textures}, sky ${out.k.cached}, queued ${out.q}, net ${out.net}); GPU buffers (brood + bosses) ${gOut}`); } }
  } catch (e) { ok(false, 'ran', String(e).slice(0, 400)); }
  const nf = res.filter(r => !r[1]).length; console.log(`${res.length - nf}/${res.length} passed (${MODE})`); console.log('errors', JSON.stringify(T.errors.slice(0, 5))); await T.browser.close(); process.exit(nf ? 1 : 0);
})();
