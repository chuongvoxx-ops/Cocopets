/* ---------- AF camps: the three protected rest points (docs/FOREST.md §5.3 Camp) ----------
   01 P (the survey tent, where every first visit begins), 05 O and 10 N: fixed pads of the survey (AF_DATA.districts[].camp).
     AF.camps    what is known without a stage running (the Gaia card, the stage's entry point): list, of(d), seen(d), last(),
                 entry(). The branch st.af.camp = { seen: [district ids], last: district id } (01 is always known).
     camp (mod)  while a visit runs:
       zone        a camp is its pad's disc (10 m: 5 tiles). Stepping in: the camp is discovered, becomes the last safe camp,
                   what the run holds is banked (af:camp:enter); standing in it a moment out of combat rests the party (every
                   member up and whole, af:rest). protect(x, y) tells the hunt and the herds where a chase stops.
       travel      camp.canTravel(d) -> { ok, why }: to a discovered camp only, never in combat (camp.inCombat()), never while a
                   pursuit is active (camp.pursuit(): the hunt director supplies it through camp.pursuitWhen(fn), or by its own
                   hunt.pursuit()), not in the air, on a ride or knocked out. camp.travel(d) carries the party there (af:travel).
       defeat      g.koHook (the engine's own way out of a knockout): while another member can step in, today's switch rule
                   stands; when the last one falls the party is carried to the last safe camp and stood up there (af:defeat).
                   No boss is healed, no resource reset: only the party is moved.
       lure        camp.lure(speciesIx | -1) asks the hunt director (hunt.lure(sp, 'lure')) to bias the next free slot to one
                   species; the camp's own service 'Set a lure' lists the seven (camp.lures()). Free, at a camp only.
       services    camp.service({ key, label, note, icon, ready(), open() }) -> off(): where the field exchange mounts (W6). They
                   are listed in the pause panel while the party stands in a camp, and offered on the interact button when the map
                   module is there. camp.host() is the element inside that panel a service may draw into.
   Leaving the forest is not travel: it is always possible (the pause panel, 30k). */
