# Rift 9, The Basilica of the Unveiled Eye, in HD: the contract between its makers
The user, 2027-01-01: "Remake rift 9 to the highest quality graphically, I want it to surpass rift 8 visually. 3 new mini bosses." And, of Vellum: "The new boss looks awesome, I expect this level of details from now on with all the bosses and animas".
Rules: docs/HD-RIFTS.md. Maps, positions, collisions, areas of the warnings, timings, numbers, texts and saves stay; only pictures, models, animation and effects are new. The three mini bosses are new creatures with moves of their own (their health and blows as the old ones': veilpet, witnesspet, basaltpet). The first design: docs/rift9-spec.md (the user's own), docs/RIFT9-BRIEF.md. The present art: 20zt*-20zx*, 20zzk3d2 (areas), 20zzk3e3 (rock), 20zzk3k (rides). His notes on this rift in docs/NOTES.md (v478, v619, v625 R9, v627): what he had removed stays removed, what he asked of Eshra, Thessarym and Gharaal stays true. Textbook of the newest standard: Rift 8 (410*-418*) and docs/RIFT8.md; Vellum (4070).

## What makes it surpass Rift 8
One thought runs through everything: **a monastery that grew an eye and turned to stone around it.** Architecture with a pulse: eyelids folded into vaults, lashes that are iron thorns, tear tracks of gilt and red glass down the walls; and light as the main actor: shafts through slits, candle fields, stained glass thrown over the floor, smoke of incense that shows each beam.
- Light with body: every land has ONE great source and its shafts stand in the air (soft, cheap, painted once, moving slowly); wet or polished stone answers it on the floor.
- Carving: real relief (braid, eyelid, thorn, star, script of the first monks), gilt worn through to bole, candle wax run down steps, kintsugi seams of gold where stone broke.
- Depth: five planes at least beyond every rim; what is far is large, calm and hazed.
- Materials told apart at a glance: basalt, calcite, alabaster with light inside it, black iron, old gold, ruby glass, wax.
## The lands: told apart at a glance, floors calmer and darker than creatures
- `cloister` stages 0-2, **the Blind Cloister, night of rain and embers**: volcanic black wet basalt, thousands of small candles in niches, two mountain-high closed eyelids in the cliff, deep red shafts from slits, thorn iron, far below a gorge with red mist. Accent: ember red and candle gold.
- `courtyard` stages 3-5, **the Calcite Court, a white noon without sun**: pale calcite and alabaster, a garden that petrified in flower (stone wisteria, stone lilies, trees with leaves of thin gold), shallow milk-green mirror basins, a veiled silver sky, soft long shadows, verdigris bronze. Accent: verdigris, leaf gold. Floors a good step darker than the white architecture, so that play stands out.
- `sanctuary` stages 6-8, **the Hall of the Great Eye, an eclipse through stained glass**: obsidian floors polished like water, colossal nave of dark porphyry and gold mosaic, a rose window that is an iris, whose ruby, amber and sapphire light lies on the floor (calm where one fights), hanging censers as large as houses, black sun behind the glass. Accent: crimson and gold leaf.
The decorative light must never be taken for a warning: desaturated, soft, no edge; warnings are LEVI_WARN's one soft red. In the red lands the warning stays readable (test it).
## The bosses keep who they are; body, skin, light, motion and effects new, to Vellum's standard and beyond
1. **Eshra the Many-Lidded** (`eshra`, 20zv, 20zva): a calcite scorpion, veined marble, aged bronze, gilt and iron (v625); the tail's great ruby eye behind three carved lids that open like a camera's leaves; shield claws like bronze church doors; gilt lashes; candle wax and candles burning on its back.
2. **Thessarym the Veil Serpent** (`thessarym`, 20zw, 20zwa): seven carved drums of alabaster lit from within, each with a sleeping eye, bronze collars, a veil of thin stone that hangs in folds and lets light through, a noble head with crest and jaw; it pours, never slides like a train.
3. **Gharaal the Buried Witness** (`gharaal`, 20zx, 20zxa): a cathedral that is an animal: basalt and gold mosaic, buttresses for limbs, five broken spires for horns, rose windows along its flanks that light up with its anger, and one enormous eye of ruby, amber and black glass behind four lids: the greatest eye in the game. Its opening is the rift's great moment.
## Three new mini bosses (names, moves, sounds, bestiary words of their own)
- Cloister (stage 0, instead of veilpet): **Cinereth, the Censer Stag**: tall, lean, of black basalt with ember seams; antlers like a wrought-iron chandelier hung with golden censers and lit candles, a mane of incense smoke. Swings the censers in arcs that lay embers on the floor; goes up in smoke and charges out of one of three stags of smoke (the true one has burning candles); rears and brings a rain of falling censers.
- Courtyard (stage 4, instead of witnesspet): **Sephirel, the Alabaster Mantis**: praying mantis of translucent alabaster with gold seams where it broke, wings like leaves of window stone with tracery, scythes of calcite with a gold edge, petrified flowers on its back. Prays (stands still; whoever strikes the folded arms is answered), then a cross cut; leaps from column to column of light; throws crescents of stone that stand in the floor and come back.
- Sanctuary (stage 6, instead of basaltpet): **Vitrael, the Rose-Window Lion**: a winged lion of black iron and stained glass, his mane a great rose window that turns and throws coloured light; bones of lead cames, gold leaf on his muzzle. Mane opens: rays of coloured light sweep with gaps between them; leaps into a pane of glass and out of another (they ring before he comes); a roar that shatters the windows: shards rain round a calm middle.
| Part | Files | Range |
|---|---|---|
| A Kit, ground, sky, bridges, undersides, the light (`BASIL9`, after `MOON8` 410) | 420*, 421* | basworld 7060-7099 |
| B Props, breakables, traps | 422* | basprops 7100-7159 |
| C Trials (Pilgrimage, Containment, Procession), screens, pylons, cones, doors, rides | 423* | basmech 7160-7199 |
| D Brood (calciteleech, witnessscarab, brokensentinel, and what else walks there) | 424* | basmons 7200-7249 |
| E Boss 1 Eshra | 425* | basboss1 7250-7289 |
| F Boss 2 Thessarym | 426* | basboss2 7290-7329 |
| G Boss 3 Gharaal | 427* | basboss3 7330-7369 |
| H The three guards | 428* | basguard1..3 7370-7459, thirty each |
All fork from `rift9`; the coordinator joins them. A commits the kit (materials, lights of the three lands `bas*`, hooks like MOON8.use) EARLY; the others merge `rift9-world` for it. Forbidden shapes: smooth round-ended pillars, pink fleshy tubes, rows of blank eyeballs (an eye here is carved, lidded, jewelled). Budgets, from the first version on: a boss at most 150k triangles in the fight, a guard 60k, at most 140 MB a stage at DPR 3, a stage's ground within 26 MB (ground and sky under 45), 2 GPU waits a frame aimed, 4 at worst (`tests/_v651-stack.js`), nothing baked in play. Off switch per part (`__BAS9*_OFF`), the old art behind it. Names in the shared script begin with BAS9 / CINERETH / SEPHIREL / VITRAEL.

