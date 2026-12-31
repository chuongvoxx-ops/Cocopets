/* ---------- PT_SAVE: Pocket Town's branch of the save, st.pt (v720; docs/POCKET-TOWN.md) ----------
   One small, versioned, additive object. Every change that gives and takes (a purchase, a pot of soup, a contract's fee) is ONE synchronous step on `st`,
   and the whole of `st` is written as one string (04-state saveLocalNow): a crash can only fall before or after it, so nothing is ever paid or taken twice.
     v    1            tk  seconds of the town's day        old 1: this save is older than the new town (its opening is offered, never played by itself)
     met  residents spoken to    dis  stops visited         er { ward: step }  dn [wards done]
     inv { ingredient 1..9: n }  di { dish 1..12: n }       ck { dish: times cooked }  ml { d, t } the meal eaten and the field seconds left
     fr   first bowl: 0 not given, 1 the two ingredients given, 2 cooked      sh shared meals      rv  the pantry's revision: a quote made on an older one is refused
     h    the hunts' ledger { n, tr, l: [{ s, c, at, k, f }], ca: [casts], dn: { contract: times }, rk: [kills counted] }
     s    the story { op, bt, cl: bits seen, th, lt, lp, lq: bits, nt, b0: the seals there were when the story was entered (-1: not yet) }        rc records { run }        ap  the town day an apple was last picked
     g    the guide's tips { m 0 on, 1 fewer, 2 off; l, t, f: the lands, stops and moments she has spoken of once (bits, ids, bits); n the seals she last counted (-1: not yet) }
   clean(o) makes any object safe; no list lies directly in another (a document store may refuse that). ---------- */
const PT_SAVE = (() => {
  const V = 1, CAP = 99, fin = v => typeof v === 'number' && isFinite(v), int = (v, a, b, d) => (fin(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d);
  const fresh = old => ({ v: V, old: old ? 1 : 0, tk: 0, met: [], dis: [1], er: {}, dn: [], inv: {}, di: {}, ck: {}, ml: null, fr: 0, sh: 0, rv: 0, h: { n: 0, tr: 0, l: [], ca: [], dn: {}, rk: [] }, s: { op: 0, bt: 0, cl: 0, th: 0, lt: 0, lp: 0, lq: 0, nt: 0, b0: old ? -1 : 0 }, rc: {}, ap: -1, g: { m: 0, l: 0, t: [], f: 0, n: -1 } });
  const ids = (l, max) => { const o = []; if (Array.isArray(l)) for (const v of l) if (Number.isInteger(v) && v >= 1 && v <= max && !o.includes(v)) o.push(v); return o; };
  const bag = (m, max, cap) => { const o = {}; if (m && typeof m === 'object' && !Array.isArray(m)) for (const k of Object.keys(m)) { const i = +k, n = int(m[k], 0, cap || CAP, 0); if (Number.isInteger(i) && i >= 1 && i <= max && n) o[i] = n; } return o; };
  function clean(o) {
    if (!o || typeof o !== 'object') return fresh(1);
    const s = fresh(o.old ? 1 : 0), q = o.s && typeof o.s === 'object' ? o.s : {}, h = o.h && typeof o.h === 'object' ? o.h : {};
    s.tk = int(o.tk, 0, 1e9, 0); s.met = ids(o.met, 48); s.dis = ids(o.dis, 36); if (!s.dis.includes(1)) s.dis.unshift(1); s.dn = ids(o.dn, 12); s.er = bag(o.er, 12, 9); for (const w of s.dn) delete s.er[w];
    s.inv = bag(o.inv, 9); s.di = bag(o.di, 12); s.ck = bag(o.ck, 12, 9999); s.fr = int(o.fr, 0, 2, 0); s.sh = int(o.sh, 0, 1e6, 0); s.rv = int(o.rv, 0, 1e12, 0); s.ap = int(o.ap, -1, 1e7, -1);
    if (o.ml && Number.isInteger(o.ml.d) && o.ml.d >= 1 && o.ml.d <= 12 && fin(o.ml.t) && o.ml.t > 0) s.ml = { d: o.ml.d, t: Math.min(900, Math.round(o.ml.t * 10) / 10) };
    s.h.n = int(h.n, 0, 1e9, 0); s.h.ca = ids(h.ca, 14); s.h.dn = bag(h.dn, 14, 9999); if (Array.isArray(h.rk)) s.h.rk = h.rk.filter(k => typeof k === 'string' && k.length <= 40).slice(-32);
    if (Array.isArray(h.l)) for (const e of h.l) { if (!e || !Number.isInteger(e.c) || e.c < 1 || e.c > 14 || s.h.l.length >= 3 || s.h.l.some(x => x.c === e.c)) continue; const n = int(e.s, 1, 1e9, 0); if (!n) continue; s.h.n = Math.max(s.h.n, n); const k = typeof e.k === 'string' && e.k && e.k.length <= 40 ? e.k : ''; s.h.l.push({ s: n, c: e.c, at: int(e.at, 0, 1e14, 0), k, f: e.f ? 1 : 0 }); }
    s.h.tr = s.h.l.some(e => e.s === h.tr) ? h.tr : 0;
    s.s = { op: int(q.op, 0, 31, 0), bt: int(q.bt, 0, 4095, 0), cl: int(q.cl, 0, 4095, 0), th: q.th ? 1 : 0, lt: int(q.lt, 0, 48, 0), lp: q.lp ? 1 : 0, lq: int(q.lq, 0, 255, 0), nt: int(q.nt, 0, 2, 0), b0: int(q.b0, -1, 12, o.old ? -1 : 0) };
    { const g = o.g && typeof o.g === 'object' ? o.g : {}; s.g = { m: int(g.m, 0, 2, 0), l: int(g.l, 0, 0xFFFFFF, 0), t: ids(g.t, 36), f: int(g.f, 0, 0xFFFFFF, 0), n: int(g.n, -1, 12, -1) }; }
    if (o.rc && typeof o.rc === 'object') { const r = int(o.rc.run, 1000, 6e6, 0); if (r) s.rc.run = r; }
    return s;
  }
  /* the live branch (made if a build without it saved last) */
  const at = () => { if (typeof st === 'undefined' || !st) return null; if (!st.pt || st.pt.v !== V || !st.pt.g) st.pt = clean(st.pt); return st.pt; };
  /* written now, not in a second: money or goods have moved */
  const commit = () => { try { if (typeof saveLocalNow === 'function') saveLocalNow(); if (typeof saveSoon === 'function') saveSoon(); if (typeof updateHud === 'function') updateHud(); } catch (e) {} };
  const soon = () => { try { if (typeof saveSoon === 'function') saveSoon(); } catch (e) {} };
  return { V, CAP, fresh, clean, at, commit, soon };
})();
