# The rifts at the Ancient Forest's standard (HD)

The user, 2026-12-24: "I would like to upgrade the graphics of rift 0 to 12 up to the standard of the ancient forest while still keeping the core design and the art direction
in each dungeon the same, including the transitional mechanics/machines. ... start with rift 1, the drowned belfry, the graphics got to be on the same level and details as
ancient forest. Including shading, model details, textures, keep the level design the same. I would like new model for the bosses as well as the monsters."

**What never changes**: maps, positions, sizes of what one collides with, hit areas, warnings' areas, timings, numbers, saves, words, progress. What a thing IS and its colours stay
recognisable: the same design, made properly. A player must know the place at once, and be amazed.

## The standard (look at it before you make anything)
`/home/claude/work/forest-art/send/*.jpg` (the user's favourites: Orivane, Raku, New packs and paths, Cliff joins) and, for the state to be replaced, `/home/claude/work/belfry/before/*.png`.
- **Real geometry.** Everything that stands is a mesh of many parts, each part modelled: a column has fluting, a chipped capital, a separate base, barnacle clusters, hanging weed, a crack with depth;
  not a cylinder with a drawn band. A creature is a smooth skinned body with joints, layered parts (scales, plates, fins, tassels), eyes with depth.
- **Materials with depth.** Colour varies at three scales (a stain over metres, a pattern over a hand, grain), relief bends the light, wet is glossy and dry is not, bronze has verdigris in hollows and worn bright edges.
- **Light.** One key from the upper left, soft self-shadow, dark hollows, a coloured rim, warm lamps that light what is near them. A soft shadow on the ground under all that stands.
- **No straight repeated tiles, no flat fills, no outlines like a cartoon's** (the kit's thin ink is enough). Edges are chipped, silted, overgrown. No visible seam, no square, no straight cut across a picture.
- **Dense but readable**: detail lives at the feet of walls, in corners, round props and along edges; the middle of a room stays calm enough to read a red warning, a monster and a drop on it. Values: the ground darker and quieter than creatures.
- **Alive**: something small moves everywhere (water light, weed, chains, drips, spores, flames), cheaply.

## The tools
- `src/js/31a-hd-stage.js` (`HD`, read its head): how a part plugs into a rift stage: `HD.use('belfry', name, { jobs, start, update, under, ground, over, leave })`, `HD.chunk('belfry', fn)` for the still ground pictures, `HD.pic / HD.draw`.
- `src/js/30a2-forest-artkit.js` (`AF_ART`, read its head): meshes, materials, bakes, live creatures. The forest's own work is your textbook: 30d5 (ground), 30d6 (plants), 30i4 + 30e9 (props, machines), 30f3 (monsters), 30g1a and 30g5a..30g7a (bosses), 30g9 (effects). Take ideas and helper functions, never a forest model: this is a drowned bell tower.
- **Material numbers** (`AF_ART.mat(id, ...)`), 300 + 250 x rift: Belfry `belworld` 300-339, `belprops` 340-399, `belmech` 400-439, `belmons` 440-479, `belboss1` 480-514, `belboss2` 515-549. A mesh uses the core ids 0-39 and ONE range. Each range is one program: keep it lean (it compiles on a phone behind the loading screen).
- **Lights**: `belchurch` (D1, cistern), `belfoundry` (D2), `belstorm` (D3, the bell platform), `belhall` (the hall, the baptism chamber). Named in 31a; to change one, tell the lead.
- **The studio, no game, seconds**: `/home/claude/work/slot-art.sh node tools/forest/art-studio.js out.png sheet.js src/js/31a-hd-stage.js src/js/<yours>.js` with `band: 'belchurch'`, `bg: '#38484A'`. Work here until it is beautiful at GAME SIZE (T 47, res 70) and enlarged.
- **The game**: `HTML=test.html OUT=/tmp/x node tests/_belhd-shots.js [stages]` (through slot-side.sh), after `python3 src/build.py --test-only $PWD/test.html`. Stages: 0 Lower Church (D1), 1 Hall of Three Tides, 2 Kharrox, 3 Bell Foundry (D2), 4 Clapper Counterweights, 5 Nhalu, 6 Storm Galleries (D3), 7 Uldroth. `window.__HD = 0` is the old look, `window.__AF_GL = 1` lets the kit draw on software GL.

## Rules
- Bake once, draw pictures. Per frame only: `drawImage`s, a few cheap lights, at most ONE live GPU creature a frame per item of `AF_ART.live` (bosses, large things only). Nothing allocates per frame. Fewer effects (`HD.low()`) and reduced motion are respected.
- Memory: a stage under 70 MB of HD pictures and targets together with a boss, 30 MB with fewer effects. Everything goes in `leave`.
- The old art stays as the fallback (no WebGL2, `__HD = 0`): wrap or ask `HD.on('belfry')`, never delete it. Red warning areas and their glow tells are untouched.
- Small additive lines in shared files (20*), each marked `v639 HD` with the reason. New work goes into your own file(s).
- Original designs only. No `window.__pp` in src. Nothing from the forest is changed in look.
- One line per change at the end of `docs/NOTES.md`, starting `- v639 HD <topic>:`. Commit often on your branch. Never push, never touch main or another worktree.

## The Belfry: who makes what (files)
| Part | Files | What |
|---|---|---|
| World | 31b1-bel-ground.js | floors, walls, wall tops, drops, bridges, decals of all nine lands, joined without a seam |
| Sea and air | 31b2-bel-sea.js | the sea and the far views, shallow and draining water, islands' cliffs and hanging rock, weather, shafts of light |
| Props | 31b3-bel-props.js | every prop, breakable, loot box, saw, spike plate and floor trap; set dressing at walls and corners |
| Machines | 31b4-bel-mech.js | doors, gates, the raised door, sockets, valves, the clapper scales and lift, the eight rides, crystals, shrines |
| Monsters | 31b5-bel-mons.js | brine crawler, bell leech, reef lantern, reef gnawer, bell roller, their attacks' effects; leaders' marks |
| Bosses 1 | 31b6-bel-varkul.js, 31b7-bel-kharrox.js | Varkul the Chainbound, Kharrox the Bellback: new models, effects |
| Bosses 2 | 31b8-bel-nhalu.js, 31b9-bel-uldroth.js | Nhalu the Lantern Eel, Uldroth the Drowned Herald: new models, effects |
| Gate guards | 31b10-bel-guards.js | the three dungeon gates: Nacrecoil (church), Hollow Cantor (foundry), Orivane (storm), the forest's beasts with their own moves, models, effects and warnings; one line a guard in `BEASTS`. The engine asks a beast's model through `m.hdBoss(c, m, x, y, r)`, the brood's through `m.hdDraw` |

## What the Belfry taught (for every later rift)
- **Look at the Belfry first**: `/home/claude/work/belfry/try3/s0.jpg .. s7.jpg` is what the user calls "exactly what I want". Each part's Belfry file is the textbook for the same part of a later rift; reuse its helpers where they are general, never its models.
- **One heavy browser at a time.** A software-GL stage takes 3 to 4 GB in the graphics process; two together are killed and the pictures come out EMPTY (no props, no buttons, sea where the floor was): that is the machine, not the code. Only through `slot-side.sh`, one stage a run, `free -m` first.
- What a phone pays is counted by `tests/_gl-count.js` and `tests/_ctxlost.js` (live canvases and GL bytes, at `DPR=3`), not by this machine's process size. A new stage may not hold more than its old look did.
- Files are read in the order of their names. A file that uses another's kit when it loads must sort after it (31b11 came before 31b3a: the seal never showed in the game). Check the game, not the studio alone.
- A ground picture not painted yet shows a stand-in in the land's own colours, joined to the land (31b1); nothing may ever show a hole, a square or an old picture for more than a moment on arrival.
- A great beast's body comes out of its models' making in slices of a few ms; nothing is made in one go in play.
- A lit wall or ground is not darkened twice: 20b's grade is off where HD is on.

