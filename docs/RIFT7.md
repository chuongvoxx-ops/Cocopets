# Rift 7, The Library of Unwritten Lives, in HD (v721): the contract between its makers
The user, 2026-12-31: "After you push rift 6 you can start on rift 7, get it to the surpass rift 6 in terms of graphics, I want all new 3 mini bosses and remake the 3 super fiends bosses to have graphics and details that would surpass rift 6 bosses."
Rules: docs/HD-RIFTS.md. Maps, positions, collisions, warnings' areas, timings, numbers, texts and saves stay; only pictures, models, animation, effects are new (the three mini bosses are new creatures with moves of their own). The present art and its design: 20za*-20zg*. Textbook of the newest standard: Rift 6 (391-399d), above all 396 `YUG_BOSS` (bodies), 3960 (skins), 398a, 399* (guards), 393a1 (materials with `dress` noise: do the same in your range, it is far cheaper).
Lands: `libcat` sec 0 stages 0-2 the Catalogue of Truth (warm parchment, burgundy, gold, an ink-dark void, a black moon, colossal bookcases, candles); `libbind` sec 1 stages 3-5 the Silver Bindery (white marble, silver, slate void, silver moon, mist, white pages); `libheav` sec 2 stages 6-9 the Ascent of Light (marble and gold stairs through clouds, celestial pink and gold light, platinum, angel statues). Each land told apart at a glance; floors calmer and darker than creatures.
| Part | Files | Range |
|---|---|---|
| Kit, ground, sky, bridges, undersides (`LIB7`) | 401*, 402* | libworld 5740-5779 |
| Props, breakables, traps, hazards | 403* | libprops 5780-5839 |
| Doors, trials, rides, seal | 404* | libmech 5840-5879 |
| Brood (worm, stalker, folio, seraphling, haloguard, ophan) | 405* | libmons 5880-5919 |
| Boss 1 Syllax | 406* | libboss1 5920-5954 |
| Boss 2 Vellum | 407* (body 407a, play 407b; his skins 4070) | libboss2 5955-5978, free to 5984 (5985-5989 are the floor) |
| Boss 3 Nhalex | 408* | libboss3 5990-6029 |
| Guards (3 new mini bosses) | 409* | libguard1..3 6030-6119, thirty each |
Forbidden shapes: smooth, round-ended pillars, pink fleshy tubes. Budget 150 MB a stage at DPR 3, 2 waits for the GPU a frame aimed, 4 at the worst (`tests/_v651-stack.js`). `pre: 1` in AF_ART.live for bodies of many parts.

## The brood, the traps, the shelves (405a, 405b, 403b)
- `405a` `LIB_MONS_GL`: seven bodies (worm, stalk, folio, page, seraph, guard, ophan), materials 5880-5890. Coats by floor: 0 ivory leaves on the brown Catalogue, 1 midnight leaves on white marble, 2 plum and crimson on rose; a leader is black, red and gold in all three. `405b` `LIB_MONS`: baked by action, step and facing (cap 14 MB), effects as small pictures (`FXM`), every red area of the rift without a painter of its own, the ink pools (`stall`: all rims first, then all deeps, so that pools run together), 20zb2's holy fire. `LIB_MONS.put / .fx` for bosses who show or call the brood. 20zb5 sleeps while `LIB_MONS.on()`.
- `403b` `LIB_TRAPS_HD`: `trap` (20n9f), `ward` (20b), `beam` (20zb3 lineTell), the teetering shelf standing, falling (0.26 s, the standing picture turned over) and lying. The rules' sparks of the fall are held back through a stand-in X.
- Tests: `_libhd-mons.js <1|4|7>` (CROWD=1 forty at once, OLD=1, LOW=1), `_libhd-traps.js <1|4|7>`. Off: `__LM_OFF = 1`, `__LIBTHD = 0`.
