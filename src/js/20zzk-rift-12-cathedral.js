/* ---------- Rift 12: The Cathedral of Uncreation (v484 XC) ----------
   The twelfth rift has swallowed a mountain and grown a cathedral round an unborn universe: monumental architecture that
   is also one enormous folded organism. Bone porcelain cracked with gold, near-black plum, tarnished gold, cold mint
   light, a restrained coral. Broad polished black floors hold stars far under their surface. Its identity is stable:
   the rift id stays 'threshold' (seals, checkpoints, the map and the Tower's rules are keyed on it); it is shown as
   "The Cathedral of Uncreation", its sigil as "Passage".
   Six stages, no generated floors and no mini bosses (the packs are finite and authored inside the sections):
     0 The City Inside the Coffin (trial, CATH_STAGES.COFFIN)      1 Irix, the Walking Cathedral (The Forecourt)
     2 The Orrery of Stillborn Worlds (trial, CATH_STAGES.ORRERY)  3 Ulthess, the Widow of Worlds (The Observatory Disc)
     4 The Funeral of Tomorrow (trial, CATH_STAGES.FUNERAL)        5 Orryg, the Unborn Infinity (The Birth Chamber, seal)
   Lands: 'coffincity' (stages 0, 1), 'orrery' (2, 3), 'funeral' (4, 5).
   Monsters: 'paradoxmite', 'choirlessmouth', 'worldleech', 'unbornpilgrim', 'coffinrunner' (rules below, plain 2D sprites
   here; the GPU models are CATH_BROOD's, 20zzk5).

   ======================= THE SHARED API (CATH.*) =======================
   Data
     CATH.PAL    BONE #E5DFC9 (BONE_HI, BONE_D), PLUM #171222 (PLUM_HI, PLUM_MID, PLUM_D), GOLD #B89A60 (GOLD_HI, GOLD_D),
                 MINT #9CF0DE (MINT_HI, MINT_D), CORAL #E58A87 (CORAL_HI, CORAL_D), LACQ (black lacquer), BRASS, INK, VOID.
                 Tells: PAL.TELL (coral: a hostile area), PAL.ORDER (gold: order badges, links), PAL.SAFE (mint: safe / yours).
     CATH.RES    { growth, heat, mist, light }: each { id, name, col, icon }.
     CATH.WORLDS { cinder, tide, prism, seed, maw, crown }: each { id, name, eats, makes, cue, col }; CATH.WORLD_ORDER (the
                 six), CATH.CAGED (cinder, tide, prism, seed: the four in Ulthess's abdomen and on the pylons).
                 CATH.feeds(a, b) -> a's output is b's input. CATH.consumerOf(res, set) -> the world of set (default CAGED)
                 that consumes res. CATH.circuit([w0, w1, w2, w3]) (clockwise sockets; null = empty) -> { ok, links: [{ from,
                 to, ok, res (what from makes), need (what to eats) }], seed, distinct }: ok only for a full four-world
                 circuit of different worlds that includes the Seed (every rotation of cinder, tide, prism, seed).
     CATH.GATES  ['N', 'E', 'S', 'W'] (clockwise) and CATH.GATE[k] { id, name, a (world angle: N up the screen), dx, dy, icon,
                 opp }.
     CATH.RECEIVERS { crown: accepts heat, root: accepts growth, eye: accepts light } (+ .text, the engraving);
     CATH.ECHO   ['veil', 'catch', 'ground'] and CATH.ECHO_INFO[k] { name, icon, text }.
     CATH.CONSTELLATION { stars: [{ x, y, s } x4 in -1..1], links } the ONE four-star figure of all three views;
                 CATH.constellation(c, x, y, w, { k, col, links }) paints it (w across).
     CATH.ARENAS { irix: { R: 18 }, ulthess: { R: 19 }, orryg: { R: 22, disc: 17, alcoves } } each with carve / start for
                 FIEND_DEFS (spread it into your define, or use your own and tell XE).
   Icons (canvas 2D, strokes in col, s across): CATH.icon(c, name, x, y, s, col, lw) -> true if drawn. Names: growth, heat,
     mist, light · gateN (a four-point star), gateE (a crescent), gateS (a chalice), gateW (an arch) · tooth / tooth1,
     tooth2, tooth3 · bell, eye (open), eyeClosed · crown, root (and eye: the receivers) · passage (the sigil: the key) ·
     veil, catch, ground · anchor · cw, ccw · star. CATH.emboss(c, name, x, y, s, dark, lit) the same cut into a surface.
     CATH.badge(c, x, y, s, n, col) an order badge ("1", "2", "3": sequence only, it never ticks).
     CATH.glow(c, x, y, r, col, a) a soft additive glow. CATH.label(c, text, x, y, size, col).
   The running context: every stage of the rift runs the rift's everyStage, one context per running game:
     CATH.ctx(X) -> C { X, t, fr (draw frame), holds, tells, waves, sockets, openings, packs, unwind 0..1 }.
     make() runs before everyStage, so things made in make() land in the same context. Bosses reach it with
     CATH.ctx({ g }) (any object carrying the game's g). CATH.is(X) -> this is a stage of the rift. CATH.lowFx().
   Hold rings (the pet stands in one: standing IS the action; leaving pauses it, never erases it)
     CATH.hold(X, { x, y, r, sym (an icon name), label, col, need (seconds; 0 = a step ring), drain (per second lost while
       away: default 0), active, socket (a leech may tether it), n (an order badge), onStep, onFull, onLeave }) -> h
       h: on, charge, full, charging, hi (light(on)), flash(ok), reset(), inside(x, y), leech. A suppressed ring (a leech's
       tether on it) takes no step and no charge and loses nothing. CATH.unhold(X, h).
   Tells (glow only, true areas, in the palette; an order badge when n is given; never a ticking number)
     CATH.tell(X, { shape, x, y, a, len, w, r0, r1, spread, a0, a1, t, n, dmg, src, fn, col, follow, soft, kind, by })
       shape 'lane' (from x, y along a: len long, w wide) | 'disc' (r1) | 'ring' (r0..r1) | 'cone' (len, half-angle spread) |
       'sector' (r0..r1 between a0..a1). t seconds until it resolves; on resolving the pet inside (not dodging) takes dmg
       from src, then fn(p, hit). Fields: t, lead, fired, done; p.cancel(). by: 'brood' marks a monster's own tell (its
       clock waits while the monster is stunned or frozen, and it is cancelled if the monster dies first).
       CATH.inTell(x, y, p, pad). CATH.wave(X, { x, y, r0, r1, dur, w, dmg, src, col }) a narrow ring pulse running outward.
   Leech sockets
     CATH.socket(X, { x, y, r, label }) -> s (or a hold made with socket: true). CATH.suppressed(s) -> a living leech's
     tether is on it (the interaction is paused locally; nothing completed is ever undone). s.immune = true ends it.
   Mouth openings
     CATH.opening(X, { x, y, a, sym }) -> a wall opening a choirless mouth pairs with (same tooth symbol; one is made on
     the nearest wall when none is free).
   Packs (finite, authored: four to six; a boss at most four)
     CATH.pack(X, ['paradoxmite', ...], { x, y, r, at: [[x, y], ...], tag, max, aggro, onClear, mon }) -> P { mons, done,
     alive(), clear() (recall the survivors: no kills, no loot; onClear is not called) }. CATH.packs(X).
   GPU hooks (all optional; the 2D drawing here is the complete fallback): CATH.gl = { ground(c, X), over(c, X) } called
     at the top of everyStage's drawGround / drawOver. Whoever draws one of my things on the GPU stamps it for the frame:
     thing.gpu = C.fr (holds, tells, waves, openings, sockets; for a monster's late shadow / tether / shield / lane
     m.gpu = C.fr). Whatever is not stamped this frame is drawn here in 2D, so a partial takeover never leaves a gap.
   Bosses: CATH.defArena(id, { R, carve, start, make }) (id 'irix' | 'ulthess' | 'orryg') registers the owner's arena; the
     stage's make calls make(X, self, H) -> the stage module. Until RIFT_FIENDS[id] exists the stage is a placeholder room.
   The seal: CATH.SEALING (the Passage Sigil); CATH.unwound(X) 0..1 once Orryg has fallen (the cathedral's perspectives
     unwinding: the model cities inert, the worlds quiet stone). The reward and the reveal are in 20zzk9. */
const CATH = { PAL: { BONE: '#E5DFC9', BONE_HI: '#FBF7EA', BONE_D: '#A9A28C', PLUM: '#171222', PLUM_HI: '#4A3C66', PLUM_MID: '#2A2238', PLUM_D: '#0B0812', GOLD: '#B89A60', GOLD_HI: '#E6CD92', GOLD_D: '#7A6338',
  MINT: '#9CF0DE', MINT_HI: '#DDFFF6', MINT_D: '#4FA898', CORAL: '#E58A87', CORAL_HI: '#F7BDB6', CORAL_D: '#A85A5C', LACQ: '#15121C', BRASS: '#C9A45A', INK: '#120D1C', VOID: '#07050C', TELL: '#E58A87', ORDER: '#E6CD92', SAFE: '#9CF0DE' } };
