/* ---------- the three rooms of Rift 9's bosses seen whole (BAS9_LAST; docs/HD-RIFTS.md, docs/RIFT9.md) ----------
   FLOOR   421b's arenas (BAS9_GROUND.arena): the Ossuary, three lids of basalt shut over its middle, bones and candles round them ; the Reliquary, a serpent of calcite in seven drums round a mirror of milk-green ;
           the Sanctuary, one iris of gold threads under black glass as broad as the hall
   BEYOND  421e's far worlds and what hangs under the floor
   It stands over whatever painted a room before it: an answer of false leaves the room to the old art. What STANDS in the rooms (pillars, screens, the eye in the wall) is the trials' and the bosses' makers' (423, 425-427).
   Off: window.__BAS9_HALLS_OFF = 1. ---------- */
var BAS9_LAST = (() => {
  if (typeof HD === 'undefined' || typeof FIEND_DEFS === 'undefined' || typeof BASIL9 === 'undefined' || !BASIL9 || typeof BAS9_GROUND === 'undefined' || !BAS9_GROUND) return null;
  const W1 = typeof window !== 'undefined' ? window : {}, IDS = ['eshra', 'thessarym', 'gharaal'], on = () => { try { return !W1.__BAS9_HALLS_OFF && BASIL9.on() && BAS9_GROUND.on(); } catch (e) { return false; } }, SKY = () => (typeof BAS9_VOID !== 'undefined' && BAS9_VOID && BAS9_VOID.on() ? BAS9_VOID : null), VA = { W: 0, H: 0, T: 0, cx: 0, cy: 0 }, ST = { floors: 0, why: '' };
  /* 20zt4 hangs its own wraps over these a moment after the start (hookArena): ours must lie outermost, so they are laid once, late, by the first fight's start as well */
  function wrap(id) { const D = FIEND_DEFS[id], sec = IDS.indexOf(id); if (!D) return; if (D.paintGround && !D.paintGround.__bas9) { const g0 = D.paintGround; D.paintGround = function (c) { if (on()) try { if (BAS9_GROUND.arena(id, c)) { ST.floors++; return; } } catch (e) { ST.why = id + ': ' + (e && e.message); console.error('BAS9_LAST ' + id, e); } return g0.apply(this, arguments); }; D.paintGround.__bas9 = 1; }
    if (!D.skyOwn || !D.skyOwn.__bas9) { const s0 = D.skyFx, o0 = D.skyOwn; D.skyFx = function (c, W, H, t, FX, T) { const S = on() && SKY(); if (S) try { VA.W = W; VA.H = H; VA.T = T; VA.cx = (W / 2 - FX.sx(0)) / T; VA.cy = (H / 2 - FX.sy(0)) / T; if (S.arena(c, VA, FX.C, sec, t)) return true; } catch (e) { if (!D.__said9) { D.__said9 = 1; ST.why = 'sky ' + id + ': ' + (e && e.message); console.error('BAS9_LAST sky ' + id, e); } } return s0 ? s0.apply(this, arguments) : false; }; D.skyOwn = function () { return !!(on() && SKY()) || !!(o0 && o0.apply(this, arguments)); }; D.skyOwn.__bas9 = 1; } }
  const all = () => IDS.forEach(wrap); all(); if (typeof setTimeout === 'function') setTimeout(all, 1);
  BASIL9.use('halls', { start() { all(); } });
  return { on, ST, wrap: all };
})();
if (typeof window !== 'undefined') window.BAS9_LAST = BAS9_LAST;
