// v482 KE: shots of the Choir Before Creation's lands, far views, props, pads and beat previews, trial pieces, doors and arenas
// -> shots/v482-KE/<TAG>-<scene>.png (TAG 'gpu' with the painter, 'old' with OFF=1: the old 2D art, for the 2D | GPU sheets)
// env: HTML, TAG, DPR (3), ONLY (comma list of scenes), OFF=1 (__CHOP = 0, __CHSKY = 0), LOWFX, NOGL, FR (frames before a shot)
const { open } = require('./_ke-lib');
const SCENES = [   // [scene, stage, what]
  ['threshold-wide', 0, 'wide'], ['threshold-rim', 0, 'rim'], ['threshold-props', 0, 'props'], ['threshold-beats', 0, 'beats'],
  ['score', 1, 'score'], ['score-gate', 1, 'gate'],
  ['tammor', 2, 'boss'],
  ['breathworks', 4, 'breath'], ['breath-horns', 4, 'horns'],
  ['veyra', 5, 'boss'],
  ['held', 7, 'held'],
  ['heart', 8, 'boss'] ];
(async () => {
  const tag = process.env.TAG || 'gpu', only = process.env.ONLY ? process.env.ONLY.split(',') : null, dir = 'v482-KE', t00 = Date.now();
  const T = await open({ dpr: +(process.env.DPR || 3), lowFx: !!process.env.LOWFX, noGL: !!process.env.NOGL, noWebGL: !!process.env.NOGL, off: process.env.OFF === '1', fast: true });
  if (process.env.OFF === '1') await T.M(() => { window.__CHOP = 0; window.__CHSKY = 0; });
  console.log('opened', ((Date.now() - t00) / 1000).toFixed(0) + 's');
  let last = -1;
  for (const [name, si, what] of SCENES) { if (only && !only.includes(name)) continue; const t0 = Date.now();
    try {
      if (si !== last) { await T.stage(si); last = si; console.log('  stage', si, 'in play', ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
      await T.freeze(); await T.M(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; const md = D.RIFT.self.mod; if (md && md.S) md.S.intro = false; });
      if (what === 'wide') { await T.run(1.2, 10); }
      else if (what === 'rim' || what === 'props') { await T.run(0.8, 10); const r = await T.toProp(what === 'rim' ? ['pipecolumn', 'pipearch', 'pipespiral', 'greathorn'] : ['drumstack', 'gaugepost', 'bellows', 'conduit', 'bellframe', 'tuningfork', 'bonehorn']); console.log(name, JSON.stringify(r)); await T.run(1.6, 12); }
      else if (what === 'beats') { await T.M(() => { const D = window.__pp.arc.game._dbg, X = D.RIFT.self.amb.C.X, me = D.me, CH = window.__pp.CHO || (typeof CHO !== 'undefined' ? CHO : null); const C = window.CHO_PIECES ? null : null; void C;
          const K = X.rift && X.rift.self && X.rift.self.amb && X.rift.self.amb.CHO || D.RIFT.self.amb.CHO; if (!K) return;
          K.phrase(X, [{ shape: 'ring', x: me.x, y: me.y - 1, r0: 1.6, r1: 3.0 }, { shape: 'lane', x: me.x - 5, y: me.y + 2.5, a: 0, len: 10, w: 1.8 }, { shape: 'cone', x: me.x + 4, y: me.y - 4, a: 2.4, len: 5, spread: 0.5 }], { lead: 2.6, gap: 0.8 });
          K.beat(X, { shape: 'disc', x: me.x - 3.5, y: me.y - 3.2, r1: 1.6, n: 4, t: 3.6, echo: true }); K.beat(X, { shape: 'sector', x: me.x + 3, y: me.y + 3, r0: 0.8, r1: 2.6, a0: -0.4, a1: 1.0, n: 5, t: 4.0, hush: true }); void CH; });
        await T.run(1.4, 10); }
      else if (what === 'score') { await T.run(1.0, 10); await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (md && md.tab) { D.me.x = md.tab.x + 1.5; D.me.y = md.tab.y + 3.2; if (D.cam) { D.cam.x = md.tab.x; D.cam.y = md.tab.y; } } }); await T.run(0.8, 10); }
      else if (what === 'gate') { await T.M(() => { const D = window.__pp.arc.game._dbg, o = D.RIFT.objs.find(q => q.kind === 'horngate'); if (o) { D.me.x = o.x + 0.5; D.me.y = o.y + 3.2; } }); await T.run(0.8, 10); }
      else if (what === 'breath' || what === 'horns') { await T.run(0.8, 10); await T.M(w => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.S) return; md.S.drainOpen = false; md.S.shut = [true, false]; md.S.blocked = false; md.S.nested = false; md.S.cleared = true;
          if (w === 'breath') { D.me.x = 16.5; D.me.y = 24.5; } else { const h = md.horns[0]; D.me.x = h.x + 2; D.me.y = h.y + 4; } }, what); await T.run(2.2, 12); }
      else if (what === 'held') { await T.M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; if (!md || !md.pad) return; md.pad.charge = 17; D.me.x = md.pad.x; D.me.y = md.pad.y + 0.4; }); await T.run(1.0, 10); }
      else if (what === 'boss') { await T.run(2.6, 14); }
      await T.frames(+(process.env.FR || 10));
      await T.M(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); await T.frames(2);
      await T.shot(dir, `${tag}-${name}`);
    } catch (e) { console.log(name, 'ERR', String(e).slice(0, 300)); }
    console.log(name, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  console.log('errors', JSON.stringify(T.errors.slice(0, 6)), 'total', ((Date.now() - t00) / 1000).toFixed(0) + 's');
  await T.browser.close();
})();
