# Ancient Forest art round: the far view, sky and air (helper C, branch fa-sky)

Files: `src/js/30d3-forest-farview.js` (`AF_FAR`), `src/js/30d7-forest-air.js` (`AF_AIR`, module `sky`). Material ids 90..108 of 90..119.

## The far view (AF_FAR)
- Drawn by `AF_GROUND.onFar('sky', ...)`, before the ground, in the box round the open tiles. It covers the box and returns true.
- **What opens**: `AF_FAR.mask(T)` -> `AF.terrain.get().V` (set by the ground, 30d5). Drawing only: tiles, heights, walking, hops and sight do not change.
  Kind 8 always; a solid tile where the forest falls away. Never walkable ground, water, or under a prop or an arena mark.
- **Depths**: `LV[band].L`: z (a world tile is z tiles on the screen), sc (tiles a model unit), sp (the grid's spacing), haze, w (what stands there, weighted;
  `land`: the same inland of the coast). Places come from a fixed hash; nothing is stored. All of it shrinks by up to a fifth with the height of the land (`altAt`).
- **Bands** meet over 12 tiles along lines that run between the districts (`edgeS`, `edgeH`, `blend`); the air uses the same lines.
- **A district's landmark** (`SIG`) takes about one place in four of the two nearer depths near its district. **Overlooks** (`OVER`): from a pad, a piece
  at a given place on the screen. To compose one: add a line there. No camera is moved for them.
- **The ancient tree**: `treeAt` (bearing and distance -> place and size), `elder`. The two nearer depths thin out in front of it so it always has a window.
- **The high forest's floor** is the baked map itself as a relief (`MAKE.region`), with the shell and tent of 01 on the coast, larger than life to be found.
- **Pictures**: each model once a depth, on a canvas of its own size, baked with `AF_ART.bake` under the owner `sky`, which is freed at once: the kit holds no
  page for this lane. One bake a frame in play. Budget 6.5 MB of pictures, the longest unused let go first; the tiles and the buffer come on top.
- **No GPU**: the same meshes, coarser, painted triangle by triangle (`flat`).

## Light and air (AF_AIR)
- Drawn by `AF_GROUND.onAir('sky', ...)`: over the ground, under the warnings, creatures and pet. Nothing of it is ever in front of them.
- One buffer at a third of the screen's size, cut to the ground, holds the leaves' shade with sunlight through it, clouds' shadows and the band's grade
  (`BAND`); `AF_AIR.dapple()` is the mask. Then mist, beams, birds' shadows, motes (`AIR`, by district), butterflies.
- The engine's grade and motes belong to the land a stage begins in, so `BIOMES.af*.grade / ambient` are switched off here.
- Fewer effects: the shade alone, still, and two depths. Reduced motion: everything, still, no birds.

## Tests
- node: `_fa-sky-mesh.js` (models, ids, the mask's promises), `_fa-sky-frame.js` (every pad: pieces, blits, overdraw, memory by calculation, same place same
  picture, everything let go).
- render lane: `_fa-sky-studio.js` (models), `_fa-sky-view.js` (places at phone size without the game), `_fa-sky-play.js` (in the game).
