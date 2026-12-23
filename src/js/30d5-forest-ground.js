/* ---------- Ancient Forest: the ground (AF_GROUND, FA-world). The look of what 30c / 30d say is there: never what is walkable, how high or how wide.
   THE HOOKS (register at file load or in your module's factory; each returns off()):
     onChunk(name, order, fn(c, R))   paint into a ground picture, once: what stands still and lies under every creature (undergrowth, roots, the forest's edge, low
                      crowns). c is in TILES (1 unit = 1 tile, world coordinates), so AF_ART.draw(c, pic, x, y, 1) puts a picture at a tile. R = { x0, y0, x1, y1 (the picture's
                      tiles), m: 3 (draw what stands within m tiles outside too: a neighbour picture draws its half), k (pixels a tile), d (district), band }.
                      Return false if a picture of yours was not painted yet: the chunk is painted again when AF_ART's queue is empty. Orders: 0..9 the ground's own,
                      20 undergrowth, 40 trees and the forest mass, 60 things on top.
     onFar(name, order, fn(c, W, H, T, cam))   before the ground, inside the box round the open air in view (already clipped): the far view and its parallax. cam in tiles;
                      a layer at depth p (0 far .. 1 the ground) sits at W / 2 + (x - cam.x) * T * p. Return true when it covers the box.
     onAir(name, order, fn(c, W, H, T, cam))   each frame over the ground and under the creatures (light patches, mist lying low). Cheap things only.
   THE SHAPE (tiles, world coordinates; kinds 'solid' the forest mass nobody walks on, 'air' open air, 'water', 'walk'):
     sd(kind, x, y)   signed distance to that region's drawn edge, + inside: the smooth outline the ground is painted with, not the tiles' staircase (within +-4 tiles).
     outline(kind, x0, y0, x1, y1, inset)   its edge as closed or open lines [[x, y], ...] for a clip or a fill (inset > 0: inside the region).
     airIn(x0, y0, x1, y1)   open-air tiles in a box as runs [y, xa, xb] (xb after the last). dirty(x0, y0, x1, y1) asks for those pictures again. ---------- */
var AF_GROUND = (() => {
  const L = { chunk: [], far: [], air: [] };
  const reg = k => (name, order, fn) => { const o = { name, order: order || 0, fn }, a = L[k]; const i = a.findIndex(q => q.name === name); if (i >= 0) a.splice(i, 1); a.push(o); a.sort((p, q) => p.order - q.order); return () => { const j = a.indexOf(o); if (j >= 0) a.splice(j, 1); }; };
  return { hooks: L, onChunk: reg('chunk'), onFar: reg('far'), onAir: reg('air') };
})();
