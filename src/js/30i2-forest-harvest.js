/* ---------- AF economy 2/3: the harvest (mining), and what kills pay (docs/FOREST.md, Corrections W6) ----------
   YIELDS  AF_ECON.Y is the brief's numbers and nothing else: reach 2.25 m, strikes at 0.20 / 0.55 / 0.95 s (AF_DATA.defaults),
           ordinary ore back in 180 s, rich in 360 s, herbs and mushrooms in 90 s; an ordinary seam gives 2 gems of its own element
           and one upgrade stone, a rich seam 4 (flawless) with the stone and a high-grade catalyst, every third ordinary harvest a
           catalyst as well; a kill gives its species' part and a binding fibre, a second part one time in four, every fifth kill a
           refined part to choose; a boss its trophy, 3 catalysts and 4 ordinary parts to choose.
           The pure tables: AF_ECON.oreYield(site, nth), killYield(sp, second), bossYield(boss).
   MINING  the harvest part of the `economy` module (AF_ECON.harvest(X, made)). A seam is one of AF.sites() (144; this pass plays
           the 36 of AF_ECON.DISTRICTS). mine(ix) is the one way in (the interact action: key G / pad X / a tap on the ore or the HUD's
           own button, 30j2, which this registers with; without a HUD the key and a tap on the ore): nothing else starts it, so no Anima, prop or area attack can.
             canMine(ix)   ready, within 2.25 m, on the pet's own surface, facing it; not dodging, riding, in the air or down.
             the strikes   three, at the survey's times on the stage clock (g.t: a pause holds them). Each: the pet's own attack
                           pose at the ore, spark chips, a chip sound. A dodge, a hit taken, stepping out of reach, another
                           surface, a knockout before the last blow: cancelled, nothing spent, the seam untouched.
             the last blow one step through AF_ECON.grant: the seam still ready and of the same generation, the pet still in
                           reach (guard); the whole payload into the bag, or whole into the overflow inbox, or (both full)
                           refused and the seam left live; its return time set on AF.clock, its generation raised, the
                           ordinary-harvest count raised. The id is m.<seam>.<generation>: a double tap, a stale callback, a
                           replay after a reload asks for an id already spent.
           A seam's timer is an absolute AF.clock value in the save (eco.due): a clock set back cannot re-arm it, an hour away
           brings every due seam back at once (af:site:ready, late ticks included).
   KILLS   af:pop:dead / af:kill { slot, gen, sp, x, y, loot, base, xp, coin } -> the species' part and fibre, id k.<slot>.<gen>
           (the slot's generation makes a kill unique across streaming and reload); loot: false (an evacuation, a clash) pays
           nothing. af:hunt:dead { rk, reward, sp } -> the trophy and catalysts, id rk, only when reward is true.
           Base experience and coins stay the engine's own rule: the module that owns the kill hook pays them; when the event
           says base: true (or no population module is there and the engine asks economy.engine.onKill) they are paid here by
           the same rule (gainXP(m.xp), the Tower's coin roll).
   Drawing is plain for now (pass 3 brings the art): a seam is a rock with shards in its element's colour (a rich one larger, with
   a pale ring); a spent one is a hollow socket and answers with a deep chime. ---------- */
