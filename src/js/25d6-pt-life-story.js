/* ---------- PT_STORY: the traveller's story in Pocket Town: what is open, what waits, what is remembered (v720) ----------
   It counts UNIQUE sealed rifts (the twelve; the caldera and the last city are not among them) and never closes, delays or pays anything: a scene is an offer at a place, it can be put off or skipped.
     refs     'o1'..'o5' the opening, 'b1'..'b11' the memories, 'f' the fold (after b7), 'z' and 'a1'.. what the later pages hold (25d9: only when they open)
     entry    a new game begins at o1. A save from before the new town enters where it stands (s.b0, set once): with n seals the memory of the n-th waits, everything before it lies in the archive to be
              read, nothing is pushed on it and nothing in it is changed
     pending()  the one scene that waits now ({ ref, t, at }) or null; open list() is the archive: only what may be read, in its order, { ref, t, seen }
     run(ref, done)  plays it (PT_UI.scene): the beats whose when / unless fit, then marks it. A scene left half way by a crash simply waits again.
     here       is the guide in the party still? ---------- */
const PT_STORY = (() => {
  const T = PT_TEXT, S = () => { const s = PT_SAVE.at(); return s && s.s; };
  const ids = () => { if (typeof st === 'undefined' || !st || !st.rift || !st.rift.seals || typeof RIFT_PLAN === 'undefined') return []; return RIFT_PLAN.filter(r => !r.final && !r.zero && st.rift.seals[r.id]).map(r => r.id); };
  const seals = () => ids().length, late = () => (typeof PT_LATE !== 'undefined' ? PT_LATE.read(ids()) : null), here = () => !late();
  const enter = () => { const s = S(), p = PT_SAVE.at(); if (!s) return; if (s.b0 < 0) s.b0 = seals(); void p; };
  const isDone = need => !need || (need === 'gaia' && !!(st.rift && st.rift.gaia));
  /* ref -> { t, at, list, seen, open } */
  function get(ref) { const s = S(); if (!s) return null; const k = ref[0], i = +ref.slice(1) || 0; enter(); const n = seals();
    if (k === 'o') { const q = T.opening[i - 1]; return q && { ref, t: q.t, at: q.at, list: q.list, seen: !!(s.op >> (i - 1) & 1), open: i === 1 || !!(s.op >> (i - 2) & 1) || n > 0 || s.b0 > 0 }; }
    if (k === 'b') { const q = T.beats[i - 1]; return q && { ref, t: q.t, at: q.at, list: q.list, seen: !!(s.bt >> (i - 1) & 1), open: n >= i }; }
    if (k === 'f') return { ref, t: T.fold.t, at: T.fold.at, list: T.fold.list, seen: !!(s.cl >> 11 & 1), open: n >= 8 && (!!(s.bt >> 6 & 1) || s.b0 >= 8) };
    const L = late(); if (!L) return null; if (k === 'z') return { ref, t: L.final.t, at: L.final.at, list: L.final.list, tail: L.final.tail, seen: !!(s.lq & 1), open: true };
    if (k === 'a') { const q = L.after[i - 1]; return q && { ref, t: q.t, at: q.at, list: q.list, seen: !!(s.lq >> i & 1), open: !!(s.lq & 1) && isDone(q.need) && (i === 1 || q.need || !!(s.lq >> (i - 1) & 1)) }; } return null; }
  const order = () => { const o = []; for (let i = 1; i <= 5; i++) o.push('o' + i); for (let i = 1; i <= 11; i++) { o.push('b' + i); if (i === 8) o.push('f'); } const L = late(); if (L) { o.push('z'); L.after.forEach((q, i) => o.push('a' + (i + 1))); } return o; };
  const list = () => order().map(get).filter(q => q && q.open);
  function pending() { const s = S(); if (!s) return null; enter(); const n = seals(); for (const ref of order()) { const q = get(ref); if (!q || !q.open || q.seen) continue; const i = +ref.slice(1) || 0;
      if (ref[0] === 'o' && n > 0) continue; if (ref[0] === 'b' && (i < s.b0 || n >= 12)) continue; if (ref === 'f' && (s.b0 > 8 || n >= 12)) continue; return { ref, t: q.t, at: ref[0] === 'o' ? 1 : q.at }; } return null; }   /* (the opening is offered at the Heartclock, nowhere else, and never begins by itself) */
  function mark(ref) { const s = S(), k = ref[0], i = +ref.slice(1) || 0; if (!s) return; if (k === 'o') s.op |= 1 << (i - 1); else if (k === 'b') s.bt |= 1 << (i - 1); else if (k === 'f') s.cl |= 1 << 11; else if (k === 'z') s.lq |= 1; else if (k === 'a') s.lq |= 1 << i; PT_SAVE.commit(); }
  /* what a step of a scene leaves behind */
  function note(r, d) { const s = S(); if (!s || !r) return; if (d.k === 'knot' && r.three) s.th = 1; if (d.k === 'who' && r.who) s.lt = r.who; if (d.bit === 'lp') s.lp = r.i === 0 ? 1 : 0; PT_SAVE.soon(); }
  const looked = bit => { const s = S(); if (s) { s.cl |= 1 << bit; PT_SAVE.soon(); } };
  const flag = k => { const s = S(); return !!(s && s[k]); }, fits = b => !(b.when && !flag(b.when)) && !(b.unless && flag(b.unless));
  function run(ref, done, part) { const q = get(ref); if (!q || !q.open || typeof PT_UI === 'undefined') { if (done) done(false); return false; } const L = (part === 'tail' ? q.tail : part === 'head' || !q.tail ? q.list : q.list.concat(q.tail)) || [];
    /* a when / unless is asked when its turn comes: a choice made in the scene itself counts */
    PT_UI.scene(L, { ref, t: q.t, pics: (late() || {}).pics, fits, note, looked, done(skipped) { if (part !== 'head') mark(ref); if (done) done(!skipped); } }); return true; }
  const clues = () => { const s = S(), o = []; if (!s) return o; const all = T.beats.map((b, i) => ({ ref: 'b' + (i + 1), t: b.t, l: b.list.filter(x => x.look && fits(x)) })).concat({ ref: 'f', t: T.fold.t, l: T.fold.list.filter(x => x.look) }); for (const b of all) for (const x of b.l) if (s.cl >> x.bit & 1) o.push({ t: b.t, look: x.look }); return o; };
  return { ids, seals, late, here, get, list, pending, mark, run, clues, flag, enter, name: who => (who === 'letter' ? (PT.who((S() || {}).lt) || {}).name || 'A neighbour' : (late() || { names: {} }).names[who] || null) };
})();
