/* ---------- music: the player's own songs, built into the game (MUSIC_DATA) and played through Web Audio ----------
   Carta Misteriosa plays over the world map on the Adventure screen, in rift puzzles and in the zodiac gates;
   Welcome to Town plays in Cocopets Town; Exploratory World plays in the house, with the pets; each rift's own song in its dungeons, and a random one of those on each Tower floor;
   Triumph of the Hero for every boss, the rifts' three and the Tower's. Each loops while the player stays, fades out on
   leaving, and crossfades into the next.
   The Claude build decodes each song from the page itself when it is wanted. The website build STREAMS its files (v641): two
   <audio> elements, one fading into the other, play them through the same engine. A song decoded whole took 55 to 92 MB
   (four minutes of stereo floats) and two were kept, up to 165 MB: the Belfry's is the longest, and an iPhone closed the
   page. Streamed, a song takes a few MB. Where an element cannot play it, that song is decoded as before (one kept). Phones let a page make sound only after a tap, so the sound engine starts (and
   resumes) on taps; an iPhone is told the page plays music, so its silent switch does not mute it. */
const music = (() => {
  const VOL = 0.6, FADE = 1.2;
  let ctx = null, master = null, cur = null, src = null, voice = null, buf = {}, decoding = null, forced, level = 0, err = '', primed = false, stream = null, sFail = 0;
  function make() {
    if (ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { err = 'no audio'; return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    // (a 24 kHz engine: the songs are 24 kHz, and a decoded song then takes half the memory)
    try { ctx = EMBED ? new AC({ sampleRate: 24000 }) : new AC(); } catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; err = 'audio ' + e2.name; return; } }
    master = ctx.createGain(); master.gain.value = VOL; master.connect(ctx.destination);
    /* v641: the two players of the streamed songs, each with a level of its own */
    if (!EMBED && window.__MUS_DECODE !== 1) try { stream = [0, 1].map(() => { const a = new Audio(); a.preload = 'auto'; a.loop = true; a.setAttribute('playsinline', ''); const v = ctx.createGain(); v.gain.value = 0; ctx.createMediaElementSource(a).connect(v); v.connect(master); return { a, v, n: 0, primed: false }; }); } catch (e) { stream = null; }
  }
  /* v641: an iPhone lets a page start an <audio> element only from a tap; an element started (or loaded) once in a tap may be started by the page ever after */
  const HUSH = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
  function primeStream() { if (!stream) return; for (const e of stream) { if (!e.primed && !decoding && (!src || src.e !== e)) { e.primed = true; try { const n = e.n; e.a.src = HUSH; const p = e.a.play(); if (p && p.then) p.then(() => { if (e.n === n) e.a.pause(); }, () => {}); } catch (q) {} } }
    if (src && src.e && src.e.a.paused) { try { const p = src.e.a.play(); if (p && p.catch) p.catch(() => {}); } catch (q) {} } else if (cur && !src && !decoding) play(cur); }
  function tap() { make(); if (!ctx) return; if (ctx.state !== 'running') ctx.resume().catch(e => { err = e.name; });
    // (an iPhone also wants a sound started inside the tap itself: a moment of silence does)
    if (!primed) { primed = true; try { const b = ctx.createBuffer(1, 1, ctx.sampleRate), s = ctx.createBufferSource(); s.buffer = b; s.connect(master); s.start(0); } catch (e) {} } primeStream(); }
  // (phones count a tap as leave to make sound when the finger lifts: touchend / pointerup / click, never pointerdown)
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, tap, { capture: true, passive: true }));
  // (the songs come either built into the page, compressed, for the Claude build, or as full-quality files beside the
  // page, for the website build, which leaves MUSIC_DATA out)
  const FILES = { carta: 'music/carta-misteriosa.mp3', explore: 'music/exploratory-world.mp3', triumph: 'music/triumph-of-the-hero.mp3', charge: 'music/champions-charge.mp3',
    belfort: 'music/drowned-belfort.mp3', rift2: 'music/rift-2.mp3', desert: 'music/desert-rose.mp3', hours: 'music/time-after-time.mp3', library: 'music/the-library.mp3', waltz: 'music/waltz-for-the-moon.mp3',
    crown: 'music/quest-for-the-crown.mp3', gates: 'music/anima-gates.mp3', summon: 'music/the-summoning.mp3', town: 'music/welcome-to-town.mp3' };
  const EMBED = typeof MUSIC_DATA !== 'undefined';
  // (the Claude build carries only four songs built in: a song it lacks gives way to the nearest it has)
  const has = k => EMBED ? !!MUSIC_DATA[k] : !!FILES[k], FALL = { belfort: 'charge', rift2: 'charge', desert: 'charge', hours: 'charge', library: 'charge', waltz: 'charge', crown: 'carta', gates: 'carta' };
  const pick = k => !k || has(k) ? k : FALL[k] && has(FALL[k]) ? FALL[k] : null;
  // each rift's own song for its dungeons and trials
  const RIFT_SONG = { belfry: 'belfort', garden: 'rift2', dunes: 'desert', sepulchre: 'hours', library: 'library', moon: 'waltz', threshold: 'crown' /* v484 XC: the Cathedral's sections are puzzles: the quiet puzzle song (its own distant choral note and slow pulse are laid over it by 20zzk) */ };
  // the Tower's floors: one of the rifts' dungeon songs, picked at random as each floor starts (kept for that floor)
  const TOWER_SONGS = ['charge', 'belfort', 'rift2', 'desert', 'hours', 'library', 'waltz'], towerSong = new WeakMap();
  function floorSong(game) { let k = towerSong.get(game); if (!k) { const ok = TOWER_SONGS.filter(has); k = ok[Math.floor(Math.random() * ok.length)] || 'charge'; towerSong.set(game, k); } return k; }
  let held = null;   /* a song held over the stage's own while something lasts: an anima's summoning */
  function bytes(k) { if (!EMBED) return fetch(FILES[k]).then(r => { if (!r.ok) throw new Error('song ' + r.status); return r.arrayBuffer(); });
    const s = atob(MUSIC_DATA[k]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return Promise.resolve(a.buffer); }
  function decode(k) {
    if (buf[k]) return Promise.resolve(buf[k]);
    return bytes(k).then(ab => new Promise((res, rej) => { try { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } }))
      .then(b => { buf[k] = b; const ks = Object.keys(buf); for (const x of ks) if (x !== k && (!EMBED || ks.length > 2)) delete buf[x]; return b; });   /* keep this one (the Claude build's shorter 24 kHz songs: and the one before it) */
  }
  /* which song this moment wants. Outside the games: the world map's, the house's, or none (the other map tabs).
     In the Tower and the rifts: a boss's song while a boss is fought (a rift's boss stage, a Tower guardian once woken, a
     Super Fiend floor), the dungeons' song on fighting floors and rift dungeons and trials, and the map's song in rift
     puzzles and the zodiac gates. The other arcade games keep their own sounds */
  function want() { return pick(want0()); }
  function want0() {
    if (forced !== undefined) return forced;
    if (typeof st === 'undefined' || !st || st.sound === false || document.hidden) return null;
    if (typeof arc !== 'undefined' && !arc.open) held = null;   /* (a summoning never outlasts its game) */
    if (typeof arc !== 'undefined' && arc.open) {
      const D = arc.game && arc.game._dbg, F = D && D.F; if (!F || (arc.state !== 'play' && arc.state !== 'loading' && arc.state !== 'ready')) return null;
      const R = F.rift;
      if (held && arc.state === 'play' && has(held)) return held;
      if (R) { if (R.kind === 'boss') return 'triumph'; if (R.gate || R.kind === 'gate') {   /* (v449, the user: "When you fight the animas in their gates, the music should switch to the song that plays when you summon them") */
          let ph = null; try { ph = D.RIFT.self.mod.S.phase; } catch (e) {}
          const fight = ph === 'boss' || ph === 'won' || (ph == null && D.g && D.g.boss && !D.g.boss.dead && !D.g.won);
          return fight ? (has('summon') ? 'summon' : 'triumph') : 'gates'; }
        let S = null; try { S = RIFT_BY_ID[R.id].stages[R.stage]; } catch (e) {}
        return R.kind === 'fight' || (S && (S.trial || S.song === 'fight')) ? RIFT_SONG[R.id] || 'charge' : 'crown'; }   /* (v525: a puzzle marked song 'fight' plays the dungeons' song: the Rolling Hour) */
      return held && arc.state === 'play' && has(held) ? held : F.fiend || (D.g && D.g.boss && !D.g.won) ? 'triumph' : floorSong(arc.game);
    }
    if (!introEl.hidden || !splashEl.hidden) return null;
    if (mapOpen) return mapTab === 'world' ? 'carta' : null;
    // Welcome to Town plays while the player walks the town; Exploratory World in the house, with the pets
    if (typeof hubActive === 'function' && hubActive() && has('town')) return 'town';
    return 'explore';
  }
  function stop(fade) { if (!src) return; const s = src, v = voice, t = ctx.currentTime;
    if (s.e) { const e = s.e, n = ++e.n; src = voice = null; try { v.gain.cancelScheduledValues(t); v.gain.setValueAtTime(v.gain.value, t); v.gain.linearRampToValueAtTime(0, t + fade); } catch (q) {}
      setTimeout(() => { if (e.n !== n) return; try { e.a.pause(); e.a.src = HUSH; /* lets go of the song */ } catch (q) {} }, fade * 1000 + 80); return; }
    try { v.gain.cancelScheduledValues(t); v.gain.setValueAtTime(v.gain.value, t); v.gain.linearRampToValueAtTime(0, t + fade); s.stop(t + fade + 0.05); } catch (e) {} src = voice = null; }
  function play(k) {
    cur = k; if (decoding === k) return; decoding = k;
    if (stream && sFail < 3) { playStream(k); return; }
    decode(k).then(b => { decoding = null; if (cur !== k || !ctx) return; stop(0.05);
      const s = ctx.createBufferSource(), v = ctx.createGain(), t = ctx.currentTime; s.buffer = b; s.loop = true; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + FADE); s.connect(v); v.connect(master); s.start(t); src = s; voice = v; level = 1; })
      .catch(e => { decoding = null; err = 'decode ' + (e && e.name || e); });
  }
  /* v641: a song from its file, as it comes */
  function playStream(k) { const e = src && src.e === stream[0] ? stream[1] : stream[0].n > stream[1].n ? stream[1] : stream[0], n = ++e.n;
    const no = q => { if (e.n !== n) return; decoding = null; const nm = q && q.name || 'x'; err = 'play ' + nm; if (cur !== k) return; if (nm === 'NotAllowedError' || nm === 'AbortError') return; /* (waits for a tap: primeStream) */ sFail++; if (sFail >= 3) { stream.forEach(z => { try { z.a.pause(); } catch (_) {} }); } play(k); };
    try { const t = ctx.currentTime; e.v.gain.cancelScheduledValues(t); e.v.gain.setValueAtTime(0, t); e.a.src = FILES[k]; const p = e.a.play();
      const go = () => { if (e.n !== n) return; decoding = null; if (cur !== k) { try { e.a.pause(); } catch (_) {} return; } stop(0.05); const t2 = ctx.currentTime; e.v.gain.cancelScheduledValues(t2); e.v.gain.setValueAtTime(0, t2); e.v.gain.linearRampToValueAtTime(1, t2 + FADE); e.primed = true; src = { e }; voice = e.v; level = 1; err = ''; sFail = 0; };
      if (p && p.then) p.then(go, no); else go(); } catch (q) { no(q); } }
  function tick() {
    const w = want();
    if (w === cur) return;
    if (!w) { stop(FADE * 0.7); cur = null; level = 0; return; }
    make(); if (!ctx) return; stop(FADE * 0.7); level = 0; play(w);
  }
  setInterval(tick, 150);
  /* a song wanted but the sound engine not running yet (no tap since the page opened): a small chip asks for a tap */
  let chip = null, waitN = 0;
  setInterval(() => { const stuck = !!cur && (!ctx || ctx.state !== 'running' || (!src && !decoding)); waitN = stuck ? waitN + 1 : 0;
    const show = waitN >= 4;
    if (show && !chip) { chip = document.createElement('div'); chip.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translateX(-50%);z-index:9999;background:rgba(20,18,30,.82);color:#fff;font:600 13px system-ui,sans-serif;padding:6px 12px;border-radius:14px;pointer-events:none;text-align:center'; document.body.appendChild(chip); }
    if (chip) { if (!show) { chip.remove(); chip = null; } else chip.textContent = '♪ Tap for music' + (err ? '  ·  ' + err : ctx ? '  ·  ' + ctx.state : ''); } }, 500);
  /* v468 GB: a hush over the song (k of its level, for dur s, then back): the Gemini Gate's final convergence mutes the soundtrack before the impact */
  function duck(k, dur) { if (!ctx || !master) return; try { const t = ctx.currentTime, gn = master.gain; gn.cancelScheduledValues(t); gn.setValueAtTime(gn.value, t); if (!(k < 1) || !(dur > 0)) { gn.linearRampToValueAtTime(VOL, t + 0.4); return; } gn.linearRampToValueAtTime(VOL * Math.max(0, k), t + 0.25); gn.setValueAtTime(VOL * Math.max(0, k), t + 0.25 + dur); gn.linearRampToValueAtTime(VOL, t + 0.9 + dur); } catch (e) {} }
  return { duck, get track() { return cur; }, get level() { return src ? level : 0; }, get playing() { return !!(src && ctx && ctx.state === 'running' && !(src.e && src.e.a.paused)); }, get streamed() { return !!(src && src.e); }, get err() { return err; }, get state() { return ctx ? ctx.state : 'none'; }, want, force(k) { forced = k; }, has, hold(k) { held = k; }, release(k) { if (!k || held === k) held = null; }, get held() { return held; } };
})();
