/* ---------- (v561 WP) the weapon in battle: DunWeapon.create(H) ----------
   One runtime per dungeon (20b makes it; it follows whichever party member is played: only the played pet fights, the others wait
   on the bench, so only its weapon exists on the field). It listens once to every committed normal attack (20b tryFire: one call per
   action, with its id, the representative projectile's damage Sa = S x (1 + A), the interval T and the aim), advances the weapon's
   four-step chain, schedules the swing as timed simulation events in game time (so a pause never eats the combo window), resolves
   swept shapes against the legal enemies (line of sight from the pet, invulnerable and buried foes skipped, a multi-part boss struck
   once), applies marks and the fifty signature traits, launches the Satellites' real heavy rounds, and draws: the 3D model on the GPU
   (WEAPON_GL, 02fb; a plain 2D picture without WebGL), its trails and effects, and the four combo pips beside the portrait.
   Damage (as the design's reference): a direct hit deals Sa x step coefficient x (1 + mark + direct trait bonus), through hitMon with
   the pet's element and its normal crit rules (src 'weapon': no MP, never a normal-attack event); a secondary effect deals its
   multiple of Sa, no crit, no traits, no lifesteal, no charge (wsec). Nothing attacks while merely orbiting.
   Numbers: WEP_FAM / WEP_CFG (03c). H.test exposes the state to the tests. */
