/* v526 HP: the status pills over a dungeon (Frostbite, Drowsy and the like) sized to their text.
   The user (2026-12-15, a phone): "Fix this text, sometimes I noticed the box is not big enough for the text." The pills
   were drawn at a fixed width (260 px for "FROSTBITE 7s · healing items do nothing"), and the display font runs wider on a
   phone than the width allowed, so the words spilled past the box. Now hudPill measures the text and sizes the box to it,
   and shrinks the font a step at a time only when the text would not fit the screen.
   HUD_OBJ is where the dungeon's objectives panel sits under the minimap (20b, set each frame it is drawn); hudSpot keeps a
   pill or a bar clear of it: moved left if there is room, else below it. */
var HUD_OBJ = { x: 0, y: 0, w: 0, h: 0, on: false, t: 0, W: 0, H: 0 };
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
/* v621 FH: the user (2026-12-22, Rift 8 on a phone): "Fix the boss's hp bar is overlapping with the objective hud. This can
   happen across the board actually so fix it across the game overall." The objectives panel sits under the minimap (20b,
   HUD_OBJ) where the boss and mini boss strips were drawn (10 + map + 14), and the trials' wide bars (The Last Lamp's, the
   statues', the Horizon's) ran the screen's width through it. Every such bar now asks here where to go:
   hudBarPos(W, bw)  the right-hand boss / mini boss strip (bw wide): while the panel shows, beside it on its left on a wide
                     screen (landscape, desktop: under the panel are the buttons), else under it (a phone held upright).
                     Returns { x, y }; hudBarY(W) its y alone
   hudClear(x, y, w, h, o)  any other box at the top (a trial's bar and its line, a counter, a timer): kept clear of the
                     panel; o.shrink: its right end drawn in to the panel's left (the box keeps its place); o.below: moved
                     under the panel; else moved left as a whole; when neither leaves it readable (o.min px wide), moved below the panel.
                     Returns { x, y, w, dx, dy } */
/* vNEXT HD: words that belong to a thing in the world (a gate's, a guard's plate): a box (x, y, w, h) kept on the screen and clear of what the HUD draws over it: the
   pet's bars at the top left, the map, the objectives and the strip under them at the right. Returns where it may stand and how far (m, px) that is from where it was
   asked for; hudFade(m, lim): 1 near its own place, 0 once it would have to stand lim px away (then it is not drawn: the objectives say the same) */
function hudFree(x, y, w, h, W) { const R = { x: Math.max(6, Math.min(W - 6 - w, x)), y, m: 0 }, bw = Math.min(140, W * 0.36), B = hudBarPos(W, bw), mm = Math.min(88, W * 0.24), top = 64;
  const cols = [[W - 14 - mm - 6, B.y - 8]]; if (B.x > W / 2) cols.push([B.x - 6, B.y + 16]); if (R.x < W * 0.66 && R.y < top) R.y = top;
  for (const [l, b] of cols) if (R.x + w > l && R.y < b && (l === cols[0][0] || R.y + h > B.y - 10)) { const dx = R.x + w - l, dy = b - R.y; if (dx <= dy && l - w >= 6) R.x = l - w; else R.y = b; }
  if (R.x < W * 0.66 && R.y < top) R.y = top; R.m = Math.hypot(R.x - x, R.y - y); return R; }
function hudFade(m, lim) { return Math.max(0, Math.min(1, (lim - m) / (lim * 0.35))); }
function hudObjLive() { const O = HUD_OBJ; return !!O.on && (typeof performance === 'undefined' || performance.now() - O.t < 500); }
function hudBarPos(W, bw) { const y = 10 + Math.min(88, W * 0.24) + 14, R = { x: W - 12 - bw, y }; if (!hudObjLive()) return R;
  const O = HUD_OBJ; if (O.H && O.H < W * 0.9 && O.x - 10 - bw >= W * 0.45) { R.x = O.x - 10 - bw; return R; }
  R.y = Math.max(y, O.y + O.h + 12); return R; }
function hudBarY(W, bw) { return hudBarPos(W, bw || 140).y; }
function hudClear(x, y, w, h, o) {
  o = o || {}; const R = { x, y, w, dx: 0, dy: 0 };
  if (!hudObjLive()) return R;
  const O = HUD_OBJ, L = O.x - 8, top = O.y - 4, bot = O.y + O.h + 4;
  if (y + h <= top || y >= bot || x + w <= L) return R;
  if (o.shrink) { if (L - x >= (o.min || Math.min(w, 140))) { R.w = L - x; return R; } }
  else if (!o.below) { const nx = L - w; if (nx >= (o.edge == null ? 6 : o.edge)) { R.x = nx; R.dx = nx - x; return R; } }
  R.y = bot + 6; R.dy = R.y - y; return R;
}
/* v621 FH: the user (2026-12-22, The Last Lamp's crater wisps' blue pull rings): "I think the opacity of the damage indicator
   is too much, reduce them by 40% and make it red instead of blue, change this across the board on all dungeons and
   rifts." Every monster's and boss's attack-area tell made with warn (20b warnZone, X.warn: circles, lines, cones; and their
   strike flare) is this red, at 0.6 of the opacity it had: the 2D path (20b drawZones) and the rifts' GPU tell layers
   (20s6f Rift 5, 20u6f Rift 6, 20zb5 Rift 7, 20zi5 Rift 8, 20zt5 Rift 9, 20zo5 Rift 10, 20zy5 Rift 11, 20zz9 Rift 0's
   evil Cocopets). The pet's own and its allies' marks are not tells and keep their colours */
var TELL_RED = '#F0303F', TELL_K = 0.6;
