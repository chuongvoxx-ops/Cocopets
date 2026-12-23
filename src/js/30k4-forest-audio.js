/* ---------- AF audio: a synthesised bed for each district, and the cues the creatures will use ----------
   The game has no sound files (05-sfx: synthesised blips; 05b: the player's own songs), so the forest's soundscape is made the
   same way: a few layers of filtered noise and tone that breathe slowly, keyed to each district's landmark (surf under the split
   shell, the blowhole, the gust on the fins, the fen's bubbles, the fall on the stone lily, ... the whistle through the Sunhole,
   the rain in the crown), with sparse small calls of the district's wildlife over it. This file is the skeleton: the engine,
   the twelve recipes and a clean way in for the species' calls and the bosses' arrival tells that come later.
     bed      follows af:district (and af:enter): the old district's bed fades out as the new one fades in (1.6 s); one noise
              source a bed, at most two beds alive.
     cues     audio.cue(name, o) plays a named cue; o = { x, y (tiles: heard by distance from the pet, panned), vol, sp | boss, s }.
              Built in: 'call' (a species' call: o.sp = species id or index), 'arrive' (a boss's arrival tell: the wildlife falls
              silent for 5 s, the ground rumbles, then that boss's call; sent by itself on the hunt's af:hunt:arrive where the
              party can hear it), 'retreat' (a boss's retreat call, on af:hunt:flee), 'hush' (o.s seconds of silence from the wildlife),
              'chime', 'spent' (a seam's bright chime, a spent one's deep one), 'camp', 'thud'.
              audio.def(name, fn(A, o)) adds or replaces one: A = { ctx, out, t, tone, hiss, vol } (a workstream's own sound).
              audio.hush(s) and audio.life(on) quiet the wildlife; audio.bed(d) sets the bed; audio.state() says what is playing.
     song     over the bed the game's own music plays as everywhere (05b): in the forest it is the calm roaming song (Exploratory
              World), held at under half its level so the bed and the tells can be heard; audio.song(k) holds another for a
              while (a hunt's fight: 'triumph'), audio.song(null) goes back. An arrival tell dips the song for its five seconds.
     settings the game's Sound switch (st.sound) silences all of it at once; a hidden page, a paused stage and the loading and
              ending screens are silent; Fewer effects (st.lowFx) keeps two layers a bed. Its own gain sits well under the
              effects' and the songs' (the bed is a floor, not a tune).
   One AudioContext for the forest, made on the first visit and suspended between visits; every node of a visit is stopped and
   let go when the visit ends. */
