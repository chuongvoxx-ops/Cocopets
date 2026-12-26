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
| Exodus (vNEXT) | 35d-levi-exodus.js (`LEVI_FILM`: his film, one line through space he runs along; no picture), 35d2-levi-exodus-sea.js (`LEVI_SEA`: the sea, the walls, him from a texture, the frozen breakers `levifx` 3902), 35d3-levi-exodus-play.js (`LEVI_EXO`: the stage; 20g9 keeps every rule and only begins and steps it, `a.lvS.exo`) | everything lies between the pen's quads (`LEVI_PEN.call`), so two pictures a frame in the kit's sheet and one live body (30a2 `into`) | tests/_lv-film.js, _lv-rules.js, _lvhd-fx-stage.js exodus1 exodus2 exodusB exodusC, _lvhd-game.js party/boss exodus |
| Gate | 35e-pisces-gate-hd.js (`pisgate` 3940-3979): basin, marble land, fish, marks, moon gate, bridge, dais, sky |
| Powers' ice | 35c-levi-hd-fx.js (`levifx` 3900-3939): the four powers, Exodus, the boss's own moves and orbs |
| Gate | 35e-pisces-gate-hd.js (`pisgate` 3940-3979: materials, the marble land), 35e1 (frozen sea, ruins, aurora, snow), 35e2 (props, moon gate, bridge, fish, marks, pool, tideling), 35e3 (`PISGATE_HD`: the place in the game; 20zj asks it) |

## What the phone taught (vNEXT, Sarrukh with three skills stacked: 13 frames a second on an iPhone where a crowd of 40 runs at 60)
* It is not the pixels laid, it is the WAITS: every copy of a WebGL canvas onto the 2D one that follows new GL work stops the page until the GPU is done, and hands over the whole canvas, not the box you draw. Eight a frame were 76 ms. So: `slot` for every live body, `AF_ART.lay` with a name for every pen, no drawing on `AF_ART.canvas` in play. Aim: two waits a frame in all (the kit's sheet, the painter).
* A canvas that is larger than what is on it costs its whole size with each copy. A 2D canvas written and then drawn in the same frame is copied whole too.
* Memory is highest where something large is made before something large is let go: look at the moment a stage is left, not only at the fight (`tests/_v651-mem.js`).
* Read `GQ.ease()` for resolution, samples and loose pieces; never for a warning, a hit, a number, or whether a thing is there.
