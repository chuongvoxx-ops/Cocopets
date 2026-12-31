/* ---------- the three rooms of Rift 8's bosses seen whole (MOON_LAST; docs/HD-RIFTS.md, docs/RIFT8.md) ----------
   FLOOR   411b's arenas (MOON_GROUND.arena): the Great Crater, ash broken from the middle out with light in its cracks, an old dial of the moon half gone ; the Balance Hall, dark stone in rings of brass, moonstone, the two plates ;
           the Heart of the Moon, pearl sand combed by the pull over a drowned court, tide pools, foam
   BEYOND  411e's far worlds and what hangs under the floor (the Heart lies in the sea)
   It stands over whatever painted a room before it: an answer of false leaves the room to the old art. What STANDS in the rooms is the bosses' makers' (412, 415-417).     Off: window.__MOONHALL = 0. ---------- */
var MOON_LAST = (() => {
  if (typeof HD === 'undefined' || typeof FIEND_DEFS === 'undefined' || typeof MOON8 === 'undefined' || !MOON8 || typeof MOON_GROUND === 'undefined' || !MOON_GROUND) return null;
  const W1 = typeof window !== 'undefined' ? window : {}, IDS = ['tsukimochi', 'selenarch', 'ylthmora'], on = () => { try { return W1.__MOONHALL !== 0 && MOON8.on() && MOON_GROUND.on(); } catch (e) { return false; } }, SKY = () => (typeof MOON_VOID !== 'undefined' && MOON_VOID && MOON_VOID.on() ? MOON_VOID : null), VA = { W: 0, H: 0, T: 0, cx: 0, cy: 0 }, ST = { floors: 0, why: '' };
  /* 20zi4 hangs its own wraps over these a moment after the start (hookArena): ours must lie outermost, so they are laid once, late, by the first fight's start as well */
  function wrap(id) { const D = FIEND_DEFS[id], sec = IDS.indexOf(id); if (!D) return; if (D.paintGround && !D.paintGround.__moon8) { const g0 = D.paintGround; D.paintGround = function (c) { if (on()) try { if (MOON_GROUND.arena(id, c)) { ST.floors++; return; } } catch (e) { ST.why = id + ': ' + (e && e.message); console.error('MOON_LAST ' + id, e); } return g0.apply(this, arguments); }; D.paintGround.__moon8 = 1; }
    if (!D.skyOwn || !D.skyOwn.__moon8) { const s0 = D.skyFx, o0 = D.skyOwn; D.skyFx = function (c, W, H, t, FX, T) { const S = on() && SKY(); if (S) try { VA.W = W; VA.H = H; VA.T = T; VA.cx = (W / 2 - FX.sx(0)) / T; VA.cy = (H / 2 - FX.sy(0)) / T; if (S.arena(c, VA, FX.C, sec, t)) return true; } catch (e) { if (!D.__said8) { D.__said8 = 1; ST.why = 'sky ' + id + ': ' + (e && e.message); console.error('MOON_LAST sky ' + id, e); } } return s0 ? s0.apply(this, arguments) : false; }; D.skyOwn = function () { return !!(on() && SKY()) || !!(o0 && o0.apply(this, arguments)); }; D.skyOwn.__moon8 = 1; } }
  const all = () => IDS.forEach(wrap); all(); if (typeof setTimeout === 'function') setTimeout(all, 1);
  MOON8.use('halls', { start() { all(); } });
  return { on, ST, wrap: all };
})();
if (typeof window !== 'undefined') window.MOON_LAST = MOON_LAST;
