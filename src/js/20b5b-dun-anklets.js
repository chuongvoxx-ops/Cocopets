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
      enc: 1, hoop: null, fl: null, beams: null, cracks: [], ribbons: [], tok: 0, lastFin: -9 };
    wantImg();
    const look = () => (S.d && S.d.look) || { l: '#FFFFFF', b: '#888', e: '#FFF', g: '#E8BE58' };
    const e8 = el => (typeof e8Of === 'function' ? e8Of(el) : 'thunder');
    const starOf = el => STAR[e8(el)] || STAR.thunder;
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
      const L = bodyLen(), r = orbR(), a = (dir || A.spinDir || 1) * t / O.period * TAU + i * Math.PI / 2, tilt = O.tilt * D2R;
      let x = Math.cos(a) * r, y = Math.sin(a) * r * 0.9; const front = Math.max(0, Math.sin(a)); x *= 1 + 0.16 * front; y *= 1 + 0.1 * front;   // (eases out round the face)
      out.x = me.x + x; out.y = me.y + y; out.z = (me.z || 0) + L * 0.5 + Math.sin(a) * r * Math.sin(tilt) * 2.2 + Math.sin(t * 2.3 + i) * 0.03 * L; out.a = a; return out;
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
      A.cracks.push({ x, y, R, br, t0: g.t, life: five ? 1.8 : 2.4, col, a0, big: !five }); if (A.cracks.length > 4) A.cracks.shift();
      { const sh = H.shake; if (rm()) H.shake = null; try { K.impactAt(x, y, !five); } finally { H.shake = sh; } }   // (shake, rock chips, dust, the scar decal, a thud: the Claymore's ground impact, reused)
      K.fxPush({ kind: 'blast', x, y, R: R * 0.9, life: five ? 0.5 : 0.62, col, fin: !five, sd: Math.random() * 9 });
      K.fxPush({ kind: 'quake', x, y, R, life: 0.6, col: look().l, ec: col, big: 1, sd: Math.random() * 9 });
    }
    /* ---- hit 7: four beams, one event ---- */
    function ray(ctx, st, tk) {
      const T = st.T, tc = F.at[6] * T, t1 = F.end[6] * T;
      A.rings.forEach((B, k) => { B.mv = { kind: 'rack', st, t0: g.t, tc: g.t + tc, t1: g.t + t1, k, from: null }; });
      A.beams = { st, t0: g.t, tc: g.t + tc, t1: g.t + t1, on: false, x1: 0, y1: 0, tk };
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
          if (r.hit && id() === 'AN09' && !links.length) K.fxPush({ kind: 'star', x0: vic.x, y0: vic.y - 1, m: vic, life: 0.3, col: '#C8B0FF' });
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
        K.fxPush({ kind: 'blast', x: e.m.x, y: e.m.y, R: 0.7 * Wd, life: 0.35, col: fl.star.wake, sd: Math.random() * 9 }); if (res.hit) sfx(1568 + fl.n * 120, 0.06, 'square', 0.035); }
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
      if (A.hoop && !A.hoop.crossed && ((x - A.hoop.cx) * fl.P.ux + (y - A.hoop.cy) * fl.P.uy) > 0) { A.hoop.crossed = true; if (id() === 'AN10' || id() === 'AN06') K.fxPush({ kind: 'bloom', x: A.hoop.cx, y: A.hoop.cy, R: 0.9 * Wd, life: 0.5, col: id() === 'AN10' ? '#FF6A86' : '#FF9ACD' }); }
      if (u >= 1) endFlight(fl, 'landed');
    }
    function endFlight(fl, why) {
      fl.done = true; fl.why = why; fl.tEnd = g.t; if (me.ank === fl) me.ank = null; A.trail = { trail: fl.trail.slice(), star: fl.star, t0: g.t, lane: fl.lane, sw: id() === 'AN02', nz: id() === 'AN10' };   // (the effects trail outlives the dash)
      if (why === 'landed') K.fxPush({ kind: 'blast', x: me.x, y: me.y, R: 1.0 * Wd, life: 0.4, col: fl.star.wake, sd: Math.random() * 9 });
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
      A.hoop = null; A.beams = null; A.spinDir = 1; for (const B of A.rings) { B.mv = null; B.vis = 1; B.glow = 0; B.trail.length = 0; }
      if (why === 'end' || why === 'equip' || why === 'swap' || why === 'hidden') { A.cracks.length = 0; A.trail = null; }
      if (why === 'end') A.enc++;
    }
    /* ================= drawing ================= */
    function ents(out) {
      for (const B of A.rings) if (B.vis > 0.05 && !B.hid) out.push([B.y + (B.z > bodyLen() * 0.5 ? 0.001 : 0), B]);
      if (A.hoop && g.t >= A.hoop.t0 + 0.6 * (A.hoop.tm - A.hoop.t0) && g.t < A.hoop.tb1) out.push([(A.hoop.crossed ? me.y - 0.05 : Math.min(A.hoop.cy, me.y) - 0.02), HOOP_ENT]);   // (the rear half always under the pet until it is through)
      return out;
    }
    const HOOP_ENT = { an: 1, hoopRear: 1 };
    function ringDiam() { return Math.max(0.42, O.ring * bodyLen() * 1.7); }   // (tuning: the kit's 0.34 body widths read too small on a phone at the Tower's zoom (captures): about half the drawn body's width)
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
      drawRing2D(c, B);
    }
    /* the hoop's rim as a ribbon of fire: pass 0 the rear half (under the pet), 1 the front half (over it), 2 all of it */
    const RB = { x: [], y: [], h: [], a: [] }, PTS = Array.from({ length: 41 }, () => [0, 0, 0]), RUNS = [];
    function hoopAlpha(Hh) { const t = g.t; if (t < Hh.t0) return 0; if (t < Hh.tm) return sm((t - (Hh.t0 + 0.6 * (Hh.tm - Hh.t0))) / (0.4 * (Hh.tm - Hh.t0))); if (t < Hh.tb0) return 1; return 1 - sm((t - Hh.tb0) / Math.max(0.01, (Hh.tb1 - Hh.tb0) * 0.6)); }
    function drawHoop(c, Q, pass) {
      const Hh = A.hoop; if (!Hh) return; const al = hoopAlpha(Hh); if (al < 0.02) return;
      let own = false; if (!Q) { const FG = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; try { if (FG && FG.usable() && !(typeof window !== 'undefined' && window.__DUN_GL === 0)) { Q = FG.begin(c, null); own = !!Q; } } catch (e) { Q = null; } }
      const T = H.Tz(), N = 40, low = !!(st && st.lowFx), pts = PTS;
      for (let i = 0; i <= N; i++) { const th = i / N * TAU, q = hoopPt(Hh, th, tmp2), P = pts[i]; P[0] = H.sx(q.x); P[1] = H.sy(q.y) - q.z * T * CE; P[2] = q.d; }
      const sel = i => pass === 2 || (pass === 1 ? pts[i][2] >= 0 : pts[i][2] < 0);
      // runs of the rim on this side (pooled: no allocation a frame)
      let nr = 0, cur = null; for (let i = 0; i <= N; i++) { if (sel(i)) { if (!cur) { cur = RUNS[nr] || (RUNS[nr] = []); cur.length = 0; nr++; } cur.push(pts[i]); } else cur = null; }
      const runs = RUNS; runs.n = nr;
      const w = Hh.tw * T, flick = rm() ? 0.92 : 0.85 + 0.15 * Math.sin(g.t * 31);
      for (let ri = 0; ri < runs.n; ri++) { const run = runs[ri]; if (run.length < 2) continue;
        if (Q) { const n = run.length; RB.x.length = RB.y.length = RB.h.length = RB.a.length = n; for (let i = 0; i < n; i++) { RB.x[i] = run[i][0]; RB.y[i] = run[i][1]; RB.h[i] = w * (pass === 2 ? 1 : 0.6 + 0.4 * Math.min(1, Math.min(i, n - 1 - i) / 3 + 0.5)); RB.a[i] = al * flick; }
          Q.lstrip(1190, n, RB.x, RB.y, RB.h, RB.a, HOOP[1], 1 + 0.37, T);
          for (let i = 0; i < n; i += low ? 4 : 2) { Q.glow(run[i][0], run[i][1], w * 1.4, HOOP[2], 0.32 * al); if (!low && i % 4 === 0) Q.fire(run[i][0], run[i][1] - w * 0.3, w * 0.9, 0.9, 0.55 * al, i * 0.37 + g.t); } }
        else { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round'; [[w * 2.2, HOOP[2], 0.35], [w * 1.2, HOOP[1], 0.8], [w * 0.45, HOOP[0], 0.95]].forEach(([lw, col, a]) => { c.strokeStyle = col; c.globalAlpha = a * al * flick; c.lineWidth = lw; c.beginPath(); c.moveTo(run[0][0], run[0][1]); for (let i = 1; i < run.length; i++) c.lineTo(run[i][0], run[i][1]); c.stroke(); }); c.restore(); } }
      // Nezha's Wheels: the lotus opens round the hoop
      if (pass !== 0 && id() === 'AN10' && Q) for (let k = 0; k < 8; k++) { const q = hoopPt(Hh, k / 8 * TAU + g.t, tmp2); Q.glow(H.sx(q.x), H.sy(q.y) - q.z * T * CE, T * 0.35, '#FF6A86', 0.6 * al); }
      if (own) { try { self.NIDHOGG_MOVES.FGFX.flush(c); } catch (e) {} }
    }
    function beamGeom() {
      const B = A.beams; if (!B || !B.on) return null; const T = H.Tz(), out = [];
      for (const R of A.rings) { let ox = R.x, oy = R.y; if (H.solidAt(Math.floor(ox), Math.floor(oy))) { ox = me.x; oy = me.y; }   // (a muzzle in cover fires from the pet)
        out.push([H.sx(ox), H.sy(oy) - R.z * T * CE, H.sx(B.x1), H.sy(B.y1) - bodyLen() * 0.35 * T * CE]); }
      return out;
    }
    function fxGPU(c, Q) {
      const T = H.Tz(), low = !!(st && st.lowFx), Lk = look(), el = S.lastEl;
      // the rings' trails
      if (!low) for (const B of A.rings) { const n = B.trail.length; if (n < 3 || B.vis < 0.3) continue; RB.x.length = RB.y.length = RB.h.length = RB.a.length = n;
        for (let i = 0; i < n; i++) { const q = B.trail[i], k = i / (n - 1); RB.x[i] = H.sx(q.x); RB.y[i] = H.sy(q.y) - q.z * T * CE; RB.h[i] = T * (S.d.s >= 5 ? 0.13 : 0.09) * ((S.w && S.w.k >= 10) ? 1.3 : 1) * Math.pow(Math.sin(Math.PI * Math.pow(k, 1.6)), 0.75); RB.a[i] = 0.7 * k; }
        Q.lstrip(1190, n, RB.x, RB.y, RB.h, RB.a, id() === 'AN08' ? '#7AFFB0' : Lk.l, 2.5, T); }
      // cracks: luminous fractures, then dark seams
      for (const C of A.cracks) { const u = (g.t - C.t0) / C.life, glow = (1 - sm(u / 0.45)) * (rm() ? 0.6 : 1), dark = 1 - sm((u - 0.5) / 0.5);
        for (const p of C.br) for (let j = 1; j < p.length; j++) { const x0 = H.sx(p[j - 1][0]), y0 = H.sy(p[j - 1][1]), x1 = H.sx(p[j][0]), y1 = H.sy(p[j][1]), wk = (1 - j / p.length * 0.6) * (C.big ? 1.25 : 1);
          if (dark > 0.02) Q.quad(1200, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 * 1.1, (y1 - y0) / 2 * 1.1, -(y1 - y0) / (hyp(x1 - x0, y1 - y0) || 1) * T * 0.08 * wk, (x1 - x0) / (hyp(x1 - x0, y1 - y0) || 1) * T * 0.08 * wk, '#1C1712', 0.7 * dark, j, 0, 0);
          if (glow > 0.02) K.beamQ(Q, 1191, x0, y0, x1, y1, T * 0.16 * wk, C.col, glow, 1, j * 0.3 + C.x, 1); } }
      // the beams: four cores from four origins, one hold, cut cleanly
      const bg = beamGeom(); if (bg) { const B = A.beams, u = cl01((g.t - B.tc) / Math.max(0.01, B.t1 - B.tc)), pw = 1 - 0.25 * u;
        for (const [x0, y0, x1, y1] of bg) { K.beamQ(Q, 1191, x0, y0, x1, y1, T * 0.5 * pw, H.elCol(B.st.el), 1, 1.3, x0 * 0.01, 1); Q.glow(x0, y0, T * 0.45, '#FFFFFF', 0.8); }
        Q.glow(bg[0][2], bg[0][3], T * 0.9, H.elCol(B.st.el), 0.7); Q.star(bg[0][2], bg[0][3], T * 0.6, 0.9, '#FFFFFF');
        if (id() === 'AN06' && !low) for (let k = 0; k < 2; k++) K.beamQ(Q, 1191, bg[k * 2][0], bg[k * 2][1], bg[0][2], bg[0][3], T * 0.12, '#FF8AC0', 0.7, 0.8, k, 1); }
      // charging cores
      if (A.beams && !A.beams.on) for (const R of A.rings) { const k = cl01((g.t - A.beams.t0) / Math.max(0.01, A.beams.tc - A.beams.t0)); Q.glow(H.sx(R.x), H.sy(R.y) - R.z * T * CE, T * 0.5 * (0.3 + k), H.elCol(A.beams.st.el), 0.7 * k); }
      // the hoop's front half (or all of it once the pet is past)
      if (A.hoop && !A.hoop.crossed) drawHoop(c, Q, 1);
      // the shooting star: the comet's wake behind the real pet, its element's look
      const fl = A.fl, tr = fl ? { trail: liveTrail(fl), star: fl.star, t0: g.t, sw: id() === 'AN02', nz: id() === 'AN10', live: 1 } : A.trail;
      if (tr && tr.trail.length >= 2) { const n = tr.trail.length, fade = tr.live ? 1 : 1 - cl01((g.t - tr.t0) / 0.6), Sx = tr.star; RB.x.length = RB.y.length = RB.h.length = RB.a.length = n;
        for (let i = 0; i < n; i++) { const q = tr.trail[i], k = i / (n - 1); RB.x[i] = H.sx(q.x); RB.y[i] = H.sy(q.y) - bodyLen() * 0.5 * T * CE; RB.h[i] = T * 0.55 * Math.pow(k, 0.7); RB.a[i] = fade * (0.2 + 0.8 * k); }
        Q.lstrip(1190, n, RB.x, RB.y, RB.h, RB.a, Sx.wake, 0.5, T);
        for (let i = 0; i < n; i++) RB.h[i] *= 0.4; Q.lstrip(1190, n, RB.x, RB.y, RB.h, RB.a, Sx.core, 3.5, T);
        const hx = RB.x[n - 1], hy = RB.y[n - 1];
        if (tr.live) { Q.glow(hx, hy, T * 0.8, Sx.wake, 0.45); Q.glow(hx, hy, T * 0.35, Sx.core, 0.5); }
        if (!low) starBits(Q, tr, n, fade, T);
        if (tr.sw) for (const sgn of [1, -1]) { const lw = (tr.lane || fl && fl.lane || 1.5 * Wd) * 0.5 * sgn, a0 = tr.trail[0], a1 = tr.trail[n - 1], d = hyp(a1.x - a0.x, a1.y - a0.y) || 1, nx = -(a1.y - a0.y) / d * lw, ny = (a1.x - a0.x) / d * lw; K.beamQ(Q, 1191, H.sx(a0.x + nx), H.sy(a0.y + ny), H.sx(a1.x + nx), H.sy(a1.y + ny), T * 0.08, '#FFFFFF', 0.6 * fade, 0.6, sgn, 1); }
        if (tr.nz) { RB.h.fill(T * 0.12); for (let i = 0; i < n; i++) RB.y[i] += Math.sin(i * 0.9 + g.t * 12) * T * 0.25; Q.lstrip(1190, n, RB.x, RB.y, RB.h, RB.a, '#E8242E', 2.2, T); } }
    }
    /* the live wake ends just behind the pet, so its silhouette stays visible at the head (one array reused, no allocation a frame) */
    const TRIM = [];
    function liveTrail(fl) { const n = fl.trail.length; TRIM.length = 0; for (let i = 0; i < n; i++) TRIM.push(fl.trail[i]); if (n >= 2) { const L = bodyLen() * 0.45, q = fl.trail[n - 1]; A.tmpHead = A.tmpHead || { x: 0, y: 0, t: 0 }; A.tmpHead.x = q.x - fl.P.ux * L; A.tmpHead.y = q.y - fl.P.uy * L; A.tmpHead.t = q.t; TRIM[n - 1] = A.tmpHead; } return TRIM; }
    /* each element's own bits along the wake */
    function starBits(Q, tr, n, fade, T) {
      const Sx = tr.star, k = Sx.k;
      for (let i = 1; i < n; i += 2) { const x = RB.x[i], y = RB.y[i], j = i * 1.7 + (tr.t0 * 10 | 0), s = (Math.sin(j * 12.9) * 0.5 + 0.5), a = fade * i / n;
        if (k === 'bolt') { if (i + 2 < n) { const x2 = RB.x[i + 2] + (s - 0.5) * T * 0.9, y2 = RB.y[i + 2] + (Math.cos(j) - 0) * T * 0.6; Q.beam(x, y, x2, y2, T * 0.08, '#FFC21A', a); Q.beam(x, y, x2, y2, T * 0.03, '#FFFFFF', a); } }
        else if (k === 'heart') { Q.star(x + (s - 0.5) * T, y - T * 0.4 * s, T * 0.28, a, '#FF7AB8'); if (i % 4 === 1) { Q.glow(x - T * 0.5, y - T * 0.3, T * 0.5, '#FFC0DE', 0.4 * a); Q.glow(x + T * 0.5, y - T * 0.3, T * 0.5, '#FFC0DE', 0.4 * a); } }
        else if (k === 'ember') Q.fire(x + (s - 0.5) * T * 0.6, y - T * 0.2, T * 0.35, 1, 0.6 * a, j);
        else if (k === 'foam') { Q.ring(x, y, T * (0.2 + 0.3 * s), '#FFFFFF', 0.5 * a); Q.glow(x, y + T * 0.3 * Math.sin(j), T * 0.25, '#3FE0D0', 0.6 * a); }
        else if (k === 'shard') Q.star(x + (s - 0.5) * T * 1.2, y + (Math.cos(j) * 0.5) * T, T * 0.3, a, i % 3 ? '#E0F4FF' : '#C8B0FF');
        else if (k === 'leaf') { const ph = i * 0.8 + g.t * 14; Q.glow(x + Math.cos(ph) * T * 0.5, y + Math.sin(ph) * T * 0.35, T * 0.2, '#5AC89A', 0.8 * a); }
        else if (k === 'chip') { const ph = i * 1.3 + g.t * 9; Q.quad(1199, x + Math.cos(ph) * T * 0.6, y + Math.sin(ph) * T * 0.4, T * 0.14, 0, 0, T * 0.14, '#8A6A44', a, j, ph, 0); }
        else if (k === 'feather') { Q.glow(x, y, T * 0.45, '#2A1A3A', 0.5 * a); Q.glow(x, y - T * 0.2, T * 0.2, '#D8B0FF', 0.6 * a); } }
    }
    /* the 2D fallback (no WebGL): the same pictures, simpler */
    function fx2D(c) {
      const T = H.Tz(), Lk = look(); c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      for (const C of A.cracks) { const u = (g.t - C.t0) / C.life, glow = 1 - sm(u / 0.45), dark = 1 - sm((u - 0.5) / 0.5);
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
