// v484 XE: where the GPU painter's quads come from in Rift 12's stages: per frame, the vertices drawn per WebGL canvas (FGFX's layer vs
// GLM's), the queued calls by name (CATH_PROPS's ground / over queues), the passes. env: HTML, STAGES (comma list, default 1,4,7: v485's sections), FRAMES (20)
const { open } = require('./_xe-lib');
(async () => { const stages = (process.env.STAGES || '1,4,7' /* v485 YC: the three sections in the nine stages (were 0,2,4) */).split(',').map(Number), FR = +(process.env.FRAMES || 20);
  const T = await open({ dpr: +(process.env.DPR || 2), fast: true }); const RIFT = process.env.RIFT || 'threshold';
  await T.page.evaluate(() => { const C = window.__GLV = { by: new Map() }; for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!P) continue; const p = P.prototype, da = p.drawArrays, de = p.drawElements;
    p.drawArrays = function (m, f, n) { const k = (this.canvas && (this.canvas.__id || (this.canvas.__id = 'cv' + C.by.size + '_' + this.canvas.width + 'x' + this.canvas.height))) || '?'; const e = C.by.get(k) || { arr: 0, el: 0, calls: 0 }; e.arr += n; e.calls++; C.by.set(k, e);
      if (C.st && n >= 6) { const fr = (new Error().stack || '').split('\n').slice(2, 9).map(l => (l.match(/at ([^ ]+)/) || [])[1] || '?').filter(q => !/^(Object\.|Array\.|eval)/.test(q)).slice(0, 4).join('<'); C.st[fr] = (C.st[fr] || 0) + n / 6; }
      return da.apply(this, arguments); };
    p.drawElements = function (m, n) { const k = (this.canvas && (this.canvas.__id || (this.canvas.__id = 'cv' + C.by.size + '_' + this.canvas.width + 'x' + this.canvas.height))) || '?'; const e = C.by.get(k) || { arr: 0, el: 0, calls: 0 }; e.el += n; e.calls++; C.by.set(k, e); return de.apply(this, arguments); }; } });
  for (const si of stages) { if (RIFT === 'threshold') await T.stage(si); else await T.stageRift(RIFT, si); await T.freeze(); await T.run(2, 20);
    const r = await T.M(async FR => { const D = window.__pp.arc.game._dbg, me = D.me; for (const m of D.mons) if (!m.boss) { m.x += 60; m.y += 60; } const fr = () => new Promise(r => requestAnimationFrame(r));
      for (let i = 0; i < 3; i++) await fr(); window.__CATH_QSTAT = {}; window.__GLV.by.clear(); window.__GLV.st = {}; const A = window.CATH_PROPS, s0 = Object.assign({}, A.stats);
      for (let i = 0; i < FR; i++) { me.hp = D.ST.hp; await fr(); }
      const by = {}; window.__GLV.by.forEach((e, k) => { by[k] = { quads: +(e.arr / 6 / FR).toFixed(1), elTris: Math.round(e.el / 3 / FR), calls: +(e.calls / FR).toFixed(1) }; });
      const stk = Object.entries(window.__GLV.st).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, +(v / FR).toFixed(0)]); window.__GLV.st = null; const qs = {}; for (const k in window.__CATH_QSTAT) qs[k] = +(window.__CATH_QSTAT[k] / FR).toFixed(1); window.__CATH_QSTAT = 0; const a = A.stats, per = k => +((a[k] - s0[k]) / FR).toFixed(1);
      return { me: [me.x | 0, me.y | 0], by, stk, queued: qs, passes: per('passes'), over: per('overPasses'), flames: per('flames'), motes: per('motes'), lights: per('lights'), deep: per('deep') }; }, FR);
    console.log('stage', si, JSON.stringify(r)); }
  console.log('errors', JSON.stringify(T.errors.slice(0, 6))); await T.browser.close(); })();
