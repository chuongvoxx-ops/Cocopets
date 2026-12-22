/* ---------- (BH) BAHA_DMG: Bahamut's 4x damage rule (the Thirteenth Anima, key 'ophiuchus': 20gd / 20ge deal their blows through this) ----------
   Bahamut is the strongest Anima by rule, not by hand-tuned numbers:
     S = the largest full-cast total of any OTHER playable Anima's non-ultimate power,
     U = the largest full-cast total of any other cast of any kind, every Astral Awakening included,
   each measured through the game's real combat calculation at the same form (1, 2, 3: an Anima's only progression) and the same owner, on one
   stationary, unarmoured, high-HP neutral target: no crits, no floor rules, no partner or pet damage, every hit, explosion and finite
   damage-over-time tick of that one cast summed, the Anima's own resource fresh or at its legal maximum, whichever is larger; a share-of-health
   blow (Uriel's) traced on the fixed standard target of STD_HP_ATK x the owner's attack. The measuring is tools/baha-bench.js (it runs the
   real game headlessly for every other Anima and writes the table below: nothing here scans the roster or simulates while a fight plays).
   Every Anima's damage is linear in the owner's attack, so the table holds multiples of it:
     each of Bahamut's four attacks, fully connected on one target = MULT x S[form] x ATK
     Final Judgement, one hit on each eligible enemy                = MULT x U[form] x ATK
   MULT is the one multiplier (4). These are BASE totals handed to the shared pipeline (20b hitMon), which applies the live modifiers
   (crits, allied buffs, marks, armour, shields, phase gates, health floors) exactly once: nothing here multiplies the attack stat, the
   hit count or the ultimate again. Totals are whole numbers (Math.round) and a multi-hit attack's shares are split so they sum exactly.
   Bahamut never feeds his own reference: SELF (his key and any alias) is refused by the bench and by validate(). The table carries the stamp
   of the sources it was measured from; tests/_bahamut-dmg.js fails when the stamp is stale, a reference is missing, or the table is circular.
   No cap or abbreviation flattens the numbers: damage is a double (exact to 9e15), the floating number is Math.round(dmg) in full (20b
   dmgText), and fmt() below writes every digit for the menus. */
