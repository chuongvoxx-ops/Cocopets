/* ---------- Ancient Forest: the ordinary population (W3). docs/FOREST.md is the engineering map ("Corrections", W3) ----------
   880 persistent home slots in 144 pack territories (12 a district, 67..80 slots a district), exactly as AF_DATA gives them.
   Two things live here:
     AF_POP     the rules, with no engine in them (node runs them as the game does): the slot records, the party's level L,
                kills that pay exactly once, respawns on the forest clock, the packs' leaving and coming home under the hunt
                director, the census, the save branch.
     'pop'      the module (AF.mod): engine bodies for the packs near the camera through a bounded pool, the packs' group
                path and roles, rousing, leashes and the way home, the visible flight of an evacuation, hidden arrivals.
   THE RECORDS (typed arrays; nothing is done per slot per frame)
     dead[ix]   0 alive, 1 defeated            due[ix]   when it comes back (AF.clock ms; 0 while alive). NEVER moved while it waits
     hp[ix]     its health, 0..1000            gen[ix]   which life this is (one more at every return)
     A pack is home | fleeing | away (and, at home, engaged or not). Away is the director's word (af:hunt:hold): the pack stands
     in an off-map refuge and is counted there, never in a neighbouring district. Its defeated timers and living HP are untouched.
   LEVEL  L = clamp(roundHalfUp(0.7 x median + 0.3 x max), 1, DLV_MAX) over the occupied combat party slots (a fainted member
     counts; no Anima, helper, bench, empty slot or cosmetic; the active pet alone if nothing else is known). [10, 30, 50] -> 36.
     Monsters are scaled from the Tower's own floor table once per evaluation: the floor of level L (AF_POP.floorOf, the same link
     the stage uses). A pack that is fighting keeps the level it was roused at until it has calmed; idle packs follow L at once,
     keeping each body's HP fraction and statuses. Nothing heals and nothing is re-rolled on a swap.
   KILLS  kill(ix, gen) succeeds once per life: the slot must be alive and the body must be of the slot's current life. It marks
     the slot defeated, sets due = now + the slot's own refill (90 s + its fixed 0..24 s stagger: AF_DATA's refillS), writes the
     save branch and only then says af:pop:dead { tx, slot, id, sp, mon, part, hab, d, x, y, z, fl, gen, seq, due, L, t }
     (and af:kill, the same payload). tx = 'pk<slot>g<gen>': the transaction the economy pays from.
   RESPAWN  A defeated slot returns at its due time, unless: its pack is held or evacuating (the director), it would arrive in
     sight, within 15 m of the player, or inside a hitbox. Then it is tried again every 2 s, three to a pack at most, as a
     hidden approach (a body set down out of sight that walks home) where one exists. Nor while its pack is fighting, nor for 45 s after (C.AFTER). The due time stays what it was.
     A clock that went backwards (a save from another day's clock) cannot duplicate anything (a return is one transition of one
     record) and cannot strand a slot: a due time further away than one refill is brought back to one refill from now.
   SAVE   st.af.pop = { v, t (last clock seen), n (kills, the serial), L, g (the 880 generation counters, base 36, three
     characters each; '' while all are 0), s: [ix, due, hp, ...] flat triples of the slots that are defeated or hurt }.
   THE CROWD (v636 P2-crowd; the user: "increase the amount of monsters by 2.5x", "these long connection pathways ... put more monsters")
     Behind the survey's 880 slots and 144 territories stand those of AF_PACKS (30a3, laid by tools/forest/packs-make.js): more bodies for every
     territory (H.ixs lists a territory's slots: no longer one run), further packs in the districts, small ones along the 23 passages. A further pack
     shares the comings and goings of the nearest survey territory (H.par): the hunt director knows the 144 only. passagePacks() says where the
     passages' packs stand, for whoever lays traps and finds there. All twelve districts have bodies (C.PASS null); the great beasts keep to C.BEASTS.
     How many may strike at once is 30f2's (AF_SPECIES.CROWD.ATK), whatever the size of the crowd.
     Save: g holds the 880 as ever, h the further slots' generations, two characters each. */
