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
     warnings every boss's every move is told by ear (30k4a AF_VOICE: 42 of them, seven calls, seven blows): a sound that starts with the
              wind-up and ends as the first blow lands, then a blow of its own for every part of the attack as it strikes. Driven by
              the framework alone (af:boss:cast, then the cast itself, watched every frame), by boss id and move index: a boss whose
              rules come later is told with no further work. Dropped with its cast (a flight, a stagger, a death); held to the cast's
              own clock (a frozen boss is silent, and takes up where it stopped). At most two warnings, one call and two blows at once.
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
  /* the seven species' calls: place-holders with the right shape and register, one each, to be replaced by their own workstreams through
     audio.def('call:<species id>', fn). The bosses' calls are AF_VOICE's (30k4a); audio.def('arrive:<boss id>', fn) still replaces one */
  const CALL = {
    brinebuck(A) { A.tone(196, 147, 0.4, 'sawtooth', 0.2); A.tone(220, 165, 0.3, 'sawtooth', 0.16, 0.45); }, saltstilt(A) { A.tone(1250, 900, 0.12, 'square', 0.14); A.tone(1250, 900, 0.12, 'square', 0.12, 0.2); },
    lockclaw(A) { for (let i = 0; i < 4; i++) A.hiss(2400, 5, 0.03, 0.5, i * 0.09); }, capback(A) { A.tone(110, 82, 0.5, 'triangle', 0.3); A.hiss(500, 1, 0.3, 0.2, 0.2); },
    reedvolt(A) { for (let i = 0; i < 5; i++) A.tone(1500 + i * 180, 1700 + i * 180, 0.04, 'square', 0.12, i * 0.05); }, veilwing(A) { A.tone(2200, 2900, 0.18, 'sine', 0.3); A.tone(2900, 2200, 0.22, 'sine', 0.26, 0.2); },
    cinderquill(A) { for (let i = 0; i < 3; i++) A.tone(3200, 2500, 0.05, 'triangle', 0.3, i * 0.08); A.hiss(5000, 2, 0.12, 0.25, 0.26); },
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
    /* ---- the bosses' voices: samples made once (AF_VOICE), one source, one gain and a pan a voice ---- */
    const VO = typeof AF_VOICE !== 'undefined' ? AF_VOICE : null, SND = new Map(), WARN = [], BLOWS = [], NEAR = 9, FAR = 34;
    let callV = null, callT = null;
    function sound(key, make) { let b = SND.get(key); if (b) { SND.delete(key); SND.set(key, b); return b; }      /* (the last used stay longest) */
      if (!VO || !ctx) return null; const a = make(); if (!a) return null;
      try { b = ctx.createBuffer(1, a.length, VO.SR); const c = b.getChannelData(0); c.set(a); } catch (e) { return null; } SND.set(key, b); return b; }
    const warnKey = (id, ix, lead) => id + ':' + ix + ':' + Math.round(lead * 50), warnBuf = (id, ix, lead) => sound(warnKey(id, ix, lead), () => VO.warn(id, ix, lead));
    /* whole within 9 tiles of the pet, gone at 34; a little to its side */
    function hear(x, y) { const dx = x - me.x, d = Math.hypot(dx, y - me.y), k = Math.max(0, 1 - Math.max(0, d - NEAR) / (FAR - NEAR)); return { k: k * k, pan: Math.max(-0.7, Math.min(0.7, dx / 12)) }; }
    function voice(buf, h, vol, off, rate) { if (!buf || !audible() || !(h.k * vol > 0.004)) return null;
      try { const s = keep(ctx.createBufferSource()), gn = keep(ctx.createGain()), p = ctx.createStereoPanner ? keep(ctx.createStereoPanner()) : null, t = ctx.currentTime, v = { s, g: gn, p, vol, t0: t - off, over: false };
        s.buffer = buf; if (rate) s.playbackRate.value = rate; gn.gain.setValueAtTime(off > 0.02 ? 0 : h.k * vol, t); if (off > 0.02) gn.gain.linearRampToValueAtTime(h.k * vol, t + 0.02); s.connect(gn); if (p) { p.pan.value = h.pan; gn.connect(p); p.connect(master); } else gn.connect(master);
        s.onended = () => { v.over = true; for (const n of [s, gn, p]) if (n) drop(n); }; s.start(t, Math.max(0, off)); return v; } catch (e) { return null; } }
    /* let go over 40 ms: never a click */
    function cut(v) { if (!v || v.over || v.cut) return; v.cut = true; try { const t = ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + 0.04); v.s.stop(t + 0.05); } catch (e) { for (const n of [v.s, v.g, v.p]) if (n) drop(n); } }
    const bodyOf = id => { const B = made.bosses; return B && B.info ? B.info(id) : null; };
    /* a wind-up begins (af:boss:cast): e.heard tells the framework that its plain hum is not wanted */
    function onCast(e) { if (gone || !VO || !e) return; const b = bodyOf(e.id), c = b && b.R && b.R.c; if (!c || c.ix !== e.move) return; const id = b.spec.id; if (!VO.ids.includes(id)) return;
      for (let i = WARN.length - 1; i >= 0; i--) if (WARN[i].b === b) { cut(WARN[i].v); WARN.splice(i, 1); }
      while (WARN.length >= 2) cut(WARN.shift().v);
      const lead = c.M.w + VO.first(c.subs), w = { b, c, id, lead, v: null, seen: 0, still: 0, hit: 0, moved: -1 }; WARN.push(w); if (!audible()) return;
      w.v = voice(warnBuf(id, c.ix, lead), hear(b.m.x, b.m.y), 1, 0); e.heard = !!w.v; }
    /* every frame: a dropped cast is silent at once; the sound keeps to the cast's clock; each part of the attack lands with a blow */
    function warnTick(dt) {
      for (let i = WARN.length - 1; i >= 0; i--) { const w = WARN[i], c = w.c, b = w.b;
        if (c.dead || b.R.c !== c || b.m.dead || b.m.afGone) { cut(w.v); WARN.splice(i, 1); continue; }
        if (c.subs) { let n = 0; for (const s of c.subs) if (s.on) n++; if (n > w.hit) { w.hit = n; blow(w); } }
        if (c.ph > 1) { WARN.splice(i, 1); continue; }
        if (c.t >= w.lead - 0.02) continue;                                   /* (it has said what it had to say) */
        if (c.t === w.moved) { w.still += dt; if (w.still > 0.1 && w.v) { cut(w.v); w.v = null; } continue; }
        w.moved = c.t; w.still = 0; w.seen -= dt; const at = w.v ? ctx.currentTime - w.v.t0 : -9;
        if (Math.abs(at - c.t) > 0.11 && w.seen <= 0 && audible()) { cut(w.v); w.v = voice(warnBuf(w.id, c.ix, w.lead), hear(b.m.x, b.m.y), 1, c.t); w.seen = 0.3; } }
    }
    function blow(w) { const h = hear(w.b.m.x, w.b.m.y); for (let i = BLOWS.length - 1; i >= 0; i--) if (BLOWS[i].over) BLOWS.splice(i, 1); while (BLOWS.length >= 2) cut(BLOWS.shift()); const v = voice(sound(w.id + ':blow', () => VO.blow(w.id)), h, 0.9, 0); if (v) BLOWS.push(v); }
    function call(id, o, vol, rate) { const buf = sound(id + ':call', () => VO.arrive(id)); if (!buf) return false; if (callV) cut(callV); const h = o && o.x != null ? { k: Math.max(0.35, hear(o.x, o.y).k), pan: hear(o.x, o.y).pan } : { k: 1, pan: 0 }; callV = voice(buf, h, vol, 0, rate); if (callV) callV.id = id; return !!callV; }      /* (a call carries: never less than a third) */
    /* one sound a call, a fifth of a second apart, while a boss has a body near by: its first wind-up must not be the one that waits */
    function ready() { const B = made.bosses; if (!VO || !ctx || !B || !B.bodies) return; for (const b of B.bodies()) { const id = b.spec.id; if (!VO.ids.includes(id)) continue; const L = b.vo || (b.vo = b.spec.moves.map((m, ix) => VO.lead(b.spec, ix)));
        if (!SND.has(id + ':blow')) { sound(id + ':blow', () => VO.blow(id)); return; } for (let ix = 0; ix < 6; ix++) if (!SND.has(warnKey(id, ix, L[ix]))) { warnBuf(id, ix, L[ix]); return; } }
      if (SND.size > 26) for (const k of SND.keys()) { SND.delete(k); if (SND.size <= 26) break; } }      /* (three bosses' worth, some 2 MB, at most) */
    const quiet = () => { for (const w of WARN) { cut(w.v); w.v = null; } while (BLOWS.length) cut(BLOWS.pop()); cut(callV); callV = null; };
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
      if (name === 'arrive') { hush(o.s || 5); dipSong(0.12, o.s || 5); const id = bossId(o.boss), ok = play(A => { A.hiss(70, 0.7, 2.6, 0.9); A.tone(46, 38, 2.4, 'sine', 0.5, 0.2); A.hiss(260, 0.8, 1.4, 0.35, 0.1); }, Object.assign({ reach: 90 }, o)); if (ok && VO && VO.ids.includes(id)) callT = { id, o, t: 1.2 }; return ok; }      /* (the call itself 1.2 s after the ground: update()) */
      if (name === 'retreat') return !!VO && audible() && call(bossId(o.boss), o, 0.75, 0.86);      /* (its own voice, lower and softer: beaten back) */
      if (name === 'chime') return play(A => { A.tone(1568, 1568, 0.7, 'sine', 0.35); A.tone(2349, 2349, 0.5, 'sine', 0.16, 0.05); }, o);
      if (name === 'spent') return play(A => { A.tone(196, 185, 1.2, 'sine', 0.45); A.tone(98, 98, 1.4, 'sine', 0.25); }, o);
      if (name === 'camp') return play(A => { A.tone(523, 523, 0.3, 'sine', 0.3); A.tone(659, 659, 0.3, 'sine', 0.3, 0.12); A.tone(784, 784, 0.6, 'sine', 0.3, 0.24); }, o);
      if (name === 'thud') return play(A => { A.tone(90, 45, 0.25, 'sine', 0.7); A.hiss(200, 0.8, 0.12, 0.4); }, o);
      const m = MOTIF[name]; return m ? play(m, o) : false;
    }
    /* loud only while the stage is really being played: a paused stage sends no updates */
    function watch() { if (gone || !ctx) return; const playing = performance.now() - lastTick < 450, tgt = playing && soundOn() ? LEVEL : 0; if (tgt !== level) { if (!tgt) quiet(); level = tgt; ramp(master.gain, tgt, tgt ? 0.6 : 0.25); } }
    const wake = () => { if (ctx && !gone && ctx.state !== 'running' && ctx.state !== 'closed' && soundOn()) { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } };      /* (an iPhone says 'interrupted' after a call or a locked screen, not 'suspended') */
    const offs = [];
    const api = {
      cue, def(name, fn) { if (typeof name === 'string' && typeof fn === 'function') DEFS[name] = fn; }, hush, bed: setBed,
      life(on) { lifeOn = !!on; }, song(k) { if (!gone && started) setSong(k || null); },   /* (the wildlife's own sparse calls, on or off: a scene that wants the air to itself) */
      beds: BEDS, motifs: Object.keys(MOTIF),
      state: () => ({ ctx: ctx ? ctx.state : 'none', on: soundOn(), level, d: cur ? cur.d : 0, want, beds: beds.length, nodes: live.size, hush: hushT > 0, warn: WARN.map(w => ({ boss: w.id, move: w.c.ix, lead: w.lead, on: !!(w.v && !w.v.over && !w.v.cut) })), blows: BLOWS.filter(v => !v.over && !v.cut).length, call: !!(callV && !callV.over && !callV.cut), kept: SND.size }),
      start() {
        started = true; { const m = MU(); if (m && m.force) m.force(null); }   /* (no song behind the loading picture: the forest's own begins with play, af:enter) */
        setSong(null); if (!context()) return; wake();
        if (typeof window !== 'undefined') for (const ev of ['pointerup', 'touchend', 'keydown']) { window.addEventListener(ev, wake, { capture: true, passive: true }); offs.push(() => window.removeEventListener(ev, wake, { capture: true })); }
        timer = setInterval(watch, 200); lastTick = performance.now();
        setBed(want || (AF.game && AF.game.where ? AF.game.where().d : 1));
      },
      update(dt) { lastTick = performance.now(); if (!ctx || gone) return; if (WARN.length) warnTick(dt || 1 / 60); if (callT && (callT.t -= dt || 1 / 60) <= 0) { const q = callT; callT = null; call(q.id, q.o, 1); } },
      slow(dt) {
        if (!ctx || gone) return; ready();
        if (hushT > 0) { hushT -= dt; if (hushT <= 0) { hushGain = 1; for (const b of beds) ramp(b.lifeBus.gain, 1, 2.5); dipSong(SONG_K, 1e6); } }
        if ((songT -= dt) <= 0) { songT = 2; if (!(hushT > 0)) dipSong(SONG_K, 1e6); }   /* (kept under the bed: the song's own engine may have started since) */
        if (!cur || !lifeOn || !audible() || hushT > 0) return;
        for (const c of cur.calls) { c.t -= dt; if (c.t <= 0) { c.t = rnd(c.lo, c.hi); const m = MOTIF[c.m]; if (m) play(m, { vol: rnd(0.5, 1), x: me.x + rnd(-16, 16), y: me.y + rnd(-10, 10), reach: 60 }); } }
      },
      destroy() { gone = true; { const m = MU(); if (m) { if (m.force) m.force(undefined); if (song) m.release(song); m.duck(1, 0); } song = null; } clearInterval(timer); for (const f of offs) f(); offs.length = 0; for (const b of beds.slice()) freeBed(b); WARN.length = BLOWS.length = 0; callV = callT = null; SND.clear(); for (const n of Array.from(live)) drop(n); cur = null;
        if (ctx) { try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.value = 0; } catch (e) {} try { ctx.suspend(); } catch (e) {} } },
    };
    AF.on('af:district', o => { if (o && o.d) setBed(o.d); });
    AF.on('af:enter', o => { const m = MU(); if (m && m.force) m.force(undefined); setSong(song); if (o && o.d) setBed(o.d); });
    AF.on('af:camp:enter', o => { if (o && o.first) cue('camp'); });
    /* the hunt director (30h): an arrival is told 5 s ahead where the party can hear it (its district, or within earshot of the
       flock that bolts from the arena): the wildlife falls silent, the ground rumbles, the species calls. A retreat is its call */
    AF.on('af:boss:cast', onCast);
    AF.on('af:hunt:dead', e => { if (e && callV && callV.id === bossId(e.sp)) cut(callV); if (e && callT && bossId(e.sp) === callT.id) callT = null; });      /* (no call from the dead) */
    const near = (e, f) => { const here = AF.game && AF.game.where ? AF.game.where().d : 0; return (e.to && e.to === here) || (e.d && e.d === here) || (f && Math.hypot(f.x - me.x, f.y - me.y) < 90); };
    AF.on('af:hunt:arrive', e => { if (!e) return; const f = e.flock || null; if (!near(e, f)) return; const s = Math.max(2, Math.min(8, (e.in > 0 ? e.in : 5000) / 1000)); cue('arrive', { boss: e.call != null ? e.call : e.sp, x: f ? f.x : undefined, y: f ? f.y : undefined, s, reach: 240 }); });
    AF.on('af:hunt:flee', e => { if (!e || !near(e, null)) return; cue('retreat', { boss: e.key != null ? e.key : e.sp }); });
    return api;
  });
  AF.audioBeds = BEDS;
})();
