# Ancient Forest art round: the far view, sky and air (helper C, branch fa-sky)

Files: `src/js/30d3-forest-farview.js` (`AF_FAR`), `src/js/30d7-forest-air.js` (`AF_AIR`, module `sky`). Material ids 90..108 of 90..119.

## The far view (AF_FAR)
- Drawn by `AF_GROUND.onFar('sky', ...)`, before the ground, in the box round the open tiles. It covers the box and returns true.
- **What opens**: `AF_FAR.mask(T)` -> `AF.terrain.get().V` (set by the ground, 30d5). Drawing only: tiles, heights, walking, hops and sight do not change.
  Kind 8 always; a solid tile where the forest falls away. Never walkable ground, water, or under a prop or an arena mark.
- **It must read as far below** (nobody may want to jump there): small scale, slow parallax, pictures baked soft (`soft`), haze growing with depth, a last veil
  (`veil`, `va`), and the dark the ground's own edge throws down (`lips`). The valley and the region are pale mist, lighter than the walked ground, and so is the sea
  (a bright lagoon, about 0.75 to 0.80, against sand and the lifted earth at up to 0.71; `PALE` lays more haze where the ground is palest still):
  the far view gives way, never the ground. No warm or red light, nothing that flickers white; behind a fight falls, glints and lamps sink to a fifth (`fight`, asked of `AF.game.combat`).
- **Depths**: `LV[band].L`: z (a world tile is z tiles on the screen), sc (tiles a model unit), sp (the grid's spacing), soft, haze, w (what stands there, weighted;
  `land`: the same inland of the coast). The middle depth is spaced for about ONE landmark a view, with quiet room round it. Places come from a fixed hash.
- **Bands** meet over 12 tiles along lines that run between the districts (`edgeS`, `edgeH`, `blend`); the air uses the same lines.
- **A district's landmark** (`SIG`) takes about two places in five of the middle depth near its district. **Overlooks** (`OVER`): from a pad, a piece at a given
  place on the screen, others cleared from round it. To compose one: add a line there. No camera is moved for them.
- **The ancient tree**: `treeAt` (bearing and distance -> place and size), `elder`. The nearer depths thin out in front of it. Over the sea it stands on a headland.
  Its side, height and size follow the true bearing and distance of the pad (`treePlace`). The Sunhole is an opening: a crisp inner wall, country and a low sun behind, no light over it.
- **The high forest's floor** is the baked map itself as a relief (`MAKE.region`), with the shell and tent of 01 on the coast, larger than life to be found.
- **Pictures**: each model once a depth, on a canvas of its own size, baked with `AF_ART.bake` under the owner `sky`, which is freed at once: the kit holds no
  page for this lane. One bake a frame in play. Budget 6.5 MB of pictures, the longest unused let go first; the tiles and the buffer come on top.
- **No GPU**: the same meshes, coarser, painted triangle by triangle (`flat`).

## Light and air (AF_AIR)
- Drawn by `AF_GROUND.onAir('sky', ...)`: over the ground, under the warnings, creatures and pet. Nothing of it is ever in front of them.
- One buffer at a third of the screen's size, cut to the ground, holds the leaves' shade with sunlight through it, clouds' shadows and the band's grade
  (`BAND`); `AF_AIR.dapple()` is the mask. Its total on the walked ground is the one the user chose (112c1d1): `tests/_fa-sky-light.js` holds it within 2.5%.
  To make a place lighter or richer, change the far view, not this. The engine's dark corners stay too: the brown earth's 35% (30d5) was chosen with them.
  Then mist, beams, birds' shadows, motes (`AIR`, by district), butterflies.
- The engine's grade and motes belong to the land a stage begins in, so `BIOMES.af*.grade / ambient` are switched off here.
- Fewer effects: the shade alone, still; the far view with two depths. Reduced motion: everything, still, no birds. In both all depths of the far view move as one.

## Tests
- node: `_fa-sky-mesh.js` (models, ids, the mask's promises), `_fa-sky-frame.js` (every pad: pieces, blits, overdraw, memory by calculation, same place same
  picture, everything let go).
  `_fa-sky-node.js`: the real layout, haze and compositing on a node canvas with a stand-in for the bake, for composition and values (`FLAT=1`: the real 2D fallback).
- render lane: `_fa-sky-studio.js` (models), `_fa-sky-view.js` (places at phone size without the game; `pads:1,5`: the grey-value test at every pad of those districts; `open:1,5`: at the eight walkable places of each that show the most far view: the one that counts, few pads show any), `_fa-sky-play.js` (in the game).
