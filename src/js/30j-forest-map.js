/* ---------- Ancient Forest: navigation (W7). The module `map`: the minimap, the big map and the forest's HUD pieces.
   docs/FOREST.md, Corrections, "W7" says what differs from the plan. The HUD pieces themselves are AF_HUD (30j2).
     map.interact.offer(o)   a contextual action for this frame (5.3); map.hud.offer(provider) registers one (30j2 says how)
     map.open() close() isOpen() back()   the big map (a sheet over the stage)
     engine.mini(c, box)     the minimap's window, asked by the engine's own HUD (H2)
   The map READS: the baked ground (AF.terrain), the survey (AF_DATA), the world, the hunt director's cards, the economy's
   and the camps' getters. Nothing is pushed into it and it keeps no second copy of any state. ---------- */
AF.mod('map', (X, made) => {
  const me = X.me, g = X.g, World = made.world || null;
  const coarse = (() => { try { return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
  const calm = () => !!((typeof reduceMotion !== 'undefined' && reduceMotion) || (typeof st !== 'undefined' && st && st.lowFx));
  const hud = AF_HUD.create({ W: X.W, H: X.H, me, vehOn: X.vehOn, sfx: X.sfx, sx: X.sx, sy: X.sy, Tz: X.Tz, calm, keyHint: () => !coarse,
    busy: () => !!(g.over || self.isOpen() || (AF.game && AF.game.carrying && AF.game.carrying())),
    jump: () => (typeof JUMP !== 'undefined' && JUMP.btn ? JUMP.btn : null),
    say: t => { try { X.text(me.x, me.y - 1.2, t, '#CFE2FF', 12); } catch (e) {} } });
  const self = {
    hud: { offer: p => hud.offer(p), current: () => hud.current(), press: src => hud.press(src || 'api'), btn: () => hud.btn(), stats: hud.stats, providers: () => hud.providers(), height: () => AF_HUD.height(me, World) },
    interact: { offer: o => hud.now(o) },
    open() { return false; }, close() { return false; }, back() { return false; }, isOpen: () => false,
    banner() {}, mark() {},
    update(dt) { hud.tick(dt); },
    drawHud(c) { hud.draw(c); },
    /* a touch on the stage: the interact button takes its own (before the engine's Jump, Dodge, stick and attack see it) */
    tap(x, y) { if (hud.hit(x, y)) { hud.press('touch'); return true; } return false; },
    /* G / a controller's X: the interact action. Never Jump's key, and Jump never this */
    key(k, on) { if (k === 'act') { if (on) hud.press('key'); return true; } return false; },
    destroy() { hud.clear(); },
  };
  return self;
});
