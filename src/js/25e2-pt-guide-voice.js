/* ---------- PT_GUIDE_VOICE: when Tilly speaks, and what (v720). Pure: no page, no drawing; `now` is in seconds. ----------
   One pending wish at most: want(moment, now, { ttl, pr }) puts it down, take(now, ok) turns it into words when it may be said:
     at most one in 45 s (120 s and only what helps on "fewer"; nothing on "off") · the same line never twice in a row, and none again before its moment's others are used up · each moment rests for its own while (REST)
   mode  st.pt.g.m: 0 on, 1 fewer, 2 off        first times  st.pt.g: l the lands (bits), t the stops, f the moments' first lines (bits), n the seals she last counted (-1: not yet)
   her: true her own words, false the notebook's plain ones (PT_GUIDE_TEXT.plain). ---------- */
const PT_GUIDE_VOICE = (() => {
  const T = PT_GUIDE_TEXT, GAP = [45, 120, 1e9], LANDS = ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'caldera'];
  const MOMENTS = ['first', 'stage', 'boss', 'warn', 'hp', 'limit', 'mp', 'gate', 'puzzle', 'chest', 'exit', 'idle', 'again', 'down', 'level', 'perfect', 'lost', 'elite', 'sealed', 'tower', 'forest', 'trial', 'town', 'night'];   /* (a moment's place is its bit in the save: new ones go to the end) */
  const REST = { stage: 0, boss: 60, warn: 150, hp: 120, limit: 240, mp: 240, gate: 180, puzzle: 60, chest: 120, exit: 90, idle: 150, again: 0, down: 90, level: 240, perfect: 300, lost: 60, elite: 300, sealed: 0, tower: 600, forest: 900, trial: 0, town: 240, night: 900, first: 0 };
  const FEWER = new Set(['first', 'boss', 'warn', 'hp', 'limit', 'gate', 'lost', 'again', 'land', 'stop', 'sealed']);
  const S = { last: -1e9, line: '', wish: null, said: {}, rest: {}, n: 0 };
  const G = () => { const s = typeof PT_SAVE !== 'undefined' ? PT_SAVE.at() : null; return s ? s.g : null; }, mode = () => { const g = G(); return g ? g.m : 0; };
  const reset = () => { S.last = -1e9; S.line = ''; S.wish = null; S.said = {}; S.rest = {}; S.n = 0; };
  /* a wish: a moment's name, 'land:<rift>:<1..3>' or 'stop:<id>'. A weightier one takes the place of a lighter one */
  function want(m, now, o) { const pr = (o && o.pr) || 1, ttl = (o && o.ttl) || 6, k = m.split(':')[0], md = mode(); if (md === 2 || (md === 1 && !FEWER.has(k))) return false; if (S.rest[m] > now) return false; if (S.wish && S.wish.until > now && S.wish.pr > pr) return false; if (now + ttl < S.last + GAP[md]) return false; S.wish = { m, until: now + ttl, pr }; return true; }
  /* the line for a moment, and the note that it was said */
  function pick(m, her, rnd) { const g = G(), p = m.split(':');
    if (p[0] === 'land') { const i = LANDS.indexOf(p[1]) * 3 + (+p[2] - 1), L = T.lands[p[1]]; if (!her || !L || !g || (g.l >> i & 1)) return null; const s = L[+p[2] - 1]; return s ? { s, done: () => { g.l |= 1 << i; } } : null; }
    if (p[0] === 'stop') { const id = +p[1], s = T.town[id]; if (!her || !s || !g || g.t.includes(id)) return null; return { s, done: () => { g.t.push(id); } }; }
    const L = (her ? T.say : T.plain)[m]; if (!L) return null; const bit = MOMENTS.indexOf(m), k = (her ? '' : 'n:') + m; if (her && g && !(g.f >> bit & 1)) return { s: L[0], done: () => { g.f |= 1 << bit; S.said[k] = 1; } };
    if (m === 'first') return null; let used = S.said[k] || 0; if (used === (1 << L.length) - 1) used = 0; const free = []; for (let i = 0; i < L.length; i++) if (!(used >> i & 1) && (L[i] !== S.line || L.length === 1)) free.push(i); if (!free.length) { used = 0; for (let i = 0; i < L.length; i++) if (L[i] !== S.line) free.push(i); } if (!free.length) return null;
    const i = free[Math.min(free.length - 1, Math.floor((rnd || Math.random)() * free.length))]; if (L[i] === S.line) return null; return { s: L[i], done: () => { S.said[k] = used | 1 << i; } }; }
  /* the wish's words if it may be said now, else null; ok false: not now (a warning near, a boss nearly down, a scene): the wish waits until its time is over */
  function take(now, ok, her, rnd) { const w = S.wish; if (!w) return null; if (now > w.until) { S.wish = null; return null; } const md = mode(); if (!ok || now - S.last < GAP[md]) return null; S.wish = null; const q = pick(w.m, her, rnd); if (!q) return null; q.done(); S.last = now; S.line = q.s; S.n++; const k = w.m.split(':')[0]; S.rest[w.m] = now + (REST[k] || 0); if (typeof PT_SAVE !== 'undefined') PT_SAVE.soon(); return { m: w.m, s: q.s, dur: Math.min(3, Math.max(2.2, 1.2 + q.s.length * 0.026)) }; }
  const drop = () => { S.wish = null; };
  /* the wish was not shown after all (no free place on the screen): it may come again */
  const back = () => { S.last = -1e9; };
  const set = m => { const g = G(); if (!g) return; g.m = m === 1 || m === 2 ? m : 0; S.wish = null; if (typeof PT_SAVE !== 'undefined') PT_SAVE.soon(); };
  return { MOMENTS, LANDS, GAP, REST, FEWER, want, take, back, pick, mode, set, reset, drop, get wish() { return S.wish; }, get last() { return S.last; }, get said() { return S.n; } };
})();
