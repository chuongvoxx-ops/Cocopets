/* ---------- AF_CHEST: the fifty chests of the Ancient Forest (docs/FOREST-TRIALS.md, part B) ----------
     WHICH    four kinds by land and worth: bark and rope, shell and brass, carved stone and gold, and the elders' own for the last eight.
     GUARDS   twelve beasts of the land at the first, thirty at the last, one stronger leader among them, standing round it (AF_TRIALS.pack, role 'post'). They are there while
              the pet is near and wait where they stood when it goes; one that fell stays down for this visit. While one lives a seal of light lies on the chest.
     LOOT     loot(place, dice): crystals, 120 at the easiest to 500 at the hardest and never the same, and one or two things out of the game's own tables. AF_TRIALS.pay
              gives it, once for ever, in the same step as the mark in the save; the chest then stands open and empty on the field.
     OPENING  the seal breaks with the last guard; the lid sticks, gives, flies up and falls back; light; what was in it comes out one after the other and goes to the pet.
   The chances are nowhere shown to the player. ---------- */
const AF_CHEST = (() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, cl = (v, a, b) => (v < a ? a : v > b ? b : v), COUNT = 50;
  const landOf = P => { try { const b = AF.D.districts[P.d - 1].band; return b === 'Shorelines' ? 0 : b === 'Lower Forest' ? 1 : 2; } catch (e) { return 1; } };
  /* 0 bark, 1 shell, 2 stone, 3 the elders' */
  const design = P => { const L = landOf(P); return P.n > COUNT - 8 ? 3 : L === 0 ? (P.n % 3 === 0 ? 0 : 1) : L === 1 ? (P.n % 3 === 0 ? 2 : 0) : P.n % 4 === 0 ? 0 : 2; };
  const guards = P => 12 + Math.round((P.n - 1) / (COUNT - 1) * 18);

  /* ======================= what is in it ======================= */
  const crystals = (P, R) => Math.round(cl(120 + (P.n - 1) / (COUNT - 1) * 300 + (R() - 0.35) * (50 + P.n * 1.6), 120, 500) / 5) * 5;
  /* [kind, weight]: gear a little more often the deeper one is */
  const KIND = l => [['weapon', 14 + l], ['armour', 12 + l], ['headgear', 11 + l], ['bracelet', 8], ['food', 18], ['mat', 16], ['part', 12], ['gem', 11], ['card', 9 + l], ['stones', 3 + l]];
  const pickW = (L, r) => { let x = r * L.reduce((a, q) => a + q[1], 0); for (const q of L) { x -= q[1]; if (x < 0) return q[0]; } return L[L.length - 1][0]; };
  function thing(kind, P, R) { const l = P.level, n = Math.max(1, l * 5), rank = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3][l], up = Math.min(5, rank + (R() < 0.18 ? 1 : 0)), int = k => Math.floor(R() * k), D = typeof AF !== 'undefined' ? AF.D : null;
    if (kind === 'weapon' && typeof wepNew === 'function') return { weapon: wepNew(wepPick(l >= 9 ? (R() < 0.35 ? 5 : 4) : l >= 5 ? (R() < 0.45 ? 4 : 3) : R() < 0.15 ? 4 : 3, R), 'clear', R) };
    if ((kind === 'armour' || kind === 'headgear' || kind === 'bracelet') && typeof rollAccessory === 'function') return { acc: rollAccessory(n, { t: kind === 'headgear' ? 'necklace' : kind, min: up, R }) };
    if (kind === 'food' && typeof SNACKS !== 'undefined') { const L = l < 4 ? [['sunberry', 30], ['carrot', 26], ['pumpkin', 20], ['starfruit', 12], ['soda', 12]] : l < 8 ? [['pumpkin', 24], ['starfruit', 26], ['ambrosia', 18], ['hearttart', 14], ['tea', 10]] : [['starfruit', 22], ['ambrosia', 24], ['honeycomb', 18], ['hearttart', 16], ['sundae', 10]], f = pickW(L.filter(q => SNACKS[q[0]]), R()); return { food: f, n: ({ sunberry: 6, carrot: 5, pumpkin: 3, starfruit: 2 }[f] || 1) + (l > 6 && SNACKS[f].farm ? 2 : 0) }; }
    if (kind === 'gem' && typeof GEMS !== 'undefined') return { gem: ['quartz', 'amethyst', 'citrine', 'emerald', 'sapphire', 'starstone'][Math.min(5, Math.floor(l / 2.4) + int(2))], n: 1 + (l > 5 ? int(2) : 0) };
    if (kind === 'card' && typeof rollCardId === 'function') return { card: rollCardId(R, l < 4 ? (R() < 0.6 ? 'common' : 'rare') : l < 8 ? (R() < 0.7 ? 'rare' : 'epic') : R() < 0.75 ? 'epic' : 'legend') };
    if (kind === 'stones') return { stones: 1 + (l > 7 ? 1 : 0) };
    if (kind === 'part' && D) { const L = AF_TRIALS.land(P.d); return R() < 0.5 ? { item: 'af_gem_' + L.els[int(Math.min(3, L.els.length))], n: 2 + Math.floor(l / 2) } : { item: 'af_part_' + D.species[L.sps[int(Math.min(3, L.sps.length))]].id, n: 2 + Math.floor(l / 3) }; }
    if (typeof wepMatRoll === 'function') { const c = {}; for (let i = 0; i < 1 + Math.floor(l / 4); i++) for (const id of wepMatRoll(n, l > 6 ? 'boss' : 'lesser', R)) c[id] = (c[id] || 0) + 1; const k = Object.keys(c)[0]; if (k) return { mat: k, n: c[k] }; }
    return { coins: 250 + 60 * l }; }
  function loot(P, dice) { const R = () => dice.next(), list = [], k1 = pickW(KIND(P.level), R()); list.push(thing(k1, P, R)); if (R() < 0.45 + 0.05 * P.level) list.push(thing(pickW(KIND(P.level).filter(q => q[0] !== k1), R()), P, R)); list.push({ coins: Math.round((120 + 45 * P.level) * (0.8 + 0.5 * R()) / 10) * 10 }); return { crystals: crystals(P, R), list }; }

  /* ======================= one chest's life in this visit ======================= */
  const REC = new Map(); let live = null;
  const rec = P => { let r = REC.get(P.id); if (!r) REC.set(P.id, r = { left: guards(P), pack: null, due: null, ready: false, openT: -1, brokeT: -1, out: null }); return r; };
  /* where a guard stands: rings about the chest, the leader before it */
  function post(P, i, n) { if (!i) return [P.x, P.y + 1.45]; const k = i - 1, m = n - 1, in1 = Math.min(m, Math.round(m * 0.42)), ring = k < in1 ? 0 : 1, a = ring ? (k - in1) / Math.max(1, m - in1) * TAU + 0.2 : k / in1 * TAU + PI / 2 + PI / in1, r = (ring ? 3.05 : 1.95) + 0.16 * Math.sin(i * 7.1); return [P.x + Math.cos(a) * r, P.y + Math.sin(a) * r]; }
  function part(X, made, S) {
    void S; const me = X.me, g = X.g, near = []; REC.clear(); live = { X, made }; let T0 = 0; const off = typeof AF !== 'undefined' && AF.on ? AF.on('af:trial:pay', e => { const P = AF_TRIALS.place(e && e.id); if (P && P.kind === 'chest') { const r = rec(P); r.out = e.lines || []; r.sum = e.crystals; r.payT = g.t; } }) : null;
    const dist = P => Math.hypot(me.x - P.x, me.y - P.y);
    function fell(P, r) { r.left = Math.max(0, r.left - 1); if (!r.left) { r.brokeT = g.t; try { if (X.sfx && X.sfx.note) { X.sfx.note(660, 0.12, 'sine', 0.14); X.sfx.note(990, 0.22, 'sine', 0.12); } X.ring(P.x, P.y - 0.2, 0.3, 2.6, 0.7, '#CFE2FF', 0.18); } catch (e) {} } }
    function call(P, r) { const n = guards(P); if (!r.pack) { r.pack = AF_TRIALS.pack(X, made, { n: P.level, land: P.d, hp: 1.5, dmg: 0.9 }); if (!r.pack) return; const full = r.left === n; r.due = []; for (let i = 0; i < r.left; i++) r.due.push(full ? i : i + 1); }
      for (let k = 0; k < 2 && r.due.length; k++) { const i = r.due.shift(), [x, y] = post(P, i, n), m = r.pack.add('land', x, y, { role: 'post', leader: i === 0, wake: 5.2, on: () => fell(P, r) }); if (!m) { r.due.push(i); r.miss = (r.miss || 0) + 1; if (r.miss > 60) { r.due.length = 0; r.left = r.pack.alive(); } break; } } r.ready = !r.due.length; }
    function away(P, r) { if (r.pack) { r.pack.clear(true); r.pack = null; r.due = null; r.ready = false; } }
    return {
      slow() { near.length = 0; for (const P of AF_TRIALS.of('chest')) { const d = dist(P), r = REC.get(P.id); if (d < 34) near.push(P); if (r && r.pack && (d > 32 || AF_TRIALS.done(P.id))) away(P, r); else if (r && r.pack && d > 15 && r.pack.roused) r.pack.calm(); } },
      update(dt) { void dt; if (typeof AF_RELIC !== 'undefined') AF_RELIC.tick(3); T0 = (T0 + 1) % 3; if (T0) return; for (const P of near) { if (AF_TRIALS.done(P.id)) continue; const r = rec(P); if (!r.left) continue; if (dist(P) < 21 || r.due) call(P, r); } },
      drawOver() {}, destroy() { if (off) off(); for (const [id, r] of REC) away(AF_TRIALS.place(id), r); REC.clear(); if (live && live.X === X) live = null; if (typeof AF_RELIC !== 'undefined') AF_RELIC.free(); },
    }; }
  const can = P => { if (AF_TRIALS.done(P.id)) return false; const r = rec(P); return r.left > 0 ? { ready: false, label: 'Sealed', note: r.left === 1 ? 'One guard is left' : `${r.left} guards are left` } : true; };
  /* the opening: paid at the moment the lid gives */
  const GIVE = 0.42; function make(T) { const r = rec(T.P); if (AF_TRIALS.done(T.P.id) || r.left > 0) return null; r.openT = T.X.g.t; r.out = null; let done = false; try { T.snd('note', 180, 0.10, 'triangle', 0.18); } catch (e) {} return { update() { if (!done && T.t >= GIVE) { done = true; try { T.snd('note', 520, 0.10, 'sine', 0.14); T.X.ring(T.P.x, T.P.y - 0.2, 0.2, 1.8, 0.5, '#FFE7A8', 0.22); } catch (e) {} T.win(); } }, stop(won) { if (!won) r.openT = -1; } }; }

  /* ======================= drawing ======================= */
  const FR = [0, 0.10, 0.18, 0.25, 0.33, 0.44, 0.62], IMG = new Map();
  const SVGNS = s => s.replace(/<svg /, '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ').replace(/var\(--pet-line\)/g, '#2A2230');
  function image(key, get) { let m = IMG.get(key); if (m === undefined) { m = null; try { const s = get(); if (s && typeof Image !== 'undefined') { const q = /src="([^"]+)"/.exec(s); m = new Image(); m.src = /^\s*<svg/.test(s) ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVGNS(s)) : q ? q[1].replace(/&amp;/g, '&') : s; } } catch (e) { m = null; } if (IMG.size > 40) IMG.clear(); IMG.set(key, m); } return m && m.complete && m.naturalWidth ? m : null; }
  /* the picture of one thing (a line of AF_TRIALS.pay) */
  function thingPic(l) { if (l.icon === 'gear' && l.acc) return image('a' + l.acc.u, () => accSVG(l.acc)); if (l.icon === 'gear' && l.weapon) return image('w' + l.weapon.d, () => (typeof wepArtURL === 'function' ? wepArtURL(l.weapon.d) : typeof WEP_ART !== 'undefined' && WEP_ART[l.weapon.d] && typeof WEP_ART[l.weapon.d] === 'string' ? WEP_ART[l.weapon.d] : '')); if (l.icon === 'food') return image('f' + l.id, () => SNACK_SVG[l.id]); if (l.icon === 'gem') return image('g' + l.id, () => gemSVG(l.id)); if (l.icon === 'mat') return image('m' + l.id, () => wepMatSVG(l.id, 36)); if (l.icon === 'coin') return image('coin', () => ICON.coin); if (l.icon === 'stone') return image('stone', () => ICON.fusion); return null; }
  const RANKC = ['#D6DEE8', '#A6E8A0', '#8FC4FF', '#D0A8FF', '#FFCB73', '#FF9FE4'];
  /* what the picture shows now: { pic: 'shut' | 'open' | 'empty', f, seal 0..1, lit 0..1, u: seconds since it was opened } */
  function look(P, state, t) { const r = REC.get(P.id), done = state === 'done' || state === 'cleared', u = r && r.openT >= 0 ? t - r.openT : -1; if (u >= 0 && u < 3.4) { let f = 0; while (f < FR.length - 1 && u >= FR[f + 1]) f++; return { pic: u > 1.9 ? 'empty' : 'open', f, seal: 0, lit: cl(u / 0.3, 0, 1) * (1 - cl((u - 1.5) / 1.6, 0, 1)), u }; } if (done) return { pic: 'empty', f: 0, seal: 0, lit: 0, u: -1 }; const left = r ? r.left : guards(P), b = r && r.brokeT >= 0 ? t - r.brokeT : -1; return { pic: 'shut', f: 0, seal: left > 0 ? 1 : b >= 0 && b < 0.7 ? 1 - b / 0.7 : 0, burst: left > 0 ? 0 : b >= 0 && b < 0.7 ? b / 0.7 : 0, lit: left > 0 ? 0.18 : 0.45, u: -1 }; }
  /* the things that come out, over everything (30t7 calls it with the chest at 0, 0): each up on an arc, a breath in the air, then to the pet */
  function things(c, P, t, T, mote) { const r = REC.get(P.id); if (!r || !r.out || r.openT < 0 || !live) return; const L = r.out, me = live.X.me, t0 = r.payT; for (let i = 0; i < L.length && i < 5; i++) { const u = t - t0 - 0.12 - i * 0.24; if (u <= 0 || u > 1.9) continue; const l = L[i], im = thingPic(l), col = l.icon === 'gear' ? RANKC[cl(l.r | 0, 0, 5)] : '#FFE6A8', k = cl(u / 0.45, 0, 1), e = 1 - (1 - k) * (1 - k), v = cl((u - 1.25) / 0.55, 0, 1), w = v * v, sx = (i - (Math.min(5, L.length) - 1) / 2) * 0.62, hx = sx * e * T, hy = (-0.35 - 1.25 * e + 0.05 * Math.sin(u * 5 + i)) * T, px = (me.x - P.x) * T, py = (me.y - P.y - 0.45) * T, x = hx + (px - hx) * w, y = hy + (py - hy) * w, s = T * 0.30 * (0.4 + 0.6 * k) * (1 - 0.7 * w);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.85 * (1 - w); const m = mote(col), q = s * (im ? 2.1 : 1.6); c.drawImage(m, x - q, y - q, q * 2, q * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; if (im) c.drawImage(im, x - s, y - s, s * 2, s * 2); } c.globalAlpha = 1; }
  if (typeof AF_TRIALS !== 'undefined' && AF_TRIALS.game) AF_TRIALS.game('chest', make, { arena: false, reach: 2.1, can, part });
  return { loot, design, landOf, guards, look, things, post, rec, REC, thing, KIND, crystals, can, COUNT };
})();
