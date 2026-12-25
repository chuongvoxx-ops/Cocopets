/* ---------- AF_WARM: the great beasts' models made before they are seen (v637) ----------
   No boss is seen as its plain stand-in and none costs a long frame when it is put in the world: while a beast is on its way its meshes are made a shape at a
   time and its program is finished. Two kits: AF_BM (30g1a: Thornwake, Raku, Cantor, Vesperax) and AF_B2 (30g5a: Orivane, Sirocca, Nacrecoil); both give a
   generator (making) that this steps, and take a model back.
     WHO       five times a second, from the director's roster: a beast with a body first; then one in the pet's district or on its way there (the arrival is
               announced some seconds ahead); then one whose arena or road is within NEAR tiles of the pet. Three at most (as many as roam). A model made is held until
               its beast has been none of these for KEEP seconds, then its buffers and arrays go back
     HOW MUCH  FIGHT ms a frame while a beast or a pack is at the pet, ROAD ms while it travels, RUSH ms while a body already stands there unseen. A step is
               not begun that the last few say would run over
     A VEIL    a body put down before its model is there (a Traverse, a camp's journey, a load) stays unseen in its own dust and light, does nothing and strikes nobody,
               for VEIL_S at most; what is left then is made at once. Without WebGL2 there is no veil: the plain figure is that device's beast
   Pure but for the two kits and AF_ART: tests/_forest-boss-warm.js steps it in node. The module `bosses` calls tick() once a frame, veiled(b) and veil(c, b, V). ---------- */