const AF_POP = (() => {
  const D = AF_DATA, PK = typeof AF_PACKS !== 'undefined' ? AF_PACKS : { MORE: [], STAND: {}, PACKS: [] }, N0 = D.counts.slots, H0 = D.counts.sites, HOME = 0, FLEE = 2, AWAY = 3;
  const NS = N0 + PK.MORE.reduce((a, b) => a + b, 0) + PK.PACKS.reduce((a, q) => a + q[7], 0), NH = H0 + PK.PACKS.length;
  const C = {
    PASS: null,             // districts with bodies (null: all twelve)
    BEASTS: [1, 4, 5],      // districts the great beasts roam (30h asks; null: all)
    CALM: 0.75,             // a passage's pack is roused from this share of the usual distance: there is a breath between two
    NEAR: 15 * D.S,         // 15 m in tiles: no arrival this close to the player
    RETRY: 2000,            // ms between tries of a deferred arrival
    AFTER: 45000,           // ms of peace after a fight before the fallen of that pack come back: none returns in the middle of it (a big pack would refill as fast as it falls, for ever)
    GROUP: 3,               // arrivals a pack a try (small groups)
    POOL: 72,               // engine bodies at once: THE one number to turn if a crowd costs too much
    SHARE: [1, 1, 0.834, 0.612], SHARE_LOW: 0.612,   // of it by picture quality (09c GQ: High, Balanced, Performance, Performance 30; Auto steps by itself) and with fewer effects: 72, 72, 60, 44; 44
    LEASH: 18,              // tiles from its territory: further and a roused body gives up
  };
  /* ---- the level ---- */
  const top = () => (typeof DLV_MAX !== 'undefined' ? DLV_MAX : 200);
  function level(levels, lo, hi) {
    const a = (levels || []).map(v => Math.floor(+v || 0)).filter(v => v >= 1).sort((x, y) => x - y); lo = lo || 1; hi = hi || top();
    if (!a.length) return lo;
    const n = a.length, med2 = n % 2 ? 2 * a[(n - 1) / 2] : a[n / 2 - 1] + a[n / 2];   // twice the median, kept whole
    return Math.max(lo, Math.min(hi, Math.floor((7 * med2 + 6 * a[n - 1] + 10) / 20)));   // roundHalfUp(0.7 med + 0.3 max) in whole numbers
  }
  /* the Tower's own link between a level and a floor (20m riftFiend's rec(n) read the other way; 30k uses the same) */
  const floorOf = L => { const tt = typeof TOWER_TOP !== 'undefined' ? TOWER_TOP : 120, lv = top(); return Math.max(1, Math.min(tt, Math.round(L <= 100 ? L / 2 : 50 + (L - 100) * (tt - 50) / (lv - 100)))); };
  /* ---- the fixed tables ---- */
  let TB = null;
  function T() {
    if (TB) return TB;
    const slot = AF.slots().slice(), refillOf = ix => 90 + (ix * 37) % 25, off = (n, of, R) => { const a = n * 2.399963 + of, q = R * Math.sqrt((n + 0.6) / 6); return [+(Math.cos(a) * q).toFixed(3), +(Math.sin(a) * q).toFixed(3)]; };
    const habs = AF.sites().map((s, i) => { const h0 = s.hab, sp = PK.STAND[h0.ix] != null ? PK.STAND[h0.ix] : h0.sp, h = Object.assign({}, h0, { sp, slots: h0.slots.slice() }), ixs = h0.slots.map((_, n) => h0.s0 + n);
      for (let n = 0; n < (PK.MORE[i] || 0); n++) { const ix = slot.length, o = off(h.slots.length, i, 2.4); h.slots.push([o[0], o[1], refillOf(ix)]); slot.push({ ix, id: h.id + '-' + String(h.slots.length).padStart(2, '0'), d: s.d, hab: h, x: h.pack[0] + o[0], y: h.pack[1] + o[1], z: h.pack[2], refill: refillOf(ix) }); ixs.push(ix); }
      return { ix: h.ix, key: h.id, d: s.d, pad: h.pad, sp, s0: h.s0, ixs, n: ixs.length, x: h.pack[0], y: h.pack[1], z: h.pack[2], ox: h.ore[0], oy: h.ore[1], oz: h.ore[2], par: -1, p: -1, kids: [], h }; });
    { const seq = {}; PK.PACKS.forEach(([d, p, par, sp, x, y, z, k], j) => { const ix = H0 + j, t = p >= 0 ? D.passages[p].id + '-' : 'AF' + String(d).padStart(2, '0') + '-X', id = t + (seq[t] = (seq[t] || 0) + 1), h = { ix, id, sp, pad: par >= 0 ? habs[par].pad : '', pack: [x, y, z], ore: [x, y, z], slots: [] }, ixs = [];
        for (let n = 0; n < k; n++) { const i = slot.length, o = off(n, j, p >= 0 ? 1.9 : 2.4); h.slots.push([o[0], o[1], refillOf(i)]); slot.push({ ix: i, id: id + '-' + String(n + 1).padStart(2, '0'), d, hab: h, x: x + o[0], y: y + o[1], z, refill: refillOf(i) }); ixs.push(i); }
        habs.push({ ix, key: id, d, pad: h.pad, sp, s0: ixs[0], ixs, n: k, x, y, z, ox: x, oy: y, oz: z, par, p, kids: [], h }); if (par >= 0) habs[par].kids.push(ix); }); }
    const sh = new Uint16Array(NS), sn = new Uint8Array(NS), refill = new Float64Array(NS), sd = new Uint8Array(NS);
    for (const H of habs) H.ixs.forEach((ix, n) => { sh[ix] = H.ix; sn[ix] = n; refill[ix] = slot[ix].refill * 1000; sd[ix] = H.d; });
    return (TB = { habs, slot, sh, sn, refill, sd });
  }
  const b36 = (v, w) => { let s = Math.max(0, v | 0).toString(36); while (s.length < w) s = '0' + s; return s.slice(-w); };
  /* ---- the save branch ---- */
  const fresh = () => ({ v: 1, t: 0, n: 0, L: 0, g: '', h: '', s: [] });
  function clean(o) {
    const s = fresh(); if (!o || typeof o !== 'object') return s;
    const num = (v, lo, hi) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo);
    s.t = num(o.t, 0, 9e15); s.n = Math.floor(num(o.n, 0, 9e15)); s.L = Math.floor(num(o.L, 0, top()));
    if (typeof o.g === 'string' && o.g.length === N0 * 3 && /^[0-9a-z]*$/.test(o.g)) s.g = o.g;
    if (typeof o.h === 'string' && o.h.length % 2 === 0 && o.h.length <= 1e5 && /^[0-9a-z]+$/.test(o.h)) s.h = o.h.slice(0, (NS - N0) * 2).padEnd((NS - N0) * 2, '0');   /* (laid anew with other numbers: what fits is kept) */
    if (Array.isArray(o.s)) { const seen = new Set(); for (let i = 0; i + 2 < o.s.length; i += 3) { const ix = o.s[i], due = o.s[i + 1], hp = o.s[i + 2];
      if (!Number.isInteger(ix) || ix < 0 || ix >= NS || seen.has(ix) || typeof due !== 'number' || !isFinite(due) || due < 0 || typeof hp !== 'number' || !isFinite(hp)) continue;
      const h2 = Math.max(1, Math.min(1000, Math.round(hp))); if (!(due > 0) && h2 >= 1000) continue; seen.add(ix); s.s.push(ix, Math.floor(due), due > 0 ? 0 : h2); } }
    return s;
  }
  /* ---- the rules ---- */
  function create(o) {
    o = o || {};
    const S = clean(o.state), tb = T(), now = o.now || (() => AF.clock.now()), say = o.emit || ((n, p) => AF.emit(n, p)), hooks = o.hooks || {};
    const enabled = o.enabled || (d => !C.PASS || C.PASS.includes(d));
    const dead = new Uint8Array(NS), due = new Float64Array(NS), hp = new Uint16Array(NS).fill(1000), gen = new Uint16Array(NS), tryAt = new Float64Array(NS);
    const pst = new Uint8Array(NH), eng = new Uint8Array(NH), plv = new Uint8Array(NH), started = new Uint8Array(NH), leaveAt = new Float64Array(NH), rfx = new Float64Array(NH), rfy = new Float64Array(NH), by = new Array(NH).fill(''), since = new Float64Array(NH);
    const stats = { kills: 0, arrivals: 0, rejected: 0, mended: 0, deferred: { evac: 0, fight: 0, group: 0, sight: 0, near: 0, hitbox: 0, pool: 0, other: 0 }, lastReject: '' };
    let L = S.L || 0, list = [], nextAt = 0, dirty = false, hunt = o.hunt || null, fleeing = [];
    if (S.g) for (let i = 0; i < N0; i++) gen[i] = parseInt(S.g.substr(i * 3, 3), 36) || 0;
    if (S.h) for (let i = N0; i < NS; i++) gen[i] = parseInt(S.h.substr((i - N0) * 2, 2), 36) || 0;
    for (let i = 0; i + 2 < S.s.length; i += 3) { const ix = S.s[i]; if (S.s[i + 1] > 0) { dead[ix] = 1; due[ix] = S.s[i + 1]; hp[ix] = 0; list.push(ix); } else hp[ix] = S.s[i + 2]; }
    /* (a clock that ran backwards: no due time may be further away than the slot's own refill) */
    function mend(NOW) { for (const ix of list) if (due[ix] > NOW + tb.refill[ix]) { due[ix] = NOW + tb.refill[ix]; tryAt[ix] = 0; stats.mended++; dirty = true; } nextAt = 0; }
    mend(now());
    function flush() { if (!dirty) return; dirty = false; const s = []; let any = false, more = false;
      for (let ix = 0; ix < NS; ix++) { if (gen[ix]) { if (ix < N0) any = true; else more = true; } if (dead[ix]) s.push(ix, due[ix], 0); else if (hp[ix] < 1000) s.push(ix, 0, hp[ix]); }
      S.s = s; if (any) { let gs = ''; for (let ix = 0; ix < N0; ix++) gs += b36(gen[ix], 3); S.g = gs; } else S.g = ''; if (more) { let hs = ''; for (let ix = N0; ix < NS; ix++) hs += b36(gen[ix], 2); S.h = hs; } else S.h = ''; }
    const info = hab => tb.habs[hab];
    const aliveIn = hab => { const H = tb.habs[hab]; let n = 0; for (const ix of H.ixs) if (!dead[ix]) n++; return n; };
    const stateOf = hab => (pst[hab] === AWAY ? 'away' : pst[hab] === FLEE ? 'fleeing' : eng[hab] ? 'engaged' : 'home');
    /* ---- engaged / calm: the level snapshot ---- */
    function engage(hab) { if (pst[hab] !== HOME || eng[hab]) return false; eng[hab] = 1; plv[hab] = L; say('af:pack:aggro', { hab, key: info(hab).key, d: info(hab).d, L, t: now() }); return true; }
    function calm(hab, why) { if (!eng[hab]) return false; eng[hab] = 0; plv[hab] = 0; if (why !== 'evac') { const t = now() + C.AFTER; for (const ix of list) if (tb.sh[ix] === hab && tryAt[ix] < t) tryAt[ix] = t; } say('af:pack:calm', { hab, key: info(hab).key, d: info(hab).d, why: why || 'safe', t: now() }); return true; }
    const levelOf = hab => (eng[hab] && plv[hab] ? plv[hab] : L);
    function setLevel(v) { const L2 = Array.isArray(v) ? level(v) : Math.max(1, Math.min(top(), Math.floor(+v || 1))); if (L2 === L) return false; const was = L; L = S.L = L2; say('af:level', { L, was, t: now() }); return true; }
    /* ---- kills ---- */
    function kill(ix, g, at) {
      const no = why => { stats.rejected++; stats.lastReject = why; return null; };
      if (!Number.isInteger(ix) || ix < 0 || ix >= NS) return no('slot');
      if (dead[ix]) return no('dead'); if (g != null && g !== gen[ix]) return no('stale'); const hab = tb.sh[ix]; if (pst[hab] === AWAY) return no('away');
      const NOW = now(), H = info(hab), sp = D.species[H.sp], sl = tb.slot[ix]; if (NOW > S.t) S.t = NOW;
      dead[ix] = 1; hp[ix] = 0; due[ix] = NOW + tb.refill[ix]; tryAt[ix] = 0; list.push(ix); if (due[ix] < nextAt) nextAt = due[ix]; S.n++; stats.kills++; dirty = true; flush();
      const p = { tx: 'pk' + ix + 'g' + gen[ix], slot: ix, id: sl.id, sp: H.sp, mon: sp.mon, species: sp.id, part: sp.part, el: sp.el, hab, key: H.key, d: H.d, x: at && at.x != null ? at.x : sl.x, y: at && at.y != null ? at.y : sl.y, z: at && at.z != null ? at.z : sl.z, fl: (at && at.fl) | 0, gen: gen[ix], seq: S.n, due: due[ix], L: levelOf(hab), how: (at && at.how) || '', t: NOW };
      say('af:pop:dead', p); say('af:kill', p);
      return p.tx;
    }
    /* ---- respawns ---- */
    function arrive(ix, NOW) { const d0 = due[ix], hab = tb.sh[ix]; dead[ix] = 0; due[ix] = 0; tryAt[ix] = 0; hp[ix] = 1000; gen[ix] = (gen[ix] + 1) % (ix < N0 ? 46656 : 1296); const i = list.indexOf(ix); if (i >= 0) list.splice(i, 1); stats.arrivals++; dirty = true; flush();
      say('af:pop:arrive', { slot: ix, id: tb.slot[ix].id, hab, d: tb.sd[ix], sp: info(hab).sp, due: d0, late: NOW - d0, gen: gen[ix], t: NOW }); if (hooks.arrived) hooks.arrived(ix); }
    const heldSlot = ix => pst[tb.sh[ix]] !== HOME || !!(hunt && hunt.heldSlot && hunt.heldSlot(tb.habs[tb.sh[ix]].par >= 0 ? tb.habs[tb.habs[tb.sh[ix]].par].s0 : ix < N0 ? ix : tb.sh[ix] < H0 ? tb.habs[tb.sh[ix]].s0 : -1));
    function tick() {
      const NOW = now(); if (NOW < S.t - 1) mend(NOW); S.t = NOW; let n = 0;
      if (fleeing.length) for (let i = fleeing.length - 1; i >= 0; i--) { const hab = fleeing[i]; if (pst[hab] !== FLEE) { fleeing.splice(i, 1); continue; } if (NOW < leaveAt[hab]) continue;
        if (!started[hab]) { started[hab] = 1; if (hooks.flee) hooks.flee(hab); } if (!(hooks.bodies && hooks.bodies(hab) > 0)) { fleeing.splice(i, 1); away(hab, !hooks.bodies); } }
      if (NOW < nextAt || !list.length) { if (dirty) flush(); return 0; }
      let next = Infinity; const grp = new Map();
      for (const ix of list.slice()) { const at = Math.max(due[ix], tryAt[ix]); if (at > NOW) { if (at < next) next = at; continue; }
        const hab = tb.sh[ix]; let why = null;
        if (heldSlot(ix)) why = 'evac'; else if (eng[hab]) why = 'fight'; else if ((grp.get(hab) || 0) >= C.GROUP) why = 'group'; else if (hooks.gate) why = hooks.gate(ix, NOW) || null;
        if (why) { tryAt[ix] = NOW + C.RETRY; stats.deferred[why in stats.deferred ? why : 'other']++; if (tryAt[ix] < next) next = tryAt[ix]; continue; }
        grp.set(hab, (grp.get(hab) || 0) + 1); arrive(ix, NOW); n++; }
      nextAt = next; if (dirty) flush(); return n;
    }
    /* ---- the director's holds ---- */
    function away(hab, hidden) { if (pst[hab] !== FLEE) return; pst[hab] = AWAY; say('af:evac:done', { hab, key: info(hab).key, d: info(hab).d, hidden: !!hidden, refuge: [rfx[hab], rfy[hab]], t: now() }); }
    function hold(p) { hold1(p); if (p && Number.isInteger(p.hab) && p.hab >= 0 && p.hab < H0) tb.habs[p.hab].kids.forEach((k, i) => hold1(Object.assign({}, p, { hab: k, delay: Math.max(0, p.delay | 0) + 150 * (i + 1) }))); }   /* (the packs that share this territory's comings and goings) */
    function hold1(p) {
      if (!p || !Number.isInteger(p.hab) || p.hab < 0 || p.hab >= NH) return; const hab = p.hab, NOW = now();
      if (p.on) { if (p.by) by[hab] = String(p.by); if (p.refuge) { rfx[hab] = +p.refuge[0] || 0; rfy[hab] = +p.refuge[1] || 0; } if (pst[hab] !== HOME) return;
        calm(hab, 'evac'); pst[hab] = FLEE; started[hab] = 0; since[hab] = NOW; leaveAt[hab] = (typeof p.t === 'number' ? Math.max(p.t, NOW) : NOW) + Math.max(0, p.delay | 0); fleeing.push(hab);
        say('af:evac:start', { hab, key: info(hab).key, d: info(hab).d, by: by[hab], delay: p.delay | 0, at: leaveAt[hab], refuge: [rfx[hab], rfy[hab]], t: NOW }); }
      else { if (pst[hab] === HOME) return; const was = pst[hab]; pst[hab] = HOME; by[hab] = ''; started[hab] = 0; for (const ix of list) if (tb.sh[ix] === hab) tryAt[ix] = 0; nextAt = 0;
        say('af:evac:back', { hab, key: info(hab).key, d: info(hab).d, hidden: was === AWAY, t: NOW }); if (hooks.back) hooks.back(hab); }
    }
    /* (a load: the packs the director's saved state holds away are away, with no flight to show) */
    function restore(h) { if (h !== undefined) hunt = h; if (!hunt || !hunt.holds) return 0; let n = 0; for (const q of hunt.holds()) for (const h of [q.hab].concat(tb.habs[q.hab].kids)) { if (pst[h] === AWAY) continue; pst[h] = AWAY; eng[h] = 0; by[h] = (q.by && q.by[0]) || ''; if (q.refuge) { rfx[h] = q.refuge[0]; rfy[h] = q.refuge[1]; } n++; } return n; }
    function gone(hab) { if (pst[hab] === FLEE && started[hab]) { const i = fleeing.indexOf(hab); if (i >= 0) fleeing.splice(i, 1); away(hab, false); return true; } return false; }
    function hurt(ix, frac) { if (dead[ix]) return; const v = Math.max(1, Math.min(1000, Math.round(frac * 1000))); if (v !== hp[ix]) { hp[ix] = v; dirty = true; } }
    /* ---- what the others read ---- */
    function census() { const here = new Array(D.counts.districts + 1).fill(0); let aw = 0, al = 0; for (let ix = 0; ix < NS; ix++) { if (pst[tb.sh[ix]] === AWAY) aw++; else here[tb.sd[ix]]++; if (!dead[ix]) al++; } return { here, away: aw, alive: al, dead: NS - al, total: aw + here.reduce((a, b) => a + b, 0) }; }
    function pack(hab) { const H = tb.habs[hab]; if (!H) return null; let nd = 0, nx = 0; for (const ix of H.ixs) { if (dead[ix]) { nd++; if (!nx || due[ix] < nx) nx = due[ix]; } }
      const aw = pst[hab] !== HOME; return { hab, id: H.key, d: H.d, pad: H.pad, sp: H.sp, mon: D.species[H.sp].mon, part: D.species[H.sp].part, state: stateOf(hab), x: aw && pst[hab] === AWAY ? rfx[hab] : H.x, y: aw && pst[hab] === AWAY ? rfy[hab] : H.y, z: H.z, home: [H.x, H.y], n: H.n, alive: H.n - nd, dead: nd, nextDue: nx, refuge: aw ? [rfx[hab], rfy[hab]] : null, by: by[hab] || null, level: levelOf(hab), live: enabled(H.d), passage: H.p >= 0 ? D.passages[H.p].id : null }; }
    const packs = () => tb.habs.map(H => pack(H.ix));
    function where(sp) { const out = []; for (const H of tb.habs) if (H.sp === sp && pst[H.ix] === HOME && enabled(H.d) && !out.includes(H.d) && aliveIn(H.ix) > 0) out.push(H.d); return out; }
    /* the packs that are not where the map says they live, and where their kind can still be found */
    function displaced() { const out = []; for (const H of tb.habs) if (pst[H.ix] !== HOME) out.push({ hab: H.ix, id: H.key, d: H.d, pad: H.pad, sp: H.sp, state: stateOf(H.ix), refuge: [rfx[H.ix], rfy[H.ix]], by: by[H.ix] || null, since: since[H.ix], alive: aliveIn(H.ix), found: where(H.sp) }); return out; }
    const slot = ix => (ix >= 0 && ix < NS ? { ix, id: tb.slot[ix].id, hab: tb.sh[ix], d: tb.sd[ix], state: dead[ix] ? 'dead' : pst[tb.sh[ix]] === AWAY ? 'away' : 'alive', dueAt: due[ix], hp: hp[ix] / 1000, gen: gen[ix], refill: tb.refill[ix] } : null);
    return { C, state: () => S, tick, flush, kill, hold, restore, gone, hurt, engage, calm, levelOf, setLevel, level: () => L, census, pack, packs, where, displaced, slot, stats, enabled,
      bind(x) { if (x && x.hunt !== undefined) hunt = x.hunt; if (x && x.hooks) Object.assign(hooks, x.hooks); },
      isDead: ix => !!dead[ix], genOf: ix => gen[ix], hpOf: ix => hp[ix] / 1000, pst: hab => pst[hab], engaged: hab => !!eng[hab], aliveIn, deadList: () => list.slice(), nextAt: () => nextAt,
      _arr: { dead, due, hp, gen, tryAt, pst, eng, plv } };
  }
  /* the packs along the passages, for whoever lays traps and finds there: [{ id, passage, x, y, z, r (tiles: they keep within it at home), sp, n }] */
  const passagePacks = () => T().habs.filter(H => H.p >= 0).map(H => ({ id: H.key, passage: D.passages[H.p].id, d: H.d, x: H.x, y: H.y, z: H.z, r: 4, sp: H.sp, n: H.n }));
  return { C, T, NS, NH, N0, level, floorOf, fresh, clean, create, passagePacks, HOME, FLEE, AWAY };
})();

