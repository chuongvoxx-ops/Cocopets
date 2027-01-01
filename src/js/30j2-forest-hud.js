/* ---------- AF_HUD: Ancient Forest, the forest's own HUD pieces (W7; docs/FOREST.md, Corrections, "W7") ----------
   The map module (30j) makes one of these a visit and draws it over the engine's HUD. Nothing here runs at load.

   THE INTERACT BUTTON   One contextual action, apart from Jump: Mine, Gather, Examine a print, a camp's services, a bonus
     prop. It is NOT the Jump button and never goes through JUMP.offer, so mining can never take a hop away and a hop can
     never start a strike. Touch: its own button over JUMP (JUMP itself becomes TRAVERSE by a device, so both can be there), the
     same round glass as every button of the fight (SLEEK). Keyboard: G. Controller: X.
     (12-arcade binds both to the key 'act'.)
     Who offers:   a module REGISTERS a provider once
                     hud.offer({ id, label, icon, kind, col, can(), act() }) -> off()
                   can() is asked every frame of play: false / null = nothing to do here; a number = offered, that many
                   tiles away; true = offered (0 tiles); or { d, ready, label, icon, note, at: { x, y } } to say more
                   (ready: false shows the button dimmed, and a press is refused with the note). act() runs once per
                   fresh press while that provider's offer is the one shown; false from it = refused.
                   Or it OFFERS FOR A FRAME, as JUMP.offer is used (docs/FOREST.md 5.3):
                     map.interact.offer({ key, kind, label, icon, d, ready, go })       every frame while it applies.
                   The nearest offer wins; at the same distance a ready one, then the earlier one. An offer lives for its
                   frame and the next. Nothing is offered while the pet is down, carried (a ride, a Traverse flight), in a
                   vehicle, or while a sheet is open.
     kinds (look only; label, icon and col may be given outright): mine, gather, examine, camp, use.
   THE HEIGHT CHIP   The pet's height in metres over the sea and the floor under its feet (ground, or an upper walk), with
     a chevron when another walk surface lies over or under where it stands. It is drawn on the minimap (30j) and written
     on the big map's bar: AF_HUD.height(me, world) -> { m, fl, above, below, text, tag }.
   PASS 2/3 (not here yet): the district banner that trembles on af:hunt:arrive, the rectangle kept for a clash's two bars. ---------- */
