/* ---------- v490 JB: the Jump button's context (every dungeon, rift, gate and Tower floor) ----------
   The game (20b-game-dungeon.js) draws a round Jump button just above Dodge and owns the hop itself (me.jump). A traversal device
   (Rift 12's launchers, zip lines and zooming machines, 20zzk3d) turns that button into its own action while the pet stands at
   its boarding spot:
     JUMP.offer(o)   called EVERY FRAME by the device's owner while the pet may board: o = { kind: 'launch' | 'zip' | 'zoom', go()
                     (called once on a press; true = boarding started, false = refused), d (tiles to the spot: the nearest offer
                     of a frame wins), key (a stable id of that end: the morph pops once per new key), ready (false: shown dimmed,
                     go() still called), label, icon, col (overrides) }. An offer lives for its frame and the next.
     JUMP.leap(x, y, o)  the boarding leap for go(): the pet hops onto (x, y) (o.dur s, o.h tiles high, ending at height o.z1)
                     and o.done() runs on touch-down; false when the pet can't leap now.
     JUMP.air()      true while the pet is high enough in a hop or a leap to clear ground-only harm.
   v493 SM: the game's own morph, SMASH (LOOK.smash): while the pet is up in a DOUBLE jump the button says SMASH (in the pet's
   element colour); a third press dives it straight down into the ground for the Strong Slam's blow round where it lands
   (20b, jumpSmash). A device's offer still wins over it. stats.smashes counts them, stats.lastSmash is the last blow's numbers.
   The game binds JUMP.live = { air, leap, me } when a stage starts and clears it when it ends; JUMP.tick() once an update. */
const JUMP = (() => {
  const LOOK = {
    jump: { label: 'JUMP', icon: 'hop', col: '#8FF0CF' },
    launch: { label: 'SUPER JUMP', icon: 'hop2', col: '#FFD447' },
    zip: { label: 'ZIP', icon: 'zipl', col: '#7FE8FF' },
    zoom: { label: 'ZOOM', icon: 'zoomr', col: '#C77DFF' },
    smash: { label: 'SMASH', icon: 'smash', col: '#FF9A5C' },   /* v493 SM (col: a fallback; the game tints it to the pet's element) */
    high: { label: 'HIGH JUMP', icon: 'hop2', col: '#7FDBFF' }, high2: { label: 'SUPER HIGH JUMP', icon: 'hop2', col: '#7FDBFF' },   /* v735 HJ: after the smash, with the Dragoon's passive (20b) */
    traverse: { label: 'TRAVERSE', icon: 'trav', col: '#FFD98A' },   /* (R13 TV) Rift 13's gravity wells and launch orchids (20zzm R13.wells): a fresh press leaps to the paired pad */
  };
  let fr = 0, best = null;
  const stats = { hops: 0, leaps: 0, offers: 0, goes: 0, cleared: 0, morphs: 0, smashes: 0 /* v493 SM */, lastSmash: null };
  const J = {
    LOOK, stats, live: null,
    tick() { fr++; },
    offer(o) {
      if (!o || typeof o.go !== 'function') return;
      stats.offers++;
      const d = o.d == null ? 99 : +o.d;
      if (best && best.fr === fr && best !== o && (best.d == null ? 99 : best.d) <= d) return;
      o.fr = fr; best = o;
    },
    /* the live offer (this frame's or the last one's), or null */
    ctx() { return best && best.fr >= fr - 1 ? best : null; },
    /* how the button looks now: { kind, label, icon, col, ready, key } (kind 'jump' when nothing is offered) */
    look() {
      const o = J.ctx(); if (!o) return null;
      const L = LOOK[o.kind] || LOOK.launch;
      return { kind: LOOK[o.kind] ? o.kind : 'launch', label: o.label || L.label, icon: o.icon || L.icon, col: o.col || L.col, ready: o.ready !== false, key: o.key != null ? String(o.key) : o.kind };
    },
    /* the press with an offer live: runs its go() (true when it started something) */
    press() { const o = J.ctx(); if (!o) return false; let ok = false; try { ok = !!o.go(); } catch (e) { ok = false; if (typeof console !== 'undefined') console.warn('JUMP go', e); } if (ok) { stats.goes++; best = null; } return ok; },
    leap(x, y, o) { return !!(J.live && J.live.leap(x, y, o || {})); },
    air() { return !!(J.live && J.live.air()); },
    reset() { best = null; },
  };
  return J;
})();
try { if (typeof self !== 'undefined') self.JUMP = JUMP; } catch (e) {}   /* (reachable from the page for the tests, as SLEEK is) */
