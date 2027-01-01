/* v723: a second job, for tests only (never in the bundle): the Assassin's body and films, a chain of eight, ten small moves that use every call of docs/JOBS.md once. It is the shortest whole example of a job.
   In a page: page.addScriptTag({ path: 'tests/_job-dummy.js' }), then HERO.setJob('dummy', { force: true }) */
(() => {
  const B = HERO_BODY, key = (l, b) => (b ? 'b' : 'a') + l[1];
  HERO_JOBS.add('dummy', { name: 'Tester', role: 'Fire and tempo', el: 'fire', els: ['fire', 'ice', 'thunder'], col: { main: '#FF8A3C', pale: '#FFE9B8', deep: '#A3201E', ink: '#2A0A0C', ui: ['#E8B84A', '#C5303A', '#1E9C93'] },
    weapon: { fam: 'an', word: 'Anklets', line: 'Four floating anklets' }, unlock: { rift: 3 }, looks: { a1: { name: 'Test I', r: 1 }, a3: { name: 'Test III', r: 3 }, a5: { name: 'Test V', r: 5 } }, passive: { id: 'spiral', name: 'Phoenix Spiral', short: 'Diving swirl +25%', desc: 'The whole diving swirl deals 25% more damage.', mods: { dive: 1.25 } },
    normal: { key: 'hx_ring', name: 'Rings', glyph: 'orbit', desc: 'Eight taps.', presses: 8, iv: 0.30, note: '8 taps, 8 hits' }, note: '8 taps, 8 hits',
    moves: { hx_heal: ['strong', 1, 'Heal', 'flower', 14, 7, 'Heals the weakest for 25%.', 'fire'], hx_buff: ['strong', 1, 'Haste', 'dash', 14, 12, 'Attack speed 15%, movement 10%, for 6 seconds.', 'fire'], hx_wall: ['strong', 2, 'Shields', 'shield', 18, 9, 'A 18% shield for 7 seconds.', 'frost'], hx_token: ['strong', 3, 'Tokens', 'stars', 14, 10, 'The next switch, the next normals, the next finisher.', 'spark'], hx_hold: ['strong', 4, 'Hold', 'vortex', 18, 9, 'Slow, freeze, root, pull, stagger.', 'frost'],
      hx_burst: ['ult', 1, 'Burst', 'nova', 65, 20, 'Five pulses that go on through a switch.', 'fire'], hx_aid: ['ult', 5, 'Aid', 'stars', 65, 20, 'Heals and cleanses the party.', 'spark'] },
    start: ['hx_heal', 'hx_buff', 'hx_burst'],
    body: { key, has: B.has, load: B.load, make: B.make, made: B.made, wear: B.wear, get worn() { return B.worn; }, drop: B.drop, LIGHT: B.LIGHT, own: [], ranges: [] },
    make() { const h = HERO_MOVES.make(); h.items = o => B.items(h.A, o); return h; },
    pics: (l, b) => HERO.DEF.assassin.pics(l, b),
    fight(x) { const X = x.pfx, D = { pulses: 0, tok: [], live: 0, onBreak: 0 }; const at = A => x.pick(A, 6) || null;
      return { D,
        normal(A, base, T) { const k = x.step(8), t = at(A), a = t ? x.to(t) : A.a, dmg = K8(base), n = T / 0.30; x.face(a); x.act('n' + k % 4, T); x.later(0.4 * T, () => { const L = x.inside(x.me.x + Math.cos(a), x.me.y + Math.sin(a), 1.4); L.forEach((m, i) => x.hit(m, i ? dmg * 0.5 : dmg, i ? { src: 'normal2' } : {})); x.fx({ k: 'arc', x: x.me.x, y: x.me.y, a, dir: k % 2 ? 1 : -1, r: 1.5, life: 0.28, col: x.J.col.main, w: 1, tilt: 0.2 }); if (k === 7 && L[0]) x.finisher({ m: L[0], x: L[0].x, y: L[0].y }); }); return dmg; },
        can(slot, k) { return k === 'hx_heal' && X.members().every(m => m.down || m.f >= 1) ? 'Everyone is healthy' : ''; },
        strong(k, A, base) { const t = at(A); x.begin(0.4); if (t) x.face(x.to(t)); x.act('mark', 0.6);
          if (k === 'hx_heal') x.lasting(0.3, () => X.heal('weakest', 25)); else if (k === 'hx_buff') { x.lasting(0.4, () => { X.buff('party', 'as', 15, 6); X.buff('party', 'ms', 10, 6); X.buff('party', 'normal', 12, 6); X.buff('party', 'dr', 15, 5); }); } else if (k === 'hx_wall') X.barrier('party', 18, 7, { onBreak: () => { D.onBreak++; X.heal('active', 10); } });
          else if (k === 'hx_token') { X.token('switch', { s: 5, on: e => D.tok.push('switch' + e.i) }); X.token('normal', { s: 6, n: 4, on: e => { D.tok.push('normal'); x.hit(e.m, 0.25 * x.P(base), { src: 'strong', el: 'spark' }); } }); X.token('finisher', { s: 7, on: () => D.tok.push('finisher') }); } else if (t) { X.slow(t, 40, 4); X.pull(t, x.me.x, x.me.y, 1.5); x.later(0.4, () => { X.root(t, 1.5); X.freeze(t, 1); X.stagger(t); x.strike(x.inside(x.me.x, x.me.y, 3), 1.25 * x.P(base), { src: 'strong', wake: 1 }); }); } },
        ult(k, A, base) { x.begin(0.6); x.act('l1', 1.8); if (k === 'hx_aid') { x.lasting(0.8, () => { X.members().forEach(m => X.heal(m, m.f < 0.3 ? 45 : 35)); X.cleanse('party', 2); }); return; } D.live = 1; for (let i = 0; i < 5; i++) x.lasting(0.5 + i, () => { D.pulses++; if (i === 4) D.live = 0; x.strike(x.inside(x.me.x, x.me.y, 3), 0.85 * x.P(base), { src: 'ult', last: i === 4 }); x.fx({ k: 'hx_ring', keep: 1, floor: 1, x: x.me.x, y: x.me.y, r: 3, life: 0.6 }); x.fx({ k: 'wave', keep: 1, x: x.me.x, y: x.me.y, r: 3, life: 0.5, col: x.J.col.main }); x.motes(x.me.x, x.me.y, 20, 5, { up: 3 }); }); },
        kinds: { hx_ring(c, Q, f, u, T) { c.globalAlpha = 1 - u; c.strokeStyle = '#FFB060'; c.lineWidth = T * 0.12; c.beginPath(); c.ellipse(x.H.sx(f.x), x.H.sy(f.y), f.r * T * u, f.r * T * u * 0.64, 0, 0, 6.283); c.stroke(); } },
        get live() { return !!D.live; } };
      function K8(base) { return x.K * base * 0.30 / 0.42; } } });
})();