const BAHA_DMG = (() => {
  const MULT = 4;            // the 4x rule's one multiplier
  const STD_HP_ATK = 30;     // the fixed standard target for share-of-health blows: its max health, in owner attacks (a tough at-level monster: 8..28 measured on the pet's own floor)
  const SELF = ['ophiuchus'];
  /* the generated reference (tools/baha-bench.js --write): { stamp, atk, std, ids, S: [form 1..3: { x, id, name, move, how }], U: [...], refs: { id: { name, casts: { move: [x1, x2, x3] }, ult: [x1, x2, x3] } } } */
  const REF = /*<BAHA-REF>*/null/*</BAHA-REF>*/;
  const FALLBACK = { S: [30, 70, 150], U: [1500, 2500, 3000] };   // (only if the table is missing or refused: the game keeps running, flagged by ok === false and one console warning)
  const DIAG = { noCrit: false, noFx: false, log: false };   // diagnostics (tests, the developer menu): no random crits on his blows; his visual effects off (hits must stay the same); keep a log of his blows
  const kf = k => (k >= 3 ? 2 : k >= 2 ? 1 : 0);
  const isSelf = id => SELF.indexOf(id) >= 0 || (typeof ANIMAS !== 'undefined' && ANIMAS[id] && /bahamut/i.test(ANIMAS[id].name || ''));
  /* is the table whole, current in its shape, and free of Bahamut? (missing references and circular dependencies are errors) */
  function validate(T, order) {
    T = T === undefined ? REF : T; order = order || (typeof ANIMA_ORDER !== 'undefined' ? ANIMA_ORDER : []); const errors = [];
    if (!T) return { ok: false, errors: ['no reference table (run tools/baha-bench.js --write)'] };
    if (!Array.isArray(T.ids) || !T.refs) return { ok: false, errors: ['malformed table'] };
    for (const id of T.ids) if (isSelf(id)) errors.push('circular: Bahamut (' + id + ') is in his own reference');
    for (const id of order) { if (isSelf(id)) continue; if (T.ids.indexOf(id) < 0 || !T.refs[id]) errors.push('missing reference: ' + id); }
    for (let f = 0; f < 3; f++) { let s = 0, u = 0, sw = null, uw = null;
      for (const id of T.ids) { const e = T.refs[id]; if (!e) continue; let any = 0;
        for (const mv in e.casts) { const x = e.casts[mv][f]; if (!(x >= 0) || x === Infinity) errors.push('bad value: ' + id + ' ' + mv + ' form ' + (f + 1)); if (x > 0) any = 1; if (x > s) { s = x; sw = id; } if (x > u) { u = x; uw = id; } }
        const ux = e.ult ? e.ult[f] : 0; if (!(ux >= 0) || ux === Infinity) errors.push('bad value: ' + id + ' ult form ' + (f + 1)); if (ux > u) { u = ux; uw = id; }
        if (!any) errors.push('missing reference: ' + id + ' has no measured power at form ' + (f + 1)); }
      const S0 = T.S && T.S[f], U0 = T.U && T.U[f];
      if (!S0 || !(S0.x > 0) || Math.abs(S0.x - s) > 1e-6 * s || S0.id !== sw) errors.push('S form ' + (f + 1) + ' is not the largest power in the table');
      if (!U0 || !(U0.x > 0) || Math.abs(U0.x - u) > 1e-6 * u || U0.id !== uw) errors.push('U form ' + (f + 1) + ' is not the largest cast in the table');
      if (S0 && isSelf(S0.id)) errors.push('circular: S form ' + (f + 1)); if (U0 && isSelf(U0.id)) errors.push('circular: U form ' + (f + 1));
      if (S0 && U0 && U0.x < S0.x) errors.push('U below S at form ' + (f + 1)); }
    return { ok: !errors.length, errors };
  }
  let TAB = REF, V = null, warned = false;
  const state = () => { if (!V) { V = validate(TAB); if (!V.ok && !warned) { warned = true; try { console.warn('BAHA_DMG: reference table refused (' + V.errors.slice(0, 3).join('; ') + '): fallback values in use'); } catch (e) {} } } return V; };
  const S = k => (state().ok ? TAB.S[kf(k)].x : FALLBACK.S[kf(k)]), U = k => (state().ok ? TAB.U[kf(k)].x : FALLBACK.U[kf(k)]);
  /* deterministic shares: n whole parts of a whole total that sum to it exactly (the remainder goes to the first ones) */
  function split(total, n, out) { out = out || new Array(n); const base = Math.floor(total / n), r = total - base * n; for (let i = 0; i < n; i++) out[i] = base + (i < r ? 1 : 0); return out; }
  /* the plan for a form and an owner's attack: every blow's base damage (cached by those two inputs; nothing recomputed in a fight's loop) */
  const PLANS = [];
  function plan(k, atk) {
    k = Math.max(1, Math.min(3, k | 0)); atk = +atk > 0 ? +atk : 0;
    for (let i = 0; i < PLANS.length; i++) { const p = PLANS[i]; if (p.k === k && p.atk === atk) return p; }
    const T = Math.max(1, Math.round(MULT * S(k) * atk)), TU = Math.max(1, Math.round(MULT * U(k) * atk));
    const p = { k, atk, mult: MULT, S: S(k), U: U(k), total: T, cross: split(T, 2), bind: T, sweep: T, star: split(T, 6), ult: TU, ok: state().ok };
    PLANS.push(p); if (PLANS.length > 8) PLANS.shift(); return p;
  }
  /* (tests: a fixture table in place of the generated one while fn runs; the cache is dropped both ways) */
  function withTable(T, fn) { const keep = TAB; TAB = T; V = null; PLANS.length = 0; try { return fn(); } finally { TAB = keep; V = null; PLANS.length = 0; } }
  /* the winners behind a form's numbers (menus, the developer readout, the report) */
  function winners(k) { if (!state().ok) return null; const f = kf(k); return { S: TAB.S[f], U: TAB.U[f] }; }
  /* every digit, grouped in threes: no 'k' or 'M' can flatten a total */
  function fmt(n) { n = Math.round(n); const neg = n < 0; let s = String(Math.abs(n)), o = ''; while (s.length > 3) { o = ',' + s.slice(-3) + o; s = s.slice(0, -3); } return (neg ? '-' : '') + s + o; }
  /* the log of his blows (DIAG.log): what was asked of the pipeline and what it dealt, so mitigation reads separately from the rule */
  const LOG = []; function note(kind, cast, idx, tid, raw, dealt, t) { if (!DIAG.log) return; LOG.push({ kind, cast, idx, tid, raw, dealt, t }); if (LOG.length > 4096) LOG.shift(); }
  return { MULT, STD_HP_ATK, SELF, REF, DIAG, LOG, note, validate, isSelf, S, U, plan, split, winners, fmt, withTable, get ok() { return state().ok; }, get errors() { return state().errors; }, get stamp() { return REF ? REF.stamp : null; } };
})();
if (typeof self !== 'undefined') self.BAHA_DMG = BAHA_DMG;
