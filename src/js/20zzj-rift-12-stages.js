/* ---------- v484 XP: Rift 12, the Cathedral of Uncreation: its three puzzle sections ----------
   CATH_STAGES.COFFIN   The City Inside the Coffin (stage 1). A forty-tile gallery; a twelve-tile black stone coffin stands open in its
                        middle holding a model city of four square districts (NW, NE, SE, SW), each with an L-shaped main street; four
                        immense windows on the north side show the same districts at full size, hanging over the abyss, turning when the
                        model turns. Each district turns in clockwise quarter turns from its own plinth beside the coffin (stand in its
                        ring: the model and the diagram PREVIEW both changes, holding still confirms one turn): turning one clockwise
                        also turns the NEXT district round the square (NW -> NE -> SE -> SW -> NW) counter-clockwise. A Resonance anchor
                        (one at a time, placed / moved / removed at a district's anchor socket) holds a district against the linked turn;
                        an anchored district cannot be turned directly. Undo and Reset; joints light where two street ends meet; nothing
                        is placed for the player. All four start with north and east street ends; the one route that visits both seals is
                        NW west-south, SW north-east, SE west-north, NE south-east. The stair at the coffin's foot opens on confirmation:
                        down it the party comes out in the city at full size (the coffin's rim round the sky) and walks the route as
                        assembled: the bell seal in the south-west district (a runner and three mites), the open-eye seal in the south-east
                        (a leech tethering it, a mouth, two mites), then the cathedral doors in the north-east. Districts turn only from
                        the gallery (the party is recalled there first); the way back up is always open; collected seals stay collected.
   CATH_STAGES.ORRERY   The Orrery of Stillborn Worlds (stage 3). A broad ivory ring round a central control dais in a hollow black sphere.
                        Six dead worlds hover over plinths (Cinder, Tide, Prism, Seed, Maw, Crown); four orbit sockets on the ring join in
                        one clockwise circuit. Standing by a world plays its demonstration (what it consumes, what it produces) and writes
                        the fact on the dais' diagram for good. The pet lifts a world in a Resonance bubble and carries it to a socket (or
                        back). Each filled socket feeds the next filled one clockwise: a working link lights, a broken one names the missing
                        resource. Four different worlds, every link working (Cinder -> Tide -> Prism -> Seed -> Cinder, any rotation), and
                        both guard packs down: the circuit closes, the giant worlds begin to orbit, and a last finite defence comes (two
                        leeches for opposite sockets, two mites for the party). All four down: the bridge forms.
   CATH_STAGES.FUNERAL  The Funeral of Tomorrow (stage 5). A hall of closed eyes and three biers carrying star-outlines of the active pet,
                        a door inside a black pearl (a tiny projected party reaches it first), then a thirty-tile ritual court run by the
                        shared kit CATH_RITUAL (below): a safe rehearsal that shows each wrong order's own failure, the echo programmed
                        Veil / Catch / Ground at its three pads, receivers Crown / Root / Eye with their engravings, the whole beam route
                        shown before the shot, three six-second beats stamped on the floor score, two mites on beat one.
   CATH_RITUAL          the shared ritual kit (also Orryg's third phase): rules, objects, the plain 2D drawing; lit by 20zzk2 on the GPU.
   The pure rule kernels (no engine): CATH_STAGES.CITY (the linked turns, the anchor, joints, reach, a breadth-first solver),
   CATH_STAGES.CIRCUIT (the worlds' table, links, loops), CATH_RITUAL.judge. Checked by tests/_xp-rules.js (node) and tests/_xp-stages.js.
   This file loads BEFORE 20zzk (CATH): every CATH / CATH_PROPS / CATH_TRIALS_GL use is lazy, inside make() or a draw.
   Everything here draws in plain 2D (complete, readable, no WebGL needed); 20zzk2 (CATH_TRIALS_GL) takes each drawing over on the GPU
   through one-line hooks (gl('name', ...) -> true when it drew). */