const DunWeapon = (() => {
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const lowFxOn = () => { try { return !!(st && st.lowFx); } catch (e) { return false; } };
  const hyp = Math.hypot, cl01 = u => (u < 0 ? 0 : u > 1 ? 1 : u), sm = u => { u = cl01(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u;
  const angD = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  const easeO = u => 1 - (1 - cl01(u)) * (1 - cl01(u)), easeIO = u => { u = cl01(u); return u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); };
  let WID = 0;
  const wid = m => m.__wid || (m.__wid = ++WID);

  function create(H) {
    const me = H.me, g = H.g, mons = H.mons, Wd = WEP_CFG.W;
    const S = { scars: [], w: null, d: null, F: null, pu: null, k: 0, cid: 0, ctx: null, lastT: -99, lastIv: 0.4, evs: [], fx: [], projs: [], seen: [], hide: false, fin: 0, blades: [], recov: 0,
      stats: { normals: 0, steps: 0, hits: 0, cuts: 0, rounds: 0, wep: 0, trait: 0, sec: 0, byStep: [0, 0, 0, 0, 0, 0, 0, 0] }, log: null };
    const rnd = () => Math.random();
    /* ---------------- equipment ---------------- */
    function equipFrom(p) {
      const w = H.wep ? H.wep() : typeof wepOf === 'function' && !(p && p.hero) /* v688 HERO: what she carries gives its strength; the blades in her hands are her own */ ? wepOf(p) : null, d = w ? WEP_BY_ID[w.d] : null;   // (H.wep: the training preview's fixed weapon)
      if (S.w === w && S.pu === (p && p.uid)) return;
      if (d && d.f === 'an' && !AK && typeof ANKLETS_RT !== 'undefined') AK = ANKLETS_RT.make(akBundle());   // (v604 AK: the Anklets' runtime, made once)
      S.w = w; S.d = d; S.F = d ? WEP_FAM[d.f] : null; S.pu = p && p.uid; TR = (d && !H.noTraits && TRAITS[d.id]) || {}; resetChain('equip');   // (H.noTraits: the tests' plain chain)
      S.blades = d ? (d.f === 'dd' ? [newBlade(0), newBlade(1)] : d.f === 'an' ? [] : [newBlade(0)]) : [];   // (v604 AK: the four rings live in AK)
      S.recov = 0;
    }
    function newBlade(i) { return { i, x: me.x, y: me.y, z: 0.5, yaw: 0, pitch: 0, roll: 0, glow: 0, mv: null, trail: [], open: 0, recoil: 0, aimA: 0, vx: 0, vy: 0 }; }
    function resetChain(why) { S.k = 0; S.ctx = null; S.fin = 0; if (AK) AK.reset(why); if (S.log) S.log.push(['reset', why, +g.t.toFixed(3)]); }
    /* (v604 AK) the Anklets' runtime (20b5b) and what it shares of this one */
    let AK = null;
    const isAn = () => !!(AK && S.F && S.F.id === 'an');
    function akBundle() { return { S, H, me, g, mons, legal, root, wid, order, inDisc, inLane, wallLen, seeFrom, bossy, bodyLen, markK, after, fxPush, impactAt, beamQ, ribbon, finDone }; }
    /* ---------------- helpers ---------------- */
    const bossy = m => !!(m && (m.boss || m.fiend || (m.fobj && m.forward)));
    function root(m) { const FD = H.fd && H.fd(); return m && m.fobj && m.forward && FD && FD.S && FD.S.m ? FD.S.m : m; }
    const legal = m => m && !m.dead && !m.falling && !m.under && !(m.hp <= 0) && !(m.fobj && !m.forward);
    const seeFrom = (x, y, m) => H.los(x, y, m.x, m.y) || hyp(m.x - x, m.y - y) < m.r + 0.6;
    const bodyLen = () => Math.max(0.5, H.size());
    function pickRoots(list) {   // one entry per real enemy (a boss's parts count once): the part itself if it is the body, else its nearest part
      const by = new Map(); for (const e of list) { const r = root(e.m), k = wid(r); const o = by.get(k); if (!o || (e.m === r && o.m !== r) || (o.m !== r && e.m !== r && e.o < o.o)) by.set(k, Object.assign({}, e, { r })); }
      return Array.from(by.values());
    }
    function inSector(px, py, a, half, R, from) {
      const out = []; for (const m of mons) { if (!legal(m)) continue; const dx = m.x - px, dy = m.y - py, d = hyp(dx, dy); if (d > R + m.r) continue; const tol = d > 1e-3 ? Math.asin(Math.min(1, m.r / d)) : Math.PI, da = angD(Math.atan2(dy, dx), a);
        if (d > m.r && Math.abs(da) > half + tol) continue; if (!seeFrom(from.x, from.y, m) && !seeFrom(px, py, m)) continue; out.push({ m, o: da, d }); }
      return out; }
    function inDisc(cx, cy, R, from) { const out = []; for (const m of mons) { if (!legal(m)) continue; const d = hyp(m.x - cx, m.y - cy); if (d > R + m.r) continue; if (from && !seeFrom(from.x, from.y, m) && !seeFrom(cx, cy, m)) continue; out.push({ m, o: d, d }); } return out; }
    function inLane(x0, y0, a, len, w, from) { const ux = Math.cos(a), uy = Math.sin(a), out = []; for (const m of mons) { if (!legal(m)) continue; const dx = m.x - x0, dy = m.y - y0, t = dx * ux + dy * uy, q = Math.abs(-dx * uy + dy * ux); if (t < -m.r || t > len + m.r || q > w / 2 + m.r) continue; if (from && !seeFrom(from.x, from.y, m) && !seeFrom(x0 + ux * Math.max(0, Math.min(len, t)), y0 + uy * Math.max(0, Math.min(len, t)), m)) continue; out.push({ m, o: t, d: q }); } return out; }
    /* order: the selected primary first when inside the shape, then contact order, then stable ids */
    function order(list, prim) { const L = pickRoots(list); L.sort((p, q) => (q.r === prim ? 1 : 0) - (p.r === prim ? 1 : 0) || p.o - q.o || wid(p.r) - wid(q.r)); return L; }
    /* how far the pet can see along an angle (walls stop thrusts and lanes) */
    function wallLen(x, y, a, max) { const step = 0.15; for (let s = step; s <= max; s += step) if (H.solidAt(Math.floor(x + Math.cos(a) * s), Math.floor(y + Math.sin(a) * s))) return Math.max(0, s - step); return max; }
    /* ---------------- damage ---------------- */
    function markK(m, step) { const k = S.w && S.w.m, M = WEP_CFG.marks, nf = S.F && S.F.id === 'an' ? S.F.edgeTo : S.F && S.F.id !== 'sa' ? S.F.steps.length - 1 : 3;   /* (v604 AK: Anklets' Edge on hits 1-6, Crown on 7-8) */ return (k === 'edge' && step < nf ? M.edge : 0) + (k === 'crown' && step >= nf ? M.crown : 0) + (k === 'hunt' && !bossy(m) ? M.hunt : 0) + (k === 'titan' && bossy(m) ? M.titan : 0); }
    function direct(ctx, st, m, coef, sub, extra) {
      const tb = (TR.bon ? TR.bon(ctx, st, m, sub) : 0) + (extra || 0), mk = markK(m, st.step), raw = st.Sa * coef * (1 + mk + tb); if (!(raw >= 0)) return { dealt: 0, killed: false };   /* (v637: never a hit that is not a number: a monster's health would be broken by it) */
      const hp0 = m.hp, dealt = H.hitMon(m, raw, { el: st.el, src: 'weapon', wpn: 1 }) || 0;
      if (dealt > 0 && st.fin && H.finHit) H.finHit(st.nid, m); S.stats.hits++; S.stats.byStep[st.step] += dealt; if (S.fx.length < 70) fxPush({ kind: 'hit', x: m.x, y: m.y, life: 0.28, col: H.elCol(st.el), k: S.F.id === 'cl' ? 1.4 : S.F.id === 'dd' ? 0.7 : 1, sd: rnd() * 9 }); const part = raw > 0 ? dealt * (tb / (1 + mk + tb)) : 0; S.stats.wep += dealt - part; S.stats.trait += part;
      if (S.log) S.log.push(['hit', st.step, sub | 0, wid(m), +raw.toFixed(3), +dealt.toFixed(3)]);
      return { dealt, killed: !!(m.dead || m.hp <= 0) && hp0 > 0 };
    }
    /* v693 PS: the chain's last step has struck its last authored blow (what a signature adds later is no part of it): 20b is told, once */
    const finDone = st => { if (st && st.fin && !st.told) { st.told = true; if (H.finDone) H.finDone(st.nid); } };
    function secondary(ctx, st, m, k, tag) {
      if (!legal(m)) return 0; const raw = st.Sa * k, dealt = H.hitMon(m, raw, { el: st.el, src: 'weapon', wsec: 1, noCrit: true, noText: false }) || 0;
      S.stats.sec += dealt; S.stats.trait += dealt; if (S.log) S.log.push(['sec', tag || '', wid(m), +raw.toFixed(3), +dealt.toFixed(3)]); return dealt;
    }
    /* ---------------- the timed events (game time) ---------------- */
    const after = (dt, fn, keep) => S.evs.push({ t: g.t + Math.max(0, dt), fn, keep: !!keep });
    /* ---------------- the normal attack ---------------- */
    function onNormal(ev) {
      if (!S.d || S.hide || me.dead || g.won) return;
      if (ev.id != null) { if (S.seen.includes(ev.id)) return; S.seen.push(ev.id); if (S.seen.length > 16) S.seen.shift(); }
      const T = Math.max(0.08, ev.T || 0.4), gap = g.t - S.lastT;
      if (S.k > 0 && gap > Math.max(WEP_CFG.resetIv[0], WEP_CFG.resetIv[1] * S.lastIv)) resetChain('idle');
      S.lastT = g.t; S.lastIv = T; S.stats.normals++;
      const F = S.F, k = S.k;
      // the chain: Broadsword, Spear, Satellite and the Daggers take a step every normal; the Claymore every other (shots 1, 3, 5, 7), recovering between
      let step = -1;
      if (F.every === 2) { const p = k % 8; if (p % 2 === 0) step = p / 2; else S.recov = g.t; }
      else step = k % (F.steps.length || 4);   // (v565: the Satellite's chain is five)
      // (v610 AB: told to the pet's attack pose (20b atkFin): this normal's id, whether it is the chain's final (strongest) step, and
      // when its contact lands, s after the shot (the Anklets' shooting star: its launch; the pet's two-handed thrust comes then))
      S.lastNid = ev.id; S.lastFin = step >= 0 && step === (F.steps.length || 4) - 1;
      S.lastHitT = step < 0 ? 0 : F.id === 'an' ? (F.hoopT ? F.hoopT[1] : 0.36) * T : F.slow ? Math.max(F.slow[0], F.slow[1] * T) : (F.atS ? F.atS[step] : F.at[0]) * T;
      if (step === 0 || !S.ctx) S.ctx = newCtx();
      S.k = k + 1; if ((F.every === 2 && S.k >= 8) || (F.every === 1 && S.k >= F.steps.length)) S.k = 0;   // (shot 5, or shot 9 for the Claymore, starts the next chain)
      if (step < 0) { recovMove(T); return; }
      const ctx = S.ctx, A = ev.A || {}, Sa = ev.Sa > 0 ? ev.Sa : 1;
      const tgt = A.t && legal(A.t) && hyp(A.t.x - me.x, A.t.y - me.y) <= WEP_CFG.R + A.t.r ? A.t : null, a = A.a != null ? A.a : Math.atan2(me.ay || -1, me.ax || 0);   // (the normal's legal target, in reach; else its clamped aim point)
      const Rr = WEP_CFG.R, aimD = tgt ? hyp(tgt.x - me.x, tgt.y - me.y) : Math.min(Rr * 0.5, 4);
      const reach = wallLen(me.x, me.y, a, Math.max(0.5, aimD));
      const pt = tgt ? { x: tgt.x, y: tgt.y } : { x: me.x + Math.cos(a) * reach, y: me.y + Math.sin(a) * reach };
      const st = { nid: ev.id, fin: S.lastFin, step, Sa, el: ev.el, T, a, tgt, pt, t0: g.t, cid: ctx.id, hits: [], from: { x: me.x, y: me.y } };
      S.lastSa = Sa; S.lastEl = ev.el;
      ctx.steps[step] = st; S.stats.steps++;
      if (TR.start) TR.start(ctx, st);
      if (F.id === 'an') { if (AK) AK.step(ctx, st); return; }   // (v604 AK: the eight-hit chain, 20b5b)
      if (F.id === 'sa') { if (step < 3) quickShot(ctx, st); else if (step === 3) chargeLaser(ctx, st); else splitNova(ctx, st); return; }   // (v565: the five-shot combo)
      if (F.id === 'dd' && step >= 3) { ddCombo(ctx, st); return; }   // (v567: the zigzags, the whirl, the plunge and the rain)
      if (F.id === 'dd') { F.at.forEach((f, sub) => { const tc = g.t + f * T; S.blades[sub].mv = moveFor(st, sub, tc); after(f * T, () => cut(ctx, st, sub)); }); return; }
      const dly = F.slow ? Math.max(F.slow[0], F.slow[1] * T) : (F.atS ? F.atS[step] : F.at[0]) * T, tc = g.t + dly; S.blades[0].mv = moveFor(st, 0, tc);
      if (F.id === 'sp' && step === 7) {   // (v567: the user: two ground-breakers in a row; the signatures after the second)
        const gap = Math.max(0.2, 0.4 * T); after(dly, () => { swing(ctx, st, true); if (!S.d) return; S.blades[0].mv = moveFor(st, 0, g.t + gap); after(gap, () => swing(ctx, st)); }); return; }
      after(dly, () => swing(ctx, st));   // (v563: the Claymore's slow, heavy fall)
    }
    /* (v564 WP) the user: "if player tap south one dagger should fly south attacking while the other would fly north": the second dagger's aim is
       the opposite way: the nearest enemy in reach behind the pet (within 70 degrees of straight back), else the mirror of the aim point */
    function backAim(st, aimD) {
      const ab = st.a + Math.PI; let best = null, bd = 1e9;
      for (const m of mons) { if (!legal(m)) continue; const dx = m.x - me.x, dy = m.y - me.y, d = hyp(dx, dy); if (d > WEP_CFG.R + m.r || Math.abs(angD(Math.atan2(dy, dx), ab)) > 70 * D2R || !seeFrom(me.x, me.y, m)) continue; if (d < bd) { bd = d; best = m; } }
      const reach = wallLen(me.x, me.y, ab, Math.max(0.5, best ? bd : aimD));
      st.tgt2 = best; st.pt2 = best ? { x: best.x, y: best.y } : { x: me.x + Math.cos(ab) * reach, y: me.y + Math.sin(ab) * reach };
    }
    const aimT = (st, sub) => (sub === 1 ? st.tgt2 : st.tgt), aimP = (st, sub) => (sub === 1 && st.pt2 ? st.pt2 : st.pt);
    function newCtx() { S.cid++; return { id: S.cid, steps: [], cuts: [], t: {} }; }
    /* the step's shape at contact (in tiles): a sector through the target, a full disc, or a lane down the aim line */
    function shapeOf(ctx, st, sub) {
      const F = S.F, s = st.step, W = Wd;
      const T0 = aimT(st, sub), p = T0 && legal(T0) && !(F.id === 'cl') ? { x: T0.x, y: T0.y } : aimP(st, sub);   // (the Claymore's point is locked at commitment: quick enemies can escape)
      const dP = hyp(p.x - st.from.x, p.y - st.from.y), a = dP > 0.05 ? Math.atan2(p.y - st.from.y, p.x - st.from.x) : st.a;
      let sh;
      if (F.id === 'bs') sh = s < 3 ? { k: 'sec', half: 60 * D2R, R: 1.5 * W } : { k: 'disc', R: 1.8 * W };
      else if (F.id === 'cl') sh = s < 3 ? { k: 'sec', half: 72.5 * D2R, R: 1.9 * W } : { k: 'disc', R: 2.2 * W };
      else if (F.id === 'sp') sh = s < 3 ? { k: 'sec', half: 75 * D2R, R: 1.65 * W } : s < 7 ? { k: 'lane', w: 0.7 * W, ext: 1.5 * W } : { k: 'lane', w: 0.9 * W, ext: 1.2 * W, slam: true };   // (v566: three sweeps, four quick thrusts, the ground-breaker)
      sh.cap = F.caps[s]; sh.p = p; sh.a = a; sh.dP = dP; sh.prim = T0 && legal(T0) ? T0 : null;
      if (TR.shape) TR.shape(ctx, st, sh);
      // a sector's pivot: a little back from the point toward the pet (a compact swing at close range)
      if (sh.k === 'sec') { const back = Math.min(0.6 * W, dP * 0.5); sh.px = p.x - Math.cos(a) * back; sh.py = p.y - Math.sin(a) * back; sh.R += back;  }
      if (sh.k === 'lane') { const want = dP + sh.ext; sh.len = wallLen(st.from.x, st.from.y, a, want); }
      return sh;
    }
    function collect(sh, st) {
      if (sh.k === 'sec') return order(inSector(sh.px, sh.py, sh.a, sh.half, sh.R, st.from), sh.prim);
      if (sh.k === 'disc') return order(inDisc(sh.p.x, sh.p.y, sh.R, st.from), sh.prim);
      return order(inLane(st.from.x, st.from.y, sh.a, sh.len, sh.w, st.from), st.tgt);
    }
    function swing(ctx, st, noAfter) {
      if (!S.d) return;
      const sh = shapeOf(ctx, st), coef = S.F.steps[st.step][1][0], L = collect(sh, st).slice(0, sh.cap);
      st.sh = sh; st.hits = [];
      L.forEach((e, i) => { const r = direct(ctx, st, e.m, coef, 0, TR.bonOrd ? TR.bonOrd(ctx, st, e.m, i) : 0); st.hits.push(e.r); if (i === 0) st.first = { x: e.m.x, y: e.m.y }; if (r.killed) st.kills = (st.kills || 0) + 1; });
      if (sh.slam) {   /* (v566) the ground-breaker slams into the floor where it struck: a disc, every enemy in it (the lane's too) */
        const c0 = st.first || { x: st.from.x + Math.cos(sh.a) * Math.min(sh.len, sh.dP), y: st.from.y + Math.sin(sh.a) * Math.min(sh.len, sh.dP) }, k2 = S.F.steps[st.step][1][1] || 0;
        st.slamAt = c0; order(inDisc(c0.x, c0.y, 1.3 * Wd, st.from), st.hits[0] || null).slice(0, sh.cap).forEach(e => { direct(ctx, st, e.m, k2, 1, 0); if (!st.hits.includes(e.r)) st.hits.push(e.r); });
        impactAt(c0.x, c0.y, false); fxPush({ kind: 'quake', x: c0.x, y: c0.y, R: 1.3 * Wd, life: 0.55, col: S.d.look.l, ec: H.elCol(st.el), big: 1, sd: rnd() * 9 }); }
      swingFx(st, sh, L.length);
      if (TR.after && !noAfter) TR.after(ctx, st);
      if (!noAfter) finDone(st);
    }
    /* a dagger cut: each blade one enemy, both preferring the same; the second rechecks and may redirect once within 1.5 W */
    function cut(ctx, st, sub) {
      if (!S.d || !S.F || S.F.id !== 'dd') return;   /* (v637: the pet was switched while the cut was still to come, and the new one bears another weapon) */
      const n = st.step * 2 + sub, coef = S.F.steps[st.step][1][sub]; let m = st.tgt && legal(st.tgt) ? st.tgt : null, extra = 0, redirect = false;
      if (sub === 1) { const c0 = ctx.cuts[n - 1]; const first = c0 && c0.m; if (first && !legal(first)) { const rr = (TR.redirR ? TR.redirR(ctx, st, c0) : 1.5) * Wd, from = c0.at || st.pt; let best = null, bd = 1e9; for (const q of mons) { if (!legal(q) || q === first) continue; const d = hyp(q.x - from.x, q.y - from.y) - q.r; if (d < rr && d < bd && seeFrom(me.x, me.y, q)) { bd = d; best = q; } } m = best; redirect = !!best; if (redirect && TR.redirBon) extra += TR.redirBon(ctx, st, c0); } else if (first && legal(first)) m = first; }
      if (!m) { // no aimed target: the nearest legal enemy within a short reach of the aim point
        let best = null, bd = 1e9; for (const q of mons) { if (!legal(q)) continue; const d = hyp(q.x - st.pt.x, q.y - st.pt.y) - q.r; if (d < 0.9 * Wd && d < bd && seeFrom(me.x, me.y, q)) { bd = d; best = q; } } m = best; }
      const rec = { n, m: m ? root(m) : null, at: m ? { x: m.x, y: m.y } : { x: st.pt.x, y: st.pt.y }, hit: false, killed: false, redirect };
      if (m && hyp(m.x - st.from.x, m.y - st.from.y) - m.r <= WEP_CFG.R + 0.5) { const r = direct(ctx, st, m, coef, sub, extra); rec.hit = true; rec.killed = r.killed; S.stats.cuts++; }
      ctx.cuts[n] = rec; if (rec.hit) st.hits.push(rec.m);
      cutFx(st, sub, rec);
      if (TR.cut) TR.cut(ctx, st, rec);
      if (n === 15 && TR.after8) TR.after8(ctx, st);
    }
    /* ---------------- (v567 WP) the Daggers' combo past the cuts ---------------- */
    /* one blade's strike as a cut record (traits read ctx.cuts: n = step x 2 + blade; after the plunge (cut 16) the after-chain signatures) */
    function ddStrike(ctx, st, sub, L, coef, at) {
      const n = st.step * 2 + sub, rec = { n, m: null, ms: new Set(), at: at || { x: st.pt.x, y: st.pt.y }, hit: false, killed: false };
      L.forEach((e, i) => { if (!legal(e.m)) return; const r = direct(ctx, st, e.m, coef, sub, 0); rec.ms.add(e.r); if (!rec.m) { rec.m = e.r; rec.at = { x: e.m.x, y: e.m.y }; } if (r.killed) rec.killed = true; if (!st.hits.includes(e.r)) st.hits.push(e.r); });
      rec.hit = !!rec.m; if (rec.hit) { S.stats.cuts++; if (!st.first) st.first = rec.at; }
      ctx.cuts[n] = rec; if (TR.cut) TR.cut(ctx, st, rec); if (n === 15 && TR.after8) TR.after8(ctx, st);
      return rec;
    }
    function ddCombo(ctx, st) {
      const s = st.step, T = st.T, F = S.F, wc = S.d.look.l, ec = H.elCol(st.el), from = st.from;
      if (s < 6) {   /* (v568) the user: after the first three hits "move chaotically, everywhere on screen ... move independently": each blade picks its
                        own enemy anywhere in view (the two different, not the one it just struck), zigzags there from wherever it is, slashes all along
                        the way, and hovers there till the next shot sends it on; no enemy in view: a random spot round the pet */
        const dur = Math.max(0.28, Math.min(0.5, 0.8 * T)), tc = dur * 0.7, RS = Math.max(WEP_CFG.R * 1.6, 6.5), pool = mons.filter(m => legal(m) && hyp(m.x - me.x, m.y - me.y) < RS + m.r).map(root).filter((m, i, a) => a.indexOf(m) === i), taken = new Set();
        S.blades.forEach((B, sub) => {
          let cand = pool.filter(m => !taken.has(m) && m !== B.lastM); if (!cand.length) cand = pool.filter(m => !taken.has(m)); if (!cand.length) cand = pool;
          const m = cand.length ? cand[Math.floor(rnd() * cand.length)] : null; if (m) taken.add(m); B.lastM = m;
          const an = rnd() * TAU, rr = (1.2 + rnd() * 1.6), sx = B.x, sy = B.y, ex = m ? m.x : me.x + Math.cos(an) * rr, ey = m ? m.y : me.y + Math.sin(an) * rr * 0.9, za = Math.atan2(ey - sy, ex - sx), len = hyp(ex - sx, ey - sy), zs = rnd() < 0.5 ? -1 : 1;
          B.mv = { kind: 'zig', sub, st, t0: g.t, ta: g.t + 0.01, tc: g.t + tc, tb: g.t + dur + 0.9, t1: g.t + dur + 1.15, sx, sy, ex, ey, m, za, len, zs, ua: tc / (dur + 0.9), from: null };
          after(tc, () => { if (!S.d) return; const L = order(inLane(sx, sy, za, Math.max(0.3, len), 0.9 * Wd, { x: sx, y: sy }), m && legal(m) ? m : null);
            if (m && legal(m) && !L.some(e => e.r === m)) L.unshift({ m, r: m, o: 0 });
            ddStrike(ctx, st, sub, L.slice(0, F.caps[s]), F.steps[s][1][sub], { x: ex, y: ey });
            fxPush({ kind: 'zig', x0: sx, y0: sy, a: za, len, zs, life: 0.3, col: wc, ec, sd: rnd() * 9 }); sfxTick(); });
        });
        if (TR.after) after(tc + 0.01, () => TR.after(ctx, st)); return;
      }
      if (s === 6) {   // the whirl: both blades circle the pet, slicing everything round it
        const dur = Math.max(0.3, Math.min(0.55, 0.9 * T)), tc = dur * 0.55;
        [0, 1].forEach(sub => { S.blades[sub].mv = { kind: 'whirl', sub, st, t0: g.t, ta: g.t + 0.02, tc: g.t + tc, tb: g.t + dur, t1: g.t + dur + 0.14, a0: st.a, from: null };
          after(tc * (sub ? 1 : 0.8), () => { if (!S.d) return; const L = order(inDisc(me.x, me.y, 1.8 * Wd, me), st.tgt && legal(st.tgt) ? root(st.tgt) : null).slice(0, F.caps[6]); ddStrike(ctx, st, sub, L, F.steps[6][1][sub], { x: me.x, y: me.y });
            fxPush({ kind: 'wheel', x: me.x, y: me.y, R: 1.5 * Wd, life: 0.34, col: wc, ec, a: st.a + (sub ? Math.PI : 0), spin: 1, st: 2, sd: rnd() * 9 }); sfxSwing(false); }); });
        if (TR.after) after(tc + 0.01, () => TR.after(ctx, st)); return;
      }
      // the plunge: both blades rise and drive into the ground at the target, then eight copies rain on the enemies round it
      const T0 = st.tgt && legal(st.tgt) ? st.tgt : null, p = T0 ? { x: T0.x, y: T0.y } : { x: st.pt.x, y: st.pt.y }, tc = Math.max(0.28, Math.min(0.45, 0.7 * T)), hold = 0.62;
      [0, 1].forEach(sub => { S.blades[sub].mv = { kind: 'plunge', sub, st, t0: g.t, ta: g.t + 0.02, tc: g.t + tc, tb: g.t + tc + hold, t1: g.t + tc + hold + 0.24, px: p.x, py: p.y, uc: (tc - 0.02) / (tc + hold - 0.02), from: null }; });
      after(tc, () => { if (!S.d) return; const prim = T0 && legal(T0) ? root(T0) : null;
        [0, 1].forEach(sub => { const L = order(inDisc(p.x, p.y, 1.2 * Wd, from), prim).slice(0, F.caps[7]); ddStrike(ctx, st, sub, L, F.steps[7][1][sub], { x: p.x, y: p.y }); });
        impactAt(p.x, p.y, false); fxPush({ kind: 'quake', x: p.x, y: p.y, R: 1.2 * Wd, life: 0.5, col: wc, ec, big: 1, sd: rnd() * 9 }); fxPush({ kind: 'cut', x: p.x, y: p.y, a: st.a, life: 0.28, col: wc, ec, x2: true, dir: 1, sd: rnd() * 9 });
        if (TR.after) TR.after(ctx, st);
        // the rain: eight copies, each falling on an enemy near the plunge (round the list), else on the ground near it
        const foes = order(inDisc(p.x, p.y, 2.6 * Wd, from), prim).map(e => e.m), list = [];
        for (let i = 0; i < 8; i++) { const m = foes.length ? foes[i % foes.length] : null, an = rnd() * TAU, rr = (0.3 + rnd()) * Wd;
          list.push({ i: i % 2, copy: 1, m, x: m ? m.x : p.x + Math.cos(an) * rr, y: m ? m.y : p.y + Math.sin(an) * rr * 0.9, z: 0, yaw: -Math.PI / 2 + (rnd() - 0.5) * 0.6, pitch: -1.45, roll: 0, glow: 1, open: 0, recoil: 0, vis: 0, trail: [], t0: g.t + 0.1 + i * 0.055, fall: 0.2, done: false, jx: (rnd() - 0.5) * 0.3 * Wd, jy: (rnd() - 0.5) * 0.2 * Wd }); }
        S.copies = list; const cp0 = list; try { H.sfx.note(1568, 0.08, 'triangle', 0.05, 2093); } catch (e) {}
        list.forEach(C => after(C.t0 - g.t + C.fall, () => { if (S.copies !== cp0 || !S.d) return; C.done = true; C.landT = g.t;
          const m = C.m && legal(C.m) && hyp(C.m.x - C.x, C.m.y - C.y) < 0.8 * Wd + C.m.r ? C.m : (order(inDisc(C.x, C.y, 0.6 * Wd, null), null)[0] || {}).m;
          if (m && legal(m)) direct(ctx, st, m, F.steps[7][1][2], 2, 0);   // (sub 2: a copy, no blade's signature bonus)
          fxPush({ kind: 'cut', x: C.x, y: C.y, a: -Math.PI / 2, life: 0.2, col: wc, ec, x2: false, dir: C.i ? -1 : 1, sd: rnd() * 9 }); sfxTick(); }));
        after(0.1 + 7 * 0.055 + 0.2 + 0.005, () => finDone(st));
        after(0.1 + 8 * 0.055 + 0.2 + 0.35, () => { if (S.copies === cp0) S.copies = null; });
      });
    }
    function copyPose(C) {
      const t = g.t; if (t < C.t0) { C.vis = 0; return; }
      if (!C.done) { const k = cl01((t - C.t0) / C.fall); C.z = lerp(bodyLen() * 3.2, S.F.len * bodyLen() * 0.95, k * k); C.vis = Math.min(1, (t - C.t0) / 0.06) * 0.9; }
      else { C.z = S.F.len * bodyLen() * 0.95; C.vis = 0.9 * (1 - cl01((t - C.landT - 0.15) / 0.2)); }
      if (C.m && legal(C.m) && !C.done) { C.x = C.m.x + C.jx; C.y = C.m.y + C.jy; }
    }
    /* ---------------- the Satellite's focused laser (v562 WP): it charges, then fires a beam to the first enemy in its line, exploding there ---------------- */
    function chargeLaser(ctx, st) {
      const B = S.blades[0], ch = Math.max(0.28, 0.6 * st.T) / (TR.speedK ? TR.speedK(ctx, st) : 1);
      if (st.tgt) B.aimA = Math.atan2(st.tgt.y - B.y, st.tgt.x - B.x); else B.aimA = st.a;
      B.mv = { kind: 'recoil', t0: g.t, tc: g.t + ch, t1: g.t + ch + 0.3, st }; B.charge = { t0: g.t, t1: g.t + ch, st };
      fxPush({ kind: 'charge', b: B, life: ch, col: accent(), sd: rnd() * 9 }); sfxCharge(ch);
      after(ch, () => laser(ctx, st));
    }
    /* (v565) one beam: from (ox, oy) at height oz to the first enemy in its line (toward tgt, else pt), bursting there (radius Rb, cap); its fx */
    function fireBeam(ctx, st, o) {
      let ox = o.ox, oy = o.oy; if (H.solidAt(Math.floor(ox), Math.floor(oy))) { ox = me.x; oy = me.y; }   // (a muzzle inside cover fires from the pet: the safe spawn)
      const T0 = o.tgt && legal(o.tgt) ? o.tgt : null, px = T0 ? T0.x : o.pt.x, py = T0 ? T0.y : o.pt.y, a = Math.atan2(py - oy, px - ox), want = Math.min(WEP_CFG.R + 1, hyp(px - ox, py - oy) + 1.2);
      const len = wallLen(ox, oy, a, want), lane = order(inLane(ox, oy, a, len, 0.45 * Wd, { x: ox, y: oy }), null), vic = lane.length ? lane[0].m : null;
      const ix = vic ? vic.x : ox + Math.cos(a) * len, iy = vic ? vic.y : oy + Math.sin(a) * len, trav = hyp(ix - ox, iy - oy);
      const L = order(inDisc(ix, iy, o.Rb, null), vic ? root(vic) : null).slice(0, o.cap);
      if (!st.first) st.first = { x: ix, y: iy }; if (!st.launch) st.launch = { x: ox, y: oy }; st.done = true;
      L.forEach(e => { const r = direct(ctx, st, e.m, o.coef, o.sub | 0, TR.roundBon ? TR.roundBon(ctx, st, e.m, trav) : 0); if (!st.hits.includes(e.r)) st.hits.push(e.r); if (r.killed) st.killed = true; });
      S.stats.rounds++;
      fxPush({ kind: 'laser', x0: ox, y0: oy, z0: o.oz, x1: ix, y1: iy, life: o.life, col: accent(), fin: !!o.strong, w: o.w || 1, sd: rnd() * 9 });
      fxPush({ kind: 'blast', x: ix, y: iy, R: o.Rb, life: o.strong ? 0.5 : 0.3, col: H.elCol(st.el), fin: !!o.big, sd: rnd() * 9 });
      return { ix, iy, vic };
    }
    /* shot 4: the charged lance (as v562's beam) */
    function laser(ctx, st) {
      if (!S.d) return; const B = S.blades[0]; B.charge = null; st.hits = [];
      fireBeam(ctx, st, { ox: B.x, oy: B.y, oz: B.z, tgt: st.tgt, pt: st.pt, coef: S.F.steps[3][1][0], cap: S.F.caps[3], Rb: 1.1 * Wd, life: 0.34, strong: true, big: true, w: 1.15 });
      B.recoil = 1; B.open = 1; if (H.shake) H.shake(3, 0.12);
      sfxBass(true); try { H.sfx.note(880, 0.18, 'sawtooth', 0.05, 220); } catch (e) {}
      if (TR.after) TR.after(ctx, st);
    }
    /* shots 1-3: it blinks out, reappears at a new spot round the pet (left, right, behind the aim, a little jitter) and fires a quick shot at once */
    function quickShot(ctx, st) {
      S.blades[0].hidden = false;   // (a split still folding back: the satellite is whole again for the new chain)
      const B = S.blades[0], L = bodyLen(), r = WEP_CFG.orbit.r * 0.5 * L * 1.7 + 0.35, offs = [-1.75, 1.75, Math.PI], an = st.a + offs[st.step] + (rnd() - 0.5) * 0.5;
      let nx = me.x + Math.cos(an) * r, ny = me.y + Math.sin(an) * r * 0.9; if (H.solidAt(Math.floor(nx), Math.floor(ny))) { nx = me.x + Math.cos(an) * 0.4; ny = me.y + Math.sin(an) * 0.4; }
      fxPush({ kind: 'blink', x: B.x, y: B.y, z: B.z, life: 0.22, col: accent(), sd: rnd() * 9 });
      const tIn = 0.06, tc = Math.max(0.1, Math.min(0.16, st.T * 0.35));
      B.mv = { kind: 'blink', t0: g.t, tin: g.t + tIn, tc: g.t + tc, t1: g.t + tc + Math.max(0.18, st.T * 0.5), px: nx, py: ny, st };
      B.aimA = st.tgt ? Math.atan2(st.tgt.y - ny, st.tgt.x - nx) : Math.atan2(st.pt.y - ny, st.pt.x - nx);
      after(tIn, () => fxPush({ kind: 'blink', x: nx, y: ny, z: B.z, life: 0.22, col: accent(), sd: rnd() * 9, inn: 1 }));
      try { H.sfx.note(1760, 0.05, 'sine', 0.05, 2640); } catch (e) {}
      after(tc, () => { if (!S.d) return; st.hits = [];
        fireBeam(ctx, st, { ox: nx, oy: ny, oz: B.z, tgt: st.tgt, pt: st.pt, coef: S.F.steps[st.step][1][0], cap: S.F.caps[st.step], Rb: 0.5 * Wd, life: 0.15, w: 0.6 });
        B.recoil = 0.6; try { H.sfx.note(2093, 0.07, 'square', 0.035, 1046); } catch (e) {}
        if (TR.after) TR.after(ctx, st); });
    }
    /* shot 5: the split: the satellite bursts into four small ones round the pet; each charges a beat and fires a strong beam at a different
       nearby enemy (more than one on a lone foe), then they fold back into it */
    function splitNova(ctx, st) {
      const B = S.blades[0], L = bodyLen(), r = WEP_CFG.orbit.r * 0.5 * L * 2.0 + 0.5, ch = Math.max(0.22, 0.4 * st.T), hold = 0.35;
      const foes = order(inDisc(me.x, me.y, WEP_CFG.R, me), st.tgt && legal(st.tgt) ? root(st.tgt) : null).map(e => e.m).filter(m => seeFrom(me.x, me.y, m));
      B.hidden = true; fxPush({ kind: 'blink', x: B.x, y: B.y, z: B.z, life: 0.3, col: accent(), sd: rnd() * 9, big: 1 }); st.hits = [];
      S.minis = [0, 1, 2, 3].map(k => { const an = st.a + Math.PI / 4 + k * Math.PI / 2, tg = foes.length ? foes[k % foes.length] : null;
        return { i: 0, mini: 1, k, an, sx: B.x, sy: B.y, tx: me.x + Math.cos(an) * r, ty: me.y + Math.sin(an) * r * 0.9, x: B.x, y: B.y, z: B.z, yaw: 0, pitch: 0, roll: 0, glow: 1, open: 0, recoil: 0, vis: 0.6, trail: [], aimA: an, tg, t0: g.t, charge: { t0: g.t + 0.12, t1: g.t + 0.12 + ch, st } }; });
      S.minis.forEach(M => fxPush({ kind: 'charge', b: M, life: 0.12 + ch, col: accent(), sd: rnd() * 9 }));
      sfxCharge(ch); try { H.sfx.note(1320, 0.12, 'triangle', 0.06, 1980); } catch (e) {}
      S.minis.forEach((M, k) => after(0.12 + ch + k * 0.05, () => { if (!S.d || S.minis !== mini0) return; M.charge = null; M.recoil = 1;
        const pt = M.tg ? { x: M.tg.x, y: M.tg.y } : { x: me.x + Math.cos(M.an) * WEP_CFG.R * 0.5, y: me.y + Math.sin(M.an) * WEP_CFG.R * 0.5 };
        fireBeam(ctx, st, { ox: M.x, oy: M.y, oz: M.z, tgt: M.tg, pt, coef: S.F.steps[4][1][k], cap: S.F.caps[4], Rb: 0.8 * Wd, life: 0.32, strong: true, big: k === 3, w: 0.85, sub: k }); if (k === 3) finDone(st);
        sfxBass(k === 3); }));
      const mini0 = S.minis;
      after(0.12 + ch + 0.15 + hold, () => { if (S.minis !== mini0) return; S.minis.forEach(M => { M.back = g.t; }); });
      after(0.12 + ch + 0.15 + hold + 0.2, () => { if (S.minis !== mini0) return; S.minis = null; B.hidden = false; fxPush({ kind: 'blink', x: B.x, y: B.y, z: B.z, life: 0.25, col: accent(), sd: rnd() * 9, inn: 1 }); if (TR.after) TR.after(ctx, st); if (H.shake) H.shake(3, 0.12); });
    }
    function miniPose(M) {
      const L = bodyLen(), out = Math.min(1, (g.t - M.t0) / 0.14), e = easeO(out), bk = M.back ? easeIO((g.t - M.back) / 0.2) : 0;
      const tx = me.x + Math.cos(M.an) * hyp(M.tx - me.x, M.ty - me.y), ty = me.y + Math.sin(M.an) * hyp(M.tx - me.x, M.ty - me.y) * 0.95;
      M.x = lerp(lerp(M.sx, tx, e), S.blades[0].x, bk); M.y = lerp(lerp(M.sy, ty, e), S.blades[0].y, bk); M.z = (me.z || 0) + L * 0.75 + Math.sin(g.t * 5 + M.k) * 0.04 * L;
      if (M.tg && legal(M.tg)) M.aimA = Math.atan2(M.tg.y - M.y, M.tg.x - M.x); M.yaw = M.aimA; M.vis = 0.62 * (1 - bk * 0.7);
      M.recoil = Math.max(0, M.recoil - 0.06);
    }
    /* ---------------- secondary effect builders (the traits use them) ---------------- */
    const fxPush = o => { if (S.fx.length > 80) S.fx.shift(); S.fx.push(Object.assign({ t0: g.t }, o)); };
    function secDisc(ctx, st, x, y, R, k, cap, tag, col) { const L = order(inDisc(x, y, R, null), null).slice(0, cap); L.forEach(e => secondary(ctx, st, e.m, k, tag)); fxPush({ kind: 'ring', x, y, R, life: 0.45, col: col || accent() }); return L.length; }
    function secLane(ctx, st, x0, y0, x1, y1, w, k, cap, tag, col, incEnds) {
      const L0 = hyp(x1 - x0, y1 - y0); let L;
      if (L0 < 0.05) L = order(inDisc(x0, y0, w / 2, null), null);
      else { const a = Math.atan2(y1 - y0, x1 - x0); L = order(inLane(x0, y0, a, L0, w, null), null); if (incEnds) { const have = new Set(L.map(e => e.r)); [[x0, y0], [x1, y1]].forEach(([x, y]) => inDisc(x, y, w / 2, null).forEach(e => { const r = root(e.m); if (!have.has(r)) { have.add(r); L.push({ m: e.m, r, o: hyp(e.m.x - x0, e.m.y - y0) }); } })); } }
      L = L.slice(0, cap); L.forEach(e => secondary(ctx, st, e.m, k, tag)); fxPush({ kind: 'lane', x0, y0, x1, y1, w, life: 0.4, col: col || accent() }); return L.length;
    }
    function telegraph(x, y, R, life, col, kind) { fxPush({ kind: kind || 'warn', x, y, R, life, col: col || accent() }); }
    const accent = () => (S.d && S.d.look.l) || '#FFFFFF';
    /* ---------------- the fifty signatures ---------------- */
    let TR = {};
    const stepHit = (ctx, s) => ctx.steps[s] && ctx.steps[s].hits && ctx.steps[s].hits.length > 0;
    const hitBy = (ctx, s, m) => !!(ctx.steps[s] && ctx.steps[s].hits && ctx.steps[s].hits.includes(root(m)));
    const hpK = m => (m.maxhp > 0 ? m.hp / m.maxhp : 1);
    const nearestOther = (x, y, R, skip) => { let best = null, bd = 1e9; for (const m of mons) { if (!legal(m) || (skip && skip.has(root(m)))) continue; const d = hyp(m.x - x, m.y - y) - m.r; if (d < R && d < bd) { bd = d; best = m; } } return best; };
    const othersNear = (x, y, R, skip, n) => order(inDisc(x, y, R, null), null).filter(e => !skip || !skip.has(e.r)).slice(0, n).map(e => e.m);
    const TRAITS = {
      BS01: { bon: (c, st, m) => (st.step === 0 && hpK(m) > 0.8 ? 0.15 : 0) },
      BS02: { shape: (c, st, sh) => { if (st.step === 3) sh.R *= 1.15; }, after: (c, st) => { if (st.step === 3) S.blades[0].bell = g.t; } },
      BS03: { bon: (c, st, m) => (st.step === 2 && hitBy(c, 1, m) ? 0.2 : 0) },
      BS04: { after: (c, st) => { if (st.step !== 3) return; const p = st.sh.p; c.t.fence = { x: p.x, y: p.y, R: Wd, until: g.t + 1.5, n: 0, hit: new Set(), st }; telegraph(p.x, p.y, Wd, 1.5, '#FF5A7A', 'thorns'); } },
      BS05: { shape: (c, st, sh) => { if (st.step === 1 && c.steps[0] && c.steps[0].hits.length >= 2) { sh.half = 90 * D2R; c.t.wick = 1; } }, bon: (c, st) => (st.step === 1 && c.t.wick ? 0.15 : 0) },
      BS06: { after: (c, st) => { if (st.step !== 3) return; const p = st.sh.p; fxPush({ kind: 'wave', x0: p.x, y0: p.y, x1: me.x, y1: me.y, life: 0.5, col: '#7CFFE6' }); secLane(c, st, p.x, p.y, me.x, me.y, Wd, 0.5, 4, 'undertow', '#7CFFE6', true); } },
      BS07: { start: (c, st) => { if (st.step === 3) c.t.pet = [0, 1, 2].filter(s => stepHit(c, s)).length; }, shape: (c, st, sh) => { if (st.step === 3) sh.R *= 1 + 0.05 * (c.t.pet || 0); }, bon: (c, st) => (st.step === 3 ? 0.1 * (c.t.pet || 0) : 0), after: (c, st) => { if (st.step < 3 && st.hits.length) S.blades[0].petals = [0, 1, 2].filter(s => stepHit(c, s)).length; if (st.step === 3) S.blades[0].petals = 0; } },
      BS08: { after: (c, st) => { if (st.step !== 3 || !(c.steps[2] && c.steps[2].hits.length === 1)) return; const p = st.sh.p, R = st.sh.R; telegraph(p.x, p.y, R, 0.25, '#BFE4FF'); after(0.25, () => { secDisc(c, st, p.x, p.y, R, 0.65, 3, 'royal', '#BFE4FF'); fxPush({ kind: 'mirror', x: p.x, y: p.y, R, life: 0.35 }); }); } },
      BS09: { after: (c, st) => { if (st.step < 3) { if (st.first) (c.t.doors || (c.t.doors = []))[st.step] = { x: st.first.x, y: st.first.y }; return; } const p = st.sh.p; (c.t.doors || []).forEach((d, i) => { if (!d) return; after(0.05 * i, () => secLane(c, st, d.x, d.y, p.x, p.y, 0.8 * Wd, 0.4, 3, 'door', '#B48CFF', true)); }); } },
      BS10: { after: (c, st) => { if (st.step !== 3 || !st.hits.length) return; S.blades[0].open = 1; const vs = st.hits.slice(); for (let i = 0; i < 7; i++) { const m = vs[i % vs.length]; after(0.12 + 0.05 * i, () => { if (legal(m)) { secondary(c, st, m, 0.18, 'feather'); fxPush({ kind: 'feather', x0: st.sh.p.x, y0: st.sh.p.y, m, life: 0.3 }); } }); } } },
      CL01: { bon: (c, st) => (st.step === 0 ? 0.1 : 0) },
      CL02: { shape: (c, st, sh) => { if (st.step === 3) sh.R *= 1.12; } },
      CL03: { bon: (c, st, m) => (hpK(m) < 0.35 ? 0.1 : 0) },
      CL04: { shape: (c, st, sh) => { if (st.step === 1) { sh.half = 100 * D2R; sh.cap += 2; } } },
      CL05: { after: (c, st) => { if (st.step !== 2 || !st.hits.length || !st.first) return; const m = nearestOther(st.first.x, st.first.y, 2 * Wd, new Set([st.hits[0]])); if (m) { secondary(c, st, m, 0.65, 'spark'); fxPush({ kind: 'zap', x0: st.first.x, y0: st.first.y, x1: m.x, y1: m.y, life: 0.25, col: '#7AD0FF' }); } } },
      CL06: { after: (c, st) => { if (st.step !== 3) return; const p = st.sh.p, R = st.sh.R; telegraph(p.x, p.y, R, 1.5, '#FF8A2A', 'molten'); [0.5, 1, 1.5].forEach(t => after(t, () => secDisc(c, st, p.x, p.y, R, 0.4, 5, 'caldera', '#FFB04A'))); } },
      CL07: { after: (c, st) => { if (st.step < 3) { const R = c.t.runes || (c.t.runes = new Map()); st.hits.forEach(m => R.set(m, (R.get(m) || 0) + 1)); } }, bon: (c, st, m) => (st.step === 3 && c.t.runes ? 0.12 * (c.t.runes.get(root(m)) || 0) : 0) },
      CL08: { start: (c, st) => { if (st.step === 3) c.t.verdict = null; }, shape: (c, st, sh) => { if (st.step === 3) { const P = st.tgt && legal(st.tgt) ? st.tgt : null; c.t.verdict = P && hpK(P) < 0.5 ? P : null; } }, after: (c, st) => { const P = c.t.verdict; if (st.step !== 3 || !P) return; const x = P.x, y = P.y; telegraph(x, y, Wd, 0.35, '#7ADFFF'); after(0.35, () => { const px = legal(P) ? P.x : x, py = legal(P) ? P.y : y; secDisc(c, st, px, py, Wd, 1.6, 3, 'verdict', '#7ADFFF'); fxPush({ kind: 'edge', x: px, y: py, life: 0.4 }); }); } },
      CL09: { after: (c, st) => { if (st.step !== 3) return; const p = st.sh.p, R = st.sh.R; telegraph(p.x, p.y, R, 0.65, '#E8E6FF', 'moon'); after(0.65, () => { secDisc(c, st, p.x, p.y, R, 2.4, 6, 'moonfall', '#E8E6FF'); fxPush({ kind: 'moonfall', x: p.x, y: p.y, R, life: 0.5 }); H.shake && H.shake(5, 0.2); }); } },
      CL10: { after: (c, st) => { if (st.step < 3) { if (st.hits.length) c.t.tolls = (c.t.tolls || 0) + 1; return; } const p = st.sh.p, n = Math.min(3, c.t.tolls || 0); [1.5, 2.2, 3].slice(0, n).forEach((r, i) => after(0.2 * (i + 1), () => { secDisc(c, st, p.x, p.y, r * Wd, 0.8, 5, 'toll', '#FFD88A'); try { H.sfx.chime(196 * (1 - i * 0.12), 0.5); } catch (e) {} })); } },
      DD01: { bon: (c, st, m, sub) => (st.step === 0 && sub === 0 && hpK(m) >= 0.999 ? 0.25 : 0) },
      DD02: { bon: (c, st, m, sub) => (st.step === 7 && sub === 1 && c.cuts[14] && c.cuts[14].hit && (c.cuts[14].m === root(m) || (c.cuts[14].ms && c.cuts[14].ms.has(root(m)))) ? 0.2 : 0) },
      DD03: { cut: (c, st, r) => { if (r.n === 3 && r.hit) c.t.ink = r.m; }, bon: (c, st, m, sub) => (st.step * 2 + sub >= 4 && c.t.ink && c.t.ink === root(m) ? 0.1 : 0) },
      DD04: { redirR: (c, st, c0) => (c0 && c0.killed ? 3 : 1.5), redirBon: (c, st, c0) => (c0 && c0.killed ? 0.25 : 0) },
      DD05: { cut: (c, st, r) => { if (r.n % 2 === 1 && r.hit) { const p = c.cuts[r.n - 1]; if (p && p.hit && p.m === r.m) { secondary(c, st, r.m, 0.07, 'kindle'); fxPush({ kind: 'sparks', x: r.at.x, y: r.at.y, life: 0.3, col: '#FFC85A' }); } } } },
      DD06: { cut: (c, st, r) => { if (r.hit) { const B = c.t.beads || (c.t.beads = new Map()); B.set(r.m, Math.min(8, (B.get(r.m) || 0) + 1)); } }, after8: (c, st) => { const B = c.t.beads; if (!B) return; B.forEach((n, m) => { if (legal(m)) after(0.08, () => { if (legal(m)) secondary(c, st, m, 0.08 * n, 'beads'); fxPush({ kind: 'pop', x: m.x, y: m.y, n, life: 0.4, col: '#7AFF8A' }); }); }); } },
      DD07: { bon: (c, st, m, sub) => { const n = st.step * 2 + sub; if (c.t.rush === n) { c.t.rush = -1; return 0.4; } return 0; }, cut: (c, st, r) => { if (r.killed && r.n < 15) c.t.rush = r.n + 1; } },
      DD08: { cut: (c, st, r) => { if ((r.n === 3 || r.n === 14) && r.hit) { const o = nearestOther(r.at.x, r.at.y, 2 * Wd, new Set([r.m])); const m = o || r.m; after(0.18, () => { if (legal(m)) secondary(c, st, m, o ? 0.5 : 0.25, 'wisp'); }); fxPush({ kind: 'wisp', x0: r.at.x, y0: r.at.y, m, life: 0.2, col: '#FF8A3A' }); } } },
      DD09: { after8: (c, st) => { const pts = c.cuts.filter(r => r && r.hit).map(r => ({ x: r.at.x, y: r.at.y, m: r.m })).reverse().slice(0, 8); pts.forEach((p, i) => after(0.06 * (i + 1), () => { let m = p.m && legal(p.m) && hyp(p.m.x - p.x, p.m.y - p.y) < 0.9 * Wd + p.m.r ? p.m : null; if (!m) { const L = order(inDisc(p.x, p.y, 0.9 * Wd, null), null); m = L.length ? L[0].m : null; } if (m) secondary(c, st, m, 0.15, 'echo'); fxPush({ kind: 'echo', x: p.x, y: p.y, life: 0.3, col: '#FFE08A' }); })); } },
      DD10: { cut: (c, st, r) => { if (!r.hit) return; const Hh = c.t.hearts || (c.t.hearts = { half: new Map(), done: [] }); if (r.n % 2 === 0) Hh.half.set(r.n, r.m); else { const m0 = Hh.half.get(r.n - 1); if (m0 && m0 === r.m && Hh.done.length < 4) Hh.done.push(r.m); } }, after8: (c, st) => { const Hh = c.t.hearts; if (!Hh) return; Hh.done.forEach((m, i) => after(0.08 * (i + 1), () => { if (!legal(m)) return; const x = m.x, y = m.y; secondary(c, st, m, 0.3, 'heart'); othersNear(x, y, Wd, new Set([m]), 2).forEach(o => secondary(c, st, o, 0.12, 'splash')); fxPush({ kind: 'heart', x, y, life: 0.45, col: '#FF5A9A' }); })); } },
      SP01: { shape: (c, st, sh) => { if (st.step === 7) sh.ext += 0.75 * Wd; } },
      SP02: { shape: (c, st, sh) => { if (st.step === 0) sh.half = 90 * D2R; } },
      SP03: { shape: (c, st, sh) => { if (st.step === 3) { sh.w = 1.2 * Wd; sh.cap += 1; } } },
      SP04: { bonOrd: (c, st, m, i) => (st.step >= 3 && i >= 1 ? 0.15 : 0) },
      SP05: { bon: (c, st, m) => (st.step === 7 && [3, 4, 5, 6].some(k => hitBy(c, k, m)) ? 0.2 : 0) },
      SP06: { after: (c, st) => { if ((st.step !== 6 && st.step !== 7) || !st.first) return; const p = st.first; telegraph(p.x, p.y, Wd, 0.25, '#FFC86A'); after(0.25, () => { secDisc(c, st, p.x, p.y, Wd, 0.3, 3, 'tooth', '#FFC86A'); fxPush({ kind: 'tooth', x: p.x, y: p.y, life: 0.35 }); }); } },
      SP07: { after: (c, st) => { if (st.step !== 7) return; const a = st.sh.a, x1 = st.from.x + Math.cos(a) * st.sh.len, y1 = st.from.y + Math.sin(a) * st.sh.len; after(0.12, () => { const L = order(inLane(st.from.x, st.from.y, a, st.sh.len, Wd, null), null).slice(0, 5); L.forEach(e => { secondary(c, st, e.m, 0.55, 'tether'); if (!bossy(e.m) && !e.m.still) { const d = hyp(e.m.x - me.x, e.m.y - me.y) || 1; e.m.kbx = (e.m.kbx || 0) - (e.m.x - me.x) / d * 3; e.m.kby = (e.m.kby || 0) - (e.m.y - me.y) / d * 3; } }); fxPush({ kind: 'tether', x0: x1, y0: y1, x1: me.x, y1: me.y, life: 0.5, col: '#6AFFC0' }); }); } },
      SP08: { after: (c, st) => { if (st.step < 3) { if (st.first) (c.t.buds || (c.t.buds = [])).push({ x: st.first.x, y: st.first.y }); return; } if (st.step !== 7) return; (c.t.buds || []).forEach((b, i) => after(0.08 * (i + 1), () => { secDisc(c, st, b.x, b.y, 1.6 * Wd, 0.35, 4, 'bloom', '#FFA8D0'); fxPush({ kind: 'bloom', x: b.x, y: b.y, life: 0.5 }); })); } },
      SP09: { after: (c, st) => { if (st.step !== 7 || !st.first) return; const p = st.first, a = st.sh.a, Lh = 3 * Wd; [a, a + Math.PI / 2].forEach((b, i) => after(0.1 + 0.05 * i, () => secLane(c, st, p.x - Math.cos(b) * Lh, p.y - Math.sin(b) * Lh, p.x + Math.cos(b) * Lh, p.y + Math.sin(b) * Lh, 0.9 * Wd, 0.55, 5, 'horizon', '#8AFFB0'))); fxPush({ kind: 'compass', x: p.x, y: p.y, a, life: 0.5 }); } },
      SP10: { after: (c, st) => { if (st.step === 3 && st.hits.length) { c.t.star = st.hits[0]; return; } if (st.step !== 7) return; const M = c.t.star, p = st.first || st.sh.p; if (!M || !legal(M) || hyp(M.x - me.x, M.y - me.y) > WEP_CFG.R + M.r || !H.los(me.x, me.y, M.x, M.y)) return; after(0.12, () => { if (!legal(M)) return; secLane(c, st, p.x, p.y, M.x, M.y, Wd, 1.2, 4, 'truenorth', '#C8D8FF', true); }); } },
      SA01: { speedK: (c, st) => (st.step === 3 ? 1.25 : 1) },
      SA02: { after: (c, st) => { if (st.step !== 3 || !st.first) return; othersNear(st.first.x, st.first.y, Wd, new Set(st.hits), 2).forEach(m => secondary(c, st, m, 0.15, 'pop')); fxPush({ kind: 'ring', x: st.first.x, y: st.first.y, R: Wd, life: 0.35, col: '#BFE8FF' }); } },
      SA03: { bon: (c, st, m) => { if (st.step !== 2) return 0; const a = c.steps[0], b = c.steps[1]; return a && b && a.done && b.done && a.hits[0] && a.hits[0] === b.hits[0] && a.hits[0] === root(m) ? 0.2 : 0; } },
      SA04: { after: (c, st) => { if (st.step !== 3 || !st.first) return; const m = nearestOther(st.first.x, st.first.y, 2 * Wd, new Set(st.hits)); if (m) { secondary(c, st, m, 0.4, 'fork'); fxPush({ kind: 'zap', x0: st.first.x, y0: st.first.y, x1: m.x, y1: m.y, life: 0.25, col: '#C89AFF' }); } } },
      SA05: { roundBon: (c, st, m, trav) => (trav >= 0.65 * WEP_CFG.R ? 0.08 : 0) },
      SA06: { after: (c, st) => { if (st.step !== 3 || !st.first) return; const p = st.first; telegraph(p.x, p.y, 1.75 * Wd, 0.4, '#6AFFF0'); after(0.4, () => secDisc(c, st, p.x, p.y, 1.75 * Wd, 0.55, 4, 'depth', '#6AFFF0')); } },
      SA07: { after: (c, st) => { if (st.step < 3 && st.hits.length) { c.t.pist = (c.t.pist || 0) + 1; S.blades[0].pist = c.t.pist; } if (st.step === 3) S.blades[0].pist = 0; }, roundBon: (c, st) => (st.step === 3 ? 0.14 * Math.min(3, c.t.pist || 0) : 0) },
      SA08: { after: (c, st) => { if ((st.step !== 1 && st.step !== 3) || !st.first) return; const os = othersNear(st.first.x, st.first.y, 2.5 * Wd, new Set(st.hits), 2); if (os.length) os.forEach(m => { secondary(c, st, m, 0.3, 'parallax'); fxPush({ kind: 'ray', x0: st.first.x, y0: st.first.y, x1: m.x, y1: m.y, life: 0.25, col: '#FFE6A8' }); }); else if (st.hits[0] && legal(st.hits[0])) { secondary(c, st, st.hits[0], 0.25, 'focus'); fxPush({ kind: 'ring', x: st.first.x, y: st.first.y, R: 0.4 * Wd, life: 0.3, col: '#FFE6A8' }); } } },
      SA09: { after: (c, st) => { if (st.step !== 3 || !st.first || !st.launch) return; const l = st.launch, p = st.first, a = Math.atan2(p.y - l.y, p.x - l.x), len = Math.min(wallLen(l.x, l.y, a, hyp(p.x - l.x, p.y - l.y) + Wd), WEP_CFG.R * 1.5); const L = order(inLane(l.x, l.y, a, len, Wd, null), null), have = new Set(L.map(e => e.r)); if (st.hits[0] && legal(st.hits[0]) && !have.has(st.hits[0])) L.unshift({ m: st.hits[0], r: st.hits[0], o: 0 }); L.slice(0, 5).forEach(e => secondary(c, st, e.m, 1.05, 'totality')); fxPush({ kind: 'beam', x0: l.x, y0: l.y, x1: l.x + Math.cos(a) * len, y1: l.y + Math.sin(a) * len, w: Wd, life: 0.45, col: '#FFC86A' }); } },
      AN01: { an: 1 }, AN02: { an: 1 }, AN03: { an: 1 }, AN04: { an: 1 }, AN05: { an: 1 }, AN06: { an: 1 }, AN07: { an: 1 }, AN08: { an: 1 }, AN09: { an: 1 }, AN10: { an: 1 },   // (v604 AK: the ten Anklet signatures live in 20b5b)
      SA10: { after: (c, st) => { if (st.step < 3 && st.hits.length) { c.t.stars = Math.min(3, (c.t.stars || 0) + 1); S.blades[0].stars = c.t.stars; return; } if (st.step !== 3) return; const n = c.t.stars || 0; S.blades[0].stars = 0; if (!n || !st.first) return; const prim = st.hits[0], used = new Set(); for (let i = 0; i < n; i++) { let m = null; for (const e of order(inDisc(st.first.x, st.first.y, 3 * Wd, null), null)) { if (e.r !== prim && !used.has(e.r)) { m = e.m; used.add(e.r); break; } } if (!m) m = prim; const mm = m; after(0.15 + 0.08 * i, () => { if (legal(mm)) { secondary(c, st, mm, 0.4, 'star'); fxPush({ kind: 'star', x0: st.first.x, y0: st.first.y - 1, m: mm, life: 0.3, col: '#D0B8FF' }); } }); } } },
    };
    /* ---------------- motion: the orbit and the moves ---------------- */
    function orbitPose(B, t, out) {
      const L = bodyLen(), F = S.F, cl = F && F.id === 'cl', r = WEP_CFG.orbit.r * 0.5 * L * (cl ? 1.3 : 1) + (F ? F.len * L * 0.18 : 0), per = WEP_CFG.orbit.period, tilt = WEP_CFG.orbit.tilt * D2R;
      const a = t / per * TAU + (B.i ? Math.PI : 0);
      let x = Math.cos(a) * r, y = Math.sin(a) * r * 0.9;
      const front = Math.max(0, Math.sin(a)); x *= 1 + 0.18 * front; y *= 1 + 0.12 * front;   // (eases out round the face)
      const zc = L * 0.55 + (cl ? 0.12 * L : 0);
      out.x = me.x + x; out.y = me.y + y; out.z = (me.z || 0) + zc + Math.sin(a) * r * Math.sin(tilt) + Math.sin(t * 2.1 + B.i) * 0.04 * L;
      // tangent to the orbit, banking into the turn, the tip trailing; a Satellite stays upright and aims
      const tan = a + Math.PI / 2;
      out.yaw = tan - 0.35; out.pitch = cl ? -0.35 : -0.15; out.roll = 0.5 + 0.15 * Math.sin(t * 1.7);
      if (F && F.id === 'sp') { out.pitch = -0.08; out.roll = 0.2; }
      if (F && F.id === 'sa') { out.yaw = B.aimA || 0; out.pitch = 0; out.roll = 0; }
      return out;
    }
    function moveFor(st, sub, tc) {
      const F = S.F, s = st.step; let kind;
      if (F.id === 'bs') kind = ['arcL', 'arcR', 'rise', 'wheel'][s];
      else if (F.id === 'cl') kind = ['chop', 'cleave', 'heave', 'ground'][s];
      else if (F.id === 'sp') kind = s < 3 ? ['sweepL', 'sweepR', 'sweepL'][s] : s < 7 ? 'jab' : 'slam';   // (v566)
      else if (F.id === 'dd') kind = 'dcut';   // (v565: the Daggers' original cuts, as the user asked)
      const cl = F.id === 'cl', dd = F.id === 'dd', lead = cl ? Math.min(0.34, (tc - g.t) * 0.78) : Math.min(0.14, (tc - g.t) * 0.55), follow = cl ? 0.24 : 0.1;
      return { kind, sub, st, t0: g.t, ta: tc - lead, tc, tb: tc + follow, t1: tc + follow + (cl ? Math.max(0.4, st.T * 1.1) : Math.max(0.22, st.T * 0.8)), from: null };   // (v563: the Claymore winds up long and recovers slowly; the Daggers flick)
    }
    function recovMove(T) { const B = S.blades[0]; if (!B) return; B.mv = { kind: 'recover', t0: g.t, ta: g.t, tc: g.t, tb: g.t, t1: g.t + Math.max(0.3, T * 0.9), from: null }; }
    const tmpO = {}, tmpS = {};
    function swingPose(mv, B, u, out) {
      const st = mv.st, F = S.F, L = bodyLen(), len = F.len * L, s = st.step, T0 = aimT(st, mv.sub | 0), p = T0 && legal(T0) && F.id !== 'cl' ? T0 : aimP(st, mv.sub | 0);
      const dx = p.x - st.from.x, dy = p.y - st.from.y, d = hyp(dx, dy), a = d > 0.05 ? Math.atan2(dy, dx) : st.a, W = Wd;
      const k = mv.kind, side = s % 2 === 0 ? 1 : -1;
      if (k === 'arcL' || k === 'arcR' || k === 'sweepL' || k === 'sweepR' || k === 'rise' || k === 'chop' || k === 'cleave' || k === 'heave') {
        const half = (k.startsWith('sweep') ? 75 : k === 'chop' || k === 'cleave' || k === 'heave' ? 72 : 60) * D2R, dir = k === 'arcL' || k === 'sweepL' || k === 'chop' ? 1 : k === 'arcR' || k === 'sweepR' || k === 'cleave' ? -1 : 1;
        const back = Math.min(0.6 * W, d * 0.5), px = p.x - Math.cos(a) * back, py = p.y - Math.sin(a) * back, th = a + dir * (-half + 2 * half * u);
        const rr = Math.max(0.25, Math.min(len * 0.55, 0.9));
        out.x = px + Math.cos(th) * rr * 0.4; out.y = py + Math.sin(th) * rr * 0.4; out.yaw = th; out.roll = dir > 0 ? 0.35 : -0.35;
        out.z = k.startsWith('sweep') ? L * 0.18 : k === 'rise' ? lerp(L * 0.15, L * 0.9, u) : k === 'heave' ? lerp(L * 0.1, L * 0.95, u) : L * 0.4;
        out.pitch = k === 'rise' || k === 'heave' ? lerp(-0.6, 0.9, u) : k === 'chop' || k === 'cleave' ? lerp(0.5, -0.35, u) : -0.1;
        return out; }
      if (k === 'darc') { const aa = a, dir = s % 2 ? -1 : 1, half = 60 * D2R, back = Math.min(0.6 * W, d * 0.5), px = p.x - Math.cos(a) * back, py = p.y - Math.sin(a) * back, th = aa + dir * (-half + 2 * half * u), rr = Math.max(0.3, len * 0.9);
        out.x = px + Math.cos(th) * rr * 0.55; out.y = py + Math.sin(th) * rr * 0.55; out.yaw = th; out.roll = dir * 0.35; out.z = s === 2 ? lerp(L * 0.15, L * 0.85, u) : L * 0.36; out.pitch = s === 2 ? lerp(-0.5, 0.8, u) : -0.1; return out; }
      if (k === 'dwheel') { const sp = mv.sub ? -1 : 1, th = a + Math.PI + sp * TAU * u, rr = 1.8 * W * 0.55; out.x = p.x + Math.cos(th) * rr; out.y = p.y + Math.sin(th) * rr * 0.9; out.z = L * 0.32; out.yaw = th + sp * Math.PI / 2; out.pitch = 0.1; out.roll = 0.35; return out; }
      if (k === 'wheel') { const th = a + Math.PI + TAU * u, rr = 0.75 * 1.8 * W * 0.6; out.x = p.x + Math.cos(th) * rr; out.y = p.y + Math.sin(th) * rr * 0.9; out.z = L * 0.35; out.yaw = th + Math.PI / 2; out.pitch = 0.1; out.roll = 0.35; return out; }
      if (k === 'ground') { const up = u < 0.45 ? easeO(u / 0.45) : 1 - easeIO((u - 0.45) / 0.55); out.x = p.x - Math.cos(a) * len * 0.35; out.y = p.y - Math.sin(a) * len * 0.35; out.z = L * (0.15 + 1.1 * up); out.yaw = a; out.pitch = lerp(-0.5, 1.35, up); out.roll = 0; return out; }
      if (k === 'zig') {   /* (v568) a blade weaving from where it was to its own enemy, then hovering round it */
        const ua = mv.ua, ca = Math.cos(mv.za), sa2 = Math.sin(mv.za); let x, y, yaw;
        if (u < ua) { const k1 = easeIO(u / ua), off = Math.sin(k1 * Math.PI * 3) * 0.45 * W * mv.zs; x = lerp(mv.sx, mv.ex, k1) - sa2 * off; y = lerp(mv.sy, mv.ey, k1) + ca * off; yaw = mv.za + Math.cos(k1 * Math.PI * 3) * 0.8 * mv.zs; }
        else { const hx = mv.m && legal(mv.m) ? mv.m.x : mv.ex, hy = mv.m && legal(mv.m) ? mv.m.y : mv.ey, th = mv.za + Math.PI + (u - ua) * 9 * mv.zs, rr = 0.55 * W; x = hx + Math.cos(th) * rr; y = hy + Math.sin(th) * rr * 0.85; yaw = th + Math.PI / 2 * mv.zs; }
        out.x = x; out.y = y; out.z = L * 0.36; out.yaw = yaw; out.pitch = 0; out.roll = 0.45 * mv.zs; return out; }
      if (k === 'whirl') {   /* (v567) both blades circling the pet, spinning */
        const th = mv.a0 + (mv.sub ? Math.PI : 0) + TAU * 1.25 * easeIO(u), rr = 1.3 * W; out.x = me.x + Math.cos(th) * rr; out.y = me.y + Math.sin(th) * rr * 0.9; out.z = L * 0.36; out.yaw = th + Math.PI / 2; out.pitch = 0; out.roll = 0.45; return out; }
      if (k === 'plunge') {   /* (v567) rise high over the target, then drive down into the floor; planted while the copies rain */
        const sg = mv.sub ? -1 : 1, tx = mv.px + sg * 0.32 * W, ty = mv.py + 0.04, uc = mv.uc, r1 = uc * 0.62;
        if (u < r1) { const k1 = easeO(u / r1); out.x = lerp(me.x + sg * 0.3, tx, k1); out.y = lerp(me.y, ty, k1); out.z = L * (0.4 + 1.5 * k1); out.yaw = -Math.PI / 2 + sg * 0.3; out.pitch = lerp(0, -1.45, k1); out.roll = 0; return out; }
        if (u < uc) { const k2 = (u - r1) / Math.max(0.01, uc - r1); out.x = tx; out.y = ty; out.z = lerp(L * 1.9, len * 0.95, k2 * k2); out.yaw = -Math.PI / 2 + sg * 0.3; out.pitch = -1.45; out.roll = 0; return out; }
        out.x = tx; out.y = ty; out.z = len * 0.95; out.yaw = -Math.PI / 2 + sg * 0.3; out.pitch = -1.45; out.roll = 0; return out; }
      if (k === 'jab') {   /* (v566) a quick thrust: the spear flies forward off the pet down the aim, past the target, and is drawn back */
        const reach = Math.min(d + 1.5 * W, WEP_CFG.R + 1), fly = u < 0.25 ? -0.25 * sm(u / 0.25) : -0.25 + 1.25 * easeO((u - 0.25) / 0.75), base = Math.max(0, reach * fly - len * 0.55), jt = (s - 3) * 0.12 - 0.18;
        out.x = st.from.x + Math.cos(a) * base - Math.sin(a) * jt; out.y = st.from.y + Math.sin(a) * base + Math.cos(a) * jt; out.z = L * (0.3 + 0.06 * (s % 2)); out.yaw = a; out.pitch = 0; out.roll = 0.2 + u * 6.28; return out; }
      if (k === 'slam') {   /* (v566) the ground-breaker: up and back, then driven forward and down into the floor at the target */
        const tgt = Math.min(d, WEP_CFG.R + 0.5), rise = u < 0.4, k1 = rise ? sm(u / 0.4) : easeO((u - 0.4) / 0.6), base = rise ? lerp(0, -0.4, k1) : lerp(-0.4, tgt - len * 0.75, k1);
        out.x = st.from.x + Math.cos(a) * base; out.y = st.from.y + Math.sin(a) * base; out.z = rise ? L * (0.35 + 0.9 * k1) : lerp(L * 1.25, len * 0.55, k1); out.yaw = a; out.pitch = rise ? lerp(0, 0.6, k1) : lerp(0.6, -0.75, k1); out.roll = 0.2; return out; }
      if (k === 'thrust' || k === 'lunge') { const ext = (k === 'lunge' ? 2 : 1) * W, pull = u < 0.35 ? -0.6 * sm(u / 0.35) : -0.6 + (0.6 + ext / Math.max(0.3, len)) * easeO((u - 0.35) / 0.65), base = Math.max(0, d - len * 0.85) + pull * len * 0.5;
        out.x = st.from.x + Math.cos(a) * base; out.y = st.from.y + Math.sin(a) * base; out.z = L * 0.32; out.yaw = a; out.pitch = 0; out.roll = (k === 'lunge' ? Math.sin(u * Math.PI) * 0.8 : 0) + 0.2; return out; }
      if (k === 'dcut') { const sub = mv.sub, sg = (sub === 0 ? 1 : -1) * (s === 1 ? -1 : 1), across = (u - 0.5) * 2, perp = a + Math.PI / 2 * sg, rr = 0.55 * W;
        out.x = p.x + Math.cos(perp) * across * rr - Math.cos(a) * 0.2; out.y = p.y + Math.sin(perp) * across * rr - Math.sin(a) * 0.2; out.z = s === 2 ? lerp(L * 0.1, L * 0.7, u) : L * 0.35; out.yaw = a + (s === 3 ? sg * 0.8 : 0) - sg * 0.6 * across; out.pitch = s === 2 ? 0.7 : 0; out.roll = sg * 0.45; return out; }
      return orbitPose(B, g.t, out);
    }
    function poseBlade(B) {
      const t = g.t, orb = orbitPose(B, t, tmpO), mv = B.mv;
      let P = orb;
      B.vis = null;
      if (mv && mv.kind === 'blink') {   /* (v565: the Satellite blinks out, then in at its new spot, fires, and drifts home) */
        if (t >= mv.t1) B.mv = null;
        else { const sp = { x: mv.px, y: mv.py, z: orb.z + 0.05 * bodyLen(), yaw: B.aimA, pitch: 0, roll: 0 };
          if (t < mv.tin) { P = Object.assign({}, B); B.vis = Math.max(0, 1 - (t - mv.t0) / (mv.tin - mv.t0)); P = { x: B.x, y: B.y, z: B.z, yaw: B.yaw, pitch: B.pitch, roll: B.roll }; }
          else if (t < mv.tc + 0.08) { P = sp; B.vis = Math.min(1, (t - mv.tin) / 0.06); }
          else { P = blendPose(sp, orb, easeIO((t - mv.tc - 0.08) / Math.max(0.01, mv.t1 - mv.tc - 0.08))); P.yaw = B.aimA; } }
      } else if (mv && mv.kind !== 'recoil' && mv.kind !== 'recover') {
        if (t >= mv.t1) B.mv = null;
        else {
          if (!mv.from) mv.from = { x: B.x, y: B.y, z: B.z, yaw: B.yaw, pitch: B.pitch, roll: B.roll };
          if (t < mv.ta) { const u = easeO((t - mv.t0) / Math.max(0.01, mv.ta - mv.t0)), s0 = swingPose(mv, B, 0, tmpS); P = blendPose(mv.from, s0, u); }
          else if (t < mv.tb) { const u = (t - mv.ta) / Math.max(0.01, mv.tb - mv.ta); P = swingPose(mv, B, cl01(u), tmpS); }
          else { const u = easeIO((t - mv.tb) / Math.max(0.01, mv.t1 - mv.tb)), s1 = Object.assign({}, swingPose(mv, B, 1, tmpS)); P = blendPose(s1, orb, u); }
        }
      } else if (mv && mv.kind === 'recover') { const u = (t - mv.t0) / Math.max(0.01, mv.t1 - mv.t0); if (u >= 1) B.mv = null; else { P = Object.assign({}, orb); P.z += Math.sin(u * Math.PI) * 0.25 * bodyLen(); P.pitch += Math.sin(u * Math.PI) * 0.6; } }
      else if (mv && mv.kind === 'recoil') { if (t >= mv.t1) B.mv = null; }
      if (S.mx) { const M = S.mx, Pm = movePose(M, B, Math.min(t, M.end), tmpM);   /* (v564: a jump attack or a dive-bomb move: the weapon flies with the pet) */
        if (!M.from[B.i]) M.from[B.i] = { x: B.x, y: B.y, z: B.z, yaw: B.yaw, pitch: B.pitch, roll: B.roll };
        if (t > M.end) { const u = (t - M.end) / 0.26; if (u >= 1) { if (S.mx === M) S.mx = null; } else P = blendPose(Pm, P, easeIO(u)); }
        else if (t < M.t0 + 0.09) P = blendPose(M.from[B.i], Pm, easeO((t - M.t0) / 0.09)); else P = Object.assign({}, Pm); }
      const px = B.x, py = B.y;
      B.x = P.x; B.y = P.y; B.z = P.z; B.yaw = P.yaw; B.pitch = P.pitch; B.roll = P.roll;
      B.vx = B.x - px; B.vy = B.y - py;
      B.recoil = Math.max(0, B.recoil - 0.06); B.open = Math.max(0, B.open - 0.012);
      const moving = (S.mx && t <= S.mx.end + 0.1) || (B.mv && B.mv.kind !== 'recoil' && B.mv.kind !== 'recover' && t >= B.mv.ta && t <= B.mv.tb + 0.05);
      if (moving || (B.trail.length && hyp(B.vx, B.vy) > 0.02)) { B.trail.push({ x: B.x, y: B.y, z: B.z, yaw: B.yaw, pitch: B.pitch, t }); if (B.trail.length > 14) B.trail.shift(); }
      while (B.trail.length && t - B.trail[0].t > 0.16) B.trail.shift();
    }
    /* ---------------- (v564 WP) the weapon in the pet's own moves. The user: "when pets do the jumping attacks with the jump buttons the weapons
       should strike as well. Same with the dive bombs combo, the weapons should spin and fly and dive with the pets, create animations and attacks
       for the weapons, leave the current dive bombs and jumping attacks animation alone, build on top of them." The dungeon tells the weapon when a
       move starts (move) and when the pet lands (land); the weapon flies its own path round the pet and strikes on its own: on the jump SMASH's
       landing (1.0 of its first step's coefficient), the DIVE BOMB's (1.25), each turn of the SIDE SPIN (0.5) and the DOUBLE SPIN (0.4 a turn), and the
       FINAL SMASH (1.8); each blade of the Daggers strikes (each half), the Satellite fires its laser down. S.mx = { kind, t0, end, ... } ---------------- */
    const MXK = { smash: 1.0, dive: 1.25, spin1: 0.5, spin2: 0.4, fin: 1.8 }, tmpM = {};
    function move(kind, o) {
      if (!S.d || S.hide || me.dead) return; o = o || {};
      const M = Object.assign({ kind, t0: g.t, from: [], land: null, a0: rnd() * TAU, dir: 1 }, o);
      M.end = g.t + (kind === 'spin' ? o.dur : (o.dur || 0.3) + 0.6);   // (a landing sets the real end; this is only the safety)
      if (o.S > 0) S.lastSa = S.lastSa || o.S; M.Sa = S.lastSa || o.S || 1; M.el = o.el || S.lastEl;
      S.mx = M; S.stats.moves = (S.stats.moves || 0) + 1;
      if (kind === 'spin') { const turnT = o.dur / o.turns, mult = o.step === 2 ? MXK.spin2 : MXK.spin1; for (let k = 0; k < o.turns; k++) after(turnT * (k + 0.55), () => { if (S.mx !== M || !S.d) return; moveStrike(M, me.x, me.y, o.r, mult, false, turnT); }); }
      try { H.sfx.whoosh && H.sfx.whoosh(); } catch (e) {}
    }
    function land(kind, o) {
      const M = S.mx; if (!S.d || S.hide || !M || M.kind !== kind) return;
      M.land = { x: o.x, y: o.y, t: g.t }; M.end = g.t + (kind === 'dive' ? 0.1 : kind === 'fin' ? 0.3 : 0.22);
      moveStrike(M, o.x, o.y, o.r, MXK[kind], kind === 'fin', 0);
    }
    function moveStrike(M, x, y, R, mult, fin, turnT) {
      const F = S.F, nb = F.id === 'dd' ? 2 : 1, coef = (F.id === 'sa' ? 1.1 : F.steps[0][1][0]) * mult,   /* (v565: the Satellite's move beam a fixed 1.1) */ L = M.Sa > 0 ? order(inDisc(x, y, R, { x, y }), null).slice(0, F.caps[3]) : [] /* v735: High Jump: the weapon is seen, the blow is the jump's */, wc = S.d.look.l, ec = H.elCol(M.el);
      for (let b = 0; b < nb; b++) for (const e of L) { const m = e.m; if (!legal(m)) continue; const raw = M.Sa * coef * (1 + markK(m, 3)), dealt = H.hitMon(m, raw, { el: M.el, src: 'weapon', wpn: 1 }) || 0;
        S.stats.hits++; S.stats.move = (S.stats.move || 0) + dealt; S.stats.wep += dealt; if (S.log) S.log.push(['mhit', M.kind, wid(m), +raw.toFixed(3), +dealt.toFixed(3)]);
        if (b === 0 && S.fx.length < 70) fxPush({ kind: 'hit', x: m.x, y: m.y, life: 0.28, col: ec, k: F.id === 'cl' ? 1.4 : 1, sd: rnd() * 9 }); }
      if (F.id === 'sa') { const B = S.blades[0]; if (M.kind === 'spin') L.forEach(e => fxPush({ kind: 'laser', x0: B.x, y0: B.y, z0: B.z, x1: e.m.x, y1: e.m.y, life: 0.22, col: accent(), fin: false, sd: rnd() * 9 }));
        else { fxPush({ kind: 'laser', x0: B.x, y0: B.y, z0: B.z, x1: x, y1: y, life: fin ? 0.4 : 0.3, col: accent(), fin: true, sd: rnd() * 9 }); fxPush({ kind: 'blast', x, y, R: R * 0.7, life: fin ? 0.6 : 0.45, col: ec, fin, sd: rnd() * 9 }); }
        sfxBass(fin); return; }
      if (M.kind === 'spin') { const th = M.a0 + M.dir * ((g.t - M.t0) / M.dur) * M.turns * TAU; fxPush({ kind: 'wheel', x: me.x, y: me.y, R: R * 0.62, life: Math.max(0.25, turnT), col: wc, ec, a: th - M.dir * TAU * 0.45, spin: M.dir, st: F.id === 'cl' ? 1 : F.id === 'dd' ? 2 : F.id === 'sp' ? 3 : 0, sd: rnd() * 9 }); sfxSwing(false); return; }
      fxPush({ kind: 'quake', x, y, R: R * (fin ? 0.85 : 0.7), life: fin ? 0.6 : 0.45, col: wc, ec, big: 1, sd: rnd() * 9 });
      for (const B of S.blades) fxPush({ kind: 'cut', x: B.x, y: B.y + 0.02, a: -Math.PI / 2, life: 0.24, col: wc, ec, x2: fin, dir: 1, sd: rnd() * 9 });
      if (F.id === 'cl') impactAt(x, y, fin);
      sfxSwing(fin);
    }
    /* the weapon's path in a move (live: it follows the pet as it flies); a landing turns it into a stab into the floor */
    function movePose(M, B, t, out) {
      const F = S.F, L = bodyLen(), len = F.len * L, sa = F.id === 'sa', dd = F.id === 'dd', sg = B.i ? -1 : 1, z0 = me.z || 0, el = Math.max(0, t - M.t0);
      const stab = (x, y, k) => { out.x = x; out.y = y; out.z = sa ? L * 1.3 : len * (0.95 + 0.25 * Math.max(0, 1 - k * 5)); out.yaw = sa ? out.yaw : -Math.PI / 2 + sg * 0.25; out.pitch = sa ? 0 : -1.45; out.roll = 0; return out; };
      out.yaw = B.aimA || 0; out.roll = 0;
      if (M.kind === 'spin') { const u = cl01(el / M.dur), th = M.a0 + M.dir * u * M.turns * TAU + (dd && B.i ? Math.PI : 0), rr = M.r * (sa ? 0.45 : 0.55);
        out.x = me.x + Math.cos(th) * rr; out.y = me.y + Math.sin(th) * rr * 0.9; out.z = z0 + L * (sa ? 0.9 : 0.42); out.yaw = th + M.dir * 0.3; out.pitch = sa ? 0 : -0.04; out.roll = sa ? 0 : 0.35 * M.dir; return out; }
      const off = dd ? sg * 0.38 : 0;
      if (M.land) { const k = (t - M.land.t); if (M.kind === 'dive') return stab(M.land.x + (M.ux || 0) * 0.45 - (M.uy || 0) * off, M.land.y + (M.uy || 0) * 0.45 + (M.ux || 0) * off, k); return stab(M.land.x + off, M.land.y + 0.04, k); }
      if (M.kind === 'smash') { const k = cl01(el / Math.max(0.01, M.hang));
        out.x = me.x + off; out.y = me.y + 0.03; out.z = z0 + L * 0.55 + (sa ? L : len) * (0.5 + 0.5 * k); out.yaw = sa ? out.yaw : el * 20 * sg; out.pitch = sa ? 0 : lerp(0.4, -1.45, easeO(k)); return out; }
      if (M.kind === 'dive') { if (el < M.hang) { const th = M.a0 + sg * el * 24, rr = L * 0.55; out.x = me.x + Math.cos(th) * rr; out.y = me.y + Math.sin(th) * rr * 0.85; out.z = z0 + L * 0.5; out.yaw = th + sg * Math.PI / 2; out.pitch = -0.15; out.roll = 0.6 * sg; return out; }
        const ux = M.ux || 1, uy = M.uy || 0; out.x = me.x + ux * (0.3 + len * 0.45) - uy * off; out.y = me.y + uy * (0.3 + len * 0.45) + ux * off; out.z = z0 * 0.85 + (sa ? L * 0.8 : len * 0.3); out.yaw = sa ? out.yaw : Math.atan2(uy, ux); out.pitch = sa ? 0 : -0.55; out.roll = sa ? 0 : el * 30 * sg; return out; }
      if (M.kind === 'fin') { out.x = me.x + off; out.y = me.y + 0.03;
        if (el < M.up) { const k = el / M.up; out.z = z0 + L * 0.7; out.yaw = sa ? out.yaw : -Math.PI / 2 + sg * 0.2; out.pitch = sa ? 0 : lerp(-0.2, 1.35, k); return out; }
        const k2 = cl01((el - M.up) / (M.hang + 0.08)); out.z = z0 + L * 0.6 + (sa ? L * 0.9 : len * (0.55 + 0.45 * k2)); out.yaw = sa ? out.yaw : -Math.PI / 2 + sg * 0.2; out.pitch = sa ? 0 : lerp(1.35, TAU - 1.45, easeIO(k2)); out.roll = 0; return out; }
      return orbitPose(B, t, out);
    }
    function blendPose(a, b, u) { const o = {}; o.x = lerp(a.x, b.x, u); o.y = lerp(a.y, b.y, u); o.z = lerp(a.z, b.z, u); o.yaw = a.yaw + angD(b.yaw, a.yaw) * u; o.pitch = lerp(a.pitch, b.pitch, u); o.roll = a.roll + angD(b.roll, a.roll) * u; return o; }
    /* ---------------- sounds ---------------- */
    function sfxSwing(fin) { const F = S.F, s = H.sfx; if (!s) return; try {
      if (F.id === 'bs') { s.hiss(0.09, 0.12, 2600); if (fin) { s.note(1318, 0.35, 'triangle', 0.12); s.note(1975, 0.3, 'sine', 0.07, 0, 0.02); } else s.note(1568, 0.12, 'triangle', 0.06, 0, 0.04); }
      else if (F.id === 'cl') { s.hiss(0.16, 0.12, 700); s.note(110, 0.18, 'sine', 0.28, 70); if (fin) { s.chime(131, 0.6); s.note(98, 0.6, 'sine', 0.2); } }
      else if (F.id === 'sp') { s.note(1900, 0.12, 'sine', 0.05, 2600); if (fin) s.note(2400, 0.05, 'square', 0.06, 0, 0.08); }
    } catch (e) {} }
    function sfxTick() { try { H.sfx.note(2600 + rnd() * 400, 0.035, 'square', 0.05); } catch (e) {} }
    function sfxCharge(ch) { try { H.sfx.note(300, ch, 'sine', 0.05, 1200); } catch (e) {} }
    function sfxBass(fin) { try { H.sfx.note(fin ? 62 : 74, 0.16, 'sine', 0.3, 48); if (fin) H.sfx.note(220, 0.2, 'triangle', 0.08); } catch (e) {} }
    /* ---------------- effects of the swings ---------------- */
    function swingFx(st, sh, n) {
      const col = H.elCol(st.el), fin = st.step === 3;
      const wc = S.d.look.l, sty = S.F.id === 'cl' ? 1 : S.F.id === 'sp' ? 3 : 0;
      if (sh.k === 'sec') { fxPush({ kind: 'arc', x: sh.px, y: sh.py, a: sh.a, half: sh.half, R: sh.R, life: S.F.id === 'cl' ? 0.34 : 0.26, col: wc, ec: col, w: S.F.id === 'cl' ? 1.6 : 1, dir: st.step % 2 ? -1 : 1, st: sty, rise: S.F.id !== 'sp' && st.step === 2, sd: rnd() * 9 }); if (S.F.id === 'cl') fxPush({ kind: 'quake', x: sh.p.x, y: sh.p.y, R: Wd * 0.95, life: 0.4, col: wc, sd: rnd() * 9 }); }
      else if (sh.k === 'disc') fxPush({ kind: S.F.id === 'cl' ? 'quake' : 'wheel', x: sh.p.x, y: sh.p.y, R: sh.R, life: S.F.id === 'cl' ? 0.6 : 0.42, col: wc, ec: col, big: 1, sd: rnd() * 9 });
      else fxPush({ kind: 'thrust', x0: st.from.x, y0: st.from.y, a: sh.a, len: sh.len, w: sh.w, life: sh.slam ? 0.4 : S.F.id === 'sp' ? 0.2 : st.step === 3 ? 0.36 : 0.28, col: wc, fin: sh.slam || (S.F.id !== 'sp' && fin), sd: rnd() * 9 });
      if (S.F.id === 'cl') heavyImpact(st, sh, fin);
      sfxSwing(fin);
    }
    /* (v563 WP) the Claymore's weight: where it lands the ground takes it: a shake, rock chips thrown up and bouncing (GPU kind 1199), dust rolling out,
       a scar of cracks left on the floor for a few seconds (kind 1200, drawn under everything by drawGround), and a low thud */
    function heavyImpact(st, sh, fin) {
      const a0 = sh.a, R = sh.R, ix = sh.k === 'sec' ? sh.px + Math.cos(a0) * R * 0.55 : sh.p.x, iy = sh.k === 'sec' ? sh.py + Math.sin(a0) * R * 0.55 : sh.p.y;
      impactAt(ix, iy, fin);
    }
    function impactAt(ix, iy, fin) {
      H.shake && H.shake(fin ? 7 : 4.5, fin ? 0.24 : 0.16);
      const low = lowFxOn(), n = low ? 5 : fin ? 14 : 9, ch = [];
      for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = (0.8 + rnd() * 1.8) * (fin ? 1.3 : 1); ch.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vz: 2.2 + rnd() * 2.6, s: 0.1 + rnd() * 0.1, sd: rnd() * 9, r0: rnd() * 6 }); }
      fxPush({ kind: 'debris', x: ix, y: iy, ch, life: 1.0, col: '#8A7E70', sd: rnd() * 9 });
      fxPush({ kind: 'dust', x: ix, y: iy, R: (fin ? 1.6 : 1.05) * Wd, life: 0.9, col: '#B5A893', sd: rnd() * 9 });
      if (S.scars.length >= 6) S.scars.shift();
      S.scars.push({ x: ix, y: iy, R: (fin ? 1.5 : 0.95) * Wd, t0: g.t, life: fin ? 5 : 3.6, sd: rnd() * 30, a: rnd() * TAU });
      try { H.sfx.note(fin ? 46 : 55, fin ? 0.32 : 0.22, 'sine', 0.42, 30); H.sfx.hiss(0.12, fin ? 0.2 : 0.12, 420); } catch (e) {}
    }
    /* the scars on the floor: under the entities, in their own GPU batch (the dungeon calls this only when hasGround()) */
    function hasGround() { if (!S.scars.length) return false; S.scars = S.scars.filter(s => g.t - s.t0 < s.life); return S.scars.length > 0; }
    function drawGround(c, Q) {
      const T = H.Tz();
      for (const s of S.scars) { const u = (g.t - s.t0) / s.life, a = Math.min(1, (g.t - s.t0) / 0.06) * (1 - Math.pow(Math.max(0, u - 0.35) / 0.65, 1.5)), X = H.sx(s.x), Y = H.sy(s.y), R = s.R * T;
        if (a <= 0.01) continue;
        if (Q) { const ca = Math.cos(s.a), sa = Math.sin(s.a); Q.quad(1200, X, Y, R * ca, R * sa * 0.62, -R * sa, R * ca * 0.62, '#1C1712', a * 0.9, s.sd, 0, 0); }
        else { c.save(); c.globalAlpha = 0.45 * a; c.fillStyle = '#1C1712'; c.beginPath(); c.ellipse(X, Y, R * 0.45, R * 0.28, 0, 0, TAU); c.fill(); c.strokeStyle = '#1C1712'; c.lineWidth = Math.max(1, T * 0.04);
          for (let i = 0; i < 6; i++) { const an = s.a + i * 1.05 + Math.sin(s.sd + i) * 0.3; c.beginPath(); c.moveTo(X + Math.cos(an) * R * 0.25, Y + Math.sin(an) * R * 0.16); c.lineTo(X + Math.cos(an + 0.2) * R * 0.6, Y + Math.sin(an + 0.2) * R * 0.38); c.lineTo(X + Math.cos(an - 0.05) * R * 0.92, Y + Math.sin(an - 0.05) * R * 0.58); c.stroke(); }
          c.restore(); } }
    }
    function cutFx(st, sub, rec) { fxPush({ kind: 'cut', x: rec.at.x, y: rec.at.y, a: st.a + (sub ? -0.7 : 0.7) * (st.step === 1 ? -1 : 1), life: 0.22, col: S.d.look.l, ec: H.elCol(st.el), x2: st.step === 3 && sub === 1, dir: sub ? -1 : 1, sd: rnd() * 9 }); sfxTick(); }
    /* ---------------- update ---------------- */
    function update(dt) {
      const p = H.pet(); equipFrom(p);
      const hide = !S.d || H.vehOn() || me.dead || !!g.exitIn;
      if (hide && !S.hide && S.d) resetChain(H.vehOn() ? 'form' : 'hidden');
      S.hide = hide;
      if (g.won && S.k) resetChain('won');
      // events (committed ones finish under their snapshot; teardown clears them)
      if (S.evs.length) { const now = g.t, due = []; for (let i = S.evs.length - 1; i >= 0; i--) if (S.evs[i].t <= now) due.push(S.evs.splice(i, 1)[0]); due.sort((a, b) => a.t - b.t); for (const e of due) { try { e.fn(); } catch (err) { try { console.warn('weapon event', err); } catch (e2) {} } } }
      // Rose Fence's thorn circle: the first three enemies touching it, once each
      const cx = S.ctx; [cx].concat(S.fenceCtx || []).forEach(c => { const f = c && c.t.fence; if (!f || g.t > f.until || f.n >= 3) return; for (const m of mons) { if (f.n >= 3) break; if (!legal(m) || f.hit.has(root(m))) continue; if (hyp(m.x - f.x, m.y - f.y) < f.R + m.r) { f.hit.add(root(m)); f.n++; secondary(c, f.st, m, 0.2, 'thorn'); } } });
      // (the fence outlives its chain: keep that chain's context while it stands)
      if (S.ctx && S.ctx.t.fence && !(S.fenceCtx || []).includes(S.ctx)) S.fenceCtx = (S.fenceCtx || []).concat([S.ctx]).slice(-3);
      if (S.fenceCtx) S.fenceCtx = S.fenceCtx.filter(c => c.t.fence && g.t <= c.t.fence.until);
      for (let i = S.fx.length - 1; i >= 0; i--) if (g.t - S.fx[i].t0 > S.fx[i].life) S.fx.splice(i, 1);
      for (const B of S.blades) poseBlade(B);
      if (isAn()) AK.update(dt);   // (v604 AK)
      if (S.minis) S.minis.forEach(miniPose);
      if (S.copies) S.copies.forEach(copyPose);
      // the finisher ready: the weapon brightens
      const want = S.d && S.F && S.F.id !== 'an' && ((S.F.every === 1 && S.k === S.F.steps.length - 1) || (S.F.every === 2 && S.k === 6)) ? 1 : 0;
      for (const B of S.blades) B.glow += (want - B.glow) * Math.min(1, dt * 8);
    }
    /* ---------------- drawing ---------------- */
    const SE = 0.55;
    function ents() { if (!S.d || S.hide) return []; if (isAn()) return AK.ents([]); const out = S.blades.filter(B => !B.hidden && !(B.vis != null && B.vis < 0.05)).map(B => [B.y + (B.z > 0 ? 0.02 : 0), B]); if (S.minis) S.minis.forEach(M => out.push([M.y + 0.02, M])); if (S.copies) S.copies.forEach(C => { if (C.vis > 0.05) out.push([C.y + 0.02, C]); }); return out; }
    function bladeItem(B) {
      const T = H.Tz(), X = H.sx(B.x), Y = H.sy(B.y), L = bodyLen() * S.F.len * (S.F.id === 'dd' ? 1.25 : S.F.id === 'sa' ? 1.45 : 1) * (B.vis != null ? B.vis : 1);   // (the Daggers' and the Satellite's pictures a little larger: readable at play size)
      return { def: S.d, w: S.w, rank: S.w ? S.w.k | 0 : 0, X, Y, z: B.z, yaw: B.yaw, pitch: B.pitch, roll: B.roll, len: L, glow: B.glow, open: B.open, recoil: B.recoil, k: T, t: g.t, sub: B.i, petals: B.petals || 0, pist: B.pist || 0, stars: B.stars || 0, bell: B.bell ? Math.max(0, 1 - (g.t - B.bell) / 0.8) : 0 };
    }
    function drawEnt(c, B) {
      if (!S.d) return;
      if (B && B.an) { if (AK) AK.drawEnt(c, B); return; }   // (v604 AK: a ring, or the hoop's rear half)
      if (!S.gpuFx) drawTrail(c, B);
      const it = bladeItem(B);
      if (!(typeof WEAPON_GL !== 'undefined' && WEAPON_GL.draw(c, [it]))) draw2D(c, it);
    }
    function drawTrail(c, B) {
      if (B.trail.length < 2 || st && st.lowFx) return;
      const T = H.Tz(), col = S.d.look.l || '#FFFFFF', L = bodyLen() * S.F.len, CE = 0.835, rk = S.w ? S.w.k | 0 : 0, rf = rk >= 10 ? 1.35 : 1;   // (+10: the trail refined)
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      const n = B.trail.length, tip = q => [H.sx(q.x + Math.cos(q.yaw) * Math.cos(q.pitch) * L * 0.8), H.sy(q.y + Math.sin(q.yaw) * Math.cos(q.pitch) * L * 0.8) - (q.z + Math.sin(q.pitch) * L * 0.8) * T * CE];
      for (let i = 1; i < n; i++) { const a = B.trail[i - 1], b = B.trail[i], u = i / n, p0 = tip(a), p1 = tip(b); c.strokeStyle = col; c.globalAlpha = Math.min(0.85, 0.5 * u * (S.d.s >= 5 ? 1 : 0.6) * rf); c.lineWidth = Math.max(1, T * (S.d.s >= 5 ? 0.16 : 0.09) * u * rf * thinK()); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
      c.restore();
    }
    /* the plain 2D picture (no WebGL): the blade as a tapered shape from its grip to its tip, the guard across, the palette's colours */
    function draw2D(c, it) {
      const T = it.k, CE = 0.835, d = it.def, Lk = d.look, f = d.f, L = it.len;
      const cy = Math.cos(it.yaw), sy = Math.sin(it.yaw), cp = Math.cos(it.pitch), spt = Math.sin(it.pitch);
      const P = s => [it.X + cy * cp * L * s * T, it.Y + sy * cp * L * s * T * SE - (it.z + spt * L * s) * T * CE];
      c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
      if (f === 'sa') { const [x, y] = P(0), r = Math.max(4, L * T * 0.5); c.fillStyle = Lk.b; c.strokeStyle = '#2B2433'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = Lk.g; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y, r * 1.3, r * 0.45, -0.3, 0, TAU); c.stroke(); c.fillStyle = Lk.a; c.beginPath(); c.arc(x + Math.cos(it.yaw) * r * 0.45, y + Math.sin(it.yaw) * r * 0.3, r * 0.32, 0, TAU); c.fill(); if (it.glow > 0.1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = it.glow * 0.5; c.fillStyle = Lk.l; c.beginPath(); c.arc(x, y, r * 1.5, 0, TAU); c.fill(); } c.restore(); return; }
      const g0 = f === 'sp' ? -0.45 : -0.18, [hx, hy] = P(g0), [gx, gy] = P(0), [tx, ty] = P(f === 'sp' ? 0.55 : 1), wdt = Math.max(3, T * L * (f === 'cl' ? 0.24 : f === 'dd' ? 0.16 : f === 'sp' ? 0.06 : 0.17));
      const ax = tx - gx, ay = ty - gy, al = hyp(ax, ay) || 1, nx = -ay / al, ny = ax / al;
      c.strokeStyle = '#2B2433'; c.lineWidth = Math.max(2, wdt * 0.5); c.beginPath(); c.moveTo(hx, hy); c.lineTo(gx, gy); c.stroke(); c.strokeStyle = Lk.h; c.lineWidth = Math.max(1.2, wdt * 0.32); c.stroke();
      const blade = it.sub === 1 && Lk.b2 ? Lk.b2 : Lk.b;
      if (f === 'sp') { const [sx0, sy0] = P(-0.45), [hx2, hy2] = P(0.45); c.strokeStyle = '#2B2433'; c.lineWidth = Math.max(2, wdt); c.beginPath(); c.moveTo(sx0, sy0); c.lineTo(hx2, hy2); c.stroke(); c.strokeStyle = Lk.h; c.lineWidth = Math.max(1.2, wdt * 0.6); c.stroke(); const [px, py] = P(0.45); const hw = wdt * 1.8; c.fillStyle = blade; c.strokeStyle = '#2B2433'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px + nx * hw, py + ny * hw); c.lineTo(tx + (tx - px) * 0.0, ty); c.lineTo(px - nx * hw, py - ny * hw); c.closePath(); c.fill(); c.stroke(); }
      else { c.fillStyle = blade; c.strokeStyle = '#2B2433'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(gx + nx * wdt, gy + ny * wdt); c.lineTo(lerp(gx, tx, 0.82) + nx * wdt * 0.9, lerp(gy, ty, 0.82) + ny * wdt * 0.9); c.lineTo(tx, ty); c.lineTo(lerp(gx, tx, 0.82) - nx * wdt * 0.9, lerp(gy, ty, 0.82) - ny * wdt * 0.9); c.lineTo(gx - nx * wdt, gy - ny * wdt); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = Lk.e; c.globalAlpha = 0.7; c.lineWidth = 1; c.beginPath(); c.moveTo(gx + nx * wdt * 0.2, gy + ny * wdt * 0.2); c.lineTo(tx, ty); c.stroke(); c.globalAlpha = 1; }
      const gw = wdt * (f === 'cl' ? 2.1 : 1.9); c.strokeStyle = '#2B2433'; c.lineWidth = Math.max(3, wdt * 0.6); c.beginPath(); c.moveTo(gx + nx * gw, gy + ny * gw); c.lineTo(gx - nx * gw, gy - ny * gw); c.stroke(); c.strokeStyle = Lk.g; c.lineWidth = Math.max(1.6, wdt * 0.38); c.stroke();
      if (it.glow > 0.1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = it.glow * 0.55; c.strokeStyle = Lk.l; c.lineWidth = wdt * 1.4; c.beginPath(); c.moveTo(gx, gy); c.lineTo(tx, ty); c.stroke(); }
      c.restore();
    }
    /* ---------------- (v562 WP) the effects on the GPU: one template per family, every weapon of the class tinted by its own light and the pet's
       element (the FGFX painter's WP-FX kinds 1190..1196 and its stock glows, rings and energy waves; one batch with the dungeon's other GPU
       light). Without it the 2D path below draws simpler shapes ---------------- */
    const RB = { x: [], y: [], h: [], a: [] };
    function ribbon(Q, n, f, style, unit) { Q.lstrip(1190, n, RB.x, RB.y, RB.h, RB.a, f, style, unit); }
    function arcRibbon(Q, px, py, th0, th1, rr, z, hw, al, col, style, sd, ry) {
      const T = H.Tz(), N = 16, CE = 0.835; RB.x.length = RB.y.length = RB.h.length = RB.a.length = N;
      for (let i = 0; i < N; i++) { const k = i / (N - 1), th = lerp(th0, th1, k); RB.x[i] = H.sx(px + Math.cos(th) * rr); RB.y[i] = H.sy(py + Math.sin(th) * rr * (ry || 0.92)) - z * T * CE; RB.h[i] = hw * (0.04 + 0.96 * Math.pow(Math.sin(Math.PI * Math.pow(k, 1.6)), 0.75)); RB.a[i] = al * (0.2 + 0.8 * k) * (1 - 0.6 * sm((k - 0.9) / 0.1)); }   // (v562 WP: a crescent, tapering to a point at the head too: no cut-off end)
      ribbon(Q, N, col, style + (sd % 1) * 0.99, T);
      return [RB.x[N - 1], RB.y[N - 1]];
    }
    function beamQ(Q, kind, x0, y0, x1, y1, w, col, a, q0, q1, q2) { let dx = (x1 - x0) / 2, dy = (y1 - y0) / 2; const L = Math.hypot(dx, dy); if (L < 0.5) return; const k = kind === 1191 ? 1.25 : 1;   /* (v565: the laser's quad reaches a quarter past both ends: its muzzle and tip feather inside it, no hard edge) */
      Q.quad(kind, x0 + dx, y0 + dy, dx * k, dy * k, -dy / L * w, dx / L * w, col, a, q0, q1, q2); }
    /* (v569) the user: the Daggers' and the Spear's trails 35% thinner */
    const thinK = () => (S.F && (S.F.id === 'dd' || S.F.id === 'sp') ? 0.65 : 1);
    function drawFxGPU(c, Q) {
      const T = H.Tz(), CE = 0.835, bl = bodyLen(), lift = z => z * T * CE, low = !!(st && st.lowFx);
      for (const f of S.fx) {
        const age = g.t - f.t0, u = cl01(age / f.life), a = 1 - u, eo = easeO(u), col = f.col || accent(), sd = f.sd || 0;
        const X = f.x != null ? H.sx(f.x) : 0, Y = f.y != null ? H.sy(f.y) : 0;
        switch (f.kind) {
          case 'arc': { const p = easeO(Math.min(1, u / 0.5)), th0 = f.a - f.dir * f.half, th1 = th0 + f.dir * 2 * f.half * p, tl = th0 + f.dir * 2 * f.half * Math.max(0, (u - 0.25) / 0.75) * 0.9;
            const z = bl * (f.st === 1 ? 0.5 : f.st === 3 ? 0.16 : f.rise ? 0.2 + 0.6 * p : 0.32), hw = T * (f.st === 1 ? 0.62 : f.st === 3 ? 0.3 * 0.65 : f.st === 2 ? 0.32 * 0.65 : 0.44) * (0.65 + 0.35 * a);
            const hd = arcRibbon(Q, f.x, f.y, tl, th1, f.R * 0.82, z, hw, a, col, f.st, sd);
            if (u < 0.55) { Q.glow(hd[0], hd[1], T * (f.st === 1 ? 0.7 : 0.5), col, 0.55 * a); Q.star(hd[0], hd[1], T * 0.38, 0.8 * a, '#FFFFFF'); }
            if (!low && f.st !== 3) arcRibbon(Q, f.x, f.y, tl, th1, f.R * 0.62, z * 0.9, hw * 0.45, a * 0.45, f.ec || col, f.st, sd + 0.37);
            break; }
          case 'debris': { const age2 = Math.min(age, f.life), Gz = 14; for (const k of f.ch) { let tt = age2, z = k.vz * tt - 0.5 * Gz * tt * tt, x = f.x + k.vx * tt * 0.5, y = f.y + k.vy * tt * 0.5; if (z < 0) { const t1 = 2 * k.vz / Gz, t2 = tt - t1; z = Math.max(0, k.vz * 0.3 * t2 - 0.5 * Gz * t2 * t2); x = f.x + k.vx * (t1 * 0.5 + t2 * 0.2); y = f.y + k.vy * (t1 * 0.5 + t2 * 0.2); }
              const s2 = k.s * T * 1.6, rot = k.r0 + tt * 9, sx = H.sx(x), sy = H.sy(y), fa = u > 0.7 ? (1 - u) / 0.3 : 1; Q.quad(1199, sx, sy - z * T * 0.55, s2 * Math.cos(rot), s2 * Math.sin(rot), -s2 * Math.sin(rot), s2 * Math.cos(rot), f.col, fa, k.sd, rot, 0); }
            break; }
          case 'dust': { if (low) break; for (let i = 0; i < 5; i++) { const an = sd + i * 1.257, rr = f.R * T * (0.25 + 0.75 * eo), dx = Math.cos(an) * rr, dy = Math.sin(an) * rr * 0.55; Q.smoke(X + dx, Y + dy - T * 0.15 * u, T * (0.4 + 0.5 * eo), 0.5 * a * Math.min(1, u * 6), sd + i, f.col, 0.35 * a); } break; }
          case 'wheel': { const p = easeO(Math.min(1, u / 0.45)), th0 = f.a != null ? f.a : -Math.PI / 2, z = bl * 0.3, sp = f.spin || 1;
            arcRibbon(Q, f.x, f.y, th0 + sp * TAU * Math.max(0, p - 0.8), th0 + sp * TAU * p, f.R * 0.85, z, T * 0.48 * (f.st === 2 || f.st === 3 ? 0.65 : 1) * (0.6 + 0.4 * a), a, col, 0, sd);
            if (u > 0.3) { const v = (u - 0.3) / 0.7; Q.ewave(X, Y - lift(z), f.R * T * (0.6 + 0.6 * easeO(v)), col, 0.9, 1 - v, sd, 0.92, 0.14); }
            Q.quad(1192, X, Y - lift(z), f.R * T * 1.1, 0, 0, f.R * T * 1.1, f.ec || col, 0.8 * a, u, sd, 9); break; }
          case 'quake': { const R = f.R * T * 1.2; Q.quad(1193, X, Y, R, 0, 0, R * 0.8, col, 1, u, sd); if (f.big) { Q.quad(1192, X, Y - lift(bl * 0.2), R * 0.9, 0, 0, R * 0.9, f.ec || col, 1, u, sd, 11); if (u > 0.15) Q.ewave(X, Y, R * (0.4 + 0.8 * easeO((u - 0.15) / 0.85)), col, 0.85, 1 - u, sd, 0.8, 0.12); } break; }
          case 'thrust': { const x0 = H.sx(f.x0), y0 = H.sy(f.y0) - lift(bl * 0.32), x1 = H.sx(f.x0 + Math.cos(f.a) * f.len), y1 = H.sy(f.y0 + Math.sin(f.a) * f.len) - lift(bl * 0.32);
            beamQ(Q, 1196, x0, y0, x1, y1, f.w * T * (f.fin ? 1.1 : 0.85) * thinK(), col, 1, u, sd); if (u > 0.3) Q.quad(1192, x1, y1, T * (f.fin ? 1.1 : 0.75), 0, 0, T * (f.fin ? 1.1 : 0.75), col, 1, (u - 0.3) / 0.7, sd, 8); break; }
          case 'cut': { const p = easeO(Math.min(1, u / 0.45)), r = Wd * 0.55, th0 = f.a - f.dir * 1.0, z = bl * 0.3;
            arcRibbon(Q, f.x, f.y, th0 + f.dir * 2.0 * Math.max(0, (u - 0.2)), th0 + f.dir * 2.0 * p, r, z, T * 0.24 * 0.65 * a + 1, a, col, 2, sd);
            if (f.x2) Q.quad(1195, X, Y - lift(z), T * 1.15, 0, 0, T * 1.15, f.ec || col, 1, u); else if (u < 0.4) Q.star(X, Y - lift(z), T * 0.35, a, '#FFFFFF'); break; }
          case 'hit': { const s2 = T * 0.6 * (f.k || 1); Q.quad(1192, X, Y - lift(bl * 0.3), s2, 0, 0, s2, col, 0.7, u, sd, 7); break; }
          case 'charge': { const B = f.b; if (!B || !B.charge) break; const bx = H.sx(B.x + Math.cos(B.aimA || 0) * bl * 0.3), by = H.sy(B.y + Math.sin(B.aimA || 0) * bl * 0.3) - lift(B.z); Q.quad(1194, bx, by, T * 0.8, 0, 0, T * 0.8, col, 1, u, sd); Q.glow(bx, by, T * 0.4 * (0.3 + u), '#FFFFFF', 0.5 * u); break; }
          case 'laser': { const x0 = H.sx(f.x0), y0 = H.sy(f.y0) - lift(f.z0 || bl * 0.5), x1 = H.sx(f.x1), y1 = H.sy(f.y1) - lift(bl * 0.3), pw = (f.fin ? 1.4 : 1) * (1 - u * 0.7);
            beamQ(Q, 1191, x0, y0, x1, y1, T * (f.fin ? 1.05 : 0.72) * (f.w || 1) * (1 - 0.45 * u), col, a, pw, sd, 1); Q.glow(x0, y0, T * 0.45 * (f.w || 1), '#FFFFFF', 0.7 * a); Q.glow(x1, y1, T * 0.6, col, 0.6 * a); break; }
          case 'zig': {   /* (v567) a zigzag ribbon along a dagger's lane */
            const N = 18, p = easeO(Math.min(1, u / 0.5)), tl = Math.max(0, (u - 0.25) / 0.75), ca = Math.cos(f.a), sa2 = Math.sin(f.a), z = bl * 0.34; RB.x.length = RB.y.length = RB.h.length = RB.a.length = N;
            for (let i = 0; i < N; i++) { const k = lerp(tl, p, i / (N - 1)), ds = f.len * k, off = Math.sin(k * Math.PI * 4 * 0.55 / 0.55) * 0.4 * Wd * f.zs, wx = f.x0 + ca * ds - sa2 * off, wy = f.y0 + sa2 * ds + ca * off;
              RB.x[i] = H.sx(wx); RB.y[i] = H.sy(wy) - lift(z); const q = i / (N - 1); RB.h[i] = T * 0.26 * 0.65 * (0.05 + 0.95 * Math.pow(Math.sin(Math.PI * Math.pow(q, 1.4)), 0.7)); RB.a[i] = a * (0.25 + 0.75 * q) * (1 - 0.6 * sm((q - 0.9) / 0.1)); }
            ribbon(Q, N, col, 2 + (sd % 1) * 0.99, T); break; }
          case 'blink': { const k = f.inn ? 1 - eo : eo, yy = Y - lift(f.z || bl * 0.6), R2 = T * (f.big ? 1.6 : 0.9) * (0.35 + 0.9 * k); Q.glow(X, yy, R2, col, 0.75 * a); Q.glow(X, yy, R2 * 0.4, '#FFFFFF', 0.8 * a); Q.star(X, yy, T * (f.big ? 1.2 : 0.7) * a, a, '#FFFFFF'); if (!low) Q.ring(X, yy, R2 * 1.1, col, 0.5 * a); break; }   /* (v565: the Satellite blinking out / in) */
          case 'blast': { const R = f.R * T * (f.fin ? 1.5 : 1.3), yy = Y - lift(bl * 0.3); Q.quad(1192, X, yy, R, 0, 0, R, col, 1, u, sd, f.fin ? 13 : 9); Q.glow(X, yy, R * 0.8, col, 0.5 * a); if (u > 0.1) Q.ewave(X, Y, R * (0.5 + 0.7 * easeO((u - 0.1) / 0.9)), col, 0.9, a, sd, 0.85, 0.15); if (f.fin && !low) Q.quad(1193, X, Y, R * 0.9, 0, 0, R * 0.72, col, 1, u, sd); break; }
          case 'ring': case 'pop': case 'echo': case 'bloom': case 'tooth': case 'heart': case 'edge': case 'moonfall': case 'mirror': case 'sparks': {
            const R = (f.R || Wd * 0.6) * T; Q.ewave(X, Y, R * (0.45 + 0.55 * eo), col, 0.85, a, sd, 0.88, 0.16); Q.glow(X, Y - lift(bl * 0.2), R * 0.55, col, 0.45 * a);
            if (f.kind === 'moonfall' || f.kind === 'edge' || f.kind === 'tooth') Q.quad(1192, X, Y - lift(bl * 0.2), R * 1.2, 0, 0, R * 1.2, col, 1, u, sd, 10);
            if (f.kind === 'heart' || f.kind === 'bloom' || f.kind === 'echo') Q.star(X, Y - lift(bl * 0.4), T * 0.5, a, col); break; }
          case 'warn': case 'thorns': case 'molten': case 'moon': { const R = f.R * T, pul = 0.6 + 0.4 * Math.sin(g.t * 10);
            if (f.kind === 'moon') { c.save(); c.globalAlpha = 0.3; c.fillStyle = '#0C0A18'; c.beginPath(); c.ellipse(X, Y, R, R * 0.85, 0, 0, TAU); c.fill(); c.restore(); }
            Q.ring(X, Y, R, col, 0.75, Math.max(1.5, T * (f.kind === 'moon' ? 0.05 : 0.08)), 0.85); Q.glow(X, Y, R, col, (f.kind === 'molten' ? 0.32 : 0.16) * pul); if (u > 0.05) Q.ring(X, Y, R * u, col, 0.4 * (1 - u), T * 0.05, 0.85); break; }
          case 'lane': case 'wave': case 'tether': case 'beam': case 'ray': { const x0 = H.sx(f.x0), y0 = H.sy(f.y0) - lift(bl * 0.25), x1 = H.sx(f.x1), y1 = H.sy(f.y1) - lift(bl * 0.25);
            beamQ(Q, 1191, x0, y0, x1, y1, (f.w || (f.kind === 'ray' ? Wd * 0.4 : Wd)) * T * 0.6, col, a, f.kind === 'beam' ? 1.2 : 0.7, sd, 1); break; }
          case 'zap': { const x0 = H.sx(f.x0), y0 = H.sy(f.y0) - lift(bl * 0.3), x1 = H.sx(f.x1), y1 = H.sy(f.y1) - lift(bl * 0.3); let px = x0, py = y0;
            for (let i = 1; i <= 5; i++) { const q = i / 5, nx = lerp(x0, x1, q) + (i < 5 ? (rnd() - 0.5) * T * 0.5 : 0), ny = lerp(y0, y1, q) + (i < 5 ? (rnd() - 0.5) * T * 0.5 : 0); Q.beam(px, py, nx, ny, T * 0.09, col, a); Q.beam(px, py, nx, ny, T * 0.03, '#FFFFFF', a); px = nx; py = ny; } Q.glow(x1, y1, T * 0.5, col, 0.6 * a); break; }
          case 'compass': { for (let i = 0; i < 4; i++) { const b = f.a + i * Math.PI / 2, rr = T * (0.4 + 0.9 * eo); beamQ(Q, 1191, X, Y - lift(bl * 0.3), X + Math.cos(b) * rr, Y - lift(bl * 0.3) + Math.sin(b) * rr * 0.85, T * 0.25, '#8AFFB0', a, 0.8, sd + i, 1); } break; }
          case 'feather': case 'wisp': case 'star': { const m = f.m, tx = m ? H.sx(m.x) : X, ty = m ? H.sy(m.y) - lift(bl * 0.3) : Y, x0 = H.sx(f.x0), y0 = H.sy(f.y0) - T * 0.6, k = easeIO(u), px = lerp(x0, tx, k), py = lerp(y0, ty, k) - Math.sin(u * Math.PI) * T * 0.8;
            Q.glow(px, py, T * 0.35, col, 0.8); Q.star(px, py, T * 0.3, 0.9, '#FFFFFF'); if (u > 0.85) Q.quad(1192, tx, ty, T * 0.6, 0, 0, T * 0.6, col, 1, (u - 0.85) / 0.15, sd, 6); break; }
        }
      }
      // the blades' trails: a ribbon from the tip's recent path (the family's style; +10 refines it)
      if (S.d && !S.hide && !low) for (const B of S.blades) { const n = B.trail.length; if (n < 3) continue; const L = bodyLen() * S.F.len * 0.85, rk = S.w ? S.w.k | 0 : 0, sty = S.F.id === 'cl' ? 1 : S.F.id === 'dd' ? 2 : S.F.id === 'sp' ? 3 : 0;
        RB.x.length = RB.y.length = RB.h.length = RB.a.length = n;
        for (let i = 0; i < n; i++) { const q = B.trail[i], k = i / (n - 1), tx = q.x + Math.cos(q.yaw) * Math.cos(q.pitch) * L, ty = q.y + Math.sin(q.yaw) * Math.cos(q.pitch) * L, tz = q.z + Math.sin(q.pitch) * L; RB.x[i] = H.sx(tx); RB.y[i] = H.sy(ty) - lift(tz); RB.h[i] = T * (S.d.s >= 5 ? 0.13 : 0.09) * (rk >= 10 ? 1.3 : 1) * thinK() * Math.pow(Math.sin(Math.PI * Math.pow(k, 1.6)), 0.75); RB.a[i] = 0.75 * k * (g.t - q.t < 0.18 ? 1 : 0.5); }
        ribbon(Q, n, S.d.look.l, sty + 0.5, T); }
      if (isAn()) AK.fxGPU(c, Q);   // (v604 AK: trails, cracks, beams, the hoop's front, the shooting star)
      S.gpuFx = true;
    }
    function drawFx(c) {
      const Qg = H.gq ? H.gq() : null; if (Qg) { try { drawFxGPU(c, Qg); return; } catch (e) { S.gpuFx = false; } } else S.gpuFx = false;
      if (!S.d && !S.fx.length) return;
      if (isAn()) AK.fx2D(c);   // (v604 AK: the 2D fallback)
      const T = H.Tz(); c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      for (const f of S.fx) {
        const u = cl01((g.t - f.t0) / f.life), a = 1 - u, X = f.x != null ? H.sx(f.x) : 0, Y = f.y != null ? H.sy(f.y) : 0;
        c.globalCompositeOperation = 'lighter';
        if (f.kind === 'arc') { c.strokeStyle = f.col; c.globalAlpha = 0.75 * a; c.lineWidth = T * 0.22 * f.w * (1 - u * 0.5); const R = f.R * T * (0.85 + 0.15 * u); c.beginPath(); c.ellipse(X, Y, R, R * 0.92, 0, f.a - f.half, f.a + f.half); c.stroke(); c.globalAlpha = 0.35 * a; c.lineWidth = T * 0.5 * f.w; c.beginPath(); c.ellipse(X, Y, R * 0.8, R * 0.74, 0, f.a - f.half * u, f.a + f.half * u); c.stroke(); }
        else if (f.kind === 'wheel') { c.strokeStyle = f.col; c.globalAlpha = 0.8 * a; c.lineWidth = T * 0.2; const R = f.R * T; c.beginPath(); c.ellipse(X, Y, R, R * 0.9, 0, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, u * 1.6)); c.stroke(); }
        else if (f.kind === 'quake') { c.strokeStyle = f.col; c.globalAlpha = 0.85 * a; c.lineWidth = T * 0.16; const R = f.R * T * (0.4 + 0.6 * easeO(u)); c.beginPath(); c.ellipse(X, Y, R, R * 0.8, 0, 0, TAU); c.stroke(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.5 * a; c.strokeStyle = '#2B2433'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + 0.3; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(b) * R * 0.8, Y + Math.sin(b) * R * 0.65); c.stroke(); } }
        else if (f.kind === 'thrust') { const x0 = H.sx(f.x0), y0 = H.sy(f.y0), x1 = H.sx(f.x0 + Math.cos(f.a) * f.len), y1 = H.sy(f.y0 + Math.sin(f.a) * f.len); c.strokeStyle = f.col; c.globalAlpha = 0.6 * a; c.lineWidth = f.w * T * (1 - u * 0.6); c.beginPath(); c.moveTo(lerp(x0, x1, 0.3 + 0.5 * u), lerp(y0, y1, 0.3 + 0.5 * u)); c.lineTo(x1, y1); c.stroke(); }
        else if (f.kind === 'cut') { const r = T * 0.55, b = f.a; c.strokeStyle = f.col; c.globalAlpha = 0.85 * a; c.lineWidth = T * 0.09; c.beginPath(); c.moveTo(X - Math.cos(b) * r, Y - Math.sin(b) * r); c.lineTo(X + Math.cos(b) * r, Y + Math.sin(b) * r); c.stroke(); if (f.x2) { c.beginPath(); c.moveTo(X - Math.cos(-b) * r, Y - Math.sin(-b) * r); c.lineTo(X + Math.cos(-b) * r, Y + Math.sin(-b) * r); c.stroke(); } }
        else if (f.kind === 'ring' || f.kind === 'pop' || f.kind === 'echo' || f.kind === 'bloom' || f.kind === 'tooth' || f.kind === 'heart' || f.kind === 'edge' || f.kind === 'moonfall' || f.kind === 'mirror' || f.kind === 'sparks') { const R = (f.R || Wd * 0.6) * T * (0.5 + 0.5 * easeO(u)); c.strokeStyle = f.col || accent(); c.fillStyle = f.col || accent(); c.globalAlpha = 0.7 * a; c.lineWidth = T * 0.1; c.beginPath(); c.ellipse(X, Y, R, R * 0.85, 0, 0, TAU); c.stroke(); if (f.kind === 'moonfall' || f.kind === 'edge' || f.kind === 'tooth') { c.globalAlpha = 0.25 * a; c.fill(); }
          if (f.kind === 'heart') { const s = T * 0.35 * (1 + u); c.globalAlpha = a; c.beginPath(); c.moveTo(X, Y + s * 0.6); c.bezierCurveTo(X - s * 1.2, Y - s * 0.3, X - s * 0.5, Y - s * 1.2, X, Y - s * 0.45); c.bezierCurveTo(X + s * 0.5, Y - s * 1.2, X + s * 1.2, Y - s * 0.3, X, Y + s * 0.6); c.fill(); } }
        else if (f.kind === 'warn' || f.kind === 'thorns' || f.kind === 'molten' || f.kind === 'moon') { const R = f.R * T, pul = 0.5 + 0.5 * Math.sin(g.t * 10); c.globalCompositeOperation = 'source-over'; c.globalAlpha = (f.kind === 'moon' ? 0.32 : 0.2) * (0.6 + 0.4 * pul); c.fillStyle = f.kind === 'moon' ? '#0C0A18' : f.col; c.beginPath(); c.ellipse(X, Y, R, R * 0.85, 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75; c.strokeStyle = f.kind === 'moon' ? '#E8E6FF' : f.col; c.lineWidth = Math.max(1.2, T * (f.kind === 'moon' ? 0.04 : 0.06)); c.beginPath(); c.ellipse(X, Y, R, R * 0.85, 0, 0, TAU); c.stroke(); c.globalAlpha = 0.5 * (1 - u); c.beginPath(); c.ellipse(X, Y, R * u, R * 0.85 * u, 0, 0, TAU); c.stroke();
          if (f.kind === 'thorns') { c.globalAlpha = 0.8; for (let i = 0; i < 10; i++) { const b = i / 10 * TAU; c.beginPath(); c.moveTo(X + Math.cos(b) * R, Y + Math.sin(b) * R * 0.85); c.lineTo(X + Math.cos(b + 0.15) * R * 1.15, Y + Math.sin(b + 0.15) * R * 0.98); c.stroke(); } } }
        else if (f.kind === 'lane' || f.kind === 'wave' || f.kind === 'tether' || f.kind === 'beam' || f.kind === 'zap' || f.kind === 'ray') { const x0 = H.sx(f.x0), y0 = H.sy(f.y0), x1 = H.sx(f.x1), y1 = H.sy(f.y1); c.strokeStyle = f.col; c.globalAlpha = 0.7 * a; c.lineWidth = Math.max(2, (f.w || (f.kind === 'zap' || f.kind === 'ray' ? 0.12 : Wd)) * T * (f.kind === 'beam' ? 1 : 0.7) * (1 - 0.4 * u)); c.beginPath(); if (f.kind === 'zap') { c.moveTo(x0, y0); for (let i = 1; i < 6; i++) { const q = i / 6; c.lineTo(lerp(x0, x1, q) + (rnd() - 0.5) * T * 0.4, lerp(y0, y1, q) + (rnd() - 0.5) * T * 0.4); } c.lineTo(x1, y1); } else { c.moveTo(x0, y0); c.lineTo(x1, y1); } c.stroke(); if (f.kind === 'beam') { c.strokeStyle = '#FFFFFF'; c.globalAlpha = 0.8 * a; c.lineWidth = Math.max(1.5, Wd * T * 0.25); c.stroke(); } }
        else if (f.kind === 'compass') { c.strokeStyle = '#8AFFB0'; c.globalAlpha = 0.85 * a; c.lineWidth = T * 0.08; for (let i = 0; i < 4; i++) { const b = f.a + i * Math.PI / 2, r = T * (0.4 + 0.6 * easeO(u)); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(b) * r, Y + Math.sin(b) * r * 0.85); c.stroke(); } }
        else if (f.kind === 'laser') { const x0 = H.sx(f.x0), y0 = H.sy(f.y0) - bodyLen() * 0.5 * T * 0.835, x1 = H.sx(f.x1), y1 = H.sy(f.y1) - bodyLen() * 0.3 * T * 0.835; c.strokeStyle = f.col; c.globalAlpha = 0.8 * a; c.lineWidth = T * (f.fin ? 0.3 : 0.2); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = T * 0.07; c.stroke(); }
        else if (f.kind === 'blast' || f.kind === 'hit') { const R = (f.R || 0.3) * T * (0.5 + 0.8 * easeO(u)); c.fillStyle = f.col; c.globalAlpha = 0.5 * a; c.beginPath(); c.arc(X, Y - T * 0.3, R, 0, TAU); c.fill(); }
        else if (f.kind === 'charge') { const B = f.b; if (B && B.charge) { const bx = H.sx(B.x), by = H.sy(B.y) - B.z * T * 0.835; c.fillStyle = f.col; c.globalAlpha = 0.6 * u; c.beginPath(); c.arc(bx, by, T * 0.3 * (0.3 + u), 0, TAU); c.fill(); } }
        else if (f.kind === 'feather' || f.kind === 'wisp' || f.kind === 'star') { const m = f.m, tx = m ? H.sx(m.x) : X, ty = m ? H.sy(m.y) : Y, x0 = H.sx(f.x0), y0 = H.sy(f.y0) - T * 0.6, px = lerp(x0, tx, easeIO(u)), py = lerp(y0, ty, easeIO(u)) - Math.sin(u * Math.PI) * T * 0.8; c.fillStyle = f.col || accent(); c.globalAlpha = a * 0.9 + 0.1; c.beginPath(); c.arc(px, py, T * 0.12, 0, TAU); c.fill(); }
      }
      c.restore();
    }
    /* the four combo pips beside the portrait (two ticks each for the Daggers; the Claymore's recovery beat dims its edge) */
    function drawHud(c, x, y) {
      if (!S.d || S.hide) return; if (isAn()) { AK.hud(c, x, y); return; }   /* (v604 AK: Anklets only: four pips split in two) */ const F = S.F, k = S.k, done = F.every === 2 ? Math.ceil(k / 2) : k, recov = F.every === 2 && k % 2 === 1, col = S.d.look.l;
      const np0 = F.every === 2 ? 4 : F.steps.length, bw = np0 > 5 ? 69 : np0 > 4 ? 46 : 44;   // (v566: the Spear's eight pips in a wider box)
      c.save(); c.fillStyle = 'rgba(12,9,26,.72)'; GFX.rr(c, x, y, bw, 22, 8); c.fill();
      c.strokeStyle = recov ? 'rgba(255,255,255,.16)' : col; c.globalAlpha = recov ? 1 : 0.6; c.lineWidth = 1.5; GFX.rr(c, x + 1, y + 1, bw - 2, 20, 7); c.stroke(); c.globalAlpha = 1;   // (the Claymore's recovery beat: the edge dims)
      const np = np0, gap = np > 4 ? 7.6 : 9.6;
      for (let i = 0; i < np; i++) { const px = x + 7.5 + i * gap, py = y + 11, on = i < done, fin = i === np - 1;
        if (F.id === 'dd') { [0, 1].forEach(j => { const lit = on || (i === done && false); c.fillStyle = lit ? col : 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(px - 3.2 + j * 3.4, py - 5); c.lineTo(px - 0.6 + j * 3.4, py - 5); c.lineTo(px - 1.4 + j * 3.4, py + 5); c.lineTo(px - 4 + j * 3.4, py + 5); c.closePath(); c.fill(); }); }
        else { c.fillStyle = on ? col : 'rgba(255,255,255,.2)'; c.beginPath(); const s2 = fin ? 4.8 : 3.8; c.moveTo(px, py - s2); c.lineTo(px + s2, py); c.lineTo(px, py + s2); c.lineTo(px - s2, py); c.closePath(); c.fill(); }
        if (fin && done === np - 1) { c.globalAlpha = 0.5 + 0.5 * Math.sin(g.t * 9); c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.3; c.beginPath(); c.arc(px, py, 6, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
      c.restore();
    }
    /* encounter teardown: every pending effect and round cancelled */
    function end() { if (AK) AK.end(); S.evs.length = 0; S.fx.length = 0; S.scars.length = 0; S.mx = null; S.minis = null; S.copies = null; for (const B of S.blades) B.hidden = false; for (const B of S.blades) B.charge = null; S.fenceCtx = null; resetChain('end'); }
    return { onNormal, move, land, update, ents, drawEnt, drawFx, drawGround, hasGround, drawHud, end, reset: () => resetChain('swap'), equipFrom, S, TRAITS, get AK() { return AK; }, get active() { return !!S.d && !S.hide; } };
  }
  return { create };
})();
if (typeof self !== 'undefined') self.DunWeapon = DunWeapon;