const AF_WARM = (() => {
  const C = { NEAR: 70, FAR: 90, KEEP: 8, FIGHT: 2.6, ROAD: 6, RUSH: 14, VEIL_S: 1, MOST: 3 }, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const stats = { ms: 0, most: 0, steps: 0, made: 0, freed: 0, rushed: 0, last: '', worst: { program: 0, shape: 0, send: 0 } }, held = new Map(); let list = [], on = false, est = 0.3, doing = '';
  const idOf = sp => { const b = AF_DATA.bosses[sp]; return b ? b.id : ''; };
  /* a species' model whichever kit it is of: { range, made(), step() -> true when done, meshes(), free(), bytes() } */
  const KIT = {};
  function kit(id) {
    if (KIT[id]) return KIT[id]; const two = typeof AF_B2 !== 'undefined' && AF_B2.MODELS[id], one = typeof AF_BM !== 'undefined' && AF_BM.DEF[id];
    if (two) return (KIT[id] = { range: two.D.range || 'boss2' /* (vNEXT HD: a guest's own range) */, made: () => !!two.parts, job: () => two.job || (two.job = two.making()), done() { two.job = null; }, meshes: () => two.parts.map(p => p.g), free: () => two.free(), bytes: () => two.bytes() });
    if (one) return (KIT[id] = { range: 'boss1', made: () => !!one.mesh[1], job: () => one.job || (one.job = AF_BM.making(one, 1)), done() { one.job = null; }, meshes: () => [one.mesh[1]], free: () => AF_BM.release(id), bytes: () => AF_BM.bytes(id) });
    return null;
  }
  const gpu = () => typeof AF_ART !== 'undefined' && AF_ART.usable();
  const state = id => { let s = held.get(id); if (!s) held.set(id, s = { id, prog: false, sent: 0, at: 0, bad: false }); return s; };
  const ready = id => { const K = kit(id), s = held.get(id); return !K || !!(s && s.bad) || (K.made() && (!!(s && s.prog) || AF_ART.ready(K.range))); };
  /* one piece of work for a beast: its program looked after, a shape made, a mesh sent. false: nothing left to do now */
  function piece(id) {
    const K = kit(id), s = state(id); if (!K || s.bad) return false;
    try {
      if (!s.prog && !s.asked) { s.asked = true; doing = 'program'; if (AF_ART.ready(K.range)) s.prog = true; return true; }
      if (!K.made()) { s.sent = 0; doing = 'shape'; if (K.job().next().done) { K.done(); stats.made++; stats.last = id; } return true; }
      if (!s.prog) return false;
      if (AF_ART.sendMesh) { const M = K.meshes(); if (s.gen !== AF_ART.gen) { s.gen = AF_ART.gen; s.sent = 0; } if (s.sent < M.length) { doing = 'send'; AF_ART.sendMesh(M[s.sent++]); return true; } }
    } catch (e) { s.bad = true; K.done(); stats.last = id + ': ' + (e && e.message); }
    return false;
  }
  /* the work of a frame */
  function work(ms) {
    const t0 = now(); let t = t0, any = false; for (const s of held.values()) s.asked = false;
    for (const id of list) { while (t - t0 + est < ms) { if (!piece(id)) break; any = true; const n = now(), d = n - t; t = n; if (d > stats.worst[doing]) stats.worst[doing] = d; est = Math.max(d, est * 0.9, 0.05); if (est > ms * 0.8) est = ms * 0.8; stats.steps++; } if (t - t0 + est >= ms) break; }
    stats.ms = t - t0; if (any) stats.most = Math.max(stats.most, stats.ms); return stats.ms;
  }
  /* who is wanted: rows of the roster with where each is, the pet, its district. -> ids, the most pressing first */
  function wanted(rows, pet, d, bodies) {
    const L = []; for (const r of rows) { if (!kit(r.id)) continue; const far = Math.hypot(r.x - pet.x, r.y - pet.y), here = d > 0 && (r.at === d || r.to === d), own = bodies.includes(r.id); if (!own && !here && far > (held.has(r.id) ? C.FAR : C.NEAR)) continue; L.push([own ? 0 : here ? 1 : 2, far, r.id]); }
    for (const id of bodies) if (kit(id) && !L.some(q => q[2] === id)) L.push([0, 0, id]);
    L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const out = []; for (const q of L) if (!out.includes(q[2]) && out.length < C.MOST) out.push(q[2]); return out;
  }
  function want(ids, t) { list = ids; for (const id of ids) state(id).at = t; for (const [id, s] of held) { if (ids.includes(id) || t - s.at < C.KEEP) continue; held.delete(id); const K = kit(id); if (K) { K.free(); stats.freed++; } } }
  /* everything left for one beast, now */
  function finish(id) { const K = kit(id); if (!K || !gpu()) return; const s = state(id); stats.rushed++; try { if (!K.made()) { const J = K.job(); while (!J.next().done); K.done(); } if (!s.prog) s.prog = !!AF_ART.ready(K.range, true); if (!s.prog) s.bad = true; } catch (e) { s.bad = true; } }

  /* ---- in the stage: b a body's record of 30g ---- */
  let acc = 1, T0 = 0;
  function tick(X, made, bodies) {
    if (!gpu()) { on = false; return 0; } on = true; const g = X.g, me = X.me, dt = Math.max(0, Math.min(0.5, g.t - T0)); T0 = g.t; acc += dt;
    if (acc >= 0.2 || bodies.some(b => !held.has(b.spec.id))) { acc = 0; const H = made.hunt, W = made.world, w = W && W.where ? W.where(me.x, me.y) : null, rows = []; if (H && H.roster) for (const a of H.roster()) { const p = H.pos(a.id); if (p) rows.push({ id: idOf(a.sp), x: p.x, y: p.y, at: a.at || 0, to: a.to || 0 }); }
      want(wanted(rows, me, w ? w.d : 0, bodies.map(b => b.spec.id)), g.t); }
    let rush = false; for (const b of bodies) if (veiled(b, g)) rush = true;
    const fight = bodies.some(b => b.aggro || b.clash || b.R.c) || !!(made.pop && made.pop.bodies && made.pop.bodies().some(m => m.aggro && !m.dead)); return work(rush ? C.RUSH : fight ? C.FIGHT : C.ROAD);
  }
  /* is this body still unseen? (asked by its frame and by its drawing; decided once) */
  function veiled(b, g) {
    if (b.warm === 2) return false; if (!on || !kit(b.spec.id)) { return false; }
    if (ready(b.spec.id)) { b.warm = 2; b.seen = g.t; return false; }
    if (b.warm !== 1) { b.warm = 1; b.veilT = g.t; } if (g.t - b.veilT >= C.VEIL_S) { finish(b.spec.id); b.warm = 2; b.seen = g.t; return false; } return true;
  }
  /* what stands there meanwhile: dust turning on the ground, leaves, a light in the beast's own colour that grows */
  function veil(c, b, V, g) {
    const T = V.T, u = Math.min(1, (g.t - (b.veilT || g.t)) / C.VEIL_S), few = typeof st !== 'undefined' && !!st && !!st.lowFx, still = typeof reduceMotion !== 'undefined' && !!reduceMotion, n = few ? 6 : 16, r = (b.m.r + 0.8) * T, tt = still ? 0 : g.t; c.save();
    const q = c.createRadialGradient(V.X, V.Y - 0.5 * T, 0, V.X, V.Y - 0.5 * T, r * 1.5); q.addColorStop(0, b.spec.col.bar); q.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = 0.15 + 0.35 * u; c.fillStyle = q; c.beginPath(); c.arc(V.X, V.Y - 0.5 * T, r * 1.5, 0, 6.2832); c.fill();
    for (let i = 0; i < n; i++) { const a = i * 2.4 + tt * (2.2 + (i % 3) * 0.5), k = 0.35 + 0.65 * ((i * 0.37) % 1), x = V.X + Math.cos(a) * r * k, y = V.Y + Math.sin(a) * r * k * 0.7 - (0.2 + 0.9 * ((i * 0.61 + tt * 0.4) % 1)) * T; c.globalAlpha = 0.5 * Math.min(1, u * 5 + 0.3); c.fillStyle = i % 4 ? '#D9CDAE' : '#7F9F55'; c.beginPath(); if (i % 4) c.arc(x, y, (0.2 + 0.16 * ((i * 0.23) % 1)) * T, 0, 6.2832); else c.ellipse(x, y, 0.13 * T, 0.05 * T, a, 0, 6.2832); c.fill(); }
    c.restore();
  }
  function stop() { on = false; for (const id of held.keys()) { const K = kit(id); if (K) K.free(); } held.clear(); list = []; acc = 1; T0 = 0; est = 0.3; }
  return { C, stats, kit, ready, work, want, wanted, finish, tick, veiled, veil, stop, get on() { return on; }, get list() { return list; }, held };
})();