const AF_HUD = (() => {
  const hyp = Math.hypot;
  const KINDS = {
    mine: { label: 'MINE', icon: 'pick', col: '#9FD8FF' },
    gather: { label: 'GATHER', icon: 'leaf', col: '#A6E38C' },
    examine: { label: 'EXAMINE', icon: 'print', col: '#FFD98A' },
    camp: { label: 'CAMP', icon: 'camp', col: '#F2C766' },
    use: { label: 'USE', icon: 'hand', col: '#EFE6D6' },
  };
  const BOT = 52;                                   /* (20b: the band under the buttons) */
  /* the engine's own action buttons as 20b lays them out (btnU, btnSs, btnSw, btnD, Jump above Dodge on a tall screen):
     every Strong layout at once, so one place for the interact button is clear of all of them whatever the pet carries */
  function cluster(W, H) {
    const HB = H - BOT, U = { k: 'ult', x: W - 60, y: HB - 48, r: 38 }, out = [U, { k: 'switch', x: W - 218, y: HB - 16, r: 22 }, { k: 'job', x: W - 202, y: HB - 85, r: 22 } /* (20b btnJob: the battle's change of job) */];
    const ANG = [[200], [196, 142], [193, 149, 108]], R = [30, 28, 26];
    ANG.forEach((A, n) => A.forEach((deg, i) => { const a = deg * Math.PI / 180; out.push({ k: 'strong' + (n + 1) + '.' + (i + 1), x: U.x + Math.cos(a) * 90, y: U.y - Math.sin(a) * 90, r: R[n] }); }));
    for (const D of [{ x: W - 37, y: HB - 166, r: 30 }, { x: W - 52, y: HB - 138, r: 31 }]) { out.push({ k: 'dodge', x: D.x, y: D.y, r: D.r }); out.push({ k: 'jump', x: D.x, y: D.y - 82, r: 30 }); }
    out.push({ k: 'anima', x: 58, y: H - 272, r: 30 });
    return out;
  }
  const R_BTN = 26, GAP = 6, WORD = 15;             /* a 52 px target; 6 px of air to any other button's rim; its word stands under it */
  /* where the interact button goes: over JUMP, the top of the thumb's column (JUMP itself turns into TRAVERSE by a device, so the two never lie on one another); on a low
     screen beside it, or the free place nearest to it. Clear of every other button and its word, on the screen, and out from under the minimap and the objectives */
  let plK = '', plB = null;
  function place(W, H, jump) {
    const key = W + '|' + H + '|' + (jump ? jump.x + '|' + jump.y + '|' + jump.r : ''); if (key === plK) return { x: plB.x, y: plB.y, r: plB.r };
    const others = cluster(W, H).filter(o => !jump || o.k !== 'jump'); if (jump) others.push({ k: 'jump*', x: jump.x, y: jump.y, r: jump.r });   /* (where JUMP was drawn last, or both places it can have) */
    const mm = Math.min(88, W * 0.24), J = jump || others.find(o => o.k === 'jump'), r = R_BTN;
    const word = (a, b) => { const y = Math.max(a.y + a.r + 2, Math.min(b.y, a.y + a.r + WORD)), x = Math.max(a.x - 26, Math.min(b.x, a.x + 26)); return hyp(x - b.x, y - b.y) >= b.r; };   /* a's word clear of b */
    const ok = q => q.x - q.r > 6 && q.x + q.r < W - 6 && q.y - q.r > (q.x + q.r > W - mm - 30 ? Math.min(mm + 76, H * 0.36) : 24) && q.y + q.r + WORD < H - 6 && others.every(o => hyp(q.x - o.x, q.y - o.y) >= q.r + o.r + GAP && word(q, o) && word(o, q));
    let best = null; const C = [{ x: J.x, y: J.y - J.r - r - WORD - 9 }, { x: J.x - J.r - r - 16, y: J.y - 6 }, { x: J.x - J.r - r - 16, y: J.y - 30 }];
    for (const p of C) { const q = { x: p.x, y: p.y, r }; if (ok(q)) { best = q; break; } }
    if (!best) { let bd = 1e9; for (let y = 60; y < H - 30; y += 6) for (let x = W * 0.36; x < W - 30; x += 6) { const d = hyp(x - J.x, y - J.y); if (d < bd && ok({ x, y, r })) { bd = d; best = { x, y, r }; } } }
    plK = key; plB = best || { x: J.x, y: Math.max(r + 8, J.y - J.r - r - WORD - 9), r }; return { x: plB.x, y: plB.y, r };
  }
  /* the pet's height and floor, for both maps */
  function height(me, world) {
    let m = 0, fl = 0, above = false, below = false;
    if (me) { fl = me.fl | 0; if (world && world.zOf) { try { m = world.zOf(me); } catch (e) { m = 0; } } else if (me.afq != null) m = me.afq / 4;
      if (world && world.surfaces) { try { for (const s of world.surfaces(me.x, me.y)) { if (s.fl === fl) continue; if (s.z > m + 0.5) above = true; else if (s.z < m - 0.5) below = true; } } catch (e) {} } }
    if (!isFinite(m)) m = 0; const r = Math.round(m);
    return { m: r, fl, above, below, text: r + ' m', tag: fl > 0 ? 'upper walk' : 'ground' };
  }

  /*<AF-glyphs>*/
  /* ---- the glyphs: solid shapes in a 1 x 1 box round (0, 0), in the current colour, cut and lit: a pick over a gem, a sprig in a
     cupped leaf, a split hoof print under a glass, the ridge tent with its lantern ---- */
  const PTH = new Map(), P2 = d => { let p = PTH.get(d); if (!p) PTH.set(d, p = new Path2D(d)); return p; };
  /* [path, kind, width]: f the colour, d the dark inside, h a light lying on it; a width: a line of it */
  const glyph = L => (c, s) => { if (typeof Path2D === 'undefined') return; const col = c.fillStyle; c.save(); c.scale(s / 100, s / 100); c.lineCap = c.lineJoin = 'round';
    for (const [d, k, w] of L) { const v = k === 'd' ? '#17131F' : k === 'h' ? 'rgba(255,255,255,.75)' : col; if (w) { c.strokeStyle = v; c.lineWidth = w; c.stroke(P2(d)); } else { c.fillStyle = v; c.fill(P2(d)); } } c.restore(); };
  const ICONS = {
    pick: glyph([['M-34 44L22-24', 'f', 12], ['M-22-40Q22-46 46 20Q30-8 16-16L6-24Q-4-32-22-40Z', 'd', 9], ['M-24-41Q24-48 47 21Q30-6 15-15L6-24Q-6-33-24-41Z', 'f'], ['M-14-38Q16-36 34-10', 'h', 4], ['M20 16L36 14L46 27L32 46L14 32Z', 'f'], ['M14 32L30 28L46 27M30 28L32 46M30 28L26 15', 'd', 3.4]]),
    leaf: glyph([['M-38 40Q-46-6-14-28Q8-44 42-44Q44-8 28 14Q8 40-38 40Z', 'f'], ['M-42 46Q-14 6 26-28M-16 14L-20-10M-2 0L-4-24M-8 8L16 10M8-10L28-10', 'd', 5], ['M-32 10Q-26-20 4-32', 'h', 4]]),
    print: glyph([['M-20 46Q-34 22-28 0Q-24-14-14-14Q-6-12-6 6Q-6 30-20 46ZM0 46Q14 22 8 0Q4-14-6-14Q-14-12-14 6Q-14 30 0 46Z', 'd'], ['M-22 46Q-36 20-30 0Q-26-14-17-14Q-10-12-10 6Q-11 30-22 46ZM0 46Q14 20 8 0Q4-14-5-14Q-12-12-12 6Q-11 30 0 46Z', 'f'], ['M22-44a21 21 0 1 0 .1 0', 'd'], ['M22-42a19 19 0 1 0 .1 0M35-9L46 8', 'f', 7], ['M12-28Q16-34 23-34', 'h', 4]]),
    camp: glyph([['M-46 36L-8-34L-14-44M-8-34L-2-44', 'f', 6], ['M-8-34L30 36L-46 36Z', 'f'], ['M-8-6L8 36L-24 36Z', 'd'], ['M-14-14L-36 28', 'h', 4], ['M36 38Q42 4 30-14', 'f', 5], ['M27-14a10 11 0 1 0 .1 0', 'f'], ['M27-8a4 5 0 1 0 .1 0', 'h']]),
    hand: glyph([['M0-34a34 34 0 1 0 .1 0', 'f', 7], ['M0-14L4-4L14 0L4 4L0 14L-4 4L-14 0L-4-4Z', 'f']]),
  };
  /*</AF-glyphs>*/

  function create(env) {
    env = env || {};
    const provs = [], live = new Map(), stats = { offers: 0, acts: 0, refused: 0, presses: 0, polled: 0 };
    let fr = 0, seq = 0, cur = null, popT = -9, t = 0, shownK = null, alpha = 0, refT = -9, refNote = '';
    const blocked = () => { const me = env.me; return !!(!me || me.dead || me.ride || (env.vehOn && env.vehOn()) || (env.busy && env.busy())); };
    const look = o => { const K = KINDS[o.kind] || KINDS.use; return { label: String(o.label || K.label).toUpperCase(), icon: ICONS[o.icon] ? o.icon : K.icon, col: o.col || K.col }; };
    /* note an offer for this frame (a provider's, or a module's own per-frame one) */
    function note(key, o, d, ready, by, order) {
      let e = live.get(key); if (!e) live.set(key, e = { key, o: null, d: 0, ready: true, fr: 0, by: '', order: 0, label: '', icon: '', col: '', note: '', at: null });
      const L = look(o); e.o = o; e.d = d; e.ready = ready; e.fr = fr; e.by = by; e.order = order; e.label = L.label; e.icon = L.icon; e.col = L.col; e.note = o.note || ''; e.at = o.at || null; stats.offers++;
      return e;
    }
    function choose() {
      let best = null;
      live.forEach(e => { if (e.fr < fr - 1) return; if (!best || e.d < best.d - 1e-6 || (Math.abs(e.d - best.d) <= 1e-6 && (e.ready && !best.ready || (e.ready === best.ready && e.order < best.order)))) best = e; });
      return best;
    }
    const H = {
      KINDS, stats,
      /* a provider, registered once: { id, label, icon, kind, col, can(), act() } -> off() */
      offer(p) {
        if (!p || typeof p.can !== 'function' || typeof p.act !== 'function') { if (p && typeof p.go === 'function') { H.now(p); } return () => {}; }
        const rec = { p, id: String(p.id || p.kind || 'p' + seq), order: seq++, tmp: { kind: '', label: '', icon: '', col: '', note: '', at: null } };
        const was = provs.findIndex(q => q.id === rec.id); if (was >= 0) { rec.order = provs[was].order; provs.splice(was, 1); live.delete('p:' + rec.id); }   /* (the same id again replaces the old one: a module made twice leaves one provider) */
        provs.push(rec); provs.sort((a, b) => a.order - b.order);
        return () => { const i = provs.indexOf(rec); if (i >= 0) provs.splice(i, 1); live.delete('p:' + rec.id); };
      },
      /* an offer for this frame and the next: { key, kind, label, icon, d, ready, go } (map.interact.offer) */
      now(o) { if (!o || typeof o.go !== 'function') return false; note('o:' + (o.key || o.kind || 'x'), o, o.d == null ? 99 : +o.d, o.ready !== false, 'now', 1e6 + (seq++)); return true; },
      /* once an update: the providers are asked, the nearest offer becomes the button */
      tick(dt) {
        fr++; t += dt || 0;
        if (blocked()) { cur = null; }
        else {
          for (const rec of provs) { let r = null; stats.polled++;
            try { r = rec.p.can(); } catch (e) { r = null; if (!rec.told) { rec.told = true; try { console.warn('AF hud provider', rec.id, e); } catch (_) {} } }
            if (r === false || r == null) { live.delete('p:' + rec.id); continue; }   /* (a provider's no is at once: the button goes the same frame) */
            const o = rec.tmp, p = rec.p, obj = typeof r === 'object';
            o.kind = (obj && r.kind) || p.kind || ''; o.label = (obj && r.label) || p.label || ''; o.icon = (obj && r.icon) || p.icon || ''; o.col = (obj && r.col) || p.col || ''; o.note = (obj && r.note) || ''; o.at = (obj && r.at) || null;
            note('p:' + rec.id, o, obj ? (r.d == null ? 0 : +r.d) : r === true ? 0 : +r || 0, obj ? r.ready !== false : true, rec.id, rec.order).prov = rec; }
          cur = choose();
        }
        if (live.size > 24) live.forEach((e, k) => { if (e.fr < fr - 1) live.delete(k); });
        const k = cur ? cur.key : null; if (k !== shownK) { shownK = k; if (k) popT = t; }
        alpha += ((cur ? 1 : 0) - alpha) * Math.min(1, (dt || 0.016) * 14); if (alpha < 0.02 && !cur) alpha = 0;
      },
      /* what the button shows now, or null */
      current() { return cur ? { key: cur.key, by: cur.by, kind: cur.o.kind || 'use', label: cur.label, icon: cur.icon, col: cur.col, d: cur.d, ready: cur.ready, note: cur.note, at: cur.at } : null; },
      /* a fresh press (the button, G, a controller's X): the shown offer acts once. true = there was a button to press */
      press(src) {
        stats.presses++; const e = cur;  if (!e || blocked() || e.fr < fr - 1) return false;
        if (!e.ready) { stats.refused++; refT = t; refNote = e.note || 'Not now'; try { if (env.sfx && env.sfx.wrong) env.sfx.wrong(); } catch (_) {} if (env.say) env.say(refNote); return true; }
        let r; try { r = e.prov && e.o === e.prov.tmp ? e.prov.p.act(src) : e.o.go(src); } catch (err) { r = false; try { console.warn('AF hud act', e.key, err); } catch (_) {} }
        if (r === false) { stats.refused++; refT = t; try { if (env.sfx && env.sfx.wrong) env.sfx.wrong(); } catch (_) {} } else { stats.acts++; popT = t; try { if (env.sfx && env.sfx.boop) env.sfx.boop(); } catch (_) {} }
        return true;
      },
      /* where it is on the screen */
      btn() { const b = place(env.W(), env.H(), env.jump ? env.jump() : null); b.shown = !!cur; return b; },
      hit(x, y) { if (!cur) return false; const b = H.btn(); return hyp(x - b.x, y - b.y) <= b.r + 7; },
      /* the button, over the engine's HUD (screen space) */
      draw(c) {
        if (alpha <= 0 || !cur && alpha < 0.05) return; const e = cur; if (!e) return;
        const b = H.btn(), calm = !!env.calm && env.calm(), pop = calm ? 0 : Math.max(0, 1 - (t - popT) / 0.26), s = 1 + 0.18 * Math.sin(pop * Math.PI), dim = e.ready ? 1 : 0.5, shake = !calm && t - refT < 0.25 ? Math.sin((t - refT) * 60) * 3 : 0;
        const font = typeof arcFont !== 'undefined' ? arcFont : 'sans-serif', S = typeof SLEEK !== 'undefined' ? SLEEK : null;
        c.save(); c.globalAlpha = Math.min(1, alpha); c.translate(b.x + shake, b.y); c.scale(s, s);
        /* the same round glass as every button of the fight (SLEEK, 20b4), its rim in the offer's own light */
        if (S) { S.btn(c, { x: 0, y: 0, r: b.r }, { slot: 'afi', col: e.col, ready: e.ready, cd: 0, cdMax: 1, noText: true, pulse: true, dim: e.ready ? undefined : 0.75, glyph: 'af-' + e.icon, glyphFn: (x, cx, cy, r, al, glow) => { x.save(); x.translate(cx, cy); x.globalAlpha = al; if (glow) { x.shadowColor = glow; x.shadowBlur = r * 0.3; } x.fillStyle = '#FFFFFF'; ICONS[e.icon](x, r * (e.icon === 'hand' ? 1.3 : 0.92)); x.restore(); } });
          S.label(c, [[e.label, e.ready ? e.col : 'rgba(255,255,255,.72)']], 0, b.r + 9, { size: 10.5, weight: 800 }); }
        else { c.beginPath(); c.arc(0, 0, b.r, 0, 6.2832); c.fillStyle = 'rgba(22,16,46,.72)'; c.fill(); c.lineWidth = 2; c.strokeStyle = e.col; c.stroke(); c.save(); c.fillStyle = '#FFFFFF'; ICONS[e.icon](c, b.r * 0.92); c.restore();
          c.font = `800 10.5px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.fillStyle = e.col; c.strokeText(e.label, 0, b.r + 9); c.fillText(e.label, 0, b.r + 9); }
        if (env.keyHint && env.keyHint()) { c.beginPath(); c.arc(b.r * 0.74, -b.r * 0.74, 8, 0, 6.2832); c.fillStyle = 'rgba(18,14,38,.9)'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = e.col; c.stroke(); c.fillStyle = '#FFFFFF'; c.font = `800 10px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('G', b.r * 0.74, -b.r * 0.74 + 0.5); }
        c.restore();
        /* a small mark over the thing itself, so the button and the object read as one */
        if (e.at && env.sx && env.sy) { const X0 = env.sx(e.at.x), Y0 = env.sy(e.at.y) - (env.Tz ? env.Tz() : 40) * 0.9, bob = calm ? 0 : Math.sin(t * 5) * 2.5; c.save(); c.globalAlpha = 0.9 * dim; c.fillStyle = e.col; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X0 - 7, Y0 - 8 + bob); c.lineTo(X0 + 7, Y0 - 8 + bob); c.lineTo(X0, Y0 + 2 + bob); c.closePath(); c.stroke(); c.fill(); c.restore(); }
      },
      clear() { provs.length = 0; live.clear(); cur = null; shownK = null; alpha = 0; },
      providers: () => provs.map(r => r.id),
    };
    return H;
  }
  return { KINDS, ICONS, BOT, R_BTN, GAP, cluster, place, height, create };
})();