(() => {
  const D = AF.D, LEVEL = 0.2, XFADE = 1.6, SONG = 'explore', SONG_K = 0.45;
  const N = (type, f, q, gain, rate, depth, life) => ({ noise: 1, type, f, q, gain, rate, depth, life: life ? 1 : 0 });
  const T = (wave, f, gain, rate, depth, life) => ({ noise: 0, wave, f, gain, rate, depth, life: life ? 1 : 0 });
  /* a district's bed: its landmark's sound first (kept under Fewer effects), then air, then life; calls: [motif, lo s, hi s] */
  const BEDS = {
    1: { mark: 'surf on the strand, under the split shell', layers: [N('lowpass', 440, 0.5, 0.55, 0.105, 0.85), N('bandpass', 2400, 0.7, 0.12, 0.105, 0.95), N('highpass', 6200, 0.5, 0.03, 0.31, 0.6, 1)], calls: [['peep', 5, 12]] },
    2: { mark: 'the swell breaking into the basalt pools, the blowhole', layers: [N('lowpass', 360, 0.6, 0.5, 0.14, 0.9), N('bandpass', 900, 2.2, 0.16, 0.07, 1), N('bandpass', 3100, 0.8, 0.08, 0.14, 0.9)], calls: [['plip', 3, 8], ['peep', 9, 20]] },
    3: { mark: 'the gust along the three fins, surf far below', layers: [N('bandpass', 700, 1.1, 0.34, 0.19, 0.8), N('bandpass', 1500, 2.6, 0.12, 0.33, 0.9), N('lowpass', 300, 0.5, 0.2, 0.09, 0.7)], calls: [['swift', 4, 10]] },
    4: { mark: 'the drowned grove: slow water and the pods\' bubbles', layers: [N('lowpass', 240, 0.6, 0.3, 0.06, 0.5), N('bandpass', 4300, 5, 0.05, 6.5, 0.7, 1), T('sine', 92, 0.05, 0.08, 0.6)], calls: [['bubble', 1.5, 4.5], ['croak', 6, 14]] },
    5: { mark: 'the fall striking the stone lily, a chime from each petal', layers: [N('lowpass', 1500, 0.4, 0.42, 0.23, 0.25), N('bandpass', 520, 0.9, 0.2, 0.13, 0.4), N('highpass', 5000, 0.5, 0.04, 0.5, 0.5)], calls: [['bell', 2.5, 6], ['plip', 4, 9]] },
    6: { mark: 'the dry half of the fig creaking, the sap half dripping', layers: [N('bandpass', 420, 1.6, 0.16, 0.05, 0.8), N('lowpass', 180, 0.7, 0.22, 0.04, 0.5), N('highpass', 7000, 0.6, 0.02, 0.9, 0.7, 1)], calls: [['creak', 4, 10], ['bat', 3, 8], ['plip', 5, 12]] },
    7: { mark: 'the geode\'s hush: water overhead in clear stone, a glass ring', layers: [N('lowpass', 200, 0.8, 0.26, 0.05, 0.4), T('sine', 1318, 0.018, 0.07, 1), T('sine', 1976, 0.012, 0.11, 1)], calls: [['drip', 2, 5.5], ['glass', 6, 14]] },
    8: { mark: 'the fall crossing the stair like a curtain', layers: [N('lowpass', 2200, 0.4, 0.5, 0.31, 0.2), N('bandpass', 380, 0.8, 0.24, 0.09, 0.35), N('highpass', 4200, 0.5, 0.06, 0.7, 0.4)], calls: [['croak', 3, 8]] },
    9: { mark: 'the breeze under the petals, bees in the blooms', layers: [N('bandpass', 950, 0.9, 0.16, 0.12, 0.8), T('sawtooth', 174, 0.012, 5.5, 0.9, 1), N('highpass', 5600, 0.5, 0.02, 0.4, 0.6, 1)], calls: [['bee', 3, 7], ['peep', 7, 15]] },
    10: { mark: 'the high whistle through the Sunhole', layers: [N('bandpass', 1750, 14, 0.3, 0.09, 0.75), N('bandpass', 2630, 18, 0.12, 0.13, 0.9), N('lowpass', 320, 0.5, 0.2, 0.07, 0.6)], calls: [['bat', 4, 10], ['whistle', 8, 16]] },
    11: { mark: 'the gale through the split nest, streamers snapping', layers: [N('bandpass', 600, 0.9, 0.42, 0.27, 0.7), N('bandpass', 2100, 3.5, 0.14, 0.41, 0.9), N('lowpass', 150, 0.6, 0.22, 0.11, 0.6)], calls: [['snap', 2.5, 6], ['kite', 7, 15]] },
    12: { mark: 'rain blown upward through the bark, the lake in the crown', layers: [N('highpass', 3600, 0.5, 0.16, 0.37, 0.3), N('bandpass', 1300, 0.6, 0.18, 0.08, 0.4), N('lowpass', 260, 0.6, 0.2, 0.05, 0.5)], calls: [['plip', 0.8, 2.4], ['moth', 5, 11]] },
  };
  /* the small calls: each a few shaped blips. A.tone(f0, f1, dur, wave, vol, delay), A.hiss(freq, q, dur, vol, delay) */
  const pick = a => a[(Math.random() * a.length) | 0], rnd = (a, b) => a + Math.random() * (b - a);
  const MOTIF = {
    peep(A) { const f = rnd(2300, 2900); A.tone(f, f * 1.25, 0.07, 'sine', 0.5); A.tone(f * 1.1, f * 1.4, 0.08, 'sine', 0.45, 0.11); },
    plip(A) { const f = rnd(700, 1300); A.tone(f, f * 2.1, 0.06, 'sine', 0.5); },
    swift(A) { const f = rnd(3400, 4200); for (let i = 0; i < 4; i++) A.tone(f - i * 220, f - i * 220 - 500, 0.05, 'triangle', 0.35, i * 0.07); },
    bubble(A) { const f = rnd(180, 320); A.tone(f, f * 2.6, 0.09, 'sine', 0.6); if (Math.random() < 0.5) A.tone(f * 1.3, f * 3, 0.07, 'sine', 0.4, 0.13); },
    croak(A) { const f = rnd(150, 210); A.tone(f, f * 0.9, 0.11, 'square', 0.16); A.tone(f * 1.5, f * 1.3, 0.14, 'square', 0.14, 0.16); },
    bell(A) { const f = pick([523, 587, 659, 784, 880, 1047]); A.tone(f, f, 1.1, 'sine', 0.4); A.tone(f * 2.76, f * 2.76, 0.5, 'sine', 0.1); },
    creak(A) { const f = rnd(90, 140); A.tone(f, f * 1.6, 0.35, 'sawtooth', 0.1); },
    bat(A) { for (let i = 0; i < 3; i++) A.hiss(rnd(7000, 9000), 6, 0.025, 0.3, i * 0.06); },
    drip(A) { const f = rnd(1100, 1700); A.tone(f, f * 0.6, 0.05, 'sine', 0.5); A.tone(f, f * 0.6, 0.05, 'sine', 0.16, 0.24); A.tone(f, f * 0.6, 0.05, 'sine', 0.06, 0.48); },
    glass(A) { const f = pick([1568, 1760, 2093]); A.tone(f, f, 1.6, 'sine', 0.14); A.tone(f * 1.5, f * 1.5, 1.2, 'sine', 0.06, 0.04); },
    bee(A) { A.tone(rnd(190, 230), rnd(170, 250), 0.5, 'sawtooth', 0.06); },
    whistle(A) { const f = rnd(1500, 1900); A.tone(f, f * 1.18, 0.9, 'sine', 0.22); },
    snap(A) { A.hiss(rnd(1800, 2600), 1.2, 0.05, 0.5); if (Math.random() < 0.6) A.hiss(rnd(1800, 2600), 1.2, 0.05, 0.35, 0.09); },
    kite(A) { const f = rnd(2600, 3000); A.tone(f, f * 0.62, 0.55, 'triangle', 0.3); },
    moth(A) { for (let i = 0; i < 5; i++) A.hiss(900, 0.8, 0.03, 0.2, i * 0.05); },
  };
  /* the seven species' calls and the seven bosses' arrival calls: place-holders with the right shape and register, one each, to be
     replaced by their own workstreams through audio.def('call:<species id>', fn) and audio.def('arrive:<boss id>', fn) */
  const CALL = {
    brinebuck(A) { A.tone(196, 147, 0.4, 'sawtooth', 0.2); A.tone(220, 165, 0.3, 'sawtooth', 0.16, 0.45); }, saltstilt(A) { A.tone(1250, 900, 0.12, 'square', 0.14); A.tone(1250, 900, 0.12, 'square', 0.12, 0.2); },
    lockclaw(A) { for (let i = 0; i < 4; i++) A.hiss(2400, 5, 0.03, 0.5, i * 0.09); }, capback(A) { A.tone(110, 82, 0.5, 'triangle', 0.3); A.hiss(500, 1, 0.3, 0.2, 0.2); },
    reedvolt(A) { for (let i = 0; i < 5; i++) A.tone(1500 + i * 180, 1700 + i * 180, 0.04, 'square', 0.12, i * 0.05); }, veilwing(A) { A.tone(2200, 2900, 0.18, 'sine', 0.3); A.tone(2900, 2200, 0.22, 'sine', 0.26, 0.2); },
    cinderquill(A) { for (let i = 0; i < 3; i++) A.tone(3200, 2500, 0.05, 'triangle', 0.3, i * 0.08); A.hiss(5000, 2, 0.12, 0.25, 0.26); },
  };
  const ARRIVE = {
    thornwake(A) { A.tone(73, 55, 1.1, 'sawtooth', 0.4); A.tone(98, 62, 0.9, 'sawtooth', 0.3, 0.25); }, raku(A) { for (let i = 0; i < 3; i++) A.tone(520 - i * 60, 700 - i * 60, 0.16, 'square', 0.2, i * 0.2); },
    hollowcantor(A) { A.tone(207, 207, 2.2, 'sine', 0.4); A.tone(311, 311, 1.8, 'sine', 0.22, 0.05); A.tone(98, 98, 2.4, 'sine', 0.3); }, vesperax(A) { A.tone(1760, 2640, 0.3, 'sine', 0.3); A.tone(2640, 1760, 0.4, 'sine', 0.3, 0.32); A.hiss(6000, 4, 0.5, 0.18, 0.1); },
    orivane(A) { A.hiss(900, 0.6, 0.9, 0.5); A.tone(330, 660, 0.7, 'sawtooth', 0.18, 0.2); A.hiss(3000, 1, 0.12, 0.6, 0.85); }, sirocca(A) { A.tone(1400, 520, 0.9, 'triangle', 0.36); A.hiss(1600, 1.5, 0.8, 0.3, 0.1); },
    nacrecoil(A) { A.tone(130, 196, 1.2, 'sine', 0.42); A.tone(392, 523, 0.9, 'sine', 0.16, 0.5); A.hiss(700, 0.7, 1.1, 0.22, 0.2); },
  };
  const spId = v => (typeof v === 'number' ? (D.species[v] || {}).id : typeof v === 'string' ? v.replace(/^af/, '') : null);
  const bossId = v => (typeof v === 'number' ? (D.bosses[v] || {}).id : v);

  let ctx = null, master = null, noiseBuf = null;   /* kept between visits */
  const soundOn = () => (typeof st === 'undefined' || !st || st.sound !== false) && !(typeof document !== 'undefined' && document.hidden);
  function context() {
    if (ctx) return ctx;
    try { const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!AC) return null; ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 2); noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = last * 0.2 + w * 0.8; d[i] = last; } }
    catch (e) { ctx = null; }
    return ctx;
  }
  AF.mod('audio', (X, made) => {
    const me = X.me, DEFS = {}, beds = [], live = new Set();
    let cur = null, want = 0, lastTick = 0, timer = 0, hushT = 0, level = 0, gone = false, started = false, hushGain = 1, lifeOn = true;
    const keep = n => { live.add(n); return n; };
    const drop = n => { try { if (n.stop) n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} live.delete(n); };
    const ramp = (p, v, s) => { try { const t = ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + s); } catch (e) { try { p.value = v; } catch (_) {} } };
    function makeBed(d) {
      const R = BEDS[d]; if (!R || !ctx) return null;
      const bus = keep(ctx.createGain()), lifeBus = keep(ctx.createGain()), nodes = [bus, lifeBus]; bus.gain.value = 0; lifeBus.gain.value = hushGain; lifeBus.connect(bus); bus.connect(master);
      const lite = typeof st !== 'undefined' && st && st.lowFx, layers = lite ? R.layers.slice(0, 2) : R.layers;
      let src = null;
      for (const Ly of layers) { const g = keep(ctx.createGain()); nodes.push(g); const base = Ly.gain * (1 - Ly.depth / 2); g.gain.value = base;
        if (Ly.noise) { if (!src) { src = keep(ctx.createBufferSource()); src.buffer = noiseBuf; src.loop = true; nodes.push(src); try { src.start(0, Math.random() * 1.5); } catch (e) { try { src.start(); } catch (_) {} } }
          const f = keep(ctx.createBiquadFilter()); nodes.push(f); f.type = Ly.type; f.frequency.value = Ly.f; f.Q.value = Ly.q; src.connect(f); f.connect(g); }
        else { const o = keep(ctx.createOscillator()); nodes.push(o); o.type = Ly.wave; o.frequency.value = Ly.f; o.connect(g); o.start(); }
        if (Ly.rate > 0 && Ly.depth > 0) { const lfo = keep(ctx.createOscillator()), lg = keep(ctx.createGain()); nodes.push(lfo, lg); lfo.type = 'sine'; lfo.frequency.value = Ly.rate; lg.gain.value = Ly.gain * Ly.depth / 2; lfo.connect(lg); lg.connect(g.gain); lfo.start(); }
        g.connect(Ly.life ? lifeBus : bus); }
      return { d, bus, lifeBus, nodes, calls: (R.calls || []).map(c => ({ m: c[0], lo: c[1], hi: c[2], t: rnd(c[1], c[2]) * 0.5 })) };
    }
    function freeBed(b) { if (!b) return; const i = beds.indexOf(b); if (i >= 0) beds.splice(i, 1); for (const n of b.nodes) drop(n); b.nodes.length = 0; }
    function setBed(d) {
      want = d; if (!ctx || gone || !started) return; if (cur && cur.d === d) return;
      const old = cur; if (old) { ramp(old.bus.gain, 0, XFADE); setTimeout(() => freeBed(old), XFADE * 1000 + 120); }
      while (beds.length > 1) freeBed(beds[0]);   /* (at most two alive: the one going and the one coming) */
      cur = makeBed(d); if (cur) { beds.push(cur); ramp(cur.bus.gain, 1, XFADE); }
    }
    /* what a cue is given to make its sound with */
    function kit(o) {
      let vol = o && o.vol != null ? +o.vol : 1, pan = 0;
      if (o && o.x != null && o.y != null) { const dx = o.x - me.x, dy = o.y - me.y, dd = Math.hypot(dx, dy), k = Math.max(0, 1 - dd / (o.reach || 44)); vol *= k * k; pan = Math.max(-1, Math.min(1, dx / 14)); }
      let out = master; const t0 = ctx.currentTime + 0.02, made2 = [];
      if (pan && vol > 0.004 && ctx.createStereoPanner) { const p = keep(ctx.createStereoPanner()); p.pan.value = pan; p.connect(master); out = p; made2.push(p); }
      let end = 0; const life = n => { keep(n); made2.push(n); return n; };
      const A = { ctx, out, t: t0, vol,
        tone(f0, f1, dur, wave, v, delay) { if (!(vol > 0.004)) return; const t = t0 + (delay || 0), osc = life(ctx.createOscillator()), g = life(ctx.createGain()); osc.type = wave || 'sine'; osc.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (v || 0.4) * vol), t + Math.min(0.02, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + dur + 0.05); end = Math.max(end, (delay || 0) + dur + 0.1); },
        hiss(freq, q, dur, v, delay) { if (!(vol > 0.004)) return; const t = t0 + (delay || 0), s = life(ctx.createBufferSource()), f = life(ctx.createBiquadFilter()), g = life(ctx.createGain()); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
          g.gain.setValueAtTime(Math.max(0.0002, (v || 0.4) * vol), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05); end = Math.max(end, (delay || 0) + dur + 0.1); } };
      return { A, done() { if (!made2.length) return; setTimeout(() => { for (const n of made2) drop(n); }, (end + 0.3) * 1000); } };
    }
    function play(fn, o) { if (!ctx || gone || !audible()) return false; const K = kit(o || {}); try { fn(K.A, o || {}); } catch (e) {} K.done(); return true; }
    const audible = () => soundOn() && ctx && ctx.state === 'running' && level > 0;
    function hush(s) { hushT = Math.max(hushT, +s || 5); hushGain = 0; for (const b of beds) ramp(b.lifeBus.gain, 0, 0.5); }
    /* the game's music under the bed (05b music: hold, release, duck) */
    const MU = () => (typeof music !== 'undefined' && music && music.hold ? music : null);
    let song = null, songT = 0;
    function setSong(k) { const m = MU(); if (!m) return; const w = k && m.has(k) ? k : m.has(SONG) ? SONG : null; if (song && song !== w) m.release(song); song = w; if (w) m.hold(w); m.duck(SONG_K, 1e6); }
    function dipSong(k, s) { const m = MU(); if (m) m.duck(k, s); }
    function cue(name, o) {
      o = o || {}; if (gone) return false;
      if (name === 'hush') { hush(o.s); return true; }
      const own = DEFS[name] || (name === 'call' && DEFS['call:' + spId(o.sp)]) || (name === 'arrive' && DEFS['arrive:' + bossId(o.boss)]); if (own) return play(own, o);
      if (name === 'call') { const f = CALL[spId(o.sp)]; return f ? play(f, o) : false; }
      if (name === 'arrive') { hush(o.s || 5); dipSong(0.12, o.s || 5); const f = ARRIVE[bossId(o.boss)]; return play(A => { A.hiss(70, 0.7, 2.6, 0.9); A.tone(46, 38, 2.4, 'sine', 0.5, 0.2); if (f) { const B = Object.assign({}, A, { tone: (a, b, c, d2, e, dl) => A.tone(a, b, c, d2, e, (dl || 0) + 1.6), hiss: (a, b, c, d2, dl) => A.hiss(a, b, c, d2, (dl || 0) + 1.6) }); f(B); } }, Object.assign({ reach: 90 }, o)); }
      if (name === 'retreat') { const f = ARRIVE[bossId(o.boss)]; return f ? play(f, o) : false; }
      if (name === 'chime') return play(A => { A.tone(1568, 1568, 0.7, 'sine', 0.35); A.tone(2349, 2349, 0.5, 'sine', 0.16, 0.05); }, o);
      if (name === 'spent') return play(A => { A.tone(196, 185, 1.2, 'sine', 0.45); A.tone(98, 98, 1.4, 'sine', 0.25); }, o);
      if (name === 'camp') return play(A => { A.tone(523, 523, 0.3, 'sine', 0.3); A.tone(659, 659, 0.3, 'sine', 0.3, 0.12); A.tone(784, 784, 0.6, 'sine', 0.3, 0.24); }, o);
      if (name === 'thud') return play(A => { A.tone(90, 45, 0.25, 'sine', 0.7); A.hiss(200, 0.8, 0.12, 0.4); }, o);
      const m = MOTIF[name]; return m ? play(m, o) : false;
    }
    /* loud only while the stage is really being played: a paused stage sends no updates */
    function watch() { if (gone || !ctx) return; const playing = performance.now() - lastTick < 450, tgt = playing && soundOn() ? LEVEL : 0; if (tgt !== level) { level = tgt; ramp(master.gain, tgt, tgt ? 0.6 : 0.25); } }
    const wake = () => { if (ctx && !gone && ctx.state === 'suspended' && soundOn()) { try { ctx.resume(); } catch (e) {} } };
    const offs = [];
    const api = {
      cue, def(name, fn) { if (typeof name === 'string' && typeof fn === 'function') DEFS[name] = fn; }, hush, bed: setBed,
      life(on) { lifeOn = !!on; }, song(k) { if (!gone && started) setSong(k || null); },   /* (the wildlife's own sparse calls, on or off: a scene that wants the air to itself) */
      beds: BEDS, motifs: Object.keys(MOTIF),
      state: () => ({ ctx: ctx ? ctx.state : 'none', on: soundOn(), level, d: cur ? cur.d : 0, want, beds: beds.length, nodes: live.size, hush: hushT > 0 }),
      start() {
        started = true; { const m = MU(); if (m && m.force) m.force(null); }   /* (no song behind the loading picture: the forest's own begins with play, af:enter) */
        setSong(null); if (!context()) return; wake();
        if (typeof window !== 'undefined') for (const ev of ['pointerup', 'touchend', 'keydown']) { window.addEventListener(ev, wake, { capture: true, passive: true }); offs.push(() => window.removeEventListener(ev, wake, { capture: true })); }
        timer = setInterval(watch, 200); lastTick = performance.now();
        setBed(want || (AF.game && AF.game.where ? AF.game.where().d : 1));
      },
      update() { lastTick = performance.now(); },
      slow(dt) {
        if (!ctx || gone) return;
        if (hushT > 0) { hushT -= dt; if (hushT <= 0) { hushGain = 1; for (const b of beds) ramp(b.lifeBus.gain, 1, 2.5); dipSong(SONG_K, 1e6); } }
        if ((songT -= dt) <= 0) { songT = 2; if (!(hushT > 0)) dipSong(SONG_K, 1e6); }   /* (kept under the bed: the song's own engine may have started since) */
        if (!cur || !lifeOn || !audible() || hushT > 0) return;
        for (const c of cur.calls) { c.t -= dt; if (c.t <= 0) { c.t = rnd(c.lo, c.hi); const m = MOTIF[c.m]; if (m) play(m, { vol: rnd(0.5, 1), x: me.x + rnd(-16, 16), y: me.y + rnd(-10, 10), reach: 60 }); } }
      },
      destroy() { gone = true; { const m = MU(); if (m) { if (m.force) m.force(undefined); if (song) m.release(song); m.duck(1, 0); } song = null; } clearInterval(timer); for (const f of offs) f(); offs.length = 0; for (const b of beds.slice()) freeBed(b); for (const n of Array.from(live)) drop(n); cur = null;
        if (ctx) { try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.value = 0; } catch (e) {} try { ctx.suspend(); } catch (e) {} } },
    };
    AF.on('af:district', o => { if (o && o.d) setBed(o.d); });
    AF.on('af:enter', o => { const m = MU(); if (m && m.force) m.force(undefined); setSong(song); if (o && o.d) setBed(o.d); });
    AF.on('af:camp:enter', o => { if (o && o.first) cue('camp'); });
    /* the hunt director (30h): an arrival is told 5 s ahead where the party can hear it (its district, or within earshot of the
       flock that bolts from the arena): the wildlife falls silent, the ground rumbles, the species calls. A retreat is its call */
    const near = (e, f) => { const here = AF.game && AF.game.where ? AF.game.where().d : 0; return (e.to && e.to === here) || (e.d && e.d === here) || (f && Math.hypot(f.x - me.x, f.y - me.y) < 90); };
    AF.on('af:hunt:arrive', e => { if (!e) return; const f = e.flock || null; if (!near(e, f)) return; const s = Math.max(2, Math.min(8, (e.in > 0 ? e.in : 5000) / 1000)); cue('arrive', { boss: e.call != null ? e.call : e.sp, x: f ? f.x : undefined, y: f ? f.y : undefined, s, reach: 240 }); });
    AF.on('af:hunt:flee', e => { if (!e || !near(e, null)) return; cue('retreat', { boss: e.key != null ? e.key : e.sp }); });
    return api;
  });
  AF.audioBeds = BEDS;
})();
