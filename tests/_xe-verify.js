// v484 XE: checks of the environment's hooks that pictures alone do not prove (env: HTML). In stage 0: the coffin's rim key ('city'),
// a CATH.hold ring and a CATH.tell lane drawn on the GPU (stamped .gpu = the frame, so 20zzk's 2D stays away), the queue recorder
// carrying calls the painter has beyond the usual (shape with 14 arguments, sshadow) without a hook error; in stage 2: the giant
// worlds' orbit after set('orbit', 1); the sealing's quiet (set('still', 1): eyes shut, worlds stop); the constellation's four stars.
const { open } = require('./_xe-lib');
(async () => { const T = await open({ dpr: 1, fast: true }); const out = {}; const ok = (k, v) => { out[k] = v; };
  await T.stage(1) /* v485 YC: the coffin, stage 1 of the nine (was 0) */; await T.freeze(); await T.run(1, 20);
  ok('city', await T.M(async () => { const S = window.CATH_SKY, D = window.__pp.arc.game._dbg; S.set('city', 1); const fr = () => new Promise(r => requestAnimationFrame(r)); const g0 = D.g.t; while (D.g.t - g0 < 2.2) await fr(); const v = S.get('city'); S.set('city', 0); return +v.toFixed(2); }));
  ok('marks', await T.M(async () => { const D = window.__pp.arc.game._dbg, X = D.X, C0 = (D.RIFT && D.RIFT.self && D.RIFT.self.amb && D.RIFT.self.amb.CATH) || (typeof CATH !== 'undefined' ? CATH : window.CATH), me = D.me, fr = () => new Promise(r => requestAnimationFrame(r)); if (!C0 || !C0.hold) return 'no CATH.hold';
    const XX = X; const h = C0.hold(XX, { x: me.x + 1.5, y: me.y, r: 1.1, need: 2, sym: 'eye', label: 'TEST' }); const p = C0.tell(XX, { shape: 'lane', x: me.x - 3, y: me.y + 2, a: 0, len: 5, w: 1.2, t: 2.5, n: 1 });
    const P = window.CATH_PIECES.STATS, h0 = P.holds, t0 = P.tells; for (let i = 0; i < 6; i++) await fr(); const C = C0.ctx(XX); const r = { holdGpu: h.gpu === C.fr || h.gpu === C.fr - 1, tellGpu: p.gpu === C.fr || p.gpu === C.fr - 1, holdsLaid: P.holds - h0, tellsLaid: P.tells - t0 }; C0.unhold(XX, h); return r; }));
  ok('recorder', await T.M(async () => { const A = window.CATH_PROPS, fr = () => new Promise(r => requestAnimationFrame(r)); let warned = 0; const ow = console.warn; console.warn = (...a) => { if (String(a[0]).includes('CATH_PROPS')) warned++; return ow.apply(console, a); };
    const W = innerWidth, H = innerHeight, f = (Q) => { Q.shape(0, W / 2, H / 2, 20, 0, 0, 20, '#ffffff', 0.01, 0, 0, 0, 1, 2); Q.sshadow(W / 2, H / 2, 20, 10, 0.01); return 2; }; A.onGround.push(f); const f0 = A.stats.folded, h0 = A.stats.hooked;
    A.ql('shape', 0, W / 2, H / 2, 20, 0, 0, 20, '#ffffff', 0.01, 0, 0, 0, 1, 2); for (let i = 0; i < 4; i++) await fr(); A.onGround.splice(A.onGround.indexOf(f), 1); console.warn = ow; return { hooked: A.stats.hooked - h0 >= 8, folded: A.stats.folded - f0, warned }; }));
  if (process.env.ONLY0) { console.log(JSON.stringify(out)); console.log('errors', JSON.stringify(T.errors.slice(0, 6))); await T.browser.close(); return; }
  await T.stage(4) /* v485 YC: the orrery, stage 4 of the nine (was 2) */; await T.freeze(); await T.run(1, 20);
  ok('orbit', await T.M(async () => { const S = window.CATH_SKY, D = window.__pp.arc.game._dbg, fr = () => new Promise(r => requestAnimationFrame(r)); const o0 = S.orb; S.set('orbit', 1); const g0 = D.g.t; while (D.g.t - g0 < 3) await fr(); const r = { orbit: +S.get('orbit').toFixed(2), turned: +(S.orb - o0).toFixed(3) }; return r; }));
  ok('still', await T.M(async () => { const S = window.CATH_SKY, D = window.__pp.arc.game._dbg, fr = () => new Promise(r => requestAnimationFrame(r)); S.set('still', 1); const g0 = D.g.t; while (D.g.t - g0 < 2.5) await fr(); const o1 = S.orb; const g1 = D.g.t; while (D.g.t - g1 < 1) await fr(); return { still: +S.get('still').toFixed(2), orbAfter: +(S.orb - o1).toFixed(4) }; }));
  ok('constellation', await T.M(() => { const P = window.CATH_PROPS.constel(); return P.length; }));
  console.log(JSON.stringify(out)); console.log('errors', JSON.stringify(T.errors.slice(0, 6))); await T.browser.close(); })();