(() => {
  const E = AF_ECON, D = AF.D, DEF = D.defaults, hyp = Math.hypot;
  const Y = { reachM: 2.25, hits: DEF.mineHitsS.slice(), oreS: DEF.oreS, richS: DEF.richOreS, gatherS: DEF.herbS, gems: 2, richGems: 4, catEvery: 3, part2: 0.25, refEvery: 5, bossCats: 3, bossParts: 4, faceCos: 0.34 /* within 70 degrees */, floorM: 1.5 };
  E.Y = Y;
  /* the districts whose seams are in play (pass 1: the slice; pass 2: all twelve) */
  E.DISTRICTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];   /* (vNEXT WAY: all twelve; the packs go into all of them in the same version) */
  const inPlay = s => !!s.way || E.DISTRICTS.indexOf(s.d) >= 0;
  /* (vNEXT WAY) every seam there is: the survey's 144 and, numbered on, those along the passages (30e3): mined and paid alike, twice as long in coming back */
  let ALLS = null; E.sites = () => ALLS || (ALLS = typeof AF_WAY !== 'undefined' ? AF.sites().concat(AF_WAY.seams()) : AF.sites());
  E.backS = s => (s.rich ? Y.richS : Y.oreS) * (s.way ? AF_WAY.SEAM_K : 1);
  /* ---- the pure tables ---- */
  /* nth: which ordinary harvest this is, counted from 1 (ignored for a rich seam); bonus: the district's bonus gem is armed (pass 2) */
  E.oreYield = (site, nth, bonus) => {
    const out = site.rich ? [[E.gemOf(site.el, 2), Y.richGems], ['af_stone', 1], ['af_cat2', 1]] : [[E.gemOf(site.el, 1), Y.gems], ['af_stone', 1]];
    if (!site.rich && nth > 0 && nth % Y.catEvery === 0) out.push(['af_cat', 1]);
    if (bonus && site.rich) out[0][1] += 1;
    return out; };
  E.killYield = (sp, second) => [[E.partOf(sp), second ? 2 : 1], ['af_fibre', 1]];
  E.bossYield = boss => [[E.trophyOf(boss), 1], ['af_cat', Y.bossCats]];
  const spIx = v => (typeof v === 'number' ? (D.species[v] ? v : -1) : D.species.findIndex(s => s.id === v || s.mon === v));
  const bossIx = v => (typeof v === 'number' ? (D.bosses[v] ? v : -1) : D.bosses.findIndex(b => b.id === v));
  const now = () => AF.clock.now();
  /* is a seam ready: no return time, or one that has passed */
  E.siteReady = ix => { const e = E.eco(); return !!e && !(e.due[ix] > now()); };
  E.siteDue = ix => { const e = E.eco(); return e && e.due[ix] > now() ? e.due[ix] : 0; };
  /* the last blow, as one step. inReach: the range test at that moment (null in a test without a stage). -> grant's answer + list */
  E.harvest1 = (ix, inReach) => {
    const e = E.eco(), site = E.sites()[ix]; if (!e || !site) return { ok: false, why: 'bad' };
    const gen = e.gen[ix] | 0, tx = 'm.' + ix + '.' + gen, list = E.oreYield(site, site.rich ? 0 : e.ore + 1, false);
    const r = E.grant(tx, list, { why: 'mine', guard: q => !(q.due[ix] > now()) && (q.gen[ix] | 0) === gen && (!inReach || inReach()),
      then: q => { q.gen[ix] = gen + 1; q.due[ix] = now() + E.backS(site) * 1000; if (!site.rich) q.ore++; } });
    r.tx = tx; r.list = list; return r; };
  /* a kill's pay, as one step: the part and fibre, a second part one time in four from the drops' own saved dice, the count of
     eligible kills, every fifth a refined part to choose */
  E.kill1 = (tx, sp) => {
    const e = E.eco(); if (!e || sp < 0) return { ok: false, why: 'bad' };
    if (AF.tx.seen(tx)) return { ok: false, dup: true, why: 'dup' };   /* (before the dice are touched: a replay rolls nothing) */
    const dice = AF.dice(e.dice, true), second = dice.next() < Y.part2, list = E.killYield(sp, second);
    const r = E.grant(tx, list, { why: 'kill', then: q => { q.dice = dice.s; q.kills++; if (q.kills % Y.refEvery === 0) E.offer(q, tx, 'ref', E.refKey(sp), 1); } });
    r.tx = tx; r.list = list; r.choice = r.ok && e.kills % Y.refEvery === 0; return r; };
  E.boss1 = (tx, boss) => {
    const e = E.eco(); if (!e || boss < 0) return { ok: false, why: 'bad' };
    const list = E.bossYield(boss), r = E.grant(tx, list, { why: 'boss', now: true, then: q => { E.offer(q, tx, 'boss', 'part', Y.bossParts); } });
    r.tx = tx; r.list = list; return r; };

  /* ---------- the module's harvest part ---------- */
  E.harvest = (X, made) => {
    const me = X.me, g = X.g, REACH = AF.m(Y.reachM), SITES = E.sites(), LIVE = SITES.filter(inPlay);
    const snd = (k, a, b) => { try { const s = (X.sfx && X.sfx[k]) ? X.sfx : typeof sfx !== 'undefined' ? sfx : null; if (s && s[k]) s[k](a, b); else AF.miss('sfx.' + k); } catch (e) { AF.miss('sfx.' + k + ': ' + e.message); } };
    let mine = null, lastHit = null /* (FA-props: the last blow on a seam) */, lastKill = new Map(), tell = 0, near = -1, nearD = 9, waiting = null, offHud = null;
    const body = new Map();
    const world = () => made.world || null;
    function bodyOf(s) { let b = body.get(s.ix); if (!b) { b = { x: s.x, y: s.y, af: { z: s.z } }; const w = world(); if (w && w.place) { try { w.place(b, s.x, s.y, s.z); } catch (e) {} } body.set(s.ix, b); } return b; }
    function sameSurface(s) { const w = world(); if (!w || !w.zOf) return true; try { const b = bodyOf(s); return (me.fl | 0) === (b.fl | 0) && Math.abs(w.zOf(me) - w.zOf(b)) <= Y.floorM; } catch (e) { return true; } }
    const dist = s => hyp(me.x - s.x, me.y - s.y);
    const facing = s => { const dx = s.x - me.x, dy = s.y - me.y, d = hyp(dx, dy); if (d < 0.25) return true; const a = hyp(me.ax, me.ay) || 1; return (dx * me.ax + dy * me.ay) / (d * a) >= Y.faceCos; };
    const busy = () => !!(me.dead || g.over || g.won || me.dodge || me.ride || me.leap || me.jump || me.dash || me.z > 0.05);
    const inReach = s => dist(s) <= REACH + 1e-6 && sameSurface(s);
    /* why a seam cannot be mined now ('' = it can) */
    function why(ix) { const s = SITES[ix]; if (!s || !inPlay(s)) return 'none'; if (mine) return 'busy'; if (busy()) return 'state'; if (dist(s) > REACH + 1e-6) return 'far'; if (!sameSurface(s)) return 'floor'; if (!facing(s)) return 'face'; if (!E.siteReady(ix)) return 'spent'; return ''; }
    const STAY = 0.35, HOLD = 1.4;
    const canMine = ix => why(ix) === '';
    function start(ix) {
      const w = why(ix);
      if (w === 'spent') { spentTell(SITES[ix]); return false; }
      if (w) return false;
      mine = { ix, t0: g.t, hit: 0, hurt: me.hurtT, off: 0 };
      AF.emit('af:mine:start', { site: ix, id: SITES[ix].id });
      return true;
    }
    function cancel(reason) { const m = mine; if (!m) return; mine = null; AF.emit('af:mine:cancel', { site: m.ix, why: reason, hit: m.hit }); try { X.text(me.x, me.y - 1.1, 'Stopped', '#C9CED6', 12); } catch (e) {} }
    function spentTell(s) { if (g.t - tell < 0.6) return; tell = g.t; snd('chime', 98, 0.7); const due = E.siteDue(s.ix), sec = Math.ceil((due - now()) / 1000); try { X.text(s.x, s.y - 0.9, 'Spent · ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), '#9AA3AE', 13); } catch (e) {} }
    function strike(m, n) {
      const s = SITES[m.ix], col = E.EL_C[s.el][0];
      try { if (typeof ATK_POSE !== 'undefined' && me.atk && typeof formOf === 'function') { const P = X.party()[X.partyCur()].p; ATK_POSE.fire(me.atk, g.t, 0.28, s.x - me.x, s.y - me.y, null, formOf(P), me.face < 0 ? -1 : 1); } } catch (e) {}
      if (s.x !== me.x) me.face = s.x < me.x ? -1 : 1;
      const few = typeof st !== 'undefined' && st && st.lowFx;
      lastHit = { ix: s.ix, t: g.t, n }; if (typeof AF_PROPS !== 'undefined') AF_PROPS.chips(X, s, n, col);   /* (FA-props) */
      try { X.sparks(s.x, s.y - 0.25, col, few ? 4 : 9, 5); X.sparks(s.x, s.y - 0.25, '#FFF6D0', few ? 2 : 4, 3.5); if (!(typeof reduceMotion !== 'undefined' && reduceMotion)) X.shake(n === 2 ? 4 : 2, 0.1); } catch (e) {}
      snd(n === 2 ? 'crack' : 'dig');
      AF.emit('af:mine:hit', { site: m.ix, n: n + 1 });
    }
    function finish(m) {
      const s = SITES[m.ix], r = E.harvest1(m.ix, () => inReach(s) && !me.dead);
      mine = null;
      if (!r.ok) { if (r.why === 'refused' && E.siteReady(m.ix)) { try { X.text(me.x, me.y - 1.2, 'Bag full', '#FF9F6B', 14); } catch (e) {} snd('wrong'); AF.emit('af:mine:cancel', { site: m.ix, why: 'full', hit: 3 }); } else AF.emit('af:mine:cancel', { site: m.ix, why: r.why || 'late', hit: 3 }); return; }
      snd('chime', 131, 0.8);   /* the deep chime of a seam going hollow */
      try { X.ring(s.x, s.y, 0.2, 1.3, 0.35, E.EL_C[s.el][0], 0.12); r.list.forEach((q, i) => X.text(s.x, s.y - 0.8 - i * 0.42, '+' + q[1] + ' ' + E.name(q[0]), i ? '#EFE6D6' : E.EL_C[s.el][0], 13)); if (r.queued) X.text(me.x, me.y - 1.2, 'Bag full: kept in the inbox', '#FFE9A0', 13); } catch (e) {}
      AF.emit('af:mine:done', { site: m.ix, id: s.id, tx: r.tx, list: r.list, queued: r.queued, dueAt: E.siteDue(m.ix) });
      track(m.ix);
    }
    /* seams on their timers, watched for af:site:ready */
    function track(ix) { const e = E.eco(); if (!e || !(e.due[ix] > 0)) return; if (!waiting) waiting = new Set(); waiting.add(ix); }
    function ticks() { const e = E.eco(); if (!e || !waiting || !waiting.size) return; const t = now(); for (const ix of Array.from(waiting)) if (!(e.due[ix] > t)) { waiting.delete(ix); delete e.due[ix]; AF.emit('af:site:ready', { site: ix, id: SITES[ix].id }); } }
    /* ---- kills ---- */
    function basePay(e) { try { if (e.xp > 0 && X.gainXP) X.gainXP(e.xp, e.x, e.y); const c = fin(e.coin) ? e.coin : 0.4, n = Math.random() < c * 0.7 ? 1 + (Math.random() < 0.25 ? 1 : 0) : 0; for (let i = 0; i < n; i++) X.drop('coin', e.x, e.y); } catch (er) {} }
    const fin = v => typeof v === 'number' && isFinite(v);
    function onDead(e) {
      if (!e) return; const sp = spIx(e.sp);
      if (e.base === true && !e.basePaid) { e.basePaid = true; basePay(e); }
      if (e.loot === false || sp < 0) return;
      let tx = e.tx;
      if (!tx) { let gen = e.gen; if (gen == null && fin(e.slot) && made.pop && made.pop.slot) { try { gen = (made.pop.slot(e.slot) || {}).gen; } catch (er) {} }
        if (fin(e.slot) && fin(gen)) tx = 'k.' + e.slot + '.' + gen;
        else { const k = fin(e.slot) ? e.slot : -1, t = now(); if (k >= 0 && lastKill.has(k) && t - lastKill.get(k) < 1000) return; lastKill.set(k, t); tx = AF.tx.next('kill'); } }
      const r = E.kill1(tx, sp); if (!r.ok) return;
      try { const x = fin(e.x) ? e.x : me.x, y = fin(e.y) ? e.y : me.y; r.list.forEach((q, i) => X.text(x, y - 0.5 - i * 0.4, '+' + q[1] + ' ' + E.name(q[0]), '#EFE6D6', 12)); if (r.choice) { X.text(me.x, me.y - 1.4, 'A refined part to choose', '#FFE9A0', 13); snd('sparkle'); } } catch (er) {}
    }
    function onBoss(e) {
      if (!e || e.reward !== true || typeof e.rk !== 'string') return; const b = bossIx(e.sp != null ? e.sp : e.key);
      const r = E.boss1(e.rk, b); if (!r.ok) return;
      try { X.banner('TROPHY', E.name(E.trophyOf(b)) + ' · 3 catalysts · 4 parts to choose', '#FFE9A0', 2.6, true); snd('fanfare'); } catch (er) {}
    }
    AF.on('af:pop:dead', onDead); AF.on('af:kill', onDead); AF.on('af:hunt:dead', onBoss);
    AF.on('af:grant', e => { if (e && e.why === 'auto') try { X.text(me.x, me.y - 1.7, 'Chosen for you: ' + E.text(e.list), '#FFE9A0', 13); } catch (er) {} });   /* (AF-int: a reward left waiting too long) */
    AF.on('af:camp:enter', () => { E.claim(); });
    /* ---- drawing (plain) ---- */
    function drawSite(c, s) {
      const T = X.Tz(), x = X.sx(s.x), y = X.sy(s.y), W = X.W(), H = X.H(); if (x < -T * 2 || x > W + T * 2 || y < -T * 2 || y > H + T * 2) return;
      const ready = E.siteReady(s.ix), col = E.EL_C[s.el], k = s.rich ? 1.3 : 1, r = T * 0.42 * k;
      c.save(); c.translate(x, y); c.lineJoin = 'round';
      /*<FA-props>*/ const w0 = world(), art = typeof AF_PROPS !== 'undefined' && AF_PROPS.drawOre(c, X, s, w0 && w0.band ? w0.band(s.d) : '', { ready, left: ready ? 0 : (E.siteDue(s.ix) - now()) / (E.backS(s) * 1000), hit: lastHit && lastHit.ix === s.ix ? g.t - lastHit.t : 9, n: mine && mine.ix === s.ix ? mine.hit : 0 }), up = art ? T * (s.rich ? 1.75 : 1.4) : r * 1.9; if (!art) {
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, r * 0.35, r * 1.25, r * 0.5, 0, 0, 6.283); c.fill();
      if (s.rich && ready) { c.strokeStyle = 'rgba(255,240,190,.75)'; c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); c.ellipse(0, r * 0.35, r * 1.5, r * 0.62, 0, 0, 6.283); c.stroke(); }
      c.lineWidth = Math.max(1.5, T * 0.045); c.strokeStyle = '#2E2A30';
      c.fillStyle = ready ? '#7C8490' : '#5E636C'; c.beginPath(); c.moveTo(-r * 1.05, r * 0.4); c.lineTo(-r * 0.8, -r * 0.35); c.lineTo(-r * 0.2, -r * 0.7); c.lineTo(r * 0.6, -r * 0.5); c.lineTo(r * 1.05, r * 0.1); c.lineTo(r * 0.8, r * 0.5); c.lineTo(-r * 0.6, r * 0.55); c.closePath(); c.fill(); c.stroke();
      if (ready) { const n = s.rich ? 5 : 3; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (s.rich ? 0.42 : 0.55), bx = Math.sin(a) * r * 0.75, by = -r * 0.35 + Math.abs(a) * r * 0.25, h = r * (i === (n - 1) / 2 ? 1.25 : 0.9), w = r * 0.26;
          c.save(); c.translate(bx, by); c.rotate(a * 0.9); c.fillStyle = col[0]; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * 0.7, -h * 0.75); c.lineTo(0, -h); c.lineTo(w * 0.7, -h * 0.75); c.lineTo(w, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(-w * 0.5, -h * 0.1); c.lineTo(-w * 0.35, -h * 0.72); c.lineTo(0, -h * 0.9); c.lineTo(0, -h * 0.1); c.closePath(); c.fill(); c.restore(); }
        c.save(); E.icon(c, E.gemOf(s.el, s.rich ? 2 : 1), r * 0.05, r * 0.12, r * 0.3); c.restore(); }
      else { /* the hollow socket */ c.fillStyle = '#17141A'; c.beginPath(); c.ellipse(0, -r * 0.12, r * 0.5, r * 0.3, 0, 0, 6.283); c.fill(); c.stroke(); c.strokeStyle = col[1]; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(0, -r * 0.12, r * 0.3, r * 0.16, 0, 0.3, 2.6); c.stroke(); c.globalAlpha = 1; } }
      /*</FA-props>*/
      if (mine && mine.ix === s.ix) { const u = Math.min(1, (g.t - mine.t0) / Y.hits[2]); c.strokeStyle = '#FFE9A0'; c.lineWidth = Math.max(2, T * 0.07); c.beginPath(); c.arc(0, -up, r * 0.42, -1.5708, -1.5708 + u * 6.283); c.stroke(); for (let i = 0; i < 3; i++) { c.fillStyle = i < mine.hit ? '#FFE9A0' : 'rgba(255,255,255,.35)'; c.beginPath(); c.arc((i - 1) * r * 0.36, -up, r * 0.09, 0, 6.283); c.fill(); } }
      else if (near === s.ix && !mine && !made.map) {   /* (a plain label only where there is no HUD to carry the button) */ const ok = ready && canMine(s.ix), lab = ready ? 'Mine' : 'Spent'; c.font = `800 ${Math.max(11, Math.round(T * 0.26))}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const tw = c.measureText(lab).width + T * 0.3, th = T * 0.4, ty = -r * 2.05;
        c.globalAlpha = ok ? 1 : 0.6; c.fillStyle = ok ? '#FFE9A0' : '#C9CED6'; c.strokeStyle = '#2E2A30'; c.beginPath(); if (c.roundRect) c.roundRect(-tw / 2, ty - th / 2, tw, th, th / 2); else c.rect(-tw / 2, ty - th / 2, tw, th); c.fill(); c.stroke(); c.fillStyle = '#2E2A30'; c.fillText(lab, 0, ty + 1); c.globalAlpha = 1; }
      c.restore();
    }
    /* what the interact button says of the nearest seam: Mine when it can be mined, dimmed with the reason when not; a spent one
       answers a press with its deep chime and the time left */
    const NOTE = { far: 'Step closer', face: 'Face the ore', state: 'Not now', busy: 'Not now' };
    function offerNow() { if (near < 0 || mine) return null; const s = SITES[near], w = why(near), spent = !E.siteReady(near);
      return { d: nearD, ready: w === '' || w === 'spent', label: spent ? 'Spent' : 'Mine', kind: 'mine', col: spent ? '#9AA3AE' : '', note: NOTE[w] || '', at: { x: s.x, y: s.y } }; }
    function pressed() { return near >= 0 && !mine ? start(near) : false; }
    const DRAW = new Map(LIVE.map(s => [s.ix, { draw(c) { drawSite(c, s); } }]));
    const part = {
      sites: LIVE, canMine, why, mine: start, mining: () => (mine ? { site: mine.ix, t: g.t - mine.t0, hit: mine.hit } : null), cancel,
      site(ix) { const s = SITES[ix]; if (!s) return null; const due = E.siteDue(ix); return { ix, id: s.id, d: s.d, x: s.x, y: s.y, z: s.z, el: s.el, rich: s.rich, live: inPlay(s), ready: !due, dueAt: due, bonus: false }; },
      nearest: () => (near >= 0 ? { site: near, d: nearD } : null),
      start() { const e = E.eco(); if (e) for (const k in e.due) track(+k); ticks(); E.claim();
        /* (30j2: a provider registered once; it is asked every frame, after this module's update) */
        const hud = made.map && made.map.hud; if (hud && hud.offer) offHud = hud.offer({ id: 'mine', kind: 'mine', label: 'Mine', can: () => offerNow() || false, act: () => pressed() }); },
      update() {
        /* the nearest seam in reach on this surface: what the interact action means here */
        near = -1; nearD = 9; for (let i = 0; i < LIVE.length; i++) { const s = LIVE[i], dd = hyp(me.x - s.x, me.y - s.y); if (dd <= REACH + 0.6 && dd < nearD + 3 && sameSurface(s)) { const q = dd + (E.siteReady(s.ix) ? 0 : 3); if (q < nearD) { nearD = q; near = s.ix; } } }   /* (vNEXT WAY: a spent seam never stands before one that can be mined, nor its button before something to gather) */
        if (near >= 0 && !mine && !offHud) { const I = made.map && made.map.interact; if (I && I.offer) { const o = offerNow(), ix = near; try { I.offer({ key: 'mine:' + ix, kind: 'mine', label: o.label, icon: 'mine', d: o.d, ready: o.ready, note: o.note, go: () => pressed() }); } catch (e) {} } }
        const m = mine; if (!m) return;
        const s = SITES[m.ix];
        if (me.dead || g.over) return cancel('down');
        if (me.dodge) return cancel('dodge');
        /* (P2: a blow that lands puts the next strike off by STAY seconds and no longer ends the work: where a pack never lets up, nothing could be mined. Never put off by more
           than HOLD in all, so three beasts together cannot hold it for good. me.hurtT is the engine's own mark: it counts up, a hit sets it to 0) */
        if (me.hurtT < m.hurt && m.off < HOLD) { const d = Math.min(STAY, HOLD - m.off); m.t0 += d; m.off += d; }
        m.hurt = me.hurtT;
        if (me.ride || me.leap || me.jump) return cancel('air');
        if (!inReach(s)) return cancel(dist(s) > REACH ? 'reach' : 'floor');
        const t = g.t - m.t0;
        while (m.hit < 3 && t >= Y.hits[m.hit]) { strike(m, m.hit); m.hit++; if (m.hit === 3) { finish(m); return; } }
      },
      slow() { ticks(); const e = E.eco(); if (e && e.inbox.length) E.claim(); },
      /* the interact action until the HUD's own button is there (30j2): key G / pad X arrive as 'act'; a tap on a seam in reach */
      key(k, on) { if (k !== 'act' || !on) return false; if (made.map && made.map.interact) return false; if (near < 0 || mine) return false; start(near); return true; },
      tap(x, y) { if (made.map && made.map.interact) return false; if (near < 0 || mine) return false; let w; try { w = X.toWorld(x, y); } catch (e) { return false; } const s = SITES[near]; if (!w || hyp(w[0] - s.x, w[1] - s.y) > 0.9) return false; if (!facing(s)) { const dx = s.x - me.x, dy = s.y - me.y, d = hyp(dx, dy) || 1; me.ax = dx / d; me.ay = dy / d; } start(near); return true; },
      ents() { const out = []; for (let i = 0; i < LIVE.length; i++) { const s = LIVE[i]; if (Math.abs(s.x - me.x) < 30 && Math.abs(s.y - me.y) < 30) out.push([s.y, DRAW.get(s.ix)]); } /*<FA-props>*/ if (typeof AF_PROPS !== 'undefined' && !made.way /* (vNEXT WAY: 30e3 draws them, it knows which are picked) */) AF_PROPS.patchEnts(X, world(), out, null); /*</FA-props>*/ return out; },
      /* (only when no population module answers the engine's kill hook: a forest body's base pay and its parts) */
      onKill(m, big, how) { if (!m || !m.af || m.af.kind !== 'mon') return false; const a = m.af, sp = spIx(a.sp != null ? a.sp : m.type);
        try { X.sparks(m.x, m.y, m.color || '#FFFFFF', 10, 5); X.ring(m.x, m.y, 0.2, m.r * 2.6, 0.3, '#FFFFFF', 0.12); snd('pop'); } catch (e) {}
        AF.emit('af:pop:dead', { slot: a.slot, gen: a.gen, sp, x: m.x, y: m.y, fl: m.fl | 0, loot: a.loot !== false, base: true, xp: m.xp, coin: (typeof MON !== 'undefined' && MON[m.type] ? MON[m.type].coin : 0.4), by: how || '' }); return true; },
      destroy() { mine = null; if (offHud) { offHud(); offHud = null; } body.clear(); lastKill.clear(); },
    };
    return part;
  };
})();
