/* ---------- v622 CD: the cooldown rebalance (the user, 22 Dec 2026: "cooldown on strong attacks and ults that's below 46 seconds
   should be 1.7x longer across the game. I feel this would balance the game out since we have added a jumping attack, diving
   attack and boosted damage from weapons normal attacks. No cooldowns under 10 seconds.").
   Every Strong attack and Ultimate a pet can carry gets its cooldown from one of five tables: the innate Strongs and Ults
   (INNATE_STRONG, INNATE_ULT), the star moves (STAR_POOLS 4/5/6), the elemental moves (ELEM_LIST) and the Strong and Ult
   cards (CARDS). This file runs last, once, and rescales each table entry in place: under CD_LONG seconds it is CD_K times
   longer, and none ends under CD_MIN; CD_LONG and over stay as they were. The old value is kept as cd0 (and the pass is
   marked, so it never runs twice). Later changes that would take a cooldown under CD_MIN are floored where they happen:
   the Guardian tier (tierStrong), card levels (cardAbility) and the in-fight recovery speed (cdFloor, 20b). Normal attacks,
   jumps, dives and dodges are not touched. window.__CD_OLD = 1 (set before load) keeps the old cooldowns ---------- */
const CD_BAL = (() => {
  const W = typeof window !== 'undefined' ? window : {};
  const fix = cd => cd < CD_LONG ? Math.max(CD_MIN, Math.round(cd * CD_K * 10) / 10) : cd;
  const list = [];
  function one(o, tag) { if (!o || typeof o.cd !== 'number' || o.cd0 != null) return; o.cd0 = o.cd; o.cd = fix(o.cd); list.push([tag, o.name || '', o.cd0, o.cd]); }
  if (!W.__CD_OLD && !W.__CD_BAL_DONE) {
    W.__CD_BAL_DONE = 1;
    try { for (const k in INNATE_STRONG) one(INNATE_STRONG[k], 'innate strong ' + k); } catch (e) {}
    try { for (const k in INNATE_ULT) one(INNATE_ULT[k], 'innate ult ' + k); } catch (e) {}
    try { for (const t in STAR_POOLS) for (const s of ['strong', 'ult']) { const P = STAR_POOLS[t][s]; for (const k in P) one(P[k], t + '★ ' + s + ' ' + k); } } catch (e) {}
    try { for (const e in ELEM_LIST) for (const k in ELEM_LIST[e]) one(ELEM_LIST[e][k], e + ' ' + ELEM_LIST[e][k].slot + ' ' + k); } catch (e) {}
    try { for (const id in CARDS) if (CARDS[id].slot === 'strong' || CARDS[id].slot === 'ult') one(CARDS[id], 'card ' + CARDS[id].slot + ' ' + id); } catch (e) {}
  }
  const R = { list, fix }; W.CD_BAL = R; return R;
})();