const CATH_STAGES = {};
const CATH_RITUAL = {};
(() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rgba = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a, 0, 1)})`; };
  const grid = (W, H, ch) => Array.from({ length: H }, () => Array(W).fill(ch));
  const alive = list => list.filter(m => !m.dead);
  const PAL = { BONE: '#E5DFC9', BONE_HI: '#F6F1E2', BONE_D: '#A9A28C', PLUM: '#171222', PLUM_HI: '#3A2E4A', PLUM_M: '#261D36', GOLD: '#B89A60', GOLD_HI: '#E6CF95', GOLD_D: '#7A6338', MINT: '#9CF0DE', MINT_HI: '#DFFFF7', CORAL: '#E58A87', CORAL_HI: '#F7BDB6', INK: '#0D0914', HARM: '#FFB35C' };
  const calm = () => (typeof st !== 'undefined' && st && !!st.lowFx) || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const font = () => (typeof arcFont !== 'undefined' ? arcFont : 'sans-serif');
  const label = (c, s, x, y, size, col, al) => { size = Math.max(9, size * 1.2); c.save(); c.font = `800 ${Math.round(size)}px ${font()}`; c.textAlign = al || 'center'; if (!al || al === 'center') { const m = c.getTransform ? c.getTransform() : null; if (m && !m.b && !m.c && m.a > 0) { const hw = c.measureText(s).width / 2 + 4, L = -m.e / m.a, Rr = (c.canvas.width - m.e) / m.a; if (hw * 2 < Rr - L && x > L - hw && x < Rr + hw) x = clamp(x, L + hw, Rr - hw); } } c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,5,14,.8)'; c.fillStyle = col || '#FFFFFF'; c.strokeText(s, x, y); c.fillText(s, x, y); c.restore(); };
  const ell = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); };
  const glow2 = (c, x, y, r, col, a) => { if (!(a > 0.01) || !(r > 0.5)) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  /* the GPU layer's hooks (20zzk2): gl('name', ...) -> true when CATH_TRIALS_GL drew it (so the 2D below is skipped) */
  const GLR = () => (typeof CATH_TRIALS_GL !== 'undefined' ? CATH_TRIALS_GL : null);
  const gl = (name, a, b, c2, d, e, f, g, h) => { const G = GLR(); if (!G || !G[name]) return false; try { return !!G[name](a, b, c2, d, e, f, g, h); } catch (err) { if (G.fail) G.fail(name, err); return false; } };
  const CREF = () => (typeof CATH !== 'undefined' ? CATH : null);

  /* ======================= the pure rule kernels ======================= */
  /* ---- the city: four districts round a square, linked quarter turns, one anchor ----
     A state: { rot: { NW, NE, SE, SW } (clockwise quarter turns from the start), anchor: null | id }. A district's L street has two
     ends: at rot 0 north and east, each clockwise quarter turn moves both one step N -> E -> S -> W. Turning district d clockwise
     also turns next(d) (the next district clockwise round the square: NW -> NE -> SE -> SW -> NW) counter-clockwise, unless that one
     is anchored; an anchored district cannot be turned directly. */
  const CITY = (() => {
    const IDS = ['NW', 'NE', 'SE', 'SW'], DIR = ['N', 'E', 'S', 'W'], OPP = { N: 'S', E: 'W', S: 'N', W: 'E' };
    const NAME = { NW: 'north-west', NE: 'north-east', SE: 'south-east', SW: 'south-west' };
    const TARGET = { NW: 2, NE: 1, SE: 3, SW: 0 };
    const m4 = r => ((r % 4) + 4) % 4;
    const next = d => IDS[(IDS.indexOf(d) + 1) % 4];
    const ends = r => [DIR[m4(r)], DIR[m4(r + 1)]];
    const fresh = () => ({ rot: { NW: 0, NE: 0, SE: 0, SW: 0 }, anchor: null });
    const clone = s => ({ rot: { NW: s.rot.NW, NE: s.rot.NE, SE: s.rot.SE, SW: s.rot.SW }, anchor: s.anchor || null });
    const key = s => IDS.map(d => m4(s.rot[d])).join('') + (s.anchor || '-');
    /* what a clockwise turn of d would do: { ok, why, d, also (the linked district that turns back, or null when it is anchored) } */
    function preview(s, d) { if (IDS.indexOf(d) < 0) return { ok: false, why: 'none', d, also: null }; if (s.anchor === d) return { ok: false, why: 'anchored', d, also: null }; const n = next(d); return { ok: true, why: '', d, also: s.anchor === n ? null : n, held: s.anchor === n ? n : null }; }
    function turn(s, d) { const p = preview(s, d); if (!p.ok) return p; const t = clone(s); t.rot[d] = m4(t.rot[d] + 1); if (p.also) t.rot[p.also] = m4(t.rot[p.also] - 1); p.s = t; return p; }
    /* the anchor: on d (moved there from anywhere), or off (d null, or d the district it is already on) */
    function setAnchor(s, d) { const t = clone(s); t.anchor = !d || s.anchor === d ? null : d; return t; }
    const has = (s, d, dir) => ends(s.rot[d]).indexOf(dir) >= 0;
    /* the six places two street ends can meet (a: one side, b: the other; null = the fixed entrance / exit street) */
    const JOINTS = [{ k: 'in', a: null, b: ['NW', 'W'] }, { k: 'NW-SW', a: ['NW', 'S'], b: ['SW', 'N'] }, { k: 'SW-SE', a: ['SW', 'E'], b: ['SE', 'W'] }, { k: 'SE-NE', a: ['SE', 'N'], b: ['NE', 'S'] }, { k: 'out', a: ['NE', 'E'], b: null }, { k: 'NW-NE', a: ['NW', 'E'], b: ['NE', 'W'] }];
    const ROUTE = ['in', 'NW-SW', 'SW-SE', 'SE-NE', 'out'];
    function joints(s) { const o = {}; for (const j of JOINTS) o[j.k] = (!j.a || has(s, j.a[0], j.a[1])) && (!j.b || has(s, j.b[0], j.b[1])); return o; }
    /* what can be walked to from the entrance: { NW, NE, SE, SW, exit } (a district's two ends meet at its plaza) */
    function reach(s) { const J = joints(s), R = { NW: false, NE: false, SE: false, SW: false, exit: false }, Q = []; if (J.in) { R.NW = true; Q.push('NW'); }
      while (Q.length) { const d = Q.pop(); for (const j of JOINTS) { if (!J[j.k] || !j.a || !j.b) continue; const o = j.a[0] === d ? j.b[0] : j.b[0] === d ? j.a[0] : null; if (o && !R[o]) { R[o] = true; Q.push(o); } } }
      R.exit = R.NE && J.out; return R; }
    const lit = s => { const J = joints(s); return ROUTE.filter(k => J[k]).length; };
    const solved = s => lit(s) === ROUTE.length;
    /* every action from a state: the four turns that are allowed, the anchor on each district or off */
    function moves(s) { const out = []; for (const d of IDS) { const p = turn(s, d); if (p.ok) out.push({ op: 'turn', d, s: p.s }); } for (const d of IDS) if (s.anchor !== d) out.push({ op: 'anchor', d, s: setAnchor(s, d) }); if (s.anchor) out.push({ op: 'anchor', d: null, s: setAnchor(s, null) }); return out; }
    /* the shortest list of actions from s to a solved state (breadth first over at most 1280 states), or null */
    function solve(s, goal) { goal = goal || solved; if (goal(s)) return []; const seen = new Map([[key(s), null]]); let Q = [s];
      while (Q.length) { const N = []; for (const a of Q) for (const m of moves(a)) { const k = key(m.s); if (seen.has(k)) continue; seen.set(k, { from: key(a), op: m.op, d: m.d });
            if (goal(m.s)) { const path = []; let q = k; while (seen.get(q)) { const e = seen.get(q); path.unshift({ op: e.op, d: e.d }); q = e.from; } return path; } N.push(m.s); } Q = N; }
      return null; }
    /* play a list of actions on a state with the same rules the controls use -> the final state (null if one is refused) */
    function play(s, acts) { let t = clone(s); for (const a of acts) { if (a.op === 'turn') { const p = turn(t, a.d); if (!p.ok) return null; t = p.s; } else t = setAnchor(t, a.d); } return t; }
    return { IDS, DIR, OPP, NAME, TARGET, m4, next, ends, fresh, clone, key, preview, turn, setAnchor, has, JOINTS, ROUTE, joints, reach, lit, solved, moves, solve, play,
      AUTHOR: [{ op: 'turn', d: 'NE' }, { op: 'anchor', d: 'NE' }, { op: 'turn', d: 'NW' }, { op: 'turn', d: 'NW' }] };
  })();

  /* ---- the circuit: six worlds, four sockets in one clockwise ring ----
     slots: [id | null x4] clockwise. Each FILLED socket feeds the next filled socket clockwise (an empty socket is passed over), so
     two or three worlds can close a small loop of their own: it powers only those sockets. The circuit is complete when all four
     sockets hold different worlds and every link works. */
  const CIRCUIT = (() => {
    const WORLDS = { cinder: { name: 'Cinder', eats: 'growth', gives: 'heat', cue: 'Roots burn along an open red seam' }, tide: { name: 'Tide', eats: 'heat', gives: 'mist', cue: 'Warm light enters a bowl-shaped ocean and vapour leaves' },
      prism: { name: 'Prism', eats: 'mist', gives: 'light', cue: 'A crystal globe condenses cloud into a white beam' }, seed: { name: 'Seed', eats: 'light', gives: 'growth', cue: 'Broad leaves unfold around a pale core' },
      maw: { name: 'Maw', eats: 'mist', gives: 'heat', cue: 'A toothed ring exhales a short red plume' }, crown: { name: 'Crown', eats: 'heat', gives: 'light', cue: 'A broken gold crown shines as its interior heats' } };
    const IDS = ['cinder', 'tide', 'prism', 'seed', 'maw', 'crown'], RES = { growth: 'Growth', heat: 'Heat', mist: 'Mist', light: 'Light' }, CYCLE = ['cinder', 'tide', 'prism', 'seed'];
    const W = id => { const C = CREF(), T = C && C.WORLDS && C.WORLDS[id]; return T ? { name: T.name || WORLDS[id].name, eats: String(T.eats || T.consumes || WORLDS[id].eats).toLowerCase(), gives: String(T.gives || T.makes || T.produces || WORLDS[id].gives).toLowerCase(), cue: T.cue || WORLDS[id].cue } : WORLDS[id]; };
    /* the links of an arrangement: one per filled socket (none when fewer than two are filled) */
    function links(slots) { const out = [], n = slots.length, filled = []; for (let i = 0; i < n; i++) if (slots[i]) filled.push(i); if (filled.length < 2) return out;
      for (let q = 0; q < filled.length; q++) { const i = filled[q], j = filled[(q + 1) % filled.length], a = W(slots[i]), b = W(slots[j]); out.push({ from: i, to: j, a: slots[i], b: slots[j], res: a.gives, need: b.eats, ok: a.gives === b.eats, skip: (j - i + n) % n - 1 }); }
      return out; }
    function status(slots) { const L = links(slots), filled = slots.filter(Boolean), uniq = new Set(filled).size === filled.length, lit = L.filter(l => l.ok).length;
      const loop = L.length >= 2 && lit === L.length ? L.length : 0;
      return { links: L, filled: filled.length, lit, loop, uniq, seed: filled.indexOf('seed') >= 0, complete: filled.length === 4 && uniq && lit === 4 }; }
    const valid = slots => status(slots).complete;
    return { WORLDS, IDS, RES, CYCLE, W, links, status, valid };
  })();

  /* ---- the ritual's judge: three beats; what the echo holds on each, where the gate points, what the player did ---- */
  const R_ACTS = ['veil', 'catch', 'ground'], R_RECV = { crown: 'heat', root: 'growth', eye: 'light' };
  const R_TEXT = { unveiled: 'The opening discharge was not veiled: it struck the court', nofire: 'The beam was never fired', refused: 'The receiver refused the Light beam', uncaught: 'Nothing caught the star the seal released: it fell back',
    late: 'The star was not carried to the anchor in time', blasted: 'The delayed blast struck the carrier: the star fell', recoil: 'The final recoil was not grounded: it threw the star back' };
  function judge(plan, gate, did, light) { did = did || { fired: true, delivered: true, blasted: false }; light = light || 'light'; const res = (beat, why) => ({ ok: false, beat, why, text: R_TEXT[why] });
    if (!plan || plan[0] !== 'veil') return res(0, 'unveiled');
    if (!did.fired) return res(1, 'nofire'); if (R_RECV[gate] !== light) return res(1, 'refused'); if (plan[1] !== 'catch') return res(1, 'uncaught');
    if (did.blasted) return res(2, 'blasted'); if (!did.delivered) return res(2, 'late'); if (plan[2] !== 'ground') return res(2, 'recoil');
    return { ok: true, beat: -1, why: '', text: 'The star is routed, caught and grounded' }; }

  /* ======================= shared art: icons and the six worlds in plain 2D ======================= */
  const RES_COL = { growth: '#9BE08A', heat: '#F2906B', mist: '#B9D8EE', light: '#FFF2C2' };
  /* an icon by name at (x, y), size s (px): XC's painter when it knows the name, else a plain one of this file's */
  const ICON_MAP = { N: 'gateN', E: 'gateE', S: 'gateS', W: 'gateW', turn: 'cw' };
  function icon(c, name, x, y, s, col) { const C = CREF(); if (C && C.icon) { try { if (C.icon(c, ICON_MAP[name] || name, x, y, s, col) === true) return; } catch (e) {} } iconOwn(c, name, x, y, s, col); }
  function iconOwn(c, name, x, y, s, col) { const r = s * 0.5; c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = Math.max(1.4, s * 0.1); c.strokeStyle = col || '#FFFFFF'; c.fillStyle = col || '#FFFFFF';
    const P = pts => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] * r, p[1] * r) : c.moveTo(p[0] * r, p[1] * r))); };
    switch (name) {
      case 'growth': c.beginPath(); c.moveTo(0, r * 0.9); c.quadraticCurveTo(-r * 1.1, 0, 0, -r * 0.9); c.quadraticCurveTo(r * 1.1, 0, 0, r * 0.9); c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1; c.stroke(); c.beginPath(); c.moveTo(0, r * 0.9); c.lineTo(0, -r * 0.5); c.stroke(); break;
      case 'heat': c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.9, -r * 0.1, r * 0.55, r * 0.5); c.quadraticCurveTo(0, r * 1.2, -r * 0.55, r * 0.5); c.quadraticCurveTo(-r * 0.8, -r * 0.1, -r * 0.2, -r * 0.3); c.quadraticCurveTo(-r * 0.1, -r * 0.7, 0, -r); c.closePath(); c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1; c.stroke(); break;
      case 'mist': for (let i = 0; i < 3; i++) { const yy = (i - 1) * r * 0.55; c.beginPath(); c.moveTo(-r * 0.9, yy); c.quadraticCurveTo(-r * 0.45, yy - r * 0.35, 0, yy); c.quadraticCurveTo(r * 0.45, yy + r * 0.35, r * 0.9, yy); c.stroke(); } break;
      case 'light': c.beginPath(); c.arc(0, 0, r * 0.36, 0, TAU); c.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58); c.lineTo(Math.cos(a) * r * (i % 2 ? 0.82 : 1), Math.sin(a) * r * (i % 2 ? 0.82 : 1)); c.stroke(); } break;
      case 'N': case 'gateN': P([[0, -0.95], [0.7, 0.2], [0.25, 0.2], [0.25, 0.9], [-0.25, 0.9], [-0.25, 0.2], [-0.7, 0.2]]); c.closePath(); c.stroke(); break;
      case 'E': case 'gateE': c.beginPath(); c.arc(0, 0, r * 0.8, -1.1, 1.1); c.stroke(); c.beginPath(); c.arc(-r * 0.15, 0, r * 0.28, 0, TAU); c.fill(); break;
      case 'S': case 'gateS': P([[-0.8, -0.7], [0, 0.9], [0.8, -0.7]]); c.stroke(); P([[-0.4, -0.7], [0, 0.15], [0.4, -0.7]]); c.stroke(); break;
      case 'W': case 'gateW': for (let i = 0; i < 2; i++) { const yy = (i - 0.5) * r * 0.8; c.beginPath(); c.moveTo(-r * 0.9, yy); c.quadraticCurveTo(-r * 0.45, yy - r * 0.5, 0, yy); c.quadraticCurveTo(r * 0.45, yy + r * 0.5, r * 0.9, yy); c.stroke(); } break;
      case 'bell': c.beginPath(); c.moveTo(-r * 0.75, r * 0.55); c.quadraticCurveTo(-r * 0.6, -r * 0.9, 0, -r * 0.9); c.quadraticCurveTo(r * 0.6, -r * 0.9, r * 0.75, r * 0.55); c.closePath(); c.globalAlpha = 0.3; c.fill(); c.globalAlpha = 1; c.stroke(); c.beginPath(); c.arc(0, r * 0.75, r * 0.16, 0, TAU); c.fill(); break;
      case 'eye': case 'openeye': c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.95, r, 0); c.quadraticCurveTo(0, r * 0.95, -r, 0); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.34, 0, TAU); c.fill(); break;
      case 'crown': P([[-0.85, 0.6], [-0.85, -0.5], [-0.4, 0.05], [0, -0.85], [0.4, 0.05], [0.85, -0.5], [0.85, 0.6]]); c.closePath(); c.stroke(); break;
      case 'root': c.beginPath(); c.moveTo(0, -r * 0.9); c.lineTo(0, r * 0.1); c.moveTo(0, r * 0.1); c.quadraticCurveTo(-r * 0.2, r * 0.6, -r * 0.8, r * 0.85); c.moveTo(0, r * 0.1); c.quadraticCurveTo(r * 0.2, r * 0.6, r * 0.8, r * 0.85); c.moveTo(0, r * 0.1); c.lineTo(0, r * 0.9); c.stroke(); break;
      case 'anchor': c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(0, -r * 0.8); c.lineTo(0, r * 0.8); c.moveTo(-r * 0.8, 0); c.lineTo(r * 0.8, 0); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.22, 0, TAU); c.fill(); break;
      case 'veil': P([[-0.85, -0.8], [0.85, -0.8]]); c.stroke(); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * r * 0.38, -r * 0.8); c.quadraticCurveTo(i * r * 0.38 + r * 0.14, 0, i * r * 0.38, r * 0.85); c.stroke(); } break;
      case 'catch': c.beginPath(); c.arc(0, -r * 0.1, r * 0.8, 0.15, Math.PI - 0.15); c.stroke(); starPath(c, 0, -r * 0.25, r * 0.42); c.fill(); break;
      case 'ground': P([[0, -0.9], [0, 0.2]]); c.stroke(); for (let i = 0; i < 3; i++) { const w = r * (0.85 - i * 0.27), yy = r * (0.2 + i * 0.3); c.beginPath(); c.moveTo(-w, yy); c.lineTo(w, yy); c.stroke(); } break;
      case 'star': starPath(c, 0, 0, r); c.fill(); break;
      case 'turn': c.beginPath(); c.arc(0, 0, r * 0.7, -2.4, 1.6); c.stroke(); { const a = 1.6, px = Math.cos(a) * r * 0.7, py = Math.sin(a) * r * 0.7; c.beginPath(); c.moveTo(px - r * 0.42, py - r * 0.12); c.lineTo(px, py + r * 0.02); c.lineTo(px - r * 0.02, py - r * 0.46); c.stroke(); } break;
      default: c.beginPath(); c.arc(0, 0, r * 0.6, 0, TAU); c.stroke(); }
    c.restore(); }
  /* a four-pointed star (the constellation's stars, the released star) */
  function starPath(c, x, y, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i / 8 * TAU, rr = i % 2 ? r * 0.3 : r; if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
  /* the one four-star figure of the rift (XC's CATH.CONSTELLATION when there): points in a unit box, drawn at (x, y) width w */
  const CONST0 = [[0.08, 0.42, 0.75], [0.36, 0.14, 1], [0.66, 0.4, 0.8], [0.93, 0.72, 0.65]];
  function constellation(c, x, y, w, a, col) { { const C = CREF(); if (C && C.constellation) { try { C.constellation(c, x, y, w, { k: a == null ? 1 : a, col: col || PAL.GOLD_HI, links: true }); return; } catch (e) {} } } constellationOwn(c, x, y, w, a, col); }
  function constellationOwn(c, x, y, w, a, col) { const C = null, K = (C && C.CONSTELLATION && (C.CONSTELLATION.stars || C.CONSTELLATION)) || CONST0, P = (K.length >= 4 ? K : CONST0).map(p => Array.isArray(p) ? p : [p.x, p.y, p.s || 1]);
    c.save(); c.globalAlpha = a == null ? 1 : a; c.strokeStyle = rgba(col || PAL.GOLD_HI, 0.55); c.lineWidth = Math.max(1, w * 0.012); c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(x + (p[0] - 0.5) * w, y + (p[1] - 0.5) * w * 0.6) : c.moveTo(x + (p[0] - 0.5) * w, y + (p[1] - 0.5) * w * 0.6))); c.stroke();
    for (const p of P) { c.fillStyle = PAL.MINT_HI; starPath(c, x + (p[0] - 0.5) * w, y + (p[1] - 0.5) * w * 0.6, w * 0.075 * (p[2] || 1)); c.fill(); c.fillStyle = col || PAL.GOLD_HI; starPath(c, x + (p[0] - 0.5) * w, y + (p[1] - 0.5) * w * 0.6, w * 0.04 * (p[2] || 1)); c.fill(); } c.restore(); }
  const resArt = (c, res, x, y, s, col) => icon(c, res, x, y, s, col || RES_COL[res] || '#FFFFFF');

  /* ---- the six worlds, plain 2D: each its own silhouette. o: { t, spin, glow 0..2, dim 0..1, open 0..1, alpha, giant } ---- */
  const WORLD_COL = { cinder: '#F2906B', tide: '#7FD6C8', prism: '#E9F4FF', seed: '#A8E58F', maw: '#E58A87', crown: '#E6CF95' };
  function worldArt(c, id, x, y, r, o) { o = o || {}; const t = o.spin != null ? o.spin : (o.t || 0) * 0.25, g = clamp(o.glow == null ? 0.4 : o.glow, 0, 2), dim = clamp(o.dim || 0, 0, 1), op = clamp(o.open || 0, 0, 1), lw = Math.max(1.2, r * 0.06), pulse = g > 1 ? 0.5 + 0.5 * Math.sin((o.t || 0) * 7) : 0;
    const tone = h => { if (!dim) return h; const n = parseInt(h.slice(1), 16), R = n >> 16 & 255, G = n >> 8 & 255, B = n & 255, L = (R + G + B) / 3 * 0.8; return `rgb(${Math.round(lerp(R, L, dim))},${Math.round(lerp(G, L, dim))},${Math.round(lerp(B, L, dim))})`; };
    c.save(); c.globalAlpha = o.alpha == null ? 1 : o.alpha; c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round';
    if (!dim && g > 0.05) glow2(c, 0, 0, r * (1.7 + 0.25 * pulse), WORLD_COL[id], (0.16 + 0.14 * Math.min(1, g)) * (o.giant ? 0.6 : 1) + 0.18 * pulse);
    const ball = (c0, c1, rr) => { const gr = c.createRadialGradient(-rr * 0.35, -rr * 0.4, rr * 0.1, 0, 0, rr); gr.addColorStop(0, tone(c0)); gr.addColorStop(1, tone(c1)); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.fill(); c.strokeStyle = PAL.INK; c.lineWidth = lw; if (!o.giant) c.stroke(); };
    if (id === 'cinder') { ball('#5A4046', '#231820', r); c.save(); c.beginPath(); c.arc(0, 0, r * 0.97, 0, TAU); c.clip(); c.strokeStyle = tone(g > 0.3 ? '#FF7A45' : '#8A4A3C'); c.lineWidth = r * 0.13; c.beginPath(); for (let i = 0; i <= 8; i++) { const u = i / 8, px = (u - 0.5) * r * 2.1 + Math.sin(t * 2) * r * 0.1, py = Math.sin(u * 9 + 1) * r * 0.18 + (u - 0.5) * r * 0.5; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); c.strokeStyle = tone(g > 0.3 ? '#FFD9A0' : '#B07A5A'); c.lineWidth = r * 0.04; c.stroke();
        c.strokeStyle = tone('#3A2A22'); c.lineWidth = r * 0.05; for (let i = 0; i < 5; i++) { const px = (i - 2) * r * 0.36; c.beginPath(); c.moveTo(px, -r * 0.1); c.quadraticCurveTo(px + r * 0.15, -r * 0.5, px - r * 0.08, -r * 0.85); c.stroke(); } c.restore(); }
    else if (id === 'tide') { c.fillStyle = tone('#D9D2BC'); c.strokeStyle = PAL.INK; c.lineWidth = lw; c.beginPath(); c.arc(0, -r * 0.05, r, 0.05, Math.PI - 0.05); c.closePath(); c.fill(); if (!o.giant) c.stroke(); c.fillStyle = tone('#2C8C86'); ell(c, 0, -r * 0.03, r * 0.94, r * 0.3); c.fill(); c.strokeStyle = tone('#DFFFF7'); c.lineWidth = r * 0.05; for (let i = 0; i < 3; i++) { const px = (i - 1) * r * 0.5 + Math.sin(t * 3 + i) * r * 0.08; c.beginPath(); c.arc(px, -r * 0.03, r * 0.17, Math.PI, TAU); c.stroke(); }
      c.strokeStyle = tone(PAL.GOLD); c.lineWidth = r * 0.06; c.beginPath(); c.arc(0, -r * 0.05, r, 0.05, Math.PI - 0.05); c.stroke(); if (g > 0.3 && !dim) { c.strokeStyle = rgba('#DDEFFF', 0.55); c.lineWidth = r * 0.07; for (let i = 0; i < 3; i++) { const px = (i - 1) * r * 0.4, ph = ((o.t || 0) * 0.5 + i * 0.33) % 1; c.globalAlpha = (1 - ph) * 0.7; c.beginPath(); c.moveTo(px, -r * 0.3 - ph * r * 0.8); c.quadraticCurveTo(px + r * 0.2, -r * 0.6 - ph * r * 0.8, px, -r * 0.9 - ph * r * 0.8); c.stroke(); } c.globalAlpha = 1; } }
    else if (id === 'prism') { const n = 6, P = []; for (let i = 0; i < n; i++) { const a = t + i / n * TAU; P.push([Math.cos(a) * r, Math.sin(a) * r * 0.96]); } c.fillStyle = tone('#C9DCEA'); c.strokeStyle = PAL.INK; c.lineWidth = lw; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); if (!o.giant) c.stroke();
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; c.fillStyle = tone(['#F4FBFF', '#B8CFE2', '#DCEBF6', '#9DB8D0', '#EAF4FB', '#AFC6DA'][i]); c.beginPath(); c.moveTo(0, -r * 0.1); c.lineTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.closePath(); c.fill(); } c.strokeStyle = rgba('#FFFFFF', 0.7); c.lineWidth = lw * 0.6; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(0, -r * 0.1); c.lineTo(P[i][0], P[i][1]); c.stroke(); }
      if (g > 0.3 && !dim) { c.strokeStyle = rgba('#FFFFFF', 0.85); c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(0, -r * 0.2); c.lineTo(0, -r * 1.5); c.stroke(); } }
    else if (id === 'seed') { const nl = 6; for (let i = 0; i < nl; i++) { const a = -Math.PI / 2 + (i - (nl - 1) / 2) * (0.38 + 0.5 * op) + Math.sin(t + i) * 0.04, L = r * (0.95 + 0.55 * op), px = Math.cos(a), py = Math.sin(a); c.save(); c.rotate(a + Math.PI / 2); c.fillStyle = tone(i % 2 ? '#6FBF6A' : '#8FD884'); c.strokeStyle = PAL.INK; c.lineWidth = lw * 0.8; c.beginPath(); c.moveTo(0, -r * 0.5); c.quadraticCurveTo(r * 0.42, -r * 0.5 - L * 0.5, 0, -r * 0.5 - L); c.quadraticCurveTo(-r * 0.42, -r * 0.5 - L * 0.5, 0, -r * 0.5); c.fill(); if (!o.giant) c.stroke(); c.restore(); void px; void py; }
      ball('#F5F1DE', '#B9C9A0', r * 0.82); }
    else if (id === 'maw') { c.strokeStyle = PAL.INK; c.lineWidth = r * 0.46 + lw * 2; if (!o.giant) { c.beginPath(); c.arc(0, 0, r * 0.76, 0, TAU); c.stroke(); } c.strokeStyle = tone('#D8D0BA'); c.lineWidth = r * 0.46; c.beginPath(); c.arc(0, 0, r * 0.76, 0, TAU); c.stroke(); c.fillStyle = tone('#120C18'); c.beginPath(); c.arc(0, 0, r * 0.53, 0, TAU); c.fill();
      c.fillStyle = tone('#F6F1E2'); for (let i = 0; i < 10; i++) { const a = t + i / 10 * TAU; c.beginPath(); c.moveTo(Math.cos(a - 0.16) * r * 0.56, Math.sin(a - 0.16) * r * 0.56); c.lineTo(Math.cos(a) * r * 0.26, Math.sin(a) * r * 0.26); c.lineTo(Math.cos(a + 0.16) * r * 0.56, Math.sin(a + 0.16) * r * 0.56); c.closePath(); c.fill(); }
      if (g > 0.3 && !dim) glow2(c, 0, -r * 0.2, r * 0.8, '#FF7A55', 0.5 + 0.3 * pulse); }
    else if (id === 'crown') { c.fillStyle = tone('#C9A75C'); c.strokeStyle = PAL.INK; c.lineWidth = lw; c.beginPath(); c.moveTo(-r, r * 0.55); const pk = [[-1, -0.55], [-0.62, 0.0], [-0.3, -0.85], [0, 0.0], [0.34, -0.5], [0.5, -0.1], [1, -0.7], [1, 0.55]]; for (const p of pk) c.lineTo(p[0] * r, p[1] * r); c.closePath(); c.fill(); if (!o.giant) c.stroke();
      c.fillStyle = tone('#8A6E34'); c.fillRect(-r, r * 0.3, r * 2, r * 0.25); c.fillStyle = tone(g > 0.3 ? '#FFE9B0' : '#6A5428'); ell(c, 0, r * 0.05, r * 0.55, r * 0.2); c.fill(); if (g > 0.3 && !dim) glow2(c, 0, 0, r * 0.9, '#FFE9B0', 0.45 + 0.3 * pulse); c.strokeStyle = tone('#2A1F12'); c.lineWidth = lw * 0.7; c.beginPath(); c.moveTo(r * 0.34, -r * 0.5); c.lineTo(r * 0.2, r * 0.1); c.lineTo(r * 0.42, r * 0.3); c.stroke(); }
    c.restore(); }
  const drawWorld = (c, id, x, y, r, o) => { const G = GLR(); if (G && G.world) { try { G.world.draw(c, id, x, y, r, o); return; } catch (e) { if (G.fail) G.fail('world', e); } } worldArt(c, id, x, y, r, o); };
  Object.assign(CATH_STAGES, { GL: GLR, CITY, CIRCUIT, PAL, icon, resArt, worldArt, drawWorld, starPath, constellation, WORLD_COL, RES_COL, label, calm });
  Object.assign(CATH_RITUAL, { ACTS: R_ACTS, RECV: R_RECV, TEXT: R_TEXT, BEAT: 6, judge });
  /* ======================= shared stage helpers ======================= */
  const HAS_DW = typeof DunWorld !== 'undefined';
  if (HAS_DW && !DunWorld.PROPS.blank) DunWorld.PROPS.blank = () => {};
  const block = (X, tx, ty) => { X.M.props.set(ty * X.M.MW + tx, 'blank'); X.setTile(tx, ty, T_SOLID); };
  const unblock = (X, tx, ty) => { X.M.props.delete(ty * X.M.MW + tx); X.setTile(tx, ty, T_FLOOR); };
  const voidT = (X, tx, ty) => { X.M.props.delete(ty * X.M.MW + tx); X.setTile(tx, ty, T_GAP); };
  /* a layout tile -> the world (genRift frames the layout with one wall row and column) */
  const LT = (x, y) => ({ tx: x + 1, ty: y + 1, x: x + 1.5, y: y + 1.5 });
  const chime = (X, f, k) => { if (X.sfx && X.sfx.chime) X.sfx.chime(f, k); };
  const sfx = (X, n) => { if (X.sfx && X.sfx[n]) X.sfx[n](); };
  /* an authored monster: XC's pack helper when it is there (CATH.spawn / CATH.pack), else the engine's own */
  function spawnAt(X, type, p, list, aggro, pack) { const q = X.freeSpot(p.x, p.y, 0.5) || p; const m = X.spawnMon(type, q.x, q.y, { pack: pack || 1211, rift: true, aggro: !!aggro, room: 0 }); if (aggro) m.aggro = true; X.g.total++; if (list) list.push(m); return m; }
  /* a tether: XC's leeches set m.tether to the socket object they suppress (never erasing progress) */
  const tethered = (X, o) => { const C = CREF(); if (C && C.suppressed) { try { return !!C.suppressed(o); } catch (e) {} } for (const m of X.mons) if (!m.dead && m.tether === o) return true; return false; };
  const socketReg = (X, o) => { const C = CREF(); if (C && C.socket) { try { C.socket(X, o); } catch (e) {} } return o; };
  /* a station: a control the pet works by standing still in its ring (hold s); it may repeat after `settle` s while the pet stays
     (once: only after stepping away), and `pause` keeps its progress when the pet leaves (the beam's channel). can() -> true | text */
  function station(H, o) { const s = H.obj(Object.assign({ r: 0.7, hold: 0.75, settle: 0.9, prog: 0, cool: 0, near: false, left: true, isStation: true, label: '' }, o)); return s; }
  function stationTick(X, s, dt) { const me = X.me; if (me.dead || s.off) { s.prog = 0; s.near = false; s.ch = 0; return; }
    const d = Math.hypot(me.x - s.x, me.y - s.y), moving = Math.abs(me.vx || 0) + Math.abs(me.vy || 0) > 0.3, near = d < s.r + (me.r || 0.3) + 0.25; s.near = near; if (s.cool > 0) s.cool -= dt;
    if (!near) { if (!s.pause) s.prog = 0; s.left = true; s.said = false; s.ch = s.pause ? s.prog / s.hold * 0.75 : 0; return; }
    const can = s.can ? s.can(s) : true;
    if (can !== true) { if (typeof can === 'string' && !s.said && !moving) { s.said = true; X.text(s.x, s.y - 1.8, can, PAL.CORAL_HI, 13); } if (!s.pause) s.prog = 0; s.ch = 0; return; }
    if ((s.once && !s.left) || s.cool > 0) { s.prog = 0; s.ch = 0; return; }
    if (!moving) { s.prog += dt; if (s.prog >= s.hold) { s.prog = 0; s.cool = s.settle; if (s.once) s.left = false; s.ch = 0; s.act(s); return; } } else if (!s.pause) s.prog = 0;
    s.ch = s.prog / s.hold * 0.75; }
  /* a plain plinth for a control: a bone block with a gold band and an icon over it (the 2D fallback of every station) */
  function plinthArt(c, Xs, Ys, T, o) { o = o || {}; const w = T * (o.w || 0.9), h = T * (o.h || 0.8); if (gl('plinth', c, Xs, Ys, T, o)) { if (o.icon) icon(c, o.icon, Xs, Ys - h - T * 0.42, T * (o.is || 0.62), o.col || PAL.GOLD_HI); return; } c.save(); c.fillStyle = 'rgba(6,4,12,.4)'; ell(c, Xs, Ys, w * 0.7, w * 0.25); c.fill();
    c.fillStyle = o.dark ? PAL.PLUM_HI : PAL.BONE; c.strokeStyle = PAL.INK; c.lineWidth = Math.max(1.2, T * 0.05); c.beginPath(); c.rect(Xs - w / 2, Ys - h, w, h); c.fill(); c.stroke(); c.fillStyle = PAL.GOLD; c.fillRect(Xs - w / 2, Ys - h * 0.78, w, Math.max(1.5, h * 0.1));
    c.fillStyle = o.dark ? PAL.PLUM_M : PAL.BONE_HI; ell(c, Xs, Ys - h, w / 2, w * 0.2); c.fill(); c.stroke(); if (o.lit > 0) glow2(c, Xs, Ys - h - T * 0.35, T * 0.9, o.col || PAL.MINT, 0.5 * o.lit);
    if (o.icon) icon(c, o.icon, Xs, Ys - h - T * 0.42, T * (o.is || 0.62), o.col || PAL.GOLD_HI); c.restore(); }

  /* ======================= THE CITY INSIDE THE COFFIN ======================= */
  const CF = { W: 97, H: 33, GX0: 1, GX1: 40, GY0: 5, GY1: 18, COF: { x0: 15, x1: 26, y0: 9, y1: 14 }, D: 13, OX: 60, OY: 2,
    DORG: { NW: [60, 2], NE: [74, 2], SW: [60, 16], SE: [74, 16] }, COL: { NW: '#BFE9DD', NE: '#B9A3D6', SW: '#F0A9A2', SE: '#E9DFC2' }, EMB: { NW: 'N', NE: 'E', SE: 'S', SW: 'W' } };
  /* a district's street tiles (local 0..12): the 5 x 5 plaza and an arm 3 wide to each of its two ends */
  const ARM = { N: [5, 7, 0, 3], E: [9, 12, 5, 7], S: [5, 7, 9, 12], W: [0, 3, 5, 7] };
  const inArm = (lx, ly, dir) => { const a = ARM[dir]; return lx >= a[0] && lx <= a[1] && ly >= a[2] && ly <= a[3]; };
  const streetAt = (lx, ly, rot) => (lx >= 4 && lx <= 8 && ly >= 4 && ly <= 8) || CITY.ends(rot).some(d => inArm(lx, ly, d));
  /* the joints' seam tiles (layout tiles) */
  const SEAM = { in: [[59, 7], [59, 8], [59, 9]], 'NW-NE': [[73, 7], [73, 8], [73, 9]], 'SW-SE': [[73, 21], [73, 22], [73, 23]], 'NW-SW': [[65, 15], [66, 15], [67, 15]], 'SE-NE': [[79, 15], [80, 15], [81, 15]], out: [[87, 7], [87, 8], [87, 9]] };
  /* buildings: local spots (centre of its footprint, district-local tile units), a kind and a height; they turn with the district */
  const BLD = [[1.6, 1.7, 0, 2.6], [3.3, 2.9, 1, 1.7], [9.6, 1.6, 2, 2.2], [11.3, 3.1, 1, 1.5], [1.5, 5.6, 1, 1.6], [2.2, 7.6, 3, 1.3], [1.6, 10.4, 2, 2.3], [3.4, 11.4, 1, 1.5], [6.5, 10.9, 3, 1.2], [10.4, 9.6, 0, 2.8], [11.2, 11.6, 1, 1.6]];
  const CF_LAYOUT = (() => { const g = grid(CF.W, CF.H, '~'), rect = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = ch || '.'; };
    rect(CF.GX0, CF.GY0, CF.GX1, CF.GY1); rect(19, 19, 22, 23); g[22][20] = 'S';
    // the gallery's guards: two mites, a mouth, a pilgrim
    g[16][16] = 'q'; g[16][25] = 'q'; g[12][8] = 'o'; g[12][33] = 'p';   // ('m' and 'i' are the engine's mud and ice tiles: never legend letters)
    // the city: four districts (their tiles are set by the model's state in make()), the entrance and exit streets
    for (const k in CF.DORG) { const [ox, oy] = CF.DORG[k]; rect(ox, oy, ox + 12, oy + 12); }
    rect(53, 6, 58, 10); rect(88, 6, 89, 10); rect(90, 7, 94, 9); g[8][93] = 'E';
    return g.map(r => r.join('')); })();
  function makeCoffin(X, self, H) {
    const M = X.M, me = X.me, g = X.g, mk = M.marks, E = mk.E[0];
    H.spawnPacks();
    const guards = X.mons.filter(m => !m.dead), packSW = [], packSE = [];
    const cof = { x0: CF.COF.x0 + 1, x1: CF.COF.x1 + 2, y0: CF.COF.y0 + 1, y1: CF.COF.y1 + 2 }; cof.x = (cof.x0 + cof.x1) / 2; cof.y = (cof.y0 + cof.y1) / 2;
    for (let y = CF.COF.y0; y <= CF.COF.y1; y++) for (let x = CF.COF.x0; x <= CF.COF.x1; x++) block(X, x + 1, y + 1);
    const DC = {}; for (const d of CITY.IDS) { const o = CF.DORG[d]; DC[d] = { x0: o[0] + 1, y0: o[1] + 1, x: o[0] + 1 + 6.5, y: o[1] + 1 + 6.5 }; }
    const arrive = LT(56, 8), back = LT(54, 8), stairP = { x: cof.x1 + 1.5, y: cof.y }, doorsT = [LT(90, 7), LT(90, 8), LT(90, 9)];
    const S = { st: CITY.fresh(), hist: [], ang: { NW: 0, NE: 0, SE: 0, SW: 0 }, tgt: { NW: 0, NE: 0, SE: 0, SW: 0 }, turnT: 0, where: 'gallery', open: false, openK: 0, taught: 0, turns: 0, modelT: 0, seals: { bell: false, eye: false }, packsUp: false, doors: false, doorK: 0, done: false, intro: true,
      pv: null, hintOn: false, hintStep: null, hintT: 0, descents: 0, recalls: 0, flash: {}, groan: 0, naveK: 0, lastTurn: null };
    const model = () => !alive(guards).length;
    const canModel = () => S.where !== 'gallery' ? 'The model is worked from the gallery' : !model() ? 'Defeat the gallery\'s guards first' : true;
    /* ---- the city's tiles from the model's state ---- */
    const blds = [];
    function applyCity(first) { const J = CITY.joints(S.st);
      for (const d of CITY.IDS) { const o = DC[d], rot = S.st.rot[d]; for (let ly = 0; ly < 13; ly++) for (let lx = 0; lx < 13; lx++) { const tx = o.x0 + lx, ty = o.y0 + ly; if (streetAt(lx, ly, rot)) unblock(X, tx, ty); else block(X, tx, ty); } }
      for (const k in SEAM) for (const [x, y] of SEAM[k]) { if (J[k]) unblock(X, x + 1, y + 1); else voidT(X, x + 1, y + 1); }
      for (const b of blds) { const o = DC[b.d], r = CITY.m4(S.st.rot[b.d]); let dx = b.lx - 6.5, dy = b.ly - 6.5; for (let i = 0; i < r; i++) { const t = dx; dx = -dy; dy = t; } b.o.x = o.x0 + 6.5 + dx; b.o.y = o.y0 + 6.5 + dy + 0.45; }
      // monsters stay with their district: any left off its street comes to its plaza
      for (const m of X.mons) { if (m.dead || !m.cathD) continue; const o = DC[m.cathD], lx = Math.floor(m.x - o.x0), ly = Math.floor(m.y - o.y0); if (lx < 0 || ly < 0 || lx > 12 || ly > 12 || !streetAt(lx, ly, S.st.rot[m.cathD])) { const q = X.freeSpot(o.x + (Math.random() - 0.5) * 3, o.y + (Math.random() - 0.5) * 3, 0.4) || o; m.x = q.x; m.y = q.y; m.vx = m.vy = 0; } }
      if (!S.doors) for (const t of doorsT) block(X, t.tx, t.ty);
      if (!first) X.retile(); }
    for (const d of CITY.IDS) BLD.forEach((b, i) => { const B = { d, lx: b[0], ly: b[1], kind: b[2], h: b[3], i }; B.o = H.obj({ x: 0, y: 0, kind: 'cathbld', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { bldArt(c, Xs, Ys, T, B); } }); blds.push(B); });
    applyCity(true);
    /* ---- the model's controls ---- */
    const sky = (k, v) => { try { if (typeof CATH_SKY !== 'undefined' && CATH_SKY.set) CATH_SKY.set(k, v); } catch (e) {} };
    function recall() { if (S.where === 'gallery') return false; S.recalls++; S.where = 'gallery'; sky('city', 0); me.x = stairP.x + 1.6; me.y = stairP.y + 0.6; me.vx = me.vy = 0; X.flash(0.45, '#0B0812'); X.text(me.x, me.y - 1.6, 'Recalled to the gallery', PAL.MINT_HI, 14); return true; }
    function commit(next, why) { S.hist.push(CITY.clone(S.st)); if (S.hist.length > 200) S.hist.shift(); S.st = next; applyCity(false); S.lastTurn = why; S.hintStep = null; }
    function retarget() { for (const d of CITY.IDS) { const cur = S.tgt[d], want = S.st.rot[d]; let dl = CITY.m4(want - cur); if (dl > 2) dl -= 4; S.tgt[d] = cur + dl; } S.turnT = 0.7; }
    function turn(d) { recall(); const p = CITY.turn(S.st, d); if (!p.ok) { X.text(cof.x, cof.y0 - 1, 'An anchored district cannot be turned: lift the anchor first', PAL.CORAL_HI, 14); sfx(X, 'wrong'); return false; }
      commit(p.s, { d, also: p.also }); S.tgt[d] += 1; if (p.also) S.tgt[p.also] -= 1; S.turnT = 0.7; S.turns++; S.groan = 1; S.flash[d] = 1; if (p.also) S.flash[p.also] = 1; sfx(X, 'thud'); X.shake(2, 0.25);
      if (S.taught < 2) { S.taught = 2; X.banner('LINKED TURNS', p.also ? `The ${CITY.NAME[d]} district turned clockwise, so the ${CITY.NAME[p.also]} one turned back. Undo and Reset stand at the coffin's head` : `The ${CITY.NAME[d]} district turned alone: its neighbour is anchored`, PAL.MINT, 4, true, true); }
      litSay(); return true; }
    function anchor(d) { recall(); const was = S.st.anchor; commit(CITY.setAnchor(S.st, d), { anchor: d }); chime(X, S.st.anchor ? 523 : 392, 0.7); X.text(cof.x, cof.y0 - 1, S.st.anchor ? `The Resonance anchor latches on the ${CITY.NAME[S.st.anchor]} district` : 'The anchor is lifted', PAL.MINT_HI, 14); S.flash[d || was] = 1; return true; }
    function undo() { if (!S.hist.length) { X.text(cof.x0 - 1, cof.y - 2, 'Nothing to undo', PAL.BONE, 13); return false; } recall(); S.st = S.hist.pop(); applyCity(false); retarget(); S.hintStep = null; X.text(cof.x0 - 1, cof.y - 2, 'Undone', PAL.BONE_HI, 14); sfx(X, 'pop'); return true; }
    function reset() { recall(); if (CITY.key(S.st) !== CITY.key(CITY.fresh())) S.hist.push(CITY.clone(S.st)); S.st = CITY.fresh(); applyCity(false); retarget(); S.hintStep = null; X.text(cof.x0 - 1, cof.y - 2, 'The model is reset (collected seals stay collected)', PAL.BONE_HI, 14); sfx(X, 'pop'); return true; }
    let saidLit = -1; function litSay() { const n = CITY.lit(S.st); if (n === saidLit) return; saidLit = n; if (n === 5) { X.banner('THE ROUTE IS CONTINUOUS', 'Entrance, bell seal, open-eye seal, exit: every joint is lit. Open the stair at the coffin\'s foot', PAL.GOLD_HI, 3.4, true, true); sfx(X, 'fanfare'); } }
    function hintUse() { const sol = CITY.solve(S.st); S.hintStep = sol && sol.length ? sol[0] : null; S.hintT = 8; if (!S.hintStep) { X.text(cof.x, cof.y0 - 1, 'The route is already continuous', PAL.GOLD_HI, 14); return; }
      const h = S.hintStep; X.banner('A LAST HINT', h.op === 'turn' ? `Turn the ${CITY.NAME[h.d]} district once` : h.d ? `Set the anchor on the ${CITY.NAME[h.d]} district` : 'Lift the anchor', PAL.GOLD_HI, 3.2, true); }
    const tp = { NW: [cof.x - 3.6, cof.y0 - 1.15], NE: [cof.x + 3.6, cof.y0 - 1.15], SW: [cof.x - 3.6, cof.y1 + 1.15], SE: [cof.x + 3.6, cof.y1 + 1.15] }, ap = { NW: [cof.x - 5.6, cof.y0 - 1.15], NE: [cof.x + 5.6, cof.y0 - 1.15], SW: [cof.x - 5.6, cof.y1 + 1.15], SE: [cof.x + 5.6, cof.y1 + 1.15] };
    const ST = { turn: {}, anchor: {} }, stations = [];
    for (const d of CITY.IDS) {
      ST.turn[d] = station(H, { x: tp[d][0], y: tp[d][1], kind: 'cathturn', d, r: 0.7, h: 2.1, settle: 1.0, can: () => canModel() !== true ? canModel() : S.turnT > 0.05 ? false : true, act: () => turn(d),
        label: () => !model() ? '' : S.st.anchor === d ? 'ANCHORED: CANNOT TURN' : `TURN ${d} CLOCKWISE`, draw(c, Xs, Ys, T, o) { if (gl('station', c, Xs, Ys, T, o, mod)) return; plinthArt(c, Xs, Ys, T, { icon: 'turn', col: S.st.anchor === d ? PAL.CORAL : PAL.GOLD_HI, lit: o.near && model() ? 1 : 0 }); label(c, d, Xs, Ys + T * 0.42, T * 0.2, CF.COL[d]); } });
      ST.anchor[d] = station(H, { x: ap[d][0], y: ap[d][1], kind: 'cathanchor', d, r: 0.6, h: 1.9, once: true, can: canModel, act: () => anchor(d),
        label: () => !model() ? '' : S.st.anchor === d ? 'LIFT THE ANCHOR' : `ANCHOR ${d}`, draw(c, Xs, Ys, T, o) { if (gl('station', c, Xs, Ys, T, o, mod)) return; plinthArt(c, Xs, Ys, T, { w: 0.7, h: 0.55, dark: true, icon: 'anchor', col: S.st.anchor === d ? PAL.MINT_HI : PAL.MINT, lit: S.st.anchor === d ? 1 : o.near ? 0.5 : 0, is: 0.5 }); } });
      stations.push(ST.turn[d], ST.anchor[d]); }
    ST.undo = station(H, { x: cof.x0 - 1.3, y: cof.y - 1.5, kind: 'cathundo', r: 0.6, h: 1.9, settle: 0.8, can: canModel, act: undo, label: () => (model() ? `UNDO (${S.hist.length})` : ''), draw(c, Xs, Ys, T, o) { if (gl('station', c, Xs, Ys, T, o, mod)) return; plinthArt(c, Xs, Ys, T, { w: 0.7, h: 0.6, icon: 'turn', col: PAL.BONE_HI, lit: o.near ? 0.5 : 0, is: 0.5 }); } });
    ST.reset = station(H, { x: cof.x0 - 1.3, y: cof.y + 1.5, kind: 'cathreset', r: 0.6, h: 1.9, once: true, can: canModel, act: reset, label: () => (model() ? 'RESET THE MODEL' : ''), draw(c, Xs, Ys, T, o) { if (gl('station', c, Xs, Ys, T, o, mod)) return; plinthArt(c, Xs, Ys, T, { w: 0.7, h: 0.6, icon: 'star', col: PAL.CORAL_HI, lit: o.near ? 0.5 : 0, is: 0.45 }); } });
    ST.hint = station(H, { x: cof.x0 - 1.3, y: cof.y1 + 1.15, kind: 'cathhint', r: 0.6, h: 1.9, once: true, off: true, can: canModel, act: hintUse, label: () => (S.hintOn ? 'A LAST HINT (optional)' : ''), draw(c, Xs, Ys, T, o) { if (!S.hintOn) return; if (gl('station', c, Xs, Ys, T, o, mod)) return; plinthArt(c, Xs, Ys, T, { w: 0.6, h: 0.5, dark: true, icon: 'eye', col: PAL.GOLD_HI, lit: 0.4, is: 0.5 }); } });
    ST.stair = station(H, { x: stairP.x, y: stairP.y, kind: 'cathstair', r: 1.0, h: 2.4, once: true, can: canModel, act: () => descend(),
      label: () => !model() ? '' : S.open ? 'DESCEND INTO THE CITY' : `CONFIRM: OPEN THE STAIR (${CITY.lit(S.st)}/5 joints lit)`, draw(c, Xs, Ys, T, o) { stairArt(c, Xs, Ys, T, o); } });
    stations.push(ST.undo, ST.reset, ST.hint, ST.stair);
    /* ---- the two rooms: down the stair into the city, back up the return threshold ---- */
    function spawnCity() { if (S.packsUp) return; S.packsUp = true; const sw = DC.SW, se = DC.SE, put = (type, o, dx, dy, list, D) => { const m = spawnAt(X, type, { x: o.x + dx, y: o.y + dy }, list, false, D === 'SW' ? 1221 : 1222); m.cathD = D; return m; };
      put('coffinrunner', sw, 0, 1.6, packSW, 'SW'); put('paradoxmite', sw, -1.6, -0.8, packSW, 'SW'); put('paradoxmite', sw, 1.6, -0.8, packSW, 'SW'); put('paradoxmite', sw, 0, -1.8, packSW, 'SW');
      put('worldleech', se, 0.9, 1.3, packSE, 'SE'); put('choirlessmouth', se, -1.6, 0.6, packSE, 'SE'); put('paradoxmite', se, 1.5, -1.2, packSE, 'SE'); put('paradoxmite', se, -1.2, -1.6, packSE, 'SE');
      // v487 YC: both district packs doubled (4 -> 8), the second half a step outside the first
      put('coffinrunner', sw, -2.6, 2.4, packSW, 'SW'); put('paradoxmite', sw, -3.0, -1.4, packSW, 'SW'); put('paradoxmite', sw, 3.0, -1.4, packSW, 'SW'); put('unbornpilgrim', sw, 2.6, 2.4, packSW, 'SW');
      put('worldleech', se, 2.8, 2.0, packSE, 'SE'); put('unbornpilgrim', se, -3.0, 1.8, packSE, 'SE'); put('paradoxmite', se, 3.0, -2.2, packSE, 'SE'); put('paradoxmite', se, -2.6, -2.8, packSE, 'SE'); }
    function descend() { const first = !S.open; S.open = true; if (first) { X.shake(4, 0.5); sfx(X, 'crash'); X.banner('THE COFFIN OPENS', 'A stair goes down into the model: walk the city as you assembled it', PAL.GOLD_HI, 3, true, true); }
      S.busy = true; X.after(first ? 1.1 : 0.15, () => { S.busy = false; if (me.dead) return; spawnCity(); S.where = 'city'; sky('city', 1); S.descents++; me.x = arrive.x; me.y = arrive.y; me.vx = me.vy = 0; X.flash(0.5, '#0B0812');
        if (S.descents === 1) X.banner('THE CITY INSIDE THE COFFIN', 'The districts stand as the model stands. Lit joints carry the street across; the stair behind you always leads back', PAL.MINT, 4, true, true); }); }
    function ascend() { sky('city', 0); S.where = 'gallery'; me.x = stairP.x + 1.6; me.y = stairP.y + 0.6; me.vx = me.vy = 0; X.flash(0.45, '#0B0812'); X.text(me.x, me.y - 1.6, 'Back in the gallery: the model can be adjusted', PAL.BONE_HI, 14); }
    ST.back = station(H, { x: back.x, y: back.y, kind: 'cathback', r: 0.9, h: 2.4, once: true, act: ascend, label: 'RETURN TO THE GALLERY', draw(c, Xs, Ys, T, o) { if (gl('backstair', c, Xs, Ys, T, o, mod)) return; c.save(); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? PAL.BONE : PAL.BONE_D; c.fillRect(Xs - T * (0.9 - i * 0.12), Ys - T * (0.25 + i * 0.3), T * (1.8 - i * 0.24), T * 0.3); } c.strokeStyle = PAL.GOLD; c.lineWidth = 2; c.strokeRect(Xs - T * 0.9, Ys - T * 1.45, T * 1.8, T * 1.5); c.restore(); icon(c, 'N', Xs, Ys - T * 1.9, T * 0.5, PAL.MINT_HI); } });
    stations.push(ST.back);
    /* ---- the seals, the doors, the exit ---- */
    const sealBell = (o => o)(station(H, { x: DC.SW.x, y: DC.SW.y, kind: 'cathseal', seal: 'bell', r: 0.8, h: 2.6, once: true, can: () => (S.seals.bell ? false : tethered(X, sealBell) ? 'A leech tethers this seal: defeat it' : true), act: () => take('bell'), label: () => (S.seals.bell ? '' : 'THE BELL SEAL'), draw(c, Xs, Ys, T, o) { sealArt(c, Xs, Ys, T, 'bell', o); } }));
    const sealEye = socketReg(X, station(H, { x: DC.SE.x, y: DC.SE.y, kind: 'cathseal', seal: 'eye', r: 0.8, h: 2.6, once: true, can: () => (S.seals.eye ? false : tethered(X, sealEye) ? 'A leech tethers this seal: defeat it' : true), act: () => take('eye'), label: () => (S.seals.eye ? '' : tethered(X, sealEye) ? 'TETHERED BY A LEECH' : 'THE OPEN-EYE SEAL'), draw(c, Xs, Ys, T, o) { sealArt(c, Xs, Ys, T, 'eye', o); } }));
    stations.push(sealBell, sealEye);
    function take(k) { if (S.seals[k]) return; S.seals[k] = true; const o = k === 'bell' ? sealBell : sealEye; X.boom(o.x, o.y - 1, 1.4, PAL.GOLD_HI, PAL.MINT_HI, { n: 18, shake: 3 }); sfx(X, 'fanfare'); chime(X, k === 'bell' ? 392 : 523, 1);
      X.banner(k === 'bell' ? 'THE BELL SEAL IS YOURS' : 'THE OPEN-EYE SEAL IS YOURS', S.seals.bell && S.seals.eye ? 'Both seals: the cathedral doors of the north-east district will open once the districts are clear' : 'One more seal waits in the other southern district', PAL.GOLD_HI, 3, true); }
    H.obj({ x: doorsT[1].x, y: doorsT[1].y + 1.52, kind: 'cathdoors', r: 0.1, h: 4, label: '', draw(c, Xs, Ys, T) { doorsArt(c, Xs, Ys, T); } });
    function openDoors() { S.doors = true; for (const t of doorsT) unblock(X, t.tx, t.ty); X.retile(); X.shake(4, 0.4); sfx(X, 'crash'); S.done = true; self.done = true; H.setExit(E.x, E.y, 'To the Nave'); X.banner('THE CATHEDRAL DOORS OPEN', 'Both seals are set: beyond the doors an enormous nave begins to stand up', PAL.GOLD_HI, 3.4, true, true); sfx(X, 'fanfare'); }
    /* ---- the windows: one per district along the gallery's north side ---- */
    const wins = CITY.IDS.map((d, i) => { const wx = CF.GX0 + 1 + 5 + i * 10, o = { d, i, x: wx, y: CF.GY0 + 1 + 0.02 }; o.obj = H.obj({ x: o.x, y: o.y, kind: 'cathwindow', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { windowArt(c, Xs, Ys, T, o); } }); return o; });
    const coffinObj = H.obj({ x: cof.x, y: cof.y1 + 0.02, kind: 'cathcoffin', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { coffinArt(c, Xs, Ys, T); } });
    X.after(1.2, () => { S.intro = false; X.banner('THE CITY INSIDE THE COFFIN', 'A model city lies in the open coffin: its four districts hang beyond the windows. Clear the gallery\'s guards to work the model', PAL.GOLD_HI, 4, true, true); });
    const inCity = () => S.where === 'city';
    const distOf = () => { if (!inCity()) return null; for (const d of CITY.IDS) { const o = DC[d]; if (me.x >= o.x0 && me.x < o.x0 + 13 && me.y >= o.y0 && me.y < o.y0 + 13) return d; } return null; };
    const mod = { get SEAM() { return SEAM; }, get SYM() { return SYM_AT; }, LT, inCity: () => inCity(), CS: CATH_STAGES, art: { model: (c, cx, cy, s, t, mo) => modelArt(c, cx, cy, s, t, mo), diagram: (c, x, y, s, go) => diagramArt(c, x, y, s, go) }, S, CF, DC, cof, stations, ST, wins, blds, guards, packSW, packSE, sealBell, sealEye, arrive, back, stairP, doorsT, E, turn, anchor, undo, reset, hintUse, descend, ascend, recall, applyCity, distOf,
      cam() { if (inCity()) return { x: me.x, y: me.y, k: 0, zoom: 0.6 };
        // (at the model's controls the view eases in on the coffin: the districts, the joints and the preview of both changes read on a phone)
        if (model() && !S.done && S.where === 'gallery' && Math.abs(me.x - cof.x) < 8.6 && me.y > cof.y0 - 3.4 && me.y < cof.y1 + 3.4) return { x: cof.x - 0.6, y: cof.y - 0.6, k: 0.8, zoom: 0.78 };   // (the middle of the diagram-to-model span; k 0.8 leans a little toward the pet at the far plinths)
        return { x: cof.x, y: cof.y - 3.2, k: 0.22, zoom: 0.56 }; },
      update(dt) { for (const s of stations) stationTick(X, s, dt);
        for (const d of CITY.IDS) { S.ang[d] += (S.tgt[d] - S.ang[d]) * Math.min(1, dt * (calm() ? 30 : 6)); if (Math.abs(S.tgt[d] - S.ang[d]) < 0.002) S.ang[d] = S.tgt[d]; S.flash[d] = Math.max(0, (S.flash[d] || 0) - dt * 1.2); }
        S.turnT = Math.max(0, S.turnT - dt); S.groan = Math.max(0, S.groan - dt * 1.5); S.openK += ((S.open ? 1 : 0) - S.openK) * Math.min(1, dt * 2.2); S.doorK += ((S.doors ? 1 : 0) - S.doorK) * Math.min(1, dt * 1.4); S.hintT = Math.max(0, S.hintT - dt);
        // the preview: whichever turn plinth the pet stands at shows both changes; an anchor socket shows where the anchor would go
        S.pv = null; if (S.where === 'gallery' && model()) { for (const d of CITY.IDS) { if (ST.turn[d].near) { S.pv = Object.assign({ kind: 'turn', k: ST.turn[d].prog / ST.turn[d].hold }, CITY.preview(S.st, d)); if (!S.taught) { S.taught = 1; X.banner('THE LINKED TURN', 'Standing here previews BOTH changes: this district clockwise, the next one round the square counter-clockwise. Hold still to confirm', PAL.MINT, 4.2, true, true); } } else if (ST.anchor[d].near) S.pv = { kind: 'anchor', d, lift: S.st.anchor === d }; } }
        if (S.intro || S.done) { S.naveK = Math.min(1, S.naveK + (S.done ? dt * 0.25 : 0)); return; }
        if (S.where === 'gallery' && model()) { S.modelT += dt; if (!S.hintOn && !CITY.solved(S.st) && (S.modelT > 80 || S.turns >= 12)) { S.hintOn = true; ST.hint.off = false; X.text(ST.hint.x, ST.hint.y - 2, 'A last hint waits here, if you want it', PAL.GOLD_HI, 13); } }
        if (model() && !S.saidModel) { S.saidModel = true; X.banner('THE MODEL IS YOURS', 'Each district turns from its plinth (the ring symbol); a mint socket beside it sets the Resonance anchor. Join the street: entrance, both seals, exit', PAL.MINT, 4.4, true, true); }
        // the party never stands in a district that is not joined to where it came from: a pet left on a street the model took away is brought back
        if (inCity() && !S.busy) { const tx = Math.floor(me.x), ty = Math.floor(me.y); if (X.tileAt(tx, ty) === T_GAP) recall(); }
        if (S.packsUp && !S.doors && S.seals.bell && S.seals.eye && !alive(packSW).length && !alive(packSE).length) openDoors(); },
      goal() { if (S.done) return 'To the Nave'; if (S.intro) return 'The City Inside the Coffin'; const g1 = alive(guards).length; if (g1) return `Defeat the gallery's guards (${g1} left) to work the model`;
        const ns = (S.seals.bell ? 1 : 0) + (S.seals.eye ? 1 : 0), sl = `Seals ${ns}/2`;
        if (!inCity()) { const n = CITY.lit(S.st); return !S.open ? `Arrange the model: join the street from the entrance through both seals to the exit · joints lit ${n}/5 · then open the stair` : `${sl} · joints lit ${n}/5 · adjust the model, or go down the stair`; }
        const a = alive(packSW).length, b = alive(packSE).length; if (ns === 2) return a + b ? `${sl} · clear the districts (${a + b} left) to open the cathedral doors` : `${sl} · the doors open`;
        return `${sl} · walk your route: the bell seal (south-west${a ? `, ${a} guards` : ''}), the open-eye seal (south-east${b ? `, ${b} guards` : ''}) · the stair leads back to the model`; },
      hint() { if (S.done || S.intro) return null; if (!model()) return null; if (!inCity()) return S.open || CITY.solved(S.st) ? { x: ST.stair.x, y: ST.stair.y, h: 2, label: 'THE STAIR' } : null;
        const R = CITY.reach(S.st); if (!S.seals.bell && R.SW) return { x: sealBell.x, y: sealBell.y, h: 2.4, label: 'BELL SEAL' }; if (!S.seals.eye && R.SE) return { x: sealEye.x, y: sealEye.y, h: 2.4, label: 'EYE SEAL' }; if (!(S.seals.bell && S.seals.eye) || !R.exit) return { x: back.x, y: back.y, h: 2.2, label: 'BACK TO THE MODEL' }; return null; },
      drawGround(c) { cityGround(c, gl('coffinGround', c, X, mod)); },
      drawOver(c) { if (inCity()) insetArt(c); } };
    /* ======== the plain 2D drawing ======== */
    const SYM_AT = { N: [6.5, 0.5], E: [12.5, 6.5], S: [6.5, 12.5], W: [0.5, 6.5] };
    /* a district's plan in a square of side s centred at (x, y), turned by ang quarter turns: slab, street, seal mark */
    function planArt(c, x, y, s, d, ang, o) { o = o || {}; const u = s / 13; c.save(); c.translate(x, y); c.rotate(ang * Math.PI / 2); c.fillStyle = o.slab || PAL.PLUM_HI; c.fillRect(-s / 2, -s / 2, s, s); c.strokeStyle = rgba(CF.COL[d], 0.85); c.lineWidth = Math.max(1, s * 0.03); c.strokeRect(-s / 2, -s / 2, s, s);
      if (o.blocks) { c.fillStyle = rgba(CF.COL[d], 0.55); for (const b of BLD) c.fillRect((b[0] - 6.5 - 0.8) * u, (b[1] - 6.5 - 0.8) * u, 1.6 * u, 1.6 * u); }
      c.strokeStyle = o.street || PAL.BONE_HI; c.lineWidth = u * 2.6; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(0, -s / 2); c.lineTo(0, 0); c.lineTo(s / 2, 0); c.stroke(); c.fillStyle = o.street || PAL.BONE_HI; c.fillRect(-u * 2.3, -u * 2.3, u * 4.6, u * 4.6); c.restore();
      if (d === 'SW' || d === 'SE') icon(c, d === 'SW' ? 'bell' : 'eye', x, y, s * 0.3, S.seals[d === 'SW' ? 'bell' : 'eye'] ? PAL.GOLD_D : PAL.GOLD_HI); }
    const ghostL = (c, x, y, s, rot, col, a) => { const u = s / 13; c.save(); c.translate(x, y); c.rotate(rot * Math.PI / 2); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = u * 1.4; c.setLineDash([u * 1.2, u * 0.9]); c.beginPath(); c.moveTo(0, -s / 2); c.lineTo(0, 0); c.lineTo(s / 2, 0); c.stroke(); c.restore(); };
    /* the model on the coffin's top: the four plans, the boundary symbols, the lit joints, the anchor, the preview of both changes */
    function modelArt(c, cx, cy, s, t, marksOnly) { const q = s * 0.5 + s * 0.035, P = { NW: [cx - q, cy - q], NE: [cx + q, cy - q], SW: [cx - q, cy + q], SE: [cx + q, cy + q] }, J = CITY.joints(S.st);
      if (!marksOnly) for (const d of CITY.IDS) { planArt(c, P[d][0], P[d][1], s, d, S.ang[d], {}); if (S.flash[d] > 0) glow2(c, P[d][0], P[d][1], s * 0.9, CF.COL[d], 0.5 * S.flash[d]); }
      for (const d of CITY.IDS) for (const k of CITY.DIR) { const a = SYM_AT[k]; icon(c, k, P[d][0] + (a[0] - 6.5) / 13 * s * 0.86, P[d][1] + (a[1] - 6.5) / 13 * s * 0.86, s * 0.13, rgba(PAL.GOLD_HI, 0.75)); }
      const JP = { in: [cx - q - s / 2, cy - q], 'NW-NE': [cx, cy - q], 'SW-SE': [cx, cy + q], 'NW-SW': [cx - q, cy], 'SE-NE': [cx + q, cy], out: [cx + q + s / 2, cy - q] };
      for (const k in JP) { const on = J[k], p = JP[k]; c.fillStyle = on ? PAL.MINT_HI : 'rgba(20,14,30,.9)'; c.beginPath(); c.arc(p[0], p[1], s * 0.07, 0, TAU); c.fill(); c.strokeStyle = on ? PAL.MINT : PAL.GOLD_D; c.lineWidth = 1.5; c.stroke(); if (on) glow2(c, p[0], p[1], s * 0.3, PAL.MINT, 0.6 + (calm() ? 0 : 0.15 * Math.sin(t * 4))); }
      // the entrance and exit streets
      c.strokeStyle = PAL.BONE_HI; c.lineWidth = s * 0.14; c.beginPath(); c.moveTo(JP.in[0] - s * 0.3, JP.in[1]); c.lineTo(JP.in[0], JP.in[1]); c.moveTo(JP.out[0], JP.out[1]); c.lineTo(JP.out[0] + s * 0.3, JP.out[1]); c.stroke();
      if (S.st.anchor) { const p = P[S.st.anchor]; c.strokeStyle = PAL.MINT_HI; c.lineWidth = Math.max(2, s * 0.05); c.strokeRect(p[0] - s * 0.53, p[1] - s * 0.53, s * 1.06, s * 1.06); icon(c, 'anchor', p[0] - s * 0.34, p[1] + s * 0.34, s * 0.24, PAL.MINT_HI); glow2(c, p[0], p[1], s * 0.8, PAL.MINT, 0.25); }
      const pv = S.pv; if (pv && pv.kind === 'turn') { if (pv.ok) { ghostL(c, P[pv.d][0], P[pv.d][1], s, S.st.rot[pv.d] + 1, PAL.GOLD_HI, 0.95); label(c, 'CW', P[pv.d][0], P[pv.d][1] - s * 0.56, s * 0.16, PAL.GOLD_HI); if (pv.also) { ghostL(c, P[pv.also][0], P[pv.also][1], s, S.st.rot[pv.also] - 1, PAL.CORAL_HI, 0.95); label(c, 'CCW', P[pv.also][0], P[pv.also][1] - s * 0.56, s * 0.16, PAL.CORAL_HI); } else if (pv.held) label(c, 'HELD', P[pv.held][0], P[pv.held][1] - s * 0.56, s * 0.16, PAL.MINT_HI); }
        else label(c, 'ANCHORED', P[pv.d][0], P[pv.d][1] - s * 0.56, s * 0.16, PAL.CORAL_HI); }
      if (pv && pv.kind === 'anchor') { const p = P[pv.d]; c.save(); c.setLineDash([4, 4]); c.strokeStyle = pv.lift ? PAL.CORAL_HI : PAL.MINT_HI; c.lineWidth = 2; c.strokeRect(p[0] - s * 0.53, p[1] - s * 0.53, s * 1.06, s * 1.06); c.restore(); }
      if (S.hintStep && S.hintT > 0) { const h = S.hintStep, p = P[h.d || S.st.anchor || 'NW']; c.strokeStyle = PAL.GOLD_HI; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], s * 0.62, 0, TAU); c.stroke(); icon(c, h.op === 'turn' ? 'turn' : 'anchor', p[0], p[1], s * 0.5, PAL.GOLD_HI); }
      return P; }
    /* the linkage diagram: four squares round a ring, an arrow from each to the next; the district being previewed turns one way, its next the other */
    function diagramArt(c, x, y, s, glyphsOnly) { const pos = { NW: [-1, -1], NE: [1, -1], SE: [1, 1], SW: [-1, 1] }, pv = S.pv && S.pv.kind === 'turn' && S.pv.ok ? S.pv : null;
      if (glyphsOnly) { CITY.IDS.forEach(d => { if (S.st.anchor === d) icon(c, 'anchor', x + pos[d][0] * s * 0.44, y + pos[d][1] * s * 0.44, s * 0.26, PAL.PLUM); }); label(c, 'TURN ONE: THE NEXT TURNS BACK', x, y + s * 0.95, s * 0.13, PAL.BONE_HI); return; }
      c.save(); c.translate(x, y);
      c.strokeStyle = rgba(PAL.GOLD, 0.8); c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, s * 0.62, 0, TAU); c.stroke();
      CITY.IDS.forEach((d, i) => { const p = pos[d], px = p[0] * s * 0.44, py = p[1] * s * 0.44, hot = pv && (pv.d === d || pv.also === d); c.fillStyle = hot ? (pv.d === d ? PAL.GOLD_HI : PAL.CORAL_HI) : rgba(CF.COL[d], 0.8); c.fillRect(px - s * 0.17, py - s * 0.17, s * 0.34, s * 0.34); c.strokeStyle = PAL.INK; c.lineWidth = 1; c.strokeRect(px - s * 0.17, py - s * 0.17, s * 0.34, s * 0.34);
        if (S.st.anchor === d) icon(c, 'anchor', px, py, s * 0.26, PAL.PLUM);
        const a0 = -Math.PI * 3 / 4 + i * Math.PI / 2 + 0.5, a1 = a0 + Math.PI / 2 - 1.0; c.strokeStyle = pv && pv.d === d ? PAL.GOLD_HI : rgba(PAL.BONE, 0.7); c.lineWidth = pv && pv.d === d ? 2.5 : 1.2; c.beginPath(); c.arc(0, 0, s * 0.62, a0, a1); c.stroke(); c.beginPath(); c.moveTo(Math.cos(a1) * s * 0.62, Math.sin(a1) * s * 0.62); c.lineTo(Math.cos(a1 - 0.2) * s * 0.7, Math.sin(a1 - 0.2) * s * 0.7); c.lineTo(Math.cos(a1 - 0.2) * s * 0.54, Math.sin(a1 - 0.2) * s * 0.54); c.closePath(); c.fillStyle = c.strokeStyle; c.fill(); });
      c.restore(); label(c, 'TURN ONE: THE NEXT TURNS BACK', x, y + s * 0.95, s * 0.13, PAL.BONE_HI); }
    function coffinArt(c, Xs, Ys, T) { if (gl('coffin', c, Xs, Ys, T, X, mod)) return; const w = 12 * T, dp = 6 * T, h = T * 1.05, L = Xs - w / 2, top = Ys - dp - h, ch = T * 1.1, t = g.t;
      const poly = (yo) => { c.beginPath(); c.moveTo(L + ch, top + yo); c.lineTo(L + w - ch, top + yo); c.lineTo(L + w, top + ch + yo); c.lineTo(L + w, top + dp - ch + yo); c.lineTo(L + w - ch, top + dp + yo); c.lineTo(L + ch, top + dp + yo); c.lineTo(L, top + dp - ch + yo); c.lineTo(L, top + ch + yo); c.closePath(); };
      c.save(); c.fillStyle = 'rgba(4,2,10,.45)'; ell(c, Xs, Ys - dp * 0.42, w * 0.56, dp * 0.62); c.fill();
      c.fillStyle = '#120D1C'; poly(h); c.fill(); c.fillRect(L, top + ch, w, dp - ch * 2 + h); c.strokeStyle = PAL.GOLD_D; c.lineWidth = 2; poly(h); c.stroke();
      c.fillStyle = PAL.PLUM_M; poly(0); c.fill(); c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(2, T * 0.09); poly(0); c.stroke();
      c.fillStyle = '#0E0A16'; c.fillRect(L + T * 0.55, top + T * 0.55, w - T * 1.1, dp - T * 1.1); c.strokeStyle = PAL.GOLD_D; c.lineWidth = 1.5; c.strokeRect(L + T * 0.55, top + T * 0.55, w - T * 1.1, dp - T * 1.1);
      // the lid, standing open along the far rim, with the constellation on it
      c.fillStyle = PAL.PLUM_HI; c.beginPath(); c.moveTo(Xs - T * 2.4, top + T * 0.2); c.lineTo(Xs - T * 2.0, top - T * 1.7); c.lineTo(Xs - T * 1.4, top - T * 2.0); c.lineTo(Xs + T * 1.4, top - T * 2.0); c.lineTo(Xs + T * 2.0, top - T * 1.7); c.lineTo(Xs + T * 2.4, top + T * 0.2); c.closePath(); c.fill(); c.strokeStyle = PAL.GOLD; c.lineWidth = 2; c.stroke(); constellation(c, Xs, top - T * 0.9, T * 2.6, 0.95);
      c.restore(); const ms = T * 2.35; diagramArt(c, L + T * 2.0, top + dp / 2, T * 1.25); modelArt(c, Xs + T * 0.6, top + dp / 2, ms, t); }
    function stairArt(c, Xs, Ys, T, o) { if (gl('stair', c, Xs, Ys, T, o, mod)) return; const k = S.openK; c.save(); c.fillStyle = '#0B0812'; c.fillRect(Xs - T * 0.9, Ys - T * 1.1, T * 1.8, T * 1.5); c.strokeStyle = PAL.GOLD; c.lineWidth = 2; c.strokeRect(Xs - T * 0.9, Ys - T * 1.1, T * 1.8, T * 1.5);
      if (k > 0.02) for (let i = 0; i < 5; i++) { c.globalAlpha = k * (1 - i * 0.16); c.fillStyle = i % 2 ? PAL.BONE : PAL.BONE_D; c.fillRect(Xs - T * 0.8 + i * T * 0.12, Ys - T * 1.0 + i * T * 0.27, T * 1.6 - i * T * 0.24, T * 0.24); }
      c.globalAlpha = 1; if (k < 0.98) { c.fillStyle = rgba(PAL.PLUM_HI, 1 - k); c.fillRect(Xs - T * 0.9, Ys - T * 1.1, T * 1.8, T * 1.5); icon(c, 'S', Xs, Ys - T * 0.35, T * 0.7, rgba(PAL.GOLD_HI, 1 - k)); } c.restore(); if (o.near && model()) glow2(c, Xs, Ys - T * 0.4, T * 1.6, PAL.GOLD_HI, 0.3); }
    /* a window: a tall arch on the gallery's north side; the district beyond, turning with the model, over mist and stars */
    function windowArt(c, Xs, Ys, T, o) { if (gl('window', c, Xs, Ys, T, o, mod)) return; const w = T * 8.2, h = T * 8.6, L = Xs - w / 2, top = Ys - h, d = o.d;
      c.save(); c.beginPath(); c.moveTo(L, Ys); c.lineTo(L, top + w * 0.42); c.quadraticCurveTo(L, top, Xs, top - T * 0.4); c.quadraticCurveTo(L + w, top, L + w, top + w * 0.42); c.lineTo(L + w, Ys); c.closePath(); const gr = c.createLinearGradient(0, top, 0, Ys); gr.addColorStop(0, '#0C0915'); gr.addColorStop(0.6, '#1C1630'); gr.addColorStop(1, '#3B3350'); c.fillStyle = gr; c.fill(); c.save(); c.clip();
      for (let i = 0; i < 14; i++) { const px = L + ((i * 0.618 + 0.13) % 1) * w, py = top + ((i * 0.379 + 0.2) % 1) * h * 0.6; c.fillStyle = rgba(PAL.MINT_HI, 0.5 + 0.4 * ((i * 7) % 3) / 3); c.fillRect(px, py, 1.6, 1.6); }
      c.fillStyle = 'rgba(190,180,210,.16)'; ell(c, Xs, Ys - T * 0.6, w * 0.6, T * 1.3); c.fill();
      planArt(c, Xs, Ys - h * 0.46, T * 5.0, d, S.ang[d], { blocks: true, slab: '#2B223C' }); if (S.flash[d] > 0) glow2(c, Xs, Ys - h * 0.46, T * 4, CF.COL[d], 0.4 * S.flash[d]); c.restore();
      c.strokeStyle = PAL.BONE; c.lineWidth = Math.max(3, T * 0.22); c.stroke(); c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(1.2, T * 0.06); c.stroke(); c.beginPath(); c.moveTo(Xs, top - T * 0.4); c.lineTo(Xs, top + T * 1.1); c.stroke();
      c.fillStyle = PAL.BONE_D; c.fillRect(L - T * 0.2, Ys - T * 0.5, w + T * 0.4, T * 0.5); c.restore(); icon(c, CF.EMB[d], Xs - T * 1.5, Ys - T * 0.24, T * 0.4, CF.COL[d]); label(c, CITY.NAME[d].toUpperCase(), Xs + T * 0.3, Ys - T * 0.1, T * 0.22, CF.COL[d]); }
    /* a building of the walked city: a block, a roof, lit windows, in its district's colour */
    function bldArt(c, Xs, Ys, T, B) { if (gl('building', c, Xs, Ys, T, B, mod)) return; const col = CF.COL[B.d], w = T * (B.kind === 0 ? 1.5 : B.kind === 2 ? 1.9 : 1.6), h = T * B.h; c.save(); c.fillStyle = 'rgba(4,2,10,.4)'; ell(c, Xs, Ys, w * 0.62, T * 0.22); c.fill();
      c.fillStyle = PAL.BONE; c.strokeStyle = PAL.INK; c.lineWidth = Math.max(1, T * 0.04); c.fillRect(Xs - w / 2, Ys - h, w, h); c.strokeRect(Xs - w / 2, Ys - h, w, h); c.fillStyle = col;
      if (B.kind === 0) { c.beginPath(); c.moveTo(Xs - w / 2 - 1, Ys - h); c.lineTo(Xs, Ys - h - T * 1.3); c.lineTo(Xs + w / 2 + 1, Ys - h); c.closePath(); c.fill(); c.stroke(); }
      else if (B.kind === 2) { c.beginPath(); c.arc(Xs, Ys - h, w / 2, Math.PI, TAU); c.closePath(); c.fill(); c.stroke(); }
      else if (B.kind === 3) { c.fillStyle = col; ell(c, Xs, Ys - h - T * 0.35, w * 0.6, T * 0.6); c.fill(); c.stroke(); }
      else { c.beginPath(); c.moveTo(Xs - w / 2 - 1, Ys - h); c.lineTo(Xs - w * 0.2, Ys - h - T * 0.6); c.lineTo(Xs + w * 0.2, Ys - h - T * 0.6); c.lineTo(Xs + w / 2 + 1, Ys - h); c.closePath(); c.fill(); c.stroke(); }
      c.fillStyle = rgba('#FFE3A0', 0.85); for (let i = 0; i < 2; i++) for (let j = 0; j < Math.max(1, Math.floor(B.h * 1.6)); j++) if ((i + j + B.i) % 3) c.fillRect(Xs - w * 0.28 + i * w * 0.36, Ys - h + T * 0.2 + j * T * 0.5, w * 0.16, T * 0.24); c.restore(); }
    function sealArt(c, Xs, Ys, T, k, o) { if (gl('seal', c, Xs, Ys, T, o, mod)) return; const got = S.seals[k], t = g.t, bob = calm() ? 0 : Math.sin(t * 1.6 + (k === 'eye' ? 1 : 0)) * T * 0.08; c.save(); c.fillStyle = 'rgba(4,2,10,.4)'; ell(c, Xs, Ys, T * 0.7, T * 0.24); c.fill(); c.strokeStyle = PAL.GOLD; c.lineWidth = 2; ell(c, Xs, Ys, T * 0.9, T * 0.9); c.stroke(); c.restore();
      if (got) { icon(c, k, Xs, Ys, T * 0.7, PAL.GOLD_D); return; } glow2(c, Xs, Ys - T * 1.3 + bob, T * 1.5, PAL.GOLD_HI, 0.4); c.save(); c.strokeStyle = PAL.GOLD_D; c.lineWidth = 1.5; if (k === 'bell') { c.beginPath(); c.moveTo(Xs, Ys - T * 4); c.lineTo(Xs, Ys - T * 1.9 + bob); c.stroke(); } c.restore(); icon(c, k, Xs, Ys - T * 1.3 + bob, T * 1.15, PAL.GOLD_HI);
      if (tethered(X, o)) label(c, 'TETHERED', Xs, Ys - T * 2.3, T * 0.22, PAL.CORAL_HI); }
    function doorsArt(c, Xs, Ys, T) { if (gl('doors', c, Xs, Ys, T, X, mod)) return; const k = S.doorK, w = T * 3, h = T * 3.6; c.save(); c.fillStyle = PAL.BONE; c.strokeStyle = PAL.INK; c.lineWidth = Math.max(1.2, T * 0.05); for (const s of [-1, 1]) { c.fillRect(Xs + s * (w / 2 + T * 0.25) - T * 0.25, Ys - h - T * 0.6, T * 0.5, h + T * 0.6); c.strokeRect(Xs + s * (w / 2 + T * 0.25) - T * 0.25, Ys - h - T * 0.6, T * 0.5, h + T * 0.6); }
      c.beginPath(); c.moveTo(Xs - w / 2 - T * 0.5, Ys - h - T * 0.5); c.quadraticCurveTo(Xs, Ys - h - T * 2.2, Xs + w / 2 + T * 0.5, Ys - h - T * 0.5); c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(2, T * 0.12); c.stroke();
      const lw2 = w / 2 * (1 - k * 0.86); c.fillStyle = PAL.PLUM_HI; c.strokeStyle = PAL.GOLD; c.lineWidth = 2; c.fillRect(Xs - w / 2, Ys - h, lw2, h); c.strokeRect(Xs - w / 2, Ys - h, lw2, h); c.fillRect(Xs + w / 2 - lw2, Ys - h, lw2, h); c.strokeRect(Xs + w / 2 - lw2, Ys - h, lw2, h); c.restore();
      if (k < 0.5) { icon(c, 'bell', Xs - w * 0.25, Ys - h * 0.55, T * 0.7, S.seals.bell ? PAL.GOLD_HI : rgba(PAL.GOLD_D, 0.9)); icon(c, 'eye', Xs + w * 0.25, Ys - h * 0.55, T * 0.7, S.seals.eye ? PAL.GOLD_HI : rgba(PAL.GOLD_D, 0.9)); } else glow2(c, Xs, Ys - h * 0.5, T * 2.5, PAL.GOLD_HI, 0.35 * k); }
    /* the walked city's floor marks: the joints (lit, or a dark gap with its two symbols), the boundary symbols at every district edge,
       the enormous rim of the coffin round the sky to the north, the nave beyond the doors */
    function cityGround(c, G) { const T = X.Tz(), t = g.t, J = CITY.joints(S.st); if (!inCity() && Math.abs(me.x - 75) > 60) return;   // (G: the GPU drew the joints, the medallions and the nave: only the symbols are drawn here)
      const skyRim = (() => { try { return typeof CATH_SKY !== 'undefined' && typeof CATH_PROPS !== 'undefined' && CATH_PROPS.live(X) && CATH_SKY.get && CATH_SKY.get('city') > 0; } catch (e) { return false; } })();   // (the environment's far view draws the coffin's rim round the sky when it runs)
      if (!skyRim && !G) { const x0 = X.sx(DC.NW.x0 - 9), x1 = X.sx(DC.NE.x0 + 13 + 9), yb = X.sy(DC.NW.y0 - 1.6), h = T * 5; c.save(); const gr = c.createLinearGradient(0, yb - h, 0, yb); gr.addColorStop(0, 'rgba(23,18,34,0)'); gr.addColorStop(0.35, '#1B1529'); gr.addColorStop(1, '#2A2140'); c.fillStyle = gr; c.fillRect(x0, yb - h, x1 - x0, h); c.fillStyle = PAL.GOLD; c.fillRect(x0, yb - T * 0.16, x1 - x0, T * 0.16); c.fillStyle = rgba(PAL.GOLD, 0.5); c.fillRect(x0, yb - h * 0.55, x1 - x0, T * 0.06); c.restore(); constellation(c, (x0 + x1) / 2, yb - h * 0.34, T * 6, 0.9); label(c, 'THE COFFIN\'S RIM', (x0 + x1) / 2, yb - h * 0.62, T * 0.26, rgba(PAL.GOLD_HI, 0.8)); }
      for (const k in SEAM) { const q = SEAM[k], a = LT(q[0][0], q[0][1]), b = LT(q[2][0], q[2][1]), mx = X.sx((a.x + b.x) / 2), my = X.sy((a.y + b.y) / 2); if (J[k] && !G) { glow2(c, mx, my, T * 2.2, PAL.MINT, 0.42 + (calm() ? 0 : 0.1 * Math.sin(t * 3))); c.save(); c.strokeStyle = PAL.MINT_HI; c.lineWidth = 2; c.strokeRect(X.sx(a.x - 0.5), X.sy(a.y - 0.5), (b.x - a.x + 1) * T, (b.y - a.y + 1) * T); c.restore(); } }
      for (const d of CITY.IDS) { const o = DC[d]; for (const k of CITY.DIR) { const a = SYM_AT[k], on = CITY.has(S.st, d, k), px = X.sx(o.x0 + a[0] + (k === 'W' ? 0.9 : k === 'E' ? -0.9 : 0)), py = X.sy(o.y0 + a[1] + (k === 'N' ? 0.9 : k === 'S' ? -0.9 : 0)); if (on) { if (!G) { c.save(); c.fillStyle = 'rgba(12,8,20,.55)'; c.beginPath(); c.arc(px, py, T * 0.42, 0, TAU); c.fill(); c.restore(); } icon(c, k, px, py, T * 0.56, PAL.GOLD_HI); } } }
      if (!G) { const nx = X.sx(E.x + 4.5), ny = X.sy(E.y - 1.5), k = S.naveK; c.save(); c.globalAlpha = 0.85; c.fillStyle = '#231B33'; c.beginPath(); c.moveTo(nx - T * 4, ny + T * 2); c.lineTo(nx - T * 4, ny - T * (3 + k)); c.lineTo(nx, ny - T * (7 + k * 1.5)); c.lineTo(nx + T * 4, ny - T * (3 + k)); c.lineTo(nx + T * 4, ny + T * 2); c.closePath(); c.fill(); c.strokeStyle = PAL.GOLD_D; c.lineWidth = 2; c.stroke(); for (let i = 0; i < 3; i++) { c.fillStyle = rgba(PAL.MINT, 0.5 + 0.4 * k); c.fillRect(nx - T * 2.6 + i * T * 2.2, ny - T * (1.8 + k), T * 0.7, T * 1.2); } c.restore(); } }
    /* in the city: the model in small, top right, with the pet's own light on it (and the guards' coral dots) */
    function insetArt(c) { if (gl('inset', c, X, mod)) return; const Wd = X.W(), s = 34, cx = Wd - 58, cy = 150; c.save(); c.fillStyle = 'rgba(10,7,18,.72)'; c.strokeStyle = PAL.GOLD; c.lineWidth = 1.5; c.beginPath(); c.rect(cx - s * 1.5, cy - s * 1.35, s * 3, s * 2.7); c.fill(); c.stroke(); c.restore();
      const q = s * 0.5 + 1, P = { NW: [cx - q, cy - q], NE: [cx + q, cy - q], SW: [cx - q, cy + q], SE: [cx + q, cy + q] }; for (const d of CITY.IDS) planArt(c, P[d][0], P[d][1], s, d, S.st.rot[d], {});
      const dot = (wx, wy, col, r) => { for (const d of CITY.IDS) { const o = DC[d]; if (wx >= o.x0 - 1 && wx < o.x0 + 14 && wy >= o.y0 - 1 && wy < o.y0 + 14) { c.fillStyle = col; c.beginPath(); c.arc(P[d][0] + (wx - o.x) / 13 * s, P[d][1] + (wy - o.y) / 13 * s, r, 0, TAU); c.fill(); return true; } } return false; };
      for (const m of X.mons) if (!m.dead && m.cathD) dot(m.x, m.y, PAL.CORAL, 1.8); if (!dot(me.x, me.y, PAL.MINT_HI, 3)) { c.fillStyle = PAL.MINT_HI; c.beginPath(); c.arc(me.x < DC.NW.x0 ? cx - s * 1.25 : cx + s * 1.25, cy - q, 3, 0, TAU); c.fill(); } glow2(c, cx, cy, s * 0.5, PAL.MINT, 0.12); }
    return mod;
  }
  CATH_STAGES.COFFIN = { name: 'The City Inside the Coffin', goal: 'Join the model city\'s street, then walk it', how: 'A model city lies in an open black coffin in the gallery: four square districts, each with an L-shaped main street, and beyond the four windows the same districts hang at full size. Clear the gallery\'s guards (two mites, a mouth, a pilgrim), then work the model. Stand at a district\'s plinth: the model and the small diagram preview BOTH changes (this district a quarter turn clockwise, the next one round the square a quarter turn back); hold still to confirm. The mint socket beside a plinth sets the Resonance anchor on that district: an anchored district is not turned by its neighbour, and cannot be turned itself until the anchor is lifted or moved (only one anchor). Undo and Reset stand at the coffin\'s head. Joints light where two street ends meet; join the street from the entrance (west of the north-west district) through the bell seal (south-west) and the open-eye seal (south-east) to the exit (east of the north-east district). The stair at the coffin\'s foot goes down into the city at full size: walk your route, defeat each seal\'s guards (a leech tethers the open-eye seal until it is down) and collect both seals. You may come back up at any time to adjust the model: collected seals stay collected. Both seals and both districts clear: the cathedral doors open.',
    cathKeep: [[20.5, 11.5, 9.5], [73, 15, 23]], layout: CF_LAYOUT, legend: { E: {}, q: { mons: ['paradoxmite', 'paradoxmite'] }, o: { mons: ['choirlessmouth', 'paradoxmite'] }, p: { mons: ['unbornpilgrim', 'unbornpilgrim'] } }, make: makeCoffin };   // v487 YC: the gallery's guards doubled (4 -> 8; the second at the mouth's mark a mite, so the gallery holds one bowl)

  /* ======================= THE ORRERY OF STILLBORN WORLDS ======================= */
  const OR = { W: 45, H: 49, C: [22.5, 25.5], RO: 13.3, RI: 7.6, RD: 3.7, RS: 10.45, LOBE: 15.4, LR: 3.7,
    PL: [['cinder', -1, -0.5, -2.3], ['maw', -1, -1.9, 0], ['prism', -1, -0.5, 2.3], ['tide', 1, 0.5, -2.3], ['crown', 1, 1.9, 0], ['seed', 1, 0.5, 2.3]] };
  const OR_LAYOUT = (() => { const g = grid(OR.W, OR.H, '~'), [cx, cy] = OR.C, rect = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = ch || '.'; };
    for (let y = 0; y < OR.H; y++) for (let x = 0; x < OR.W; x++) { const px = x + 0.5, py = y + 0.5, d = Math.hypot(px - cx, py - cy);
      if ((d < OR.RO && d > OR.RI) || d < OR.RD || Math.hypot(px - (cx - OR.LOBE), py - cy) < OR.LR || Math.hypot(px - (cx + OR.LOBE), py - cy) < OR.LR) g[y][x] = '.';
      else if (d <= OR.RI && d >= OR.RD && (Math.abs(px - cx) < 1.5 || Math.abs(py - cy) < 1.5)) g[y][x] = '='; }
    rect(21, 39, 23, 46); g[45][22] = 'S'; rect(20, 1, 24, 3); g[2][22] = 'E';
    for (let y = 4; y <= 11; y++) for (let x = 21; x <= 23; x++) g[y][x] = 'b';
    return g.map(r => r.join('')); })();
  function makeOrrery(X, self, H) {
    const M = X.M, me = X.me, g = X.g, mk = M.marks, E = mk.E[0], C0 = { x: OR.C[0] + 1, y: OR.C[1] + 1 }, CA = CREF();
    const bridgeT = (mk.b || []).slice(); for (const t of bridgeT) voidT(X, t.tx, t.ty);
    const WIDS = CIRCUIT.IDS, Wd = id => CIRCUIT.W(id);
    const S = { slots: [null, null, null, null], pos: {}, carry: null, known: {}, near: {}, demo: null, st: CIRCUIT.status([null, null, null, null]), ready: false, closed: false, charge: [0, 0, 0, 0], done: false, intro: true, orbit: 0, orbA: 0, bridgeK: 0, seedOpen: 0, lifts: 0, places: 0, recalls: 0, lit: [0, 0, 0, 0], saidLoop: '', saidReady: false, keeper: 0 };
    for (const id of WIDS) S.pos[id] = { at: 'plinth', i: -1 };
    /* ---- the plinths (each world's own) and the four sockets, clockwise NE, SE, SW, NW ---- */
    const sockets = [-45, 45, 135, 225].map((deg, i) => { const a = deg * Math.PI / 180; return { i, a, x: C0.x + Math.cos(a) * OR.RS, y: C0.y + Math.sin(a) * OR.RS, name: ['north-east', 'south-east', 'south-west', 'north-west'][i] }; });
    const plinths = OR.PL.map((p, i) => ({ i, id: p[0], x: C0.x + p[1] * OR.LOBE + p[2], y: C0.y + p[3] }));
    const plOf = id => plinths.find(p => p.id === id);
    const tied = o => (CA && CA.suppressed ? CA.suppressed(o) : tethered(X, o));
    const say = (o, s, col) => X.text(o.x, o.y - 2.3, s, col || PAL.BONE_HI, 14);
    function learn(id) { if (S.known[id]) return; S.known[id] = true; }
    function demo(id, o) { learn(id); S.demo = { id, t: 0, T: 2.8, x: o.x, y: o.y }; }
    function refresh(why) { const old = S.st; S.st = CIRCUIT.status(S.slots);
      // every link that newly works sounds its world's note; a newly broken one names what is missing
      for (const l of S.st.links) { const was = old.links.find(q => q.from === l.from && q.to === l.to && q.a === l.a && q.b === l.b); if (was) continue; const so = sockets[l.to];
        if (l.ok) { chime(X, [262, 330, 392, 523][l.from], 0.8); S.lit[l.from] = 1; } else say(so, `${Wd(l.b).name} needs ${CIRCUIT.RES[l.need]}: ${Wd(l.a).name} gives ${CIRCUIT.RES[l.res]}`, PAL.CORAL_HI); }
      const key = S.slots.join(); if (S.st.loop && S.st.loop < 4 && S.saidLoop !== key) { S.saidLoop = key; X.banner('A SMALL LOOP', `${S.st.loop} worlds feed each other, but that powers only ${S.st.loop} of the four sockets: the observatory needs one circuit through all four`, PAL.GOLD_HI, 3.6, true); }
      if (S.st.complete && !S.saidReady) { S.saidReady = true; X.banner('THE CIRCUIT IS WHOLE', guardsLeft() ? 'Four worlds feed each other in a ring: defeat the guards and it closes' : 'Four worlds feed each other in a ring', PAL.MINT, 3, true, true); sfx(X, 'fanfare'); }
      if (!S.st.complete) S.saidReady = false; void why; }
    function lift(id, from) { if (S.closed) return false; S.pos[id] = { at: 'carry', i: -1 }; S.carry = id; S.lifts++; learn(id); if (from && from.sock != null) S.slots[from.sock] = null; chime(X, 587, 0.6); X.ring(me.x, me.y, 0.3, 1.4, 0.3, PAL.MINT, 0.5); refresh('lift'); return true; }
    function home(id) { const p = plOf(id); if (S.pos[id].at === 'socket') S.slots[S.pos[id].i] = null; S.pos[id] = { at: 'plinth', i: -1, fly: 0, fx: S.carry === id ? me.x : null, fy: me.y - 1.6 }; if (S.carry === id) S.carry = null; void p; }
    function place(i) { const id = S.carry, occ = S.slots[i]; if (!id || S.closed) return false; S.slots[i] = id; S.pos[id] = { at: 'socket', i }; S.carry = null; S.places++; chime(X, 440, 0.7); X.ring(sockets[i].x, sockets[i].y, 0.3, 1.8, 0.35, PAL.GOLD_HI, 0.5);
      if (occ) { S.pos[occ] = { at: 'carry', i: -1 }; S.carry = occ; S.lifts++; } refresh('place'); return true; }
    function recallAll() { if (S.closed) return false; let n = 0; for (const id of WIDS) if (S.pos[id].at !== 'plinth') { home(id); n++; } S.slots = [null, null, null, null]; S.carry = null; S.recalls++; refresh('recall'); X.text(C0.x, C0.y - 2.4, n ? 'Every world returns to its plinth' : 'Every world is on its plinth', PAL.BONE_HI, 14); sfx(X, 'pop'); return true; }
    const stations = [];
    for (const p of plinths) { p.obj = station(H, { x: p.x, y: p.y, kind: 'cathplinth', id: p.id, r: 0.8, h: 3.3, once: true,
      can: () => S.closed ? false : tied(p.obj) ? 'A leech tethers this plinth: defeat it' : S.carry ? true : S.pos[p.id].at === 'plinth' ? true : false,
      act: () => { if (S.carry) { const id = S.carry; home(id); refresh('home'); say(p.obj, `${Wd(id).name} returns to its plinth`); sfx(X, 'pop'); } else lift(p.id, {}); },
      label: () => S.closed ? '' : tied(p.obj) ? 'TETHERED BY A LEECH' : S.carry ? `SEND ${Wd(S.carry).name.toUpperCase()} HOME` : S.pos[p.id].at === 'plinth' ? `LIFT ${Wd(p.id).name.toUpperCase()}` : `${Wd(p.id).name.toUpperCase()}'S PLINTH`, draw(c, Xs, Ys, T, o) { plinthDraw(c, Xs, Ys, T, p, o); } }); if (CA && CA.socket) CA.socket(X, p.obj); stations.push(p.obj); }
    for (const s of sockets) { s.obj = station(H, { x: s.x, y: s.y, kind: 'cathsocket', i: s.i, r: 0.9, h: 3.3, once: true,
      can: () => S.closed ? false : tied(s.obj) ? 'A leech tethers this socket: defeat it' : S.carry || S.slots[s.i] ? true : false,
      act: () => { if (S.carry) place(s.i); else if (S.slots[s.i]) lift(S.slots[s.i], { sock: s.i }); },
      label: () => S.closed ? '' : tied(s.obj) ? 'TETHERED BY A LEECH' : S.carry ? (S.slots[s.i] ? `SWAP WITH ${Wd(S.slots[s.i]).name.toUpperCase()}` : `PLACE ${Wd(S.carry).name.toUpperCase()}`) : S.slots[s.i] ? `LIFT ${Wd(S.slots[s.i]).name.toUpperCase()}` : 'AN EMPTY SOCKET', draw(c, Xs, Ys, T, o) { socketDraw(c, Xs, Ys, T, s, o); } }); if (CA && CA.socket) CA.socket(X, s.obj); stations.push(s.obj); }
    const dais = station(H, { x: C0.x, y: C0.y, kind: 'cathdais', r: 0.8, h: 2.2, once: true, can: () => (S.closed ? false : true), act: recallAll, label: () => (S.closed ? '' : 'RECALL EVERY WORLD'), draw(c, Xs, Ys, T, o) { if (gl('station', c, Xs, Ys, T, o, mod)) return; plinthArt(c, Xs, Ys, T, { w: 1.0, h: 0.6, icon: 'star', col: PAL.MINT_HI, lit: o.near ? 0.8 : 0.3, is: 0.5 }); } }); stations.push(dais);
    /* ---- the guards: two leeches and two mouths at the first inspection dais (west), a runner, a pilgrim and two mites on the storage side (east) ---- */
    const packA = [], packB = [], defs = []; let PA = null, PB = null, PD = null;
    const mkPack = (types, at, list, tag) => { if (CA && CA.pack) { const P = CA.pack(X, types, { x: at[0][0], y: at[0][1], at, tag }); for (const m of P.mons) list.push(m); return P; } types.forEach((t, j) => spawnAt(X, t, { x: at[j][0], y: at[j][1] }, list, false, 1230)); return null; };
    // v487 YC: the orrery's three packs doubled (4 -> 8 each; the extras stand a step off the authored spots, CATH.pack)
    PA = mkPack(['worldleech', 'worldleech', 'choirlessmouth', 'choirlessmouth', 'worldleech', 'paradoxmite', 'unbornpilgrim', 'paradoxmite'],[[C0.x - 13.2, C0.y - 1.6], [C0.x - 13.2, C0.y + 1.6], [C0.x - 10.2, C0.y - 3.2], [C0.x - 10.2, C0.y + 3.2]], packA, 'A');
    PB = mkPack(['coffinrunner', 'unbornpilgrim', 'paradoxmite', 'paradoxmite', 'coffinrunner', 'unbornpilgrim', 'paradoxmite', 'paradoxmite'],[[C0.x + 10.4, C0.y], [C0.x + 12.6, C0.y - 2], [C0.x + 9.6, C0.y - 3.4], [C0.x + 9.6, C0.y + 3.4]], packB, 'B');
    g.total = X.mons.length;
    const guardsLeft = () => alive(packA).length + alive(packB).length;
    function close() { S.closed = true; S.carry = null; for (const p of plinths) p.obj.immune = true; for (const id of WIDS) if (S.pos[id].at === 'carry') home(id);
      try { if (typeof CATH_SKY !== 'undefined' && CATH_SKY.set) CATH_SKY.set('orbit', 1); } catch (e) {}
      X.flash(0.35, '#DFFFF7'); X.shake(4, 0.5); for (let i = 0; i < 4; i++) X.after(i * 0.16, () => { chime(X, [262, 330, 392, 523][i], 1); X.ring(sockets[i].x, sockets[i].y, 0.4, 3, 0.6, PAL.MINT, 0.5); });
      X.banner('THE CIRCUIT CLOSES', 'The giant worlds begin to turn overhead. Its keepers come: two leeches for opposite sockets, two mites for you. Defeat all four', PAL.MINT, 4, true, true); sfx(X, 'fanfare');
      // the last defence: finite, four in all
      const a = sockets[0], b = sockets[2], out = (s, k) => [C0.x + Math.cos(s.a) * (OR.RS + k), C0.y + Math.sin(s.a) * (OR.RS + k)];
      PD = mkPack(['worldleech', 'worldleech', 'paradoxmite', 'paradoxmite', 'worldleech', 'worldleech', 'paradoxmite', 'paradoxmite'] /* v487 YC: doubled */,[out(a, 2.2), out(b, 2.2), [C0.x - 1.5, C0.y + 9.6], [C0.x + 1.5, C0.y - 9.6]], defs, 'D'); for (const m of defs) { m.aggro = true; } g.total = X.mons.length; }
    function win() { S.done = true; self.done = true; for (let i = 0; i < 4; i++) S.charge[i] = 1; for (const s of sockets) s.obj.immune = true;
      X.banner('THE OBSERVATORY LIVES', 'A tiny working cosmos: a bridge forms to the north, and the giant Seed opens like a flower', PAL.MINT, 3.6, true, true); sfx(X, 'fanfare'); X.shake(3, 0.4);
      const rows = [...new Set(bridgeT.map(t => t.ty))].sort((p, q) => q - p); rows.forEach((ty, k) => X.after(0.4 + k * 0.22, () => { for (const t of bridgeT) if (t.ty === ty) X.setTile(t.tx, t.ty, T_BRIDGE); X.retile(); X.ring(C0.x, ty + 0.5, 0.2, 1.6, 0.3, PAL.MINT, 0.3); sfx(X, 'thud'); }));
      X.after(0.5 + rows.length * 0.22, () => H.setExit(E.x, E.y, 'To the Observatory Disc')); }
    X.after(1.2, () => { S.intro = false; X.banner('THE ORRERY OF STILLBORN WORLDS', 'Six dead worlds on their plinths, four empty sockets in one clockwise circuit. Stand by a world to see what it consumes and what it produces', PAL.GOLD_HI, 4.2, true, true); });
    const wpos = id => { const p = S.pos[id]; if (p.at === 'carry') return { x: me.x, y: me.y, lift: 2.1, carry: true }; if (p.at === 'socket') return { x: sockets[p.i].x, y: sockets[p.i].y, lift: 1.9 }; const q = plOf(id); return { x: q.x, y: q.y, lift: 1.9 }; };
    const mod = { CS: CATH_STAGES, S, OR, C0, sockets, plinths, stations, dais, packA, packB, defs, lift, place, home, recallAll, refresh, wpos, bridgeT, E, guardsLeft,
      cam() { return { x: C0.x, y: C0.y, k: 0.12, zoom: 0.56 }; },
      update(dt) { for (const s of stations) stationTick(X, s, dt); for (let i = 0; i < 4; i++) S.lit[i] = Math.max(0, S.lit[i] - dt * 0.8);
        for (const id of WIDS) { const p = S.pos[id]; if (p.fly != null) { p.fly += dt * 1.6; if (p.fly >= 1) { delete p.fly; delete p.fx; delete p.fy; } } }
        if (S.demo) { S.demo.t += dt; if (S.demo.t >= S.demo.T) S.demo = null; }
        S.orbit += ((S.closed ? 1 : 0) - S.orbit) * Math.min(1, dt * 0.5); if (!calm()) S.orbA += dt * 0.05 * S.orbit; S.bridgeK += ((S.done ? 1 : 0) - S.bridgeK) * Math.min(1, dt * 0.8); S.seedOpen += ((S.done ? 1 : 0) - S.seedOpen) * Math.min(1, dt * 0.35); if (S.done) S.keeper += dt;
        if (S.intro || S.done) return;
        // inspection: standing by a world plays its demonstration once per visit (the fact stays on the dais' diagram)
        for (const id of WIDS) { const p = S.pos[id]; if (p.at === 'carry') continue; const w = wpos(id), d = Math.hypot(me.x - w.x, me.y - w.y); if (d < 2.4) { if (!S.near[id] && !S.demo) { S.near[id] = true; demo(id, w); if (!S.saidInsp) { S.saidInsp = true; X.banner('A WORLD\'S NATURE', 'Each world consumes one resource and produces another. Stand in a plinth\'s ring to lift its world; carry it to a socket', PAL.BONE_HI, 3.6, true); } } } else if (d > 3.4) S.near[id] = false; }
        if (!S.closed && S.st.complete && !guardsLeft() && !S.carry) close();
        if (S.closed) { for (let i = 0; i < 4; i++) if (!tied(sockets[i].obj)) S.charge[i] = Math.min(1, S.charge[i] + dt / 9); if (defs.length && !alive(defs).length) win(); } },
      goal() { if (S.done) return 'To the Observatory Disc'; if (S.intro) return 'The Orrery of Stillborn Worlds'; const kn = WIDS.filter(id => S.known[id]).length, gl2 = guardsLeft();
        if (S.closed) { const n = alive(defs).length, th = sockets.filter(s => tied(s.obj)).length; return `The circuit charges · defeat its keepers (${n} left)${th ? ` · ${th} socket${th > 1 ? 's' : ''} tethered: charging paused there` : ''}`; }
        if (S.st.complete) return `The circuit is whole (4/4 links) · defeat the guards (${gl2} left) to close it`;
        const head = `Worlds known ${kn}/6 · links lit ${S.st.lit}/4`; if (S.carry) return `${head} · carrying ${Wd(S.carry).name}: place it in a socket (or send it home at any plinth)`;
        const bad = S.st.links.find(l => !l.ok); if (bad) return `${head} · ${Wd(bad.b).name} needs ${CIRCUIT.RES[bad.need]} (it is fed ${CIRCUIT.RES[bad.res]}) · rearrange`;
        if (S.st.loop && S.st.loop < 4) return `${head} · a loop of ${S.st.loop}: the circuit needs four different worlds`;
        return `${head} · four different worlds, each output feeding the next input clockwise${gl2 ? ` · guards ${gl2}` : ''}`; },
      hint() { if (S.done || S.intro) return null; if (S.closed) { const m = alive(defs).find(q => q.type === 'worldleech' && q.tether) || alive(defs)[0]; return m ? { x: m.x, y: m.y, h: 1.4, label: m.type === 'worldleech' ? 'THE LEECH' : 'KEEPER' } : null; } return null; },
      drawGround(c) { ground2d(c, gl('orreryGround', c, X, mod)); },
      drawOver(c) { if (gl('orreryOver', c, X, mod)) return; over2d(c); } };
    /* ======== the plain 2D drawing ======== */
    const sp = p => [X.sx(p.x), X.sy(p.y)];
    function plinthDraw(c, Xs, Ys, T, p, o) { plinthArt(c, Xs, Ys, T, { w: 1.3, h: 0.55, lit: o.near && !S.closed ? 0.6 : 0, col: WORLD_COL[p.id] }); if (tied(o)) label(c, 'TETHERED', Xs, Ys - T * 3.1, T * 0.2, PAL.CORAL_HI);
      if (S.pos[p.id].at === 'plinth' && S.pos[p.id].fly == null) { drawWorld(c, p.id, Xs, Ys - T * 1.9 + (calm() ? 0 : Math.sin(g.t * 1.3 + p.i) * T * 0.07), T * 0.86, { t: g.t + p.i * 3, glow: S.demo && S.demo.id === p.id ? 1.2 : 0.35 }); nameTag(c, Xs, Ys + T * 0.5, T, p.id); } }
    function socketDraw(c, Xs, Ys, T, s, o) { if (gl('socket', c, Xs, Ys, T, s, mod)) return; const id = S.slots[s.i], k = S.charge[s.i]; c.save(); c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(2, T * 0.09); ell(c, Xs, Ys, T * 1.25, T * 1.25); c.stroke(); c.strokeStyle = rgba(PAL.GOLD_HI, 0.5); c.lineWidth = 1.2; ell(c, Xs, Ys, T * 0.95, T * 0.95); c.stroke();
      if (k > 0) { c.strokeStyle = PAL.MINT_HI; c.lineWidth = Math.max(3, T * 0.14); c.beginPath(); c.arc(Xs, Ys, T * 1.42, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); } c.restore(); CATH_STAGES.label(c, String(s.i + 1), Xs - T * 1.3, Ys - T * 1.0, T * 0.22, PAL.GOLD_HI);
      if (tied(o)) label(c, 'TETHERED', Xs, Ys - T * 3.1, T * 0.2, PAL.CORAL_HI);
      if (id && S.pos[id].fly == null) { drawWorld(c, id, Xs, Ys - T * 1.9 + (calm() ? 0 : Math.sin(g.t * 1.3 + s.i) * T * 0.07), T * 0.86, { t: g.t + s.i * 2, glow: S.closed ? 1 : S.st.links.some(l => l.from === s.i && l.ok) ? 0.9 : 0.35 }); nameTag(c, Xs, Ys + T * 0.62, T, id); } else if (!id) glow2(c, Xs, Ys, T * 1.3, PAL.GOLD_HI, o.near && S.carry ? 0.35 : 0.1); }
    /* a world's name; once inspected, what it consumes and what it produces (icons and an arrow) */
    function nameTag(c, x, y, T, id) { const w = Wd(id); label(c, w.name.toUpperCase(), x, y, T * 0.22, WORLD_COL[id]); if (S.known[id]) factArt(c, x, y + T * 0.42, T * 0.36, id); }
    function factArt(c, x, y, s, id) { const w = Wd(id); resArt(c, w.eats, x - s * 1.1, y, s); resArt(c, w.gives, x + s * 1.1, y, s); c.save(); c.strokeStyle = PAL.BONE_HI; c.lineWidth = Math.max(1.3, s * 0.1); c.beginPath(); c.moveTo(x - s * 0.4, y); c.lineTo(x + s * 0.4, y); c.moveTo(x + s * 0.15, y - s * 0.25); c.lineTo(x + s * 0.42, y); c.lineTo(x + s * 0.15, y + s * 0.25); c.stroke(); c.restore(); }
    /* the floor: the circuit's four links along the ring (lit, broken with the missing resource named, or dim), the dais' diagram */
    function linkPts(i, j) { const a0 = sockets[i].a + 0.14, n = (j - i + 4) % 4 || 4, a1 = sockets[i].a + n * Math.PI / 2 - 0.14, P = []; for (let q = 0; q <= 14 * n; q++) { const a = lerp(a0, a1, q / (14 * n)); P.push([C0.x + Math.cos(a) * OR.RS, C0.y + Math.sin(a) * OR.RS, a]); } return P; }
    function ground2d(c, G) { const T = X.Tz(), t = g.t;   // (G: the GPU drew the ring, the arrows, the links and the diagram's plate: only icons and words here)
      // the dim ring the circuit runs along, its clockwise arrows
      if (!G) { c.save(); c.strokeStyle = rgba(PAL.GOLD, 0.35); c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.arc(X.sx(C0.x), X.sy(C0.y), OR.RS * T, 0, TAU); c.stroke();
      for (let i = 0; i < 4; i++) { const a = sockets[i].a + Math.PI / 4, px = X.sx(C0.x + Math.cos(a) * OR.RS), py = X.sy(C0.y + Math.sin(a) * OR.RS); c.save(); c.translate(px, py); c.rotate(a + Math.PI / 2); c.fillStyle = rgba(PAL.GOLD_HI, 0.6); c.beginPath(); c.moveTo(T * 0.4, 0); c.lineTo(-T * 0.2, -T * 0.26); c.lineTo(-T * 0.2, T * 0.26); c.closePath(); c.fill(); c.restore(); } c.restore(); }
      for (const l of S.st.links) { const P = linkPts(l.from, l.to), col = l.ok ? PAL.MINT_HI : PAL.CORAL; if (!G) { c.save(); c.strokeStyle = rgba(col, l.ok ? 0.95 : 0.8); c.lineWidth = Math.max(3, T * (l.ok ? 0.2 : 0.12)); if (!l.ok) c.setLineDash([T * 0.3, T * 0.25]); c.beginPath(); P.forEach((p, q) => (q ? c.lineTo(X.sx(p[0]), X.sy(p[1])) : c.moveTo(X.sx(p[0]), X.sy(p[1])))); c.stroke(); c.restore(); }
        const mid = P[P.length >> 1], mx = X.sx(mid[0]), my = X.sy(mid[1]); if (l.ok) { const u = calm() ? 0.5 : (t * 0.35) % 1, q = P[Math.floor(u * (P.length - 1))]; if (!G) glow2(c, X.sx(q[0]), X.sy(q[1]), T * 0.9, RES_COL[l.res], 0.8); resArt(c, l.res, mx, my, T * 0.6); if (S.lit[l.from] > 0 && !G) glow2(c, mx, my, T * 2, PAL.MINT, 0.5 * S.lit[l.from]); }
        else { if (!G) { c.save(); c.fillStyle = 'rgba(12,8,20,.7)'; c.beginPath(); c.arc(mx, my, T * 0.62, 0, TAU); c.fill(); c.restore(); } resArt(c, l.need, mx, my, T * 0.66, PAL.CORAL_HI); label(c, `NEEDS ${CIRCUIT.RES[l.need].toUpperCase()}`, mx, my - T * 0.85, T * 0.2, PAL.CORAL_HI); } }
      diagram2d(c, X.sx(C0.x), X.sy(C0.y), T, G);
      // the world being carried: its bubble's light on the floor; a world flying home
      if (S.carry && !G) glow2(c, X.sx(me.x), X.sy(me.y), T * 1.5, PAL.MINT, 0.3); gl('orreryLight', X, mod); }
    /* the dais' diagram: the four sockets in their clockwise ring with what stands in each, and every discovered fact */
    function diagram2d(c, cx, cy, T, G) { const R = T * 2.5; if (!G) { c.save(); c.strokeStyle = rgba(PAL.GOLD_HI, 0.7); c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.restore();
      for (let i = 0; i < 4; i++) { const a = sockets[i].a, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R, id = S.slots[i], l = S.st.links.find(q => q.from === i); c.save(); c.fillStyle = id ? WORLD_COL[id] : 'rgba(12,8,20,.85)'; c.strokeStyle = PAL.GOLD_HI; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, T * 0.36, 0, TAU); c.fill(); c.stroke(); c.restore();
        if (l) { const a2 = a + Math.PI / 4; c.save(); c.translate(cx + Math.cos(a2) * R, cy + Math.sin(a2) * R); c.rotate(a2 + Math.PI / 2); c.fillStyle = l.ok ? PAL.MINT_HI : PAL.CORAL; c.beginPath(); c.moveTo(T * 0.3, 0); c.lineTo(-T * 0.16, -T * 0.2); c.lineTo(-T * 0.16, T * 0.2); c.closePath(); c.fill(); c.restore(); } } }
      // the facts, in two columns either side of the dais
      WIDS.forEach((id, k) => { const col = k < 3 ? -1 : 1, row = k % 3, x = cx + col * T * 1.15, y = cy + (row - 1) * T * 0.62 + T * 0.05; if (S.known[id]) { factArt(c, x, y, T * 0.26, id); label(c, Wd(id).name[0], x, y - T * 0.2, T * 0.14, WORLD_COL[id]); } else label(c, '?', x, y + T * 0.08, T * 0.2, rgba(PAL.BONE, 0.5)); }); }
    function over2d(c) { const T = X.Tz(), t = g.t;
      // the carried world in its Resonance bubble; worlds flying home
      for (const id of WIDS) { const p = S.pos[id]; if (p.at === 'carry') { const x = X.sx(me.x), y = X.sy(me.y) - T * 2.1; if (!gl('bubble', c, x, y, T * 1.08, id, t)) { c.save(); c.strokeStyle = rgba(PAL.MINT_HI, 0.85); c.lineWidth = 2; c.beginPath(); c.arc(x, y, T * 1.08, 0, TAU); c.stroke(); c.fillStyle = rgba(PAL.MINT, 0.12); c.fill(); c.restore(); worldArt(c, id, x, y, T * 0.8, { t, glow: 0.7 }); } label(c, Wd(id).name.toUpperCase(), x, y - T * 1.25, T * 0.2, WORLD_COL[id]); }
        else if (p.fly != null && p.fx != null) { const q = plOf(id), u = ss(0, 1, p.fly), x = X.sx(lerp(p.fx, q.x, u)), y = X.sy(lerp(p.fy, q.y - 1.9, u)) - Math.sin(u * Math.PI) * T * 1.5; drawWorld(c, id, x, y, T * 0.8, { t, glow: 0.5 }); } }
      // a demonstration: the resource going in, the world working, the resource coming out
      const D = S.demo; if (D) { const w = Wd(D.id), x = X.sx(D.x), y = X.sy(D.y) - T * 1.9, u = D.t / D.T, a = ss(0, 0.12, u) * (1 - ss(0.88, 1, u)); c.save(); c.globalAlpha = a; const ui = ss(0.05, 0.42, u), uo = ss(0.5, 0.92, u);
        if (ui < 1) resArt(c, w.eats, x - T * (2.4 - 1.6 * ui), y, T * 0.7); if (uo > 0) resArt(c, w.gives, x + T * (0.8 + 1.6 * uo), y, T * 0.7); c.restore(); if (u > 0.35 && u < 0.65) glow2(c, x, y, T * 1.6, WORLD_COL[D.id], 0.5);
        label(c, `${w.name.toUpperCase()}: consumes ${CIRCUIT.RES[w.eats]}, produces ${CIRCUIT.RES[w.gives]}`, x, y - T * 1.5, T * 0.21, PAL.BONE_HI); }
      // the giant Seed opening beyond the new bridge, a many-legged shape behind its petals
      if (S.seedOpen > 0.01) { const x = X.sx(E.x), y = X.sy(E.y - 6.5); if (S.keeper > 0) { c.save(); c.globalAlpha = 0.5 * S.seedOpen; c.strokeStyle = '#06040A'; c.lineWidth = T * 0.3; for (let i = 0; i < 8; i++) { const s2 = i < 4 ? -1 : 1, k = (i % 4) - 1.5, sw = calm() ? 0 : Math.sin(t * 0.7 + i) * T * 0.3; c.beginPath(); c.moveTo(x, y - T); c.quadraticCurveTo(x + s2 * T * (3 + k), y - T * (4 + k) + sw, x + s2 * T * (5.5 + k * 0.8), y + T * (1 + k * 0.7)); c.stroke(); } c.restore(); }
        drawWorld(c, 'seed', x, y, T * 3.2, { t, glow: 0.8, open: S.seedOpen, giant: true, alpha: 0.9 }); } }
    return mod;
  }
  CATH_STAGES.ORRERY = { name: 'The Orrery of Stillborn Worlds', goal: 'Build one self-sustaining circuit of four worlds', how: 'A broad ivory ring round a central dais, inside a hollow black sphere. Six dead worlds hover over plinths on the west and east sides: a cracked ember shell (Cinder), an ocean in a hollow bowl (Tide), a faceted crystal globe (Prism), a sprouting seed (Seed), a toothed ring (Maw), a collapsed golden crown (Crown). Each consumes one resource and produces another (Growth, Heat, Mist, Light): stand by a world and its demonstration plays; every fact you have seen stays on the dais\' diagram. Four orbit sockets on the ring join in one clockwise circuit. Stand in a plinth\'s ring to lift its world into a Resonance bubble, carry it to a socket and stand there to place it (standing at a filled socket swaps; any plinth sends the carried world home; the dais recalls every world). Each world feeds the next one clockwise: a working link lights, a broken one names the resource that is missing. Small loops of two or three worlds light only their own links: the observatory needs four different worlds in one ring, each output the next one\'s input, the last feeding the first. Two leeches and two mouths guard the west side (a leech tethers a plinth or socket: that one cannot be used until the leech is hit off or defeated), a runner, a pilgrim and two mites the east. With the circuit whole and the guards down it closes: two leeches make for opposite sockets and two mites for you. Defeat those four and the bridge forms.',
    cathKeep: [[22.5, 25.5, 5.5], [7.1, 25.5, 5.5], [37.9, 25.5, 5.5], [29.9, 18.1, 3], [29.9, 32.9, 3], [15.1, 32.9, 3], [15.1, 18.1, 3]], layout: OR_LAYOUT, legend: { E: {}, b: {} }, make: makeOrrery };

  /* ======================= CATH_RITUAL: the shared ritual kit (section 3, and Orryg's third phase) ======================= */
  /* a star-outline picture of the ACTIVE pet (a possible future, not a captured pet): its own drawing made a mint outline
     filled with faint stars. pose 0 standing, 1 lying, 2 sitting. -> a canvas (cached per pet, pose and size) or null */
  const ECHO_PICS = new Map();
  /* the star outline from a picture's alpha (a canvas s x s): edge pixels (inside, with an outside pixel within a rim's width) mint white,
     dark ink inside faint mint, the rest a faint fill; a soft mint halo round it; six to eight star points inside joined like a figure */
  function starOutline(A, s, hq, pose) { const a = A.getContext('2d'), id = a.getImageData(0, 0, s, s), D = id.data, n = s * s, IN = new Uint8Array(n);
    for (let i = 0; i < n; i++) IN[i] = D[i * 4 + 3] > 150 ? 1 : 0;
    const rw = Math.max(1, Math.round(hq * 0.022)), out = a.createImageData(s, s), Q = out.data, pts = [];
    const at = (x, y) => (x < 0 || y < 0 || x >= s || y >= s ? 0 : IN[y * s + x]);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = y * s + x; if (!IN[i]) continue; let edge = false;
      for (let r = 1; r <= rw && !edge; r++) edge = !at(x - r, y) || !at(x + r, y) || !at(x, y - r) || !at(x, y + r) || (r === 1 && (!at(x - 1, y - 1) || !at(x + 1, y + 1) || !at(x + 1, y - 1) || !at(x - 1, y + 1)));
      const o = i * 4, L = (D[o] * 0.3 + D[o + 1] * 0.55 + D[o + 2] * 0.15);
      if (edge) { Q[o] = 223; Q[o + 1] = 255; Q[o + 2] = 247; Q[o + 3] = 255; }
      else if (L < 70) { Q[o] = 156; Q[o + 1] = 240; Q[o + 2] = 222; Q[o + 3] = 150; }
      else { Q[o] = 156; Q[o + 1] = 240; Q[o + 2] = 222; Q[o + 3] = 22; if (((x * 7 + y * 13) % 97) === 0 && pts.length < 400) pts.push([x, y]); } }
    const E = document.createElement('canvas'); E.width = E.height = s; E.getContext('2d').putImageData(out, 0, 0);
    const O = document.createElement('canvas'); O.width = O.height = s; const oc = O.getContext('2d');
    oc.save(); oc.shadowColor = 'rgba(156,240,222,0.85)'; oc.shadowBlur = Math.max(3, hq * 0.09); oc.drawImage(E, 0, 0); oc.restore(); oc.drawImage(E, 0, 0);
    // the star points: well inside the figure, spread out, joined in order like a constellation
    let sd = 101 + pose * 17; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pick = [];
    for (let k = 0; k < 60 && pick.length < 7 && pts.length; k++) { const p = pts[Math.floor(R() * pts.length)]; if (pick.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > hq * 0.22)) pick.push(p); }
    pick.sort((p, q) => p[0] - q[0]); oc.strokeStyle = 'rgba(223,255,247,0.38)'; oc.lineWidth = Math.max(0.8, hq * 0.012); oc.beginPath(); pick.forEach((p, i) => (i ? oc.lineTo(p[0], p[1]) : oc.moveTo(p[0], p[1]))); oc.stroke();
    pick.forEach((p, i) => { const r = hq * (0.045 + 0.03 * ((i * 5) % 3) / 2); oc.fillStyle = 'rgba(156,240,222,0.9)'; starPath(oc, p[0], p[1], r * 1.6); oc.fill(); oc.fillStyle = '#FFFFFF'; starPath(oc, p[0], p[1], r * 0.8); oc.fill(); });
    return O; }
  function echoPic(X, h, pose) { if (typeof document === 'undefined' || typeof drawPetFull !== 'function') return null; let m = null; try { const party = X.party ? X.party() : null, cur = X.partyCur ? X.partyCur() : 0; m = party && party[cur]; } catch (e) {} if (!m || !m.p) return null;
    const hq = Math.max(24, Math.round(h / 8) * 8), key = (m.p.id || m.p.name || 'pet') + ':' + (m.p.stage || 0) + ':' + pose + ':' + hq; if (ECHO_PICS.has(key)) return ECHO_PICS.get(key); if (ECHO_PICS.size > 24) ECHO_PICS.clear();
    let out = null; try { const s = Math.ceil(hq * 2.0), mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = s; return cv; }, A = mk(), a = A.getContext('2d'), form = typeof formOf === 'function' ? formOf(m.p) : null, sz = typeof dunPetSize === 'function' ? dunPetSize(m.p, form) : 1;
      drawPetFull(a, s / 2, s * 0.8, hq, { sprites: m.sprites, form, t: 1.3 + pose, unit: hq / 1.02, tile: hq / (1.02 * sz), float: true, el: m.el, z: 0, moving: false, walk: 0, flip: pose === 2, face: 'happy', glow: false,
        pose: { walk: 0, moving: false, t: 1.3, cast: 0, ult: false, wingPh: 0, wingAmp: 8, hopArm: 0, hopFoot: 0, hopArmS: null, yaw: 0 }, sx: pose === 1 ? 1.15 : 1, sy: pose === 1 ? 0.66 : 1, rot: pose === 2 ? -0.06 : 0, aurora: 0, alpha: 1 });
      // a constellation of itself: the picture's alpha edge as a crisp mint rim, its own ink lines as faint mint strokes, a faint fill, star points inside
      let O = null; try { O = starOutline(A, s, hq, pose); } catch (e) { O = null; }
      if (!O) { const Sl = mk(), sl = Sl.getContext('2d'); sl.drawImage(A, 0, 0); sl.globalCompositeOperation = 'source-in'; sl.fillStyle = PAL.MINT_HI; sl.fillRect(0, 0, s, s);
        O = mk(); const oc = O.getContext('2d'), d = Math.max(1.5, hq * 0.03); for (let i = 0; i < 12; i++) { const an = i / 12 * TAU; oc.drawImage(Sl, Math.cos(an) * d, Math.sin(an) * d); }
        oc.globalCompositeOperation = 'destination-out'; oc.globalAlpha = 0.86; oc.drawImage(Sl, 0, 0); }
      out = O; } catch (e) { out = null; }
    ECHO_PICS.set(key, out); return out; }
  /* the echo on the field: the picture when there is one, else a plain four-legged star outline */
  function echoArt(c, X, x, y, T, o) { o = o || {}; const h = T * (o.h || 1.25), a = o.alpha == null ? 1 : o.alpha, t = X.g.t, pic = echoPic(X, h, o.pose || 0); if (a <= 0.01) return; glow2(c, x, y - h * 0.45, h * 1.1, PAL.MINT, 0.3 * a);
    if (pic) { const s = h * 2.0; c.save(); c.globalAlpha = a * (calm() ? 0.92 : 0.84 + 0.1 * Math.sin(t * 2.3)); c.drawImage(pic, x - s / 2, y - s * 0.8, s, s); c.restore(); return; }
    c.save(); c.globalAlpha = a; c.strokeStyle = PAL.MINT_HI; c.lineWidth = Math.max(1.5, T * 0.06); c.lineJoin = 'round'; c.fillStyle = rgba(PAL.MINT, 0.12); ell(c, x, y - h * 0.42, h * 0.42, h * 0.26); c.fill(); c.stroke(); c.beginPath(); c.arc(x + h * 0.4, y - h * 0.72, h * 0.2, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + h * 0.32, y - h * 0.9); c.lineTo(x + h * 0.36, y - h * 1.08); c.lineTo(x + h * 0.46, y - h * 0.9); c.moveTo(x - h * 0.25, y - h * 0.22); c.lineTo(x - h * 0.25, y); c.moveTo(x + h * 0.22, y - h * 0.22); c.lineTo(x + h * 0.22, y); c.moveTo(x - h * 0.4, y - h * 0.5); c.quadraticCurveTo(x - h * 0.7, y - h * 0.8, x - h * 0.55, y - h * 0.95); c.stroke(); c.restore(); }
  const ACT_INFO = { veil: { name: 'VEIL', text: 'blocks the opening discharge' }, catch: { name: 'CATCH', text: 'holds the star the seal releases' }, ground: { name: 'GROUND', text: 'stills the final recoil' } };
  const RECV_NAME = { crown: 'CROWN', root: 'ROOT', eye: 'EYE' }, RECV_ORDER = ['crown', 'root', 'eye'];
  function createRitual(X, H, o) {
    const me = X.me, g = X.g, BEAT = o.beat || CATH_RITUAL.BEAT, LIGHT = o.light || 'light', P = { anchor: o.anchor, lever: o.lever, wheel: o.wheel, source: o.source, gate: o.gate, seal: o.seal, pads: o.pads, recv: o.recv, score: o.score || null, rest: o.rest || { x: o.anchor.x - 2.4, y: o.anchor.y + 1.2 } };
    const S = { terse: !!o.terse /* v484 XO: opt-in (Orryg's fight): words only where the current beat needs them, the rest as icons */, mode: 'idle', beat: 0, bt: 0, plan: (o.plan || []).slice(0, 3), gate: o.gate0 || 'crown', stamps: [0, 0, 0], star: { at: 'source', x: P.source.x, y: P.source.y, k: 0 }, blast: null, fired: false, fireAt: null, fail: null, failT: 0, runs: 0, rehearsals: 0, mites: [], reh: false, done: false, delivered: false, blasted: false,
      locked: !!o.locked, veilK: 0, catchK: 0, groundK: 0, disc: null, beam: null, recoil: null, echo: { x: P.rest.x, y: P.rest.y, pose: 0 }, gateA: 0, said: {}, last: null, res: null, firePos: null };
    const R = { S, P, o, BEAT, objs: [] };
    const dmg = () => (o.dmg != null ? o.dmg : (X.ST ? X.ST().hp : 100) * 0.16);
    const busy = () => S.mode === 'run' || S.mode === 'rehearse' || S.mode === 'fail';
    const beatLen = () => (S.reh ? 2.6 : BEAT), tk = () => (S.reh ? 2.6 / BEAT : 1);
    const hurt = (d) => { if (S.reh) return false; try { return X.hurtPet(d, null, {}) !== false; } catch (e) { return false; } };
    const padOf = act => P.pads[act];
    function setGate(k) { if (RECV_ORDER.indexOf(k) < 0) return false; S.gate = k; return true; }
    function turnGate() { S.gate = RECV_ORDER[(RECV_ORDER.indexOf(S.gate) + 1) % 3]; chime(X, 330 + RECV_ORDER.indexOf(S.gate) * 60, 0.6); X.text(P.wheel.x, P.wheel.y - 2.2, `The gate turns to ${RECV_NAME[S.gate]} (accepts ${CIRCUIT.RES[R_RECV[S.gate]]})`, PAL.GOLD_HI, 14); }
    /* programming: the pads are walked in the order the echo will hold them; using a pad already in the order drops it and what followed */
    function program(act) { if (S.locked || busy() || R_ACTS.indexOf(act) < 0) return false; const i = S.plan.indexOf(act); if (i >= 0) S.plan.length = i; else if (S.plan.length < 3) S.plan.push(act); else return false; chime(X, 392 + S.plan.length * 66, 0.7); return true; }
    function clearPlan() { if (S.locked || busy()) return false; S.plan.length = 0; return true; }
    function reset(mode) { S.mode = mode; S.demoAll = false; if (R.lever) R.lever.prog = 0; S.beat = 0; S.bt = 0; S.stamps = [0, 0, 0]; S.fired = false; S.fireAt = null; S.firePos = null; S.blast = null; S.fail = null; S.delivered = false; S.blasted = false; S.disc = null; S.beam = null; S.recoil = null; S.star = { at: 'source', x: P.source.x, y: P.source.y, k: 0 }; S.said = {}; }
    function canBegin() { if (busy()) return 'The ritual is already playing'; if (S.done) return false; if (S.plan.length < 3) return 'Give the echo all three beats first (stand on each pad in order)'; if (o.canBegin) { const r = o.canBegin(); if (r !== true) return r; } return true; }
    function begin() { const cb = canBegin(); if (cb !== true) return cb; reset('run'); S.reh = false; S.runs++; S.last = null; S.mites = o.mites ? (o.mites(R) || []) : [];
      if (o.label !== false) X.banner('THE RITUAL BEGINS', 'Beat one: the echo holds its first pad. Turn the gate at the wheel; the beam is fired on beat two', PAL.GOLD_HI, 2.8, true, true); sfx(X, 'hum'); return true; }
    function rehearse() { if (busy()) return false; reset('rehearse'); S.reh = true; S.demoAll = !S.plan.length; S.rehearsals++; if (S.demoAll) X.banner('THE REHEARSAL', 'Watch the room\'s three beats: a discharge, a released star, a recoil. Nothing here can hurt', PAL.MINT, 3, true); return true; }
    const demoNote = (beat, p, s) => { S.stamps[beat] = -1; X.text(p.x, p.y - 2.6, s, PAL.CORAL_HI, 15); };
    function recallMites() { for (const m of S.mites) if (!m.dead) { m.dead = true; m.hp = 0; m.cathGone = true; } S.mites = []; }
    function fail(beat, why) { if (S.mode !== 'run' && S.mode !== 'rehearse') return; const res = { ok: false, beat, why, text: R_TEXT[why] }; S.stamps[beat] = -1; S.fail = res; S.res = res; S.last = res; S.failT = S.reh ? 2.4 : 2.8; const wasReh = S.reh; S.mode = 'fail'; S.blast = null; S.star.at = 'source'; S.star.k = 0;
      if (!wasReh) { recallMites(); sfx(X, 'wrong'); }
      X.banner(wasReh ? 'THE REHEARSAL SHOWS A FAULT' : `THE RITUAL FAILS ON BEAT ${beat + 1}`, res.text + (wasReh ? ' (nothing is lost: change the order or the gate)' : '. The star returns to the source; the plan can be changed'), PAL.CORAL_HI, 3.2, true, true);
      if (o.onBeat) o.onBeat(beat, false, wasReh); if (!wasReh && o.onEnd) o.onEnd(false, res); }
    function succeed() { const res = judge(S.plan, S.gate, { fired: true, delivered: true, blasted: false }, LIGHT); S.stamps[2] = 1; S.res = res; S.last = res; if (S.reh) { S.mode = 'idle'; S.reh = false; S.star = { at: 'source', x: P.source.x, y: P.source.y, k: 0 }; X.banner('THE REHEARSAL HOLDS', 'Veil, then Catch, then Ground: this order will carry the star. Lock it at the lever', PAL.MINT, 3, true); if (o.onBeat) o.onBeat(2, true, true); return; }
      S.mode = 'done'; S.done = true; S.blast = null; X.boom(P.anchor.x, P.anchor.y - 0.6, 1.8, PAL.MINT_HI, '#FFFFFF', { n: 22, shake: 4 }); sfx(X, 'fanfare'); if (o.onBeat) o.onBeat(2, true, false); if (o.onEnd) o.onEnd(true, res); }
    function abort() { if (!busy()) return false; recallMites(); reset('idle'); S.reh = false; return true; }
    function stamp(i) { S.stamps[i] = 1; chime(X, [392, 494, 587][i], 1); X.ring(P.anchor.x, P.anchor.y, 0.5, 3.6, 0.5, PAL.GOLD_HI, 0.5); if (o.onBeat) o.onBeat(i, true, S.reh); }
    function fire() { S.fired = true; S.firePos = { x: me.x, y: me.y }; const ok = R_RECV[S.gate] === LIGHT, rv = P.recv[S.gate]; S.beam = { t: 0, ok, pts: [P.source, P.gate, rv].concat(ok ? [P.seal] : []) }; sfx(X, 'zap'); X.shake(2, 0.2);
      if (!S.reh) S.blast = { x: S.firePos.x, y: S.firePos.y, r: 2.6, t: 0, T: (BEAT - S.bt) + 3.0, lit: 0 }; }
    /* ---- one frame ---- */
    function update(dt) { for (const s of R.objs) if (s.isStation) stationTick(X, s, dt); echoObj.x = S.echo.x; echoObj.y = S.echo.y + 0.05; starObj.x = S.star.x; starObj.y = S.star.y + (S.star.at === 'carried' ? 2.0 : 0.6);
      // the gate's prism turns toward its receiver; the echo walks to its pad
      { const rv = P.recv[S.gate], want = Math.atan2(rv.y - P.gate.y, rv.x - P.gate.x); let d = want - S.gateA; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; S.gateA += d * Math.min(1, dt * 8); }
      { const run = S.mode === 'run' || S.mode === 'rehearse', act = run ? S.plan[S.beat] : null, p = act ? padOf(act) : S.plan.length && !busy() ? padOf(S.plan[0]) : P.rest, E = S.echo; E.x += (p.x - E.x) * Math.min(1, dt * 5); E.y += (p.y - E.y) * Math.min(1, dt * 5); E.act = act; E.on = !!act && Math.hypot(p.x - E.x, p.y - E.y) < 0.4;
        S.veilK += ((run && act === 'veil' ? 1 : 0) - S.veilK) * Math.min(1, dt * 6); S.catchK += ((run && act === 'catch' ? 1 : 0) - S.catchK) * Math.min(1, dt * 6); S.groundK += ((run && act === 'ground' ? 1 : 0) - S.groundK) * Math.min(1, dt * 6); }
      if (S.beam) { S.beam.t += dt; if (S.beam.t > 1.4) S.beam = null; }
      if (S.mode === 'fail') { S.failT -= dt; if (S.failT <= 0) { reset('idle'); S.reh = false; } return; }
      if (S.mode !== 'run' && S.mode !== 'rehearse') return;
      S.bt += dt; const BL = beatLen(), k = tk(), bt = S.bt / k;   // (bt: this beat's clock in real ritual seconds, 0..BEAT)
      if (S.beat === 0) {
        // the opening discharge: a lane from the cracked seal across the court, shown from the first moment, resolving 3 s in
        if (!S.disc) S.disc = { t: 0, T: 3.0, fired: false, blocked: S.plan[0] === 'veil' };
        S.disc.t = bt; if (!S.disc.fired && bt >= 3.0) { S.disc.fired = true; S.disc.flash = 0.6; X.shake(3, 0.3); sfx(X, 'boom');
          if (!S.disc.blocked && S.demoAll) demoNote(0, P.pads.veil, 'Only VEIL blocks the discharge');
          else if (!S.disc.blocked) { const a = Math.atan2(P.anchor.y - P.seal.y, P.anchor.x - P.seal.x), dx = me.x - P.seal.x, dy = me.y - P.seal.y, al = dx * Math.cos(a) + dy * Math.sin(a), ac = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (al > 0 && al < R.discLen && ac < R.discW / 2) hurt(dmg()); fail(0, 'unveiled'); return; }
          else X.text(P.pads.veil.x, P.pads.veil.y - 2.4, 'VEILED', PAL.MINT_HI, 16); }
        if (S.disc.flash > 0) S.disc.flash -= dt;
        if (S.reh && bt >= 0.5 && !S.said.b1) { S.said.b1 = true; X.text(P.seal.x, P.seal.y + 2.4, 'Beat one: the seal discharges', PAL.BONE_HI, 13); }
        if (S.bt >= BL) { if (S.stamps[0] === 0) stamp(0); S.beat = 1; S.bt = 0; S.disc = null; if (!S.reh && o.label !== false) X.banner('BEAT TWO', `Fire the beam at the lever (stand still two seconds). The gate points at ${RECV_NAME[S.gate]}`, PAL.GOLD_HI, 2.4, true); } }
      else if (S.beat === 1) {
        if (S.demoAll) { if (S.star.at === 'source' && bt >= 1.2) { S.star = { at: 'seal', x: P.seal.x, y: P.seal.y, k: 0 }; X.boom(P.seal.x, P.seal.y, 1.2, PAL.MINT_HI, PAL.GOLD_HI, { n: 14, shake: 2 }); X.text(P.seal.x, P.seal.y + 2.4, 'Beat two: the beam makes the seal release a star', PAL.BONE_HI, 13); } }
        else if (S.reh && !S.fired && bt >= 1.2) fire();
        if (S.fired && S.star.at === 'source' && S.beam && S.beam.t > 0.45) { if (!S.beam.ok) { X.text(P.recv[S.gate].x, P.recv[S.gate].y - 2.6, `${RECV_NAME[S.gate]} accepts ${CIRCUIT.RES[R_RECV[S.gate]]}, not ${CIRCUIT.RES[LIGHT]}`, PAL.CORAL_HI, 15); fail(1, 'refused'); return; }
          S.star = { at: 'seal', x: P.seal.x, y: P.seal.y, k: 0 }; X.boom(P.seal.x, P.seal.y, 1.2, PAL.MINT_HI, PAL.GOLD_HI, { n: 14, shake: 2 }); chime(X, 659, 1); }
        if (S.star.at === 'seal') { S.star.k += dt * 1.5; const c0 = P.pads.catch, u = ss(0, 1, S.star.k); S.star.x = lerp(P.seal.x, c0.x, u); S.star.y = lerp(P.seal.y, c0.y, u);
          if (S.star.k >= 1) { if (S.plan[1] === 'catch') { S.star.at = 'caught'; X.text(c0.x, c0.y - 2.4, 'CAUGHT', PAL.MINT_HI, 16); chime(X, 784, 0.8); } else if (S.demoAll) { S.star.at = 'lost'; demoNote(1, c0, 'Only CATCH holds the star'); } else { fail(1, 'uncaught'); return; } } }
        if (S.bt >= BL && S.demoAll) { S.beat = 2; S.bt = 0; S.star = { at: 'anchor', x: P.anchor.x, y: P.anchor.y - 1, k: 0 }; S.delivered = true; S.dT = 0; S.recoil = { t: 0, T: 3.2, r: 4.2 }; return; }
        if (S.bt >= BL) { if (!S.fired) { fail(1, 'nofire'); return; } if (S.star.at !== 'caught') { S.bt = BL; return; } stamp(1); S.beat = 2; S.bt = 0; S.star.at = 'carried'; S.star.k = 0;
          if (!S.reh && o.label !== false) X.banner('BEAT THREE', 'Carry the star to the central anchor. A delayed blast lands where you fired: walk away from it', PAL.GOLD_HI, 2.6, true); } }
      else if (S.beat === 2) {
        const tgt = S.reh ? { x: lerp(P.pads.catch.x, P.anchor.x, ss(0.1, 0.6, S.bt / BL)), y: lerp(P.pads.catch.y, P.anchor.y, ss(0.1, 0.6, S.bt / BL)) - 1.2 } : { x: me.x, y: me.y - 1.9 };
        if (S.star.at === 'carried') { S.star.k = Math.min(1, S.star.k + dt * 2.2); S.star.x += (tgt.x - S.star.x) * Math.min(1, dt * (4 + 8 * S.star.k)); S.star.y += (tgt.y - S.star.y) * Math.min(1, dt * (4 + 8 * S.star.k));
          const near = S.reh ? S.bt / BL > 0.6 : S.star.k >= 0.5 && Math.hypot(me.x - P.anchor.x, me.y - P.anchor.y) < R.anchorR;
          if (near) { S.star.at = 'anchor'; S.star.x = P.anchor.x; S.star.y = P.anchor.y - 1; S.delivered = true; S.dT = 0; chime(X, 880, 1); X.ring(P.anchor.x, P.anchor.y, 0.3, 2.4, 0.4, PAL.MINT_HI, 0.6);
            if (S.plan[2] !== 'ground') S.recoil = { t: 0, T: 1.2, r: 4.2 }; } }
        if (S.star.at === 'anchor') { S.dT += dt; if (S.recoil) { S.recoil.t += dt / k; if (S.recoil.t >= S.recoil.T) { X.shake(4, 0.4); sfx(X, 'boom'); if (S.demoAll) { demoNote(2, P.pads.ground, 'Only GROUND stills the recoil'); S.demoAll = false; S.reh = false; S.mode = 'idle'; S.recoil = null; S.star = { at: 'source', x: P.source.x, y: P.source.y, k: 0 }; X.banner('THE ORDER MATTERS', 'A discharge, then the star, then its recoil. Give the echo one action for each beat: stand on the pads in that order', PAL.GOLD_HI, 4, true, true); return; } if (Math.hypot(me.x - P.anchor.x, me.y - P.anchor.y) < S.recoil.r) hurt(dmg()); fail(2, 'recoil'); return; } } else if (S.dT > 0.5) { succeed(); return; } }
        if (S.bt >= BL && !S.delivered) { fail(2, 'late'); return; } }
      // the delayed blast: marked at the firing position from the shot on; it lands three seconds into beat three
      if (S.blast) { const B = S.blast; B.t += dt; if (B.t >= B.T && !B.done) { B.done = true; B.flash = 0.5; X.shake(5, 0.4); sfx(X, 'boom'); X.ring(B.x, B.y, 0.4, B.r + 0.6, 0.35, PAL.HARM, 0.6);
          if (Math.hypot(me.x - B.x, me.y - B.y) < B.r + (me.r || 0.3) * 0.5) { const struck = hurt(dmg() * 1.25); if (S.star.at === 'carried' && struck) { S.blasted = true; fail(2, 'blasted'); return; } } }
        if (B.done) { B.flash -= dt; if (B.flash <= 0) S.blast = null; } } }
    const RH = [1.6, 1.5, 1.75, 2.2]; R.RH = RH; R.anchorR = o.anchorR || 1.35; R.discW = o.discW || 5; R.discLen = Math.hypot(P.anchor.x - P.seal.x, P.anchor.y - P.seal.y) + 3.5;
    /* ---- the objects ---- */
    const idleUse = () => !busy() && !S.done;
    const lever = station(H, { x: P.lever.x, y: P.lever.y, kind: 'ritlever', r: 0.8, h: 2.3, hold: 0.75, once: true, pause: false, settle: 0.4,
      can: s => { const run = S.mode === 'run'; s.hold = run ? 2 : 0.75; s.pause = run; if (S.done) return false; if (run) { s.left = true; if (S.beat === 1 && !S.fired) return true; s.prog = 0; return false; } if (S.mode !== 'idle' || o.auto) return false; const cb = canBegin(); return cb === true ? true : cb; },
      act: () => { if (S.mode === 'run') fire(); else begin(); },
      label: () => S.done ? '' : S.mode === 'run' ? (S.beat === 1 && !S.fired ? 'FIRE THE BEAM: HOLD STILL' : S.beat === 0 ? 'THE BEAM FIRES ON BEAT TWO' : '') : o.auto || S.mode !== 'idle' ? '' : 'LOCK THE ORDER AND BEGIN', draw(c, Xs, Ys, T, s) { leverArt(c, Xs, Ys, T, s); } });
    R.lever = lever; R.objs.push(lever);
    const wheel = station(H, { x: P.wheel.x, y: P.wheel.y, kind: 'ritwheel', r: 0.7, h: 2.2, settle: 0.7, can: () => (S.done || S.mode === 'rehearse' || S.mode === 'fail' || (S.mode === 'run' && (S.beat > 1 || S.fired)) ? false : true), act: turnGate,
      label: () => (S.done ? '' : `GATE: ${RECV_NAME[S.gate]} · HOLD TO TURN`), draw(c, Xs, Ys, T, s) { if (gl('ritWheel', c, Xs, Ys, T, s, R)) return; plinthArt(c, Xs, Ys, T, { w: 0.8, h: 0.6, icon: 'turn', col: PAL.GOLD_HI, lit: s.near ? 0.7 : 0.2, is: 0.55 }); icon(c, S.gate, Xs, Ys + T * 0.45, T * 0.4, PAL.GOLD_HI); } });
    R.wheel = wheel; R.objs.push(wheel);
    R.pads = {}; if (!S.locked) for (const act of R_ACTS) { const p = padOf(act); R.pads[act] = station(H, { x: p.x, y: p.y, kind: 'ritpad', act, r: 1.0, h: 2.6, once: true, can: () => (busy() || S.done ? false : true), act: () => { program(act); }, label: () => (busy() || S.done ? '' : S.plan.indexOf(act) >= 0 ? `${ACT_INFO[act].name}: BEAT ${S.plan.indexOf(act) + 1} · HOLD TO REMOVE` : S.plan.length < 3 ? `${ACT_INFO[act].name}: HOLD TO GIVE IT BEAT ${S.plan.length + 1}` : ACT_INFO[act].name), draw() {} }); R.objs.push(R.pads[act]); }
    if (P.score) { R.score = station(H, { x: P.score.x, y: P.score.y, kind: 'ritscore', r: 0.75, h: 2.3, once: true, can: () => { if (busy() || S.done) return false; if (o.canRehearse) { const r = o.canRehearse(); if (r !== true) return r; } return true; }, act: () => { rehearse(); if (o.onRehearse) o.onRehearse(R); }, label: () => (busy() || S.done ? '' : 'REHEARSE THIS ORDER (SAFE)'), draw(c, Xs, Ys, T, s) { if (gl('ritScore', c, Xs, Ys, T, s, R)) return; plinthArt(c, Xs, Ys, T, { w: 0.9, h: 0.75, icon: 'star', col: PAL.MINT_HI, lit: s.near ? 0.7 : 0.25, is: 0.5 }); } }); R.objs.push(R.score); }
    for (const k of RECV_ORDER) { const p = P.recv[k]; R.objs.push(H.obj({ x: p.x, y: p.y + 0.3, kind: 'ritrecv', rk: k, r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { recvArt(c, Xs, Ys, T, k); } })); }
    R.objs.push(H.obj({ x: P.source.x, y: P.source.y + 0.3, kind: 'ritsource', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { sourceArt(c, Xs, Ys, T); } }));
    R.objs.push(H.obj({ x: P.gate.x, y: P.gate.y + 0.3, kind: 'ritgate', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { gateArt(c, Xs, Ys, T); } }));
    if (o.sealObj !== false) R.objs.push(H.obj({ x: P.seal.x, y: P.seal.y + 0.6, kind: 'ritseal', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { sealArt(c, Xs, Ys, T); } }));
    const echoObj = H.obj({ x: S.echo.x, y: S.echo.y + 0.05, kind: 'ritecho', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { if (gl('ritEcho', c, Xs, Ys, T, X, R)) return; echoArt(c, X, Xs, Ys, T, { pose: S.echo.act === 'catch' ? 2 : 0, alpha: S.done ? 0.5 : 1 }); if (S.echo.act && S.echo.on) label(c, ACT_INFO[S.echo.act].name, Xs, Ys - T * 1.9, T * 0.22, PAL.MINT_HI); } }); R.objs.push(echoObj);
    const starObj = H.obj({ x: S.star.x, y: S.star.y, kind: 'ritstar', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { if (S.star.at === 'source' || S.star.at === 'lost') return; const sx = X.sx(S.star.x), sy = X.sy(S.star.y) - (S.star.at === 'carried' ? 0 : T * 0.6); if (gl('ritStar', c, sx, sy, T, X, R)) return; starArt(c, sx, sy, T * 0.5, g.t); } }); R.objs.push(starObj);
    /* ======== the plain 2D drawing ======== */
    function starArt(c, x, y, r, t) { glow2(c, x, y, r * 3.2, PAL.MINT_HI, 0.55); c.save(); c.fillStyle = '#FFFFFF'; c.translate(x, y); if (!calm()) c.rotate(Math.sin(t * 2) * 0.2); starPath(c, 0, 0, r * 1.5); c.fill(); c.fillStyle = PAL.GOLD_HI; starPath(c, 0, 0, r * 0.7); c.fill(); c.restore(); }
    function leverArt(c, Xs, Ys, T, s) { if (gl('ritLever', c, Xs, Ys, T, s, R)) return; const live = S.mode === 'run' && S.beat === 1 && !S.fired, k = live ? s.prog / s.hold : 0, a = -Math.PI / 2 - 0.7 + 1.4 * (S.fired ? 1 : k); c.save(); c.fillStyle = 'rgba(4,2,10,.4)'; ell(c, Xs, Ys, T * 0.55, T * 0.2); c.fill();
      c.fillStyle = PAL.BONE; c.strokeStyle = PAL.INK; c.lineWidth = Math.max(1.2, T * 0.05); c.fillRect(Xs - T * 0.3, Ys - T * 0.85, T * 0.6, T * 0.85); c.strokeRect(Xs - T * 0.3, Ys - T * 0.85, T * 0.6, T * 0.85); c.fillStyle = PAL.GOLD; c.fillRect(Xs - T * 0.3, Ys - T * 0.6, T * 0.6, T * 0.08);
      const px = Xs, py = Ys - T * 0.8; c.strokeStyle = PAL.INK; c.lineWidth = Math.max(3, T * 0.14); c.lineCap = 'round'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * T * 0.8, py + Math.sin(a) * T * 0.8); c.stroke(); c.strokeStyle = PAL.GOLD_HI; c.lineWidth = Math.max(1.5, T * 0.07); c.stroke(); c.fillStyle = live ? PAL.MINT_HI : PAL.GOLD_HI; c.beginPath(); c.arc(px + Math.cos(a) * T * 0.8, py + Math.sin(a) * T * 0.8, Math.max(3, T * 0.14), 0, TAU); c.fill(); c.restore();
      if (live) { glow2(c, Xs, Ys - T * 0.5, T * 1.6, PAL.MINT, 0.35 + 0.3 * k); c.save(); c.strokeStyle = PAL.MINT_HI; c.lineWidth = Math.max(3, T * 0.12); c.beginPath(); c.arc(Xs, Ys - T * 1.7, T * 0.34, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); c.restore(); } }
    function recvArt(c, Xs, Ys, T, k) { if (gl('ritRecv', c, Xs, Ys, T, k, R)) return; const on = S.gate === k, hit = S.beam && S.beam.t > 0.3 && on, acc = R_RECV[k]; c.save(); c.fillStyle = 'rgba(4,2,10,.4)'; ell(c, Xs, Ys, T * 0.8, T * 0.26); c.fill(); c.fillStyle = PAL.BONE; c.strokeStyle = PAL.INK; c.lineWidth = Math.max(1.2, T * 0.05); c.fillRect(Xs - T * 0.22, Ys - T * 1.0, T * 0.44, T * 1.0); c.strokeRect(Xs - T * 0.22, Ys - T * 1.0, T * 0.44, T * 1.0);
      c.strokeStyle = on ? PAL.GOLD_HI : PAL.GOLD; c.lineWidth = Math.max(3, T * 0.16); c.beginPath(); c.arc(Xs, Ys - T * 1.75, T * 0.75, 0, TAU); c.stroke(); c.fillStyle = '#0E0A16'; c.fill(); c.restore(); icon(c, k, Xs, Ys - T * 1.75, T * 0.9, on ? PAL.GOLD_HI : PAL.BONE); if (hit) glow2(c, Xs, Ys - T * 1.75, T * 2, S.beam.ok ? PAL.MINT_HI : PAL.CORAL, 0.7);
      if (S.terse) { resArt(c, acc, Xs + T * 0.95, Ys + T * 0.1, T * 0.42); if (on && !S.done && !(S.mode === 'run' && S.beat > 0)) label(c, `${RECV_NAME[k]} · ${CIRCUIT.RES[acc].toUpperCase()}`, Xs, Ys + T * 0.55, T * 0.22, PAL.GOLD_HI); return; }   /* v484 XO: terse: only the receiver the gate points at is named, while the gate is set */
      label(c, `${RECV_NAME[k]} ACCEPTS`, Xs - T * 0.3, Ys + T * 0.5, T * 0.2, on ? PAL.GOLD_HI : PAL.BONE); resArt(c, acc, Xs + T * 1.25, Ys + T * 0.42, T * 0.42); label(c, CIRCUIT.RES[acc].toUpperCase(), Xs, Ys + T * 0.85, T * 0.18, RES_COL[acc]); }
    function sourceArt(c, Xs, Ys, T) { if (gl('ritSource', c, Xs, Ys, T, X, R)) return; c.save(); c.fillStyle = 'rgba(4,2,10,.4)'; ell(c, Xs, Ys, T * 0.9, T * 0.3); c.fill(); c.fillStyle = PAL.PLUM_HI; c.strokeStyle = PAL.GOLD; c.lineWidth = 2; c.beginPath(); c.moveTo(Xs - T * 0.7, Ys); c.lineTo(Xs - T * 0.45, Ys - T * 1.5); c.lineTo(Xs + T * 0.45, Ys - T * 1.5); c.lineTo(Xs + T * 0.7, Ys); c.closePath(); c.fill(); c.stroke(); c.restore();
      glow2(c, Xs, Ys - T * 1.7, T * 1.3, RES_COL[LIGHT], 0.5); resArt(c, LIGHT, Xs, Ys - T * 1.7, T * 0.8); if (S.star.at === 'source' && !S.done) starArt(c, Xs, Ys - T * 0.75, T * 0.3, g.t); if (!S.terse) label(c, `THE BEAM: ${CIRCUIT.RES[LIGHT].toUpperCase()}`, Xs, Ys + T * 0.5, T * 0.2, RES_COL[LIGHT]); }   /* v484 XO: terse: its Light icon says it */
    function gateArt(c, Xs, Ys, T) { if (gl('ritGate', c, Xs, Ys, T, X, R)) return; c.save(); c.fillStyle = 'rgba(4,2,10,.4)'; ell(c, Xs, Ys, T * 0.6, T * 0.2); c.fill(); c.fillStyle = PAL.BONE; c.strokeStyle = PAL.INK; c.lineWidth = Math.max(1.2, T * 0.05); c.fillRect(Xs - T * 0.14, Ys - T * 1.2, T * 0.28, T * 1.2); c.strokeRect(Xs - T * 0.14, Ys - T * 1.2, T * 0.28, T * 1.2);
      c.translate(Xs, Ys - T * 1.5); c.rotate(S.gateA); c.fillStyle = rgba(PAL.MINT, 0.5); c.strokeStyle = PAL.GOLD_HI; c.lineWidth = 2; c.beginPath(); c.moveTo(T * 0.7, 0); c.lineTo(-T * 0.35, -T * 0.42); c.lineTo(-T * 0.35, T * 0.42); c.closePath(); c.fill(); c.stroke(); c.restore(); if (!S.terse) label(c, 'THE GATE', Xs, Ys + T * 0.45, T * 0.18, PAL.BONE); }   /* v484 XO: terse */
    function sealArt(c, Xs, Ys, T) { if (gl('ritSeal', c, Xs, Ys, T, X, R)) return; const open = S.done, r = T * 1.9, cy = Ys - T * 2.2; c.save(); c.fillStyle = open ? '#05030A' : PAL.PLUM_HI; c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(3, T * 0.16); c.beginPath(); c.arc(Xs, cy, r, 0, TAU); c.fill(); c.stroke();
      c.strokeStyle = open ? PAL.MINT_HI : PAL.GOLD_HI; c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.moveTo(Xs - r * 0.2, cy - r * 0.9); c.lineTo(Xs + r * 0.1, cy - r * 0.3); c.lineTo(Xs - r * 0.15, cy + r * 0.1); c.lineTo(Xs + r * 0.2, cy + r * 0.85); c.moveTo(Xs + r * 0.1, cy - r * 0.3); c.lineTo(Xs + r * 0.6, cy - r * 0.45); c.moveTo(Xs - r * 0.15, cy + r * 0.1); c.lineTo(Xs - r * 0.7, cy + r * 0.3); c.stroke(); c.restore();
      if (S.disc && !S.disc.fired) glow2(c, Xs, cy, r * (1.2 + 0.8 * S.disc.t / S.disc.T), PAL.HARM, 0.3 + 0.4 * S.disc.t / S.disc.T); if (open) glow2(c, Xs, cy, r * 1.6, PAL.MINT, 0.5); if (!S.terse) label(c, open ? 'THE SEAL IS OPEN' : 'THE CRACKED SEAL', Xs, Ys + T * 0.5, T * 0.2, open ? PAL.MINT_HI : PAL.BONE); }   /* v484 XO: terse */
    /* a soft, feathered area tell in the harm glow: a disc's fill, its true edge, a band closing in as it nears (no number, no red disc) */
    function discTell(c, x, y, r, k, col) { const g2 = c.createRadialGradient(x, y, r * 0.2, x, y, r); g2.addColorStop(0, rgba(col, 0.05 + 0.1 * k)); g2.addColorStop(0.82, rgba(col, 0.1 + 0.16 * k)); g2.addColorStop(0.97, rgba(col, 0.5 + 0.3 * k)); g2.addColorStop(1, rgba(col, 0)); c.save(); c.fillStyle = g2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = rgba('#FFE7C2', 0.75); c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * (1 - 0.85 * k), 0, TAU); c.stroke(); c.restore(); }
    function drawGround(c) { const G = gl('ritGround', c, X, R); const T = X.Tz(), t = g.t, sp = p => [X.sx(p.x), X.sy(p.y)], [ax, ay] = sp(P.anchor), run = S.mode === 'run' || S.mode === 'rehearse';
      // the anchor and the floor score round it: three arcs, one a beat, each with its action; the running beat fills; stamped gold, failed coral
      if (!G) { c.save(); c.strokeStyle = PAL.MINT; c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.arc(ax, ay, R.anchorR * T, 0, TAU); c.stroke(); c.restore(); glow2(c, ax, ay, T * 2.2, PAL.MINT, 0.22 + (S.star.at === 'carried' ? 0.25 : 0)); } icon(c, 'anchor', ax, ay, T * 1.1, rgba(PAL.MINT_HI, 0.8));
      for (let i = 0; i < 3; i++) { const a0 = -Math.PI / 2 + i * TAU / 3 + 0.08, a1 = a0 + TAU / 3 - 0.16, r0 = T * 2.5, r1 = T * 3.7, st2 = S.stamps[i], cur = run && S.beat === i, act = S.plan[i]; if (!G) { c.save(); c.beginPath(); c.arc(ax, ay, r1, a0, a1); c.arc(ax, ay, r0, a1, a0, true); c.closePath(); c.fillStyle = st2 > 0 ? rgba(PAL.GOLD, 0.7) : st2 < 0 ? rgba(PAL.CORAL, 0.55) : 'rgba(14,10,22,.72)'; c.fill(); c.strokeStyle = cur ? PAL.MINT_HI : PAL.GOLD; c.lineWidth = cur ? 3 : 1.5; c.stroke();
        if (cur) { const u = clamp(S.bt / beatLen(), 0, 1); c.beginPath(); c.arc(ax, ay, r1, a0, a0 + (a1 - a0) * u); c.arc(ax, ay, r0, a0 + (a1 - a0) * u, a0, true); c.closePath(); c.fillStyle = rgba(PAL.MINT, 0.45); c.fill(); } c.restore(); }
        const am = (a0 + a1) / 2, mx = ax + Math.cos(am) * (r0 + r1) / 2, my = ay + Math.sin(am) * (r0 + r1) / 2; if (act) icon(c, act, mx, my, T * 0.7, st2 > 0 ? PAL.PLUM : PAL.BONE_HI); else label(c, '?', mx, my + T * 0.1, T * 0.3, rgba(PAL.BONE, 0.6));
        const CA = CREF(); if (CA && CA.badge) CA.badge(c, ax + Math.cos(a0 + 0.2) * (r1 + T * 0.35), ay + Math.sin(a0 + 0.2) * (r1 + T * 0.35), T * 0.5, i + 1, PAL.GOLD_HI); else label(c, String(i + 1), ax + Math.cos(a0 + 0.2) * (r1 + T * 0.35), ay + Math.sin(a0 + 0.2) * (r1 + T * 0.35) + T * 0.1, T * 0.26, PAL.GOLD_HI);
        if (st2 > 0) { c.save(); c.fillStyle = PAL.GOLD_HI; starPath(c, mx + T * 0.5, my - T * 0.4, T * 0.22); c.fill(); c.restore(); } }
      // the three echo pads with their cards
      for (const act of R_ACTS) { const p = padOf(act), [px, py] = sp(p), n = S.plan.indexOf(act), hold = run && S.plan[S.beat] === act; if (!G) { c.save(); c.fillStyle = hold ? rgba(PAL.MINT, 0.3) : 'rgba(14,10,22,.6)'; c.strokeStyle = hold ? PAL.MINT_HI : n >= 0 ? PAL.GOLD_HI : PAL.GOLD_D; c.lineWidth = Math.max(2, T * 0.09); c.beginPath(); c.arc(px, py, T * 1.15, 0, TAU); c.fill(); c.stroke(); c.setLineDash([T * 0.16, T * 0.14]); c.strokeStyle = rgba(PAL.MINT, 0.5); c.lineWidth = 1.2; c.beginPath(); c.arc(px, py, T * 1.45, 0, TAU); c.stroke(); c.restore(); }
        icon(c, act, px, py, T * 1.0, hold ? PAL.MINT_HI : PAL.BONE_HI); if (!S.terse) { label(c, ACT_INFO[act].name, px, py + T * 1.9, T * 0.24, PAL.BONE_HI); label(c, ACT_INFO[act].text, px, py + T * 2.25, T * 0.16, PAL.BONE); }   /* v484 XO: terse: the pads are icons (the echo names its action) */ if (n >= 0) { const CA = CREF(); if (CA && CA.badge) CA.badge(c, px + T * 1.2, py - T * 1.0, T * 0.55, n + 1, PAL.GOLD_HI); else label(c, String(n + 1), px + T * 1.2, py - T * 0.9, T * 0.3, PAL.GOLD_HI); } }
      // the whole beam route, shown before the shot: source -> gate -> the receiver the gate points at -> the cracked seal
      if (!G) { const pts = [P.source, P.gate, P.recv[S.gate], P.seal].map((p, i) => [X.sx(p.x), X.sy(p.y) - T * RH[i]]); c.save(); c.setLineDash([T * 0.3, T * 0.22]); c.lineDashOffset = calm() ? 0 : -t * T * 0.8; c.lineWidth = Math.max(1.5, T * 0.07);
        c.strokeStyle = rgba(RES_COL[LIGHT], 0.62); c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]); c.lineTo(pts[2][0], pts[2][1]); c.stroke(); c.strokeStyle = rgba(RES_COL[LIGHT], 0.26); c.beginPath(); c.moveTo(pts[2][0], pts[2][1]); c.lineTo(pts[3][0], pts[3][1]); c.stroke(); c.restore();
        for (const p of pts) glow2(c, p[0], p[1], T * 0.5, RES_COL[LIGHT], 0.35); }
      const GP = gl('ritLight', X, R, c);   /* (the beam, the tells and the pads' effects are the GPU's light when it runs: left out here then) */
      if (!GP) {
      if (S.beam) { const B = S.beam, pts = B.pts.map((p, i) => [X.sx(p.x), X.sy(p.y) - T * RH[i]]), a = clamp(1.4 - B.t, 0, 1), n = Math.min(pts.length - 1, Math.floor(B.t / 0.15) + 1); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n; i++) c.lineTo(pts[i][0], pts[i][1]);
        c.strokeStyle = rgba(RES_COL[LIGHT], a * 0.55); c.lineWidth = Math.max(6, T * 0.42); c.stroke(); c.strokeStyle = rgba('#FFFFFF', a); c.lineWidth = Math.max(2.5, T * 0.16); c.stroke(); c.restore(); }
      // the opening discharge's lane (from the seal toward the anchor); with the veil up it stops at the veil's pad
      if (S.disc) { const D = S.disc, a = Math.atan2(P.anchor.y - P.seal.y, P.anchor.x - P.seal.x), k = clamp(D.t / D.T, 0, 1), len = (D.blocked ? Math.hypot(P.pads.veil.x - P.seal.x, P.pads.veil.y - P.seal.y) : R.discLen) * T, [sx0, sy0] = sp(P.seal); c.save(); c.translate(sx0, sy0); c.rotate(a); const w = R.discW * T, g2 = c.createLinearGradient(0, -w / 2, 0, w / 2), col = D.fired ? '#FFFFFF' : PAL.HARM, al = D.fired ? Math.max(0, D.flash || 0) : 0.1 + 0.22 * k; g2.addColorStop(0, rgba(col, 0)); g2.addColorStop(0.12, rgba(col, al * 1.6)); g2.addColorStop(0.5, rgba(col, al)); g2.addColorStop(0.88, rgba(col, al * 1.6)); g2.addColorStop(1, rgba(col, 0)); c.fillStyle = g2; c.fillRect(0, -w / 2, len, w);
        if (!D.fired) { c.fillStyle = rgba('#FFE7C2', 0.5); c.fillRect(len * k - 3, -w / 2 + 4, 4, w - 8); } c.restore(); }
      if (S.veilK > 0.02) { const [vx, vy] = sp(P.pads.veil), w = R.discW * T * 1.25; c.save(); c.globalAlpha = S.veilK; for (let i = 0; i < 9; i++) { const px = vx - w / 2 + (i + 0.5) / 9 * w, sw = calm() ? 0 : Math.sin(t * 2 + i) * T * 0.08; const g2 = c.createLinearGradient(0, vy - T * 3.4, 0, vy - T * 1.2); g2.addColorStop(0, rgba(PAL.MINT_HI, 0)); g2.addColorStop(0.3, rgba(PAL.MINT_HI, 0.55)); g2.addColorStop(1, rgba(PAL.MINT, 0.15)); c.fillStyle = g2; c.fillRect(px - w / 20 + sw, vy - T * 3.4, w / 10, T * 2.2); } c.restore(); }
      if (S.catchK > 0.02) { const [qx, qy] = sp(P.pads.catch); c.save(); c.globalAlpha = S.catchK; c.strokeStyle = PAL.MINT_HI; c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.arc(qx, qy - T * 2.0, T * 1.0, 0.2, Math.PI - 0.2); c.stroke(); c.restore(); if (S.star.at === 'caught') starArt(c, qx, qy - T * 2.2, T * 0.5, t); }
      if (S.groundK > 0.02) { const [gx, gy] = sp(P.pads.ground); c.save(); c.globalAlpha = S.groundK * 0.8; c.strokeStyle = PAL.MINT; c.lineWidth = Math.max(1.5, T * 0.07); c.setLineDash([T * 0.2, T * 0.16]); c.beginPath(); c.moveTo(gx, gy); c.lineTo(ax, ay); c.stroke(); c.setLineDash([]); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(gx, gy, T * (1.5 + i * 0.35), 0, TAU); c.stroke(); } c.restore(); }
      if (S.recoil) { const k = clamp(S.recoil.t / S.recoil.T, 0, 1); discTell(c, ax, ay, S.recoil.r * T, k, PAL.HARM); label(c, 'THE RECOIL: NOTHING GROUNDS IT', ax, ay - S.recoil.r * T - T * 0.2, T * 0.22, PAL.CORAL_HI); }
      if (S.blast) { const B = S.blast, [bx, by] = sp(B), k = clamp(B.t / B.T, 0, 1); if (!B.done) { discTell(c, bx, by, B.r * T, k, PAL.HARM); label(c, 'DELAYED BLAST', bx, by - B.r * T - T * 0.15, T * 0.2, PAL.HARM); } else glow2(c, bx, by, B.r * T * 1.3, '#FFF1D6', Math.max(0, B.flash) * 1.6); }
      }
      if (S.mode === 'rehearse') label(c, 'REHEARSAL: NOTHING HERE CAN HURT', ax, ay - T * 4.4, T * 0.24, PAL.MINT_HI); }
    Object.assign(R, { begin, rehearse, abort, setGate, turnGate, program, clearPlan, update, drawGround, busy, canBegin, fire, recallMites, starArt, free() { ECHO_PICS.clear(); } });
    return R;
  }
  Object.assign(CATH_RITUAL, { create: createRitual, echoArt, echoPic, ACT_INFO, RECV_NAME, RECV_ORDER });

  /* ======================= THE FUNERAL OF TOMORROW ======================= */
  const FN = { W: 37, H: 62, C: [18.5, 17.5], R: 15, HALL: [14, 22, 36, 58] };
  const FN_LAYOUT = (() => { const g = grid(FN.W, FN.H, '~'), [cx, cy] = FN.C, rect = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = ch || '.'; };
    for (let y = 0; y < FN.H; y++) for (let x = 0; x < FN.W; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < FN.R) g[y][x] = '.';
    rect(17, 0, 19, 2); g[0][18] = 'E'; for (let x = 17; x <= 19; x++) g[2][x] = 'd';
    rect(17, 32, 19, 35); rect(FN.HALL[0], FN.HALL[2], FN.HALL[1], FN.HALL[3]); g[57][18] = 'S';
    // the entrance's guards: a runner and three mites
    g[47][19] = 'r'; g[45][18] = 'q'; g[45][21] = 'q'; g[43][19] = 'q';
    return g.map(r => r.join('')); })();
  function makeFuneral(X, self, H) {
    const M = X.M, me = X.me, g = X.g, mk = M.marks, E = mk.E[0], C0 = { x: FN.C[0] + 1, y: FN.C[1] + 1 }, CA = CREF(), at = (dx, dy) => ({ x: C0.x + dx, y: C0.y + dy });
    H.spawnPacks(); const hall = X.mons.filter(m => !m.dead), guards2 = [];
    const doorT = (mk.d || []).slice(); for (const t of doorT) block(X, t.tx, t.ty);
    const S = { intro: true, rehearsed: false, done: false, won: false, proj: null, projSeen: false, pearlK: 0, breath: 0, fails: 0 };
    const mkPack = (types, pts, list, tag) => { if (CA && CA.pack) { const P = CA.pack(X, types, { x: pts[0][0], y: pts[0][1], at: pts, tag, aggro: true }); for (const m of P.mons) list.push(m); return P; } types.forEach((t, j) => spawnAt(X, t, { x: pts[j][0], y: pts[j][1] }, list, true, 1240)); return null; };
    const R = createRitual(X, H, { anchor: at(0, 0), lever: at(5.6, 5.2), wheel: at(6.4, -1.2), source: at(9, 8), gate: at(9, -1), seal: at(0, -13.6), score: at(0, 3.0), rest: at(-2.6, 1.4),
      pads: { veil: at(0, -8.6), catch: at(-6, -5), ground: at(-4.8, 3.6) }, recv: { crown: at(-9.5, -6.5), root: at(3.2, -11.6), eye: at(10.6, -7.8) }, gate0: 'crown',
      canRehearse: () => (alive(hall).length ? 'Defeat the hall\'s guards first' : true),
      canBegin: () => !S.rehearsed ? 'Rehearse the order once first (the score beside the anchor)' : !S.g2Up ? 'The court is waking: wait for what emerges' : alive(guards2).length ? 'Defeat the pilgrim and the mouths first' : true,
      onRehearse: () => { if (S.rehearsed) return; S.rehearsed = true; X.after(8.2, () => { if (S.done || guards2.length) return; S.g2Up = true; mkPack(['unbornpilgrim', 'choirlessmouth', 'choirlessmouth'], [[C0.x - 8, C0.y + 1], [C0.x + 2, C0.y - 5.5], [C0.x - 2, C0.y + 9]], guards2, 'G2'); g.total = X.mons.length; X.banner('THE COURT WAKES', 'A pilgrim and two mouths emerge: defeat them before the first execution', PAL.CORAL_HI, 3, true); }); },
      mites: () => { const L = []; mkPack(['paradoxmite', 'paradoxmite'], [[C0.x - 9, C0.y + 6], [C0.x - 5.5, C0.y + 9.5]], L, 'X'); g.total = X.mons.length; return L; },
      onEnd: (ok) => { if (ok) { S.done = true; } else S.fails++; } });
    function win() { S.won = true; self.done = true; for (const t of doorT) unblock(X, t.tx, t.ty); X.retile(); H.setExit(E.x, E.y, 'To the Birth Chamber'); try { if (typeof CATH_SKY !== 'undefined' && CATH_SKY.set) CATH_SKY.set('breath', 1); } catch (e) {}
      X.banner('THE BIRTH CHAMBER OPENS', 'The star is routed, caught and grounded: beyond the seal the architecture breathes in time with the black pearl', PAL.MINT, 3.6, true, true); sfx(X, 'fanfare'); X.shake(4, 0.5); }
    /* ---- the hall: three biers (star outlines of the active pet in three poses), the enormous closed eyes, the door inside the black pearl ---- */
    const biers = [41, 47, 53].map((y, i) => { const p = LT(15, y); for (let dx = -1; dx <= 1; dx++) block(X, p.tx + dx, p.ty); const b = { i, x: p.x, y: p.y, pose: i }; b.obj = H.obj({ x: p.x, y: p.y + 0.52, kind: 'cathbier', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { bierArt(c, Xs, Ys, T, b); } }); return b; });
    const eyes = []; for (const [side, x] of [[-1, FN.HALL[0] + 1 - 0.05], [1, FN.HALL[1] + 2 + 0.05]]) for (const y of [40, 46, 52, 57]) { const e = { side, x, y: y + 1.5 + (side > 0 ? 2.4 : 0), i: eyes.length }; e.obj = H.obj({ x: e.x + side * 1.6, y: e.y, kind: 'catheye', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { eyeArt(c, Xs, Ys, T, e); } }); eyes.push(e); }
    const pearl = LT(18, 34); pearl.obj = H.obj({ x: pearl.x, y: pearl.y - 0.9, kind: 'cathpearl', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { pearlArt(c, Xs, Ys, T, false); } });
    H.obj({ x: pearl.x, y: pearl.y + 1.6, kind: 'cathpearlfront', r: 0.1, h: 0, label: '', draw(c, Xs, Ys, T) { pearlArt(c, X.sx(pearl.x), X.sy(pearl.y - 0.9), T, true); } });
    X.after(1.2, () => { S.intro = false; X.banner('THE FUNERAL OF TOMORROW', 'Three biers carry star outlines of your own pet: futures that may be, not a pet lost. A runner and three mites guard the hall', PAL.GOLD_HI, 4.2, true, true); });
    const mod = { CS: CATH_STAGES, RIT: CATH_RITUAL, X, S, R, FN, C0, hall, guards2, biers, eyes, pearl, doorT, E,
      cam() { return me.y < pearl.y - 1 ? { x: C0.x, y: C0.y, k: 0.12, zoom: 0.56 } : { x: me.x, y: me.y, k: 0, zoom: 0.6 }; },
      update(dt) { R.update(dt); S.pearlK += dt; if (S.intro) return;
        // the projected party: a tiny silhouette reaches the pearl door a moment before the real party does
        if (!S.proj && !S.projSeen && me.y < LT(0, 50).y && me.y > pearl.y) { S.proj = { t: 0, T: 3.4 }; S.projSeen = true; } if (S.proj) { S.proj.t += dt; if (S.proj.t > S.proj.T + 0.6) S.proj = null; } if (S.projSeen && me.y > LT(0, 55).y) S.projSeen = false;
        if (S.won) { S.breath += dt; return; }
        if (S.done && !alive(R.S.mites).length && !alive(guards2).length) win(); },
      goal() { if (S.won) return 'To the Birth Chamber'; if (S.intro) return 'The Funeral of Tomorrow'; const h = alive(hall).length, RS = R.S;
        if (h && me.y > pearl.y) return `Defeat the hall's guards (${h} left) · the door inside the black pearl leads on`;
        if (S.done) return `The star is grounded · defeat the last mites (${alive(RS.mites).length} left)`;
        if (RS.mode === 'run') return `Beat ${RS.beat + 1}/3 · ` + (RS.beat === 0 ? `the echo holds ${RS.plan[0].toUpperCase()} · turn the gate at the wheel (now ${RECV_NAME[RS.gate]})` : RS.beat === 1 ? (RS.fired ? 'the beam is away' : 'fire the beam: stand still at the lever for two seconds') : 'carry the star to the central anchor · leave the delayed blast behind');
        if (RS.mode === 'rehearse') return 'The rehearsal plays: watch what each beat needs (nothing here can hurt)';
        if (h) return `Defeat the hall's guards (${h} left) before the rehearsal`;
        if (!S.rehearsed) return 'Stand at the score beside the anchor to rehearse: see why the order matters';
        const g2 = alive(guards2).length; if (g2) return `Defeat the pilgrim and the mouths (${g2} left)`;
        if (RS.plan.length < 3) return `Give the echo its three beats: stand on a pad to add it (${RS.plan.length}/3: ${RS.plan.map(a => a.toUpperCase()).join(' > ') || 'none yet'}) · rehearse at the score`;
        return `Order: ${RS.plan.map(a => a.toUpperCase()).join(' > ')} · gate: ${RECV_NAME[RS.gate]} · rehearse at the score, or lock and begin at the lever`; },
      hint() { if (S.won || S.intro) return null; const RS = R.S; if (S.done) { const m = alive(RS.mites)[0]; return m ? { x: m.x, y: m.y, h: 1.2, label: 'MITE' } : null; }
        if (RS.mode === 'run') { if (RS.beat === 1 && !RS.fired) return { x: R.P.lever.x, y: R.P.lever.y, h: 2.2, label: 'FIRE' }; if (RS.beat === 2 && RS.star.at === 'carried') return { x: R.P.anchor.x, y: R.P.anchor.y, h: 0.8, label: 'THE ANCHOR' }; return null; }
        if (!alive(hall).length && !S.rehearsed && RS.mode === 'idle') return { x: R.P.score.x, y: R.P.score.y, h: 2.2, label: 'THE SCORE' }; return null; },
      drawGround(c) { if (!gl('funeralGround', c, X, mod)) hall2d(c); R.drawGround(c); } };
    /* ======== the plain 2D drawing ======== */
    function bierArt(c, Xs, Ys, T, b) { if (gl('bier', c, Xs, Ys, T, b, mod)) return; const w = T * 3, h = T * 0.8; c.save(); c.fillStyle = 'rgba(4,2,10,.4)'; ell(c, Xs, Ys, w * 0.6, T * 0.28); c.fill(); c.fillStyle = PAL.BONE; c.strokeStyle = PAL.INK; c.lineWidth = Math.max(1.2, T * 0.05); c.fillRect(Xs - w / 2, Ys - h, w, h); c.strokeRect(Xs - w / 2, Ys - h, w, h); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(Xs - w / 2 + (i + 0.5) * w / 4, Ys - h * 0.15, w / 9, Math.PI, TAU); c.stroke(); }
      c.fillStyle = rgba(PAL.MINT, 0.5); c.fillRect(Xs - w / 2 - 2, Ys - h - T * 0.14, w + 4, T * 0.16); c.fillStyle = PAL.GOLD; c.fillRect(Xs - w * 0.1, Ys - h, w * 0.2, h * 0.9); c.restore(); echoArt(c, X, Xs, Ys - h - T * 0.1, T, { pose: b.pose, h: 1.35 }); }
    function eyeArt(c, Xs, Ys, T, e) { if (gl('halleye', c, Xs, Ys, T, e, mod)) return; const w = T * 3.2, h = T * 4.2, cy = Ys - h * 0.5; c.save(); c.fillStyle = PAL.PLUM_M; c.strokeStyle = PAL.BONE; c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.moveTo(Xs - w / 2, Ys); c.lineTo(Xs - w / 2, Ys - h * 0.7); c.quadraticCurveTo(Xs, Ys - h * 1.15, Xs + w / 2, Ys - h * 0.7); c.lineTo(Xs + w / 2, Ys); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = PAL.GOLD; c.lineWidth = Math.max(1.5, T * 0.08); c.beginPath(); c.moveTo(Xs - w * 0.36, cy); c.quadraticCurveTo(Xs, cy + T * 0.7, Xs + w * 0.36, cy); c.stroke(); c.lineWidth = Math.max(1, T * 0.04); for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7, px = Xs - w * 0.36 + u * w * 0.72, py = cy + Math.sin(u * Math.PI) * T * 0.35; c.beginPath(); c.moveTo(px, py); c.lineTo(px + (u - 0.5) * T * 0.3, py + T * 0.3); c.stroke(); } c.restore(); }
    function pearlArt(c, Xs, Ys, T, front) { if (gl('pearl', c, Xs, Ys, T, front, mod)) return; const r = T * 2.7, cy = Ys - T * 1.3; if (!front) { c.save(); const g2 = c.createRadialGradient(Xs - r * 0.3, cy - r * 0.4, r * 0.1, Xs, cy, r); g2.addColorStop(0, '#3B3350'); g2.addColorStop(0.5, '#120D1C'); g2.addColorStop(1, '#05030A'); c.fillStyle = g2; c.beginPath(); c.arc(Xs, cy, r, 0, TAU); c.fill(); c.strokeStyle = rgba(PAL.GOLD, 0.7); c.lineWidth = 1.5; c.stroke(); c.fillStyle = rgba('#FFFFFF', 0.5); ell(c, Xs - r * 0.2, cy - r * 0.72, r * 0.16, r * 0.07, -0.3); c.fill(); c.restore();
        glow2(c, Xs, cy, r * 1.25, '#8A78B8', 0.12 + (calm() ? 0 : 0.05 * Math.sin(S.pearlK * 1.1))); return; }
      // the door in its base, lit from inside; the tiny projected party walking to it
      c.save(); c.fillStyle = '#FFE9B8'; c.beginPath(); c.moveTo(Xs - T * 0.55, Ys + T * 1.5); c.lineTo(Xs - T * 0.55, Ys + T * 0.1); c.quadraticCurveTo(Xs, Ys - T * 0.7, Xs + T * 0.55, Ys + T * 0.1); c.lineTo(Xs + T * 0.55, Ys + T * 1.5); c.closePath(); c.fill(); c.strokeStyle = PAL.GOLD; c.lineWidth = 2; c.stroke(); c.restore(); glow2(c, Xs, Ys + T * 0.6, T * 1.8, '#FFE9B8', 0.35);
      if (S.proj) { const u = clamp(S.proj.t / S.proj.T, 0, 1), a = (1 - ss(0.85, 1, u)) * ss(0, 0.1, u), py = Ys + T * (4.6 - 3.4 * u); c.save(); c.globalAlpha = a * 0.9; c.fillStyle = '#0B0812'; ell(c, Xs + T * 0.1, py - T * 0.16, T * 0.2, T * 0.13); c.fill(); c.beginPath(); c.arc(Xs + T * 0.27, py - T * 0.3, T * 0.1, 0, TAU); c.fill(); c.fillRect(Xs - T * 0.04, py - T * 0.1, T * 0.05, T * 0.12); c.fillRect(Xs + T * 0.18, py - T * 0.1, T * 0.05, T * 0.12); c.restore(); } }
    function hall2d(c) { const T = X.Tz(); // a gold line down the hall to the pearl door; the court's rim
      c.save(); c.strokeStyle = rgba(PAL.GOLD, 0.45); c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.moveTo(X.sx(pearl.x), X.sy(LT(0, 57).y)); c.lineTo(X.sx(pearl.x), X.sy(pearl.y)); c.stroke(); c.beginPath(); c.arc(X.sx(C0.x), X.sy(C0.y), (FN.R - 1.2) * T, 0, TAU); c.stroke(); c.restore();
      constellation(c, X.sx(C0.x), X.sy(C0.y - FN.R - 3.4), T * 5, 0.9); }
    return mod;
  }
  CATH_STAGES.FUNERAL = { name: 'The Funeral of Tomorrow', goal: 'Prepare the future echo, then perform the ritual', how: 'A long hall of enormous closed eyes: three pale biers carry star outlines of your active pet (futures that may be; no pet is taken). Defeat the runner and three mites, then pass the door inside the black pearl into the ritual court. Stand at the score beside the central anchor for a SAFE rehearsal: the cracked seal on the far wall discharges (only VEIL blocks it), the beam makes the seal release a star (only CATCH holds it), the star\'s recoil follows (only GROUND stills it). Give the future echo its three beats by standing on the three echo pads in the order it should hold them (a pad already chosen is removed with what followed); rehearse any order harmlessly and it shows its own failure. Three receivers are engraved: Crown accepts Heat, Root accepts Growth, Eye accepts Light. The beam carries Light: turn the gate at its wheel (the whole route is drawn on the floor). After the first rehearsal a pilgrim and two mouths emerge: defeat them. Then lock the order at the lever: three six-second beats. Beat one: the echo holds its first pad; two mites come; set the gate. Beat two: stand still at the lever for two seconds to fire. Beat three: the star comes to you: carry it to the central anchor, away from the delayed blast that lands where you fired. A failed beat returns the star to the source and keeps your plan: change it, or begin again (the same two mites, nothing else).',
    cathKeep: [[18.5, 17.5, 16.5], [14, 47, 8]], layout: FN_LAYOUT, legend: { E: {}, d: {}, r: { mons: ['coffinrunner'] }, q: { mons: ['paradoxmite'] } }, make: makeFuneral };
})();
