// (tests/_earth-cc-studio.js) what 20k2e / 20k2f need of the game, so that the studio plays the REAL cast: its lists, its timing, its random numbers
var arc = { dpr: 2 }, ELEM_IMPL = { earth: { strong: {}, ult: { kingdom() {} } } }, fxSprite = () => document.createElement('canvas'), glowSprite = fxSprite;
var CC_STAGE = (ev, K) => { let sd = 4242; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; const list = [], no = () => {}, T = 47, V = { cx: 0, cy: 0 };
  const me = { x: 0, y: 2, dead: false }, mons = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; mons.push({ x: Math.cos(a) * 1.4, y: Math.sin(a) * 1.1, r: 0.4 }); }
  const H = { me, X: { hitMon: no, banner: no, shake: no, flash: no, light: no, hitstop: no, sfx: { hum: no, crash: no, crack: no } }, near: () => mons, walk: (x, y) => ({ x, y }), n: x => Math.round(x), Q: () => 1, living: () => mons, burst: no, ease: { out: u => 1 - Math.pow(1 - u, 3) }, sx: x => x * T, sy: y => y * T, add: f => { f.t = 0; f.log = f.log || []; const L = f.life; f.max = L; list.push(f); return f; } };
  const C = { evo: ev, K, base: 10, tx: 0, ty: 0, dmgO: o => o }; ELEM_IMPL.earth.ult.coronation(C, H); const f = list[0]; let t = 0;
  return { f, H, T, me, mons, to(at) { while (t < at - 1e-6) { t += 1 / 60; f.t = t; f.life = f.max - t; f.update(1 / 60, f); } } }; };