(() => {
  const D = AF.D, NAMES = { 1: 'Survey Tent', 5: 'Basin Camp', 10: 'Sunhole Camp' }, hyp = Math.hypot;
  const LIST = D.districts.filter(z => z.camp).map(z => { const p = AF.pad(z.id, z.camp); return { d: z.id, k: z.camp, x: p.x, y: p.y, z: p.z, fl: 0, r: AF.m(10), name: NAMES[z.id] || z.name + ' Camp', district: z.name }; });
  const BY = {}; LIST.forEach(c => { BY[c.d] = c; });
  const HOME = LIST[0].d, TENT = [-1.3, -1.7];   /* (the marker stands beside the pad's centre, where the party arrives) */
  AF.save.reg('camp', {
    init: () => ({ seen: [HOME], last: HOME }),
    clean(o) { const seen = [HOME]; if (Array.isArray(o.seen)) for (const d of o.seen) if (BY[d] && !seen.includes(d)) seen.push(d); seen.sort((a, b) => a - b); return { seen, last: seen.includes(o.last) ? o.last : HOME }; },
  });
  const S = () => (typeof st !== 'undefined' && st && st.af && st.af.camp ? st.af.camp : null);
  const camps = {
    list: LIST, HOME, of: d => BY[d] || null,
    seen(d) { const s = S(); return d === HOME || !!(s && s.seen.includes(d)); },
    last() { const s = S(); return BY[s ? s.last : HOME] || BY[HOME]; },
    entry() { return camps.last(); },   /* where a visit begins: the most recent safe camp (the survey tent on a first visit) */
    at(x, y) { for (const c of LIST) if (hyp(x - c.x, y - c.y) <= c.r) return c.d; return 0; },
  };
  AF.camps = camps;

  const WHY = { none: 'No such camp', unknown: 'Not found yet', here: 'You are here', down: 'The party is down', busy: 'Already on the way', air: 'Not in the air', combat: 'Not while a fight is on', pursuit: 'Not during a pursuit' };
  AF.mod('camp', (X, made) => {
    const me = X.me, g = X.g;
    let here = 0, calm = 0, rested = false, supplier = null, busy = false, artOn = true;
    const services = [];
    const game = () => AF.game;
    const inCombat = () => (game() && game().combat ? game().combat(X) : false);
    function pursuit() { try { if (supplier) return !!supplier(); const h = made.hunt; if (h && typeof h.pursuit === 'function') return !!h.pursuit(); } catch (e) {} return false; }
    function canTravel(d) {
      const c = BY[d]; if (!c) return { ok: false, why: 'none', text: WHY.none };
      const no = why => ({ ok: false, why, text: WHY[why] });
      if (!camps.seen(d)) return no('unknown');
      if (here === d) return no('here');
      if (me.dead || g.over) return no('down');
      if (busy || (game() && game().carrying())) return no('busy');
      if (inCombat()) return no('combat');
      if (pursuit()) return no('pursuit');
      if (me.ride || me.jump || me.leap || me.z > 0.05) return no('air');
      return { ok: true, why: '', text: '' };
    }
    function arrive(d, first) { const s = S(); if (!s) return; if (!s.seen.includes(d)) { s.seen.push(d); s.seen.sort((a, b) => a - b); } s.last = d; }
    function restore() { let did = false; try { const P = X.party(), cur = X.partyCur(), ST = X.ST();
        P.forEach((m, i) => { if (i === cur) { if (me.hp < ST.hp) { me.hp = ST.hp; did = true; } m.hp = ST.hp; m.down = false; } else if (m.down || m.hp < m.ST.hp) { m.down = false; m.hp = m.ST.hp; did = true; } });
        if (did) g.hpShow = 1; } catch (e) {} return did; }
    function travel(d) {
      const ok = canTravel(d); if (!ok.ok) return false; const c = BY[d], from = here;
      busy = true; if (game().sweep) game().sweep('travel');
      const started = game().carry({ x: c.x, y: c.y, z: c.z, fl: c.fl, why: 'travel', label: c.name, at() { arrive(d); here = d; calm = 0; rested = false; AF.emit('af:travel', { d, from, x: c.x, y: c.y, fl: c.fl }); }, done() { busy = false; try { X.banner(c.name.toUpperCase(), c.district, '#FFE9A0', 1.8); } catch (e) {} } });
      if (!started) busy = false;
      return !!started;
    }
    function defeat() {
      const c = camps.last(), from = game().where ? game().where().d : 0; busy = true;
      me.inv = Math.max(me.inv || 0, 6); g.slowT = Math.max(g.slowT || 0, 0.6);
      try { X.flash(0.5, '#FF5C5C'); X.banner('THE PARTY FALLS', 'Carried back to the ' + c.name, '#FF5C5C', 2.4, true); } catch (e) {}
      const ok = game().carry({ x: c.x, y: c.y, z: c.z, fl: c.fl, why: 'defeat', label: c.name, slow: true, at() { restore(); me.inv = Math.max(me.inv || 0, 2); here = c.d; calm = 0; rested = true; AF.emit('af:defeat', { d: c.d, from, x: c.x, y: c.y, fl: c.fl }); }, done() { busy = false; if (game().sweep) game().sweep('defeat'); } });
      if (!ok) { busy = false; restore(); }   /* (no carrier: stood up where it fell rather than left down) */
    }
    /* the engine's knockout hook (H10): true = this stage takes it */
    g.koHook = () => { try { const P = X.party(), cur = X.partyCur(); if (P.some((m, i) => i !== cur && !m.down)) return false; } catch (e) { return false; } if (!busy) defeat(); return true; };
    function tent(c, cp) {   /* a plain marker until the scenery brings the real one (W1): a ridge tent and a seed lantern */
      const T = X.Tz(), x = X.sx(cp.x + TENT[0]), y = X.sy(cp.y + TENT[1]), W = X.W(), H = X.H(); if (x < -T * 3 || x > W + T * 3 || y < -T * 3 || y > H + T * 3) return;
      c.save(); c.translate(x, y - T * 0.3);
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, T * 0.34, T * 1.05, T * 0.3, 0, 0, 6.283); c.fill();
      c.lineJoin = 'round'; c.lineWidth = Math.max(1.5, T * 0.05); c.strokeStyle = '#3A2A1E';
      c.fillStyle = '#E9DDBE'; c.beginPath(); c.moveTo(-T * 0.95, T * 0.3); c.lineTo(0, -T * 0.75); c.lineTo(T * 0.95, T * 0.3); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#C9B98A'; c.beginPath(); c.moveTo(0, -T * 0.75); c.lineTo(T * 0.95, T * 0.3); c.lineTo(T * 0.3, T * 0.3); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#4A3526'; c.beginPath(); c.moveTo(-T * 0.2, T * 0.3); c.lineTo(0, -T * 0.25); c.lineTo(T * 0.2, T * 0.3); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, -T * 0.75); c.lineTo(0, -T * 1.1); c.stroke(); c.fillStyle = camps.seen(cp.d) ? '#D9B35F' : '#9A8FA8'; c.beginPath(); c.moveTo(0, -T * 1.1); c.lineTo(T * 0.36, -T * 0.98); c.lineTo(0, -T * 0.86); c.closePath(); c.fill(); c.stroke();
      const sway = typeof reduceMotion !== 'undefined' && reduceMotion ? 0 : Math.sin(g.t * 1.3 + cp.d) * T * 0.05;
      c.beginPath(); c.moveTo(-T * 1.15, T * 0.3); c.quadraticCurveTo(-T * 1.2 + sway, -T * 0.2, -T * 1.05 + sway * 2, -T * 0.5); c.stroke();
      c.fillStyle = '#FFD86B'; c.beginPath(); c.arc(-T * 1.05 + sway * 2, -T * 0.42, T * 0.12, 0, 6.283); c.fill(); c.stroke();
      c.restore();
    }
    const DRAW = LIST.map(cp => ({ draw(c) { tent(c, cp); } }));
    if (made.hunt && typeof made.hunt.lure === 'function') services.push({ key: 'lure', label: 'Set a lure', note: 'Call one kind of great beast to the forest: the next free hunting ground is its', open() { if (typeof arcPanel !== 'undefined' && arcPanel && AF.game.lureHTML) arcPanel.innerHTML = AF.game.lureHTML(); } });
    const api = {
      list: () => LIST, zone: d => BY[d] || null, at: camps.at, here: () => here,
      protect: (x, y) => camps.at(x, y) !== 0,
      lastSafe() { const c = camps.last(); return { d: c.d, k: c.k, x: c.x, y: c.y, z: c.z, fl: c.fl, name: c.name }; },
      discovered: d => camps.seen(d),
      inCombat, pursuit, pursuitWhen(fn) { supplier = typeof fn === 'function' ? fn : null; },
      canTravel, travel, defeat, restore,
      service(o) { if (!o || typeof o.key !== 'string' || typeof o.open !== 'function') return () => {}; const i = services.findIndex(s => s.key === o.key); if (i >= 0) services.splice(i, 1); services.push(o); return () => { const k = services.indexOf(o); if (k >= 0) services.splice(k, 1); }; },
      services: () => services.filter(s => { try { return !s.ready || s.ready(); } catch (e) { return false; } }),
      open(key) { const s = services.find(q => q.key === key); if (!s) return false; try { s.open({ d: here, host: api.host() }); return true; } catch (e) { return false; } },
      host: () => (typeof document !== 'undefined' ? document.getElementById('afCampHost') : null),
      /* the camp lure (the hunt director, 30h): a wish for one kind of great beast; the next free slot is biased to it. Set at a
         camp only; one that is already in the forest is simply there (the map's pin is the way to follow it) */
      lure(sp) { const h = made.hunt; if (!h || typeof h.lure !== 'function' || !here) return { ok: false }; let r = null; try { r = h.lure(sp == null || sp < 0 ? -1 : sp, 'lure'); } catch (e) { r = null; } if (r && r.ok) { AF.emit('af:lure', { d: here, sp: r.sp, live: r.live || null }); if (AF.tx) AF.tx.commit(); } return r || { ok: false }; },
      lures() { const h = made.hunt; if (!h || !h.lure) return null; let want = -1, live = {}; try { const w = h.want ? h.want() : null; want = w ? w.sp : -1; for (const a of h.roster()) live[a.sp] = a; } catch (e) {} return D.bosses.map((b, i) => ({ sp: i, able: typeof AF_BOSS === 'undefined' || !!AF_BOSS.of(i), id: b.id, name: b.name, kind: b.kind || '', el: b.el || '', here: !!live[i], d: live[i] ? live[i].d || live[i].to || 0 : 0, wanted: want === i })); },
      art(on) { artOn = !!on; },
      start() { here = camps.at(me.x, me.y); if (here) { arrive(here); AF.emit('af:camp:enter', { d: here, first: false, start: true }); } },
      slow(dt) {
        if (busy) return;
        const now = me.dead ? here : camps.at(me.x, me.y);
        if (now !== here) {
          if (here) AF.emit('af:camp:leave', { d: here });
          here = now; calm = 0; rested = false;
          if (here) { const first = !camps.seen(here); arrive(here); if (game().sweep) game().sweep('camp');
            if (first) { try { X.banner('CAMP FOUND', BY[here].name + ' · ' + BY[here].district, '#FFE9A0', 2.4, true); X.sfx.sparkle(); } catch (e) {} if (AF.tx) AF.tx.commit(); }
            AF.emit('af:camp:enter', { d: here, first }); }
        }
        if (here && !rested) { calm = inCombat() ? 0 : calm + dt; if (calm >= 1.2) { rested = true; if (restore()) { try { X.text(me.x, me.y - 1.2, 'Rested', '#9BE8A8', 14); X.sfx.yum(); } catch (e) {} AF.emit('af:rest', { d: here }); } } }
        else if (here && rested && me.hurtT < 1) { rested = false; calm = 0; }
      },
      /* (an offer is made every frame while it applies, as JUMP.offer's are: the nearest wins) */
      update() { if (!here || busy || !services.length) return; const I = made.map && made.map.interact; if (!I || !I.offer) return; const c = BY[here], dd = hyp(me.x - c.x, me.y - c.y); if (dd < 2.6) try { I.offer({ key: 'camp', kind: 'camp', label: 'Camp', icon: 'camp', d: dd, ready: !inCombat(), go: () => { if (typeof togglePause === 'function') togglePause(true); } }); } catch (e) {} },
      ents() { /*<FA-props>*/ if (typeof AF_PROPS !== 'undefined') { const L = AF_PROPS.campEnts(X, camps); if (L) return L; } /*</FA-props>*/ if (!artOn) return []; const out = []; for (let i = 0; i < LIST.length; i++) { const c = LIST[i]; if (Math.abs(c.x - me.x) < 40 && Math.abs(c.y - me.y) < 40) out.push([c.y + TENT[1], DRAW[i]]); } return out; },
      destroy() { if (g.koHook) g.koHook = null; services.length = 0; supplier = null; },
    };
    return api;
  });
})();