## Part A, the world (`rift9-world`): what stands and how it is used
| File | What |
|---|---|
| 420 `BASIL9` | palettes, lights `bascloister bascourt bassanct` (and the bosses'), shared materials `stone()`, shared shapes `shapes()`, small lights, `use()`. Its head tells the other makers all of it |
| 421a `BAS9_LAND` | what the ground is, in GLSL: laid floors (courts of 6 tiles, in the hall 7), marks, kerbs, walls with arcades, the three rooms of the bosses, windows' light, what wet and polished stone mirrors; meshes of small things |
| 421b `BAS9_GROUND` | paints it behind the loading screen (8 x 8 tiles a picture), stamps props into it, names where windows throw light (`windowsOf`) and where candles burn (`candles`) |
| 421c `BAS9_VISTA` | the three far worlds, ray-marched once: 28 tiles round, rows -12 to 14.5 |
| 421d `BAS9_UNDER` | undersides of the islands with what hangs there, bridges (materials 7076-7078) |
| 421e `BAS9_VOID` | lays it all: world, undersides, bridges; shafts over the windows of 421b, candles' breath, gleams, rain and its rings, smoke |
| 421f `BAS9_LAST` | the rooms of Eshra, Thessarym and Gharaal: floor and sky in place of the old |

Materials 7060-7078; 7079-7099 are free. Off: `__BAS9_GROUND_OFF`, `__BAS9_SKY_OFF`, `__BAS9_HALLS_OFF` = 1 (the old art stands behind each), `__BAS9HD = 0` all of it.
Touched in others' files: 20zt3 (cliff, bridge, bridge's edge step aside), 20zt4 (`warm`, the old grain over a boss's floor), 20zzk3e (`garden2D`, the wash), 31a (`loaded()`: AF_ART.rest for the Basilica). The old red bands and dust (`BAS.gl.stripes`, `.motes`) are wrapped in 421e.
Test: `tests/_bashd-world.js` (its head says how).
## The three guards (428*; materials 7370-7459)
- `428` `BAS9_G`: what the three share: the tools of their bodies (`shards`: a sculpted form broken into flat leaded or mended cells; `cames`, `pane`, `censer`, `candle`, `spike`, `pinnacle`), their materials, the sheet of effects `basg`, `fx9` (409's effects with their own smoke and stone meal; with reduced motion nothing shakes and half flies), `draws` (418's, and `G.fade`: he pales into smoke).
- Body and play of each: `428a` `428a2` Cinereth, `428b` `428b2` Sephirel, `428c` `428c2` Vitrael. `428z` `BAS_GUARDS` hangs them at their gates (stages 0, 4, 6), with their names, voices, bestiary words; health and blows are those of veilpet, witnesspet, basaltpet.
- The old minis come back with `__BAS9_GUARDS_OFF = 1`, `__BAS9HD = 0` or `__HD = 0`. One line in 20zt5 (`BAS_GUARDS.takes`) keeps the old figure from being drawn under the new one.
- Coloured light a guard throws has no red in it (`ROS`, `s.f1.x`): red on this floor is a warning.
- Tests: `tests/_bashd-guards.js` (node: moves, ways out, hanging, numbers, voices, every frame), `tests/_bashd-guards-play.js 0|4|6` (the game, by `RIFT=basilica`; `LOW=1`, `STILL=1`), `tests/basg/*` (studio sheets).
## Parts E and F as made (425*, 426*)
- `4250` `BAS9_KIT12`: what both share over LIB_BOSS (4060, 4064): lights `bas9esh`, `bas9the`; materials (calcite, carved ground, scrolls, folds, panes, bronze, cast, metal, ruby, obsidian, wax, flame, glow, floss); `crust_`, the stone that grows over them at their end and falls at their entrance; a sheet of light (`sheet`), the air's dust in two passes (`airs`), `use` (stage filter).
- Eshra: `4251` skin, `425a` body, `425b` the fight (methods of `ESHRA_GL`; `BAS.gl.pillar`, `BAS.eyeStone`). Off: `__BAS9_BOSS1_OFF = 1`.
- Thessarym: `4261` skin, `426a` body, `426b` the fight (methods of `THESSARYM_GL`, `FIEND_DEFS.thessarym.init`). Off: `__BAS9_BOSS2_OFF = 1`. Off for both: `__BAS9HD = 0`, `__HD = 0`. The older bosses stand behind every switch and every error (three, then the old one).
- To see them: tests/basb/* in tools/forest/art-studio.js (fight.js: a move as a strip, `{boss, act, at: [...]}`), tests/_bashd-boss.js in the game (`2 5`; `MEASURE=1`, `LOW=1`, `CALM=1`).
## Part G, Gharaal (427*, materials 7330-7353 `basboss3`, his own light `basG`)
| File | Holds |
|---|---|
| 4270 `GHARAAL_SKIN` | basalt, calcite, slate, mosaic (each tessera its own stone, `cartoon` sheet), iron, gold, bronze, rose glass, small windows, ruby; `row_` the carver's four friezes by the free byte; only the hull (free byte 1) has fissures; every skin ends at the floor (`s.w.z`), so he can rise out of it |
| 427a `GHARAAL_BODY` | the hull (one form with fissures), slates, ribs, portal, brows, gable, roses, towers, spires, the leg in four parts, arms of voussoirs on a chain; builder's shapes `pane prism stone mould thorn light pinnacle rose spire` (crisp faces) |
| 427b | the eye (7350: cornea, an iris in three layers, the door in the pupil, all by the line of sight), the witnesses' eyes (7351), the lids |
| 427c `GHARAAL_RIG` | `stand` reads 20zx's memory and writes only `M.gh`; `hang` lays every part. What is to look round is pressed by `K.SQ` (.72): the fight's picture is x across, y - z down |
| 427d `GHARAAL` | the play, hung over `GHARAAL_GL` (20zxa); beam and gaze light are cut by `BAS.shadowOf`, over the rift's own red cone |
| 427e `GHARAAL_HALL` | the eye in the wall (`BAS.gl.wallEye`, sealed: gold seam and ivy), slabs of the vault, the node, banners, plants |
Off: `__BAS9_BOSS3_OFF = 1`. Studio: `tests/_gh-run.sh out.png shots [tests/_gh-film.js]` (the real rules with `_gh-stubs.js`), game: `tests/_gh-game.js`.
Learnt: big masses first: basalt near black, cream only on spires and face, the lids the lightest place; an eye that burns white has no iris, so white belongs to the one instant of the strike; a slab with red mosaic reads as a warning.

## Parts B and C, props, traps, trials, gates, crossings (`rift9-props`, 422*, 423*): what is where
| File | What |
|---|---|
| 422a1 `BASP_KIT` | the stuffs (7100-7124: the sixteen shared stones, iris, veil, petrified wood, oak, water, drift, shade, enamel, plush) and the shapes of all of it: `eyelids()` (the rift's own ornament: folds, lashes, seam of gold, an iris of leaded glass; `iris: 1` a friend's, of gold), veils, basalt prisms, gold leaves, trees, wisteria, lilies, slits of glass, `beast()` |
| 422a2 `BASP_DEF` | the fifteen landmarks (pillars, banners, beasts round eye stones, monoliths, pylon, cairn, basin, arch, horn, petrified tree, reliquary, block, shard, spire) |
| 422a3 | loot (chest, crate, urn, barrels), small things on the floor, what stands at the walls' feet (candle walls, choir stalls, lids in niches, organ, relics, gold trees), what remains of a broken thing |
| 422a4 `BAS_PROPS_HD` | when and where: behind the loading screen, one picture a piece; lights, breaking, edges |
| 422b `BAS_TRAPS_HD` | spikes, saw and its rail, mine, arc posts, bolt and flame blocks, laser |
| 423s `BAS_MECH` | gates (a door that is an eye) and the seal; the trials through `BAS.gl.*`: pylon, gaze cone, screens and their shadow, rails, latches, basins, pens, locks, doors, wall eye; the props of the bosses' rooms |
| 423t `BAS_CROSS_KIT`, 423u `BAS_CROSS` | the thirteen crossings: models, and what the game asks (`XR` of 20zzk3e). Their light is gold, never the warnings' red |

The gaze cone is one soft red body of light without an outline, the screens' shadows cut out of it (`coneS`); `drawCone` of 20zt2 lays no tint of its own under a hook that returns 2.
Off: `__BAS9_PROPS_OFF`, `__BAS9_TRAPS_OFF`, `__BAS9_MECH_OFF`, `__BAS9_RIDES_OFF` = 1; `__BASPEDGE = 0`, `__BASPDRESS = 0` (walls' feet, small things). The old art stands behind each.
Touched in others' files: 20b (drawProp, potV, drawTrap), 20b2 (HB), 20n9d, 20n9f, 20zz9 (sealArt), 20zt2 (drawCone), 20zt3 (basBreak, lights, lineTell), 20zzk3e (the trail's short tail), 20zzk3k (XR.glow).
Studios without the game: `tests/bashd-props-studio.js`, `bashd-trial-studio.js`, `bashd-ride-studio.js`, `bashd-ride-models.js`; in the game: `tests/_bashd-parts.js <stage ...>` (its head says how).

## The brood (424a, 424b; materials 7200-7212) and the gaze cones (424c)
Three kinds walk in all nine stages, trials, packs and leaders included: calcite leech, witness scarab, broken sentinel (the minis and bosses are parts E-H; no other spawns them).
`424a-bas-mons-models.js` (`BAS9_MONS_GL`): bodies posed by (action, how far into it): `leech`, `scarab`, `monst` (the monstrance on the scarab's back, a picture of its own, sixteen ways round), `hound`.
Coats by land: 0 tallow and bone, bright iron, aged bronze (pale on black); 1 honey onyx, black iron, green-black stone in gold (dark on pale); 2 cool alabaster, lapis enamel, white marble. Leaders: porphyry, more gold, more candles, a greater sunburst, more spires.
`424b-bas-mons-play.js` (`BAS9_MONS`): actions read from the rules' clocks (`spT`, `m.gaze`, `lockT`, `wT`, `chT`, `stun`), drops (`BAS.gl.drops`), lock lines (`BAS.gl.locks`), red areas without a painter of their own, what a blow leaves, the fallen. Off: `__BAS9_MONS_OFF = 1` (20zt5's old brood wakes again).
- `BAS9_MONS.put(c, id, act, u, dir, x, y, T, r, alpha, lead)` draws one body for whoever needs it; `.fx(name, x, y, z, s, turn)` one of its effects (spat splash shock leechb scarabb houndb crust crack furrow scorch dust puff).
- It paints EVERY `warn` area of the rift without a painter of its own, and every petrification drop whoever spat it: a part with its own painter sets `z.drawn` to a function.
`424c-bas-gaze.js` (`BAS9_GAZE`): the look of ALL gaze cones (scarabs, pylons, bosses' sources): soft red with rays through lashes; cones that cross are one red; a screen's shadow stays open, with a shut eye in it. It hangs on `BAS.gl.cone` / `.preview` (returns 2: 20zt2 adds no tint) unless a painter with `hd9 = 1` stands there first. Off: `__BAS9_GAZE_OFF = 1`.
Test: `tests/_bashd-mons.js 0 1 3 4 6 7 4c` (c: sixty at once).
Measured (studio, res 56, every pose of the three kinds and their leaders): 672 pictures 12.1 MB, effects 0.9 MB, cap 14 MB (7 with fewer effects): the whole set is painted behind the loading screen, so nothing is left to make in play. At a sharper resolution the cap is reached first: a leader's last poses are then painted when it comes into sight.
