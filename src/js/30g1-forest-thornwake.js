/* ---------- 01 · Thornwake / Basalt bison / Earth (W4; the contract is at the top of 30g-forest-bosses.js) ----------
   Seconds, power and cooldowns come from AF_DATA.bosses[0].moves; the geometry below is the brief's table, in metres.
   The body here is pass 1's plain top-down figure in the right colours and parts (a basalt wedge over the shoulders, the mossy
   ridge behind the horns, the root helm that flexes when it meets a wall); the model is pass 3.
     policy   Open with 1. On a miss, use 3. On contact, face the pet for 2. Use 4 against a distant pet and 5 against circling.
              Below 60%, put 6 after 4.
     1 Furrow        a hoof cuts two grooves; rush 16 m in a 4 m lane; a buttress adds 1.2 s of stun    bait the wall, sidestep
     2 Tusk mill     one horn scrapes low; sweep 160 degrees out to 6 m, starting on the low side        cross behind the raised horn
     3 Hindquake     the rump lifts; a rear stomp pushes a low ring from 2 to 11 m                       jump the moving lip
     4 Stone orchard pebbles rise in three lines; three 14 m ridges in a fan, 0.45 s apart               stand between the furrows
     5 Yoke          roots pull apart at its sides; two root walls close over 8 m, a 3 m aisle stays     its centreline
     6 Fault crown   the moss splits into wedges; six 13 m sectors, odd then even, 1 s apart             an even wedge, then the ash */
