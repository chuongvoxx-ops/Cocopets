/* ---------- PT_HUNT: the hunts' one ledger, shown at the three pubs (v720) ----------
   st.pt.h. The contracts are the kit's fourteen (PT.D.contracts); a region says which of its beasts really roam (REGION): those that do not are not on the board. Today: the Ancient Forest's seven (30h, 30g).
   Coral's seven come by themselves when a build has that country: PT_HUNT.region('plateau', { sp: name -> its number or -1, live(), track(sp) }) and its kills told to PT_HUNT.killed().
     accept(c)    three at most, each once; nothing is paid. Only what dies AFTER this counts: a kill is one id (the director's reward key), used once for ever (h.rk)
     killed(e)    a real defeat by the party ({ region, sp, rk, by: 'player' }): the contract of that species is stamped ('k'). A flight, a rival's victory or a despawn says nothing here
     claim(s)     paid once: the ticket leaves the ledger in the same step as the gold comes (25d0)          drop(s)   given back, free          track(s)   one tracked: the region is asked for that beast
   FEATS       only what the game itself can see: watch() (once an engine update) and the forest's own events. The state of a chase lives with the page: a reload in the middle of one can lose the bonus, never the fee.
   MONEY       PAY and EXTRA: the kit's 60 and 15 test units, by the kitchen's own factor. ---------- */
