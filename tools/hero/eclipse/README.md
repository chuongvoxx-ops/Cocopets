# Eclipse Sovereign's body (v740): the user's posed Tripo model made into assets/hero/a5.js
The same road as ../raven (README there); scratch in /tmp/w-raven5. `all.sh` runs st3 .. st8 and stops when an island finds no place on the sheets.
1. `load5.py`, `s4.py`, `seg.py` (her parts from seed points), `st1.py` (cut apart, holes closed), `st2.py` (rest pose; his right side, mirrored, is her left: arm, leg, shoulder), `st3.py` (whole detailed model, then the light one), `st4b.py` (islands), `st5.py` (bake: each part sees only its own mesh), `st7.py` (colours, metal, lids), `st8.py` (bones, soft shadows, the packed file).
2. Rebuilt, not his: elbow and sleeve folds, glove cuffs, choker, ears under the hair, the halo (his is broken rods). ../raven/aura5.npz: seal and wisps of the look before.
3. `lid.py`: where her eyes shut (blue of the relief sheet, .07 none .. .27 all): the face inside the traced edges of fringe, locks and brows, and behind the locks too, told from hair by colour. `a3lids.py` (with `a3face.py`) paints the same into a3.js's sheet; run it only on an a3.js that has none (/tmp/w-raven5/a3.before.js; tools/hero/raven's st7 makes such a one).
4. `pics.py --write`: the menu pictures in 31y0c.
Wings and halo (`wing` in the file) hang on a frame of their own, upright and a little late (31y1 `A.wing`).
