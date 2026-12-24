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
- Small additive lines in shared files (20*), each marked `vNEXT HD` with the reason. New work goes into your own file(s).
- Original designs only. No `window.__pp` in src. Nothing from the forest is changed in look.
- One line per change at the end of `docs/NOTES.md`, starting `- vNEXT HD <topic>:`. Commit often on your branch. Never push, never touch main or another worktree.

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