/* the pop branch of st.af */
AF.save.reg('pop', { init: () => AF_POP.fresh(), clean: o => AF_POP.clean(o) });

/* ---------- the module: bodies ----------
   Only a pack whose territory's sector is live (the view and a sector round it) has engine bodies, at most C.POOL at once:
   the nearest packs first; under an evacuation the furthest fleeing bodies become records first. A body is an engine monster
   (spawnMon) with m.af = { kind: 'mon', slot, hab, gen, n, role, ... }; given back, its HP fraction goes to its record.
   One group path a pack: its anchor walks an authored patrol triangle round the pack centre as a function of the forest clock
   (so a hidden pack has advanced by timestamp when it is seen again, for nothing); every member's place is the anchor plus its
   own offset, by role: sentry (apart, head up), feeding, drinking (at the water's edge where there is water), resting (lying,
   at the pack centre). The species' habits come from AF_SPECIES (30f2). Local avoidance keeps members apart.
   A body on screen is exact (every frame); a body off screen thinks at about 6 Hz; a pack with no body does not think at all.
   Only a body can hurt the pet, and a body that is given back takes its tells and shots with it. ---------- */
AF.mod('pop', (X, made) => {
  const C = AF_POP.C, tb = AF_POP.T(), D = AF_DATA, NS = AF_POP.NS, NH = AF_POP.NH, HOME = AF_POP.HOME, FLEE = AF_POP.FLEE;
  const W = made.world || null, me = X && X.me, g = X && X.g, hyp = Math.hypot;
  const sv = (X && X.st) || (typeof st !== 'undefined' ? st : null), br = sv && sv.af;
  const SP = () => (typeof AF_SPECIES !== 'undefined' ? AF_SPECIES : null);
  const body = new Array(NS).fill(null), LIST = [] /* the bodies there are */, POOL = () => { let k = sv && sv.lowFx ? C.SHARE_LOW : 1; if (typeof GQ !== 'undefined') try { k = Math.min(k, C.SHARE[GQ.level()] || 1); } catch (e) {} return Math.round(C.POOL * k); }, nb = new Uint8Array(NH), packs = new Map(), want = new Set(), bySector = new Map();
  const stats = { spawned: 0, retired: 0, hidden: 0, rouse: 0, calm: 0, peak: 0, idleMs: 0, slowMs: 0, slowN: 0, idleN: 0, fleeStuck: 0 };
  let nBodies = 0, hunt = null, lvT = 0, started = false, FK = null;
  const core = AF_POP.create({ state: br && br.pop, hooks: { gate, arrived, flee: fleeStart, bodies: hab => nb[hab], back } });
  if (br) br.pop = core.state();   // the live state is the save branch (st.af is saved by reference)
  /* ---- the view ---- */
  const view = () => { const Tz = X.TS() * (g.zoom || 1); return { hw: X.W() / 2 / Tz, hh: X.H() / 2 / Tz }; };
  let VW = { hw: 9, hh: 12 };
  const inView = (x, y, mg) => Math.abs(x - X.cam.x) < VW.hw + mg && Math.abs(y - X.cam.y) < VW.hh + mg;
  const inHitbox = (x, y) => { const zs = X.zones; for (let i = 0; i < zs.length; i++) { const z = zs[i], r = z.r || z.len || 0; if (r && hyp(x - z.x, y - z.y) < r + 0.5) return true; } const es = X.eshots; for (let i = 0; i < es.length; i++) if (hyp(x - es[i].x, y - es[i].y) < 1) return true; return false; };
  /* ---- stats by level: the Tower's floor table, read once a level ---- */
  const KL = new Map();
  function kOf(L) { let k = KL.get(L); if (k) return k; const F = X.F, fd = typeof floorDef === 'function' ? floorDef(AF_POP.floorOf(L)) : F;
    k = { hp: (fd.hpMul * fd.monHp) / (F.hpMul * F.monHp), dmg: (fd.dmgMul * fd.monDmg) / (F.dmgMul * F.monDmg), xp: (1 + 0.15 * fd.k) / (1 + 0.15 * F.k), n: fd.n }; KL.set(L, k); return k; }
  /* a body's numbers at a level: from what the engine gave it at the stage's own floor, never from what it has now */
  function scale(m, L) { const b = m.af, k = kOf(L), f = m.maxhp > 0 ? Math.max(0, Math.min(1, m.hp / m.maxhp)) : 1; m.maxhp = b.b0.hp * k.hp; m.hp = m.maxhp * f; m.dmg = b.b0.dmg * k.dmg; m.xp = b.b0.xp * k.xp; b.L = L; }
  /* ---- a pack in play ---- */
  function tri(H) { const R0 = 2.6 + (H.ix % 3) * 0.5, a0 = H.ix * 2.399963, pts = [];
    for (let k = 0; k < 3; k++) { const a = a0 + k * 2.0944; let p = null; for (let R = R0; R >= 0.5 && !p; R -= 0.5) { const x = H.x + Math.cos(a) * R, y = H.y + Math.sin(a) * R; if (!W || (W.canStand(x, y, 0, 0.45) && Math.abs((W.h(x, y, 0) || 0) - H.z) <= 2)) p = [x, y]; } pts.push(p || [H.x, H.y]); }
    /* (a walkway two tiles wide: the corners its angles miss are taken along it, each apart from the others) */
    for (let k = 0; k < 3 && W; k++) if (pts.some((q, i) => i !== k && hyp(q[0] - pts[k][0], q[1] - pts[k][1]) <= 1.2)) pts[k] = ground(H, a0 + k * 2.0944, R0 + 0.8, 2, (x, y) => pts.every((q, i) => i === k || hyp(q[0] - x, q[1] - y) > 1.2)) || pts[k];
    return pts; }
  /* ground of the pack's own to stand on, the furthest within R first, the nearest to angle a; null when there is none */
  function ground(H, a, R, up, ok) { for (let r = R; r >= 1.3; r -= 0.4) for (let j = 0; j < 24; j++) { const q = a + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.2618, x = H.x + Math.cos(q) * r, y = H.y + Math.sin(q) * r; if (W.canStand(x, y, 0, 0.45) && Math.abs((W.h(x, y, 0) || 0) - H.z) <= up && W.los({ x: H.x, y: H.y, afq: Math.round(H.z * 4), fl: 0, afx: H.x, afy: H.y }, { x, y, afq: Math.round((W.h(x, y, 0) || 0) * 4), fl: 0, afx: x, afy: y }) && ok(x, y)) return [x, y]; } return null; }
  function mk(hab) { let P = packs.get(hab); if (P) return P; const H = tb.habs[hab], t = tri(H), legs = [], sp = SP() && SP().of(H.sp);
    let cyc = 0; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], len = hyp(b[0] - a[0], b[1] - a[1]), walk = len / 0.55, dwell = 9 + (hab * 7 + k * 3) % 8; legs.push({ a, b, t0: cyc, walk, dwell }); cyc += walk + dwell; }
    P = { hab, H, tri: t, legs, cyc, ax: H.x, ay: H.y, moving: false, sleepy: false, calmT: 0, fleeTo: null, from: null, lane: null, fleeT: 0, water: null, beds: null, fish: null, sp, seen: false };
    if (W && sp && sp.habit) {   /* the places its habit needs: the water's edge, the mushroom beds */
      const z = AF.district(H.d);
      if (z.water) { let bd = 12; for (const q of z.water) { const dd = hyp(q[0] - H.x, q[1] - H.y); if (dd < bd) { bd = dd; P.water = edge(q[0], q[1], H); } } }
      if (!P.water && (sp.habit === 'fish' || sp.habit === 'graze')) P.water = shore(H, sp.habit === 'fish' ? 13 : 9);
      if (sp.habit === 'forage') { P.beds = []; z.gather.forEach((q, i) => { if (q.type !== 'mushroom') return; const G = W.gather().find(r => r.id === q.id); if (G && hyp(G.x - H.x, G.y - H.y) < 16 && Math.abs((W.h(G.x, G.y, 0) || 0) - H.z) <= 3) P.beds.push([G.x, G.y]); });
        /* (the survey's mushroom patches are few: a pack with none in reach has two small beds of its own, fixed, on its own ground) */
        if (!P.beds.length) for (let k = 0; k < 2; k++) for (let R = 4.6; R >= 2; R -= 0.6) { const a = H.ix * 1.7 + 0.9 + k * 2.6, x = H.x + Math.cos(a) * R, y = H.y + Math.sin(a) * R; if (W.canStand(x, y, 0, 0.5) && Math.abs((W.h(x, y, 0) || 0) - H.z) <= 1.5 && hyp(x - H.ox, y - H.oy) > 2) { P.beds.push([x, y]); (P.ownBeds = P.ownBeds || []).push([x, y]); break; } }
        if (!P.beds.length) { const q = ground(H, H.ix * 1.7, 5, 2, () => true); if (q) { P.beds.push(q); P.ownBeds = [q]; } } }
    }
    packs.set(hab, P); return P; }
  /* the nearest water of the baked ground (kind 7) with standable ground beside it at the pack's height, walked out to in a
     straight line from the pack (so it can be reached): the bank, or null */
  function shore(H, R) { for (let r = 2; r <= R; r += 0.5) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832 + H.ix, ca = Math.cos(a), sa = Math.sin(a); if (W.kind(H.x + ca * r, H.y + sa * r) !== 7) continue;
      let q = null, z = H.z; for (let d = 0.5; d < r; d += 0.5) { const x = H.x + ca * d, y = H.y + sa * d, h = W.h(x, y, 0); if (h == null || Math.abs(h - z) > 1) break; z = h; if (Math.abs(h - H.z) <= 2 && W.canStand(x, y, 0, 0.45)) q = [x, y, d]; } if (q && r - q[2] < 1.6) return [q[0], q[1]]; } return null; }
  /* the walkable spot nearest a water point, on the pack's side */
  function edge(wx, wy, H) { const dx = H.x - wx, dy = H.y - wy, d = hyp(dx, dy) || 1; for (let r = 0; r <= Math.min(d, 9); r += 0.5) { const x = wx + dx / d * r, y = wy + dy / d * r; if (W.canStand(x, y, 0, 0.45) && Math.abs((W.h(x, y, 0) || 0) - H.z) <= 2) return [x, y]; } return null; }
  /* where the pack's anchor is on its triangle at a clock time (ms): a walk along a side, then a stay at the corner */
  function anchor(P, ms) { if (!(P.cyc > 0)) { P.ax = P.H.x; P.ay = P.H.y; P.moving = false; return; } let u = (ms / 1000 + P.hab * 13.7) % P.cyc;
    for (const l of P.legs) { if (u < l.t0 + l.walk) { const f = l.walk > 0 ? (u - l.t0) / l.walk : 1; P.ax = l.a[0] + (l.b[0] - l.a[0]) * f; P.ay = l.a[1] + (l.b[1] - l.a[1]) * f; P.moving = true; return; } if (u < l.t0 + l.walk + l.dwell) { P.ax = l.b[0]; P.ay = l.b[1]; P.moving = false; return; } }
    P.ax = P.tri[0][0]; P.ay = P.tri[0][1]; P.moving = false; }
  /* a member's role and its place: [x, y, mode, facing] */
  function roleOf(P, n) { const sp = P.sp; let N = P.H.n; if (sp && sp.role) { const r = sp.role(n, N); if (r) return r; } if (sp && sp.calf) { let k = 0; for (let i = 0; i < P.H.n; i++) if (sp.calf(i, P.H.n)) k++; N -= k; }   /* (the calves are not among the adults' roles) */
    return n === 0 ? 'sentry' : n === N - 1 ? 'rest' : n === 2 && P.water ? 'drink' : 'feed'; }
  const OUT = [0, 0, '', 0];
  /* (AF-int) nobody grazes, drinks or rests within 4 m of a Traverse socket (the survey puts some home slots a metre or two from
     one: 01 F, 01 L, 04 H, 05 H): the place is moved straight out to that distance, the slot's own data left as it is */
  const OFF = 4.6 * D.S;
  function socks(P) { if (P.socks) return P.socks; P.socks = []; for (const d of AF.devices()) if (d.d === P.H.d) for (const e of d.ends) if (hyp(e.x - P.H.x, e.y - P.H.y) < 16) P.socks.push(e); return P.socks; }
  function place(P, b) { const o = place0(P, b); for (const e of socks(P)) { const dx = o[0] - e.x, dy = o[1] - e.y, d = hyp(dx, dy); if (d >= OFF) continue; const a = d > 0.05 ? Math.atan2(dy, dx) : b.n * 2.4;
      for (let k = 0; k < 9; k++) { const q = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.7, x = e.x + Math.cos(q) * OFF, y = e.y + Math.sin(q) * OFF; if (!W || W.canStand(x, y, 0, 0.45)) { o[0] = x; o[1] = y; break; } } } return o; }
  function place0(P, b) { const H = P.H, s = H.h.slots[b.n], dx = s[0], dy = s[1], dl = hyp(dx, dy) || 1; let x, y, mode = b.role, fa = 0;
    if (P.sp && P.sp.place && P.sp.place(P, b, OUT, { H, dx, dy, dl, t: AF.clock.now() })) return OUT;
    if (b.role === 'sentry') { x = P.ax + dx / dl * (dl + 2.2); y = P.ay + dy / dl * (dl + 2.2); fa = Math.atan2(dy, dx); }
    else if (b.role === 'rest') { x = H.x + dx * 0.5; y = H.y + dy * 0.5; }
    else if (b.role === 'drink' && P.water) { x = P.water[0] + dy / dl * 0.4; y = P.water[1] - dx / dl * 0.4; fa = Math.atan2(P.water[1] - H.y, P.water[0] - H.x); }
    else { x = P.ax + dx; y = P.ay + dy; mode = 'feed'; fa = Math.atan2(-dy, -dx); }
    OUT[0] = x; OUT[1] = y; OUT[2] = mode; OUT[3] = fa; return OUT; }
  /* ---- bodies ---- */
  const canBody = H => core.enabled(H.d) && !!(SP() && SP().of(H.sp)) && typeof MON !== 'undefined' && !!MON[D.species[H.sp].mon] && !!W;
  function spawn(ix, at) {
    if (body[ix] || core.isDead(ix) || LIST.length >= POOL() /* (30t4: the beasts of a challenge count too) */) return null; const hab = tb.sh[ix], H = tb.habs[hab]; if (!canBody(H) || core.pst(hab) !== HOME || (QZ && hushed(H.x, H.y, 3))) return null;
    const P = mk(hab), n = tb.sn[ix], spc = P.sp, b = { kind: 'mon', slot: ix, hab, gen: core.genOf(ix), n, role: '', fl: 0, acc: Math.random() * 0.16, vis: false, tx: 0, ty: 0, fa: 0, sep: [0, 0], sepT: 0, rouseT: Math.random() * 0.2, crumbs: [], ret: false, flee: null, stuck: 0, lost: 0, calf: !!(spc.calf && spc.calf(n, H.n)), b0: null, L: 0, done: false, lastHp: -1 };
    b.role = b.calf ? 'calf' : roleOf(P, n);
    let x, y; if (at) { x = at[0]; y = at[1]; } else { const q = place(P, b); x = q[0]; y = q[1]; }
    const p = W.safe(x, y, 0, 2.5) || W.safe(H.x, H.y, 0, 3); if (!p) return null;
    const m = X.spawnMon(D.species[H.sp].mon, p.x, p.y, { af: b, pack: 5000 + (spc.packOf ? spc.packOf(hab, n) : hab * 8), aggro: false, mode: '' });
    if (!m) return null;
    W.place(m, m.x, m.y, H.z); b.fl = m.fl | 0; if (b.calf) { m.r *= 0.72; m.hp *= 0.5; m.maxhp = m.hp; m.xp *= 0.5; m.atkCd = 1e9; }
    b.b0 = { hp: m.maxhp, dmg: m.dmg, xp: m.xp }; m.maxhp = b.b0.hp; m.hp = m.maxhp * core.hpOf(ix); scale(m, core.levelOf(hab));
    if (spc.born) spc.born(m, b, P);
    body[ix] = m; LIST.push(m); nb[hab]++; nBodies++; stats.spawned++; if (nBodies > stats.peak) stats.peak = nBodies; return m;
  }
  /* (30t3) A CHALLENGE IS ON: the ground round x, y (r tiles) is quiet: whoever of the wild stands in it, or is roused, slips away and keeps off until quiet(null); its record keeps its health */
  let QZ = null; const hushed = (x, y, m) => hyp(x - QZ.x, y - QZ.y) < QZ.r + m;
  function quiet(z) { QZ = z || null; if (!QZ) return 0; let n = 0; for (const m of LIST.slice()) { if (m.af.trial || m.dead) continue; const H = tb.habs[m.af.hab]; if (m.aggro || hushed(m.x, m.y, 2.5) || hushed(H.x, H.y, 3)) { if (inView(m.x, m.y, 1)) X.part({ kind: 'smoke', x: m.x, y: m.y - 0.2, vx: 0, vy: -0.7, life: 0.6, max: 0.6, size: 0.5, color: 'rgba(214,226,200,' }); retire(m, 'quiet'); n++; } } return n; }
  /* a body's own things in the world: its tells, its shots. Gone with it: an enemy that is not there cannot hit */
  function strip(m) { const zs = X.zones; for (let i = zs.length - 1; i >= 0; i--) if (zs[i].src === m && zs[i].own === 'enemy') zs.splice(i, 1); const es = X.eshots; for (let i = es.length - 1; i >= 0; i--) if (es[i].src === m) es.splice(i, 1);
    m.state = 'move'; m.st = 0; m.afAtk = null; m.mode = ''; m.sk = null; }
  const unlist = m => { const i = LIST.indexOf(m); if (i >= 0) LIST.splice(i, 1); };
  /* give a body back: its record keeps its HP fraction; the engine drops it from its list on the next frame */
  function retire(m, why) { const b = m.af; if (!b || b.done) return; b.done = true; if (b.trial) { strip(m); unlist(m); m.afGone = true; m.dead = true; m.aggro = false; return; } /* (30t4) */ strip(m); if (!m.dead && m.maxhp > 0) core.hurt(b.slot, m.hp / m.maxhp); m.afGone = true; m.dead = true; m.aggro = false;
    if (body[b.slot] === m) { body[b.slot] = null; unlist(m); nb[b.hab]--; nBodies--; } stats.retired++; if (why === 'hidden') stats.hidden++; }
  const bodiesOf = hab => { const H = tb.habs[hab], out = []; for (const ix of H.ixs) { const m = body[ix]; if (m) out.push(m); } return out; };
  /* ---- arrivals: a defeated slot comes back (the rules ask this gate; null = it may) ---- */
  const approach = new Map();
  /* a place out of sight to set a returning body down: standable, at the pack's height, not near the player, not in a hitbox;
     the nearest such to its home, one it can see its home from if there is one */
  function hiddenSpot(H, x, y) {
    let best = null, bd = 1e9; const home = { x, y, afq: Math.round(H.z * 4), fl: 0, afx: x, afy: y };
    for (let r = 5; r <= 15 && !best; r += 2.5) for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.2832 + H.ix, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, hz = W.h(px, py, 0);
      if (hz == null || Math.abs(hz - H.z) > 2 || inView(px, py, 1.5) || hyp(px - me.x, py - me.y) < C.NEAR + 1 || !W.canStand(px, py, 0, 0.45) || inHitbox(px, py)) continue;
      const dd = r + (W.los({ x: px, y: py, afq: Math.round(hz * 4), fl: 0, afx: px, afy: py }, home) ? 0 : 6);
      if (dd < bd) { bd = dd; best = [px, py]; }
    }
    return best;
  }
  function gate(ix) {
    const hab = tb.sh[ix], H = tb.habs[hab]; approach.delete(ix);
    if (!started || !canBody(H) || !W || W.level(W.sectorOf(H.x, H.y)) !== 'live') return null;   // nothing near to see it: it simply is home again
    if (nBodies >= POOL()) return 'pool';
    /* (a member's place is within six tiles of its slot: the margins make the test hold for wherever it will stand) */
    const sl = tb.slot[ix], near = hyp(sl.x - me.x, sl.y - me.y) < C.NEAR + 6, sight = inView(sl.x, sl.y, 6), box = inHitbox(sl.x, sl.y);
    if (!near && !sight && !box) return null;
    const p = hiddenSpot(H, sl.x, sl.y); if (p) { approach.set(ix, p); return null; }
    return sight ? 'sight' : near ? 'near' : 'hitbox';
  }
  function arrived(ix) { const hab = tb.sh[ix]; if (!started || !packs.has(hab) || !want.has(hab)) return; const p = approach.get(ix) || null; approach.delete(ix); spawn(ix, p); }
  /* ---- evacuation: the director's word, carried out by the bodies ---- */
  const LANES = new Map(), GR = AF.graph();
  /* the pad to run to from pad v: along a walk link, the neighbour furthest from the entrant, never the arena, never back */
  function nextPad(v, fx, fy, not) { let best = -1, bd = -1; for (const e of GR.adj[v]) { if (e.kind !== 'walk') continue; const u = e.a === v ? e.b : e.a; if (u === not || (u & 15) === 12) continue; const q = GR.nodes[u], dq = hyp(q.x - fx, q.y - fy); if (dq > bd) { bd = dq; best = u; } } return best; }
  function fleeStart(hab) { const P = packs.get(hab), ms = bodiesOf(hab); if (!ms.length) return; const H = tb.habs[hab], ln = LANES.get(H.par >= 0 ? H.par : hab) || {}, M = AF.pad(H.d, 'M'), from = ln.from || { x: M.x, y: M.y };
    const a = AF.pad(H.d, H.pad || 'M').ix, lp = ln.lane ? AF.pad(H.d, ln.lane) : null, b = lp ? lp.ix : nextPad(a, from.x, from.y, -1);
    for (const m of ms) { m.aggro = false; strip(m); m.af.ret = false; m.af.crumbs.length = 0; m.af.flee = { a, b, fx: from.x, fy: from.y, t: 0, still: 0, alt: 0 }; m.mode = 'run'; }
    if (P) P.fleeT = 0; }
  /* the visible flight: down the exit lane (the walk link's own line, pad to pad, and on to the next), away from the entrant,
     until it is out of sight; only then is it in its refuge. A body that cannot get on tries round; it is never hidden in view */
  function fleeStep(m, b, P, dt) { const f = b.flee; f.t += dt;
    if (!b.vis) { retire(m, 'hidden'); return; }
    let dx, dy;
    if (f.b >= 0 && !f.alt) { const A = GR.nodes[f.a], B = GR.nodes[f.b], lx = B.x - A.x, ly = B.y - A.y, l2 = lx * lx + ly * ly || 1, s = Math.max(0, Math.min(1, ((m.x - A.x) * lx + (m.y - A.y) * ly) / l2)), s2 = Math.min(1, s + 4 / Math.sqrt(l2));
      if (s > 0.97) { const nx = nextPad(f.b, f.fx, f.fy, f.a); f.a = f.b; f.b = nx; }
      dx = A.x + lx * s2 - m.x; dy = A.y + ly * s2 - m.y; }
    else { dx = m.x - f.fx; dy = m.y - f.fy; if (f.alt) { const a = Math.atan2(dy, dx) + (f.alt % 2 ? 1 : -1) * 0.8 * Math.ceil(f.alt / 2); dx = Math.cos(a); dy = Math.sin(a); f.altT = (f.altT || 0) + dt; if (f.altT > 0.8) { f.altT = 0; if (f.b >= 0) f.alt = 0; } } }
    const dl = hyp(dx, dy) || 1, v = Math.max(m.spd * 1.7, 4.4) * dt, ox = m.x, oy = m.y; X.moveEnt(m, dx / dl * v, dy / dl * v); const mv = hyp(m.x - ox, m.y - oy); m.face = dx >= 0 ? 1 : -1; m.mode = 'run'; m.moved = mv > 0.001;
    if (mv < v * 0.35) { f.still += dt; if (f.still > 0.35) { f.still = 0; f.alt = Math.min(8, f.alt + 1); f.altT = 0; stats.fleeStuck++; } } else f.still = 0; }
  function back(hab) { const P = packs.get(hab); if (P) { P.fleeT = 0; for (const m of bodiesOf(hab)) if (m.af.flee) { m.af.flee = null; m.mode = ''; } } }
  /* ---- the engine's question for a body that is not roused (H6): every frame ---- */
  function idle(m, dt, d) {
    const b = m.af; if (!b || b.kind !== 'mon' || b.done) return; const P = packs.get(b.hab); if (!P) return;
    b.vis = inView(m.x, m.y, 1.2);
    if (!b.vis) { b.acc += dt; if (b.acc < 0.16) return; dt = b.acc; b.acc = 0; }
    stats.idleN++;
    if (b.flee) { fleeStep(m, b, P, dt); return; }
    if (m.freeze > 0 || m.stun > 0) return;
    let tx = b.tx, ty = b.ty, spd = m.spd * 0.45, mode = b.mode0 || '';
    if (b.ret) { const c = b.crumbs; if (!c.length) { b.ret = false; } else { tx = c[c.length - 2]; ty = c[c.length - 1]; spd = m.spd * 0.9; mode = 'walk'; if (hyp(tx - m.x, ty - m.y) < 0.6) { c.length -= 2; } } }
    const dx = tx - m.x + b.sep[0], dy = ty - m.y + b.sep[1], dl = hyp(dx, dy);
    if (dl > 0.35) { const v = Math.min(dl, (P.moving || b.ret || dl > 2 ? spd * (dl > 4 ? 1.8 : 1) : spd * 0.7) * dt), ox = m.x, oy = m.y; const hit = X.moveEnt(m, dx / dl * v, dy / dl * v); m.moved = hyp(m.x - ox, m.y - oy) > 0.001; if (Math.abs(dx) > 0.15) m.face = dx >= 0 ? 1 : -1; m.mode = P.sp && P.sp.walkMode ? P.sp.walkMode(m, b) : 'walk';
      /* a cliff or a wall in the way: it turns back (it does not jump down), and a way home that is lost is given up out of sight */
      if (hit && !m.moved) { b.stuck += dt; if (b.stuck > 2.5) { b.stuck = 0; if (b.ret) { if (b.crumbs.length) b.crumbs.length -= 2; else b.ret = false; } if (!b.vis && !inView(tx, ty, 1.5)) { const p = W.safe(tx, ty, 0, 1.5); if (p) W.place(m, p.x, p.y, P.H.z); } } } else b.stuck = 0; }
    else { m.moved = false; m.mode = mode; if (b.fa != null && !b.ret) m.face = Math.cos(b.fa) >= 0 ? 1 : -1; }
    if (b.calf) m.mode = 'k' + m.mode;
    if (P.sp && P.sp.idle) P.sp.idle(m, b, P, dt);
    /* rousing: by the species' own rule, never from an evacuating pack, never by a body out of sight */
    b.rouseT -= dt; if (b.rouseT <= 0) { b.rouseT = 0.2; if (b.vis && !QZ && !me.dead && !me.ride && core.pst(b.hab) === HOME && !b.calmT) { const r = P.sp && P.sp.rouse ? P.sp.rouse(m, b, P, P.H.p >= 0 ? d / C.CALM : d, api) : (d < (b.role === 'sentry' ? 6.5 : b.role === 'rest' ? 3 : 4.5)); if (r && W.sameFloor(m, me) && W.los(m, me)) { stats.rouse++; X.aggroPack(m); } } if (b.calmT > 0) b.calmT = Math.max(0, b.calmT - 0.2); }
  }
  /* ---- 5 Hz: the packs ---- */
  function levels() { let p = null; try { p = X.party ? X.party() : null; } catch (e) {} const out = []; if (p) for (const q of p) if (q && q.p) out.push(q.p.dlv || 1); if (!out.length && sv) out.push(sv.dlv || 1); return out; }
  function relevel() { if (core.setLevel(levels())) for (const [hab] of packs) if (!core.engaged(hab)) for (const m of bodiesOf(hab)) scale(m, core.levelOf(hab)); }
  function packTick(P, sdt, NOW) {
    const hab = P.hab, H = P.H, ms = bodiesOf(hab), st0 = core.pst(hab);
    anchor(P, NOW);
    let anyAggro = false, anyVis = false;
    for (const m of ms) { const b = m.af; if (m.dead) continue;
      if (st0 === HOME && !b.flee) { const q = place(P, b); b.tx = q[0]; b.ty = q[1]; b.mode0 = q[2]; b.fa = q[3]; }
      if (b.vis) anyVis = true;
      /* local avoidance: a push off the nearest mate */
      b.sep[0] = b.sep[1] = 0; for (const o of ms) { if (o === m) continue; const dx = m.x - o.x, dy = m.y - o.y, dd = hyp(dx, dy), need = Math.max(m.r + o.r + 0.25, (P.sp && P.sp.room || 0) * (b.calf || o.af.calf ? 0.8 : 1)); /* (FA-mons: `room`, the size they are drawn at) */ if (dd < need && dd > 1e-4) { b.sep[0] += dx / dd * (need - dd) * 2; b.sep[1] += dy / dd * (need - dd) * 2; } }
      if (m.aggro) { anyAggro = true;
        if (b.flee || st0 !== HOME) { m.aggro = false; continue; }
        /* the way it came, kept so that it can go home by it */
        const c = b.crumbs, n = c.length; if (!n || hyp(m.x - c[n - 2], m.y - c[n - 1]) > 1.2) { c.push(m.x, m.y); if (c.length > 96) c.splice(0, 2); }
        /* the leash: the pet gone, carried, far from the territory, or out of reach for five seconds */
        const dh = hyp(m.x - H.x, m.y - H.y), dp = hyp(m.x - me.x, m.y - me.y), reach = W.sameFloor(m, me) && (m.mv === 1 || X.flowAt(m.x, m.y) < 9999);
        b.lost = reach && dp < 16 ? 0 : b.lost + sdt;
        if (me.dead || me.ride || dh > C.LEASH * (P.sp && P.sp.leash ? P.sp.leash : 1) || b.lost > 5) { m.aggro = false; strip(m); b.ret = true; b.lost = 0; b.calmT = 2.5; }
      }
      if (!m.dead && m.maxhp > 0) { const f = m.hp / m.maxhp; if (f !== b.lastHp) { b.lastHp = f; core.hurt(b.slot, f); } }
    }
    if (anyAggro && st0 === HOME) { if (core.engage(hab)) { for (const m of ms) if (m.af.L !== core.levelOf(hab)) scale(m, core.levelOf(hab)); } P.calmT = 0; }
    else if (core.engaged(hab)) { P.calmT += sdt; let clear = true; for (const z of X.zones) if (z.own === 'enemy' && z.src && z.src.af && z.src.af.hab === hab) { clear = false; break; } if (clear && P.calmT >= 3) { core.calm(hab, 'safe'); stats.calm++; for (const m of ms) scale(m, core.levelOf(hab)); } }
    /* bodies: made while the territory is live, given back out of sight once it is not */
    if (want.has(hab) && st0 === HOME && nb[hab] < core.aliveIn(hab) && nBodies < POOL()) for (const ix of H.ixs) { if (nBodies >= POOL()) break; if (body[ix] || core.isDead(ix)) continue; const sl = tb.slot[ix];
      if (!P.seen || !inView(sl.x, sl.y, 6)) spawn(ix, null); else { const p = hiddenSpot(H, sl.x, sl.y); if (p) spawn(ix, p); } }
    P.seen = true;
    if (!want.has(hab) && !anyAggro) { for (const m of ms) if (!m.af.vis && !inView(m.x, m.y, 2.5)) retire(m, 'asleep'); if (!nb[hab]) { if (core.engaged(hab)) core.calm(hab, 'far'); packs.delete(hab); return; } }
    /* an evacuating pack with every body out of sight has left */
    if (st0 === FLEE && !nb[hab]) core.gone(hab);
    else if (st0 === FLEE) { P.fleeT += sdt; }
  }
  /* the pool is full and a nearer pack waits: the furthest bodies that are neither roused nor seen go back to their records */
  /* the ceiling came down (Auto quality, fewer effects): the furthest that are neither roused nor seen go back to their records, a few a pass */
  function shed() { for (let n = 0; n < 6 && nBodies > POOL(); n++) { let far = null, fd = 0; for (const m of LIST) { if (m.aggro || m.af.vis || m.af.flee) continue; const dd = hyp(m.x - me.x, m.y - me.y); if (dd > fd) { fd = dd; far = m; } } if (!far) return; retire(far, 'pool'); } }
  function pressure(needD) { for (let n = 0; n < 9; n++) { if (nBodies < POOL() - n || !(needD < 1e8)) return; let far = null, fd = 0; for (const m of LIST) { if (m.aggro || m.af.vis) continue; const dd = hyp(m.x - me.x, m.y - me.y) + (m.af.flee ? 50 : 0); if (dd > fd) { fd = dd; far = m; } } if (!far || fd <= needD + 8) return; retire(far, 'pool'); } }   /* (a pack's worth at once: the crowd would else come one body a fifth of a second) */
  if (W) { for (const H of tb.habs) { const s = W.sectorOf(H.x, H.y); let l = bySector.get(s); if (!l) bySector.set(s, l = []); l.push(H.ix); }
    AF.on('af:sector:in', e => { if (e.level !== 'live') return; const l = bySector.get(e.sector); if (l) for (const hab of l) { want.add(hab); const P = packs.get(hab); if (P) P.sleepy = false; } });
    AF.on('af:sector:out', e => { if (e.level !== 'live') return; const l = bySector.get(e.sector); if (l) for (const hab of l) want.delete(hab); }); }
  AF.on('af:hunt:hold', p => core.hold(p));
  const api = {
    core, stats, C,
    /* 5.3 */
    level: () => core.level() || AF_POP.level(levels()),
    pack: hab => { const p = core.pack(hab), P = packs.get(hab); if (p && P && p.state !== 'away') { p.x = P.ax; p.y = P.ay; p.bodies = nb[hab]; } return p; },
    packs: () => core.packs(), where: sp => core.where(sp), displaced: () => core.displaced(), slot: ix => core.slot(ix), census: () => core.census(),
    quiet, guest: m => { if (!LIST.includes(m)) LIST.push(m); }, unguest: unlist, /* (30t4) */ bodies: () => LIST.slice(), live: LIST, bodyOf: ix => body[ix] || null, count: () => nBodies,
    /* the director's direct calls (30h): the lanes and the entrant; the holds themselves arrive as af:hunt:hold */
    evacuate(d, o) { if (!o || !o.habs) return; for (const q of o.habs) LANES.set(q.hab, { lane: q.lane || null, from: o.from || null, by: o.by }); },
    resume() {}, hold(d, on) { for (const H of tb.habs) if (H.d === d) core.hold({ hab: H.ix, on: !!on, delay: 0, refuge: [H.x, -24], by: 'hold' }); },
    /* may a body act against the pet now: on screen, its pack at home, the pet on its floor and in its sight */
    canAct: m => { const b = m.af; if (b && b.trial) return !me.dead && inView(m.x, m.y, 1) && W.sameFloor(m, me); /* (30t4: a beast of a challenge has no territory) */ return !!(b && !b.flee && !b.done && core.pst(b.hab) === HOME && inView(m.x, m.y, 0.5) && !me.dead && W.sameFloor(m, me)); },
    inView, anchorOf: hab => { const P = packs.get(hab); return P ? [P.ax, P.ay] : null; },
    engine: { idle, matLv: () => AF_POP.floorOf(core.level() || 1),
      /* (H6) a forest body has fallen: its slot's one kill. False hands the rest (experience, coins, what an ordinary monster
         drops) to the engine's own kill rules; a body that is no longer its slot's life pays nothing */
      onKill(m, big, how) { const b = m.af; if (!b || b.kind !== 'mon') return false; if (b.done) return true; b.done = true; strip(m);
        const tx = core.kill(b.slot, b.gen, { x: m.x, y: m.y, z: W ? W.zOf(m) : 0, fl: m.fl | 0, how: how || '' });
        if (body[b.slot] === m) { body[b.slot] = null; unlist(m); nb[b.hab]--; nBodies--; } return !tx; } },
    start() { hunt = made.hunt || null; core.bind({ hunt }); core.restore(); VW = view(); relevel(); started = true; for (const hab of want) mk(hab); for (const [, P] of packs) packTick(P, 0, AF.clock.now()); },
    update() { core.tick(); },
    slow(sdt) { const t0 = typeof performance !== 'undefined' ? performance.now() : 0, NOW = AF.clock.now(); VW = view();
      lvT -= sdt; if (lvT <= 0) { lvT = 1; relevel(); }
      for (const hab of want) if (!packs.has(hab) && canBody(tb.habs[hab])) mk(hab);
      if (packs.size) { const list = Array.from(packs.values()); if (nBodies >= POOL() - 6) list.sort((p, q) => hyp(p.H.x - me.x, p.H.y - me.y) - hyp(q.H.x - me.x, q.H.y - me.y)); for (const P of list) packTick(P, sdt, NOW); }
      { let needD = 1e9; for (const [hab, P] of packs) if (want.has(hab) && core.pst(hab) === HOME && nb[hab] < core.aliveIn(hab)) needD = Math.min(needD, hyp(P.H.x - me.x, P.H.y - me.y)); pressure(needD); }
      shed();
      core.flush();
      if (t0) { stats.slowMs += performance.now() - t0; stats.slowN++; } },
    destroy() { for (const m of LIST.slice()) retire(m, 'leave'); core.flush(); packs.clear(); want.clear(); },
    _dbg: { body, nb, packs, want, spawn, retire, mk, place, anchor, tri, hiddenSpot, kOf, scale, gate, LANES, relevel, levels, view: () => VW, strip },
  };
  return api;
});
