/* ---------- (v604 AK) Cocopets · Anklets in battle: ANKLETS_RT.make(K) ----------
   The sixth weapon family's runtime, made by the weapon runtime (20b5 DunWeapon) when the played pet carries an Anklet set and
   driven by the same committed-normal listener: one item (one instance, rank, mark, signature, owner) seen as four rings A-D on
   one tilted orbit, sharing one picture (03d2 ANK_ART: one atlas cell drawn with four transforms). Every committed normal advances
   one hit of the eight (the dungeon's normal and its own projectiles are untouched); hit 9 starts again at A:
     1-4  one ring each darts out, cuts the legal target (cap 1) at 0.34 T, and is back in its moving slot by 0.78 T
     5    Fault Line: all four strike one point from four directions (0.40 T), one disc of 1.55 W (cap 4), crack + explosion, dock 0.86 T
     6    Aftershock: all four again from the pet, reversed spin, slam from above (0.44 T), one disc of 1.90 W (cap 5), a larger crack
          branching across the first, back at the pet's sides by 0.84 T
     7    Fourfold Ray: two rings each side (high, low), charge 0..0.36 T, four beams from four origins on the same frame: ONE event
          (1.90 S, one crit roll on the primary), held to 0.74 T and cut
     8    Shooting Star: 0..0.27 T the four spiral into one tilted fire hoop ahead of the pet (drawn as one hoop, 0 damage), held to the
          launch at 0.36 T; the REAL pet flies through its centre along a preflighted swept path (walls, gaps/ledges, doors, map edge,
          bosses' bodies, hazards at the landing; enemies' bodies phased through) and lands safely; a 1.20 W lane is tested along the
          path actually travelled, once per enemy, in travel order (cap 6, 3.00 S each); 0.78..0.98 T the hoop breaks back into the
          four rings round the pet where it landed. No invulnerability is given; a dodge or a knock-back ends the flight at once.
   Damage (the brief's formula): S x coefficient x (1 + amplification: already in Sa) x (1 + mark + direct trait bonus), then the
   game's element, crit and defence once (H.hitMon, src 'weapon'). Deduplicated by chain, hit, sub-hit and root enemy. Times are
   fractions of the normal's interval T on the game clock (a pause stops them); events crossed in one tick run in order. Stale
   callbacks are guarded by a token (encounter, instance, chain). Numbers: WEP_FAM.an (03c). ---------- */