(() => {
  const TAU = Math.PI * 2, PI = Math.PI, P = CATH.PAL, { BONE, BONE_HI, BONE_D, PLUM, PLUM_HI, PLUM_MID, PLUM_D, GOLD, GOLD_HI, GOLD_D, MINT, MINT_HI, MINT_D, CORAL, CORAL_HI, CORAL_D, LACQ, BRASS, INK, VOID } = P;
  const { PROPS } = DunWorld, { LN, shade, stroke, lwOf, MP, EXT, NF } = DunArt;
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const rnd = s => { let x = (s * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const ell = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); };
  const ink = (c, lw) => { c.strokeStyle = LN; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
  const glow = (c, x, y, r, col, a) => { if (a <= 0.004 || r <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, Math.min(1, a)); blitSized(c, glowSprite(col), x - r, y - r, r * 2, r * 2); c.restore(); };
  const rgba = (h, a) => { const [r, g, b] = hexRGB(h); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a))})`; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const label = (c, s, x, y, size, col) => { c.save(); c.font = `800 ${Math.round(size)}px ${arcFont}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.65)'; c.fillStyle = col || '#FFFFFF'; c.strokeText(s, x, y); c.fillText(s, x, y); c.restore(); };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); };
  const cylG = (c, x0, x1, hi, lo) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, shadeC(hi, -0.1)); g.addColorStop(0.28, shadeC(hi, 0.12)); g.addColorStop(0.62, hi); g.addColorStop(1, lo); return g; };
  const sfx = (X, name, ...a) => { try { const f = X && X.sfx && X.sfx[name]; if (f) f(...a); } catch (e) {} };

  /* ======================= data ======================= */
  const RES = { growth: { id: 'growth', name: 'Growth', col: '#A9E39B', icon: 'growth' }, heat: { id: 'heat', name: 'Heat', col: CORAL, icon: 'heat' }, mist: { id: 'mist', name: 'Mist', col: '#B8C4EC', icon: 'mist' }, light: { id: 'light', name: 'Light', col: '#FBF0C4', icon: 'light' } };
  const WORLDS = {
    cinder: { id: 'cinder', name: 'Cinder', eats: 'growth', makes: 'heat', cue: 'Roots burn along an open red seam', col: '#E0705C' },
    tide: { id: 'tide', name: 'Tide', eats: 'heat', makes: 'mist', cue: 'Warm light enters a bowl-shaped ocean and vapour leaves', col: '#6FC7C9' },
    prism: { id: 'prism', name: 'Prism', eats: 'mist', makes: 'light', cue: 'A crystal globe condenses cloud into a white beam', col: '#DCE9FF' },
    seed: { id: 'seed', name: 'Seed', eats: 'light', makes: 'growth', cue: 'Broad leaves unfold around a pale core', col: '#A9E39B', life: true },
    maw: { id: 'maw', name: 'Maw', eats: 'mist', makes: 'heat', cue: 'A toothed ring exhales a short red plume', col: '#C96A6A' },
    crown: { id: 'crown', name: 'Crown', eats: 'heat', makes: 'light', cue: 'A broken gold crown shines as its interior heats', col: GOLD_HI } };
  for (const k in WORLDS) { WORLDS[k].consumes = WORLDS[k].eats; WORLDS[k].produces = WORLDS[k].makes; }   // (both spellings)
  const WORLD_ORDER = ['cinder', 'tide', 'prism', 'seed', 'maw', 'crown'], CAGED = ['cinder', 'tide', 'prism', 'seed'];
  const feeds = (a, b) => !!(WORLDS[a] && WORLDS[b] && WORLDS[a].makes === WORLDS[b].eats);
  const consumerOf = (res, set) => (set || CAGED).find(w => WORLDS[w].eats === res) || null;
  function circuit(list) { const n = list.length, links = []; for (let i = 0; i < n; i++) { const a = list[i], b = list[(i + 1) % n]; links.push({ from: a || null, to: b || null, ok: !!(a && b) && feeds(a, b), res: a ? WORLDS[a].makes : null, need: b ? WORLDS[b].eats : null }); }
    const have = list.filter(Boolean), distinct = new Set(have).size === have.length, seed = have.includes('seed'); return { ok: n === 4 && have.length === 4 && distinct && seed && links.every(l => l.ok), links, seed, distinct }; }
  const GATES = ['N', 'E', 'S', 'W'];
  const GATE = { N: { id: 'N', name: 'North', a: -PI / 2, dx: 0, dy: -1, icon: 'gateN', opp: 'S' }, E: { id: 'E', name: 'East', a: 0, dx: 1, dy: 0, icon: 'gateE', opp: 'W' }, S: { id: 'S', name: 'South', a: PI / 2, dx: 0, dy: 1, icon: 'gateS', opp: 'N' }, W: { id: 'W', name: 'West', a: PI, dx: -1, dy: 0, icon: 'gateW', opp: 'E' } };
  const GATE_ICON = { N: 'gateN', E: 'gateE', S: 'gateS', W: 'gateW' };
  const RECEIVERS = { crown: { id: 'crown', name: 'Crown', accepts: 'heat', icon: 'crown', text: 'Crown accepts Heat' }, root: { id: 'root', name: 'Root', accepts: 'growth', icon: 'root', text: 'Root accepts Growth' }, eye: { id: 'eye', name: 'Eye', accepts: 'light', icon: 'eye', text: 'Eye accepts Light' } };
  const ECHO = ['veil', 'catch', 'ground'];
  const ECHO_INFO = { veil: { id: 'veil', name: 'Veil', icon: 'veil', text: 'Veil blocks the opening discharge' }, catch: { id: 'catch', name: 'Catch', icon: 'catch', text: 'Catch holds the star the cracked seal releases' }, ground: { id: 'ground', name: 'Ground', icon: 'ground', text: 'Ground stops the final recoil' } };
  /* the one constellation: four stars in a shallow rising bow (low, high and largest, a little lower, low again) */
  const CONSTELLATION = { stars: [{ x: -1, y: 0.42, s: 0.72 }, { x: -0.2, y: -0.5, s: 1 }, { x: 0.38, y: -0.14, s: 0.82 }, { x: 1, y: 0.5, s: 0.7 }], links: [[0, 1], [1, 2], [2, 3]] };

  /* ======================= icons ======================= */
  const star4 = (c, x, y, r) => { c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.14, y - r * 0.14, x + r, y); c.quadraticCurveTo(x + r * 0.14, y + r * 0.14, x, y + r); c.quadraticCurveTo(x - r * 0.14, y + r * 0.14, x - r, y); c.quadraticCurveTo(x - r * 0.14, y - r * 0.14, x, y - r); c.closePath(); };
  const ICONS = {
    growth(c, r) { c.beginPath(); c.moveTo(0, r * 0.92); c.lineTo(0, -r * 0.02); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, r * 0.12); c.quadraticCurveTo(s * r * 0.12, -r * 0.78, s * r * 0.86, -r * (s < 0 ? 0.62 : 0.86)); c.quadraticCurveTo(s * r * 0.82, -r * 0.02, 0, r * 0.12); c.closePath(); c.stroke(); } },
    heat(c, r) { c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.55, -r * 0.35, r * 0.82, r * 0.1, r * 0.56, r * 0.56); c.quadraticCurveTo(r * 0.3, r * 0.98, 0, r * 0.95); c.quadraticCurveTo(-r * 0.3, r * 0.98, -r * 0.56, r * 0.56); c.bezierCurveTo(-r * 0.8, r * 0.1, -r * 0.32, -r * 0.1, -r * 0.26, -r * 0.46); c.quadraticCurveTo(-r * 0.06, -r * 0.16, r * 0.05, -r * 0.36); c.quadraticCurveTo(r * 0.1, -r * 0.7, 0, -r); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(0, r * 0.1); c.quadraticCurveTo(r * 0.3, r * 0.45, 0, r * 0.7); c.quadraticCurveTo(-r * 0.3, r * 0.45, 0, r * 0.1); c.stroke(); },
    mist(c, r) { for (let k = -1; k <= 1; k++) { c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, x = k * r * 0.56 + Math.sin(u * TAU * 1.25 + k * 1.3) * r * 0.17, y = r * 0.88 - u * r * 1.76; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } },
    light(c, r) { c.beginPath(); c.arc(0, 0, r * 0.32, 0, TAU); c.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56); c.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96); c.stroke(); } },
    gateN(c, r) { c.beginPath(); star4(c, 0, 0, r * 0.95); c.stroke(); },
    gateE(c, r) { c.beginPath(); c.arc(-r * 0.08, 0, r * 0.86, PI * 0.3, PI * 1.7); c.arc(r * 0.34, 0, r * 0.62, PI * 1.52, PI * 0.48, true); c.closePath(); c.stroke(); },
    gateS(c, r) { c.beginPath(); c.moveTo(-r * 0.82, -r * 0.8); c.lineTo(r * 0.82, -r * 0.8); c.lineTo(0, r * 0.36); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(0, r * 0.36); c.lineTo(0, r * 0.88); c.moveTo(-r * 0.42, r * 0.88); c.lineTo(r * 0.42, r * 0.88); c.stroke(); },
    gateW(c, r) { c.beginPath(); c.moveTo(-r * 0.66, r * 0.9); c.lineTo(-r * 0.66, -r * 0.22); c.arc(0, -r * 0.22, r * 0.66, PI, 0); c.lineTo(r * 0.66, r * 0.9); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-r * 0.3, r * 0.9); c.lineTo(-r * 0.3, -r * 0.12); c.arc(0, -r * 0.12, r * 0.3, PI, 0); c.lineTo(r * 0.3, r * 0.9); c.stroke(); },
    tooth(c, r, n) { n = n || 1; const w = r * (n === 1 ? 0.5 : n === 2 ? 0.36 : 0.27), gap = w * 2.25, x0 = -(n - 1) * gap / 2; c.beginPath(); c.moveTo(-r * 0.95, -r * 0.62); c.quadraticCurveTo(0, -r * 0.92, r * 0.95, -r * 0.62); c.stroke();
      for (let i = 0; i < n; i++) { const x = x0 + i * gap; c.beginPath(); c.moveTo(x - w, -r * 0.6); c.quadraticCurveTo(x - w * 0.9, r * 0.3, x, r * 0.86); c.quadraticCurveTo(x + w * 0.9, r * 0.3, x + w, -r * 0.6); c.closePath(); c.stroke(); } },
    tooth1(c, r) { ICONS.tooth(c, r, 1); }, tooth2(c, r) { ICONS.tooth(c, r, 2); }, tooth3(c, r) { ICONS.tooth(c, r, 3); },
    bell(c, r) { c.beginPath(); c.arc(0, -r * 0.74, r * 0.16, PI, 0); c.stroke(); c.beginPath(); c.moveTo(-r * 0.24, -r * 0.6); c.bezierCurveTo(-r * 0.3, -r * 0.1, -r * 0.66, r * 0.2, -r * 0.82, r * 0.52); c.lineTo(r * 0.82, r * 0.52); c.bezierCurveTo(r * 0.66, r * 0.2, r * 0.3, -r * 0.1, r * 0.24, -r * 0.6); c.quadraticCurveTo(0, -r * 0.82, -r * 0.24, -r * 0.6); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, r * 0.76, r * 0.15, 0, TAU); c.fill(); },
    eye(c, r) { c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.88, r, 0); c.quadraticCurveTo(0, r * 0.88, -r, 0); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.36, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.14, 0, TAU); c.fill(); },
    eyeClosed(c, r) { c.beginPath(); c.moveTo(-r, -r * 0.08); c.quadraticCurveTo(0, r * 0.66, r, -r * 0.08); c.stroke(); for (let k = -2; k <= 2; k++) { const u = (k + 2) / 4, x = -r * 0.7 + u * r * 1.4, y = r * 0.3 - Math.abs(k) * r * 0.1; c.beginPath(); c.moveTo(x, y - r * 0.05); c.lineTo(x + k * r * 0.07, y + r * 0.32); c.stroke(); } },
    crown(c, r) { c.beginPath(); c.moveTo(-r * 0.86, r * 0.62); c.lineTo(-r * 0.96, -r * 0.46); c.lineTo(-r * 0.42, r * 0.04); c.lineTo(0, -r * 0.82); c.lineTo(r * 0.42, r * 0.04); c.lineTo(r * 0.96, -r * 0.46); c.lineTo(r * 0.86, r * 0.62); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-r * 0.86, r * 0.34); c.lineTo(r * 0.86, r * 0.34); c.stroke(); },
    root(c, r) { c.beginPath(); c.moveTo(-r * 0.34, -r * 0.9); c.lineTo(r * 0.34, -r * 0.9); c.moveTo(0, -r * 0.9); c.lineTo(0, -r * 0.12); c.stroke(); for (const s of [-1, 0, 1]) { c.beginPath(); c.moveTo(0, -r * 0.12); c.quadraticCurveTo(s * r * 0.2, r * 0.4, s * r * 0.78, r * (s ? 0.86 : 0.96)); c.stroke(); } },
    passage(c, r) { c.save(); c.scale(r, r); c.beginPath(); c.moveTo(0.95, -0.4); c.arc(0.45, -0.4, 0.5, 0, TAU); c.moveTo(0.67, -0.4); c.arc(0.45, -0.4, 0.22, 0, TAU, true); c.moveTo(0.1, -0.1); c.lineTo(-0.9, 0.9); c.lineTo(-0.75, 1); c.lineTo(-0.58, 0.83); c.lineTo(-0.42, 0.98); c.lineTo(-0.3, 0.86); c.lineTo(-0.46, 0.7); c.lineTo(-0.3, 0.55); c.lineTo(-0.14, 0.7); c.lineTo(-0.02, 0.58); c.lineTo(-0.18, 0.42); c.lineTo(0.25, 0.0); c.closePath(); c.fill('evenodd'); c.restore(); },
    veil(c, r) { c.beginPath(); c.arc(0, r * 0.3, r * 0.88, PI, 0); c.stroke(); c.beginPath(); c.moveTo(-r * 0.88, r * 0.3); c.lineTo(-r * 0.88, r * 0.62); c.moveTo(r * 0.88, r * 0.3); c.lineTo(r * 0.88, r * 0.62); c.stroke(); c.beginPath(); c.arc(0, r * 0.36, r * 0.2, 0, TAU); c.fill(); },
    catch(c, r) { c.beginPath(); c.arc(0, -r * 0.02, r * 0.84, 0, PI); c.stroke(); c.beginPath(); c.moveTo(-r * 0.96, -r * 0.02); c.lineTo(r * 0.96, -r * 0.02); c.stroke(); c.beginPath(); star4(c, 0, -r * 0.5, r * 0.4); c.fill(); },
    ground(c, r) { c.beginPath(); c.moveTo(0, -r * 0.92); c.lineTo(0, r * 0.1); for (const [y, w] of [[0.1, 0.84], [0.46, 0.52], [0.82, 0.22]]) { c.moveTo(-r * w, r * y); c.lineTo(r * w, r * y); } c.stroke(); },
    anchor(c, r) { c.beginPath(); c.arc(0, 0, r * 0.56, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.2, 0, TAU); c.fill(); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); c.lineTo(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98); c.stroke(); } },
    cw(c, r) { c.beginPath(); c.arc(0, 0, r * 0.7, -PI * 0.75, PI * 0.6); c.stroke(); const a = PI * 0.6, x = Math.cos(a) * r * 0.7, y = Math.sin(a) * r * 0.7; c.beginPath(); c.moveTo(x - r * 0.36, y - r * 0.1); c.lineTo(x + r * 0.02, y + r * 0.26); c.lineTo(x + r * 0.26, y - r * 0.28); c.closePath(); c.fill(); },
    ccw(c, r) { c.save(); c.scale(-1, 1); ICONS.cw(c, r); c.restore(); },
    star(c, r) { c.beginPath(); star4(c, 0, 0, r); c.fill(); },
  };
  function icon(c, name, x, y, s, col, lw) { const f = ICONS[name]; if (!f) return false; c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = col || GOLD_HI; c.lineWidth = lw || Math.max(1.2, s * 0.085); c.lineCap = 'round'; c.lineJoin = 'round'; f(c, s / 2); c.restore(); return true; }
  function emboss(c, name, x, y, s, dark, lit) { const o = Math.max(0.8, s * 0.035), lw = Math.max(1.2, s * 0.085); icon(c, name, x + o, y + o, s, dark || 'rgba(10,6,18,.6)', lw); icon(c, name, x - o * 0.6, y - o * 0.6, s, lit || rgba(GOLD_HI, 0.85), lw * 0.75); }
  /* an order badge: an ivory disc, a gold rim, the number in plum. It marks sequence; nothing on it moves */
  function badge(c, x, y, s, n, col) { const r = s / 2; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = rgba(PLUM, 0.86); c.fill(); c.lineWidth = Math.max(1.5, r * 0.2); c.strokeStyle = col || GOLD_HI; c.stroke();
    c.font = `900 ${Math.round(r * 1.2)}px ${arcFont}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = BONE_HI; c.fillText(String(n), x, y + r * 0.06); c.restore(); }
  /* v492 JB: (the user: "remove the counting numbers in the targeted aoe area, it's distracting") a struck area's order shown by
     glow, never a digit: the next to land (the lowest order drawn last frame) a bright pulsing pearl of light with a white heart,
     the later ones a faint, smaller glow. One per area, at its badge's old place. (Puzzle plates and receivers keep their numbers.) */
  const OG = { k: null, w: 0, min: 1e9, prev: 1e9 };
  function orderGlow(c, x, y, s, n, col) {
    const fk = typeof arc !== 'undefined' && arc ? arc.last : 0, now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (fk !== OG.k || now - OG.w > 60) { OG.k = fk; OG.prev = OG.min; OG.min = 1e9; } OG.w = now;
    const v = +n || 1; OG.min = Math.min(OG.min, v); CATH.ogN = (CATH.ogN || 0) + 1;   /* (a count for the tests) */
    const next = v <= Math.min(OG.prev, OG.min), cc = typeof col === 'string' && col[0] === '#' ? col : GOLD_HI;
    const rm = typeof reduceMotion !== 'undefined' && reduceMotion, pu = rm ? 0.9 : 0.8 + 0.2 * Math.sin(now / 1000 * 6);
    if (next) { glow(c, x, y, s * 1.6, cc, 0.85 * pu); glow(c, x, y, s * 0.75, cc, 1); glow(c, x, y, s * 0.42, '#FFFFFF', 0.95 * pu); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 * pu; blitSized(c, shockSprite(cc), x - s * 0.95, y - s * 0.95, s * 1.9, s * 1.9); c.restore(); }
    else { glow(c, x, y, s * 0.95, cc, 0.42); glow(c, x, y, s * 0.42, cc, 0.5); } }
  function constellation(c, x, y, w, o) { o = o || {}; const k = o.k == null ? 0.6 : o.k, col = o.col || MINT_HI, h = w / 2, S = CONSTELLATION, pt = s => [x + s.x * h, y + s.y * h * 0.62]; c.save();
    if (o.links !== false) { c.strokeStyle = rgba(GOLD_HI, 0.25 + 0.45 * k); c.lineWidth = Math.max(0.8, w * 0.006); c.beginPath(); for (const [a, b] of S.links) { const p = pt(S.stars[a]), q = pt(S.stars[b]); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.stroke(); }
    for (const s of S.stars) { const p = pt(s), r = w * 0.07 * s.s; glow(c, p[0], p[1], r * 2.6, col, 0.25 + 0.5 * k); c.fillStyle = GOLD_HI; c.beginPath(); star4(c, p[0], p[1], r); c.fill(); c.fillStyle = col; c.beginPath(); star4(c, p[0], p[1], r * 0.5); c.fill(); }
    c.restore(); }
  CATH.orderGlow = orderGlow;   /* v492 JB */
  Object.assign(CATH, { RES, WORLDS, WORLD_ORDER, CAGED, feeds, consumerOf, circuit, GATES, GATE, GATE_ICON, RECEIVERS, ECHO, ECHO_INFO, CONSTELLATION, ICONS, icon, emboss, badge, constellation, glow, label, lowFx, star4 });

  /* ======================= the running context ======================= */
  const CTX = new WeakMap(); let CUR = null;
  function ctx(X) { let C = CTX.get(X.g); if (!C) { C = { X, t: 0, fr: 0, live: false, holds: [], tells: [], waves: [], sockets: [], openings: [], packs: [], packN: 0, unwind: 0, unwinding: false }; CTX.set(X.g, C); } CUR = C; return C; }
  const is = X => !!(X && X.F && X.F.rift && X.F.rift.id === 'threshold' && !X.F.rift.gate);
  const walkT = (X, x, y) => { const M = X.M, tx = Math.floor(x), ty = Math.floor(y); if (!M || tx < 0 || ty < 0 || tx >= M.MW || ty >= M.MH) return false; const t = M.G[ty * M.MW + tx]; return t !== T_SOLID && t !== T_GAP; };
  /* how far a straight run from (x, y) along a stays on the floor (at most max) */
  function reach(X, x, y, a, max, step) { step = step || 0.25; let d = 0; const cx = Math.cos(a), cy = Math.sin(a); while (d + step <= max && walkT(X, x + cx * (d + step), y + cy * (d + step))) d += step; return d; }

  /* ---- hold rings ---- */
  function suppressed(s) { const m = s && s.leech; if (!m) return false; if (m.dead || m.hp <= 0 || m.tether !== s) { s.leech = null; return false; } return true; }
  function hold(X, o) { const C = ctx(X); const h = Object.assign({ kind: 'hold', x: 0, y: 0, r: 1.2, sym: null, label: '', col: null, need: 0, drain: 0, charge: 0, full: false, on: false, was: false, active: true, hi: false, hiK: 0, socket: false, leech: null, flashT: 0, flashOk: true, n: null, gpu: -1 }, o);
    h.inside = (x, y) => Math.hypot(x - h.x, y - h.y) < h.r; h.light = on => { h.hi = !!on; return h; }; h.flash = ok => { h.flashT = 0.45; h.flashOk = ok !== false; }; h.reset = () => { h.charge = 0; h.full = false; h.flashT = 0; };
    Object.defineProperty(h, 'charging', { get: () => h.active && h.on && !h.full && !suppressed(h), configurable: true });
    C.holds.push(h); if (h.socket) C.sockets.push(h); return h; }
  function unhold(X, h) { const C = ctx(X); let i = C.holds.indexOf(h); if (i >= 0) C.holds.splice(i, 1); i = C.sockets.indexOf(h); if (i >= 0) C.sockets.splice(i, 1); h.gone = true; }
  function holdTick(C, h, dt) { const me = C.X.me, sup = suppressed(h); h.hiK += ((h.hi ? 1 : 0) - h.hiK) * Math.min(1, dt * 8); h.flashT = Math.max(0, h.flashT - dt);
    h.on = h.active && !me.dead && h.inside(me.x, me.y);
    if (h.on && !h.was && !sup && h.onStep) h.onStep(h); if (!h.on && h.was && h.onLeave) h.onLeave(h);
    if (h.need > 0 && !h.full) { if (h.on && !sup) { h.charge = Math.min(h.need, h.charge + dt); if (h.charge >= h.need) { h.full = true; h.flash(true); if (h.onFull) h.onFull(h); } } else if (!h.on && h.drain > 0) h.charge = Math.max(0, h.charge - h.drain * dt); }
    h.was = h.on; }
  function holdArt(c, X, h) { const T = X.Tz(), Xs = X.sx(h.x), Ys = X.sy(h.y), R = h.r * T, col = h.col || MINT, sup = suppressed(h), k = sup ? 0 : Math.max(h.hiK, h.full ? 0.6 : 0, h.on ? 0.5 : 0), lw = Math.max(1.2, T * 0.05);
    c.save(); c.translate(Xs, Ys); c.scale(1, 0.86);
    const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R); g.addColorStop(0, rgba(PLUM_D, 0.5)); g.addColorStop(0.8, rgba(PLUM_D, 0.36)); g.addColorStop(1, rgba(PLUM_D, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
    c.strokeStyle = rgba(GOLD, h.active ? 0.85 : 0.4); c.lineWidth = lw; c.beginPath(); c.arc(0, 0, R * 0.92, 0, TAU); c.stroke(); c.strokeStyle = rgba(GOLD_HI, h.active ? 0.5 : 0.2); c.lineWidth = lw * 0.6; c.beginPath(); c.arc(0, 0, R * 0.74, 0, TAU); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78); c.lineTo(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88); c.stroke(); }
    if (h.need > 0 && h.charge > 0) { c.strokeStyle = h.full ? GOLD_HI : col; c.lineWidth = lw * 2.2; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, R * 0.83, -PI / 2, -PI / 2 + TAU * clamp(h.charge / h.need, 0, 1)); c.stroke(); }
    if (k > 0.02) { glow(c, 0, 0, R * 1.5, col, 0.4 * k); c.strokeStyle = rgba(col, 0.8 * k); c.lineWidth = lw * 1.4; c.beginPath(); c.arc(0, 0, R * 0.98, 0, TAU); c.stroke(); }
    if (h.flashT > 0) { const u = 1 - h.flashT / 0.45; c.strokeStyle = rgba(h.flashOk ? GOLD_HI : CORAL, 1 - u); c.lineWidth = lw * 2 * (1 - u) + 1; c.beginPath(); c.arc(0, 0, R * (1 + u * 0.5), 0, TAU); c.stroke(); }
    c.restore();
    if (h.sym) icon(c, h.sym, Xs, Ys, R * 0.8, sup ? rgba(BONE_D, 0.6) : k > 0.3 ? MINT_HI : GOLD_HI);
    if (sup) { c.save(); c.setLineDash([T * 0.14, T * 0.12]); c.strokeStyle = rgba(CORAL_HI, 0.9); c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); c.ellipse(Xs, Ys, R * 1.04, R * 0.9, 0, 0, TAU); c.stroke(); c.restore(); label(c, 'TETHERED', Xs, Ys - R - T * 0.12, Math.max(10, T * 0.24), CORAL_HI); }
    else if (h.label && Math.hypot(X.me.x - h.x, X.me.y - h.y) < 5) label(c, typeof h.label === 'function' ? h.label(h) : h.label, Xs, Ys + R + T * 0.34, Math.max(10, T * 0.26), BONE_HI); }

  /* ---- tells ---- */
  function tell(X, o) { const C = ctx(X); const p = Object.assign({ shape: 'disc', x: 0, y: 0, a: 0, len: 6, w: 1.2, r0: 0, r1: 2, spread: 0.5, a0: 0, a1: PI / 2, t: 1.5, n: null, dmg: 0, src: null, fn: null, col: null, follow: null, soft: false, kind: '', by: '', fired: false, done: false, flashT: 0, gpu: -1 }, o);
    p.lead = p.t; p.cancel = () => { p.done = true; p.fired = true; }; C.tells.push(p); return p; }
  function inTell(x, y, p, pad) { pad = pad || 0; const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
    switch (p.shape) {
      case 'lane': { const ca = Math.cos(p.a), sa = Math.sin(p.a), u = dx * ca + dy * sa, v = -dx * sa + dy * ca; return u > -pad && u < p.len + pad && Math.abs(v) < p.w / 2 + pad; }
      case 'ring': return d > p.r0 - pad && d < p.r1 + pad;
      case 'cone': { let da = Math.atan2(dy, dx) - p.a; while (da > PI) da -= TAU; while (da < -PI) da += TAU; return d < p.len + pad && (Math.abs(da) < p.spread || d < pad + 0.3); }
      case 'sector': { let a = Math.atan2(dy, dx), a0 = p.a0, w = p.a1 - p.a0; let da = a - a0; while (da < 0) da += TAU; while (da >= TAU) da -= TAU; return d > p.r0 - pad && d < p.r1 + pad && da < w; }
      default: return d < p.r1 + pad; } }
  const heldMon = m => !!(m && (m.stun > 0 || m.freeze > 0));
  function tellTick(C, dt) { const X = C.X, me = X.me;
    for (const p of C.tells) { if (p.done) continue;
      if (p.fired) { p.flashT -= dt; if (p.flashT <= 0) p.done = true; continue; }
      if (p.by === 'brood' && p.src) { if (p.src.dead) { p.done = true; continue; } if (heldMon(p.src)) continue; }
      if (p.follow && p.t > 0.5) { p.x = p.follow.x; p.y = p.follow.y; }
      p.t -= dt; if (p.t > 0) continue;
      p.fired = true; p.flashT = 0.32; const hit = !me.dead && !me.dodge && inTell(me.x, me.y, p, me.r * 0.4);
      if (hit && p.dmg > 0) X.hurtPet(p.dmg, p.src); if (p.fn) p.fn(p, hit); }
    for (let i = C.tells.length - 1; i >= 0; i--) if (C.tells[i].done) C.tells.splice(i, 1);
    for (const w of C.waves) { w.t += dt; const u = clamp(w.t / w.dur, 0, 1); w.r = w.r0 + (w.r1 - w.r0) * u; if (!w.hit && w.dmg > 0 && !me.dead && !me.dodge && Math.abs(Math.hypot(me.x - w.x, me.y - w.y) - w.r) < w.w / 2 + me.r * 0.5) { w.hit = true; X.hurtPet(w.dmg, w.src); } if (u >= 1) w.done = true; }
    for (let i = C.waves.length - 1; i >= 0; i--) if (C.waves[i].done) C.waves.splice(i, 1); }
  function wave(X, o) { const C = ctx(X); const w = Object.assign({ x: 0, y: 0, r0: 0.5, r1: 5, dur: 0.9, w: 0.7, dmg: 0, src: null, col: null, t: 0, r: 0, hit: false, done: false, gpu: -1 }, o); w.r = w.r0; C.waves.push(w); return w; }
  /* a tell's outline, at scale s round its own anchor (screen pixels) */
  function tellPath(c, X, p, s) { const T = X.Tz(), Xs = X.sx(p.x), Ys = X.sy(p.y); s = s == null ? 1 : s; c.beginPath();
    if (p.shape === 'lane') { const ca = Math.cos(p.a), sa = Math.sin(p.a), L = p.len * T * s, W = p.w * T / 2, nx = -sa * W, ny = ca * W; c.moveTo(Xs + nx, Ys + ny); c.lineTo(Xs + ca * L + nx, Ys + sa * L + ny); c.lineTo(Xs + ca * L - nx, Ys + sa * L - ny); c.lineTo(Xs - nx, Ys - ny); c.closePath(); }
    else if (p.shape === 'ring') { c.arc(Xs, Ys, p.r1 * T, 0, TAU); if (p.r0 > 0) { c.moveTo(Xs + p.r0 * T, Ys); c.arc(Xs, Ys, p.r0 * T, 0, TAU, true); } }
    else if (p.shape === 'cone') { c.moveTo(Xs, Ys); c.arc(Xs, Ys, p.len * T * s, p.a - p.spread, p.a + p.spread); c.closePath(); }
    else if (p.shape === 'sector') { c.arc(Xs, Ys, p.r1 * T, p.a0, p.a1); c.arc(Xs, Ys, Math.max(0.01, p.r0) * T, p.a1, p.a0, true); c.closePath(); }
    else c.arc(Xs, Ys, p.r1 * T * s, 0, TAU); }
  function tellAnchor(p) { switch (p.shape) { case 'lane': { const d = Math.min(p.len * 0.5, 1.4) + (p.echo ? Math.min(0.9, p.len * 0.25) : 0); return [p.x + Math.cos(p.a) * d, p.y + Math.sin(p.a) * d]; }   /* (an echo's badge a little further along: 2 never covers 1) */ case 'cone': return [p.x + Math.cos(p.a) * p.len * 0.55, p.y + Math.sin(p.a) * p.len * 0.55]; case 'sector': { const a = (p.a0 + p.a1) / 2, r = (p.r0 + p.r1) / 2; return [p.x + Math.cos(a) * r, p.y + Math.sin(a) * r]; } case 'ring': return [p.x, p.y - (p.r0 + p.r1) / 2]; default: return [p.x, p.y]; } }
  /* glow only: a soft wash of the tell's colour over its true area, a brighter rim, the wash deepening as it nears; the
     strike a short bright flash. No hard disc, no number that ticks */
  function tellArt(c, X, p) { const T = X.Tz(), col = p.col || P.TELL, u = clamp(1 - p.t / Math.max(0.01, p.lead), 0, 1), soft = p.soft ? 0.5 : 1;
    c.save(); c.globalCompositeOperation = 'lighter';
    if (p.fired) { const f = clamp(p.flashT / 0.32, 0, 1); tellPath(c, X, p); c.fillStyle = rgba(BONE_HI, 0.5 * f * soft); c.fill('evenodd'); c.restore(); return; }
    if (p.shape === 'disc' || p.shape === 'ring') { const Xs = X.sx(p.x), Ys = X.sy(p.y), g = c.createRadialGradient(Xs, Ys, p.r0 * T, Xs, Ys, p.r1 * T); g.addColorStop(0, rgba(col, (p.r0 > 0 ? 0.14 + 0.14 * u : 0.02) * soft)); g.addColorStop(0.65, rgba(col, (0.05 + 0.1 * u) * soft)); g.addColorStop(1, rgba(col, (0.2 + 0.26 * u) * soft)); tellPath(c, X, p); c.fillStyle = g; c.fill('evenodd'); }   /* (a glow gathering at its rim, never a flat disc) */
    else { tellPath(c, X, p); c.fillStyle = rgba(col, (0.1 + 0.2 * u) * soft); c.fill('evenodd'); tellPath(c, X, p, u); c.fillStyle = rgba(col, 0.16 * soft); c.fill(); }
    c.shadowColor = col; c.shadowBlur = T * 0.22; tellPath(c, X, p); c.strokeStyle = rgba(col, (0.45 + 0.4 * u) * soft); c.lineWidth = Math.max(1.2, T * 0.045); c.stroke(); c.restore(); }
  /* its order badge, drawn in the OVER layer (over the creatures and the pet, so a mite or the pet never hides it); an echo's
     "2" sits further along the lane than the body's "1" (tellAnchor), so the two never cover each other */
  function tellBadge(c, X, p) { if (p.n == null || p.fired || p.done) return; const T = X.Tz(), a = tellAnchor(p); orderGlow(c, X.sx(a[0]), X.sy(a[1]), Math.max(16, T * 0.56), p.n, p.n > 1 ? P.ORDER : CORAL_HI); }   /* v492 JB: its order by glow, no digit */
  function waveArt(c, X, w) { const T = X.Tz(), u = clamp(w.t / w.dur, 0, 1), col = w.col || CORAL_HI; c.save(); c.globalCompositeOperation = 'lighter'; c.shadowColor = col; c.shadowBlur = T * 0.3; c.strokeStyle = rgba(col, 0.85 * (1 - u * 0.6)); c.lineWidth = Math.max(2, w.w * T * 0.5); c.beginPath(); c.ellipse(X.sx(w.x), X.sy(w.y), w.r * T, w.r * T, 0, 0, TAU); c.stroke(); c.restore(); }

  /* ---- leech sockets, mouth openings ---- */
  function socket(X, o) { const C = ctx(X), D = { kind: 'socket', x: 0, y: 0, r: 1, label: '', leech: null, tethered: 0, immune: false, active: true, gpu: -1 }; for (const k in D) if (!(k in o)) o[k] = D[k]; if (C.sockets.indexOf(o) < 0) C.sockets.push(o); return o; }   // (the caller's own object is the socket: a leech sets m.tether = it)
  function unsocket(X, s) { const C = ctx(X), i = C.sockets.indexOf(s); if (i >= 0) C.sockets.splice(i, 1); s.gone = true; }
  function opening(X, o) { const C = ctx(X); const q = Object.assign({ kind: 'opening', x: 0, y: 0, a: PI / 2, sym: 0, mouth: null, lane: null, k: 0, auto: false, gpu: -1 }, o); C.openings.push(q); return q; }
  /* the opening a mouth spits from: a free authored one near it, else one made on the nearest wall it can see */
  function pairOpening(C, m) { const X = C.X; let best = null, bd = 16; for (const q of C.openings) { if (q.mouth && !q.mouth.dead && q.mouth !== m) continue; const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < bd) { bd = d; best = q; } }
    if (!best) { best = opening(X, Object.assign(edgeSpot(X, m), { auto: true, sym: C.openings.length % 3 })); }
    best.mouth = m; m.op = m.pair = best; m.sym = best.sym; return best; }
  /* v485 YC: where a mouth's own opening stands: ALWAYS on a room's edge (the last floor tile before a wall or the abyss), never out
     on the open floor (it used to fall back to six tiles out in a big generated room). A wall behind it is preferred to the abyss,
     the room's back (north) wall most of all (the arch then reads as part of it); it faces into the room */
  function edgeSpot(X, m) { const M = X.M; let bw = null;
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = reach(X, m.x, m.y, a, 22, 0.25); if (r < 1.5 || r >= 22) continue;
      const bx = Math.floor(m.x + Math.cos(a) * (r + 0.35)), by = Math.floor(m.y + Math.sin(a) * (r + 0.35)), wall = !!M && bx >= 0 && by >= 0 && bx < M.MW && by < M.MH && M.G[by * M.MW + bx] === T_SOLID;
      const s = r + (wall ? 0 : 4) + (Math.sin(a) < -0.7 ? -3 : Math.sin(a) > 0.7 ? 2 : 0); if (!bw || s < bw.s) bw = { s, a, r }; }
    if (!bw) { let br = 0, ba = -PI / 2; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = reach(X, m.x, m.y, a, 30, 0.5); if (r > br) { br = r; ba = a; } } bw = { a: ba, r: br }; }   // (no edge near: the farthest the mouth can see)
    const d = Math.max(0.6, bw.r - 0.15); return { x: m.x + Math.cos(bw.a) * d, y: m.y + Math.sin(bw.a) * d, a: bw.a + PI }; }
  /* v485 YC: on a dungeon stage the opening is drawn in its element's colours (white-rose-gold, black-violet, slate-gold) */
  const OPC = { l: { hi: '#FFFAF6', lo: '#D9C3C8', in1: '#FFB3E0', in2: '#C2508F', sym: '#E89AC6', symHi: '#FFE2F2' }, d: { hi: '#4A3C66', lo: '#17111F', in1: '#C4B4FF', in2: '#6C5AA6', sym: '#9C88D6', symHi: '#D9CCFF' }, t: { hi: '#7E8798', lo: '#2E3440', in1: '#FFE98A', in2: '#B7860B', sym: '#E0B030', symHi: '#FFF1B0' } };
  function openingArt(c, X, q) { const V = OPC[ctx(X).elv]; if (V) return openingArtV(c, X, q, V); const T = X.Tz(), Xs = X.sx(q.x), Ys = X.sy(q.y), R = T * 0.62, lw = Math.max(1.2, T * 0.05), k = q.k; c.save(); c.translate(Xs, Ys - T * 0.55);
    c.beginPath(); c.moveTo(-R, R * 0.9); c.lineTo(-R, -R * 0.2); c.arc(0, -R * 0.2, R, PI, 0); c.lineTo(R, R * 0.9); c.closePath(); c.fillStyle = cylG(c, -R, R, BONE, BONE_D); c.fill(); ink(c, lw);
    c.beginPath(); c.moveTo(-R * 0.7, R * 0.9); c.lineTo(-R * 0.7, -R * 0.14); c.arc(0, -R * 0.14, R * 0.7, PI, 0); c.lineTo(R * 0.7, R * 0.9); c.closePath(); const g = c.createRadialGradient(0, R * 0.3, 0, 0, R * 0.2, R); g.addColorStop(0, rgba(GOLD_HI, 0.15 + 0.75 * k)); g.addColorStop(0.6, rgba(GOLD_D, 0.2 + 0.4 * k)); g.addColorStop(1, VOID); c.fillStyle = g; c.fill(); ink(c, lw * 0.7);
    c.restore(); icon(c, 'tooth' + (1 + (q.sym % 3)), Xs, Ys - T * 1.36, T * 0.42, k > 0.3 ? GOLD_HI : GOLD); if (k > 0.05) glow(c, Xs, Ys - T * 0.45, T * 1.1, GOLD_HI, 0.5 * k); }
  function openingArtV(c, X, q, V) { const T = X.Tz(), Xs = X.sx(q.x), Ys = X.sy(q.y), R = T * 0.62, lw = Math.max(1.2, T * 0.05), k = q.k; c.save(); c.translate(Xs, Ys - T * 0.55);
    c.beginPath(); c.moveTo(-R, R * 0.9); c.lineTo(-R, -R * 0.2); c.arc(0, -R * 0.2, R, PI, 0); c.lineTo(R, R * 0.9); c.closePath(); c.fillStyle = cylG(c, -R, R, V.hi, V.lo); c.fill(); ink(c, lw);
    c.beginPath(); c.moveTo(-R * 0.7, R * 0.9); c.lineTo(-R * 0.7, -R * 0.14); c.arc(0, -R * 0.14, R * 0.7, PI, 0); c.lineTo(R * 0.7, R * 0.9); c.closePath(); const g = c.createRadialGradient(0, R * 0.3, 0, 0, R * 0.2, R); g.addColorStop(0, rgba(V.in1, 0.15 + 0.75 * k)); g.addColorStop(0.6, rgba(V.in2, 0.2 + 0.4 * k)); g.addColorStop(1, VOID); c.fillStyle = g; c.fill(); ink(c, lw * 0.7);
    c.restore(); icon(c, 'tooth' + (1 + (q.sym % 3)), Xs, Ys - T * 1.36, T * 0.42, k > 0.3 ? V.symHi : V.sym); if (k > 0.05) glow(c, Xs, Ys - T * 0.45, T * 1.1, V.in1, 0.5 * k); }

  /* ---- packs ---- */
  // v487 YC: a section's pack may now hold up to twelve (the user asked for the packs doubled); a boss passes its own max (4)
  function pack(X, types, o) { o = o || {}; const C = ctx(X), max = o.max || 12; types = types.slice(0, max);
    const Pk = { id: 400 + (C.packN++), tag: o.tag || '', mons: [], done: false, onClear: o.onClear || null, x: o.x, y: o.y };
    types.forEach((t, j) => { const a = j / types.length * TAU + (o.rot || 0), R0 = o.r == null ? 1.6 : o.r, nA = o.at ? o.at.length : 0, a0 = nA && j >= nA ? o.at[j % nA] : null,   /* (v487 YC: more monsters than authored spots: each extra one stands a step off the spot it shares) */
      at = o.at && (o.at[j] || (a0 && [a0[0] + Math.cos(j * 2.4) * 1.1, a0[1] + Math.sin(j * 2.4) * 1.1])), px = at ? at[0] : o.x + Math.cos(a) * R0, py = at ? at[1] : o.y + Math.sin(a) * R0, q = (X.freeSpot && X.freeSpot(px, py, 0.4)) || { x: px, y: py };
      const m = X.spawnMon(t, q.x, q.y, Object.assign({ pack: Pk.id, room: 0, flank: a, rift: true, rmark: Pk.tag, cathPack: Pk }, o.mon || {})); if (o.aggro) m.aggro = true; Pk.mons.push(m); });
    if (X.g) X.g.total = Math.max(X.g.total || 0, X.mons.length);
    Pk.alive = () => Pk.mons.filter(m => !m.dead).length;
    Pk.clear = () => { for (const m of Pk.mons) if (!m.dead) { m.dead = true; m.hp = 0; m.cathGone = true; } Pk.done = true; };
    C.packs.push(Pk); return Pk; }
  Object.assign(CATH, { ctx, is, reach, hold, unhold, suppressed, tell, inTell, wave, socket, unsocket, opening, pack, packs: X => ctx(X).packs, unwound: X => (X ? ctx(X) : CUR || { unwind: 0 }).unwind, holdArt, tellArt, tellBadge, tellAnchor, tellPath, waveArt, openingArt });

  /* ======================= the lands ======================= */
  window.GAP_EXT = window.GAP_EXT || {};
  /* the abyss under the walkways: near-black plum, a few far stars, a faint mint depth light */
  GAP_EXT.cathdeep = { base: VOID,
    paint(c, S, R) { c.fillStyle = VOID; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 3; i++) { const x = R() * S, y = R() * S, r = 20 + R() * 26; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, i ? 'rgba(74,60,102,.22)' : 'rgba(156,240,222,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
      for (let i = 0; i < 22; i++) { c.fillStyle = `rgba(229,223,201,${0.1 + R() * 0.3})`; c.beginPath(); c.arc(R() * S, R() * S, 0.5 + R() * 0.6, 0, TAU); c.fill(); } },
    back(c, o) { const { pat, pattern, k, W, H, t } = o; pat(pattern('cathdeep', k), 0.4, W / 2, H / 2 - t * 1.2); },
  };
  window.DECAL_EXT = window.DECAL_EXT || {};
  Object.assign(DECAL_EXT, {
    cathstar(c, d, s) { c.fillStyle = 'rgba(230,205,146,.5)'; c.beginPath(); star4(c, 0, 0, s * 0.5); c.fill(); },
    cathring(c, d, s, lw) { c.scale(1, 0.85); c.strokeStyle = 'rgba(184,154,96,.42)'; c.lineWidth = Math.max(1, lw * 0.5); c.beginPath(); c.arc(0, 0, s * 0.9, 0, TAU); c.stroke(); },
  });
  const bevel = (c, X, Y, T, grout, lit) => { const w = Math.max(1, T * 0.025); c.fillStyle = grout; c.fillRect(X, Y, T, w); c.fillRect(X, Y, w, T); c.fillStyle = `rgba(255,250,235,${lit})`; c.fillRect(X + w, Y + w, T - w, w); c.fillRect(X + w, Y + w, w, T - w); };
  /* polished black stone: the tile a little brighter than the abyss, a sheen, stars far under the surface */
  function blackFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 7919 + y * 104729 + 53); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    const g = c.createLinearGradient(X, Y, X + T, Y + T); g.addColorStop(0, 'rgba(120,104,160,.16)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = g; c.fillRect(X, Y, T, T);
    const n = 2 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const sx = X + R() * T, sy = Y + R() * T, big = R() < 0.18; c.fillStyle = `rgba(${big ? '221,255,246' : '229,223,201'},${0.22 + R() * 0.4})`; c.beginPath(); if (big) star4(c, sx, sy, Math.max(1.2, T * 0.05)); else c.arc(sx, sy, Math.max(0.6, T * 0.014), 0, TAU); c.fill(); }
    if (hh(x, y, 61) < 0.12) { c.strokeStyle = 'rgba(184,154,96,.4)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.arc(X + T * (hh(x, y, 3) < 0.5 ? 0 : 1), Y + T, T * 0.8, 0, TAU); c.stroke(); }
    bevel(c, X, Y, T, 'rgba(184,154,96,.2)', 0.07); c.restore(); }
  /* the observatory's ivory ring: porcelain slabs, fine gold seams, a kintsugi crack here and there */
  function ivoryFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 6151 + y * 92821 + 59); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? 'rgba(120,110,90,.1)' : 'rgba(255,252,240,.3)'; const s = Math.max(1, T * (0.02 + R() * 0.03)); c.fillRect(X + R() * T, Y + R() * T, s, s); }
    if (hh(x, y, 67) < 0.16) { c.strokeStyle = 'rgba(184,154,96,.75)'; c.lineWidth = Math.max(1, T * 0.022); c.beginPath(); c.moveTo(X + R() * T, Y); c.lineTo(X + T * (0.3 + R() * 0.4), Y + T * 0.5); c.lineTo(X + R() * T, Y + T); c.stroke(); }
    bevel(c, X, Y, T, 'rgba(122,99,56,.5)', 0.3); c.restore(); }
  /* the ritual court: deep plum stone, thin gold lines */
  function plumFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 5003 + y * 90001 + 61); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    const g = c.createLinearGradient(X, Y, X + T, Y + T); g.addColorStop(0, 'rgba(150,120,190,.12)'); g.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = g; c.fillRect(X, Y, T, T);
    for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(229,223,201,${0.12 + R() * 0.2})`; c.beginPath(); c.arc(X + R() * T, Y + R() * T, Math.max(0.6, T * 0.013), 0, TAU); c.fill(); }
    if ((x + y) % 4 === 0) { c.strokeStyle = 'rgba(184,154,96,.3)'; c.lineWidth = Math.max(1, T * 0.02); c.beginPath(); c.moveTo(X, Y + T * 0.5); c.lineTo(X + T, Y + T * 0.5); c.stroke(); }
    bevel(c, X, Y, T, 'rgba(184,154,96,.24)', 0.08); c.restore(); }
  /* the walls: porcelain ribs on dark plum, a gold string course */
  function ribWall(c, X, Y, T, H, h, x, lw, B) { const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, shadeC(B.face, -0.3)); g.addColorStop(0.35, B.face); g.addColorStop(1, B.faceD); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H);
    if (x % 2 === 0) { const rg = c.createLinearGradient(X + T * 0.3, 0, X + T * 0.7, 0); rg.addColorStop(0, BONE_D); rg.addColorStop(0.4, BONE_HI); rg.addColorStop(1, shadeC(BONE_D, -0.3)); c.fillStyle = rg; c.fillRect(X + T * 0.32, Y, T * 0.36, H); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = Math.max(1, lw * 0.5); c.strokeRect(X + T * 0.32, Y, T * 0.36, H); }
    c.fillStyle = rgba(GOLD, 0.85); c.fillRect(X, Y + H * 0.26, T + 0.5, Math.max(1, H * 0.045)); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(X, Y + H * 0.31, T + 0.5, Math.max(1, H * 0.02)); }
  /* a bridge: an ivory span, gold rails */
  function ivoryBridge(c, x, y, X, Y, T, isGap, tt, lw) { const gNS = isGap(x, y - 1) || isGap(x, y + 1), gWE = isGap(x - 1, y) || isGap(x + 1, y), horiz = gNS && !gWE ? true : gWE && !gNS ? false : true;
    c.save(); c.translate(X, Y); if (!horiz) c.transform(0, 1, 1, 0, 0, 0);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(T * 0.02, T * 0.22, T * 0.96, T * 0.8);
    const g = c.createLinearGradient(0, T * 0.12, 0, T * 0.88); g.addColorStop(0, BONE_HI); g.addColorStop(1, BONE_D); c.fillStyle = g; c.fillRect(0, T * 0.12, T, T * 0.76); c.strokeStyle = LN; c.lineWidth = lw * 0.7; c.strokeRect(0, T * 0.12, T, T * 0.76);
    for (const yy of [0.08, 0.84]) { c.fillStyle = GOLD; c.fillRect(0, T * yy, T, T * 0.08); c.fillStyle = rgba(GOLD_HI, 0.8); c.fillRect(0, T * yy, T, T * 0.025); c.strokeStyle = LN; c.lineWidth = lw * 0.6; c.strokeRect(0, T * yy, T, T * 0.08); }
    c.restore(); }
  function ivoryEdge(c, x, y, X, Y, T) { c.fillStyle = GOLD_D; c.fillRect(X + T * 0.02, Y, T * 0.96, T * 0.08); c.fillStyle = BONE_D; c.fillRect(X + T * 0.02, Y + T * 0.08, T * 0.96, T * 0.14); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X + T * 0.1, Y + T * 0.22, T * 0.8, T * 0.1); }
  /* two plain props of the rift (the environment's own set is CATH_PROPS's): a tall candle stand, a coral banner */
  const shadowEll = (c, T, w, a) => { c.fillStyle = `rgba(6,4,12,${a || 0.34})`; ell(c, 0, T * 0.03, T * w, T * w * 0.32); c.fill(); };
  function cathcandle(c, T, v) { const lw = Math.max(1.2, T * 0.05); shadowEll(c, T, 0.4, 0.34); c.fillStyle = cylG(c, -T * 0.07, T * 0.07, GOLD_HI, GOLD_D); c.fillRect(-T * 0.05, -T * 1.5, T * 0.1, T * 1.5); c.strokeStyle = LN; c.lineWidth = lw * 0.7; c.strokeRect(-T * 0.05, -T * 1.5, T * 0.1, T * 1.5);
    ell(c, 0, 0, T * 0.24, T * 0.09); c.fillStyle = GOLD; c.fill(); ink(c, lw * 0.8); ell(c, 0, -T * 1.5, T * 0.16, T * 0.06); c.fillStyle = GOLD; c.fill(); ink(c, lw * 0.8);
    c.fillStyle = BONE_HI; c.fillRect(-T * 0.06, -T * 1.86, T * 0.12, T * 0.36); c.strokeStyle = LN; c.strokeRect(-T * 0.06, -T * 1.86, T * 0.12, T * 0.36); glow(c, 0, -T * 1.98, T * 0.5, '#FFE2A8', 0.7); c.fillStyle = '#FFF1C8'; ell(c, 0, -T * 1.98, T * 0.05, T * 0.11); c.fill(); }
  function cathbanner(c, T, v) { const lw = Math.max(1.2, T * 0.05); shadowEll(c, T, 0.45, 0.3); c.fillStyle = cylG(c, -T * 0.05, T * 0.05, GOLD_HI, GOLD_D); c.fillRect(-T * 0.04, -T * 2.6, T * 0.08, T * 2.6); c.strokeStyle = LN; c.lineWidth = lw * 0.7; c.strokeRect(-T * 0.04, -T * 2.6, T * 0.08, T * 2.6);
    c.beginPath(); c.moveTo(T * 0.04, -T * 2.5); c.lineTo(T * 0.62, -T * 2.5); c.lineTo(T * 0.62, -T * 1.1); c.lineTo(T * 0.33, -T * 1.36); c.lineTo(T * 0.04, -T * 1.1); c.closePath(); const g = c.createLinearGradient(0, -T * 2.5, 0, -T * 1.1); g.addColorStop(0, CORAL); g.addColorStop(1, CORAL_D); c.fillStyle = g; c.fill(); ink(c, lw * 0.8);
    c.fillStyle = GOLD_HI; c.beginPath(); star4(c, T * 0.33, -T * 1.95, T * 0.16); c.fill(); }
  window.PROP_EXT = window.PROP_EXT || {};
  Object.assign(PROP_EXT, { cathcandle: [1.6, 2.6], cathbanner: [2.0, 3.2] }); Object.assign(PROPS, { cathcandle, cathbanner }); if (!PROPS.blank) PROPS.blank = () => {};
  const land = o => Object.assign({ rift: true, tile: 'keep', out: true, ambient: 'motes', hazard: 'laser', gap: 'cathdeep', bridgeFn: ivoryBridge, bridgeEdge: ivoryEdge, wallFn: ribWall, propN: [1, 2], fog: VOID, darkRGB: '7,5,12', props: ['cathcandle', 'cathbanner', 'cathcandle'] }, o);
  BIOMES.coffincity = land({ name: 'The City Inside the Coffin', dark: 0.16, bg: VOID, accent: GOLD_HI, light: MINT_HI, bridgeCol: BONE, deco: GOLD,
    floor: ['#2B2340', '#272039', '#302846'], grout: '#120D1C', hi: '#4A3C66', top: '#D8D2BC', face: '#CFC8B0', faceD: '#6E6853', cliff: '#0E0A16', grade: 'rgba(156,240,222,.03)', wallBand: GOLD, floorFn: blackFloor });
  BIOMES.orrery = land({ name: 'The Orrery of Stillborn Worlds', dark: 0.12, bg: VOID, accent: MINT_HI, light: MINT_HI, bridgeCol: BONE, deco: GOLD,
    floor: ['#DCD6BF', '#D5CFB7', '#E2DCC6'], grout: '#7A6338', hi: '#FBF7EA', top: '#3A2F52', face: '#2A2238', faceD: '#120D1C', cliff: '#0E0A16', grade: 'rgba(156,240,222,.04)', wallBand: GOLD_D, floorFn: ivoryFloor });
  BIOMES.funeral = land({ name: 'The Funeral of Tomorrow', dark: 0.2, bg: VOID, accent: CORAL_HI, light: MINT_HI, bridgeCol: BONE, deco: CORAL,
    floor: ['#3A2D50', '#352949', '#403257'], grout: '#150F22', hi: '#5A4878', top: '#D8D2BC', face: '#CFC8B0', faceD: '#6E6853', cliff: '#0E0A16', grade: 'rgba(229,138,135,.03)', wallBand: GOLD, floorFn: plumFloor });
  BIOME_ORDER.push('coffincity', 'orrery', 'funeral');
  DARK_COL.coffincity = DARK_COL.orrery = DARK_COL.funeral = '7,5,12';
  ROOM_SHAPES.coffincity = ROOM_SHAPES.orrery = ROOM_SHAPES.funeral = ['oval', 'ring', 'oval'];
  BOSS_ARENA.coffincity = BOSS_ARENA.orrery = BOSS_ARENA.funeral = 'oval';
  if (typeof DECALS !== 'undefined') { DECALS.coffincity = [['cathstar', 0.03], ['cathring', 0.02]]; DECALS.orrery = [['cathring', 0.04]]; DECALS.funeral = [['cathstar', 0.02], ['cathring', 0.03]]; }
  /* v485 YC: the three elemental dungeons' lands (stages 0, 3, 6: the engine's generated floors). A plain 2D base of mine;
     YE's kit (20zzk3/3b/4) lays the GPU look over them at run time and these stay the fallback whenever it is off.
       cathlight  The Radiant Nave     white marble, a gold inlay grid, rose-pink light (E8 light)
       cathdark   The Eclipsed Crypt   black obsidian, violet stars deep below (E8 dark)
       cathstorm  The Storm Belfry     wet storm slate, a gold circuit inlay (E8 thunder) */
  function marbleFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 4111 + y * 77003 + 71); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    for (let i = 0; i < 2; i++) { c.strokeStyle = `rgba(170,150,160,${0.12 + R() * 0.12})`; c.lineWidth = Math.max(0.6, T * 0.012); c.beginPath(); c.moveTo(X + R() * T, Y); c.quadraticCurveTo(X + R() * T, Y + T * 0.5, X + R() * T, Y + T); c.stroke(); }
    if ((x + 2 * y) % 5 === 0) { c.fillStyle = 'rgba(255,179,224,.16)'; c.beginPath(); star4(c, X + T / 2, Y + T / 2, T * 0.16); c.fill(); }
    bevel(c, X, Y, T, 'rgba(184,154,96,.62)', 0.4); c.restore(); }
  function cryptFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 7307 + y * 99991 + 73); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    const g = c.createLinearGradient(X, Y, X + T, Y + T); g.addColorStop(0, 'rgba(156,136,214,.14)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.24)'); c.fillStyle = g; c.fillRect(X, Y, T, T);
    const n = 1 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const sx = X + R() * T, sy = Y + R() * T, big = R() < 0.2; c.fillStyle = `rgba(${big ? '208,196,255' : '156,136,214'},${0.25 + R() * 0.4})`; c.beginPath(); if (big) star4(c, sx, sy, Math.max(1.2, T * 0.05)); else c.arc(sx, sy, Math.max(0.6, T * 0.014), 0, TAU); c.fill(); }
    bevel(c, X, Y, T, 'rgba(92,72,140,.32)', 0.05); c.restore(); }
  function stormFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 3089 + y * 65537 + 79); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    const g = c.createLinearGradient(X, Y, X, Y + T); g.addColorStop(0, 'rgba(170,190,215,.1)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); c.fillStyle = g; c.fillRect(X, Y, T, T);
    c.strokeStyle = 'rgba(255,212,71,.42)'; c.lineWidth = Math.max(1, T * 0.03); c.lineCap = 'square'; c.beginPath(); const k = hh(x, y, 83); if (k < 0.5) { c.moveTo(X, Y + T * 0.5); c.lineTo(X + T * 0.5, Y + T * 0.5); c.lineTo(X + T * 0.5, Y + (k < 0.25 ? 0 : T)); } else { c.moveTo(X + T * 0.5, Y); c.lineTo(X + T * 0.5, Y + T * 0.5); c.lineTo(k < 0.75 ? X + T : X, Y + T * 0.5); } c.stroke();
    if (R() < 0.3) { c.fillStyle = 'rgba(255,240,170,.75)'; c.beginPath(); c.arc(X + T * 0.5, Y + T * 0.5, Math.max(1, T * 0.04), 0, TAU); c.fill(); }
    bevel(c, X, Y, T, 'rgba(183,134,11,.3)', 0.06); c.restore(); }
  BIOMES.cathlight = land({ name: 'The Radiant Nave', dark: 0.03, bg: '#241A2A', accent: '#FFB3E0', light: '#FFE7F4', bridgeCol: BONE_HI, deco: GOLD_HI, fog: '#241A2A', darkRGB: '36,26,42',
    floor: ['#ECE6DC', '#E6DFD3', '#F3EEE6'], grout: '#B89A60', hi: '#FFFFFF', top: '#F4EEE2', face: '#E6DECD', faceD: '#9E9177', cliff: '#2C2232', grade: 'rgba(255,179,224,.05)', wallBand: GOLD_HI, floorFn: marbleFloor });
  BIOMES.cathdark = land({ name: 'The Eclipsed Crypt', dark: 0.24, bg: '#06040B', accent: '#9C88D6', light: '#D0C4FF', bridgeCol: '#3B2F63', deco: '#9C88D6', fog: '#06040B', darkRGB: '6,4,11',
    floor: ['#17111F', '#140F1C', '#1A1424'], grout: '#0A0712', hi: '#3B2F63', top: '#2E2546', face: '#2A2238', faceD: '#0E0A16', cliff: '#06040B', grade: 'rgba(156,136,214,.04)', wallBand: '#6C5AA6', floorFn: cryptFloor });
  BIOMES.cathstorm = land({ name: 'The Storm Belfry', dark: 0.14, bg: '#0A0D14', accent: '#FFD447', light: '#FFF1B0', bridgeCol: '#7A6338', deco: '#C9A45A', fog: '#0A0D14', darkRGB: '10,13,20',
    floor: ['#3A4150', '#363D4B', '#3F4656'], grout: '#1A1E27', hi: '#6E7890', top: '#4A5264', face: '#3D4454', faceD: '#1A1E27', cliff: '#0A0D14', grade: 'rgba(255,212,71,.03)', wallBand: '#B7860B', floorFn: stormFloor });
  BIOME_ORDER.push('cathlight', 'cathdark', 'cathstorm');
  DARK_COL.cathlight = '36,26,42'; DARK_COL.cathdark = '6,4,11'; DARK_COL.cathstorm = '10,13,20';
  ROOM_SHAPES.cathlight = ['oval', 'oval', 'ring', 'oval']; ROOM_SHAPES.cathdark = ['oval', 'islands', 'oval', 'ring']; ROOM_SHAPES.cathstorm = ['ring', 'oval', 'islands', 'oval'];
  BOSS_ARENA.cathlight = BOSS_ARENA.cathdark = BOSS_ARENA.cathstorm = 'oval';
  if (typeof DECALS !== 'undefined') { DECALS.cathlight = [['cathstar', 0.025]]; DECALS.cathdark = [['cathring', 0.02]]; DECALS.cathstorm = [['cathring', 0.015]]; }

  /* ======================= the brood ======================= */
  const BIO = ['coffincity', 'orrery', 'funeral', 'cathlight', 'cathdark', 'cathstorm'];   // v485 YC: + the three dungeons' lands
  Object.assign(MON, {
    paradoxmite: { name: 'Paradox mite', from: 999, hp: 200, spd: 1.9, r: 0.42, dmg: 22 /* v484 XD: 18 -> 22 */, xp: 20, coin: 1.0, color: BONE, bio: BIO, tip: 'A black teardrop hanging between two halves of a porcelain shell, on four thin gold legs. Its shadow follows one second late. Its pounce marks a short lane: the body strikes it first (1), then its late shadow repeats the same lane (2). Stay out of the lane until both have landed.', kit: [] },
    choirlessmouth: { name: 'Choirless mouth', from: 999, hp: 380, spd: 0.9, r: 0.7, dmg: 20, xp: 22, coin: 1.2, color: BONE, bio: BIO, tip: 'A broad ivory bowl on three black legs, a gold slit under its rim. It swallows a small projectile (one of yours, if one reaches it while it gapes) and spits it from the wall opening that carries the same tooth symbol. The opening shows the lane before it fires.', kit: [] },
    worldleech: { name: 'World leech', from: 999, hp: 260, spd: 1.25, r: 0.5, dmg: 20 /* v484 XD: 14 -> 20 */, xp: 21, coin: 1.1, color: BONE_HI, bio: BIO, tip: 'A pale capsule wound round a small dark ring. It tethers to a socket or a support and pauses it. Any hit breaks the tether for a moment; it ends for good when the leech dies. Nothing already completed is ever undone.', kit: [] },
    unbornpilgrim: { name: 'Unborn pilgrim', from: 999, hp: 300, spd: 1.0, r: 0.55, dmg: 21 /* v484 XD: 18 -> 21 */, xp: 23, coin: 1.2, color: BONE, fly: true, bio: BIO, tip: 'A floating pear-shaped shell of three bone petals round a black star. It closes its petals to shield the enemies near it, then reopens with a narrow ring pulse. A solid hit during the closing interrupts it; its shields fall when it does.', kit: [] },
    coffinrunner: { name: 'Coffin runner', from: 999, hp: 900, spd: 1.15, r: 0.85, dmg: 17 /* v484 XD: 26 -> 17 (its strike x1.5 stays under the cap) */, xp: 30, coin: 1.6, color: BONE, bio: BIO, tip: 'A low six-legged beast under a long rectangular shell with a hinged front plate. It marks a straight charge and strikes the end of the lane; then its plate hangs open and the mint eye inside is exposed for a moment: that is when to hit it.', kit: [] },
  });
  const limb = (c, x0, y0, x1, y1, w, col) => { c.lineCap = 'round'; c.strokeStyle = LN; c.lineWidth = w + 2.2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const joint = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = BRASS; c.fill(); c.strokeStyle = LN; c.lineWidth = 1; c.stroke(); };
  const porcelain = (c, r, x, y) => shade(c, BONE, r, x, y, 0.38);
  const crack = (c, pts, lw) => { c.strokeStyle = rgba(GOLD, 0.9); c.lineWidth = lw; c.lineCap = 'round'; poly(c, pts); c.stroke(); };
  Object.assign(MP, {
    /* a black teardrop between two halves of a porcelain shell, four thin gold legs; 'aim' the halves close, 'leap' it stretches, 'land' it sits open */
    paradoxmite(c, r, ph, o) { const lw = lwOf(r), md = o.mode, run = Math.sin(ph * TAU * 2), gap = md === 'aim' ? 0.12 : md === 'leap' ? 0.62 : 0.4 + Math.sin(ph * TAU) * 0.04, bob = Math.sin(ph * TAU) * r * 0.05;
      c.fillStyle = 'rgba(6,4,12,.32)'; ell(c, 0, r * 0.66, r * 0.8, r * 0.2); c.fill();
      for (const [sx, k] of [[-1, 1], [1, -1], [-0.55, -1], [0.55, 1]]) { const kx = sx * r * 0.82, ky = r * 0.02 - (md === 'aim' ? r * 0.12 : 0), fx = sx * r * 1.12 + run * k * r * 0.07, fy = r * 0.64; limb(c, sx * r * 0.3, r * 0.2, kx, ky, Math.max(lw * 0.7, r * 0.06), GOLD); limb(c, kx, ky, fx, fy, Math.max(lw * 0.6, r * 0.05), GOLD_D); joint(c, kx, ky, r * 0.06); }
      c.save(); c.translate(0, bob);
      c.beginPath(); c.moveTo(-r * 0.62, r * 0.06); c.lineTo(-r * 0.4, r * 0.14); c.lineTo(-r * 0.2, r * 0.02); c.lineTo(0, r * 0.14); c.lineTo(r * 0.22, r * 0.03); c.lineTo(r * 0.42, r * 0.14); c.lineTo(r * 0.62, r * 0.06); c.quadraticCurveTo(r * 0.5, r * 0.5, 0, r * 0.52); c.quadraticCurveTo(-r * 0.5, r * 0.5, -r * 0.62, r * 0.06); c.closePath(); c.fillStyle = porcelain(c, r * 0.7, -r * 0.2, r * 0.1); c.fill(); stroke(c, lw); crack(c, [[-r * 0.3, r * 0.2], [-r * 0.12, r * 0.34], [r * 0.1, r * 0.28]], lw * 0.5);
      const dy = -r * (0.18 + gap * 0.5); c.beginPath(); c.moveTo(0, dy - r * 0.42); c.bezierCurveTo(r * 0.06, dy - r * 0.2, r * 0.26, dy - r * 0.04, r * 0.24, dy + r * 0.12); c.arc(0, dy + r * 0.12, r * 0.24, 0, PI); c.bezierCurveTo(-r * 0.26, dy - r * 0.04, -r * 0.06, dy - r * 0.2, 0, dy - r * 0.42); c.closePath(); c.fillStyle = shade(c, '#0E0A16', r * 0.3, -r * 0.08, dy, 0.6); c.fill(); stroke(c, lw * 0.8); c.fillStyle = 'rgba(221,255,246,.5)'; ell(c, -r * 0.08, dy + r * 0.04, r * 0.05, r * 0.09, -0.3); c.fill();
      const uy = -r * (0.5 + gap); c.beginPath(); c.moveTo(-r * 0.66, uy); c.bezierCurveTo(-r * 0.66, uy - r * 0.6, r * 0.66, uy - r * 0.6, r * 0.66, uy); c.lineTo(r * 0.44, uy + r * 0.1); c.lineTo(r * 0.24, uy - r * 0.02); c.lineTo(0, uy + r * 0.1); c.lineTo(-r * 0.22, uy - r * 0.02); c.lineTo(-r * 0.44, uy + r * 0.1); c.closePath(); c.fillStyle = porcelain(c, r * 0.8, -r * 0.2, uy - r * 0.3); c.fill(); stroke(c, lw); crack(c, [[-r * 0.2, uy - r * 0.38], [0, uy - r * 0.2], [r * 0.24, uy - r * 0.3]], lw * 0.5);
      c.restore(); if (md === 'aim') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; blitSized(c, glowSprite(CORAL_HI), -r, -r * 0.8, r * 2, r * 1.6); c.restore(); } },
    /* a broad ivory bowl on three jointed black legs, a gold slit under the rim; 'gulp' the slit opens wide and glows (swallowing), 'full' a projectile held (gold light inside), 'spit' the lurch as its opening fires */
    choirlessmouth(c, r, ph, o) { const lw = lwOf(r), md = o.mode, open = md === 'gulp' ? 1 : md === 'full' ? 0.25 : 0.12, bob = Math.sin(ph * TAU) * r * 0.03, run = Math.sin(ph * TAU * 2);
      c.fillStyle = 'rgba(6,4,12,.34)'; ell(c, 0, r * 0.7, r * 1.0, r * 0.22); c.fill();
      for (const [sx, k] of [[0, 1], [-1, 1], [1, -1]]) { const kx = sx * r * 0.62 + run * k * r * 0.04, ky = r * 0.22, fx = sx * r * 0.9 + run * k * r * 0.06, fy = sx === 0 ? r * 0.56 : r * 0.7; limb(c, sx * r * 0.4, -r * 0.02, kx, ky, Math.max(lw * 1.2, r * 0.13), LACQ); joint(c, kx, ky, r * 0.08); limb(c, kx, ky, fx, fy, Math.max(lw, r * 0.09), '#241E30'); }
      c.save(); c.translate(0, bob - r * 0.2);
      c.beginPath(); c.moveTo(-r * 1.02, -r * 0.3); c.bezierCurveTo(-r * 0.95, r * 0.42, r * 0.95, r * 0.42, r * 1.02, -r * 0.3); c.closePath(); c.fillStyle = porcelain(c, r * 1.1, -r * 0.4, -r * 0.2); c.fill(); stroke(c, lw);
      ell(c, 0, -r * 0.3, r * 1.02, r * 0.26); c.fillStyle = BONE_HI; c.fill(); stroke(c, lw); ell(c, 0, -r * 0.28, r * 0.86, r * 0.18); c.fillStyle = shade(c, BONE_D, r, 0, -r * 0.5, 0.2); c.fill(); stroke(c, lw * 0.6);
      crack(c, [[-r * 0.7, -r * 0.04], [-r * 0.52, r * 0.1], [-r * 0.36, r * 0.02]], lw * 0.5); crack(c, [[r * 0.5, -r * 0.02], [r * 0.64, r * 0.1]], lw * 0.5);
      c.beginPath(); c.moveTo(-r * 0.6, r * 0.02); c.quadraticCurveTo(0, r * (0.06 + open * 0.26), r * 0.6, r * 0.02); c.quadraticCurveTo(0, r * (0.1 - open * 0.04), -r * 0.6, r * 0.02); c.closePath(); c.fillStyle = md === 'gulp' || md === 'full' ? '#FFE3A0' : GOLD_D; c.fill(); stroke(c, lw * 0.7);
      if (md === 'gulp' || md === 'full') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = md === 'gulp' ? 0.7 : 0.45; blitSized(c, glowSprite(GOLD_HI), -r * 0.9, -r * 0.45, r * 1.8, r * 1.1); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      c.restore(); },
    /* a pale capsule wound round a small dark ring; 'tether' the ring glows mint */
    worldleech(c, r, ph, o) { const lw = lwOf(r), md = o.mode, s = Math.sin(ph * TAU) * r * 0.1;
      c.fillStyle = 'rgba(6,4,12,.3)'; ell(c, 0, r * 0.62, r * 1.0, r * 0.2); c.fill();
      const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push([-r * 1.0 + u * r * 1.5 + Math.sin(u * PI * 2.2) * s * 0.4, r * 0.36 - Math.sin(u * PI) * r * 0.32 - (u > 0.7 ? (u - 0.7) * r * 1.4 : 0) + Math.sin(u * PI * 3 + ph * TAU) * r * 0.03]); }
      const tube = (w, col) => { c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = w; poly(c, pts); c.stroke(); };
      // the ring, behind then in front of the body
      const rx = r * 0.42, ry = -r * 0.3; c.strokeStyle = LN; c.lineWidth = r * 0.2 + lw * 1.6; c.beginPath(); c.ellipse(rx, ry, r * 0.3, r * 0.42, 0.25, 0, TAU); c.stroke(); c.strokeStyle = '#1B1626'; c.lineWidth = r * 0.2; c.stroke();
      tube(r * 0.42 + lw * 2, LN); tube(r * 0.42, BONE); c.save(); c.translate(-r * 0.03, -r * 0.05); tube(r * 0.14, 'rgba(255,252,240,.7)'); c.restore(); c.save(); c.translate(r * 0.04, r * 0.08); tube(r * 0.12, 'rgba(120,110,90,.35)'); c.restore();
      crack(c, [[-r * 0.5, r * 0.12], [-r * 0.3, r * 0.2], [-r * 0.1, r * 0.08]], lw * 0.5);
      c.strokeStyle = md === 'tether' ? MINT_HI : '#2C2540'; c.lineWidth = r * 0.14; c.beginPath(); c.ellipse(rx, ry, r * 0.3, r * 0.42, 0.25, -0.9, 1.5); c.stroke();
      if (md === 'tether') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7; blitSized(c, glowSprite(MINT), rx - r * 0.7, ry - r * 0.7, r * 1.4, r * 1.4); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } },
    /* a floating pear-shaped shell of three bone petals round a black star; 'cast' the petals closing, 'shut' closed */
    unbornpilgrim(c, r, ph, o) { const lw = lwOf(r), md = o.mode || '', cl = md === 'cast' ? 0.55 : md === 'shut' ? 1 : 0, bob = Math.sin(ph * TAU) * r * 0.1, open = 1 - cl;
      c.fillStyle = 'rgba(6,4,12,.24)'; ell(c, 0, r * 1.0, r * 0.7, r * 0.16); c.fill();
      c.save(); c.translate(0, bob - r * 0.25);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + 0.45 * Math.max(0, open); blitSized(c, glowSprite(MINT), -r * 1.1, -r * 1.0, r * 2.2, r * 2.2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#0E0A16'; c.beginPath(); star4(c, 0, r * 0.02, r * 0.46); c.fill(); c.beginPath(); c.save(); c.rotate(PI / 4); star4(c, 0, 0, r * 0.26); c.restore(); c.fill();
      // the petals: one behind at the top, two in front at the sides; they swing shut over the star
      const petal = (ang, sp) => { c.save(); c.rotate(ang); c.translate(0, -r * 0.34 * sp); c.beginPath(); c.moveTo(0, -r * 0.78); c.bezierCurveTo(r * 0.6, -r * 0.6, r * 0.62, r * 0.1, r * 0.1, r * 0.46); c.quadraticCurveTo(0, r * 0.2, -r * 0.1, r * 0.46); c.bezierCurveTo(-r * 0.62, r * 0.1, -r * 0.6, -r * 0.6, 0, -r * 0.78); c.closePath(); c.fillStyle = porcelain(c, r * 0.8, -r * 0.2, -r * 0.4); c.fill(); stroke(c, lw); crack(c, [[-r * 0.14, -r * 0.5], [0, -r * 0.3], [r * 0.12, -r * 0.4]], lw * 0.45); c.restore(); };
      petal(0, 0.5 + open * 0.9); petal(TAU / 3, 0.35 + open * 0.9); petal(-TAU / 3, 0.35 + open * 0.9);
      c.restore(); },
    /* a low six-legged beast under a long rectangular shell, a hinged front plate; 'aim' the plate lowers, 'charge', 'open' the plate hangs up and the mint eye shows */
    coffinrunner(c, r, ph, o) { const lw = lwOf(r), md = o.mode, run = Math.sin(ph * TAU * (md === 'charge' ? 4 : 2)), L = r * 1.5, hgt = r * 0.56, top = -r * 0.5, plate = md === 'open' ? -1.15 : md === 'aim' ? 0.2 : 0;
      c.fillStyle = 'rgba(6,4,12,.36)'; ell(c, 0, r * 0.62, L * 1.02, r * 0.22); c.fill();
      for (let i = 0; i < 3; i++) for (const far of [1, 0]) { const x = -L * 0.66 + i * L * 0.62 + (far ? r * 0.1 : 0), k = (i + far) % 2 ? 1 : -1, kx = x + run * k * r * 0.1, ky = r * 0.22, fx = x + run * k * r * 0.2 + r * 0.06, fy = r * 0.62; limb(c, x, top + hgt, kx, ky, Math.max(lw * 1.3, r * 0.13), far ? '#0E0B14' : LACQ); joint(c, kx, ky, r * 0.07); limb(c, kx, ky, fx, fy, Math.max(lw, r * 0.1), far ? '#17131F' : '#241E30'); }
      // the shell: a long box, lid line, brass clasps
      c.beginPath(); c.rect(-L, top, L * 1.78, hgt); c.fillStyle = cylG(c, -L, L, BONE_HI, BONE_D); const g = c.createLinearGradient(0, top, 0, top + hgt); g.addColorStop(0, BONE_HI); g.addColorStop(0.5, BONE); g.addColorStop(1, BONE_D); c.fillStyle = g; c.fill(); stroke(c, lw);
      c.strokeStyle = 'rgba(60,50,40,.5)'; c.lineWidth = lw * 0.6; c.beginPath(); c.moveTo(-L, top + hgt * 0.34); c.lineTo(L * 0.78, top + hgt * 0.34); c.stroke();
      for (const u of [-0.6, -0.05, 0.5]) { c.fillStyle = BRASS; c.fillRect(L * u - r * 0.05, top + hgt * 0.22, r * 0.1, hgt * 0.26); c.strokeStyle = LN; c.lineWidth = 1; c.strokeRect(L * u - r * 0.05, top + hgt * 0.22, r * 0.1, hgt * 0.26); }
      crack(c, [[-L * 0.4, top + hgt * 0.5], [-L * 0.22, top + hgt * 0.78], [-L * 0.05, top + hgt * 0.62]], lw * 0.5); crack(c, [[L * 0.3, top + hgt * 0.1], [L * 0.42, top + hgt * 0.3]], lw * 0.5);
      // the interior behind the plate, the mint eye
      const fx = L * 0.78; c.fillStyle = '#0A0710'; c.fillRect(fx, top + hgt * 0.08, r * 0.3, hgt * 0.84); if (md === 'open' || md === 'aim') { c.fillStyle = MINT_HI; ell(c, fx + r * 0.16, top + hgt * 0.52, r * (md === 'open' ? 0.13 : 0.07), r * (md === 'open' ? 0.19 : 0.1)); c.fill(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = md === 'open' ? 0.9 : 0.5; blitSized(c, glowSprite(MINT), fx - r * 0.5, top - r * 0.3, r * 1.3, r * 1.3); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      // the hinged front plate
      c.save(); c.translate(fx + r * 0.04, top); c.rotate(plate); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.34, r * 0.08); c.lineTo(r * 0.4, hgt * 0.95); c.lineTo(0, hgt * 1.04); c.closePath(); c.fillStyle = porcelain(c, r * 0.6, r * 0.1, hgt * 0.3); c.fill(); stroke(c, lw); c.restore(); joint(c, fx + r * 0.04, top, r * 0.07); },
  });
  Object.assign(EXT, { paradoxmite: 3.0, choirlessmouth: 2.8, worldleech: 3.0, unbornpilgrim: 3.0, coffinrunner: 3.6 }); Object.assign(NF, { paradoxmite: 6, choirlessmouth: 6, worldleech: 6, unbornpilgrim: 6, coffinrunner: 6 });
  /* v485 YC: the brood's ELEMENT VARIANTS for the three dungeons. One key per species (every rule, tell and test keeps working);
     a variant is told apart by its own m.color (DunArt.monSprite caches type x size x frame x COLOUR x mode, and a painter sees
     o.color), the same colour for all five species of an element. On a dungeon stage every monster of the five gets, the first
     moment it exists: m.color = ELV[v].color, m.cathV = 'l' | 'd' | 't', m.cathEl = the E8 element ('light' | 'dark' | 'thunder').
     The GPU colourways are CATH_BROOD's (20zzk5); here the plain 2D sprites take a tint (multiply + screen over the original
     picture, its own alpha kept). The game has no monster weakness / resistance by element: m.cathEl is data (names, colours) */
  const ELV = {
    l: { id: 'l', el: 'light', biome: 'cathlight', name: 'Radiant', color: '#FFF4EA', mul: '#FFE2F0', scr: '#2A1420', shot: '#FFB3E0', core: '#FFF4FA' },
    d: { id: 'd', el: 'dark', biome: 'cathdark', name: 'Eclipsed', color: '#2B2140', mul: '#7464A8', scr: '#0C0616', shot: '#9C88D6', core: '#EDE6FF' },
    t: { id: 't', el: 'thunder', biome: 'cathstorm', name: 'Storm', color: '#5A6272', mul: '#A7B0C4', scr: '#1E1A00', shot: '#FFD447', core: '#FFFBE0' } };
  const VARIANT_COL = {}; for (const k in ELV) VARIANT_COL[ELV[k].color] = ELV[k].el;
  const ELV_OF_COL = {}; for (const k in ELV) ELV_OF_COL[ELV[k].color] = k;
  const ELV_BIO = { cathlight: 'l', cathdark: 'd', cathstorm: 't' };
  const elvOf = col => ELV_OF_COL[col] || null;
  const BROOD = { paradoxmite: 1, choirlessmouth: 1, worldleech: 1, unbornpilgrim: 1, coffinrunner: 1 };
  let tintTmp = null;
  const tinted = base => function (c, r, ph, o) { const v = o && ELV_OF_COL[o.color]; base.call(this, c, r, ph, o); if (!v) return;
    // (only on a sprite's own canvas, drawn about its centre: a painter called into another picture is left as it is)
    const cv = c.canvas; if (!cv || !c.getTransform) return; const w = cv.width, h = cv.height, M = c.getTransform(); if (M.a !== 1 || M.d !== 1 || M.b || M.c || Math.abs(M.e - w / 2) > 1 || Math.abs(M.f - h / 2) > 1) return;
    const E = ELV[v]; if (!tintTmp || tintTmp.width < w || tintTmp.height < h) { tintTmp = document.createElement('canvas'); tintTmp.width = Math.max(w, tintTmp ? tintTmp.width : 0); tintTmp.height = Math.max(h, tintTmp ? tintTmp.height : 0); }
    const t = tintTmp.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.clearRect(0, 0, tintTmp.width, tintTmp.height); t.drawImage(cv, 0, 0);
    t.globalCompositeOperation = 'multiply'; t.fillStyle = E.mul; t.fillRect(0, 0, w, h); t.globalCompositeOperation = 'screen'; t.fillStyle = E.scr; t.fillRect(0, 0, w, h);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(cv, 0, 0); t.globalCompositeOperation = 'source-over';
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.drawImage(tintTmp, 0, 0, w, h, 0, 0, w, h); c.restore(); };
  for (const k in BROOD) MP[k] = tinted(MP[k]);
  /* a monster of the five takes its stage's variant (and the stage's own numbers: S.cathK { hp, dmg }), once */
  function stampV(m, V, K) { if (!m || m.cathV0) return; m.cathV0 = 1; if (!BROOD[m.type] || m.boss || m.fobj) return;
    m.cathV = V.id; m.cathEl = V.el; m.color = V.color;
    if (K) { if (K.hp && K.hp !== 1) { m.maxhp *= K.hp; m.hp *= K.hp; if (m.shieldMax) { m.shieldMax *= K.hp; m.shield = (m.shield || 0) * K.hp; } } if (K.dmg && K.dmg !== 1) m.dmg *= K.dmg; } }
  Object.assign(CATH, { ELV, VARIANT_COL, ELV_BIO, elvOf, stampV });

  /* ---- their rules ---- */
  const { mon, keepRange } = DunAI;
  const MITE = { range: 4.4, len: 3.8, w: 1.0, wind: 0.75, dur: 0.28, late: 1.0, rest: 0.3 };   // v484 XD: rest 2.4 -> 0.3 (the rest after a pounce; the lane's warning `wind` and the shadow's `late` untouched)
  const MOUTH = { gape: 1.1, lead: 1.15, speed: 10, w: 0.8, rest: 0.8 };   // v484 XD: rest 3.2 -> 0.8 (the output lane's preview `lead` untouched)
  const LEECH = { seek: 16, range: 2.8, recoil: 3.5 };
  const PILGRIM = { cast: 1.6, shut: 0.5, reach: 5.2, guard: 0.45, lasts: 8, rest: 1.8, hit: 0.04 };   // v484 XD: rest 6 -> 1.8 (the interruptible cast and the pulse's ring untouched)
  const RUNNER = { aim: 1.1, speed: 15, w: 1.5, end: 1.7, open: 2.4, shell: 0.5, rest: 0.8, max: 11 };   // v484 XD: rest 3.0 -> 0.8 (the marked lane's `aim` and the exposed window `open` untouched)
  Object.assign(CATH, { RULES: { MITE, MOUTH, LEECH, PILGRIM, RUNNER } });
  Object.assign(mon, {
    /* the mite: it closes in, marks a short lane, pounces along it (1), and one second later its late shadow repeats the
       same committed lane (2). The shadow is the mite's own echo: m.sh, where the body was one second ago */
    paradoxmite(m, A, X) { const C = ctx(X), RX = C.X, me = RX.me;
      const tr = m.trail || (m.trail = []); tr.push(C.t, m.x, m.y, m.z || 0); while (tr.length > 8 && tr[0] < C.t - MITE.late - 0.3) tr.splice(0, 4);
      { let i = 0; while (i + 4 < tr.length && tr[i + 4] <= C.t - MITE.late) i += 4; m.sh = m.sh || { x: m.x, y: m.y, z: 0 }; m.sh.x = tr[i + 1]; m.sh.y = tr[i + 2]; m.sh.z = tr[i + 3]; }
      const S = m.pn;
      if (S) { S.t += A.dt; m.face = Math.cos(S.a) >= 0 ? 1 : -1;
        if (S.t < MITE.wind) { m.mode = 'aim'; return; }
        const u = clamp((S.t - MITE.wind) / MITE.dur, 0, 1); if (u < 1 || !S.landed) { m.mode = 'leap'; m.x = S.x0 + (S.x1 - S.x0) * u; m.y = S.y0 + (S.y1 - S.y0) * u; m.z = Math.sin(u * PI) * 0.6; if (u >= 1) { S.landed = true; m.z = 0; if (RX.unstick) RX.unstick(m); } return; }
        m.mode = 'land'; if (S.t >= MITE.wind + MITE.dur + MITE.late + 0.15) { m.pn = null; m.mode = null; m.cd = MITE.rest + Math.random(); m.pounces = (m.pounces || 0) + 1; }
        return; }
      m.mode = null; if (A.d > 1.5) A.steer(A.sp);
      if (C.live && m.cd <= 0 && A.d < MITE.range && A.d > 1.1 && A.los()) { const a = A.a, len = Math.max(1.2, reach(RX, m.x, m.y, a, MITE.len)), geo = { shape: 'lane', x: m.x, y: m.y, a, len, w: MITE.w, src: m, by: 'brood', kind: 'pounce', dmg: m.dmg * 1.1 };
        m.pn = { t: 0, a, x0: m.x, y0: m.y, x1: m.x + Math.cos(a) * len, y1: m.y + Math.sin(a) * len, len, landed: false,
          t1: tell(RX, Object.assign({ t: MITE.wind + MITE.dur, n: 1 }, geo)), t2: tell(RX, Object.assign({ t: MITE.wind + MITE.dur + MITE.late, n: 2, echo: true, col: P.ORDER, fn: () => sfx(RX, 'blip') }, geo)) }; }
    },
    /* the mouth: it gapes (the gold slit open); a small projectile of yours that reaches it then is swallowed, else it
       gulps a mote of its own. Its paired wall opening (the same tooth symbol) shows the output lane, then spits */
    choirlessmouth(m, A, X) { const C = ctx(X), RX = C.X, me = RX.me; if (!m.op || m.op.gone) pairOpening(C, m); const q = m.op;
      if (m.sp) { const S = m.sp; S.t += A.dt; q.k = clamp(S.t / MOUTH.lead, 0, 1); m.mode = S.fired ? 'spit' : 'full'; m.held = !S.fired;
        if (!S.fired && S.t >= MOUTH.lead) { S.fired = true; q.k = 1; m.spits = (m.spits || 0) + 1; RX.eshot(q.x, q.y - 0.2, S.a, MOUTH.speed, { dmg: m.dmg * (S.pet ? 1.25 : 1), color: m.cathV ? ELV[m.cathV].shot : GOLD_HI, core: m.cathV ? ELV[m.cathV].core : BONE_HI /* v485 YC: a variant spits in its element's colour */, r: 0.22, style: 'orb', src: m, life: S.len / MOUTH.speed + 0.1 }); sfx(RX, 'pop'); }
        if (S.t >= MOUTH.lead + 0.45) { m.sp = null; m.held = false; q.lane = null; q.k = 0; m.mode = null; m.cd = MOUTH.rest + Math.random() * 1.2; }
        return; }
      if (m.gp) { const G = m.gp; G.t += A.dt; m.mode = 'gulp'; q.k = 0.25;
        if (!G.got && RX.shots) for (const b of RX.shots) { if (b.life <= 0 || b.boom || b.boomBig || b.src === 'ult' || (b.r || 0.16) > 0.3) continue; if (Math.hypot(b.x - m.x, b.y - (m.y - 0.2)) < m.r + 0.85) { b.life = 0; G.got = 'pet'; m.swallowed = (m.swallowed || 0) + 1; RX.text(m.x, m.y - m.r - 0.6, 'Swallowed!', GOLD_HI, 13); break; } }
        if (G.got || G.t >= MOUTH.gape) { const a = Math.atan2(me.y - q.y, me.x - q.x), len = Math.max(3, reach(RX, q.x, q.y, a, 14, 0.5));
          m.sp = { t: 0, a, len, pet: G.got === 'pet', fired: false }; m.gp = null; m.held = true; m.mode = 'full'; q.lane = { a, len };
          tell(RX, { shape: 'lane', x: q.x, y: q.y, a, len, w: MOUTH.w, t: MOUTH.lead, src: m, by: 'brood', kind: 'spit', col: P.ORDER, dmg: 0, opening: q }); sfx(RX, 'blip'); }
        return; }
      m.mode = null; q.k = 0; keepRange(m, A, X, 3.5, 6.5);
      if (C.live && m.cd <= 0 && A.d < 9.5) m.gp = { t: 0, got: null };
    },
    /* the leech: it crawls to the nearest free socket and tethers it (the socket's interaction is paused, nothing is
       undone). Any hit breaks the tether and the leech recoils for a few seconds; its death ends it for good */
    worldleech(m, A, X) { const C = ctx(X), RX = C.X;
      if (m.tether) { const s = m.tether; m.mode = 'tether'; m.thT = (m.thT || 0) + A.dt;
        if (s.gone || s.immune || s.active === false || C.sockets.indexOf(s) < 0) { if (s.leech === m) s.leech = null; m.tether = null; m.mode = null; return; }
        if (m.hp < m.hp0 - 0.5) { if (s.leech === m) s.leech = null; m.tether = null; m.mode = null; m.cd = LEECH.recoil; m.breaks = (m.breaks || 0) + 1; RX.text(m.x, m.y - 1.1, 'Tether broken', MINT_HI, 13); m.kbx = (m.x - RX.me.x) * 1.5; m.kby = (m.y - RX.me.y) * 1.5; }
        return; }
      m.mode = null; let best = null, bd = LEECH.seek; if (m.cd <= 0) for (const s of C.sockets) { if (s.immune || s.active === false || s.gone || s.full || s.done || (s.leech && s.leech !== m && suppressed(s))) continue;   /* (never a socket whose work is already complete) */ const d = Math.hypot(s.x - m.x, s.y - m.y); if (d < bd) { bd = d; best = s; } }
      if (best) { const dx = best.x - m.x, dy = best.y - m.y, d = Math.hypot(dx, dy) || 1; if (d > LEECH.range - 0.4) { X.moveEnt(m, dx / d * A.sp * 1.2 * A.dt, dy / d * A.sp * 1.2 * A.dt); m.face = dx >= 0 ? 1 : -1; }
        if (d < LEECH.range) { m.tether = best; best.leech = m; best.tethered = 1; m.mode = 'tether'; m.hp0 = m.hp; m.thT = 0; m.tethers = (m.tethers || 0) + 1; RX.text(best.x, best.y - 1.5, 'TETHERED', CORAL_HI, 14); sfx(RX, 'hiss', 0.4, 0.1, 700); }
        return; }
      if (A.d > 1.3) A.steer(A.sp);
    },
    /* the pilgrim: it hovers at mid range. It closes its petals (a cast: a solid hit interrupts it); closed, the enemies
       near it are shielded; it reopens with a narrow ring pulse. Its shields fall with it */
    unbornpilgrim(m, A, X) { const C = ctx(X), RX = C.X;
      if (m.reelT > 0) { m.reelT -= A.dt; m.mode = null; return; }
      if (m.cast) { const S = m.cast; S.t += A.dt;
        if (!S.done && m.hp < S.hp0 - m.maxhp * PILGRIM.hit) { if (S.tl) S.tl.cancel(); m.cast = null; m.reelT = 0.6; m.cd = 4.5; m.interrupts = (m.interrupts || 0) + 1; RX.text(m.x, m.y - 1.4, 'Interrupted!', MINT_HI, 14); return; }
        if (!S.done) { m.mode = 'cast'; m.castT = S.t; m.castMax = PILGRIM.cast;
          if (S.t >= PILGRIM.cast) { S.done = true; m.mode = 'shut'; m.shields = (m.shields || 0) + 1; let n = 0; for (const q of RX.mons) { if (q === m || q.dead || q.boss || q.fobj || q.type === 'unbornpilgrim' || n >= 5) continue; if (Math.hypot(q.x - m.x, q.y - m.y) < PILGRIM.reach) { n++; shield(q, m); } } sfx(RX, 'chime', 520, 0.3); }
          return; }
        m.mode = 'shut'; if (S.t >= PILGRIM.cast + PILGRIM.shut) { m.cast = null; m.reelT = 0.5; m.cd = PILGRIM.rest + Math.random() * 1.5; wave(RX, { x: m.x, y: m.y, r0: 0.5, r1: PILGRIM.reach, dur: 0.9, w: 0.7, dmg: m.dmg * 1.2, src: m, by: 'brood' }); sfx(RX, 'chime', 392, 0.4); }
        return; }
      m.mode = null; keepRange(m, A, X, 3.2, 5.6);
      if (C.live && m.cd <= 0 && A.d < 9.5) { m.cast = { t: 0, hp0: m.hp, done: false, tl: tell(RX, { shape: 'ring', x: m.x, y: m.y, r0: 0, r1: PILGRIM.reach, t: PILGRIM.cast + PILGRIM.shut, follow: m, src: m, by: 'brood', kind: 'pulse', soft: true, dmg: 0 }) }; }
    },
    /* the runner: durable under its shell. It marks a straight charge and the place it will strike at the lane's end,
       runs it, strikes, and hangs open for a moment: its interior exposed */
    coffinrunner(m, A, X) { const C = ctx(X), RX = C.X, me = RX.me; if (!m.guardFn) m.guardFn = q => (q.mode === 'open' ? 1 : RUNNER.shell);
      if (m.ch) { const S = m.ch; S.t += A.dt; m.face = Math.cos(S.a) >= 0 ? 1 : -1;
        if (S.t < RUNNER.aim) { m.mode = 'aim'; return; }
        const u = clamp((S.t - RUNNER.aim) / S.dur, 0, 1);
        if (!S.struck) { m.mode = 'charge'; m.x = S.x0 + (S.x1 - S.x0) * u; m.y = S.y0 + (S.y1 - S.y0) * u; if (!S.hit && !me.dead && !me.dodge && Math.hypot(me.x - m.x, me.y - m.y) < m.r + me.r + 0.25) { S.hit = true; RX.hurtPet(m.dmg * 1.2, m); }
          if (u >= 1) { S.struck = true; if (RX.unstick) RX.unstick(m); RX.shake(6, 0.25); RX.ring(m.x, m.y, 0.3, RUNNER.end, 0.3, BONE_HI, 0.35); sfx(RX, 'crash'); m.charges = (m.charges || 0) + 1; RX.text(m.x, m.y - 1.5, 'Exposed!', MINT_HI, 14); } return; }
        m.mode = 'open'; m.exposed = RUNNER.aim + S.dur + RUNNER.open - S.t; if (m.exposed <= 0) { m.exposed = 0; m.ch = null; m.mode = null; m.cd = RUNNER.rest + Math.random(); }
        return; }
      m.mode = null; if (A.d > 2.2) A.steer(A.sp);
      if (C.live && m.cd <= 0 && A.d < 10 && A.d > 2.4 && A.los()) { const a = A.a, len = Math.max(2, Math.min(reach(RX, m.x, m.y, a, RUNNER.max), A.d + 2.5)), dur = len / RUNNER.speed, x1 = m.x + Math.cos(a) * len, y1 = m.y + Math.sin(a) * len, T0 = RUNNER.aim + dur;
        m.ch = { t: 0, a, len, dur, x0: m.x, y0: m.y, x1, y1, hit: false, struck: false,
          lane: tell(RX, { shape: 'lane', x: m.x, y: m.y, a, len, w: RUNNER.w, t: T0, src: m, by: 'brood', kind: 'charge', dmg: 0 }),
          end: tell(RX, { shape: 'disc', x: x1, y: y1, r1: RUNNER.end, t: T0, src: m, by: 'brood', kind: 'strike', dmg: m.dmg * 1.5 }) }; }
    },
  });
  /* a pilgrim's shield on q: a share of every blow turned, for a few seconds or until the pilgrim falls */
  function shield(q, by) { if (q.pilSh) { q.pilSh.t = PILGRIM.lasts; q.pilSh.by = by; return; } const prev = q.guardFn || null; q.pilSh = { by, t: PILGRIM.lasts, prev, gpu: -1 }; q.guardFn = (mm, o) => Math.min(prev ? prev(mm, o) : 1, PILGRIM.guard); }
  function unshield(q) { const S = q.pilSh; if (!S) return; q.guardFn = S.prev; q.pilSh = null; }
  function broodTick(C, dt) { const X = C.X;
    for (const m of X.mons) { if (m.pilSh) { m.pilSh.t -= dt; if (m.pilSh.t <= 0 || m.dead || !m.pilSh.by || m.pilSh.by.dead) unshield(m); }
      if (m.type === 'worldleech' && m.tether && (m.dead || heldMon(m))) { const s = m.tether; if (s.leech === m) s.leech = null; m.tether = null; m.mode = null; if (!m.dead) m.cd = Math.max(m.cd || 0, 1.5); } }
    for (const s of C.sockets) s.tethered = suppressed(s) ? 1 : 0;
    for (let i = C.openings.length - 1; i >= 0; i--) { const q = C.openings[i]; if (q.mouth && q.mouth.dead) { q.mouth = null; q.lane = null; q.k = 0; if (q.auto) { q.gone = true; C.openings.splice(i, 1); } } }
    for (const Pk of C.packs) if (!Pk.done && Pk.mons.every(m => m.dead)) { Pk.done = true; if (Pk.onClear) Pk.onClear(Pk); } }
  /* the brood's own marks in 2D (whatever the GPU did not take this frame): the mite's late shadow, the leech's tether,
     the pilgrim's shield */
  function broodGround(c, C) { const X = C.X, T = X.Tz();
    for (const m of X.mons) { if (m.dead || m.gpu === C.fr) continue;
      if (m.type === 'paradoxmite' && m.sh && (Math.abs(m.sh.x - m.x) + Math.abs(m.sh.y - m.y) > 0.05 || m.pn)) { const Xs = X.sx(m.sh.x), Ys = X.sy(m.sh.y), r = m.r * T; c.save(); c.fillStyle = 'rgba(8,5,16,.5)'; ell(c, Xs, Ys + r * 0.6, r * 0.95, r * 0.3); c.fill(); c.globalAlpha = 0.42; c.fillStyle = '#0A0714'; ell(c, Xs, Ys - r * 0.35 - (m.sh.z || 0) * T, r * 0.6, r * 0.72); c.fill(); c.restore(); }
      if (m.type === 'worldleech' && m.tether) { const s = m.tether, x0 = X.sx(m.x), y0 = X.sy(m.y) - T * 0.3, x1 = X.sx(s.x), y1 = X.sy(s.y), t = (typeof reduceMotion !== 'undefined' && reduceMotion) || lowFx() ? 0 : C.t; c.save();   /* (reduced motion: the tether holds still) */ c.globalCompositeOperation = 'lighter'; c.shadowColor = MINT; c.shadowBlur = T * 0.25; c.strokeStyle = rgba(MINT_HI, 0.85); c.lineWidth = Math.max(1.5, T * 0.06); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, w = Math.sin(u * PI) * Math.sin(u * 9 - t * 5) * T * 0.16, nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1, px = x0 + (x1 - x0) * u + nx / nl * w, py = y0 + (y1 - y0) * u + ny / nl * w; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.restore(); } } }
  function broodOver(c, C) { const X = C.X, T = X.Tz();
    for (const m of X.mons) if (!m.dead && m.type === 'choirlessmouth' && m.op && m.gpu !== C.fr) icon(c, 'tooth' + (1 + (m.sym % 3)), X.sx(m.x), X.sy(m.y) - m.r * T * 1.7, T * 0.4, m.mode === 'gulp' || m.mode === 'full' ? (OPC[C.elv] ? OPC[C.elv].symHi : GOLD_HI) : (OPC[C.elv] ? OPC[C.elv].sym : GOLD) /* v485 YC: a dungeon's element colours */);   // (the tooth symbol it shares with its wall opening)
    for (const m of X.mons) { if (m.dead || !m.pilSh || m.pilSh.gpu === C.fr || m.gpu === C.fr) continue; const Xs = X.sx(m.x), Ys = X.sy(m.y) - m.r * T * 0.5, R = m.r * T * 1.45, k = clamp(m.pilSh.t / 0.6, 0, 1); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(Xs, Ys, R * 0.4, Xs, Ys, R); g.addColorStop(0, rgba(MINT, 0)); g.addColorStop(0.8, rgba(MINT, 0.16 * k)); g.addColorStop(1, rgba(MINT_HI, 0.5 * k)); c.fillStyle = g; c.beginPath(); c.arc(Xs, Ys, R, 0, TAU); c.fill();
      for (let i = 0; i < 3; i++) { const a = -PI / 2 + i * TAU / 3; c.strokeStyle = rgba(BONE_HI, 0.5 * k); c.lineWidth = Math.max(1.2, T * 0.04); c.beginPath(); c.arc(Xs, Ys, R, a - 0.7, a + 0.7); c.stroke(); } c.restore(); } }
  Object.assign(CATH, { shield, unshield, pairOpening });

  /* ======================= the boss arenas ======================= */
  const ARENAS = {
    /* Irix: the thirty-six-metre circular forecourt, four gates at the cardinal edges */
    irix: { R: 18, carve(set, C) {}, start(C) { return { x: C.x + 0.5, y: C.y + C.R - 3.2 }; } },
    /* Ulthess: the thirty-eight-metre observatory disc, four world pylons round a safe centre */
    ulthess: { R: 19, carve(set, C) {}, start(C) { return { x: C.x + 0.5, y: C.y + C.R - 3.2 }; } },
    /* Orryg: a forty-four-metre platform: a solid thirty-four-metre disc and four broad alcoves reaching the rim (on the
       diagonals; the four gates stand at the cardinal edges of the disc) */
    orryg: { R: 22, disc: 17, alcoves: [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4], alcoveW: 0.42,
      inside(C, x, y) { const dx = x - C.x, dy = y - C.y, d = Math.hypot(dx, dy); if (d < ARENAS.orryg.disc) return true; if (d >= ARENAS.orryg.R) return false; const a = Math.atan2(dy, dx); return ARENAS.orryg.alcoves.some(q => { let da = a - q; while (da > PI) da -= TAU; while (da < -PI) da += TAU; return Math.abs(da) < ARENAS.orryg.alcoveW; }); },
      carve(set, C) { for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x++) { const tx = Math.floor(C.x) + x, ty = Math.floor(C.y) + y; set(tx, ty, ARENAS.orryg.inside(C, tx + 0.5, ty + 0.5) ? T_FLOOR : T_SOLID); } },
      start(C) { return { x: C.x + 0.5, y: C.y + ARENAS.orryg.disc - 3.2 }; } },
  };
  const bossMake = {};
  /* the owner's own export, read lazily: CATH_IRIX / CATH_ULTHESS / CATH_ORRYG = { arena, make(X, self, H) } (or CATH.defArena) */
  const ownerOf = id => { try { return id === 'irix' ? (typeof CATH_IRIX !== 'undefined' ? CATH_IRIX : null) : id === 'ulthess' ? (typeof CATH_ULTHESS !== 'undefined' ? CATH_ULTHESS : null) : id === 'orryg' ? (typeof CATH_ORRYG !== 'undefined' ? CATH_ORRYG : null) : null; } catch (e) { return null; } };
  function defArena(id, o) { if (!ARENAS[id]) ARENAS[id] = {}; for (const k of ['R', 'carve', 'start']) if (o[k] != null) ARENAS[id][k] = o[k]; if (o.make) bossMake[id] = o.make; return ARENAS[id]; }
  Object.assign(CATH, { ARENAS, bossMake, defArena });

  /* ======================= the rift ======================= */
  const SEALING = { fall: 'ORRYG FALLS SILENT', sub: 'Its ribs lose their light and settle into a silent open flower; the heart splits, and the Passage Sigil is free', sigil: 'THE PASSAGE SIGIL', name: 'The Cathedral of Uncreation', color: MINT_HI,
    onFall() { const C = CUR; if (!C) return; C.unwinding = true; try { if (typeof CATH_SKY !== 'undefined' && CATH_SKY.set) CATH_SKY.set('still', 1); } catch (e) {} for (const p of C.tells) p.cancel(); C.waves.length = 0; const X = C.X; if (X && X.after) X.after(1.6, () => { sfx(X, 'chime', 294, 0.6); X.after(0.12, () => sfx(X, 'chime', 440, 0.45)); }); } };
  const ST = (typeof CATH_STAGES !== 'undefined' && CATH_STAGES) || {};
  /* a placeholder section: a plain hall with one of the section's packs in it; the way on opens when the pack is down */
  function room(w, h) { const rows = []; for (let y = 0; y < h; y++) { let s = ''; for (let x = 0; x < w; x++) s += (x === 0 || y === 0 || x === w - 1 || y === h - 1) ? '#' : '.'; rows.push(s); }
    const put = (x, y, ch) => { rows[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1); }; put(w >> 1, h - 3, 'S'); put(w >> 1, 2, 'E'); put(w >> 1, h >> 1, 'P'); return rows; }
  const placeholder = (name, goal, types, extra) => ({ name, goal, how: goal, placeholder: true, layout: room(24, 20), legend: { E: {}, P: {} },
    make(X, self, H) { const e = X.M.marks.E[0], p = X.M.marks.P[0], open = () => { self.done = true; H.setExit(e.x, e.y, 'The way on'); };
      const x = extra ? extra(X, self, H, p) : null; let Pk = null; if (types && types.length) Pk = pack(X, types, { x: p.x, y: p.y, r: 2.6, tag: 'p', onClear: open }); else open();
      return { pack: Pk, x, goal: () => (self.done ? 'The way on is open' : Pk ? `${goal} · ${Pk.alive()} left` : goal) }; } });
  /* a boss stage: the owner's fiend and arena when they are there, a placeholder room until then */
  function bossStage(id, o) { const ph = placeholder(o.room, `${o.bossName} is not here yet: walk on`, null);
    const S = { biome: o.biome, name: o.room, boss: id, goal: o.bossName, seal: !!o.seal, par: o.par, layout: ph.layout, legend: ph.legend,
      make(X, self, H) { if (!RIFT_FIENDS[id]) return ph.make(X, self, H); const G = ownerOf(id), mk = bossMake[id] || (G && G.make); return mk ? mk(X, self, H) || {} : {}; } };
    Object.defineProperty(S, 'kind', { enumerable: true, get: () => (RIFT_FIENDS[id] ? 'boss' : 'puzzle') });
    Object.defineProperty(S, 'how', { enumerable: true, get: () => (RIFT_FIENDS[id] ? undefined : ph.how) });
    return S; }
  /* one card at a time: the engine's stage title card (g.intro: the section's name and goal) is still up when a section's own
     opening banner is raised, so both stood stacked. A banner raised while the card shows now waits until the card has gone */
  const oneCard = X => { if (!X || !X.banner || X.banner.cathOne) return; const b = X.banner, f = function (...a) { const g = X.g; if (g && g.intro > 0.05 && X.after) X.after(g.intro + 0.2, () => b.apply(X, a)); else return b.apply(X, a); }; f.cathOne = true; X.banner = f; };
  const trial = (P0, biome, par) => Object.assign({ biome }, P0, { kind: 'puzzle', trial: true, par }, P0.make ? { make(X, self, H) { oneCard(X); return P0.make.call(this, X, self, H); } } : {});
  /* v485 YC: an elemental dungeon: the engine's standard generated floor (kind 'fight': rooms and corridors, finite rolled packs
     of the five species only (S.mobsOnly), no mini boss), cleared to open the way on. S.elv picks the brood's colourway; S.cathK
     { hp, dmg } is the dungeon's own share of its monsters' health and blows (on top of the rift's monEase / monHpK, which the
     sections share), measured with tests/_xd-bench.js against Rift 11's fight floors */
  const dungeon = (v, name, introSub, mobs, cathK, par) => ({ kind: 'fight', biome: ELV[v].biome, elv: v, name, introSub, goal: 'Clear the dungeon: every monster', how: `The ${ELV[v].name.toLowerCase()} brood: the five species of the cathedral in the colours of ${E8[ELV[v].el] ? E8[ELV[v].el].name : ELV[v].el}. Clear every monster; the far door then opens.`,
    mobs, mobsOnly: true, mini: null, noMini: true, mod: null, cathK, par });
  const Rf = defRift({
    ease: 0.55, monEase: 3.63, monHpK: 0.237,   // v484 XD: measured with tests/_xd-bench.js (tests/_kd-bench.js's terms + a practised player for the sections and the counters), like for like: the sections' combat per minute ~125 of Rift 11's normal combat, no single blow over ~82% of the pet's health (the mite's pounce at the top of it): the packs' blows 3.63 and health 0.86 of the floor's (monEase x monHpK), the species' rests and blows below. Provisional before: monEase 1.144, monHpK 0.795
    liveCap: 48, trialPuzzle: true,   // v487 YC: 24 -> 48 alive at once (the dungeons' x5 floors; measured on the GPU path: 72 brood on screen at DPR 3 = ~27 WebGL draws and ~214 drawImage a frame once baked, 48 = ~170; Rift 11 ships 60)
    id: 'threshold', n: 12, name: 'The Cathedral of Uncreation', lvl: 100, sigil: 'Passage', biome: 'coffincity', aff: ['light', 'dark'], region: 'the swallowed mountain',
    blurb: 'The twelfth rift has swallowed a mountain and grown a cathedral round an unborn universe. Turn the city inside its coffin, clear its three elemental naves, make one living circuit of four dead worlds, and seal the last passage.', gate: null,   // v487 YC: (the Funeral of Tomorrow dropped)
    stageNote: 'Eight stages: three elemental dungeons to clear (Light, Dark, Thunder), two puzzle sections with their own packs (the coffin city, the orrery), and three beasts: Irix, Ulthess and Orryg, who seals the rift. About fifty to sixty minutes once you know it, best played over several sittings: every stage is a checkpoint.',   // v487 YC (v485: nine stages)
    mapNote: 'Eight stages: three elemental dungeons, two puzzle sections and three beasts. About fifty to sixty minutes once you know it; every stage is a checkpoint.',   // v487 YC
    monCount: 1.0 /* v487 YC: x5 the dungeons' monsters (the user): ~112 a floor (was ~23 at 0.22) */, typeShare: { coffinrunner: 0.14, choirlessmouth: 0.12 },   // v485 YC: the three dungeons' generated floors only (kind 'fight': the sections' packs are authored and the bosses' adds their own): about 30 monsters a floor, runners and mouths held to a share (and a mouth to a pack, everyStage)
    mons: ['paradoxmite', 'choirlessmouth', 'worldleech', 'unbornpilgrim', 'coffinrunner'], sealing: SEALING,
    stages: [
      // v485 YC: nine stages: an elemental dungeon before each section (0 Light, 3 Dark, 6 Thunder; the Thunder one the hardest)
      dungeon('l', 'The Radiant Nave', 'White marble and rose light: clear every monster', ['paradoxmite', 'unbornpilgrim', 'paradoxmite', 'choirlessmouth', 'worldleech', 'unbornpilgrim', 'coffinrunner', 'paradoxmite'], { hp: 0.585, dmg: 0.46 /* v487 YC: 0.77 -> 0.46 with the x5 floor (48 alive): see the report */ }, 150),
      trial(ST.COFFIN || placeholder('The City Inside the Coffin', 'Defeat the gallery\'s guards', ['paradoxmite', 'paradoxmite', 'choirlessmouth', 'unbornpilgrim']), 'coffincity', 135),
      bossStage('irix', { biome: 'coffincity', room: 'The Forecourt', bossName: 'Irix, the Walking Cathedral', par: 105 }),
      dungeon('d', 'The Eclipsed Crypt', 'Black obsidian under a dark sun: clear every monster', ['paradoxmite', 'choirlessmouth', 'worldleech', 'paradoxmite', 'unbornpilgrim', 'coffinrunner', 'worldleech', 'paradoxmite'], { hp: 0.7, dmg: 0.42 /* v487 YC: 0.7 -> 0.42 */ }, 150),   // v485 YC
      trial(ST.ORRERY || placeholder('The Orrery of Stillborn Worlds', 'Defeat the dais\'s guards', ['worldleech', 'worldleech', 'choirlessmouth', 'choirlessmouth'], (X, self, H, p) => [-4, 4].map((dx, i) => hold(X, { x: p.x + dx, y: p.y + 4, r: 1.3, need: 3, socket: true, sym: i ? 'light' : 'growth', label: 'A test socket' }))), 'orrery', 135),
      bossStage('ulthess', { biome: 'orrery', room: 'The Observatory Disc', bossName: 'Ulthess, the Widow of Worlds', par: 120 }),
      dungeon('t', 'The Storm Belfry', 'Storm slate and live gold: clear every monster', ['coffinrunner', 'paradoxmite', 'paradoxmite', 'choirlessmouth', 'coffinrunner', 'paradoxmite', 'worldleech', 'unbornpilgrim'], { hp: 0.62, dmg: 0.48 /* v487 YC: 0.8 -> 0.48 */ }, 160),   // v485 YC
      // v487 YC: the Funeral of Tomorrow (CATH_STAGES.FUNERAL, XP's) is no longer a stage (the user: the rift felt too bloated); its code stays in 20zzj
      bossStage('orryg', { biome: 'funeral', room: 'The Birth Chamber', bossName: 'Orryg, the Unborn Infinity', seal: true, par: 255 }),
    ],
  });
  /* every stage: the holds, tells, sockets, openings and packs run here and are drawn here (2D) unless the GPU took them */
  Rf.everyStage = (X, self, H) => { const C = ctx(X); C.X = X; C.live = true; CUR = C; const quiet = !!(self.S && self.S.kind !== 'boss'); let ambT = 1.5, ambN = 0;
    // v485 YC: a dungeon stage's variant: every monster of the five, the first moment it exists (made with the floor, held back in
    // g.reserve by the live cap, or made later by an event), takes its colourway and the dungeon's own numbers
    const V = self.S && self.S.elv && ELV[self.S.elv] || null, VK = V ? self.S.cathK || null : null;
    // (and the bowls never crowd a room: at most one mouth to a pack and to a room, two in a big room; a mouth over the cap becomes
    // another of the dungeon's species, the one its pack has least of, before it is ever seen)
    const mouthN = {}, alt = V ? (self.S.mobs || []).filter(t => t !== 'choirlessmouth' && MON[t]) : [];
    const capMouth = m => { if (m.type !== 'choirlessmouth' || !alt.length || m.boss || m.fobj) return; const rm = X.M && X.M.rooms && X.M.rooms[m.room], big = rm && rm.w * rm.h >= 220 ? 2 : 1, kp = 'p' + m.pack, kr = 'r' + m.room;
      let over = (mouthN[kp] || 0) >= 1 || (mouthN[kr] || 0) >= big; if (m.pack == null && m.room == null) over = X.mons.some(q => q !== m && !q.dead && q.type === 'choirlessmouth' && Math.hypot(q.x - m.x, q.y - m.y) < 7);
      if (!over) { mouthN[kp] = (mouthN[kp] || 0) + 1; mouthN[kr] = (mouthN[kr] || 0) + 1; return; }
      const have = {}; for (const q of X.mons.concat((X.g && X.g.reserve) || [])) if (q.pack === m.pack && q !== m) have[q.type] = (have[q.type] || 0) + 1; let t = alt[0]; for (const u of alt) if ((have[u] || 0) < (have[t] || 0)) t = u;
      const A = MON[m.type], B = MON[t]; m.type = t; m.hp *= B.hp / A.hp; m.maxhp *= B.hp / A.hp; m.dmg *= B.dmg / A.dmg; m.spd *= B.spd / A.spd; m.r = B.r * (m.elite ? 1.35 : 1); m.xp *= B.xp / A.xp; m.mv = B.fly ? 1 : 0; if (m.ename) m.ename = m.ename.replace(A.name, B.name); };
    const stampAll = () => { if (!V) return; const L = X.mons; for (let i = 0; i < L.length; i++) if (!L[i].cathV0) { capMouth(L[i]); stampV(L[i], V, VK); } const Rv = X.g && X.g.reserve; if (Rv) for (let i = 0; i < Rv.length; i++) if (!Rv[i].cathV0) { capMouth(Rv[i]); stampV(Rv[i], V, VK); } };
    stampAll(); C.elv = V ? V.id : null;
    return { CATH, C, H, V,
      update(dt) { CUR = C; C.t += dt; if (C.unwinding) C.unwind = Math.min(1, C.unwind + dt / 6); stampAll();
        // the cathedral's own sound under the song (the sections only): a slow organic pulse, now and then a distant choral note
        if (quiet && !X.g.won) { ambT -= dt; if (ambT <= 0) { ambT = 2.6; ambN++; sfx(X, 'note', 55, 0.45, 'sine', 0.06); sfx(X, 'note', 55, 0.4, 'sine', 0.035, undefined, 0.3); if (ambN % 4 === 1) { sfx(X, 'note', 220, 2.2, 'sine', 0.022); sfx(X, 'note', 329.6, 2.2, 'sine', 0.016, undefined, 0.05); sfx(X, 'note', 440, 2.0, 'sine', 0.01, undefined, 0.1); } } }
        for (const h of C.holds) holdTick(C, h, dt); tellTick(C, dt); broodTick(C, dt); },
      drawGround(c) { C.fr++; stampAll(); if (CATH.gl && CATH.gl.ground) { try { CATH.gl.ground(c, X); } catch (e) {} }
        for (const h of C.holds) if (h.gpu !== C.fr) holdArt(c, X, h);
        for (const q of C.openings) if (q.gpu !== C.fr) openingArt(c, X, q);
        for (const p of C.tells) if (p.gpu !== C.fr) tellArt(c, X, p);
        for (const w of C.waves) if (w.gpu !== C.fr) waveArt(c, X, w);
        broodGround(c, C); },
      drawOver(c) { if (CATH.gl && CATH.gl.over) { try { CATH.gl.over(c, X); } catch (e) {} } broodOver(c, C);
        // the order badges of whatever the 2D drew this frame, over everything standing (a GPU owner draws its own)
        const T = X.Tz(); for (const h of C.holds) if (h.gpu !== C.fr && h.n != null) badge(c, X.sx(h.x) + h.r * T * 0.86, X.sy(h.y) - h.r * T * 0.7, Math.max(14, T * 0.5), h.n);
        for (const p of C.tells) if (p.gpu !== C.fr) tellBadge(c, X, p); } }; };
  /* v485 YC: the save. A v484 save's checkpoints (RS.prog.threshold: the next stage to play; RS.replay.threshold: a sealed rift's
     replay checkpoint) were indices into the six stages; they move to the same stage of the nine, once, on the load (s.rift.ver
     .threshold 2 marks it done; a new save starts at 2). 1 Irix -> 2, 2 ORRERY -> 4, 3 Ulthess -> 5, 4 FUNERAL -> 7, 5 Orryg -> 8.
     0 stays 0: a checkpoint of 0 means nothing of the rift was cleared yet (a fresh start, a restart, or a sealed rift's reset), so
     the run starts at the new first stage, the Light dungeon. No reward is granted by the move */
  /* v487 YC: version 3, eight stages (the FUNERAL dropped): a v485 / v486 checkpoint (version 2, nine stages) keeps 0..6 and both 7 (the
     FUNERAL next) and 8 (Orryg next) become 7, Orryg. A v484 save (version 0/1) goes through both steps in turn (6 -> 9 -> 8):
     0 0, 1 2, 2 4, 3 5, 4 7, 5 7. Once, on the load (ver.threshold 3) */
  const MIG6 = [0, 2, 4, 5, 7, 8], MIG9 = [0, 1, 2, 3, 4, 5, 6, 7, 7]; Rf.VER = 3; Rf.mapOld = p => MIG6[Math.max(0, Math.min(5, p | 0))];   // (v485's six -> nine, then v487's nine -> eight)
  Rf.map9 = p => MIG9[Math.max(0, Math.min(8, p | 0))];
  Rf.migrate = (s, o) => { const r = s && s.rift; if (!r) return; if (!r.ver || typeof r.ver !== 'object') r.ver = {};
    const was = o && o.rift && o.rift.ver && +o.rift.ver.threshold || 0; if (was >= 3) { r.ver.threshold = 3; return; }
    const mv = p => { let q = p | 0; if (was < 2) q = Rf.mapOld(q); return Math.min(Rf.stages.length - 1, Rf.map9(q)); };
    if (r.prog && r.prog.threshold != null) r.prog.threshold = mv(r.prog.threshold);
    if (r.replay && r.replay.threshold) r.replay.threshold = mv(r.replay.threshold);
    r.ver.threshold = 3; };
  Object.assign(CATH, { SEALING, placeholder, Rf }); Rf.CATH = CATH;   // (RIFT_BY_ID.threshold.CATH: the tests' way in)
})();