## What the Belfry's players taught (v640 - v648): do it right the first time
* A thing you can walk behind is sorted by the line its foot stands on. A big arch or gate stands on the line of its BACK wall, never on that of what is in front of it (the north crystal's arch hid the pet). What can hide the pet fades (0.38) while the pet is behind it.
* Nothing of the old look may stay beside the new: a stage with a doorway of its own sets its exit `{ hide: true }`; go through every state of every stage (shut, opening, open, won) and look for old art.
* A guarded gate stands shut until its keeper has fallen, and shows it. The goal text says what to do now.
* Text sits inside its box at every zoom and in the user's own font: measure it (measureText), never a fixed width.
* A soft picture ends at alpha 0 before its picture's edge (grey boxes round shadows); shadow maps on an iPhone do not clamp the depth (studio `IOS=1` shows it).
* Memory: about 100 MB for a stage's canvases and textures at the most; a canvas let go gets width = height = 1; nothing is made during play that can be made behind the loading screen.
* Every copy of a GL canvas onto the game's own costs a phone dearly: at most 2 a part and frame, gather yours (EARTH_HD.batch is the example). Noise is read from a texture, not worked out for every pixel. Still things are baked pictures; only bodies are live.
* No straight seams, no hard cuts, no patches of another colour where two pictures of the ground meet.

## The Garden of Unborn Stars (Rift 2): the design that stays
A night forest that grows eggs instead of fruit, under three unmoving moons (cream, rose, jade), on islands of loam over a starry void, joined by bridges of braided thorny vines.
Section 1 (`garden`, stages 0-2): near-black plum loam, dusty rose, muted jade moss, warm cream eggs that glow gold. Section 2 (`garden2`, 3-5): a cool jade-green ground under an aquamarine void.
Section 3 (`garden3`, 6-8): a deep slate-navy ground under a sapphire void. The user asked for these three colours (v437): they must be told apart at a glance.
Stages: 0 The Egg Orchard (dungeon), 1 the Seedling March (puzzle), 2 Orrubel the Seed-Mother, 3 The Glassless Conservatory (dungeon), 4 The Falling Nursery (puzzle), 5 Ambrel the Void Moth, 6 The Thorn Walks (dungeon), 7 The Seedshot Gallery (puzzle), 8 Calyx Astrum the Starborn Vine.
Lights `gargrove`, `garjade`, `garsapph`. Materials (300 + 250 x 2): `garworld` 800-839, `garprops` 840-899, `garmech` 900-939, `garmons` 940-979, `garboss1` 980-1014, `garboss2` 1015-1049.
Pictures: `RIFT=garden HTML=test.html OUT=dir /home/claude/work/slot-side.sh node tests/_rifthd-shots.js <one stage>`; the state to be replaced: `/home/claude/work/garden/before/`.

| Part | Files | What |
|---|---|---|
| Ground | 331-gar-ground.js | floors, moss, paths, banks and their tops, wall thickets' ground, the march's moss lane, the three boss arenas' floors and rims; the stand-in; painting ahead |
| Void and bridges | 332-gar-void.js | the starry void, three moons, far isles, islands' undersides with hanging roots, the vine bridges, motes, mist, moonlight through the canopy, arenas' skies |
| Props | 333*-gar-props*.js | the nine trees and plants, undergrowth, breakables, loot boxes, thorn spikes, the six garden traps, set dressing at edges |
| Puzzles and doors | 334*-gar-mech*.js | exits' doors and gates, everything of the Seedling March (gates, blocks, boulders, hedges, bloom posts, gifts), the star-bud, stars and shards, seed pods and the hedge |
| Monsters | 335*-gar-mons*.js | thornling, milkcap, star pollen moth, unborn egg, the seedlings, the Milkcap Colossus, their attacks' effects, leaders' marks |
| Bosses 1 | 336-gar-orrubel.js, 337-gar-ambrel.js | Orrubel, Ambrel: new models and effects |
| Boss 2 | 338-gar-calyx.js, 338b-gar-calyx-play.js | Calyx Astrum: new model; its moves, warnings, effects, floor blossoms, entrance, defeat, the Bloom Sigil |
| Guards | 339-gar-guards.js (`GAR_GUARDS`) | the dungeons' lesser bosses: Vesperax (Egg Orchard, for Briar), Raku (Conservatory, for Dust), Thornwake (Thorn Walks, for Root), as 31b10 does it |
| Boss 2 | 338-gar-calyx.js | Calyx Astrum: new model and effects |
| Guards | 339-gar-guards.js (`GAR_GUARDS`), 339b-gar-pavonis.js + 339c-gar-pavonis-gl.js | the dungeons' lesser bosses: Vesperax (Egg Orchard, for Briar), PAVONIS the Stained Star (Conservatory, for Dust; his own design, `AF_BOSS.guest`, materials `garpavo` 3820-3859), Thornwake (Thorn Walks, for Root), as 31b10 does it |


Every part's files are named 331 .. 339 (32a-32d are the earth skills). The parts begun in December stand on gar-hd already (333a, 333b, 334, 335a, 336, 338): look at them first; go on from what is good. 332 (void) is unfinished: /home/claude/work/garden/wip/332-gar-void.js.

## What the Garden's making taught (v649)
* Every thing on the screen has an owner in the table below. In the Garden the island crossings belonged to nobody and were found in their old look on the last evening. When you see old art that nobody owns: say so at once.
* A picture that is only LOOKED FOR (has it been painted?) and not drawn is let go after 20 s and never painted again: touch `p.at` and ask again (334 `has`), or `stay: 1` for what has nothing to show meanwhile (a stage's door).
* While a new picture is still being painted show nothing or a soft stand-in, never the old art: the old stone gate for one second was seen and disliked.
* The ground before a gate stays free of plants and rocks (339 `glade`): the guard, his red areas and the pet must be seen. A guard's colours stand out from his land.
* Paint only where it shows: the void behind the islands cost a quarter of the frame until it was cut to the places where void is seen (332). At a stage's busiest spot at most 20 screens of 2D paint in all (`/tmp/who.js` counts them by the line that paints).
* Red areas that cross are one red, not a darker one (a move's `union`).
* The engine lays ground pictures only inside the map: a lip that hangs past the map's edge needs a strip of its own (331).
* Notices are small pop-ups at the right (20b4 `notes`): a new monster's or trap's short words go into 20b4a.

## The Mouth Beneath the Dunes (Rift 3): the design that stays
A desert swallowed by the fossil jaw of something impossibly large. Islands of sand and stone over an abyss, joined by causeways and by the desert's own creatures and winds.
Section 1 (`dunes`, stages 0-2): dusk under the jaw: ochre sand, black basalt, bleached bone, cyan resonance in the stone, amber; a hot rose and violet sky closed overhead by the jaw, its teeth hanging down.
Section 2 (`mesa`, 3-5), the Rust Flats: white noon; cracked orange clay, huge layered red rocks, glowing pink crystals pushing out of the ground; a bleached blue sky, buttes, mirages.
Section 3 (`nightdune`, 6-8), the Moonlit Dunes: the same sand at night, washed blue and dark; green fireflies, a large moon, galaxy and aurora-like dust; graves, bones that walk, glowing shrooms.
The three must be told apart at a glance, and nothing here may look like the Garden or the Belfry: it is dry, wide, wind-carved, old; big quiet shapes, fine grain in the sand, sharp light and long shadows.
Stages: 0 The Buried Road (dungeon), 1 the Sandstorm Flight (puzzle, side view: the pet flaps through ribs), 2 Sarrukh the Bloom Serpent, 3 The Rust Flats (dungeon), 4 the Echo Chamber (puzzle: six resonator stones), 5 Oneira the Listening Shell,
6 The Moonlit Barrows (dungeon), 7 the Grub Mounds (puzzle: thirteen mounds), 8 Thul-Ammon the Sand Kraken (he seals the rift).
Lights `dundusk`, `dunnoon`, `dunnight` (31a). Materials (300 + 250 x 3): `dunworld` 1050-1089, `dunprops` 1090-1149, `dunmech` 1150-1189, `dunmons` 1190-1229, `dunboss1` 1230-1264, `dunboss2` 1265-1299; the guards `dunashkar` 3980-4019, `duncymbrel` 4020-4059, `dunmorrow` 4060-4099.
Pictures: `RIFT=dunes HTML=.. OUT=.. node tests/_rifthd-shots.js <one stage>`; the state to be replaced: `/home/claude/work/dune/before/`.

| Part | Files | What, all of it |
|---|---|---|
| Ground | 341-dun-ground.js | floors of the three lands (wind ripples, drifts, hard pan, cracked clay plates, slabs of the buried road, bone and basalt breaking through, footpaths), banks, walls' ground and tops, lips and edges, the puzzles' floors (Echo Chamber's bowl, Grub Mounds' bowl, the Flight's sand), the three arenas' floors and rims, the stand-in, painting ahead |
| Sky | 342-dun-sky.js | the far views of the three lands and arenas (jaw, sun, ranges, buttes, moon, galaxy), the abyss, the islands' undersides and hanging sand, causeways and bridges, sand veils, dust, heat, fireflies, light shafts, the Flight's scrolling canyon backdrop |
| Props | 343*-dun-props*.js | every prop of the three lands (20r2's list), breakables, loot boxes, saws, spike plates and thorns of the floor, the nine traps (20r4), sand spouts, small set dressing at edges and walls |
| Doors and puzzles | 344*-dun-mech*.js | exits' doors and gates in all three sections and their seal (20n9d, 20zz9), the Flight's ribs, cairns, amber and gusts, the six resonator stones and the jaw's hum, the mounds with grub and manta popping, altars and lifts |
| Crossings | 344r-dun-rides.js, 344r-dun-rides2-play.js | the thirteen rides (20zzk3d/e: worm, rib, fang, tooth; tumble, prism, devil, hoodoo; wyrm, hand, coffin, soul, spine), all landing pads and ends, routes, trails, bursts |
| Monsters | 345*-dun-mons*.js | dune skitter, hollow grub, echo manta, dune skeleton, bone archer, the brood called by bosses, dune mound, tentacle anchor, their attacks' effects, leaders' marks |
| Boss 1, 2 | 346*-dun-sarrukh*.js, 347*-dun-oneira*.js | Sarrukh, Oneira: new models, moves' effects, warnings, entrance, defeat |
| Boss 3 | 348*-dun-thul*.js | Thul-Ammon: new model (head, eye, tentacles, anchors), effects, warnings, entrance, defeat, the Echo Sigil of the sealing (20m4 asks) |
| Guards | 349-dun-guards.js (`DUN_GUARDS`), 349b/c, 349d/e, 349f/g (rules / body of each) | three beasts of the desert's own for Sand, Echo and Jaw: ASHKAR the Buried Bell-Scale (a pangolin of sandstone and brass tablets; stage 0), CYMBREL the Red Echo (a frilled lizard whose frill is panes of rose crystal; stage 3), MORROW the Barrow Jackal (a grave-lantern jackal of bone and green soul fire; stage 6); as 339 / 339b / 339c do it |

## What the Dunes' making taught (v650)
* A monster is found by VALUE first. The first skitters had the sand's and the bones' colour and a pack read as a heap of bones: put a pack of eight on the real ground, shrink it to phone size and squint. Dark bodies on pale land, pale bodies on dark land, a thin dark rim and a shadow under each, the leader in colours of his own.
* A picture made in the studio comes out dimmer and browner in the game: the film grade takes blue away, the engine's `dark` lies over all. Judge colour with both laid over it (the Gate of Pisces was made twice).
* Ground pictures must be cut on whole device pixels with a margin of 2 px that is thrown away: at uneven zooms (a fight's) an edge between pixels leaves a thin dark line across the floor (341 `arenaJobs`; the same fix went into 331 and 30d5).
* The fog of places not yet seen lies on land only; the open sky stays in view (20b `SEEN`).
* A gate thins out for a guard who stands behind it, not only for the pet (334, 344).
* Until an island's rock is painted it hangs on a soft shape in the land's tones (342); what a ride leads to is asked for 9 tiles ahead.
* Boss sand, dust and rings take the floor's own colour from a measured picture, never from the palette: they were too orange three times.
* The test machine: a game run needs the machine to itself, at dpr 1.5; black pictures mean that its graphics process ran out of memory, not that the game is wrong.

## Leviathan and the Gate of Pisces (v650)
The Pisces Anima remade as Samael was (31s1-31s3): new body, new ice, the same moves, numbers and timings; the gate (20zj, the Silverline Basin) and its boss fight (20zj2) with it. The user's concept sheet is the guide for the look; it stays out of the repo.
| Part | Files |
|---|---|
| Body | 35a-levi-hd.js (`HDLV`, materials `levi` 3860-3899), 35b-levi-hd-draw.js (behind LEVI_GL, as 31s2 behind SAMAEL_GL) |
| Powers' ice | 35c-levi-hd-fx.js (crystals as pictures, `levifx` 3900-3901), 35c-levi-hd-fx2-pen.js (the light and the frost: one small program, two textures), 35c-levi-hd-fx3-play.js (`LEVI_FX`: 20g9's and 20zj2's records drawn; `LEVI_WARN`: the boss's warnings, plain 2D): the four powers, Exodus, the boss's own moves and orbs |
| Exodus (v651) | 35d-levi-exodus.js (`LEVI_FILM`: his film, one line through space he runs along; no picture), 35d2-levi-exodus-sea.js (`LEVI_SEA`: the sea, the walls, him from a texture, the frozen breakers `levifx` 3902), 35d3-levi-exodus-play.js (`LEVI_EXO`: the stage; 20g9 keeps every rule and only begins and steps it, `a.lvS.exo`) | everything lies between the pen's quads (`LEVI_PEN.call`), so two pictures a frame in the kit's sheet and one live body (30a2 `into`) | tests/_lv-film.js, _lv-rules.js, _lvhd-fx-stage.js exodus1 exodus2 exodusB exodusC, _lvhd-game.js party/boss exodus |
| Gate | 35e-pisces-gate-hd.js (`pisgate` 3940-3979): basin, marble land, fish, marks, moon gate, bridge, dais, sky |
| Powers' ice | 35c-levi-hd-fx.js (`levifx` 3900-3939): the four powers, Exodus, the boss's own moves and orbs |
| Gate | 35e-pisces-gate-hd.js (`pisgate` 3940-3979: materials, the marble land), 35e1 (frozen sea, ruins, aurora, snow), 35e2 (props, moon gate, bridge, fish, marks, pool, tideling), 35e3 (`PISGATE_HD`: the place in the game; 20zj asks it) |

## Raziel (v664)
The Gemini Anima made anew from the user's concept sheet (it stays out of the repo): new body, new fire and frost, a new ultimate; the same moves, numbers and timings (`tests/_rz-rules.js`, `STAGE=1` with the stage on). The user: "ignore the current model and create a new model yourself base on the concept art". Only where his paws stand and where his breath begins is still read from the old solver (02f7), because the rules use it; without WebGL2, with `lowFx` or `__HD = 0` the old body and the old ultimate are seen.
| Part | Files |
|---|---|
| Body | 31t1-raziel-hd.js (`HDRZ`, materials `raziel` 3640-3679; two meshes a part: 214k triangles in menus, 61k in fights; `shn`: the large triangles come first and make his shadow alone, 27k), 31t2-raziel-hd-draw.js (`RAZIEL_HD`, behind RAZIEL_GL as 31s2 behind SAMAEL_GL) |
| Light | 31t3-raziel-hd-pen.js (`RAZIEL_PEN`: two programs, the heavy one for `land` and the like, a hue from fire to ice on every quad, pieces of ice, molten stone and gold as pictures, two textures for the ultimate), 31t4-raziel-hd-fx.js (`RAZIEL_FX`: 20g6's records drawn: the four powers, his coming, Thermal Shock, footfalls) |
| Surface | `AF_ART.dress(range, { lib, n, size, tex, relief })` (30a2): a range's own helpers in GLSL and n sheets of its own painted once on the GPU (his six of 384: glaze, goldsmith's drawing, hide, beaten gold, broken glass, horn; 4.7 MB with mipmaps, `mem().sheets`), and a resolve pass of its own that darkens hollows and lights edges (`live({ relief })`). A range that does not ask for it draws as before |
| The Book of Two Heavens | 31t5-raziel-book-film.js (`RAZIEL_FILM`: how he and the two dragons of the element move; no picture), 31t6-raziel-book-make.js (`RAZIEL_LEAVES`: the round floor, the great rings, the dragons painted from his own heads and necks), 31t7-raziel-book-play.js (`RAZIEL_BOOK`: the stage; 20g6b keeps every rule and only begins and steps it) |

## Abaddon (v669)
The Cancer Anima made anew from the user's concept sheet (it stays out of the repo). Same moves, numbers and timings (`tests/_ab-rules.js`, `STAGE=1`). Without WebGL2, with `lowFx` or `__HD = 0` the old body (02f3) and its painter draw.
| Part | Files |
|---|---|
| Body | 31v1-abaddon-hd.js (`HDAB`, materials `abaddon` 3440-3479; 278k triangles in menus, 72k in fights), 31v2-abaddon-hd-draw.js (`ABADDON_HD`) |
| Light | 31v3-abaddon-hd-pen.js (`ABADDON_PEN`: hue 0 tide, .5 moonlight, 1 violet, 2 gold), 31v4-abaddon-hd-fx.js (`ABADDON_FX`: 20g2's records drawn) |
| The Ninth Tide | 31v5-abaddon-tide-film.js (`ABADDON_FILM`: how he and the stage move; no picture), 31v6-abaddon-tide-play.js (`ABADDON_SEA`: sky, moon, sea, ruins, falls, him from a texture; `covers` is 1 only while sea and sky hide the place whole) |
| The gate | 31v7-abaddon-gate-hd.js (`ABADDON_GATE`: the boss's tells and his Ninth Tide with the pockets; 20o2 asks it) |

## Belial (v720)
The Taurus Anima, "The World Pillar", after the user's sheet (not in the repo). Rules untouched: `node tests/_bl-rules.js` (27 situations against origin/main, number for number; `STAGE=1` with the new ultimate's stage).
- `31za1` the body (`HDBL`): a bull built like a citadel: four towers for legs, bone-white and obsidian plates with worn gold, three halls with tiled roofs and lit windows on his back, banners, slabs with the sign in the air, horns in turning rings, the Core of Dominion (five rings, ten stones) in his breast. The head has its own frame (`mask`, `jawbone`, `collar`, `HS` how far it stands forward and up, `HK` its size, `HP0` how it hangs): a pale mask in one stone a side over obsidian, the sign on a black shield, an eye deep under the brow. 205k triangles in the menus, 67k in a fight and in the film. `mason(G)` holds the tools of a builder (tile, block, drum, win, rock, hoopZ, finial, roof, hall, pier) for anything else that must look built. `31za1m` materials 5500-5513, seven sheets of 384.
- `31za2` the door (`BELIAL_HD`) behind the old model's (02f4), which still gives poses, the places the blows are reckoned from and the fallback (`__HD = 0`, fewer effects, no WebGL2). `foot(i)` says where a tower is SEEN to stand: dust goes there, the rules go on asking `footW`.
- `31za3` stone, dust and weight (`BELIAL_PEN`: broken floor, floor pressed down in steps, paving, dust with a lit side, a lens; pieces of rock, battlement, pier and pillar painted once from models), `31za4` the powers (`BELIAL_FX`: a record of 20g3's list is only drawn), `31za5` the film's motion, `31za6` its land and pillar, `31za7` the stage (`BELIAL_DOMINION`), `31za8` what only the Taurus gate's boss lays down (`BELIAL_GATE`): it draws inside 31za4's two pictures (`E.more`), its warnings are one soft red, a World Pillar's lee is lit paving.
- Dominion of the World Pillar is ONE take of 12.4 s laid under the old clock (blows at 8.10 and 8.75 s): he plants himself and the floor cracks; the land tears out with him on it and hangs over a sea of cloud; the citadel opens and the Core goes up as a sun; seven drums of a pillar fall out of heaven behind him, a breath, he comes down; the land is set down like a hammer, the pillar wears away to gold dust, and he with it.
- He is SHOWN turned a little toward the player and turns his face (`face` in `pose`, `lookOut` in 20g3), so that an eye burns from every side but behind; the rules go on asking his own heading.
- Copies of the GPU's picture a frame (`COST=1 tests/_bl-game.js`): powers 1.1-1.4, worst 3; Dominion 1.1, worst 3; the gate 4.0-4.1, worst 6 (two of them the gate's own; with the old body 5.0-5.9, worst 8). Effect pictures 11.5 MB.
- What it taught: amber that adds up past white is darkened to grey by the relief pass: keep green under .95 and blue under .16 in a light and lay the white heart over the body afterwards. Yellow light at half strength over black is olive: a hot crack needs a hard edge there. A picture wider than 2048 px comes back as nothing, without a word (30a2 `live`).

## Bahamut (v675)
The thirteenth Anima (`ophiuchus`), after the user's sheet and his picture of the head (neither in the repo). Rules untouched: `node tests/_bh-rules.js origin/main` (11 situations; `FORM=1..3`; `STAGE=1` with the ultimate's stage).
- `31x1` the body (`HDBH`): gunmetal scales under a silver edge, gold, six wings, eight tendrils with aether running in them, a tail of braided gold. 943k triangles close up, 104k in a fight, 140k in the ultimate (a third shape: the fight's with a closer coat and the whole of his head). His proportions are not in the sculpture but worn: `HS TS AS LS NS NKL` in `read()` / `stand()` (head, trunk, arms, legs, the neck's thickness and length), so a word from the user is one number.
- `31x2` the door (`BAHAMUT_HD`): in a fight (`S.big`) he is drawn `GROW` = 1.575 times the size he flies at; `anchor / bounds / covers` answer for the drawn size, while 20gd keeps reckoning his place from `BIG` 1.46. `stage()` stands him on a page, `preview()` in a box. `31x3` the light (`BAHAMUT_PEN`), `31x4` the powers (`BAHAMUT_FX`), `31x5` the film's motion, `31x6` its ruins and rings (painted once into TB), `31x7` the stage (`BAHAMUT_JUDGE`).
- Final Judgement is ONE take of 17.6 s: the land turns to basalt, the heavens close, a moon crosses the sun, his wings lock open; the tendrils tear three golden rings out of their cradle and hang them in the air; he drinks the sun's crown into a ball of aether; the ray goes down through the rings; a breath of dark; the blow (the old explosion, `cloudVol` in 20gf, finer and set in the film's light); he goes up into the black sun. The fight's own clock is untouched: 6.0 s, slowed (`g.filmTs`, 20b) to the film's 15.6 s, all of it alike.
- What it taught: a thing seen through the clearing round the pet must be the sky's colour, not the land (31x7 `ground` lays it down). Two bursts and a wave's near side make a face for a frame: look at every frame of a burst. New modules are strict (`'use strict'`), because the studio is sloppy and the game is not: an undeclared name passes the one and stops the other.
- He flies over rocks, walls and trees (20gd `step`), as Abaddon since v673.
- **Made anew after the user's word (v722, "the energy ball formed in his mouth looks really bad")**: `31x8` (`BAHAMUT_BALL`) is Convergence. The star is a BODY (material 4869, a boiling sphere) painted in the same picture as he is (31x2 `more`), seated behind the hook of the beak and the near teeth; `look(t)` is its life (spark, a core that will not hold, dark, it takes, five heartbeats, a breath of silence). It lights him: `OB1` in 31x1 adds a point light to every one of his materials (its place goes in the item's tint + 16, its strength in f1.z above his charge), and a cool rim from his own Star on the far side. Round it the pen's `corona`, `limb` (his eight tendrils, drawn by the pen while the eye is close: `coils`), `plasma`, `veil`.
- The eye goes in to his jaws (31x5 `k` runs on a logarithm; 31x7 `stand` holds the anchor `mouth` on the page while `near(t)`), and is thrown back by the ray. `S._act(N)` (31x2 `pose`) lets the film lay hand on neck, jaws and tongue after the solver: `HDBH.crane`.
- The ray is a column (kind `beam`: sheath, wound threads, knots, torn by each ring), the rings are engraved and ring when struck, the front is billows (`surge`; its hue carries how many of its heights go into a wave: noise must be as wide as it is high or it looks like grass), the fireball and the crown of the cloud are 20gf's volume at `uQ.z` 5 (soot on the heads, fire in the cracks, turned off the grid's axes). The white-out is under 0.12 s and under 70 %, none for reduced motion; the old blue negative is not shown with the stage.
- Look at him: `tests/_ba-run.sh out.png shots [sheet]` (studio; `_ba-hd-sheet.js` the film and the powers by their rules, `_ba-model-sheet.js` the body close), `tests/_ba-game.js` (real game).

## Jörmungandr (v720)
The Aquarius Anima, after the user's sheet (not in the repo): a white-ceramic serpent in gold with eight crystal wings on brass wheels, lanterns, a reactor in his breast. He must not look like Leviathan: no blue hide, no fins of flesh; blue is only his light and his glass. Rules untouched: `node tests/_jo-rules.js <commit>` (18 situations, blow for blow; `STAGE=1` with the ultimate's stage). Without WebGL2, with `lowFx` or `__HD = 0` the old body (02f9) and its painter draw.
| Part | Files |
|---|---|
| Body | 31z1-jorm-hd.js (`HDJO`: 44 vertebrae on one line, eight wings, 112 feathers in all, each with a bone of its own in its outer half, a second row between them; 284k triangles in menus, 73k in fights), 31z1b-jorm-stuff.js (materials `jorm` 5440-5451, five sheets of 384), 31z2-jorm-hd-draw.js (`JORM_HD`, the door behind 02f9) |
| Water | 31z3-jorm-pen.js (`JORM_PEN`, 5452-5453: two programs, light and water. Every kind of water has a SURFACE: height, slope, one light from the upper left, light through it, foam that lies on it) |
| Powers | 31z4-jorm-hd-fx.js (`JORM_FX`: 20g8's records drawn) |
| Drowned World | 31z5-jorm-drowned-film.js (`JORM_FILM`: motion only), 31z6-jorm-drowned-play.js (`JORM_DROWN`: the stage) |
- His spine is a line and its vertebrae follow the head: `pose(S)` takes `S.path` (the rules' path, tiles) or `S.curve` (his own units, for the film). The solver of the rules (02f9 `solve`) still runs: seen things may read it and never write it (`P.hdGone`, not `P.dissolve`).
- His head (the user: "Its head and eyes need a refinement") is ONE form (`skullF`: masses melted together, sockets and mouth cut out, skinned by surface nets), and the plates are laid on it (`onSkull`, `lie`); 1.6 times the body's scale (`HS`). His body ("more metallic") is 22 segments of armour; the metal is a mirror of a night sky (`chrome` in 31z1b), a light runs along it, signs and panel lines are cut in by the shader. The kit keeps vertex colours SQUARED (2.2): 0.35 given is 0.10 read.
- His wings (the user: "Bigger wings. 2x as long horizontally"): `WG` has their measures; they stand across the picture whichever way his breast turns, beat slowly, are wider than a phone (`draw` paints only what is on the screen). `S.wingS` makes them smaller: in the film, where he lies in the ball, and in a narrow menu picture, where they also stand up.
- Drowned World is ONE take of 14.6 s and a ripple: his whole flight is one line in space (`way`), the head runs along it, an eye before the stage makes what is near large (`persp`). I a well opens in the sea and he winds himself up out of it; II a ring in the sky lets the sea down; III the waterline climbs over the eye, he passes close before it; IV every current is wound up in his wheel and the light goes; V he lies in a ball of the sea over the small pet, a held breath, it breaks; VI rain, he is water again, one drop.
- What it taught: far halves of rings go to the horizon and no farther (`wall`), or they hang in the sky. Light on water must not saturate: a slope folded by `g / (1 + abs(g))` is water, a clipped one is camouflage. Light kept low in red (`HW`), or the relief pass greys it.
- Studio: `tests/_jo-stage.js` (every power, coming, leaving, the ultimate with the real 20g8), game: `tests/_jo-game.js` (party, `WHO=boss`, `cost`, `menu`).

## Michael (v721)
The Leo Anima, The Crown of Heaven, after the user's sheet (not in the repo). Rules untouched: `node tests/_mi-rules.js <commit>` (18 situations; `STAGE=1` with the new stage on).
- `31m1` the body (`HDMC`): 398k triangles in menus and in the film, 100k in a fight. `31m1b` its materials (6390-6403, range `michael`) and five painted sheets. `31m2` the door (`MICHAEL_HD`): MICH_GL (02fb) asks it first and shows the old model when it says no (`__HD = 0`, fewer effects, no WebGL2). The old solver still answers `anchor` and `bounds`: the rules read those.
- `31m3` the light (`MICH_PEN`, about 10 MB), `31m4` the powers (`MICH_HDFX`), `31m5` the film's motion, `31m6` the stage of Heavenly Judgment (`MICH_JUDGE`): one take, five pictures (ascension, storm, host of lions, judgment descends, the blow).
- The film's finer body is made in the fight's idle time, after all else (`finer()` in 31m2), and let go with him; until it is there the fight's own body plays.
- The head: `PUP` and `PJW` in 31m1 are the profile, pairs of points [in the drawing the forms are made in, where it goes], bent between them as a thin plate; `HINGE` is the jaw's. Change his face THERE, first as an outline over the sheet, not in the forms.
- The body: `rune()` makes every wheel of light (shoulder, haunch, wing roots), `seg()` wraps a limb in plates, `blade()` is a feather. The glow is in the skin (`gk`, `bm`, `eg` in 6390; `barb`, `spn`, `rim` in 6394), no lights. An amber that must stay amber keeps its green under 1.1 before the tone curve: above that it turns lemon.
- A longer or wider body makes the pen's pictures of the running lions larger: if `MICH_PEN.why` says the atlas is full, lower their `px` in 31m3.
- His loading (measured by `tests/_anima-load.sh leo|taurus|ophiuchus`, the same calls without the game): 45 jobs, 9.4 s on the test machine where Belial's are 11.4 s. The film's body (398k) is made only once `arc.state` is 'play'. With the new body on, NOTHING may wake the old painter (GLM, 20k5uz): it is one shader of 1.2 MB and its first use held the test machine's software GPU for 648 s. A nameless `MICH_GL.warm()` (20gb) and a picture asked for before he was ready both did, and the stage never became ready. Until he is there the light stand-in (02f2) plays.
- What it taught: a head that reads as another animal is wrong in its outline, not in its detail; hair relief on a white body burns out in the kit's relief pass (RELIEF's third number, 0.13 here); a flash that fades must fade through ember, never through grey; beasts of light need dark bodies and must hide each other, near before far.
- The film is composed from his HEAD, not his feet (`SHOT`, `lay()`, `paint()` in 31m6): 22 to 30 % down the visible stage, centre third (wide screens a little left), between the HUD's two sides; full size only in the dive and the blow. Two traps: an ultimate looked at without the HUD looks fine and is not (the game's stage is 41 px less high, its upper 150 px are HUD), and a blend from "placed by the head" to "placed by the feet" throws the head upwards: he falls from where he hangs, and only down. In the studio `{"hud":1,"scr":[440,790]}` lays a stand-in of the HUD and guides over the picture; `MICH_JUDGE.seen` tells where the head is.
- Studio: `tests/_mi-stage.sh OUT.png` (SHOTS), game: `tests/_mi-game.js` (party, `cost`, `menu`).

## Asmodeus (v671)
The Scorpio Anima, after the user's sheet (not in the repo; the title in the game stays "The Fester"). Rules untouched: `node tests/_as-rules.js` (27 situations against origin/main; `STAGE=1` with the new ultimate's stage).
- `31w1` the body (`HDAS`): obsidian and old gold, a porcelain mask, the Crucible (a sphere of venom), six legs, seven tails of 13 drums with a blade of venom crystal, a train of silk. 448k triangles in the menu, 46k in a fight, 115k in the ultimate (a third shape, `near()`; let go afterwards).
- `31w2` the door (`ASMODEUS_HD`), `31w3` the light (`ASMODEUS_PEN`: two programs, light and heavens, as Raziel's), `31w4` the powers (`ASMODEUS_FX`), `31w5` the film's motion, `31w6` its models (nave, rose of seven petals, near pier, censer: painted once into TB, 2048 x 1024), `31w7` the stage (`ASMODEUS_SIN`).
- The Seventh Sin is ONE take of 14.3 s: water runs out from under it, a moon rises, the nave grows from the water, the Bloom opens over its hands, six stings and a seventh, a black sun, the breaking, the sign in the moon, it goes to petals. No cut, no other scene.
- What it taught: a stiff spring (w 62, a frame of 1/60) solved for the START of the step swings to and fro every frame and nobody sees it in still pictures: solve it for the end of the step, and measure (every joint's last three steps: each against the one before = a flicker). What an ultimate paints must reach 32 px past the view: its own shake is up to 28. Pictures laid on a sheet need no more than 2 px past the view, not 30 (a fifth of the painting). Things that stand still (the molt's shells) are pictures made anew 15 times a second in turn, not bodies.
- Second round, the upper body after the sheet: broad pauldrons, a breast that holds the Crucible, a shaped waist into the hip plates, long arms, a wider train. The breast is built where the old bones are and brought down in use (`DZ`, `KUP`), so the places the blows are reckoned from stay.

## Raziel's powers made again (v670)
The user: "great catalysm looks great, but other than that the other skills need a complete remake, they still have the remnants of the old graphic system". What went: dials and hoops of thin light, white stars, light laid on light until all was one white glow, and under the new pictures the old ones that still played (20g6's sparks, booms, rings, white flashes; 20g's summon circle, sign and glow; 20b's hit sparks on his blows). `OLD()` in 20g6, `rzNew(id)` in 20g and `rq` in 20b hold them back while `RAZIEL_FX.on()`; without it they all play as before.
* What is there now is MATTER: basalt columns, crystal, gold (meshes, painted once onto the pen's picture of 1024), ground that is lava or a lake (`land`), clouds with a body that turn from fire to smoke or are snow (`puff`), jets that roll and tear (`jet`), a furrow behind each breath (`furrow`, its path kept on `a.rzFur`), a mirror (`glass`). Laid OVER, hardly ever added: only what burns is white, for a tenth of a second.
* The Circuit's two rings are true meshes in his own picture (31t6 `orbit`), so they pass behind and before him; their turn is a phase that is added up (`Sx.ringsA`), never time times speed (that jumps when the speed changes).
* Numbers (art view, screens of light a frame): breaths 0.27 to 0.14, Divide 0.64 to 0.40, Circuit 0.31 to 0.13, coming 0.42 to 0.16, Thermal Shock 0.73 to 0.21, Cataclysm's blow 0.83 to 0.74 and after it 0.78 to 0.96. The pen's pictures 9.8 to 11.7 MB.

## What the phone taught (v651, Sarrukh with three skills stacked: 13 frames a second on an iPhone where a crowd of 40 runs at 60)
* It is not the pixels laid, it is the WAITS: every copy of a WebGL canvas onto the 2D one that follows new GL work stops the page until the GPU is done, and hands over the whole canvas, not the box you draw. Eight a frame were 76 ms. So: `slot` for every live body, `AF_ART.lay` with a name for every pen, no drawing on `AF_ART.canvas` in play. Aim: two waits a frame in all (the kit's sheet, the painter).
* A canvas that is larger than what is on it costs its whole size with each copy. A 2D canvas written and then drawn in the same frame is copied whole too.
* Memory is highest where something large is made before something large is let go: look at the moment a stage is left, not only at the fight (`tests/_v651-mem.js`).
* Read `GQ.ease()` for resolution, samples and loose pieces; never for a warning, a hit, a number, or whether a thing is there.

## THE WAY A BOSS FIGHT IS BUILT (Sarrukh's way; the rule for every boss from now on)
The user, 2026-12-26, on his iPhone with three earth skills stacked: "The sarrukh boss fight is incredible, amazing performance, frame rate when stacked all 3 skills never dropped below 56fps ... Whatever you did to make the sarrukh fight so stable, remember it well, use that method from now on to build boss fights." It was 13 fps in v650. Build a new boss this way from the first line; an old one is stabilised by going down the same list. Textbook: 346, 346a, 346b, 341 (arena), 342 (sky), 20h; NOTES v651.
1. **The arena's floor is painted ONCE**, whole, behind the loading screen, at one sharpness (20h `arenaPaint`, `arenaRes`: 52 px a tile for a ring of 15), kept as eight strips (`slice`) and never written to again. A zoom only scales it. Whatever changes on the floor in a fight (cracks, light, a ring that goes out, a dial that turns) is a small sprite or a piece on the boss's sheet over it, never a new floor. The relief targets are given back.
2. **What lies behind is ONE still picture** (`holdMake`, `holdSky` / `holdLay`), drawn only where the floor leaves the screen open (`S.voids`). What lives in it is a few small still sprites on a clock of 20 a second. `skyOwn()` true, so 20h makes no sky of its own. The teeth, pillars and stones of the rim are true meshes painted once onto the floor.
3. **The boss is one live body with a name** (`AF_ART.live(items, { slot: 'threnn' })`): it goes through the kit's sheet, so all live things of a frame (boss, pets' skills, Anima) reach the 2D canvas in ONE copy at the top of the next frame. Every pen's flush goes through `AF_ART.lay(c, name, ...)`. Nobody draws on `AF_ART.canvas` in play. Two waits for the GPU a frame in all (the sheet, the painter) is the aim; four is the worst that may ever be seen.
4. **Nothing is made, resized or sent again in play.** The working target is pinned from the loading screen on (`AF_ART.pin`), pieces are `keep` with a `px` of their own, meshes `keep: 1`; everything the fight will ever show is ready before "Start". Count it: `canvas made`, `canvas sized`, `GL texture made`, `bufferData` of whole meshes must be 0 a frame in every act, above all when he appears, when he changes phase and when he dies.
5. **A budget of pixels for his body** (`GQ.glK`, `GQ.ease`, `flex: 1`), its box from the bones' own outermost points, only the part that is seen (what is under the ground or off the screen is not drawn), front parts first, 40 pictures a second at most (`held` between), 24 when he lies still.
6. **All that is painted lies on one sheet of small ready pictures** (`DUN1.sheet`): dust, stains, lights, rings, rays, sparks, words. No gradient, no shadowBlur, no text stroked, no path of many strokes a frame. No whole-screen layer of light.
7. **Everything loose asks `GQ.ease()`** for its number and sharpness. Never a warning, a hit, a number, or whether a thing is there.
8. **His coming, his change and his death are the dearest moments**: measure them first. A death may not call up new pictures; its pieces are his own.
9. **Memory**: a fight at 150 MB in all at most (canvases and GL, DPR 3), highest where something large is made before something large is let go: look at loading, the death, the results, the leaving, the next floor (`tests/_v651-mem.js`, `tests/_next-floor.js`).
10. **Measure on this list, not on frames a second**: `tests/_v651-stack.js <boss>` (three earth skills cast twice, Leviathan, fire on the ground, his breach): GL waits 2 a frame, worst 4; changed 2D canvases under 1 screen a frame; `tools/bossperf.js` per act. Then the phone.
* A timer that outlives a floor must look whether a new floor is there before it takes anything away, and a loading job may find its owner gone: `tests/_next-floor.js` plays floors one after another (v652: a player's next floor broke because the kit's six seconds ran out while it loaded).

## THE WAY AN ANIMA'S ULTIMATE IS BUILT (Samael's way; the rule for every Anima from now on)
The user, 2026-12-27: "Samael's ult looks incredible. From now on when you build/remake an ult for anima apply the same method. It looks like a cut scene". An ultimate is a short FILM with acts, not a pile of effects. Textbook: 31s4 (the film), 31s5 (what it is made of), 31s6 (the stage); Leviathan's 35d - 35d3 before it. What he praises is his own drawing sheet brought to life: if he gives one, its beats are the acts (the sheet never goes into the repo).
1. **The rules stay as they are**: every blow, its place, moment, strength and text. The rules' file only begins, steps and ends the stage (`stage.on / step / off`), and whoever else draws the Anima leaves him alone (`staged(a)`). A test of the rules says the same with the stage and without (`tests/_sm-rules.js`). The boss of the gate plays the same film.
2. **Write the film first, without a picture**: acts with a name and times (Samael: awakening, the seal and its breaking, ascension, the fallen star, wrath unleashed, the walk out), and in every act ONE clear thing to see. A quiet or dark moment stands before the great blow; the blow lands where the rules always had it; there is an end (he walks out, all cools, ashes), not a cut.
3. **He acts with his whole body.** Every joint is a line through times (`track`); what hangs behind him (tail, crest, neck) reads the same line a little later: that is weight. Hooves and hands stay where they were put (`STEPS`). He crouches before he leaps, stops dead at a blow, looks at us once.
4. **Depth like a cut scene**: a great thing behind him (the black sun), he between, things before him; once he comes from far to very near. Time may slow, white may stand three frames with him black in it. The camera only pans: no zoom, no turn.
5. **What touches him is modelled in his own picture** (`more`: rock, rings, plates, chains), so that it stands rightly before and behind him and takes his shadow. Broken ground and stones are painted once into one texture and laid as quads that glow, cool and sink. Light, fire, smoke, sky and cracks are one program.
6. **Two pictures a frame, one under the monsters and one over them, on the kit's sheet, he himself painted into a texture: one copy a frame.** The box on the sheet is the whole screen while it plays. Nothing is made in play: slices beforehand, whole behind the loading screen for the gate, let go with him (Samael: 9.8 MB). Everything loose is dealt out at the start with dice of its own and read off by the clock.
7. **Fallbacks**: fewer effects, `__HD = 0` and no WebGL2 keep the older pictures; `calm` (reduced motion) has half the stones, no shaking, no flash.
8. **Check by looking**: the studio for single moments and strips (`tests/_sm-wrath-stage.js`), then the real game with a party and as the boss, and the cost (`tests/_sm-wrath-game.js party|boss|cost`: Samael 1.35 waits for the GPU a frame, 3 at the worst; 5.4 screens painted at the most). OPEN EVERY PICTURE: his body was once missing all through it and no test noticed. Show the user the moments before release.

## HOW AN ANIMA'S ATTACKS ARE LAYERED (v665; the rule for every Anima from now on)
The order of one frame (20b `draw`): the land's own ground, the Animas' floor, every warning, the things that stand, bodies, light over them, the HUD. Nothing of the land may lie over an Anima's attack.
1. **What lies on the floor goes in `drawUnder(c)`** of your moves (domains, craters, seals, soft shadows, the staged ground). Never in the layer over the bodies: it would grey the monsters and hide warnings. Red warnings are painted over it by 20b (`paintTell`): never paint a floor later than that.
2. **Say where it lies**: `floor(add)` calls `add(x, y, how far to each side, how far up the screen)` in tiles for each thing on the floor now. `AN.layers()` (20g) gathers it with the bodies; hedges, trees, pillars and rocks that overlap are seen through (`VEIL`, 0.26). Without `floor` your lava lies behind a hedge.
3. **A staged ultimate has `covers()`**, 0..1: how far its heavens lie over the place. The scenery goes and comes back WITH the heavens (not before: a tree over the stars). Also `skyLit()` for the dark and the fog.
   **The dark behind an ultimate comes by itself** (v667): 20g lifts `LY.ult` while any Anima is `awakened` and in its 'awaken' state, 20b lays everything of the place behind it, dim (0.80 dark, `DEEP` has each Anima's colour). A kit has nothing to do for it: no dark of your own over the place, no fading of props or monsters. `covers()` is only for a picture that hides the place WHOLE (then the land is not painted at all): never answer 1 while the ground can still be seen through it, or let it be seen dark. Light of your own goes in `drawUnder` / `drawGround` (over the dark), your body in `drawAnima`, `drawFx` (never dimmed). Sparks sent through `X.part`, `X.ring`, `X.boom` are dimmed under `covers()`: draw your own.
4. **A new land's ground must be able to go first**: its flat parts in an HD.rift are named in `LANDS` (31a) or drawn by `land(c)`; a picture of the ground painted in `drawGround` alone lies over every Anima.
5. A boss's own pieces are never faded (`hdOwn`, set by 31a for what is not land), nor a trap that can hurt.
6. **The camera** yields only to a boss that is awake and near (`bossOn()`, 16 tiles), never to `mons.find(m => m.boss)`: the boss of a stage exists from its first second. The Anima comes to the pet as the stage opens (seen only, the rules keep their places).
7. In 20b every name is shared by one huge function: a second `function warnZone` silently replaces the first. Search the name before you use it.
8. Look at it in the garden (hedges), the dunes (pads, a hanging rope), a boss's hall and the forest, with the buttons on, at a phone's size, once with the pet far from the Anima.

## A DUNGEON ONE WALKS THROUGH (v654; the same lesson as the boss fight, `tests/_v654-walk.js <stage>` measures it)
1. Walking may paint nothing: the ground of the stage cut to its land and kept whole (`HD.chunk(.., { box })`), the undersides, bridges and the far world behind the loading screen.
2. The far world is two still pictures that close on themselves and are only moved; what lives in it is a few small sprites at 20 a second (372, 342 `worldMake`).
3. A light that is always there is a sprite (`SOFT_PEN`), never a pass of the GL painter: 0 copies a frame while nothing fights.
4. No canvas is written every frame and drawn again: no layer of dark, fog or colour of the screen's size.

## The Sepulchre of Borrowed Hours (Rift 4): the design that stays
A royal burial complex that repeats the same few seconds for ever, dreamed rather than built (the user, 2026-12-15: "more surrealistic. Take Inception and Paprika for inspiration": halls folded upside down, stairs without end, doors on another morning, a parade of clocks). Sharp, cut, polished, silent: masonry, metal, glass. Nothing grows here, nothing is wet, nothing is sand. It may not look like the Belfry (drowned, mossy), the Garden or the Dunes.
Land 1 (`sepulchre`, stages 0-3), the Clockless Halls: blue-black tomb stone banded in old gold, silver urns, hanging hourglasses with a glowing sphere, a stone that falls and rises for ever; dark, lit by gold. Endless arches behind, stopped clocks, pendulums, a hall hung upside down.
Land 2a (`orrery`, stage 4), the Drowsing Orrery: a sleeping astronomer's observatory adrift in a night of dreams; midnight teal stone with silver star inlays, brass orreries, aqua moonlight, dream rose.
Land 2b (`twoages`, stages 5-6), the Hall in Two Ages: ivory marble, silver and gold in a high white sun above an open sky, one half dawn, one half ruin.
Land 3 (`borrowed`, stages 7-9), the Borrowed Stairs: violet stairs and glass bridges in a starless void, black obelisks with violet seams, square corners out of which something looks.
The four must be told apart at a glance.
Stages: 0 The Clockless Hall (dungeon; hourglasses to shatter), 1 The Hour Court (trial: time-balls, crystals), 2 The Borrowed Beast (puzzle: ram, lantern eye, slab mole, the sleeping guardian), 3 Threnn the Second Eater (the Tomb Court), 4 The Drowsing Orrery (dungeon; the drowse), 5 The Three Statues (siege: statues, tomb masons), 6 Vaul the Mourning Reflection (the Raised Gallery), 7 The Corner Kennels (dungeon; giant ice crystals), 8 The Rolling Hour (the roll is the weapon), 9 Khyros the Hound Beyond the Angles (the Final Sanctuary; he seals the rift).
Lights `sephalls`, `seporrery`, `sepages`, `sepstairs` (31a). Materials (300 + 250 x 4): `sepworld` 1300-1339, `sepprops` 1340-1399, `sepmech` 1400-1439, `sepmons` 1440-1479, `sepboss1` 1480-1514 (Threnn 1480-1496, Vaul 1497-1514), `sepboss2` 1515-1549 (Khyros); the guards `sepguard1` 4200-4239, `sepguard2` 4240-4279, `sepguard3` 4280-4319.
Pictures: `RIFT=sepulchre HTML=.. OUT=.. node tests/_rifthd-shots.js <one stage>`; the state to be replaced: `/home/claude/work/sep/before/`.

| Part | Files | What, all of it |
|---|---|---|
| Ground | 371*-sep-ground*.js | floors of the four lands (flagstones with gold lanes, star-inlaid teal, ivory marble in its two ages, violet stone), paths, banks, walls' ground and tops, drops, lips and edges, the trials' and puzzles' floors (Hour Court, Borrowed Beast, Three Statues' ring, Rolling Hour's ring), the three arenas' floors and rims (the Tomb Court's dial and four lanes, the Raised Gallery, the Final Sanctuary's silver ring and alcoves; once, in strips), the stand-in, painting ahead, decals (20s4 DEC) |
| Sky | 372*-sep-sky*.js | the far views of the four lands and three arenas (20s5, 20s5b: arches, clocks, pendulums, the folded halls, the dream parade, the sleeping moon, dawn and ruin, the city upside down), the abyss / void / open sky, the islands' undersides, bridges of tomb slab, marble and violet glass, motes, shafts of light; the arenas' still pictures |
| Props 1 | 373a*-sep-props*.js | every prop, breakable, loot box and piece of dressing of the Clockless Halls and the Drowsing Orrery (20s4: boxtomb, hourglass, fallstone, sepurn, stopclock, mourner, dialslab; orrerybrass, dreambed, moonpillar, candleclock ...), the hourglass's shattering, their traps (20s6: pendulum blades, stopped-clock hands and the third of the halls; the orrery's) |
| Props 2 | 373b*-sep-props2*.js | the same for the Hall in Two Ages and the Borrowed Stairs (silverpillar, sunclock, marblebench, agesarch, gildedurn, ruinblock; voidobelisk, stairstub, cornerglow, glassshard, hourlamp, floatstair), their traps (swap, falling column, heavenly lances; cracking glass, void hands, borrowed-hour rifts), saws and spike plates of the floor |
| Doors and puzzles | 374*-sep-mech*.js | exits' doors and gates of all four lands and their seal (20n9d, 20zz9), everything of the Hour Court (throwers, time-balls, crystals, ghosts), the Borrowed Beast (plates, crystals, the sleeping guardian, triggers), the Three Statues (statues in all states of breaking, wake light), the Rolling Hour (GIANT and FIRE pick-ups, burning trail, portals of the crowd), altars, lifts, the drowse's and the frost's pictures on the pet |
| Crossings | 374r*-sep-rides*.js | the thirteen rides of the hour, stair and lull lands (20zzk3f, 20zzk3d/e: pendulum, hourglass, cogs, clock face; endless stair, door between angles, folding street, mirror shards, dream parade; moon boat, dream pillows, orrery arm, shooting star), all landing pads and ends, routes, trails, bursts |
| Monsters | 375*-sep-mons*.js | second-eater, corner pup, mourning disc in all four lands' light, tomb mason, tomb ram, lantern eye, slab mole, giant ice crystal, the brood called by bosses; their attacks' effects (stopped patch, lunge line, ghost and burst), leaders' marks |
| Boss 1 | 376*-sep-threnn*.js | Threnn: new model, moves' effects, warnings, entrance, defeat |
| Boss 2 | 377*-sep-vaul*.js | Vaul and the Memory Loom, the snare plates, the mirror of the pet: the same |
| Boss 3 | 378*-sep-khyros*.js | Khyros, the Loom and the release plate, the gold echo: the same, and the Memory Sigil of the sealing (20m4 asks) |
| Guards | 379-sep-guards.js (`SEP_GUARDS`), 379b/c, 379d/e, 379f/g (rules / body of each) | three beasts of the rift's own in the places of Tock, Lull and Howl: CORVANE the Stopped Sexton (stage 0), NOCTAPIR the Dream-Eater (stage 4), TESSERINE the Folded Mantis (stage 7); as 349 / 349b / 349c do it |

## The Pale Aurora (Rift 5): the design that stays
A glacier torn out of the world and lifted into the polar night, with a ruined observatory on its back and, over it, an aurora in the outline of a vast open eye. What lies in the ice was here long before the astronomers: frozen dragons, a whale of the sky. Cold, clear, huge, silent; crisp snow with a crust that sparkles, blue ice one can look deep into, black rock, old brass furred with rime, green and rose light moving over everything. It may not look like the sunk stone of the Belfry, the Garden, the sand of the Dunes or the polished tombs of Rift 4; and its ice may not look like the user's ice skills (Leviathan's cut crystal, the frozen of 36a): this is GLACIER ice: rounded by wind, layered, cracked white inside, with snow lying on every upper face.
Land 1 (`glacier`, stages 0-2), the Split Iceberg: polar night, a cold moon, navy depths, deep blue glacier ice under thick smooth snow; dragon ribs and spines in the ice; the aurora's eye high above, green in every rim. Below: a sea of cloud under the moon.
Land 2 (`observatory`, stages 3-5), the Observatory Ruins: slate-teal flagstones inlaid with brass meridians and star charts, roofless galleries, split copper domes gone green, great telescopes, armillary rings, all under snow and hoarfrost; the aurora close overhead, green and ROSE, its light in the polished stone.
Land 3 (`whiteout`, stages 6-8), the Whiteout Summit: the white of a blizzard, wind-packed snow in ripples and cornices (sastrugi), clear blue ice, dark stone shelters, lost climbers' flags, sledges, lanterns; one low amber sun in the cloud, warm fire against the white. The floor's white never glares: snow at 70 to 82 % grey-blue, warm light and blue shadow, so that monsters, warnings and numbers read.
The three must be told apart at a glance.
Stages: 0 The Split Iceberg (dungeon; four great ice crystals to break), 1 The Windbreak Crossing (vanes raise windbreaks on the bridges), 2 Thul the Rime Cocoon (the Sheltered Ice Cave), 3 The Frozen Stair (dungeon), 4 The Avalanche Galleries (deflectors, ice blocks down chutes), 5 Nivora the Aurorawing (the Telescope Platform), 6 Whiteout Ascent (carry the star ember from shelter to shelter), 7 The Last Shelter (dungeon; traps of 20s6h, yetis, golems), 8 Ahuul the White Horizon (the Broad Summit; he seals the rift).
Lights `aurglacier`, `aurobs`, `aursummit` (31a). Materials (300 + 250 x 4): `aurworld` 4320-4359, `aurprops` 4360-4419, `aurmech` 4420-4459, `aurmons` 4460-4499, `aurboss1` 4500-4534 (Thul 4500-4516, Nivora 4517-4534), `aurboss2` 4535-4569 (Ahuul); the guards `aurguard1` 4570-4609, `aurguard2` 4610-4649, `aurguard3` 4650-4689.
Pictures: `RIFT=aurora HTML=.. OUT=.. node tests/_rifthd-shots.js <one stage>`; the state to be replaced: `/home/claude/work/aur/before/`.
Learnt from Rift 4 on the phone (v653: plain walking fell to 45 frames, worst with the void on screen): the far world of a stage is ONE still ready picture, moved, never repainted while one walks, painted only where floor and undersides leave it open; undersides ready before "Start" and kept; no bake of the kit in play over 3 ms, none during a ride; no small pass of light of one's own; every room hazard of the engine (`hazard` in BIOMES) remade with its land.

| Part | Files | What, all of it |
|---|---|---|
| Ground | 381*-aur-ground*.js | the floors of the three lands (snow crust over blue ice with ridges and dragon bones showing through; flagstones with brass meridians; packed summit snow with ripples and windows of clear ice), paths, banks, walls' ground and tops, drops, sharp ice lips and edges, the trials' floors, the three arenas (the Ice Cave's bowl, the Telescope Platform's disc, the Broad Summit's oval; once, in strips), decals |
| Sky | 382*-aur-sky*.js | the far views of the three lands and three arenas (20s6e: the eye of the aurora, polar peaks, the cloud sea, frozen dragons, ruined domes, the storm and its amber sun), undersides (crystal keels), bridges of ice, falling snow in two depths; the arenas' still pictures |
| Props 1 | 383a*-aur-props*.js | every prop, breakable, loot box and piece of dressing of the Split Iceberg and the Observatory (20s6, 20s6b, 20s6d: snowhill, snowrock, icewedge, frozenvane, icetree, bones; obsarch, telescope, statues, orreries ...), the great ice crystals' surroundings, the frost tomatoes (every stage), the hazard `icicle` of these two lands, their traps |
| Props 2 | 383b*-aur-props2*.js | the same for the Whiteout Summit (stonearch, snowrock, icewedge, climbers' things), the four traps of 20s6h (frost-breath idols, geysers, black ice, snowflake sigils), its `icicle` hazard, saws and spikes of the floor |
| Doors and puzzles | 384*-aur-mech*.js | exits' doors and gates of all three lands and their seal, everything of the Windbreak Crossing (vanes, slabs, wind), the Avalanche Galleries (chutes, levers, deflectors, blocks, basins, avalanches), Whiteout Ascent (ember, shelters, bowls, braziers, ice barriers), altars, lifts, frost on the pet |
| Crossings | 384r*-aur-rides*.js | the nine rides of 20zzk3g (bobsled chute, avalanche sled, crystal steps, dragon spine, frozen telescope, aurora ribbon, icicle chime, frost geyser, dragon skull), pads, ends, routes, trails, bursts |
| Monsters | 385*-aur-mons*.js | rime scuttler, veil ray, frost lantern in all three lands' light, yeti, ice golem, great ice crystal, the brood called by bosses; their attacks' effects (ice spike and its line, wind lane, shield aura, leap circle, snowball, ring of spikes) |
| Boss 1 | 386*-aur-thul*.js | Thul: the cocoon on three roots and the hatched wasp with wings of aurora: new models, moves' effects, warnings, entrance, hatching, defeat, the two pillars |
| Boss 2 | 387*-aur-nivora*.js | Nivora: new model, effects, the telescope and the two vanes of her platform: the same |
| Boss 3 | 388*-aur-ahuul*.js | Ahuul the sky whale, the ice shelters, pedestal, ember, anchor and chain: the same, and the Shelter Sigil of the sealing |
| Guards | 389-aur-guards.js (`AUR_GUARDS`), 389b/c, 389d/e, 389f/g | three beasts of the rift's own in the places of Rime, Gale and Whiteout (the giant Cocopets go), as 379* does it |

The three guards: MORAINE the Buried Tusk (stage 0), a woolly colossus the glacier never let go of: one flank and shoulder still locked in a block of clear ice, fur hung with icicles, four curved tusks of blue ice worn into ploughs, green light behind the frozen ribs; he ploughs furrows that throw up a wall of slabs, swings the tusks in a great arc, rears and stamps bergs up round the pet, and his ice breaks off block by block as he weakens. COLLIMAR the Dome Crab (stage 3), a giant hermit crab who lives in a broken observatory dome: slate and brass shell with a slit, a great telescope for an eye stalk and a gun, one claw a pair of brass dividers; he turns the dome, gathers aurora light in the lens and draws a burning line across the floor, throws star plates, shuts himself in and spins. ISENHART the Lantern Hart (stage 7), a white stag taller than a house, his coat blown snow, antlers of black ice branching like lightning and hung with the amber lanterns of all who were lost in the storm; he vanishes in the white and only the lanterns are seen, charges out of it, rakes up spears of ice with the antlers, lets a lantern fall that burns with cold fire. Original beasts of ours, frightening, noble, at home here.

## The Yuggoth Engine (Rift 6, v719): the design that stays
The wreck of a machine from beyond the sky that fell into Gaia and still runs. Land 1 (stages 0-2, `yugwreck`): the Torn Hull, earth and rock with torn violet steel in it. Land 2 (3-5, `yugcool`): the Coolant Vaults, teal frost on black steel. Land 3 (6-8, `yugheart`): the Engine Heart: dirt, rock and buried metal in MAROON (the user chose it over purple). No pink flesh tubes, no smooth round-ended pillars anywhere: pipes are ribbed steel, posts are square girders (the user).
Materials: `yugprops` 5080-5139 (used to 5119). Lights by land: `Y.LIGHT[sec]`.

| Part | Files | What |
|---|---|---|
| Ground, sky | 391*, 392* | floors, banks, voids, bridges, undersides |
| Props, traps | 393a1-a4, 393b | every prop, breakable, trap and hazard |
| Rides, doors, trials | 394r*, 394s | the crossings, exits, seal, the three trials |
| War walker | 394w, 394x | one climbs in and drives it for 20 seconds: smash, ray, missiles; then it blows up and the pet somersaults out |
| Monsters | 395a, 395b | eight monsters and their blows |
| Bosses' kit | 396, 3960 | `YUG_BOSS`: bodies of parts with bones, `seg` (a limb keeps its true proportion: `len`), marks, reds; skins HULL, CHIT, SINEW, GUN, TOOTH, HIDE |
| Bosses | 396a, 397a, 398a, 396p | Kh'aal, Ix-Vorra, Nyar'zhul over the old fights (rules untouched); 396p: cells, pylons and their orbs, capacitors as still pictures |
| Guards | 399, 399a-d (`YUG_GUARDS`) | in the places of Arc, Coolant, Overload |

The three guards: FERROMAW the Lodestone Ape (stage 0) throws scrap by magnetism; CRYOLLUX the Vault Newt (stage 3), clear as glass, bones and heart to be seen, swims under the deck and freezes it; SANGUIR the Pulsewing (stage 7), a steel-boned bat whose wing veins light on the engine's beat.
Old art: `__YUGBHD = 0`, `__YUGGHD = 0`, or no WebGL2.
Tests: `_yughd-boss.js <2|5|8>` (N = pictures; stage 8 needs 25 minutes in the software painter), `_yughd-guards-play.js <0|3|7>` (DO=wmsf), `_yug-walker.js`, `_yug-trials.js`, `_yughd-rides.js`, `_yughd-mons.js`.

## The Library of Unwritten Lives (Rift 7, v721): the design that stays
A library of all the lives nobody lived, come loose into the dark. Land 1 (stages 0-2, `libcat`): parchment marble, walnut and gold, burgundy runners, ink; towers of shelves folding overhead, a black moon. Land 2 (3-5, `libbind`): white marble, silver, spilled quicksilver, the iron of the presses; colonnades over a sea of mist. Land 3 (6-9, `libheav`): cloud marble laid in scales, rose gold, light in the joints; temples and stairs in the clouds. The floors stay at 70-82 % grey in the two bright lands. The contract between its makers: `RIFT7.md`.

| Part | Files | What |
|---|---|---|
| Lights, stage | 401-lib-hd | `HD.light`, `HD.rift('library')` |
| Floors | 401-lib-ground-land (GLSL), 401-lib-ground (`LIB_GROUND`) | three floors, banks, the walls of great books, round windows with a depth of their own, loose things; the three arenas only where 4062 has none |
| Far worlds | 402, 402a | one still picture a land, marched once behind the loading screen; live: leaves, motes, orbs |
| Undersides, bridges | 402b (`LIB_UNDER`) | what hangs under an island; bridges of closed books, marble leaves, cloud steps |
| Props | 403a1 (stuffs and shapes, `LIBP_KIT`), 403a2, 403a3 (models), 403a4 (`LIB_PROPS_HD`) | every prop, breakable, loot, remains |
| Gates, seal, trials | 404s (`LIB_MECH`) | a gate a land in two sizes, the wax seal, the pieces of the three trials (takes `LIB_PROPS.stage` over, the old ones behind it) |
| Rides | 404t (`LIB_CROSS_KIT`: eleven models), 404u (`LIB_CROSS`: Rift 6's play half) | `FAM` says which play a kind has; a new kind needs a row there and a model |
| The three halls | 409 (`LIB_LAST`), floors in 401's `ARENAS` | dark floors with cut joints, inlay and wet ink (green and walnut; slate and silver; ink and aubergine), the far world and undersides of 402 past the rim, shelves, piles and candles round Nhalex; stands over 4062/4065 |

The film look (05c) takes a fifth of the blue away and lifts the blacks: colours of a land are judged through it. In a hall `retro.ease(k)` lays only a part of it (0.55, 0.50, 0.30), all of it again on leaving.
An upright round thing (a ring, a moon) needs its height times 1.36 to look round under the camera's tilt.
Old art: `__LIBMHD = 0` (gates, trials), `__LIBRHD = 0` (rides), `__HD = 0` (all), or no WebGL2.
Tests: `_libhd-trials.js <0|3|6>`, `_libhd-rides.js <stage> [kind ...]`, `RIFT=library _rifthd-shots.js`.

## The Hollow Moon (Rift 8): the design that stays (docs/RIFT8.md is the contract)
Three lands that cannot be mistaken: ash and black sky under one low sun ; teal rock, moonstone and brass over a silver tide ; white marble in inlay, gold, gardens under a black sun.
| What | File | Holds |
|---|---|---|
| Kit | 410 (`MOON8`) | lights `moonmare moondeep mooncastle moontitan moonbalance moonheart`, `PAL`, `FILM`; `MOON8.use(name, parts)` in place of `HD.use('moon', ..)`: keeps our parts out of the Pisces gate and the gate's (35e3) out of our stages; `HD.rift('moon')` for both stands here. Asked by everyone: `surface(x, y)`, `edge`, `lit`, `glow star dust` |
| Ground | 411a (what it is, GLSL), 411b (`MOON_GROUND`) | 401's painter. Mare: ash over lava plates, craters of five sizes, a buried road ; Deep: strata, moonstone, orrery rings, tide windows ; Castle: courts five tiles wide dealt by `courtOf` (star tiles, great flower, garden, slabs, raked sand), walks with vines. Marks 1..3 a land |
| Far worlds | 411c (`MOON_VISTA`) | 402a's way: one picture a land, 28 tiles round, 6 MB. The basin and Gaia behind its opaque rim ; the vault with the great orrery ; the black sun, the palace, the inner tide |
| Undersides, bridges | 411d (`MOON_UNDER`, 6460..6470) | basalt columns, glass, needles ; crystals, weights, hoops ; a palace wall upside down with gold domes, vines, water |
| Sky, air | 411e (`MOON_VOID`) | 402's manager; `sheen()`: moonstone in the floor lights as one walks by; the ring of the sun breathes and never touches its disc |
| Bosses' rooms | 411f (`MOON_LAST`), floors in 411a's `ARENAS` | the Great Crater, the Balance Hall (its north edge is cut: `RIM[1].cut`), the Heart (an island in the sea: `fade` lets its water go over into the far one, nothing hangs under it) |

What the user asked and must stay: rock is always before Gaia; pools show dusk and a gleam, never a second sky (411a `env`); no smooth round pillars: `flat_(s)` gives the six-sided things their edges.
Old art: `__MOON8HD = 0` (all of Rift 8), `__MOON_GROUND`, `__MOON_VOID`, `__MOONHALL` = 0 (each).

## A land's room hazard as a picture of its own (`HAZ_HD`, 31b11; v654)
1. Rules stay in 20b `hazardTick` (area, second of warning, blow). It calls `HAZ_HD.warn(kind, zone)` and `HAZ_HD.hit(rec)`; whoever has no picture for that `kind` in that land gets the engine's old one. A hazard kind of the `area` family (icicle, rocks, holy, hands), `laser` (a lane: q.x, q.y its beginning, q.ang, q.len, q.w) and the `geyser` family are asked already; other point families (gas, spikes) need the same two calls in 20b's last branch.
2. In a file of your own that sorts after 31b11: `HAZ_HD.land('<rift>', '<land = ctx.land, the biome; or *>', { W, H, cells: { name: [x, y, w, h, (w, h) => (x, y, i, j) => [r, g, b, a]] }, kinds: { icicle: { L: seconds it stays after the blow, up: seconds anything stands, floor(D, q), back(D, q), front(D, q), snd } } })`. q.u 0..1 the warning, q.a seconds since the blow (-1 before), q.sd a seed; D.put / D.turn in tiles from the middle, y up is minus, D.add() light, D.lay() stuff, D.few(n) for loose pieces, D.calm(). Ready painters: `HAZ_HD.P` (soft, cloud, ringOf, burst, shardOf, splinters, dust, motes). Short examples: 343h (stuff thrown up), 373c (light that falls). The rift must be an `HD.rift`; no jobs, start or leave of yours: the sheet is painted behind the loading screen and let go by the kit.
3. Look at it with `node tests/haz-studio.js out.jpg <rift> <land> <kind>` (no browser, 1.5 s; FILES=your file), then `RIFT=.. KIND=.. HTML=test.html OUT=.. slot-side.sh node tests/_haz-shots.js <stage>` (COST=1 counts). The red area is painted by the rift's own brood file (335b / 345b / 375b `warns`, which read `X.zones`: 20b's RIFTX hands it over only to the rifts named there: ADD YOURS) and stays whole under your signs: lines, never a filled disc; at the blow at most half a screen of paint, whoever stands in the area stands in front of the light.

## The zodiac gates of Cancer and Scorpio (v678)
Floors: `gstone(p, jd, id)` and `gtone(...)` of 31v0a make any slab (give it the distance inside its joint and a number of its own); dressing goes through `CANCER_DRESS.jobs` / `SCORPIO_DRESS.jobs`, three things a job behind the loading screen, and its pictures are let go after.
| What | File | Holds |
|---|---|---|
| Pen | 31v0-gate-pen.js (`GATE_PEN`) | `make({ name, head, kinds, round, pieces, range, AW, AH, MAXQ })`: one program and one buffer a fight, everything gathered over a frame laid as one picture (30a2 `lay`): `box`, `quad`, `part`, `along`, `curtain`, `hoop`, `sector` (each ray its own length), `pic`. `still()`: a floor, a sky painted once by a program of its own, in strips, behind the loading screen, the program let go at once |
| Abaddon's light | 31v7-abaddon-gate-hd.js (`ABADDON_GATE`) | warnings, waves, moons, the coming and the end |
| Abaddon's arena | 31v8-abaddon-arena.js (`ABADDON_ARENA`) | floor, sea, sky, pillars; `behind`, `picture`, `jobs`, `release` |
| Oracle Shell | 31v9-cancer-grotto.js (`CANCER_HD`) | the shell's floor and rim, clam (twelve pictures of its opening), moon gate, coral, pillars; `under` / `over` its light |
| Asmodeus's court | 31w8-asmodeus-arena.js (`ASMODEUS_ARENA`) | black glass and gold, heptagram channels, blood moon and what covers it (`mood.ecl`), ruins, crown, columns, posts |
| Asmodeus's light | 31w9-asmodeus-gate-hd.js (`ASMODEUS_GATE`) | the same as 31v7 for him, the venom in the floor (`vein`), the gaze of a watch-stone (kind `gaze`) |
| Amber Vigil | 31w91-scorpio-vigil.js (`SCORPIO_HD`) | the courtyard's floor, walls and parapet, watch-stone and its eye at sixteen headings, chime, altar, shard, cover, the great door and its scorpion; `under` / `over` its light |

- 20o1 and 20s1 keep the pictures: `paint()` asks the HD file first, so nothing in the stages asks who painted a thing. 20o and 20s ask `HD9()` before their old sky, floor and light.
- Colours in a `still` are linear and end in pow(1/2.2): a floor that is to look dark has base colours of .005 to .04.
- A warning never asks `GQ.ease()`; embers, motes and fog do (the pen's sharpness goes with it as well).
- The gaze is drawn from the stone's own ray table, so its edge is exactly where the rules stop it; the next heading of a stone that steps shows as a broken violet outline.
- Low effects, `__HD = 0`, no WebGL2: everything as in v675, the new attacks with the old kind of mark.
## The zodiac gates of Taurus and Virgo (v756)
A place is ONE body of distances here (31v0b): floor, walls, rim, what hangs below and what lies about are modelled together in one `map()` and ray-marched once into a still behind the loading screen, so every ledge throws its real shade on what lies under it. Nothing of it is drawn again in play but the picture.
| What | File | Holds |
|---|---|---|
| Modelling | 31v0b-gate-deep.js (`GATE_DEEP`) | `scene({head, map, mat, joint, lit, post, view, top, bot, steps, catch...})` gives the shader's text; `paint(src, R, px, n, B)` its jobs; `thing(src, B, box, px)` one prop or piece; `clouds({...})` a sea of cloud; `L` the words of its language |
| Live light | 31v0c-gate-light.js (`GATE_LIGHT`) | one pen for both gates: `glow glow2 flow beam rim ray star fire fog shaft dust orb whirl mark tail`, hues 0 amber 1 starlight 2 pale gold 3 danger 4 rose 5 pearl; laid as one picture under the bodies and one over them |
| Taurus | 31zc1 court, 31zc2 vault, 31zc3 sky, 31zc4 things and light (`TAURUS_HD`), 31zc5 (`BELIAL_LIGHT`) | the court of the World Pillar, the star vault, the dusk, the great door, the light of Belial's powers |
| Virgo | 31zd1 sanctum, 31zd2 hall, 31zd3 sky, 31zd4 things and light (`VIRGO_HD`), 31zd5 (`GABRIEL_LIGHT`) | the sanctum of eight glass petals, the hall of the Bound Book, daybreak, mirrors, lotuses, lanterns, the book, the winged door; Gabriel's wheel of petals, star spear, crystal heart, cage and crystals, modelled, and their light |

- 20q, 20zc, 20q2, 20zc2 keep every rule, place, time and number; they ask `HD9()` / `HG()` before their old pictures. The two fights' light goes into the gates' own two pictures (`under`, `over`), so a power costs no copy from the GPU of its own.
- Floors look with `view: [1, .72]`, standing things with `[.5, 1]`; `catch: 1` lays a floor at z = 0 for what stands (it cuts whatever is below), never for what flies.
- One call of `map()` a loop: two call sites doubled the time the shader takes to build (19 s against 3 s in the stand-in).
- A filler distance that is always near ("nothing here, .02") stops every ray: give the distance to the plane where the thing begins.
- Amber and gold light loses its warmth as it fades (dim yellow is green): a light's hue goes down toward orange with its strength.
- Virgo has a land of its own in HD (`vgdawn`: the Ascent's without its pink wash); `RIFT_GATES[id].openSky` takes the fog of war off a gate whose sky lies open round it. It also lets the backdrop reach behind the solid tiles and skips the engine's "gaps from another land" fill, which laid a dark flat colour over the sky beside the walls.
- Danger: one soft red in the shape that strikes, with a breath of dark under it on Virgo's bright glass; the spared petals of Eden Reborn shine gold.
- Low effects, `__HD = 0`, no WebGL2: the old pictures.

## Rift 8, Regolith, the Moon Titan (415*, materials 6640-6679 `moonboss1`)
- 415a skins (`REGOLITH_SKIN`), 415b the body (`REGOLITH_BODY`: `strew`, `crag`, `lay` break any 4064 form into plates over silver; `rain` strikes craters), 415b1 his mass (`slabs`: FEW great plates laid by hand over a gross form, flat faces, broken bevels, `river(x, y, z)` says where the silver runs wide; `grit` only along the breaks), 415ba maul, mortar, boulder and the three bodies (`BD` all of him, `BM` the mortar alone, `BR` the boulders), 415c the bones (`REGOLITH_RIG.hang(q)`), 415d the motion (`REGOLITH_MOVES.stand(FX, m, M)` reads 20zk's memory and writes only `M.rg`), 415e the play (`REGOLITH`).
- 20zk is untouched. It asks `MOONTITAN_GL` (20zka) for all that is seen; 415e answers in its place while it is on, and the old titan answers when it is not. Off: `__MOONB1HD = 0`, `__MOON8HD = 0`, `__HD = 0`.
- A sheet laid from three sides must be weighed by the STONE's own normal (`w3_`, from the derivatives of `s.p`): `s.n` is the room's, and the kit's `fb(vec3)` smears on flat faces. Both gave long streaks.
- The kit's relief pass takes white light for a surface and darkens it to grey (what burns must have a colour). His `relief` darkens .17 only; the stones carry their own shade in the vertex byte `oc`.
- White silver on white ash is invisible at play size: a river needs a dark lip, a gold bank and a white middle (`T.mid`, 415a SIL), and he darkens toward the ground.
- The along byte of his rock: 0 .. .2 how near the lip of a crack (light that falls on the faces beside it), .2 .. 1 how deep in it.
- Boulders: all in one live picture, side by side, cut apart as it is laid down: one wait, however many roll.
- Stunned, the brow is led to the fight's weak point (`S.dx`, `S.dy`), never the mark to the brow.
- Tests: `tests/_mt-film.js` (the REAL rules of 20zk in the studio, with `_mt-stubs.js`), `_mt-sheet.js`, `_mt-tools.js`, `_mt-floor.js` (play size on the crater's floor), `_mt-run.sh`; `_mt-game.js` in the game.