const ANKLETS_RT = (() => {
  const TAU = Math.PI * 2, D2R = Math.PI / 180, SE = 0.55, CE = 0.835;
  const hyp = Math.hypot, cl01 = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sm = u => { u = cl01(u); return u * u * (3 - 2 * u); };
  const easeO = u => 1 - (1 - cl01(u)) * (1 - cl01(u)), easeI = u => cl01(u) * cl01(u), easeIO = u => { u = cl01(u); return u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); };
  /* the shooting star's look per element (the game's eight: E8). core / wake / accent; Thunder stays gold, Light pink with hearts */
  const STAR = {
    fire: { core: '#FFF6E0', wake: '#FF4A2A', acc: '#FF9A3A', k: 'ember' }, water: { core: '#E8FFFF', wake: '#3FE0D0', acc: '#FFFFFF', k: 'foam' },
    ice: { core: '#F4FBFF', wake: '#9FD8FF', acc: '#E0F4FF', k: 'shard' }, wind: { core: '#F0FFF8', wake: '#8FE8C8', acc: '#5AC89A', k: 'leaf' },
    earth: { core: '#FFF0C8', wake: '#C8862E', acc: '#8A6A44', k: 'chip' }, thunder: { core: '#FFFBE0', wake: '#FFC21A', acc: '#FFE45A', k: 'bolt' },
    light: { core: '#FFF0F8', wake: '#FF7AB8', acc: '#FFC0DE', k: 'heart' }, dark: { core: '#3A1A4A', wake: '#5A2A8A', acc: '#D8B0FF', k: 'feather' } };
  const HOOP = ['#FFF2C0', '#FFB43A', '#FF7A1A'];   // the fire hoop's rim: orange-gold for every element
  /* ---- the ring picture: one packed atlas (assets/anklets/anklets-atlas.webp, the PNG at half size as a fallback), loaded once ---- */
  const IMG = { im: null, state: 0, k: 1 };
  function wantImg() {
    if (IMG.state || typeof Image === 'undefined' || typeof ANK_ART === 'undefined') return; IMG.state = 1;
    const web = (() => { try { return /github\.io$/.test(location.hostname); } catch (e) { return false; } })();
    const cands = (web ? ['anklets/'] : ['anklets/', 'assets/anklets/']).flatMap(d => [[`${d}anklets-atlas.webp?v=${ANK_ART.v}`, 1], [`${d}anklets-atlas.png?v=${ANK_ART.v}`, 0.5]]);
    (async () => { for (const [u, k] of cands) { const im = await new Promise(r => { const i = new Image(); const to = setTimeout(() => r(null), 8000); i.onload = () => { clearTimeout(to); r(i.naturalWidth > 0 ? i : null); }; i.onerror = () => { clearTimeout(to); r(null); }; i.src = u; });
      if (im) { IMG.im = im; IMG.k = im.naturalWidth / ANK_ART.W; IMG.state = 2; return; } } IMG.state = 3; })();
  }
  /* the menu picture of a design (03d2's icon files beside the page) */
  function iconURL(id) { const web = (() => { try { return /github\.io$/.test(location.hostname); } catch (e) { return false; } })(); return `${web ? 'anklets/' : 'assets/anklets/'}icon-${id}.webp?v=${typeof ANK_ART !== 'undefined' ? ANK_ART.v : 604}`; }

  function make(K) {
    const S = K.S, H = K.H, me = K.me, g = K.g, mons = K.mons, Wd = WEP_CFG.W, F = WEP_FAM.an, O = F.orbit;
    const legal = K.legal, root = K.root, wid = K.wid, order = K.order, inDisc = K.inDisc, inLane = K.inLane, wallLen = K.wallLen, seeFrom = K.seeFrom, bossy = K.bossy, bodyLen = K.bodyLen;
    const A = { rings: [0, 1, 2, 3].map(i => ({ i, an: 1, x: me.x, y: me.y, z: 0.5, spin: i * 0.7, bank: 0, sq: 1, vis: 1, glow: 0, mv: null, trail: [], hid: false })),
      enc: 1, hoop: null, fl: null, beams: null, cracks: [], ribbons: [], tok: 0, lastFin: -9, mvK: 0, orbPh: 0, astro: null, slam: null, dbk: null };
    wantImg();
    const look = () => (S.d && S.d.look) || { l: '#FFFFFF', b: '#888', e: '#FFF', g: '#E8BE58' };
    const e8 = el => (typeof e8Of === 'function' ? e8Of(el) : 'thunder');
    const starOf = el => { const k = e8(el), S2 = STAR[k] || STAR.thunder; if (!S2.e) S2.e = STAR[k] ? k : 'thunder'; return S2; };
    /* reduced motion (the game's setting): no screen shake from the set, no flicker, softer flashes; Fewer effects: no trails or bits (the four rings and four beams always stay) */
    const rm = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } };
    const shake = (m, t) => { if (!rm() && H.shake) H.shake(m, t); };
    const sfx = (f, a, ty, v, f2) => { try { H.sfx.note(f, a, ty, v, f2); } catch (e) {} };
    /* ---- tokens: an event of an older chain, instance or encounter does nothing ---- */
    const token = ctx => ({ enc: A.enc, u: S.w && S.w.u, cid: ctx.id });
    const alive = tk => !!S.d && S.F === F && tk.enc === A.enc && S.w && tk.u === S.w.u && S.ctx && S.ctx.id === tk.cid;
    const later = (tk, dt, fn) => K.after(dt, () => { if (alive(tk)) fn(); });
    /* ---- the orbit: ring i at a quarter turn from the next, tilted 15 degrees, one turn in 3 s; radius 1.35 bare-body radii ---- */
    const orbR = () => O.r * 0.5 * bodyLen() + 0.08;
    function slot(i, t, out, dir) {
      const L = bodyLen(), r = orbR() * (1 - 0.18 * (A.mvK || 0)), a = (dir || 1) * (A.orbPh || 0) / O.period * TAU + i * Math.PI / 2, tilt = O.tilt * D2R;
      let x = Math.cos(a) * r, y = Math.sin(a) * r * 0.9; const front = Math.max(0, Math.sin(a)); x *= 1 + 0.16 * front; y *= 1 + 0.1 * front;   // (eases out round the body)
      /* (v606 AK) the tilted orbit seen from above: its near side runs low, round the feet, its far side higher behind the head, so the
         rings never cross the face, the headgear or the shoulder caps */
      out.x = me.x + x; out.y = me.y + y; out.z = (me.z || 0) + L * 0.4 - Math.sin(a) * r * Math.sin(tilt) * 1.5 + Math.sin(t * 2.3 + i) * 0.03 * L; out.a = a; return out;
    }
    const tmp = {}, tmp2 = {};
    /* ---- contact: one direct hit through the game's resolver; true when it landed (a miss, block or invulnerable target: no) ---- */
    function contact(ctx, st, m, coef, sub, extra, o) {
      if (!legal(m)) return { dealt: 0, hit: false }; const r = root(m), key = st.step * 16 + (sub | 0) + ':' + wid(r);
      const D = ctx.t.done || (ctx.t.done = new Set()); if (D.has(key)) return { dealt: 0, hit: false, dup: true }; D.add(key);
      const tb = extra || 0, mk = K.markK(m, st.step), raw = st.Sa * coef * (1 + mk + tb), hp0 = m.hp;
      const dealt = H.hitMon(m, raw, Object.assign({ el: st.el, src: 'weapon', wpn: 1 }, o || {})) || 0, hit = dealt > 0;
      S.stats.hits++; S.stats.byStep[st.step] += dealt; const part = raw > 0 ? dealt * (tb / (1 + mk + tb)) : 0; S.stats.wep += dealt - part; S.stats.trait += part;
      if (S.log) S.log.push(['hit', st.step, sub | 0, wid(m), +raw.toFixed(3), +dealt.toFixed(3)]);
      if (hit) { const V = ctx.t.v || (ctx.t.v = [[], [], [], [], [], [], [], []]); if (!V[st.step].includes(r)) V[st.step].push(r); st.hits.push(r); K.fxPush({ kind: 'hit', x: m.x, y: m.y, life: 0.28, col: H.elCol(st.el), k: st.step >= 4 ? 1.3 : 0.8, sd: Math.random() * 9 }); }
      return { dealt, hit, killed: !!(m.dead || m.hp <= 0) && hp0 > 0 };
    }
    const hitV = (ctx, s, m) => !!(ctx.t.v && ctx.t.v[s] && ctx.t.v[s].includes(root(m)));
    const stepHit = (ctx, s) => !!(ctx.t.v && ctx.t.v[s] && ctx.t.v[s].length);
    const id = () => !H.noTraits && S.d && S.d.id;   // (H.noTraits: the tests' plain chain)
    /* the solo ring's legal target at contact: the normal's target if alive, in reach and in sight of the pet; else the nearest legal
       enemy within 0.9 W of the aim point in sight; else none (a committed miss spends the beat) */
    function soloTarget(st) {
      const t = st.tgt; if (t && legal(t) && hyp(t.x - me.x, t.y - me.y) - t.r <= WEP_CFG.R + 0.5 && seeFrom(me.x, me.y, t)) return t;
      let best = null, bd = 1e9; for (const q of mons) { if (!legal(q)) continue; const d = hyp(q.x - st.pt.x, q.y - st.pt.y) - q.r; if (d < 0.9 * Wd && d < bd && seeFrom(me.x, me.y, q)) { bd = d; best = q; } } return best;
    }
    /* a dive's point: the target (alive, in sight) or the aim point, never through a wall, within R */
    function divePoint(st) {
      const t = st.tgt && legal(st.tgt) && seeFrom(me.x, me.y, st.tgt) && hyp(st.tgt.x - me.x, st.tgt.y - me.y) <= WEP_CFG.R + st.tgt.r ? st.tgt : null;
      if (t) return { x: t.x, y: t.y, m: t };
      const a = st.a, want = Math.min(WEP_CFG.R, st.aimD), L = wallLen(me.x, me.y, a, Math.max(0.5, want)); return { x: me.x + Math.cos(a) * L, y: me.y + Math.sin(a) * L, m: null };
    }
    /* ================= the eight hits ================= */
    function step(ctx, st) {
      const s = st.step, T = st.T, tk = token(ctx);
      st.aimD = st.tgt ? hyp(st.tgt.x - me.x, st.tgt.y - me.y) : Math.min(WEP_CFG.R * 0.5, 4); st.tk = tk; A.tok++;
      if (s === 0) { A.spinDir = 1; ctx.t.scales = 0; }
      if (s < 4) return solo(ctx, st, tk);
      if (s < 6) return dive(ctx, st, tk);
      if (s === 6) return ray(ctx, st, tk);
      return star(ctx, st, tk);
    }
    /* ---- hits 1-4 ---- */
    function solo(ctx, st, tk) {
      const s = st.step, T = st.T, B = A.rings[s], tc = F.at[s] * T, t1 = F.end[s] * T, m0 = soloTarget(st);
      B.mv = { kind: 'solo', s, st, t0: g.t, tc: g.t + tc, t1: g.t + t1, m: m0, p: m0 ? { x: m0.x, y: m0.y } : { x: st.pt.x, y: st.pt.y }, hit: null, from: null };
      sfx([523, 659, 784, 1046][s], 0.12, 'triangle', 0.05);   // (the rising four-note phrase; Temple Bells rings gold on the fourth)
      later(tk, tc, () => {
        const m = soloTarget(st); let extra = 0;
        if (m) {
          if (id() === 'AN01' && s === 3 && [0, 1, 2].every(k => hitV(ctx, k, m))) { extra += 0.35; ctx.t.chime = 1; }
          if (id() === 'AN03' && st.aimD >= 0.6 * WEP_CFG.R) extra += 0.15;
          B.mv.p = { x: m.x, y: m.y }; const r = contact(ctx, st, m, F.steps[s][1][0], 0, extra);
          if (r.hit && id() === 'AN08') ctx.t.scales = Math.min(4, (ctx.t.scales || 0) + 1);
          if (r.hit && id() === 'AN03' && extra > 0) K.fxPush({ kind: 'ring', x: m.x, y: m.y, R: 0.5 * Wd, life: 0.3, col: '#FFFFFF' });
        }
        B.mv.hit = { x: B.mv.p.x, y: B.mv.p.y };
        K.fxPush({ kind: 'cut', x: B.mv.p.x, y: B.mv.p.y, a: st.a + (s % 2 ? -0.7 : 0.7), life: 0.22, col: look().l, ec: H.elCol(st.el), x2: s === 3, dir: s % 2 ? -1 : 1, sd: Math.random() * 9 });
        if (s === 3) { A.rings.forEach(R => { R.flash = g.t; }); if (ctx.t.chime) K.fxPush({ kind: 'ring', x: me.x, y: me.y, R: 1.1 * Wd, life: 0.5, col: '#FFD27A' }); }
      });
      later(tk, t1 - 0.02, () => { sfx(1568, 0.05, 'sine', 0.02); if (s === 3 && id() === 'AN05' && stepHit(ctx, 3)) A.rings.forEach(R => { R.spinUp = g.t; }); });   // (the quieter catch on its return)
    }
    /* ---- hits 5 and 6: two separate four-ring dives ---- */
    function dive(ctx, st, tk) {
      const s = st.step, T = st.T, five = s === 4, tc = F.at[s] * T, t1 = F.end[s] * T, P = divePoint(st);
      st.p = P; if (!five) A.spinDir = -1;   // (Aftershock reverses the spin)
      A.rings.forEach((B, k) => { B.mv = { kind: five ? 'dive5' : 'dive6', s, st, t0: g.t, tc: g.t + tc, t1: g.t + t1, k, p: P, from: null }; });
      let Rr = F.radii[five ? 0 : 1] * Wd; if (id() === 'AN05' && stepHit(ctx, 3)) { Rr += 0.35 * Wd; ctx.t.redline = 1; }
      if (ctx.t.redline) K.fxPush({ kind: 'warn', x: P.x, y: P.y, R: Rr, life: tc, col: '#FF8A2A' });   // (Flywheel: hot vents outline the actual blast)
      later(tk, tc, () => {
        const px = P.m && legal(P.m) ? P.m.x : P.x, py = P.m && legal(P.m) ? P.m.y : P.y; st.p = { x: px, y: py };
        const prim = P.m && legal(P.m) ? root(P.m) : null, L = order(inDisc(px, py, Rr, me), prim).slice(0, F.caps[s]);
        let shared = 0; if (id() === 'AN07') shared = Math.min(0.3, 0.1 * Math.max(0, L.length - 1));   // (Raijin: one shared bonus from the count after the cap)
        L.forEach(e => { let x = shared; if (id() === 'AN04' && !five && hitV(ctx, 4, e.m)) x += 0.25; contact(ctx, st, e.m, F.steps[s][1][0], 0, x); });
        crack(px, py, Rr, five, st);
        if (id() === 'AN04') { if (five) st.hits.forEach(m => K.fxPush({ kind: 'bloom', x: m.x, y: m.y, R: 0.45 * Wd, life: 0.5, col: '#E8243E' })); else (ctx.t.v ? ctx.t.v[4] : []).forEach(m => { if (legal(m)) K.fxPush({ kind: 'bloom', x: m.x, y: m.y, R: 0.8 * Wd, life: 0.6, col: '#FF6A86' }); }); }
        if (id() === 'AN07' && L.length > 1) for (let i = 1; i < L.length; i++) K.fxPush({ kind: 'zap', x0: L[i - 1].m.x, y0: L[i - 1].m.y, x1: L[i].m.x, y1: L[i].m.y, life: 0.3, col: '#FFD447' });
        if (five) { try { H.sfx.hiss(0.1, 0.18, 3400); } catch (e) {} sfx(220, 0.12, 'square', 0.06, 90); } else { sfx(46, 0.4, 'sine', 0.45, 28); try { H.sfx.hiss(0.14, 0.2, 500); } catch (e) {} }
      });
    }
    /* the crack: a luminous fracture across the ground at (x, y) that explodes; a second one branches across the first and is larger.
       Decals only: they fade, change no tile and hit nothing */
    function crack(x, y, R, five, st) {
      const col = H.elCol(st.el), sd = Math.random() * 100, br = [], n = five ? 5 : 8, a0 = five ? st.a + Math.PI / 2 : (A.cracks.length ? A.cracks[A.cracks.length - 1].a0 + Math.PI / 2 : st.a);
      const rnd = (i) => { const v = Math.sin(sd + i * 12.9898) * 43758.5453; return v - Math.floor(v); };
      for (let i = 0; i < n; i++) { const main = i < 2, a = main ? a0 + (i ? Math.PI : 0) : a0 + rnd(i) * TAU, len = R * (main ? 1.55 : 0.6 + 0.7 * rnd(i + 7)) * (five ? 1 : 1.15), pts = [[x, y]]; let px = x, py = y, aa = a;
        const segs = main ? 6 : 3; for (let j = 1; j <= segs; j++) { aa += (rnd(i * 9 + j) - 0.5) * 0.9; const d = len / segs; px += Math.cos(aa) * d; py += Math.sin(aa) * d * 0.8; pts.push([px, py]); } br.push(pts); }
      A.cracks.push({ x, y, R, br, t0: g.t, life: five ? 1.8 : 2.4, col, a0, big: !five, sd: Math.random() * 9 }); if (A.cracks.length > 4) A.cracks.shift();
      { const sh = H.shake; if (rm()) H.shake = null; try { K.impactAt(x, y, !five); } finally { H.shake = sh; } }   // (shake, rock chips, dust, the scar decal, a thud: the Claymore's ground impact, reused)
      K.fxPush({ kind: 'quake', x, y, R, life: 0.6, col: look().l, ec: col, big: 1, sd: Math.random() * 9 });   // (v606: the explosion, the shockwave and the seams are the crack's own, on the GPU: fxGPU)
    }
    /* ---- hit 7: four beams, one event ---- */
    function ray(ctx, st, tk) {
      const T = st.T, tc = F.at[6] * T, t1 = F.end[6] * T;
      A.rings.forEach((B, k) => { B.mv = { kind: 'rack', st, t0: g.t, tc: g.t + tc, t1: g.t + t1, k, from: null }; });
      A.beams = { st, t0: g.t, tc: g.t + tc, t1: g.t + t1, on: false, x1: 0, y1: 0, tk };
      if (id() === 'AN09') A.astro = { t0: g.t, tc: g.t + tc, t1: g.t + t1 + 0.25, lens: false, links: 0 };   // (Asteria's six-star form: the four stars unfold into an astrolabe)
      sfx(300, tc, 'sine', 0.05, 1200);
      later(tk, tc, () => {
        // the primary: the normal's target in sight (else the first enemy down the aim line), the line stopped at walls
        let tg = st.tgt && legal(st.tgt) ? st.tgt : null, a = tg ? Math.atan2(tg.y - me.y, tg.x - me.x) : st.a;
        const want = tg ? hyp(tg.x - me.x, tg.y - me.y) + 0.4 : WEP_CFG.R, len = wallLen(me.x, me.y, a, Math.min(WEP_CFG.R + 1, want));
        const lane = order(inLane(me.x, me.y, a, len, 0.45 * Wd, me), tg ? root(tg) : null).filter(e => seeFrom(me.x, me.y, e.m));
        const vic = lane.length ? (lane.find(e => e.r === (tg && root(tg))) || lane[0]).m : null;
        const x1 = vic ? vic.x : me.x + Math.cos(a) * len, y1 = vic ? vic.y : me.y + Math.sin(a) * len;
        Object.assign(A.beams, { on: true, x1, y1, vic });
        const scales = id() === 'AN08' ? Math.min(4, ctx.t.scales || 0) : 0; ctx.t.scales = 0;   // (Ouroboros: spent on firing, even on a miss)
        if (vic) {
          let extra = 0.12 * scales, links = [];
          if (id() === 'AN09') {   // Asteria: links to up to three others hit by 5 or 6 within 2.5 W of the beam target, nearest first (stable ids)
            const pool = []; [4, 5].forEach(k => (ctx.t.v && ctx.t.v[k] || []).forEach(m => { if (m !== root(vic) && !pool.includes(m) && legal(m) && hyp(m.x - vic.x, m.y - vic.y) - m.r <= 2.5 * Wd && H.los(vic.x, vic.y, m.x, m.y)) pool.push(m); }));
            pool.sort((p, q) => hyp(p.x - vic.x, p.y - vic.y) - hyp(q.x - vic.x, q.y - vic.y) || wid(p) - wid(q)); links = pool.slice(0, 3);
            if (!links.length) extra += 0.6;
          }
          const r = contact(ctx, st, vic, F.steps[6][1][0], 0, extra);
          if (r.hit) links.forEach((m, i) => { contact(ctx, st, m, 0.3 * F.steps[6][1][0], 1 + i, 0, { noCrit: true }); K.fxPush({ kind: 'ray', x0: vic.x, y0: vic.y, x1: m.x, y1: m.y, life: 0.45, col: '#C8B0FF' }); });
          if (r.hit && id() === 'AN09' && A.astro) { A.astro.lens = !links.length; A.astro.links = links.length; A.astro.vx = vic.x; A.astro.vy = vic.y; }
          if (r.hit && id() === 'AN06') { ctx.t.heart = root(vic); K.fxPush({ kind: 'heart', x: vic.x, y: vic.y, R: 0.6 * Wd, life: 0.7, col: '#FF5A9A' }); }
        }
        shake(3, 0.12); sfx(880, 0.2, 'sawtooth', 0.05, 220); sfx(1320, 0.18, 'triangle', 0.04);
      });
      later(tk, t1, () => { if (A.beams && A.beams.st === st) A.beams = null; });   // (the light cut cleanly)
    }
    /* ---- hit 8: the fire hoop and the shooting star ---- */
    function star(ctx, st, tk) {
      const T = st.T, tm = F.hoopT[0] * T, tl = F.hoopT[1] * T, te = F.sweepEnd * T, tb0 = F.breakT[0] * T, tb1 = F.breakT[1] * T;
      const tg = st.tgt && legal(st.tgt) ? st.tgt : null, a = tg ? Math.atan2(tg.y - me.y, tg.x - me.x) : st.a;   // (the snapshotted direction)
      A.hoop = { st, a, t0: g.t, tm: g.t + tm, tl: g.t + tl, tb0: g.t + tb0, tb1: g.t + tb1, x: me.x, y: me.y, fixed: false, crossed: false, blocked: false, tk };
      A.rings.forEach((B, k) => { B.mv = { kind: 'hoop', st, t0: g.t, tm: g.t + tm, tb0: g.t + tb0, tb1: g.t + tb1, k, from: null }; });
      { const dd = tg ? hyp(tg.x - me.x, tg.y - me.y) : 9, room = 1.35 * bodyLen() + 0.6; if (dd < room + 0.6) A.dbk = { t0: g.t, tl: g.t + tl, ux: Math.cos(a), uy: Math.sin(a), amt: Math.min(0.45, (room + 0.6 - dd) * 0.35) * bodyLen() }; }   // (close range: drawn back to make room for the hoop)
      try { H.sfx.whoosh && H.sfx.whoosh(); } catch (e) {}
      later(tk, tl, () => launch(ctx, st, tg, a, Math.max(0.05, te - tl)));
      later(tk, tb1 + 0.05, () => { if (A.hoop && A.hoop.st === st) A.hoop = null; });
    }
    /* the preflight: the whole movement with the pet's own collider, before it moves. Aim through the target to a walkable exit up to
       1 W beyond it, at most R + 1 W from the launch; stop before walls, gaps, ledges, locked doors, the map's edge and a boss's body;
       land where it is walkable and free of a scripted hazard; enemies' bodies are passed through */
    function preflight(x0, y0, a, want) {
      const ux = Math.cos(a), uy = Math.sin(a), r = me.r || 0.3, stepL = 0.08, clear = (x, y) => (H.clear ? H.clear(x, y, r) : !H.solidAt(Math.floor(x), Math.floor(y)));
      let s = 0; const big = mons.filter(m => legal(m) && (m.boss || m.fiend) && hyp(m.x - x0, m.y - y0) > m.r + r);   // (a body the pet starts inside never stops it)
      while (s + stepL <= want) { const x = x0 + ux * (s + stepL), y = y0 + uy * (s + stepL); if (!clear(x, y)) break; if (big.some(m => hyp(m.x - x, m.y - y) < m.r + r * 0.8)) break; s += stepL; }
      while (s > 0 && H.hazardAt && H.hazardAt(x0 + ux * s, y0 + uy * s)) s -= stepL;   // (never land in a scripted hazard)
      s = Math.max(0, s); return { x0, y0, ux, uy, len: s, x1: x0 + ux * s, y1: y0 + uy * s };
    }
    function launch(ctx, st, tg, a, dur) {
      const Hh = A.hoop; if (!Hh) return; Hh.fixed = true;
      let want = 0; if (tg) { const tx = legal(tg) ? tg.x : tg.x, ty = legal(tg) ? tg.y : tg.y, along = (tx - me.x) * Math.cos(a) + (ty - me.y) * Math.sin(a); want = Math.max(0, Math.min(WEP_CFG.R + F.extra * Wd, along + F.extra * Wd)); }
      const P = want > 0 ? preflight(me.x, me.y, a, want) : null;
      if (!P || P.len < 0.35) { Hh.blocked = true; A.fl = null; K.fxPush({ kind: 'blink', x: me.x, y: me.y, z: bodyLen() * 0.6, life: 0.3, col: HOOP[1], sd: 1, big: 1 }); sfx(330, 0.12, 'triangle', 0.05, 220); return; }   // (a short blocked take-off: no displacement, no hits)
      const fl = { st, ctx, P, t0: g.t, dur, lx: me.x, ly: me.y, n: 0, first: null, trail: [{ x: me.x, y: me.y, t: g.t }], lane: (id() === 'AN02' ? 1.5 : F.lane) * Wd, el: st.el, star: starOf(st.el), done: false };
      A.fl = fl; me.ank = fl; me.face = P.ux >= 0 ? 1 : -1;
      sweep(fl, me.x, me.y, me.x, me.y);   // (point blank: the starting overlap counts, once)
      sfx(1046, 0.25, 'triangle', 0.08, 2093); shake(2.5, 0.1);
    }
    /* the lane along the path actually travelled since the last tick (1.2 W full width), once per enemy, in travel order, cap 6 */
    function sweep(fl, xa, ya, xb, yb) {
      const st = fl.st, ctx = fl.ctx, d = hyp(xb - xa, yb - ya), a = d > 1e-4 ? Math.atan2(yb - ya, xb - xa) : Math.atan2(fl.P.uy, fl.P.ux), L = order(inLane(xa, ya, a, d + (me.r || 0.3), fl.lane, null), null);   // (the pet's own body leads the lane: a body it stops against is touched)
      for (const e of L) { if (fl.n >= F.caps[7]) break; const r = e.r; fl.seen = fl.seen || new Set(); if (fl.seen.has(r)) continue; fl.seen.add(r);
        let extra = 0; const first = fl.n === 0;
        if (id() === 'AN10' && stepHit(ctx, 6)) extra += first ? 0.4 : 0.2;
        if (id() === 'AN06' && ctx.t.heart === r) { extra += 0.3; K.fxPush({ kind: 'heart', x: e.m.x, y: e.m.y, R: 0.8 * Wd, life: 0.5, col: '#FF8AC0' }); }
        const res = contact(ctx, st, e.m, F.steps[7][1][0], 0, extra); fl.n++; if (first) fl.first = r;
        if (first) K.fxPush({ kind: 'blast', x: e.m.x, y: e.m.y, R: 0.6 * Wd, life: 0.3, col: fl.star.wake, sd: Math.random() * 9 }); if (res.hit) sfx(1568 + fl.n * 120, 0.06, 'square', 0.035); }   // (v606: one burst on the first victim; the rest their hit sparks: no white-out in a crowd)
    }
    function flightTick(dt) {
      const fl = A.fl; if (!fl || fl.done) return;
      if (me.ank !== fl || me.dead || !alive(fl.st.tk)) { endFlight(fl, 'cut'); return; }   // (a dodge, a knock-back, a ride, a swap: control released at once)
      if (hyp(me.x - fl.lx, me.y - fl.ly) > 0.6) { endFlight(fl, 'moved'); return; }   // (something else moved the pet: let go)
      const u = cl01((g.t - fl.t0) / fl.dur), s = fl.P.len * sm(u), x = fl.P.x0 + fl.P.ux * s, y = fl.P.y0 + fl.P.uy * s, r = me.r || 0.3;
      if (H.clear && !H.clear(x, y, r)) { endFlight(fl, 'blocked'); return; }   // (a new obstruction: stop before it, never embedded)
      const xa = me.x, ya = me.y; me.x = x; me.y = y; me.vx = me.vy = 0; fl.lx = x; fl.ly = y;
      sweep(fl, xa, ya, x, y);
      fl.trail.push({ x, y, t: g.t }); if (fl.trail.length > 24) fl.trail.shift();
      if (A.hoop && !A.hoop.crossed && ((x - A.hoop.cx) * fl.P.ux + (y - A.hoop.cy) * fl.P.uy) > 0) { A.hoop.crossed = true; A.hoop.tcross = g.t; if (id() === 'AN10' || id() === 'AN06') K.fxPush({ kind: 'bloom', x: A.hoop.cx, y: A.hoop.cy, R: 0.9 * Wd, life: 0.5, col: id() === 'AN10' ? '#FF6A86' : '#FF9ACD' }); }
      if (u >= 1) endFlight(fl, 'landed');
    }
    function endFlight(fl, why) {
      fl.done = true; fl.why = why; fl.tEnd = g.t; if (me.ank === fl) me.ank = null; A.trail = { trail: fl.trail.slice(), star: fl.star, t0: g.t, lane: fl.lane, sw: id() === 'AN02', nz: id() === 'AN10' };   // (the effects trail outlives the dash)
      if (why === 'landed') K.fxPush({ kind: 'ring', x: me.x, y: me.y, R: 0.9 * Wd, life: 0.4, col: fl.star.wake, sd: Math.random() * 9 });   // (v606: a landing ring, not another burst)
      if (S.log) S.log.push(['land', why, +me.x.toFixed(2), +me.y.toFixed(2), fl.n]);
      A.fl = null;
    }
    /* ================= motion ================= */
    function ringPose(B, t, dt) {
      const L = bodyLen(), sl = slot(B.i, t, tmp), mv = B.mv; let x = sl.x, y = sl.y, z = sl.z, vis = 1, spinK = 1, sq = 0.62 + 0.3 * Math.abs(Math.sin(sl.a)), bank = 0.25 * Math.cos(sl.a);
      if (mv) {
        if (mv.kind === 'solo') {
          if (t >= mv.t1) B.mv = null;
          else if (t < mv.tc) { if (!mv.from) mv.from = { x: B.x, y: B.y, z: B.z };
            const p = mv.m && legal(mv.m) ? mv.m : mv.p, u = easeIO((t - mv.t0) / Math.max(0.01, mv.tc - mv.t0)), dx = p.x - mv.from.x, dy = p.y - mv.from.y, d = hyp(dx, dy) || 1, nx = -dy / d, ny = dx / d;
            const side = mv.s === 0 ? 1 : mv.s === 1 ? -1 : 0, bow = Math.sin(u * Math.PI) * Math.min(1.6, d * 0.35) * side;
            x = lerp(mv.from.x, p.x, u) + nx * bow; y = lerp(mv.from.y, p.y, u) + ny * bow;
            z = mv.s === 2 ? lerp(mv.from.z, L * 0.12, Math.min(1, u * 1.6)) + (u > 0.75 ? (u - 0.75) * 4 * L * 0.5 : 0) : mv.s === 3 ? lerp(mv.from.z, L * 0.3, u) + Math.sin(Math.min(1, u * 1.4) * Math.PI) * L * 1.1 : lerp(mv.from.z, L * 0.35, u);
            bank = side * 0.9 * Math.sin(u * Math.PI) + (mv.s === 3 ? -0.6 * u : 0); spinK = 3; sq = 0.5 + 0.5 * Math.abs(Math.cos(u * 3)); }
          else { const h = mv.hit || mv.p, u = easeIO((t - mv.tc) / Math.max(0.01, mv.t1 - mv.tc)); x = lerp(h.x, sl.x, u); y = lerp(h.y, sl.y, u); z = lerp(L * 0.35, sl.z, u) + Math.sin(u * Math.PI) * 0.2 * L; spinK = 2; }   // (home to its slot where it now is)
        } else if (mv.kind === 'dive5' || mv.kind === 'dive6') {
          const p = mv.st.p || mv.p, five = mv.kind === 'dive5', a = (mv.st.a || 0) + Math.PI / 4 + mv.k * Math.PI / 2;
          if (t >= mv.t1) B.mv = null;
          else if (t < mv.tc) { if (!mv.from) mv.from = five ? { x: B.x, y: B.y, z: B.z } : { x: me.x, y: me.y, z: (me.z || 0) + L * 0.5 };   // (6: launched again from the pet)
            const u = (t - mv.t0) / Math.max(0.01, mv.tc - mv.t0), ru = five ? 1.25 * Wd * (1 - easeI(u)) : 0.35 * Wd * (1 - u), ax = p.x + Math.cos(a) * ru, ay = p.y + Math.sin(a) * ru * 0.85, k = five ? easeO(Math.min(1, u * 1.3)) : easeO(Math.min(1, u * 1.15));
            x = lerp(mv.from.x, ax, k); y = lerp(mv.from.y, ay, k);
            z = five ? lerp(mv.from.z, L * 0.25, k) + Math.sin(k * Math.PI) * L * 0.4 : (u < 0.62 ? lerp(mv.from.z, L * 2.1, easeO(u / 0.62)) : lerp(L * 2.1, L * 0.1, easeI((u - 0.62) / 0.38)));
            spinK = five ? 4 : -5; sq = five ? 0.55 : 0.35 + 0.5 * (1 - u); bank = five ? Math.cos(a) * 0.8 : 0; }
          else { const u = easeIO((t - mv.tc) / Math.max(0.01, mv.t1 - mv.tc)), ax = p.x + Math.cos(a) * 0.3 * Wd, ay = p.y + Math.sin(a) * 0.3 * Wd; x = lerp(ax, sl.x, u); y = lerp(ay, sl.y, u); z = lerp(L * 0.2, sl.z, u) + Math.sin(u * Math.PI) * L * 0.5; spinK = 2; }
        } else if (mv.kind === 'rack') {
          // two rings each side of the face, one high and one low, apertures to the target
          const a = A.beams && A.beams.on ? Math.atan2(A.beams.y1 - me.y, A.beams.x1 - me.x) : mv.st.a, side = mv.k < 2 ? 1 : -1, hi = mv.k % 2 === 0, nx = -Math.sin(a) * side, ny = Math.cos(a) * side, off = 0.62 * L + 0.18;
          const rx = me.x + nx * off + Math.cos(a) * 0.15, ry = me.y + ny * off * 0.9 + Math.sin(a) * 0.15, rz = (me.z || 0) + L * (hi ? 1.05 : 0.38);
          if (t >= mv.t1 + 0.22 * Math.max(0.3, mv.st.T)) B.mv = null;
          else { if (!mv.from) mv.from = { x: B.x, y: B.y, z: B.z }; const uIn = easeO((t - mv.t0) / Math.max(0.01, (mv.tc - mv.t0) * 0.55)), uOut = t > mv.t1 ? easeIO((t - mv.t1) / (0.22 * Math.max(0.3, mv.st.T))) : 0;
            x = lerp(lerp(mv.from.x, rx, uIn), sl.x, uOut); y = lerp(lerp(mv.from.y, ry, uIn), sl.y, uOut); z = lerp(lerp(mv.from.z, rz, uIn), sl.z, uOut); spinK = t < mv.tc ? 1 + 6 * (t - mv.t0) / Math.max(0.01, mv.tc - mv.t0) : 1.5; sq = lerp(0.95, 0.62, uOut); bank = 0;
            B.glow = Math.max(B.glow, t < mv.t1 ? cl01((t - mv.t0) / Math.max(0.01, mv.tc - mv.t0)) : 0); }
        } else if (mv.kind === 'hoop') {
          const Hh = A.hoop;
          if (t >= mv.tb1 || !Hh) B.mv = null;
          else if (t < mv.tm) { if (!mv.from) mv.from = { x: B.x, y: B.y, z: B.z }; const u = easeIO((t - mv.t0) / Math.max(0.01, mv.tm - mv.t0)), q = hoopPt(Hh, mv.k * Math.PI / 2 + (1 - u) * Math.PI, tmp2);
            x = lerp(mv.from.x, q.x, u); y = lerp(mv.from.y, q.y, u); z = lerp(mv.from.z, q.z, u); spinK = 6; sq = lerp(0.7, 0.3, u); vis = 1 - sm((u - 0.8) / 0.2) * 0.9; }   // (spiralling into the common plane, fading into the hoop at the merge)
          else if (t < mv.tb0) { vis = 0; x = Hh.cx; y = Hh.cy; z = L * 0.5; }   // (the four are one hoop now: not drawn on their own)
          else { const u = easeIO((t - mv.tb0) / Math.max(0.01, mv.tb1 - mv.tb0)), q = hoopPt(Hh, mv.k * Math.PI / 2, tmp2); x = lerp(q.x, sl.x, u); y = lerp(q.y, sl.y, u); z = lerp(q.z, sl.z, u); vis = Math.min(1, u * 3); spinK = 4; }   // (breaking back round the pet where it is)
        }
      }
      const px = B.x, py = B.y; B.x = x; B.y = y; B.z = z; B.vis = vis; B.sq = sq; B.bank = bank;
      B.spin += (0.9 + (B.spinUp && t - B.spinUp < 1.2 ? 6 : 0)) * spinK * Math.min(0.1, dt || 0) * (A.spinDir || 1);
      const moving = !!(B.mv && B.mv.kind !== 'hoop'); if ((moving || B.trail.length) && vis > 0.3) { if (hyp(B.x - px, B.y - py) > 0.01 || moving) B.trail.push({ x: B.x, y: B.y, z: B.z, t }); if (B.trail.length > 12) B.trail.shift(); }
      while (B.trail.length && t - B.trail[0].t > 0.18) B.trail.shift();
      B.glow = Math.max(0, B.glow - 2.4 * Math.min(0.1, dt || 0)); if (B.flash && t - B.flash < 0.35) B.glow = Math.max(B.glow, 1 - (t - B.flash) / 0.35);
    }
    /* the hoop: centre ahead of the pet along the snapshotted direction, its plane square to the flight path, turned 35 degrees on
       screen (diagonal), 2.5-3 body widths outside, its open centre > 1.3 widths across. hoopPt: a rim point at angle th */
    function hoopGeom(Hh) {
      const L = bodyLen(), ux = Math.cos(Hh.a), uy = Math.sin(Hh.a);
      if (!Hh.fixed) { Hh.x = me.x; Hh.y = me.y; }
      Hh.cx = Hh.x + ux * (0.55 * L + 0.2); Hh.cy = Hh.y + uy * (0.55 * L + 0.2); Hh.cz = L * 0.55; Hh.R = 1.35 * L; Hh.tw = 0.3 * L;
      // on screen: an ellipse whose long axis is square to the flight and leans 35 degrees along it; seen more open the more the path
      // runs up or down the screen (its plane then faces the camera); the lower half is the near side
      const s = ux >= 0 ? 1 : -1, lean = 35 * D2R * (0.35 + 0.65 * Math.abs(ux));
      Hh.ma = [Math.sin(lean) * s, -Math.cos(lean)]; Hh.mb = [Math.cos(lean), Math.sin(lean) * s]; Hh.Rb = Hh.R * (0.58 + 0.34 * Math.abs(uy));
    }
    function hoopPt(Hh, th, out) { hoopGeom(Hh); const a = Math.sin(th) * Hh.R, b = Math.cos(th) * Hh.Rb, U = Hh.ma[0] * a + Hh.mb[0] * b, V = Hh.ma[1] * a + Hh.mb[1] * b;
      out.x = Hh.cx + U; out.y = Hh.cy + V * 0.02; out.z = Hh.cz - V / CE; out.d = V; return out; }   // (V screen-down in tiles: >= 0 the near half)
    /* ================= update ================= */
    function update(dt) {
      // (v606 AK) the rings in the pet's own moves (a jump, the dive bomb, its spins): tighter and faster round it, rising with it (the
      // orbit follows the pet's height), a bright snap round the feet on each landing
      const mvOn = !!(S.mx && g.t <= S.mx.end + 0.05); A.mvK += ((mvOn ? 1 : 0) - (A.mvK || 0)) * Math.min(1, dt * 10);
      A.orbPh = (A.orbPh || 0) + dt * (1 + 3.5 * (A.mvK || 0)) * (A.spinDir || 1);
      if (S.mx && S.mx.land && A.mxLand !== S.mx.land) { A.mxLand = S.mx.land; A.slam = { x: S.mx.land.x, y: S.mx.land.y, t0: g.t }; for (const B of A.rings) B.flash = g.t; }
      // (v606 AK) at close range the pet is drawn back a little within its pose before the shooting star (its true place unchanged)
      if (A.dbk) { const D = A.dbk, u = g.t < D.tl ? sm((g.t - D.t0) / Math.max(0.01, D.tl - D.t0)) : 1 - sm((g.t - D.tl) / 0.06); me.akDX = -D.ux * D.amt * u; me.akDY = -D.uy * D.amt * u * 0.9; if (g.t > D.tl + 0.06) { A.dbk = null; me.akDX = me.akDY = 0; } }
      if (A.hoop) hoopGeom(A.hoop);
      flightTick(dt);
      for (const B of A.rings) ringPose(B, g.t, dt);
      for (let i = A.cracks.length - 1; i >= 0; i--) if (g.t - A.cracks[i].t0 > A.cracks[i].life) A.cracks.splice(i, 1);
      if (A.trail && g.t - A.trail.t0 > 0.6) A.trail = null;
      if (S.mx && g.t > S.mx.end + 0.3) S.mx = null;
      const ready = S.k === 7; for (const B of A.rings) if (ready) B.glow = Math.max(B.glow, 0.35 + 0.25 * Math.sin(g.t * 8));   // (the finisher ready)
    }
    /* interruption / reset: pending launches stop (their tokens die with the chain), the dash override is released, transient
       marks and visuals go, the rings are back in orbit (no ring is ever spawned again or left behind) */
    function reset(why) {
      if (A.fl) endFlight(A.fl, 'reset:' + why); if (me.ank && me.ank.st) me.ank = null;
      A.hoop = null; A.beams = null; A.spinDir = 1; A.astro = null; if (A.dbk) { A.dbk = null; me.akDX = me.akDY = 0; } for (const B of A.rings) { B.mv = null; B.vis = 1; B.glow = 0; B.trail.length = 0; }
      if (why === 'end' || why === 'equip' || why === 'swap' || why === 'hidden') { A.cracks.length = 0; A.trail = null; }
      if (why === 'end') A.enc++;
    }
    /* ================= drawing ================= */
    const glOn = () => IMG.state === 2 && typeof ANK_GL !== 'undefined' && ANK_GL.usable();
    const GBACK = { an: 1, grp: 0 }, GFRONT = { an: 1, grp: 1 }, RI = [0, 1, 2, 3].map(() => ({ X: 0, Y: 0, D: 0, sq: 1, bank: 0, spin: 0, vis: 1, glow: 0, lit: 1 })), ART = { cell: null, img: null };
    function ents(out) {
      if (glOn()) { let b = 0, f = 0; for (const B of A.rings) if (B.vis > 0.05 && !B.hid) { if (B.y <= me.y) b++; else f++; }   // (v606 AK: on the GPU, the rings behind the pet in one pass, those in front in another)
        if (b) out.push([me.y - 0.004, GBACK]); if (f) out.push([me.y + 0.004, GFRONT]); }
      else for (const B of A.rings) if (B.vis > 0.05 && !B.hid) out.push([B.y + (B.z > bodyLen() * 0.5 ? 0.001 : 0), B]);
      if (A.hoop && g.t >= A.hoop.t0 + 0.6 * (A.hoop.tm - A.hoop.t0) && g.t < A.hoop.tb1) out.push([(A.hoop.crossed ? me.y - 0.05 : Math.min(A.hoop.cy, me.y) - 0.02), HOOP_ENT]);   // (the rear half always under the pet until it is through)
      return out;
    }
    const HOOP_ENT = { an: 1, hoopRear: 1 };
    function ringDiam() { return Math.max(0.48, O.ring * bodyLen() * 1.8); }   // (tuning: the kit's 0.34 body widths read too small on a phone at the Tower's zoom (v604 captures); v606: 1.8x and at least 0.48 tiles, readable; the low near orbit keeps it clear of the face and caps: half the drawn body's width)
    function drawRing2D(c, B) {
      const T = H.Tz(), X = H.sx(B.x), Y = H.sy(B.y) - B.z * T * CE, D = ringDiam() * T, d = S.d, cell = typeof ANK_ART !== 'undefined' && ANK_ART.cells[d.id], Lk = look();
      c.save(); c.translate(X, Y); c.globalAlpha = Math.min(1, B.vis);
      if (B.glow > 0.05 && !(st && st.lowFx && B.glow < 0.5)) { c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(0, 0, 0, 0, 0, D * 0.9); gr.addColorStop(0, Lk.l); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.6 * B.glow * B.vis; c.fillStyle = gr; c.fillRect(-D, -D, D * 2, D * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, B.vis); }
      c.rotate(B.bank); c.scale(1, B.sq);
      if (IMG.state === 2 && cell) { const k = IMG.k, [cx, cy, cw, ch] = cell.r, s = D / (Math.max(cell.sz[0], cell.sz[1]) * cw); c.rotate(B.spin * 0.35); c.drawImage(IMG.im, cx * k, cy * k, cw * k, ch * k, -cell.pv[0] * cw * s, -cell.pv[1] * ch * s, cw * s, ch * s); }
      else { c.rotate(B.spin * 0.35); c.lineWidth = Math.max(2, D * 0.16); c.strokeStyle = '#2B2433'; c.beginPath(); c.arc(0, 0, D * 0.4, 0, TAU); c.stroke(); c.lineWidth = Math.max(1.4, D * 0.1); c.strokeStyle = Lk.b; c.stroke(); c.strokeStyle = Lk.g; c.lineWidth = Math.max(1, D * 0.04); c.beginPath(); c.arc(0, 0, D * 0.46, 0, TAU); c.stroke();
        c.fillStyle = Lk.a; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; c.beginPath(); c.arc(Math.cos(a) * D * 0.42, Math.sin(a) * D * 0.42, D * 0.08, 0, TAU); c.fill(); } }
      c.restore();
    }
    function drawEnt(c, B) {
      if (B.hoopRear) { drawHoop(c, null, A.hoop && A.hoop.crossed ? 2 : 0); return; }
      if (B.grp != null) { drawGroup(c, B.grp); return; }
      drawRing2D(c, B);
    }
    /* (v606 AK) one GPU pass for a group of rings: textured 2.5D discs (20b5c ANK_GL); the 2D picture if it cannot */
    function drawGroup(c, grp) {
      const T = H.Tz(), D = ringDiam() * T, lit = S.d.s >= 4 ? 1 : 0.55; let n = 0;
      for (const B of A.rings) { if (!(B.vis > 0.05) || B.hid || ((B.y <= me.y) ? 1 : 0) !== (grp ? 0 : 1)) continue; const R = RI[n++];
        R.X = H.sx(B.x); R.Y = H.sy(B.y) - B.z * T * CE; R.D = D; R.sq = B.sq; R.bank = B.bank; R.spin = B.spin * 0.35; R.vis = Math.min(1, B.vis); R.glow = Math.min(1, B.glow); R.lit = lit; }
      ART.cell = ANK_ART.cells[S.d.id]; ART.img = IMG.im;
      if (!ANK_GL.draw(c, RI, n, ART, look().l, g.t)) for (const B of A.rings) if (B.vis > 0.05 && !B.hid && ((B.y <= me.y) ? 1 : 0) === (grp ? 0 : 1)) drawRing2D(c, B);
    }
    /* the hoop's rim as a ribbon of fire: pass 0 the rear half (under the pet), 1 the front half (over it), 2 all of it.
       (v607 AK, the user: "the big fire ring isn't continuous, there are gaps there") The halves meet where the rim crosses its centre's
       height on screen (V = 0): V(th) = M cos(th - phi), so the front half is the arc phi +- 90 degrees and the rear the rest, cut
       analytically (v606 cut the 41 samples by side: each half stopped at its last sample, a missing ninth of a quarter at each join, its
       ends narrowed and squared off). On the GPU each half runs HOV past the join and fades out there while the other fades in
       (smoothstep weights summing to 1: no seam, no dip in brightness, no step in the fire's texture); in 2D the one closed rim is clipped
       at the join's height (complementary clips: the halves abut exactly) */
    const RB = { x: [], y: [], h: [], a: [] }, HOV = 0.34, HN = 34, HP = { th: [], w: [] };
    function hoopAlpha(Hh) { const t = g.t; if (t < Hh.t0) return 0; if (t < Hh.tm) return sm((t - (Hh.t0 + 0.6 * (Hh.tm - Hh.t0))) / (0.4 * (Hh.tm - Hh.t0))); if (t < Hh.tb0) return 1; return 1 - sm((t - Hh.tb0) / Math.max(0.01, (Hh.tb1 - Hh.tb0) * 0.6)); }
    function hoopPhi(Hh) { hoopGeom(Hh); return Math.atan2(Hh.ma[1] * Hh.R, Hh.mb[1] * Hh.Rb); }   // (the front half's middle: V = Am sin th + Bm cos th = M cos(th - phi))
    /* one half's stations: its arc and the cross-fade weight at each (1 inside, smoothstep to 0 over HOV past each join) */
    function halfArc(phi, front, n) { const a0 = phi + (front ? -Math.PI / 2 : Math.PI / 2) - HOV / 2, span = Math.PI + HOV; HP.th.length = HP.w.length = n;
      for (let i = 0; i < n; i++) { const u = i / (n - 1), th = a0 + span * u, e = Math.min(u, 1 - u) * span / HOV; HP.th[i] = th; HP.w[i] = sm(e); } return HP; }
    function drawHoop(c, Q, pass) {
      const Hh = A.hoop; if (!Hh) return; const al = hoopAlpha(Hh); if (al < 0.02) return;
      let own = false; if (!Q) { const FG = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; try { if (FG && FG.usable() && !(typeof window !== 'undefined' && window.__DUN_GL === 0)) { Q = FG.begin(c, null); own = !!Q; } } catch (e) { Q = null; } }
      const T = H.Tz(), low = !!(st && st.lowFx), phi = hoopPhi(Hh), w = Hh.tw * T, flick = rm() ? 0.92 : 0.85 + 0.15 * Math.sin(g.t * 31);
      if (Q) { const n = low ? 22 : HN;
        for (let hf = 0; hf < 2; hf++) { const front = hf === 1; if (pass !== 2 && front !== (pass === 1)) continue; const HA = halfArc(phi, front, n);
          RB.x.length = RB.y.length = RB.h.length = RB.a.length = n;
          for (let i = 0; i < n; i++) { const q = hoopPt(Hh, HA.th[i], tmp2); RB.x[i] = H.sx(q.x); RB.y[i] = H.sy(q.y) - q.z * T * CE; RB.h[i] = w * 1.35; RB.a[i] = al * flick * HA.w[i]; }
          Q.lstrip(1320, n, RB.x, RB.y, RB.h, RB.a, HOOP[1], (A.tok % 7) / 7, T);   // (v606: one incandescent band, the fire shader)
          for (let i = 0; i < n; i += low ? 4 : 2) if (HA.w[i] > 0.02) Q.glow(RB.x[i], RB.y[i], w * 2.2, HOOP[2], 0.22 * al * HA.w[i]); } }
      else { const N = 64, Y0 = H.sy(Hh.cy) - Hh.cz * T * CE, big = 1e5;   // (the join's height: the rim's screen y is linear in V, V = 0 there)
        c.save(); if (pass !== 2) { c.beginPath(); if (pass === 0) c.rect(-big, -big, 2 * big, Y0 + big); else c.rect(-big, Y0, 2 * big, big); c.clip(); }
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); for (let i = 0; i < N; i++) { const q = hoopPt(Hh, i / N * TAU, tmp2), X = H.sx(q.x), Y = H.sy(q.y) - q.z * T * CE; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath();
        [[w * 2.2, HOOP[2], 0.35], [w * 1.2, HOOP[1], 0.8], [w * 0.45, HOOP[0], 0.95]].forEach(([lw, col, a]) => { c.strokeStyle = col; c.globalAlpha = a * al * flick; c.lineWidth = lw; c.stroke(); }); c.restore(); }
      // Nezha's Wheels: the lotus opens round the hoop
      if (id() === 'AN10' && Q) { const op = sm((g.t - Hh.t0) / Math.max(0.05, Hh.tl - Hh.t0)), peel = Hh.crossed ? sm((g.t - (Hh.tcross || g.t)) / 0.25) : 0;   // (Nezha: the four lotus gems open into one flower round the hoop; its petals peel back as the pet passes)
        for (let k = 0; k < 10; k++) { const th = k / 10 * TAU, q = hoopPt(Hh, th, tmp2); if (pass !== 2 && (pass === 1) !== (q.d >= 0)) continue; const X = H.sx(q.x), Y = H.sy(q.y) - q.z * T * CE, ox = X - H.sx(Hh.cx), oy = Y - (H.sy(Hh.cy) - Hh.cz * T * CE), d = Math.hypot(ox, oy) || 1, ux = ox / d, uy = oy / d, len = T * 0.5 * op * (1 + 0.6 * peel), wd = T * 0.26 * op;
          Q.quad(1333, X + ux * len * (0.6 + peel), Y + uy * len * (0.6 + peel), -uy * wd, ux * wd, ux * len, uy * len, '#FF6A86', 0.8 * al * (1 - 0.7 * peel), peel, 0, 0); } }
      if (own) { try { self.NIDHOGG_MOVES.FGFX.flush(c); } catch (e) {} }
    }
    const BG = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
    function beamGeom() {
      const B = A.beams; if (!B || !B.on) return null; const T = H.Tz(); let i = 0;
      for (const R of A.rings) { let ox = R.x, oy = R.y; if (H.solidAt(Math.floor(ox), Math.floor(oy))) { ox = me.x; oy = me.y; }   // (a muzzle in cover fires from the pet)
        const o = BG[i++]; o[0] = H.sx(ox); o[1] = H.sy(oy) - R.z * T * CE; o[2] = H.sx(B.x1); o[3] = H.sy(B.y1) - bodyLen() * 0.35 * T * CE; }
      return BG;
    }
    /* (v606 AK) the effects on the GPU painter (AK-FX kinds 1320..1335 and the weapons' own): one batch with the dungeon's other light */
    const EIDX = { fire: 0, water: 1, ice: 2, wind: 3, earth: 4, thunder: 5, light: 6, dark: 7 };
    const qAlong = (Q, kind, x0, y0, x1, y1, hw, col, a, q0, q1, q2, ext) => { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L2 = Math.hypot(dx, dy); if (L2 < 0.5) return; const k = ext || 1; Q.quad(kind, x0 + dx, y0 + dy, dx * k, dy * k, -dy / L2 * hw, dx / L2 * hw, col, a, q0, q1, q2); };
    function fxGPU(c, Q) {
      const T = H.Tz(), low = !!(st && st.lowFx), Lk = look(), soft = rm(), six = S.d.s >= 6, five = S.d.s >= 5, four = S.d.s >= 4;
      // the rings' trails: 5-star signature trails (their own light, a white edge), 4-star and up a few glints on the moving details
      if (!low) for (const B of A.rings) { const n = B.trail.length; if (n < 3 || B.vis < 0.3) continue; RB.x.length = RB.y.length = RB.h.length = RB.a.length = n;
        for (let i = 0; i < n; i++) { const q = B.trail[i], k = i / (n - 1); RB.x[i] = H.sx(q.x); RB.y[i] = H.sy(q.y) - q.z * T * CE; RB.h[i] = T * (five ? 0.15 : 0.09) * ((S.w && S.w.k >= 10) ? 1.3 : 1) * Math.pow(Math.sin(Math.PI * Math.pow(k, 1.6)), 0.75); RB.a[i] = 0.75 * k; }
        Q.lstrip(1190, n, RB.x, RB.y, RB.h, RB.a, id() === 'AN08' ? '#7AFFB0' : id() === 'AN06' ? '#FF8AC0' : id() === 'AN07' ? '#FFD447' : Lk.l, 2.5, T); }
      if (four && !low) for (const B of A.rings) { if (B.vis < 0.3) continue; const X = H.sx(B.x), Y = H.sy(B.y) - B.z * T * CE, D = ringDiam() * T * 0.42, a = B.spin * 0.35 + B.i;
        for (let k = 0; k < (six ? 3 : 2); k++) { const an = a + k * TAU / (six ? 3 : 2); Q.star(X + Math.cos(an) * D, Y + Math.sin(an) * D * B.sq, T * (0.16 + 0.1 * Math.max(0, Math.sin(g.t * 6 + k + B.i))), 0.75 * B.vis, k ? '#FFFFFF' : Lk.l); } }
      // the two blasts: luminous seams (dark seams after), the explosion, the shockwave; the second bigger and across the first
      for (const C of A.cracks) { const age = g.t - C.t0, u = age / C.life, glow = (1 - sm(u / 0.5)) * (soft ? 0.6 : 1), dark = 1 - sm((u - 0.5) / 0.5), X = H.sx(C.x), Y = H.sy(C.y);
        for (const p of C.br) for (let j = 1; j < p.length; j++) { const x0 = H.sx(p[j - 1][0]), y0 = H.sy(p[j - 1][1]), x1 = H.sx(p[j][0]), y1 = H.sy(p[j][1]), wk = (1 - j / p.length * 0.6) * (C.big ? 1.3 : 1), L2 = hyp(x1 - x0, y1 - y0) || 1;
          if (dark > 0.02) Q.quad(1200, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 * 1.1, (y1 - y0) / 2 * 1.1, -(y1 - y0) / L2 * T * 0.08 * wk, (x1 - x0) / L2 * T * 0.08 * wk, '#1C1712', 0.7 * dark, j, 0, 0);
          if (glow > 0.02) qAlong(Q, 1324, x0, y0, x1, y1, T * 0.42 * wk, C.col, 1, glow, j * 0.37 + C.sd, 0, 1.25); }
        const R = C.R * T; if (age < 0.75) { const pe = age / 0.75; Q.quad(1327, X, Y - T * 0.25 * (1 - pe), R * (C.big ? 1.15 : 0.95), 0, 0, R * (C.big ? 1.15 : 0.95), C.col, soft ? 0.7 : 1, pe, C.sd, 0); }
        if (age < 0.6) Q.quad(1325, X, Y, R * 1.35, 0, 0, R * 1.35 * 0.62, C.col, 1, age / 0.6, C.sd, 0);
        if (age < 0.15 && !soft) Q.glow(X, Y - T * 0.3, R * 0.9, '#FFFFFF', 0.3 * (1 - age / 0.15)); }
      // the beams: the cores charging at the four apertures, then four converging cores on the same frame, held, cut cleanly
      const ec = A.beams ? H.elCol(A.beams.st.el) : '#FFFFFF';
      if (A.beams && !A.beams.on) for (const R of A.rings) { const k = cl01((g.t - A.beams.t0) / Math.max(0.01, A.beams.tc - A.beams.t0)), X = H.sx(R.x), Y = H.sy(R.y) - R.z * T * CE; Q.quad(1194, X, Y, T * 0.9, 0, 0, T * 0.9, ec, 1, k, R.i * 1.7, 0); }
      const bg = beamGeom(); if (bg) { const B = A.beams, u = cl01((g.t - B.tc) / Math.max(0.01, B.t1 - B.tc)), pw = 1 - 0.2 * u;
        for (let i = 0; i < 4; i++) { const b = bg[i]; qAlong(Q, 1326, b[0], b[1], b[2], b[3], T * 0.55 * pw, ec, 1, 1, i * 2.3, 0, 1.12); }
        Q.quad(1327, bg[0][2], bg[0][3], T * 0.85, 0, 0, T * 0.85, ec, 0.5, 0.3 + 0.5 * u, 3.1, 0); Q.quad(1335, bg[0][2], bg[0][3], T * 1.0, 0, 0, T * 1.0, ec, 0.75, 1, 0, 0);
        if (id() === 'AN06' && !low) for (let k = 0; k < 2; k++) { qAlong(Q, 1326, bg[k * 2][0], bg[k * 2][1], bg[0][2], bg[0][3], T * 0.16, '#FF8AC0', 0.8, 0.3, k, 0, 1.1); Q.quad(1328, bg[0][2], bg[0][3] - T * 0.6, T * 0.6, 0, 0, T * 0.6, '#FF5A9A', 0.9, 0, 0, 0); } }
      // Asteria (6-star): the four stars unfold into an astrolabe round the pet; then a constellation to the linked victims, or one lens on a lone foe
      if (A.astro) { const As = A.astro, op = sm((g.t - As.t0) / Math.max(0.05, As.tc - As.t0)), fade = 1 - sm((g.t - As.t1 + 0.25) / 0.25); if (g.t > As.t1) A.astro = null;
        else { const X = H.sx(me.x), Y = H.sy(me.y) - bodyLen() * 0.5 * T * CE, Rr = (orbR() + 0.3) * T; Q.quad(1334, X, Y, Rr, 0, 0, Rr * 0.62, '#C8B0FF', 0.9 * fade, op, g.t * 0.6, 0);
          if (As.lens && As.vx != null) Q.quad(1335, H.sx(As.vx), H.sy(As.vy) - bodyLen() * 0.4 * T * CE, T * 1.6, 0, 0, T * 1.6, '#C8B0FF', fade, 2, 0, 0);
          if (As.links && A.beams && A.beams.vic) { for (const e of mons) { if (!(e.dead) && e !== A.beams.vic && A.beams.st.hits.includes(root(e))) qAlong(Q, 1332, H.sx(A.beams.vic.x), H.sy(A.beams.vic.y) - T * 0.4, H.sx(e.x), H.sy(e.y) - T * 0.4, T * 0.3, '#C8B0FF', fade, 0, wid(e), 0, 1.05); } } } }
      // the rings joining a move: a bright snap round the feet on its landing
      if (A.slam) { const a2 = (g.t - A.slam.t0) / 0.45; if (a2 > 1) A.slam = null; else Q.quad(1325, H.sx(A.slam.x), H.sy(A.slam.y), orbR() * 2.2 * T, 0, 0, orbR() * 2.2 * T * 0.6, Lk.l, 0.9, a2, 2.2, 0); }
      // the hoop's front half (all of it is drawn under the pet once the pet is through)
      if (A.hoop && !A.hoop.crossed) drawHoop(c, Q, 1);
      // the shooting star: the real pet at the head of its element's comet
      const fl = A.fl, tr = fl ? (TRL.trail = liveTrail(fl), TRL.star = fl.star, TRL.t0 = g.t, TRL.live = 1, TRL.ux = fl.P.ux, TRL.uy = fl.P.uy, TRL) : A.trail;
      if (tr && tr.trail.length >= 2) { const n = tr.trail.length, fade = tr.live ? 1 : 1 - cl01((g.t - tr.t0) / 0.6), Sx = tr.star, ei = EIDX[Sx.e] != null ? EIDX[Sx.e] : 5, sd = (A.tok % 97) / 100;
        RB.x.length = RB.y.length = RB.h.length = RB.a.length = n;
        for (let i = 0; i < n; i++) { const q = tr.trail[i], k = i / (n - 1); RB.x[i] = H.sx(q.x); RB.y[i] = H.sy(q.y) - bodyLen() * 0.5 * T * CE; RB.h[i] = T * (0.2 + 0.42 * Math.pow(k, 0.6)); RB.a[i] = fade * (0.15 + 0.7 * k); }
        if (ei === 7) for (let i = 0; i < n; i += 2) Q.quad(1322, RB.x[i], RB.y[i], RB.h[i] * 0.9, 0, 0, RB.h[i] * 0.9, Sx.wake, RB.a[i] * 0.8, 0, 0, 0);   // (the dark star's black-violet core, laid over)
        Q.lstrip(1321, n, RB.x, RB.y, RB.h, RB.a, Sx.wake, ei + sd, T);
        const hx = RB.x[n - 1], hy = RB.y[n - 1];
        if (tr.live) { const ux = tr.ux * T * 0.9, uy = tr.uy * T * 0.9 * 0.55; Q.quad(1323, hx - tr.ux * T * 0.2, hy - tr.uy * T * 0.1, ux, uy, -uy, ux, Sx.wake, 0.6, ei, 0, 0); }   // (behind the pet: its silhouette leads the comet)
        if (!low) starBits(Q, tr, n, fade, T, ei);
        if (id() === 'AN02') for (let sgn = -1; sgn <= 1; sgn += 2) { const lw = (fl ? fl.lane : 1.5 * Wd) * 0.5 * sgn, a0 = tr.trail[0], a1 = tr.trail[n - 1], d = hyp(a1.x - a0.x, a1.y - a0.y) || 1, nx = -(a1.y - a0.y) / d * lw, ny = (a1.x - a0.x) / d * lw; qAlong(Q, 1326, H.sx(a0.x + nx), H.sy(a0.y + ny), H.sx(a1.x + nx), H.sy(a1.y + ny), T * 0.12, '#FFFFFF', 0.55 * fade, 0.2, sgn, 0, 1.05); }   // (Swallowtail: two forked white streamlines along the wider lane)
        if (id() === 'AN10') { for (let i = 0; i < n; i++) { RB.h[i] = T * 0.13; RB.y[i] += Math.sin(i * 0.9 + g.t * 12) * T * 0.3; } Q.lstrip(1190, n, RB.x, RB.y, RB.h, RB.a, '#E8242E', 2.2, T); } }   // (Nezha: red silk traces the flight)
    }
    const TRL = { trail: null, star: null, t0: 0, live: 1, ux: 1, uy: 0 };
    /* the live wake ends just behind the pet, so its silhouette stays visible at the head (one array reused, no allocation a frame) */
    const TRIM = [];
    function liveTrail(fl) { const n = fl.trail.length; TRIM.length = 0; for (let i = 0; i < n; i++) TRIM.push(fl.trail[i]); if (n >= 2) { const L = bodyLen() * 0.75, q = fl.trail[n - 1]; A.tmpHead = A.tmpHead || { x: 0, y: 0, t: 0 }; A.tmpHead.x = q.x - fl.P.ux * L; A.tmpHead.y = q.y - fl.P.uy * L; A.tmpHead.t = q.t; TRIM[n - 1] = A.tmpHead; } return TRIM; }
    /* each element's own bits along the wake (AK-FX sprites: hearts, feathers, leaves, splinters, forks; the painter's embers, chips, foam) */
    function starBits(Q, tr, n, fade, T, ei) {
      for (let i = 1; i < n; i += 2) { const x = RB.x[i], y = RB.y[i], j = i * 1.7 + (A.tok % 13), s = (Math.sin(j * 12.9) * 0.5 + 0.5), c2 = Math.cos(j * 7.1), a = fade * i / n, sz = T * (0.32 + 0.25 * s), ph = g.t * 7 + j;
        if (ei === 5) { if (i + 2 < n) { qAlong(Q, 1332, x, y, RB.x[i + 2] + (s - 0.5) * T * 1.2, RB.y[i + 2] + c2 * T * 0.8, T * 0.35, '#FFC21A', a, 0, j, 0, 1.05); if (s > 0.55) qAlong(Q, 1332, x, y, x + c2 * T * 1.1, y - s * T * 1.0, T * 0.25, '#FFE45A', a * 0.8, 0, j + 3, 0, 1.05); } }   // (branching gold lightning: gold even on Light's palette)
        else if (ei === 6) { Q.quad(1328, x + (s - 0.5) * T * 1.1, y - T * (0.2 + 0.5 * s), sz, 0, 0, sz, '#FF7AB8', a, 0, 0, 0); }
        else if (ei === 0) { Q.fire(x + (s - 0.5) * T * 0.7, y - T * 0.25 * s, T * 0.38, 1, 0.7 * a, j); }
        else if (ei === 1) { Q.ring(x, y, T * (0.25 + 0.35 * s), '#FFFFFF', 0.45 * a); Q.glow(x + c2 * T * 0.4, y + T * 0.35 * Math.sin(j), T * 0.18, '#E8FFFF', 0.8 * a); }
        else if (ei === 2) { const an = j * 2.3; Q.quad(1331, x + (s - 0.5) * T * 1.3, y + c2 * T * 0.6, Math.cos(an) * sz * 1.4, Math.sin(an) * sz * 1.4, -Math.sin(an) * sz * 0.5, Math.cos(an) * sz * 0.5, '#E0F4FF', a, 0, 0, 0); }
        else if (ei === 3) { const an = ph * 1.6 + i; Q.quad(1330, x + Math.cos(an) * T * 0.6, y + Math.sin(an) * T * 0.4, Math.cos(an) * sz, Math.sin(an) * sz, -Math.sin(an) * sz * 0.6, Math.cos(an) * sz * 0.6, '#8FE8C8', a, 0, 0, 0); }
        else if (ei === 4) { const an = ph * 1.3 + i; Q.quad(1199, x + Math.cos(an) * T * 0.65, y + Math.sin(an) * T * 0.42, T * 0.15, 0, 0, T * 0.15, '#8A6A44', a, j, an, 0); }
        else { const an = j * 1.9; Q.quad(1329, x + (s - 0.5) * T, y + c2 * T * 0.5, Math.cos(an) * sz * 1.3, Math.sin(an) * sz * 1.3, -Math.sin(an) * sz * 0.5, Math.cos(an) * sz * 0.5, '#D8B0FF', a, 0, 0, 0); } }
    }
    /* the 2D fallback (no WebGL): the same pictures, simpler */
    function fx2D(c) {
      const T = H.Tz(), Lk = look(); c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      for (const C of A.cracks) { const u = (g.t - C.t0) / C.life, glow = 1 - sm(u / 0.45), dark = 1 - sm((u - 0.5) / 0.5), age = g.t - C.t0;
        if (age < 0.6) { const pe = age / 0.6, X = H.sx(C.x), Y = H.sy(C.y), R = C.R * T * (0.4 + 0.8 * easeO(pe)); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55 * (1 - pe); c.fillStyle = C.col; c.beginPath(); c.ellipse(X, Y - T * 0.2, R * 0.8, R * 0.6, 0, 0, TAU); c.fill(); c.globalAlpha = 0.8 * (1 - pe); c.strokeStyle = C.col; c.lineWidth = T * 0.12; c.beginPath(); c.ellipse(X, Y, R * 1.2, R * 0.75, 0, 0, TAU); c.stroke(); }   // (v606: the explosion and its shockwave, simply)
        for (const p of C.br) { c.beginPath(); c.moveTo(H.sx(p[0][0]), H.sy(p[0][1])); for (let j = 1; j < p.length; j++) c.lineTo(H.sx(p[j][0]), H.sy(p[j][1]));
          c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.6 * dark; c.strokeStyle = '#1C1712'; c.lineWidth = Math.max(1.5, T * 0.08); c.stroke();
          if (glow > 0.02) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = glow; c.strokeStyle = C.col; c.lineWidth = Math.max(2, T * 0.14); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(1, T * 0.04); c.stroke(); } } }
      c.globalCompositeOperation = 'lighter';
      const bg = beamGeom(); if (bg) { const col = H.elCol(A.beams.st.el); for (const [x0, y0, x1, y1] of bg) { c.globalAlpha = 0.85; c.strokeStyle = col; c.lineWidth = T * 0.26; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = T * 0.08; c.stroke(); } }
      for (const B of A.rings) { const n = B.trail.length; if (n < 2 || B.vis < 0.3) continue; c.strokeStyle = Lk.l; for (let i = 1; i < n; i++) { const a = B.trail[i - 1], b = B.trail[i]; c.globalAlpha = 0.6 * i / n; c.lineWidth = Math.max(1, T * 0.1 * i / n); c.beginPath(); c.moveTo(H.sx(a.x), H.sy(a.y) - a.z * T * CE); c.lineTo(H.sx(b.x), H.sy(b.y) - b.z * T * CE); c.stroke(); } }
      c.restore();
      if (A.hoop && !A.hoop.crossed) drawHoop(c, null, 1);
      const fl = A.fl, tr = fl ? { trail: liveTrail(fl), star: fl.star, live: 1 } : A.trail;
      if (tr && tr.trail.length >= 2) { const n = tr.trail.length, fade = tr.live ? 1 : 1 - cl01((g.t - tr.t0) / 0.6); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (let i = 1; i < n; i++) { const a = tr.trail[i - 1], b = tr.trail[i], k = i / n, y0 = H.sy(a.y) - bodyLen() * 0.5 * T * CE, y1 = H.sy(b.y) - bodyLen() * 0.5 * T * CE; c.globalAlpha = fade * k; c.strokeStyle = tr.star.wake; c.lineWidth = T * 0.9 * k; c.beginPath(); c.moveTo(H.sx(a.x), y0); c.lineTo(H.sx(b.x), y1); c.stroke(); c.strokeStyle = tr.star.core; c.lineWidth = T * 0.3 * k; c.stroke(); }
        if (tr.star.k === 'heart') { c.fillStyle = '#FF7AB8'; for (let i = 1; i < n; i += 3) { const q = tr.trail[i], X = H.sx(q.x) + Math.sin(i * 7) * T * 0.4, Y = H.sy(q.y) - bodyLen() * 0.8 * T * CE, s = T * 0.16; c.globalAlpha = fade * i / n; c.beginPath(); c.moveTo(X, Y + s * 0.6); c.bezierCurveTo(X - s * 1.2, Y - s * 0.3, X - s * 0.5, Y - s * 1.2, X, Y - s * 0.45); c.bezierCurveTo(X + s * 0.5, Y - s * 1.2, X + s * 1.2, Y - s * 0.3, X, Y + s * 0.6); c.fill(); } }
        c.restore(); }
    }
    /* the HUD: the four pips split in two, eight halves filled in order; pairs 1-2, 3-4, 5-6, 7-8 the four mark phases */
    function hud(c, x, y) {
      const k = S.k, col = look().l, bw = 50; c.save(); c.fillStyle = 'rgba(12,9,26,.72)'; GFX.rr(c, x, y, bw, 22, 8); c.fill(); c.strokeStyle = col; c.globalAlpha = 0.6; c.lineWidth = 1.5; GFX.rr(c, x + 1, y + 1, bw - 2, 20, 7); c.stroke(); c.globalAlpha = 1;
      for (let i = 0; i < 4; i++) { const px = x + 8 + i * 11.3, py = y + 11, s2 = i === 3 ? 4.8 : 4.1;
        for (let h = 0; h < 2; h++) { const n = i * 2 + h, on = n < k; c.fillStyle = on ? col : 'rgba(255,255,255,.2)'; c.beginPath();
          if (h === 0) { c.moveTo(px - 0.5, py - s2); c.lineTo(px - 0.5, py + s2); c.lineTo(px - s2 - 0.5, py); } else { c.moveTo(px + 0.5, py - s2); c.lineTo(px + s2 + 0.5, py); c.lineTo(px + 0.5, py + s2); }
          c.closePath(); c.fill(); }
        if (i === 3 && k === 7) { c.globalAlpha = 0.5 + 0.5 * Math.sin(g.t * 9); c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.3; c.beginPath(); c.arc(px, py, 6.5, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
      c.restore();
    }
    function end() { reset('end'); }
    return { A, step, update, reset, end, ents, drawEnt, fxGPU, fx2D, hud, preflight, starOf, get flying() { return !!A.fl; } };
  }
  return { make, iconURL, wantImg, IMG, STAR, get ART() { return typeof ANK_ART !== 'undefined' ? ANK_ART : null; } };
})();
if (typeof self !== 'undefined') self.ANKLETS_RT = ANKLETS_RT;