const PT_HUNT = (() => {
  const D = PT.D, S = () => { const s = PT_SAVE.at(); return s && s.h; }, MAX = 3, no = why => ({ ok: false, why }), con = c => D.contracts[c - 1];
  const PAY = c => con(c).pay * PT_FOOD.GOLD, EXTRA = c => con(c).extra * PT_FOOD.GOLD;
  /* the optional feats in plain words, as the game can see them (feat below) */ const FEAT = [0, 'Find its print before you strike it.', 'Nobody in your party goes down.', 'Follow its trail to the next arena.', 'Examine a print after it flees.', 'Swap members, then land the last blow within 12 seconds.', 'Dodge one of its attacks at the last moment.', 'Hit it while it recovers from a move.'];
  const REGION = {}, region = (id, a) => { REGION[id] = a; };
  region('forest', { name: 'Ancient Forest', pub: 31,
    sp: n => { if (typeof AF === 'undefined' || typeof AF_DATA === 'undefined' || !AF.game || !AF.game.ready || !AF.game.ready()) return -1; const i = AF_DATA.bosses.findIndex(b => b.name === n || b.name.replace(/^The /, '') === n.replace(/^The /, '')); return i >= 0 && (typeof AF_BOSS === 'undefined' || AF_BOSS.of(i)) ? i : -1; },
    /* who is there now, as far as the party knows: { live, d (the district it was last surely seen in, or 0) } */
    live(sp) { const h = typeof st !== 'undefined' && st && st.af && st.af.hunt, a = h && h.act ? h.act.find(q => q.sp === sp) : null; return a ? { live: true, d: a.conf ? a.conf.d : 0, hunted: !!a.hunted, share: a.hp / a.max } : { live: false, d: 0, full: !!(h && h.act && h.act.length >= 3) }; },
    area: d => { try { return AF.district(d).name; } catch (e) { return ''; } },
    /* the region's own director is asked: the beast is pinned if it is there, else the next free place is its. In town that is the wish in its saved state */
    track(sp) { const L = AF.game && AF.game.live && AF.game.live(), H = L && L.made && L.made.hunt; if (H && H.lure) { try { H.lure(sp, 'pin'); } catch (e) {} return; }
      const h = typeof st !== 'undefined' && st && st.af && st.af.hunt; if (!h || !h.first) return; const a = (h.act || []).find(q => q.sp === sp); if (a) h.pin = a.id; else { h.want = sp; h.wantBy = 'pin'; } } });
  const spOf = c => { const q = con(c), R = q && REGION[q.region]; return R ? R.sp(q.species) : -1; }, known = c => spOf(c) >= 0;
  const list = () => { const s = S(); return s ? s.l : []; }, entry = s => list().find(e => e.s === s) || null, of = c => list().find(e => e.c === c) || null;
  /* a pub's board: its own region's first, the Third Bell's (27) every one */
  const board = pub => D.contracts.filter(q => known(q.id) && (pub === 27 || pub == null || q.pub === pub)).map(q => { const R = REGION[q.region], e = of(q.id), s = S(); return Object.assign({ e, sp: spOf(q.id), at: R.live(spOf(q.id)), where: R.name, pay: PAY(q.id), extra: EXTRA(q.id), done: (s && s.dn[q.id]) || 0, tr: !!(e && s.tr === e.s) }, { c: q.id, q }); }).sort((a, b) => (b.e && b.e.k ? 1 : 0) - (a.e && a.e.k ? 1 : 0) || (b.e ? 1 : 0) - (a.e ? 1 : 0) || (b.at.live ? 1 : 0) - (a.at.live ? 1 : 0) || a.c - b.c);
  function accept(c) { const s = S(); if (!s || !known(c)) return no('bad'); if (of(c)) return no('have'); if (s.l.length >= MAX) return no('full'); const e = { s: ++s.n, c, at: Date.now(), k: '', f: 0 }; s.l.push(e); delete W[c]; if (!s.tr) track(e.s); PT_SAVE.commit(); return { ok: true, s: e.s }; }
  function track(id) { const s = S(), e = entry(id); if (!s) return no('bad'); if (!e || e.k) { s.tr = 0; PT_SAVE.soon(); return { ok: true, s: 0 }; } s.tr = id; const q = con(e.c); try { REGION[q.region].track(spOf(e.c)); } catch (x) {} PT_SAVE.soon(); return { ok: true, s: id }; }
  function drop(id) { const s = S(), i = s ? s.l.findIndex(e => e.s === id) : -1; if (i < 0) return no('gone'); if (s.l[i].k) return no('done'); s.l.splice(i, 1); if (s.tr === id) s.tr = 0; PT_SAVE.commit(); return { ok: true }; }
  function claim(id) { const s = S(), i = s ? s.l.findIndex(e => e.s === id) : -1; if (i < 0) return no('gone'); const e = s.l[i]; if (!e.k) return no('open'); const pay = PAY(e.c), extra = e.f ? EXTRA(e.c) : 0, first = !s.ca.includes(e.c);
    s.l.splice(i, 1); if (s.tr === id) s.tr = 0; if (first) s.ca.push(e.c); s.dn[e.c] = Math.min(9999, (s.dn[e.c] || 0) + 1); st.coins = Math.min(1e9, (st.coins || 0) + pay + extra); PT_SAVE.commit(); return { ok: true, pay, extra, first, c: e.c, again: s.dn[e.c] }; }
  const ready = () => list().filter(e => e.k).length;

  /* ---- what is seen of the chase ---- */
  const W = {};   /* contract -> { id: the beast, hit, ko, fled, print, first, next, dodge, rec } */
  let clock = 0, swapAt = -99, cur = -1, downs = 0, cast = null, perf = null, X = null;
  const wOf = (sp, id) => { const e = list().find(q => !q.k && con(q.c).region === 'forest' && spOf(q.c) === sp); if (!e) return null; let w = W[e.c]; if (!w || w.id !== id) w = W[e.c] = { id, e }; return w; };
  function killed(e) { const s = S(); if (!s || !e || e.by !== 'player' || typeof e.rk !== 'string' || !e.rk || s.rk.includes(e.rk)) return null; s.rk.push(e.rk); while (s.rk.length > 32) s.rk.shift();
    const t = s.l.find(q => !q.k && con(q.c).region === e.region && spOf(q.c) === e.sp); if (!t) return null; t.k = e.rk; t.f = feat(t.c, W[t.c] && W[t.c].id === e.id ? W[t.c] : null) ? 1 : 0; if (s.tr === t.s) s.tr = 0; delete W[t.c]; PT_SAVE.commit();
    try { if (typeof toast === 'function') toast(`${con(t.c).title}: done. Bring the ticket to any pub.`, 4200); } catch (x) {} return t; }
  function feat(c, w) { if (!w) return false; return c === 1 ? !!w.first : c === 2 ? !w.ko : c === 3 ? !!w.next : c === 4 ? !!w.print : c === 5 ? clock - swapAt <= 12 : c === 6 ? !!w.dodge : c === 7 ? !!w.rec : false; }
  /* once an update of the engine (25d2 tick) */
  function watch(dt, e, play) { clock = play; X = e; let n = 0; for (const m of e.party) if (m.down) n++; if (n > downs) for (const c in W) if (W[c].hit) W[c].ko = 1; downs = n; if (cur >= 0 && e.cur !== cur) swapAt = clock; cur = e.cur;
    const d = e.me.dodge; if (d && d.perf && perf !== d) { perf = d; if (cast && clock - cast.t < 5) { const w = wOf(cast.sp, cast.id); if (w) w.dodge = 1; } } }
  /* the forest's files come later in the page than this one: its bus is listened to once they are all there (outside any visit, so for good) */
  let bound = false; function bind() { if (bound || typeof AF === 'undefined' || !AF.on) return; bound = true;
    const bodyK = id => { try { return AF.game.live().made.bosses.info(id).pose.k; } catch (e) { return ''; } }, spId = id => { try { return AF.game.live().made.hunt.actor(id).sp; } catch (e) { return -1; } };
    AF.on('af:boss:cast', e => { if (e) cast = { id: e.id, sp: e.sp, t: clock }; });
    AF.on('af:boss:hit', e => { if (!e || e.by !== 'player') return; const w = wOf(spId(e.id), e.id); if (!w) return; if (!w.hit && w.seen) w.first = 1; w.hit = 1; if (w.fled && w.print && spId(e.id) >= 0) { try { if (AF.game.live().made.hunt.actor(e.id).d === w.to) w.next = 1; } catch (x) {} } if (bodyK(e.id) === 'recover') w.rec = 1; });
    AF.on('af:hunt:flee', e => { const w = e && wOf(e.sp, e.id); if (w) { w.fled = 1; w.to = e.to; w.print = 0; w.sight = 0; } });
    AF.on('af:hunt:rediscover', e => { const w = e && wOf(e.sp, e.id); if (!w) return; if (e.how === 'print') { if (!w.hit) w.seen = 1; if (w.fled && !w.sight) w.print = 1; } else w.sight = 1; });
    AF.on('af:hunt:dead', e => { if (!e) return; if (e.reward) killed({ region: 'forest', sp: e.sp, rk: e.rk, by: e.by, id: e.id }); const s = S(), q = s && s.tr && entry(s.tr); if (q && !q.k && con(q.c).region === 'forest') setTimeout(() => { const z = entry(q.s); if (z && !z.k) REGION.forest.track(spOf(z.c)); }, 0); });   /* (it fell to a rival, or another fell: the next free place is asked for again) */
    AF.on('af:enter', () => { cast = perf = null; cur = -1; downs = 0; const s = S(); if (s && s.tr) { const e = entry(s.tr); if (e && !e.k && con(e.c).region === 'forest') track(e.s); } });
  }
  if (typeof setTimeout !== 'undefined') setTimeout(bind, 0);
  return { FEAT, bind, PAY, EXTRA, MAX, region, REGION, con, known, spOf, list, of, entry, board, accept, track, drop, claim, killed, ready, watch, feat, _w: W, tracked() { const s = S(); return s && s.tr ? entry(s.tr) : null; } };
})();
