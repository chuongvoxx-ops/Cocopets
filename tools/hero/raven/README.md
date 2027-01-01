# Ravenveil's body (v736): the user's posed Tripo model made into assets/hero/a3.js
No skeleton came with it, so it is taken apart, un-posed and given the bones of 31y0. Order (scratch in /tmp/w-tripo; numpy, scipy, trimesh + embreex, fast_simplification, triangle, shapely, libigl, opencv):
1. `/home/claude/work/load.py model.obj` -> m.npz; `s4.py` -> hi.npz (welded), mid.npz; `seg.py` names her parts from seed points.
2. `st1.py` loose feathers, daggers and the left fist off, pieces cut apart, holes closed (hair along its strands). `st2.py` the rest pose, part by part.
3. `st3.py N` whole detailed model (shoulder balls, left elbow of two limbs, neck, wrists, blades on their grips), then N triangles.
4. `st4b.py` islands on two sheets; `st5.py` colour, normals, metal, hollows baked from the 1.3 M; `st7.py` the colours made even; `st8.py` bones, soft shadows, the packed file.
`all.sh` runs 3 and 4. `pics.py --write` puts the menu pictures into 31y0c (from tests/_raven-sheet.js, bg none). `turn.py` lays her beside the original. aura.npz: seal and wisps of the look before.
What is rigid: bracers, fists, plumes (the collar-bone joint carries the mantle, 31y1 `MT`), headpiece. What hangs: skirt and cape on Skirt_0..7, the mantle's back on Scarf_*_2, tail, locks, ribbon.