(() => {
  const R = Math.PI / 180, A = AF_BOSS.art, FAN = 28 * R, RUSH = 16, BODY = 2;
  AF_BOSS.def('thornwake', {
    r: 1.3, speed: 3.2, turn: 2.6, far: 9, leash: 13, cycle: 5,
    col: { tell: '#E0B64A', edge: '#7A5A14', body: '#5B6068', bar: '#C9A227' },
    policy: [{ when: 'open', m: 0 }, { late: true, after: 3, m: 5 }, { when: 'miss', m: 2 }, { late: true, m: 3 }, { when: 'contact', m: 1 }, { when: 'far', m: 3 }, { when: 'circling', m: 4 }],      // (late, 4 comes round whenever it is ready, close or far, so that 6 can follow it)
    fallback: [0, 1, 3, 2, 4],
    moves: [
      { range: [5, 18], tell: 'A hoof cuts two grooves',
        begin(c) { if (c.run == null) c.run = 0; },
        subs: c => [{ g: 0, t0: 0, t1: c.M.a, fx: 'crack', sw: c.lane(-BODY, 0, 0, RUSH + 2 * BODY, 4), s: () => c.lane(c.run - BODY, 0, 0, 2 * BODY, 4) }],
        /* the rush: 16 m in the active window, the body itself; a wall (a buttress, a ledge) stops it and stuns it for 1.2 s */
        act(c, u, dt, env) { const want = RUSH * u, d = (want - c.run) * AF_BOSS.S; if (d <= 0) return; const b = c.b, x0 = b.x, y0 = b.y, hit = env.step(b, Math.cos(c.th) * d, Math.sin(c.th) * d);
          c.run += Math.hypot(b.x - x0, b.y - y0) / AF_BOSS.S; if (hit) { c.cut = true; c.extra = AF_BOSS.C.WALL_STUN; c.walled = true; env.fx('wall', c, null); } },
        safe: () => [[8, 4, 'a sidestep out of the lane']] },
      { range: [0, 7.5], tell: 'One horn scrapes low',
        /* the low horn is on the side away from the pet: the sweep starts there and comes round to the raised one */
        subs: c => { const s = c.side; return [{ g: 0, t0: 0, t1: c.M.a, fx: 'crack', sw: c.sect(0, 0, 0, 6, 0, 80 * R), s: u => c.sect(0, 0, 0, 6, s * (-60 + 120 * u) * R, 20 * R) }]; },
        safe: () => [[-4, 0, 'behind it']] },
      { range: [0, 11], aim: 'keep', tell: 'The rump lifts',
        subs: c => [{ g: 0, t0: 0, t1: c.M.a, ground: true, fx: 'crack', sw: c.sect(-1.5, 0, 0.6, 11), s: u => { const r1 = 2 + 9 * u; return c.sect(-1.5, 0, r1 - 1.4, r1); } }],
        safe: () => [[13, 0, 'beyond the ring (or a hop over its lip)']] },
      { range: [2.5, 16], tell: 'Pebbles rise in three lines',
        subs: c => [0, 1, 2].map(i => { const a = (i - 1) * FAN * c.side, x = 2 * Math.cos(a), y = 2 * Math.sin(a); return { g: i, t0: 0.45 * i, t1: 0.45 * i + 0.5, fx: 'crack', label: String(i + 1), sw: c.lane(x, y, a, 14, 1.6), s: u => c.lane(x, y, a, 14 * Math.min(1, 0.1 + u * 1.8), 1.6) }; }),
        safe: () => [[10 * Math.cos(FAN / 2), 10 * Math.sin(FAN / 2), 'between two furrows']] },
      { range: [0, 12], tell: 'Roots pull apart at its sides',
        /* two walls, one blow: each travels 8 m inwards and stops 1.5 m short of the centreline */
        subs: c => [{ g: 0, t0: 0, t1: c.M.a, fx: 'crack', sw: [c.lane(-2, -5.5, 0, 14, 8), c.lane(-2, 5.5, 0, 14, 8)], s: u => { const y = 8.9 - 6.8 * u; return [c.lane(-2, -y, 0, 14, 1.2), c.lane(-2, y, 0, 14, 1.2)]; } }],
        safe: () => [[5, 0, 'on its centreline']] },
      { range: [0, 13], aim: 'keep', tell: 'The moss splits into wedges',
        subs: c => [0, 1].map(k => ({ g: k, t0: k, t1: k + 0.6, fx: 'burst', label: String(k + 1), sw: [0, 1, 2].map(j => c.sect(0, 0, 0, 13, (2 * j + k) * 60 * R, 30 * R)) })),
        safe: () => [[15, 0, 'outside the crown (inside: an even wedge, then the ash)']] },
    ],
    /* ---- the body: seen from above, facing +x ---- */
    draw(c, b, V) {
      if (typeof AF_BM !== 'undefined' && AF_BM.hook('thornwake', c, b, V)) return;      // (FA-boss1: the living model, 30g1a; the figure below stands in without WebGL and while its program is made)
      const m = b.m, p = V.pose, t = V.t, s = p.side || 1, T = V.T, tell = p.k === 'tell' ? p.ix : -1, hit = p.k === 'strike' ? p.ix : -1, u = p.u || 0;
      const gait = p.k === 'run' ? Math.sin(t * 16) : p.k === 'walk' ? Math.sin(t * 9) : 0, shake = p.k === 'stagger' || p.k === 'stun' ? Math.sin(t * 34) * 0.05 : 0;
      c.save(); c.translate(V.X, V.Y); c.rotate(m.a); c.scale(T, T); c.translate(shake, 0); c.lineJoin = 'round';
      for (const [lx, ly, ph] of [[0.7, -0.82, 1], [0.7, 0.82, -1], [-1.0, -0.72, -1], [-1.0, 0.72, 1]]) { let ox = gait * 0.22 * ph; if (tell === 0 && lx > 0 && ly * s > 0) ox = -0.3 + 0.55 * Math.abs(Math.sin(t * 10)); A.ell(c, lx + ox, ly, 0.3, 0.2, '#2A2522'); }
      const rk = tell === 2 ? 1 + 0.3 * u : hit === 2 ? 0.88 : 1;
      A.ell(c, -0.9, 0, 0.88 * rk, 0.8 * rk, '#4A3B2E', '#231B15', 0.07);
      if (tell === 4 || hit === 4) { c.strokeStyle = '#7A5A14'; c.lineWidth = 0.1; for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.6 + i * 0.5, q * 0.9); c.quadraticCurveTo(-0.5 + i * 0.5, q * (1.3 + 0.5 * u), -0.2 + i * 0.5, q * (1.5 + 0.9 * u)); c.stroke(); } }
      A.poly(c, [[-0.4, -1.02], [0.72, -0.84], [1.28, 0], [0.72, 0.84], [-0.4, 1.02], [-0.75, 0]], '#5B6068', '#24272B', 0.08);
      A.poly(c, [[-0.4, -1.02], [0.72, -0.84], [0.3, -0.05], [-0.75, 0]], '#7A828C'); A.poly(c, [[0.72, -0.84], [1.28, 0], [0.3, -0.05]], '#69707A');
      if (tell === 5 || hit === 5) { const gl = 0.5 + 0.5 * Math.sin(t * 12); for (let j = 0; j < 6; j++) { const a = j * 60 * R; A.poly(c, [[-0.3, 0], [-0.3 + Math.cos(a - 0.3) * 0.75, Math.sin(a - 0.3) * 0.75], [-0.3 + Math.cos(a + 0.3) * 0.75, Math.sin(a + 0.3) * 0.75]], j % 2 ? '#B7D36A' : `rgba(250,240,150,${0.6 + 0.4 * gl})`, '#3D5A22', 0.04); } }
      else { c.lineCap = 'round'; c.strokeStyle = '#3F6B2C'; c.lineWidth = 0.46; c.beginPath(); c.moveTo(-1.35, 0); c.lineTo(0.7, 0); c.stroke(); c.strokeStyle = '#6FA34A'; c.lineWidth = 0.3; c.stroke(); for (let i = 0; i < 6; i++) A.ell(c, -1.2 + i * 0.36, (i % 2 ? 0.07 : -0.07), 0.07, 0.07, '#A5D072'); }
      c.lineCap = 'round'; for (const q of [-1, 1]) { c.strokeStyle = '#5E4522'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(1.15, q * 0.2); c.quadraticCurveTo(0.5, q * 0.75, -0.1, q * 0.5); c.quadraticCurveTo(-0.6, q * 0.3, -1.0, q * 0.66); c.stroke(); c.strokeStyle = '#9A7742'; c.lineWidth = 0.11; c.stroke(); A.ell(c, -0.1, q * 0.62, 0.1, 0.1, '#FFF6EE', '#E3B8C0', 0.03); }      // the roots over the wedge, two blossoms
      /* the head: low between the shoulders, the root helm over it, two horns. Tusk mill: the head turns low to one side, then sweeps */
      const hr = tell === 1 ? -s * 0.7 * Math.min(1, u * 2) : hit === 1 ? s * (-0.9 + 1.8 * u) : 0, flex = Math.max(0, 1 - (t - (b.flex || -9)) / 0.5);
      c.translate(1.42, 0); c.rotate(hr); c.scale(1 - 0.35 * flex, 1 + 0.2 * flex);
      A.ell(c, 0.05, 0, 0.52, 0.46, '#3B2F26', '#1B1511', 0.06);
      for (const q of [-1, 1]) { const low = (tell === 1 || hit === 1) && q === -s; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.15, q * 0.4); c.quadraticCurveTo(0.55, q * 1.25, low ? 1.45 : 1.15, q * (low ? 0.8 : 0.66)); c.strokeStyle = '#2A2118'; c.lineWidth = 0.32; c.stroke(); c.strokeStyle = low ? '#FFFFFF' : '#E8DFC8'; c.lineWidth = 0.21; c.stroke(); }
      A.poly(c, [[-0.3, -0.52], [0.3, -0.44], [0.52, -0.12], [0.44, 0.1], [0.52, 0.12], [0.3, 0.44], [-0.3, 0.52], [-0.42, 0]], '#9A7742', '#5E4522', 0.06);
      c.strokeStyle = '#5E4522'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(-0.3, -0.3); c.lineTo(0.35, -0.2); c.moveTo(-0.35, 0.05); c.lineTo(0.4, 0); c.moveTo(-0.3, 0.3); c.lineTo(0.35, 0.22); c.stroke();
      c.restore();
    },
  });
})();
