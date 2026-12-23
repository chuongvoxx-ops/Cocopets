# Ancient Forest art round: the far view, sky and air (helper C, branch fa-sky)

What this lane needs from the world (helper A, branch fa-world), and the stand-ins used until it lands. Short on purpose.

## Asked of fa-world
1. **The gap mask.** `AF.terrain.get().V`: Uint8Array(MW * MH), 1 where the ground is NOT painted and the far view shows. Kind 8 (open air)
   is always 1. A solid tile (kind 0) is 1 where the forest falls away. Drawing only: K, G, H, walking, hopping and sight do not change.
   Stand-in: `AF_FAR.mask(T)` (30d3), a pure function of the decoded terrain (no bake data, no bundle bytes, about 60 ms once a page):
   islands of forest stay beside about a third of every rim (somewhere for trees to stand), the rest opens; never under a prop, an
   arena's rim marks, water, or a single-tile hole. Take it as it is, or replace it with a baked one under the same name.
2. **The engine's box** (20b `drawWorld`): the backdrop is painted inside the box round `T_GAP` tiles only. One more test there:
   `G[k] === T_GAP || (FR && FR.open && FR.open(tx, ty))`, with `world.engine.open = (x, y) => V[y * MW + x] === 1`.
3. **The chunk painter** leaves V tiles transparent, and hangs its cliff faces (roots, cut wood, stone) under rims over V as over kind 8.
4. **The backdrop hook**: `world.engine.backdrop` calls `AF_FAR.draw(c, { X, W, H, T })` when `AF_FAR` exists, else its mist.
5. **Module order** (30b `AF.ORDER`): add `'sky'` after `'world'`. The module (30d7) draws light and mist on the ground from
   `drawGround`, and birds, pollen and the grade from `drawOver`.
6. **The art kit**: a mesh builder like `GLM.builder`, a `bake(mesh, view, px a unit)` to a canvas, and a place for this lane's
   material block (ids 90..119, `AF_FAR.GLSL`: one function `vec4 skyMat(float id, vec3 P, vec3 N, vec3 A)` returning lit colour and
   coverage). View: orthographic, the game's own tilt (screen x = x, screen y = y * 0.72 - z * 0.695).

## Offered
- `AF_FAR.draw / preload / release / stats`, `AF_FAR.mask`; the shared light mask for dappled ground: `AF_AIR.dapple` (one tile, world anchored).
