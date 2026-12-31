/* ---------- (v641) what a dungeon, a rift or the forest does not show does not stay in memory ----------
   The user (iPhone): "The game also crashed while playing rift 1, I think it might be a memory problem". Counted (tests/_mem-who.js, at a phone's
   sharpness): beside the stage's own pictures the page still held the town's ground (63 to 96 MB), the world chart (28 MB) and, the most of all, two songs
   decoded whole (up to 165 MB; streamed now, 05b). When a stage is made, the town and the chart let go; both may stay open, unseen, behind a stage (hubOn, mapOpen), and each paints itself
   again when it is next seen: the town by its own prewarm (24a hubFrame: hub.warm = 0), the chart by closeArcade's renderMapTab.
   window.__MEM_KEEP = 1: as before (tests). MEM.last: what the last stage was given back, in bytes. ---------- */
var MEM = (() => {
  const S = { last: 0, n: 0 }, on = () => typeof window === 'undefined' || window.__MEM_KEEP !== 1;
  const inStage = () => { try { return !!(arc.open && arc.game && arc.game._dbg); } catch (e) { return false; } };
  function letGo() { if (!on()) return 0; let n = 0;
    try { if (typeof HubLand !== 'undefined' && HubLand.letGo && !(typeof hubActive === 'function' && hubActive() && !mapOpen && !arc.open)) { n += HubLand.letGo(); if (HUB.pt) n += PT_LAND.ground.letGo(); /* v720 PT */ if (typeof hub !== 'undefined' && hub) hub.warm = 0; } } catch (e) {}
    try { if (typeof GAIA !== 'undefined' && !(mapOpen && !arc.open)) n += GAIA.letGo(); } catch (e) {}
    S.last += n; S.n++; return n; }
  /* twice: as the stage is made, and once it is there (by then the map and the town are closed for certain) */
  try { const G = typeof GAMES !== 'undefined' && GAMES.dungeon; if (G && G.create && !G.__mem) { const c0 = G.create; G.__mem = 1; G.create = function () { S.last = 0; letGo(); const g = c0.apply(this, arguments); setTimeout(() => { if (inStage()) letGo(); }, 1500); return g; }; } } catch (e) {}
  return { letGo, get last() { return S.last; }, S };
})();
if (typeof window !== 'undefined') window.MEM = MEM;
