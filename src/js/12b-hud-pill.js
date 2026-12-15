/* v526 HP: the status pills over a dungeon (Frostbite, Drowsy and the like) sized to their text.
   The user (2026-12-15, a phone): "Fix this text, sometimes I noticed the box is not big enough for the text." The pills
   were drawn at a fixed width (260 px for "FROSTBITE 7s · healing items do nothing"), and the display font runs wider on a
   phone than the width allowed, so the words spilled past the box. Now hudPill measures the text and sizes the box to it,
   and shrinks the font a step at a time only when the text would not fit the screen.
   HUD_OBJ is where the dungeon's objectives panel sits under the minimap (20b, set each frame it is drawn); hudSpot keeps a
   pill or a bar clear of it: moved left if there is room, else below it. */
var HUD_OBJ = { x: 0, y: 0, w: 0, h: 0, on: false, t: 0 };
function hudSpot(W, y, w) {
  let x = W / 2;
  const O = HUD_OBJ, live = O.on && (typeof performance === 'undefined' || performance.now() - O.t < 500);
  if (live && y + 15 > O.y && y - 15 < O.y + O.h && x + w / 2 > O.x - 6) {
    const nx = O.x - 8 - w / 2;
    if (nx - w / 2 >= 8) x = nx; else y = O.y + O.h + 20;
  }
  return { x, y };
}
function hudPill(c, W, y, txt, o) {
  o = o || {};
  const fs0 = o.fs || 12, fam = typeof arcFont !== 'undefined' ? arcFont : 'sans-serif', maxW = Math.max(80, W - 20);
  c.save();
  let fs = fs0; c.font = `800 ${fs}px ${fam}`; let tw = c.measureText(txt).width;
  while (tw + 30 > maxW && fs > 8) { fs--; c.font = `800 ${fs}px ${fam}`; tw = c.measureText(txt).width; }
  const w = Math.min(maxW, Math.max(o.minW || 0, Math.ceil(tw) + 30)), h = Math.max(24, fs + 14), P = hudSpot(W, y, w);
  c.fillStyle = o.bg || 'rgba(20,40,60,.82)'; c.strokeStyle = o.edge || '#BFEFFF'; c.lineWidth = 1.5;
  GFX.rr(c, P.x - w / 2, P.y - h / 2 - 1, w, h, h / 2); c.fill(); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.col || '#E8F8FF'; c.fillText(txt, P.x, P.y, w - 18);
  c.restore();
  return { x: P.x, y: P.y, w, h };
}
