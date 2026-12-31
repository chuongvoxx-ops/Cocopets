# Ancient Forest: engineering architecture

What the engine really is, how the Ancient Forest survey maps onto it, and how the region's files fit together.
(The engineering copy kept with the code; the design brief and the atlas are not in the repository.) Line numbers are those of `main` at v628 (`ebe9036`); they drift, the function
names do not. 
What exists after stage A (all inert: nothing in the game calls it yet):

| File | What |
| --- | --- |
| `tools/forest/Ancient_Forest.json` | the survey, the user's design data, byte for byte (sha256 `e997417a…c4ed`) |
| `tools/forest-import.py` | survey → runtime dataset; re-runs the kit's verifier; deterministic |
| `src/js/30a-forest-data.js` | `AF_DATA`, generated, 90 KB: every anchor in final map coordinates |
| `src/js/30b-forest-core.js` | `AF`: units, indices, the fixed graph and routes, events, module/save registries, clock, dice, reserved id blocks |
| `tests/_forest-data.js` | node, 12,846 checks: the kit's invariants on the generated data, number for number against the survey, byte stability |
| `tests/_forest-core.js` | node, 38 checks: indices, routes (incl. the reproducible hunt's path), bus, registries, clock, dice |

---

## 1. Engine facts

### 1.1 What kind of engine this is

- **One page, one script.** `src/build.py` joins `src/js/*.js` in filename order inside one `(() => { 'use strict'; … })()`;
  `05a-music-data.js` is left out. A top-level `const` of a later file is visible to earlier files' functions at run time,
  not while the earlier file is being evaluated. `--test-only /abs/name.html` writes a test build with `window.__pp`
  (the `HOOK` string in build.py); production asserts `__pp` is absent. The website build (`--web`, GitHub Pages) is the
  product; the Claude artifact build has a 16 MB limit and a skip list (`src/artifact-skip.txt`).
- **A top-down 2D tile game on Canvas 2D.** Everything that fights is inside one closure,
  `GAMES.dungeon.create(api)` (`20b-game-dungeon.js:12`, 456 KB). The Tower, every Rift and every Anima gate are "floors"
  of this one engine. There is no scene graph, no 3D world and no depth buffer for the world: the GPU is used as
  off-screen painters whose pictures are copied onto the 2D canvas:
  - **GLM** (`20k5uz-gl-mesh.js`, `GLM.builder / render / touch / free`): procedural meshes with a material id per vertex,
    one big fragment shader with a marked block per material family (`/*<NAME-MAT a..b>*/ … /*</NAME-MAT>*/`), rendered
    to an off-screen WebGL canvas. Used live for Animas and big bosses (18–39k triangles), and **baked once into sprite
    pictures** for every Rift's brood (`20zzk5-cath-brood-gl.js` header: "never drawn live … one drawImage a monster a frame").
  - **FGFX** (`20k6h-fire-nidhogg-moves.js:5709`, `NM.FGFX`): the shared effect painter, quads of numbered *kinds*
    (blocks `/*<XX-FX a..b>*/`), flushed in merged passes (`dqBegin/dqEnd` in 20b).
  - **PetGL** (`02h-pet-gl.js`): the pet, its armour (`03b2/03b2b`) and headgear (`03b3/03b3b`) on the GPU; 2D rig fallback
    in `12-arcade.js drawPetRig`.
- **Projection**: orthographic, straight down, square tiles, no foreshortening. `sx(x) = (x - cam.x) * TS * g.zoom + W/2`
  (`20b:2229`). `TS = round(clamp(min(W/9.6, H/12.5), 28, 64) * 1.15)` px a tile (`20b:38`): 47 px on a 390×844 phone
  (8.3 × 18 tiles in view), 74 px on a desktop (≈26 × 14.6 tiles). `g.zoom` eases to 1, 0.86 with a boss up, 0.66–0.78 in
  a Super Fiend arena (`20b:1869`); a module can frame through `RIFT.cam()` / `camPick()` (`20b:2174`).
  Height is drawn only as an upward screen offset (`me.z`, `m.z`: hops, leaps, flights).
- **The map** is one `Uint8Array G[MW*MH]` of tile types `T_SOLID 0, T_FLOOR 1, T_GAP 2, T_MUD 3, T_ICE 4, T_BRIDGE 5`
  (`20-dun-data.js:3`), plus `BI` (biome per tile), `RM` (room), `props` (a Map), made by `genFloor` (rolled, or
  hand-designed through `F.layout.plan`, v619, maps up to ~106×112) or `genRift` (drawn rows of characters,
  `20m-rift-core.js:82`). Walls block everything, gaps block walkers only (`blocked(x, y, r, mode)`, `20b:74`:
  mode 0 walker, 1 flier, 2 ghost). **There is no elevation**: v488's islands "at three levels" say so in their own header
  (`20zzk3d-cath-isles.js`): "The level is a look only: every island stays on the one tile plane". Rift 13's ceilings and
  walls are the same plane with a per-tile orientation and a camera roll (`RIFT.surfAt`, `g.roll`).
- **Ground art**: `DunWorld.chunk(M, cx, cy, T, k)` paints 8×8-tile chunks (`20e-dun-world.js:184`), cached LRU
  (`CHUNK_MAX = 40`, `20b:2235`), at most 3 new chunks a frame, a ring pre-painted, `warmView(z, x, y, secs)` for a view
  about to widen. The backdrop (`DunWorld.backdrop`, `GAP_EXT`) shows through gap tiles only. Lands plug in by extending
  tables at load: `BIOMES`, `PROP_EXT`, `DECAL_EXT`, `GAP_EXT`, `DunWorld.PROPS`, `DunArt.MP` (monster painters).
- **Whole-map costs that a big map would hit** (all sized `MW*MH`, all unconditional today): the fog canvas and its
  ImageData at 4×4 px a tile plus two Float32 arrays (`20b:2303`), the minimap picture at ~7 px a tile (`20b:3213`),
  `flow` (Int16) and a fresh `Int32Array(MW*MH)` on every `buildFlow` (`20b:129`), `explored`. Per-frame loops run over
  the *whole* lists `propList`, `pots`, `mons`, `picks`, `stones` (`draw`, `20b:3385`).

### 1.2 The pet, movement, jump, dodge

- Collider: a circle `me.r = 0.2 + 0.1 * SIZE` tiles, `SIZE = dunPetSize()` 0.66–1.5 (`20b:10, 33`): radius 0.27–0.35,
  **diameter 0.53–0.70 tiles**. Drawn about one tile tall (`T * 1.02 * SIZE * PET_K`).
- Run speed: **4.3 tiles/s** times accessories, haste, mud 0.62, chill 0.6 (`20b:1925`). Stick (`stickVec`), arrow keys.
  `moveEnt(e, dx, dy, mode)` steps of ≤0.2 tile, axis-separated, `settle`/`unstick` push an overlapping body out.
- Jump (`20b:915–1157`, v490–v493): `JHOP = { dur 0.55, h 1.0, dur2 0.62, h2 1.55 }`: a hop of 0.55 s, one tile high; a
  second press in the air is a double jump (0.62 s more, from the height it has); a third press is SMASH; Dodge in a
  double jump is the dive bomb. **A hop is steered like walking and collides like walking**: it cannot cross a gap today.
  In the air (`jumpAir()`: z > 0.2) the pet clears ground-only harm (`hurtPet` with `o.ground`). No cooldown.
  At full speed a hop covers 2.37 tiles, a late double jump about 5.0.
- The Jump button morphs through `JUMP.offer({ kind, go, d, key, ready, label })` (`20b4j-jump.js`), called every frame by
  a device's owner; kinds `launch | zip | zoom | traverse` exist; `JUMP.leap(x, y, { dur, h, z1, done })` is the boarding
  leap; `me.ride` marks a pet being carried (safe, no orders). **TRAVERSE already exists** for Rift 13's gravity wells
  (v586: fresh press only, pad re-arms once stepped off, controller A).
- Dodge: a roll with i-frames (`dodge()`, `20b:898`), perfect dodge inside 0.24 s.
- Falls: monsters knocked over a gap fall and die (`m.falling`); the pet cannot leave walkable tiles, so there is no
  fall handling for it at all.

### 1.3 Monsters, bosses, the attack resolver

- A monster is a plain object from `spawnMon(type, x, y, o)` (`20b:213`) with stats from `MON[type]`
  (`20-dun-data.js:103`: hp, spd, r 0.26–0.46, dmg, xp, kit) scaled by the floor (`F.hpMul, F.monHp, F.dmgMul, F.monDmg`).
  AI: `updMon` (`20b:1447`) → `DunAI.kit(m, A, X)` (shared move library) then `DunAI.mon[type](m, A, X)` (`20d-dun-ai.js`).
  A Rift adds species by writing `MON.x = {…}`, `DunAI.mon.x = fn`, `DunArt.MP.x = painter` from its own file
  (Rift 13: `20zzm-rift-13-rlyeh.js:230`). Unroused monsters do nothing until the pet is within 7 tiles with line of
  sight (`aggroPack`); a roused one out of reach for 5 s is teleported beside the pet (`m.lostT`, `20b:1466`).
- Pathing: a flow field from the pet, BFS over the grid capped at 45 steps (`buildFlow`/`flowStep`), plus `los()`
  (wall tiles only, `20b:123`).
- Population precedent: Rift 13 runs 200 monsters with stable ids under a live cap of 48 (`F.liveCap`, `g.reserve`,
  `liveCapTick`, `20b:1717`).
- Drawing: `drawMon` → `DunArt.monSprite(type, rpx, ph, color, mode, flash)` (`20c-dun-art.js:496`), a cache of pictures
  by type × size × frame × colour × mode. GL broods wrap `MP[type]` to render the GLM model into that cache.
- Bosses: `makeBoss(B, o)` (`20b:275`); the **mini-boss stat template** is the `lesser` path
  (`hp = 4 * F.monHp * 0.42 * BOSS_HP_MEAN(1300) * F.hpMul * kindK * hpK`, `dmg = 1.3 * F.monDmg * 15 * F.dmgMul * 0.85`);
  `lesserBoss(x, y, hpK, name, kind)` (`20b:317`). `killMon` (`20b:429`) ends the floor for a main boss (`bossDeath`) and
  not for a lesser one. Super Fiends are a separate module (`DunFiend`, `20h-fiend-core.js`: bars, phases, own arena).
  The engine knows **one** `g.boss` (camera pull, intro, boss bar); extra bars are placed with `hudBarPos/hudClear`
  (`12b-hud-pill.js:43`).
- **Resolver**: every hit on a monster goes through `hitMon(m, dmg, o)` (`20b:335`; crits, buffs, Anima `outK`, reactions,
  armour, guard, shield, statuses, kill) and `hitArea(x, y, r, dmg, o)`; every hit on the pet through
  `hurtPet(d, src, o)` (`20b:591`; jump-clears-ground, dodge, i-frames, defence, wards, guard, KO → next party member or
  the stage's end, `g.koHook` lets a stage turn a knockout into its own retry).
  Enemy shapes: `warnZone({ shape: circle | 'cone' | 'line', … , fn })`, `zones` (poison, fire, ring waves), `eshot`,
  `lob`, `slam`, `ringWave`, `inCone`, `inLine` (`20b:1315–1345`). Tells are red (`TELL_RED`, v621).
- Statuses on monsters: `burn, venom, chill, freeze, stun, kb`, fear, marks/reactions (`20j-dun-react.js`).
  **Boss CC resistance is built in**: stun ×0.25, freeze becomes a 1.5 s chill, knock-back ×0.12, chill 1 s
  (`hitMon`, `20b:398–405`); a stunned boss takes ×1.5.
- Level scaling: difficulty is a function of the floor `n` (`floorDef(n)`, `20-dun-data.js:260`): `hpMul = (1 + 0.26k +
  0.012k²) * 0.9`, `dmgMul = (1 + 0.13k) * 1.1`, `monHp`, `monDmg`. Pets have a level `dlv` 1..`DLV_MAX` 200
  (`02d-cards.js:85`), `petCombat(p)` gives hp/mp/atk. The link between the two is the recommended level
  `rec(n) = 2n` up to floor 50, then linear to 200 at floor 120 (`riftFiend`, `20m:50`).

### 1.4 Party, weapons, Animas

- Up to four pets (`partyPets()`, `PARTY_MAX 4`, `07b-pets.js:114`); one is played, `switchTo/switchNext` (`20b:644`),
  each keeps hp, mp, cooldowns; a knocked-out member stays down for the stage.
- Weapons: six families of ten (`03c-weapons.js`: `bs cl dd sp sa an`), run by `20b5-dun-weapon.js` / `20b5b-dun-anklets.js`.
- Animas: `DunAnima.create` (`20g-dun-anima.js`), the kit from `animaKitFor(party)` (`07e-animas.js:14`); the second
  Anima ("Dual Binding") needs every party member at stage ≥ `RESONANCE_STAGE`. Elemental moves `DunElem` (20k*), star
  moves `DunStar`, reactions `DunReact`, residue/breakable props `DunResidue` (`RES`), `BREAK_FX` (`20b2-break-fx.js`).

### 1.5 Items, upgrades, currencies (the real recipe list)

Everything is banked into `st` (the save). There is no generic inventory: each kind has its own table and whitelist.

| System | Where | Consumes | Source today |
| --- | --- | --- | --- |
| Pet level (`dlv`) | `gainXP` 20b:550, `dunXpNeed` | XP; foods `st.pantry` (`SNACKS`, 03-items) | fights, food drops, shop |
| Pet evolution, stages 1→7 | `evolve` 09-ui:440, `evoStatusOf` 04-state:407 | bond level, 1 gem `GEMS[nx.gem]` (quartz, amethyst, citrine, emerald, sapphire, starstone: by stage, not by element), **500 crystals** | gems: stage clears 40%, bosses, gates (`gemDrops`, 11-map:51) |
| Fusion | `07c-fusion.js` | Fusion Stones (`st.fusionStones`, 500 crystals each or packs), `fuseUpChance` | crystals |
| Ability cards | `02d-cards.js` (`CARD_MAX_LV 5`), `21f-science.js` | duplicate cards; Blank / Mega Blank Cards (150 / 500 crystals) | gift boxes, boss chests |
| Weapons +1..+10 | `wepUpgrade` 03c:317, `WEP_MAT_NEED` 03c:253 | 1000 coins, **10 × rank crystals**, `st.wmats`: `iron, moon, sky, ember, star` (a six-star asks more) | `wepMatRoll(level, who)`: monsters 10%, elites, mini bosses 2–3, bosses 3–5 |
| Accessories (ring, bracelet) | `03b-accessories.js`, forge `21e-armoury.js` | forge: scrap + coins | drops, forge; salvage gives scrap |
| Armour (3 + 30 + 40 designs) | `03b2*.js`, instance `{ u, d, r, q }` | **no upgrade exists** (rarity `r`, roll `q` fixed at drop) | drops |
| Headgear (32 + 40) | `03b3*.js`, an accessory of type `necklace` with a design | **no upgrade exists** | drops |
| Anima ascension | `ascendCost` 07e:39, `ASCEND` 02e:126 | the Anima's gem ×3/×5, starstones, 500/1000 crystals | gates, bosses |
| Town upgrades | `buyUpgrade` 24d:199 | coins/pearls | play |

Crystals are both earned (5 a cleared stage, first clears, rewards) and bought (`07h-checkout.js`, `CRYSTAL_PACKS`): the
paid currency. Coins and pearls are soft. There are **no gem inlays and no armour/headgear ranks to raise** in the live game.
Loot picked up in a fight is held in the run (`g.coins, g.gems, g.accs, g.mats`) and banked only at the stage's end
(`dunFinish`, `21-dungeon.js:339`; `riftFinish`, `21b-rift-ui.js:119`); XP is written to the pets at once.

### 1.6 Travel, HUD, input

- Screens: the town hub (24*), the Adventure overlay (`openMap`, tabs `world | dungeon | rift`, `setMapTab`,
  `21-dungeon.js:10`). **Gaia** is `WorldMap` (`23b-world-map.js`): a painted 1200×1500 chart, `PLACES` (town, tower,
  rifts, gates, extras), `ICONS` painters, taps → `worldCard(wm, id)` (`23-town.js:68`). A stage starts through
  `startDungeon(n)` / `startRift(id, stage, auto)` → `launchArc(DUN_W, S, …)` (`12-arcade.js:560`) with the floor
  definition `S` (party, kit, Anima); entering costs 3 energy unless `S.autoGo` and needs energy ≥ 8.
- The stage shell (`12-arcade.js`): loading screen (`StageLoad`), Start panel, `arcFrame` (dt capped at 0.05 s),
  pause panel (Resume / Restart / Quit, `togglePause`), auto-pause when the page is hidden, `arcFinish` → `dunFinish`.
- HUD is drawn on the canvas (`drawHUD`, `20b:3175`): party portraits top left, Team button, minimap top right (88 px, a
  26-tile window cut from one picture of the whole floor), Ult / Strong ×1–3 / Dodge / Jump / Switch bottom right
  (`btnU, btnSs, btnD, btnJ, btnSw`, `20b:1760`), the stick bottom left (`inStickZone`: left half of the screen).
  A stage module can take taps first (`RIFT.tap(x, y)`), show one button of its own (`RIFT.hud/act`) or hide the HUD.
  There is **no contextual interact button**: rift objects are used by standing still beside them for 0.75 s.
- Keys (`DUN_KEYMAP`, `12-arcade.js:450`): arrows, F attack, D/S Strong, A Ult, Shift dodge, Space jump, W/Tab switch,
  E Anima, Esc pause. **Gamepad support is one button**: A = Jump (`arcPad`, `12-arcade.js:443`); no stick.

### 1.7 Save, clock, pause

- `st` is one JSON object (`newState`, `04-state.js:93`, `v: 4`), written to `localStorage['pocket-pet-v1']` and to the
  account document where there is one (`Store`). **`sanitize(o)` is a whitelist**: it builds a fresh state and copies
  what it knows; an unknown key is dropped on load. Migrations are per-feature version fields (`armV, hgV, wepV,
  skillsV, rift.ver`) run inside `sanitize`.
- Time: wall clock (`Date.now()`), `savedAt`, away time caught up on load (`catchUp`). In a stage, `g.t` advances with
  real time and stops on pause; `arc.paused`; the page hidden pauses. There is no persistent game clock yet.
- Defeat: the party falls → `api.finish(false, …)` → results → back to the map. `g.koHook` is the existing way out.

### 1.8 Audio, quality, measuring, tests

- Sound effects are synthesised (`sfx.tone/noise`, named blips, `api.sfx.note`); music is the user's own songs by
  context (`05b-music.js`). There are no sound files to add to.
- `st.lowFx` (Fewer effects), `reduceMotion` (system), `st.retro` (film look), `buzz()` (vibration).
- `GQ` (`09c-perf-quality.js:27`): Auto / High / Balanced / Performance: canvas px ratio 2 / 1.5 / 1.25, painter and
  model resolution, 30 fps pacing as the last step. `PERF` (`:63`): frame interval median and p95 over 5 s, frames over
  33/50 ms, JS time of update / draw / lens, counts, GPU layers copied a frame; **no GPU time** (the browser gives none).
  `FPSM` the frame counter. `g.prof` / `profPieces` time the draw's pieces. `PERF.bench()` a fixed stress run.
- Tests: `tests/*.js` drive a test build in Chromium through Playwright (`process.env.HTML`), software GL
  (`--use-gl=swiftshader`), through `window.__pp` (`P.quickStart`, `P.arc.game._dbg`). The machine has two browser
  slots: `/home/claude/work/slot.sh <cmd>`; `/home/claude/work/loadchk.js file` prints page errors and whether `__pp`
  exists. `runbat.sh` runs the battery. Node-only tests need no slot.

---

## 2. The mapping: design metres onto this engine

### 2.1 Scale, calibrated

One number decides everything: **S = 0.5 tiles a metre (1 tile = 2 m)**, the same up as across.

| Check | At S = 0.5 | At S = 1 (rejected) |
| --- | --- | --- |
| Pet collider diameter 0.53–0.70 tiles | 1.1–1.4 m | 0.5–0.7 m |
| Run 4.3 tiles/s | 8.6 m/s; a district lap (≈600 m of path) in ~70 s, so a seam is back after 2–3 laps | 4.3 m/s; one lap ≈ one ore timer |
| Phone view 8.3 × 18 tiles | 17 × 36 m: the brief's "in sight" distances (15 m, 18 m) are the screen | 8 × 18 m: a 14 m path is wider than the screen |
| Pad radius 18 m, arena 21 m | 9 and 10.5 tiles: the size of today's rooms and arenas | 18 and 21 tiles: an arena five phone-widths across |
| Path 8–14 m, narrow 5 m | 4–7 tiles, 2.5 narrow (Rift 13's walks are 2–4) | 8–14 tiles of floor, no scenery in a portrait view |
| Boss shapes 11–18 m | 5.5–9 tiles: inside the boss camera's view, as today's fiends' are | 11–18 tiles: the safe gap is never on a phone's screen |
| Mine 2.25 m, focus 2.5 m | 1.1 / 1.25 tiles from centre: beside it (today's "use" reach is ~1.45) | 2.25 / 2.5 tiles: across a path |
| Boss flight at 1.15× pet, longest passage 430 m | 215 tiles in 43 s | 87 s of pure running |
| Tent to the crown on foot (measured on the graph) | 1,015 tiles, about 4 minutes | 8 minutes |
| Map | 656 × 704 tiles (0.46 M cells) | 1,312 × 1,408 (1.85 M cells) |

The mapping is done once, in the importer: `tile = (metre + OFF) * S`, `OFF = (26, 35)` m; +X east is +x, +Y south is +y
(down the screen), Z stays in metres as data. `AF.m(v)` / `AF.M(t)` convert lengths in code; every shape quoted in metres
in the survey (move sizes, trap radii, reaches) is multiplied by `AF.S` where it is used, never retyped.
S lives in one constant of the importer. Changing it before release is a re-import and a re-bake; after release the
layout is fixed forever, so it must be settled in pass 1.

Jump numbers in the same units (to be measured by W2's test, not assumed): hop 0.55 s, apex 1 tile = 2 m, reach ≤ 2.37
tiles = 4.7 m; double jump apex about 2.5 tiles = 5 m, reach ≤ 5 tiles = 10 m. Survey courses step 11.5–19 m between
landing centres (5.8–9.5 tiles) and rise up to 2.8 m a step.

### 2.2 Height, floors, falls: what the world is made of

The engine has one walk plane. The forest adds, as data and as small engine hooks (§5.4), exactly three things:

1. **A height field.** Every walkable tile carries an absolute height in quarter metres (`AF_TERRAIN.h`, Int16). Walking
   between neighbouring tiles is allowed when the step is ≤ 0.75 m (ramps are graded tiles: the survey's steepest
   passage is 0.311 and its steepest path 0.29, i.e. at most 0.62 m a tile, so every authored grade walks; the 5-point
   spines get their switchback landings at the bends). A bigger step up is a **ledge** (a wall to a walker), a bigger
   step down is a **drop** (walk off: a short fall onto the lower tile, no damage). A hop lands on a higher tile only
   if the pet's height at that moment clears it.
2. **Floors.** `fl = 0` is the ground sheet (one height per tile). Where one walk surface lies over another (a bough over
   a path, the underpass each district must have, the five places where a jump course crosses a walk path and the one where two
   courses cross: 02 DN×CE, 03 DN×CL, 04 OH×IM, 07 CK×BN, 10 MD×CL; 03 CL×EN), the upper
   surface is an **overlap patch**: a small rectangle with its own tile and height arrays and its own floor id (1…n).
   Entities carry `e.fl`. A patch is entered only across its authored end tiles (portals), never from under it. So
   "floor" means a connected walk surface under the pet's feet, and nothing ever snaps to the highest surface at an XY.
   The survey's path links never cross each other in plan (checked: 0 crossings in 12 districts); crossings exist only
   between jump courses, Traverse arcs and paths, which is what makes patches few (est. 2–5 a district).
3. **Air.** In a hop the pet moves as a flier (gaps do not block it) and lands by rule: on a tile it clears → fine; over
   a lower walk surface → it drops there; over nothing → the fall rule: a real lower walkway under it if the bake lists
   one, else back to the last stable foothold on its floor (recorded every time it stands on plain ground outside any
   hitbox), with 1 s of recovery; no reset, no heal, no teleport forward.

Combat respects floors through two gates in the resolver (`canHit`, `canHurt`) and a floor-aware `los`: no damage, no
targeting, no pickup and no aggro between different floors or across a ledge taller than 3 m (the number is W1's to tune).

How it is drawn (the engine's own "height the cheap believable way", `20zzk3e`): nothing is shifted on screen. A terrace
shows its height by the cliff face hanging under its southern edge (depth from the height difference to what is in front
of it, capped at ~5 tiles, fading into mist), by contact and cast shadows, by height tint and haze, and by a far view
seen through the gaps. An overlap patch is drawn over the ground sheet, with what is under it darkened; when the pet is
under a patch the patch is cut away (drawn as a faint outline and its shadow), and what stands on it is hidden.

### 2.3 Brief says / engine reality / what we build

| Brief says | Engine reality | What we build |
| --- | --- | --- |
| Real 3D: true depth, undersides, overlapping levels | 2D canvas, one tile plane, no depth buffer; height is a look | Height field + overlap patches + floor ids (above). Undersides and depth are painted: cliff faces, underside rims, shadows, cutaway. Real for rules, painted for the eye |
| 1.26 × 1.36 km, 246 m climb | Largest map today ~106×112 tiles | One 656×704 map at 1 tile = 2 m, streamed by sectors. Heights kept in metres as data; cliff faces drawn up to ~5 tiles, the rest is haze and far view |
| No loading door, 23 passages part of the forest | A stage is one game instance behind a loading screen | The whole region is **one stage**: one load on entry (Gaia → forest), none inside. Passages are ordinary terrain |
| From the top of 10 the shell and tent are recognisable far below; paired landmark sight lines | The camera looks straight down, ~17×36 m on a phone | A **far-view layer** in the gaps: world-anchored parallax pictures of the lower districts' landmarks (the technique of Rift 13's folded cities), placed by true bearing and height difference; at authored overlooks the camera eases out and toward the landmark. The Sunhole/ancient tree is a far-view landmark from 01 and a place in 10. Literal line of sight across a kilometre is not possible |
| See silhouettes overhead from below, herds through breaks from above | Nothing is drawn above the pet's plane | Overhead: patch outlines, canopy shadow masks and drifting light patches on the ground. Below: the far view shows the district below with herd dots moving from the distant simulation (cheap sprites, 5 Hz) |
| Camera occlusion, canopy cutaways | No occlusion system | Per-patch and per-canopy-prop cutaway alpha when the pet (or a pinned boss) is under it |
| Jump courses with real gaps, 54 / 68 / 78 % of reliable distance; no invisible wall | A hop cannot cross a gap; no pet fall | Hook: flier mode while in a hop + landing/fall rule. Gaps are sized by the bake from W2's measured reliable distance; a rise above 1.2 m (60% of the hop's apex) is absorbed by a sloped perch or split into steps; every course has a lower catch route in the bake |
| Jump onto stumps, tables, over low attacks | Hops already clear ground-only harm | Low props are height-field bumps ≤ 2 m; low boss/trap shapes are flagged `ground` so the existing rule applies |
| Traverse: press, locked target, swept arc, banked camera, clear pads by two collider heights | TRAVERSE exists (Rift 13 wells; v619 rides fly up to 23 tiles) | Reuse `JUMP.offer('traverse')` + `me.ride`. Arcs are 35–117 tiles: flight time 1.6–4 s on an authored speed curve, `warmView` along the arc before launch, the camera leads and rolls a few degrees (`g.roll`). Clearance is checked in the bake against the height field in metres |
| Separate contextual interact so Mine never steals Jump | No interact button; rift objects use stand-still channels | A new canvas button above the stick's side of the action cluster (W7), `AF.map.interact.offer()`, key G, pad X. Mining is press-to-start with three timed strikes |
| Stop attacks, targeting, loot, aggro through ceilings | `los` knows walls only; hits ignore everything but distance | The two resolver gates and floor-aware `los` (§5.4 H7) |
| Show current height on both maps | Minimap has no such thing | Height chip (metres) + floor chevrons on minimap and big map (W7) |
| 880 persistent home slots, GPU instancing with animation textures | Monsters are sprites from a baked cache, one `drawImage` each; live cap precedent 48 | Slots are data records (typed arrays). Only packs in awake sectors are bodies (pool ≤ 48). Models are GLM meshes baked to sprite sheets: that *is* this engine's instancing (a herd costs one blit a head, no GL per monster). Three mesh LODs choose what is baked for the on-screen pixel size (zoom changes, map previews), with hysteresis |
| 10–16 bones, skinning | GLM poses rigid parts, no skinning | Rigid-part rigs (10–16 parts) with authored pose keys per frame; tells are pose frames + FGFX marks |
| Under 2 ms GPU / 1.5 ms CPU for the population; async GPU timing | No GPU timing in the browser; SwiftShader in tests | Report CPU ms (update, draw), draw calls, sprites blitted, pictures held, on the test machine and the user's phone and iMac through `PERF`; GPU time reported as unavailable. Targets stay targets |
| Mini-bosses flee, are chased across districts, clash | One `g.boss`, bosses are stage-bound | Bosses are forest actors (W5 state on the graph) with engine bodies only when near; built on the `lesser` boss path so a kill never ends the stage; own bars |
| Ordinary monsters flee an arriving boss to off-map refuges | Monsters only chase or stand | W3 `evacuate`: packs run the authored exit lanes, then become records again ("away" state, not counted next door) |
| Persistent game clock; timers survive reload, rollback, fast travel | Wall clock, per-stage `g.t` | `AF.clock`: a saved, monotonic forest clock (ms). It advances in the forest and by wall time while away, never backwards. All timers are absolute values of it |
| Atomic grants, overflow inbox, transaction ids | Loot banked at the stage's end | W6 `grant(tx, …)` writes `st` and saves at once, keeps the last 64 tx ids; the run's own coins/gems/mats are swept into the save every 20 s out of combat, at camps, on leave and on page hide (`takeLoot`) |
| Defeated pets dropped at the last safe camp | Party wipe ends the stage | `g.koHook`: the last pet's knockout plays the camp return instead; individual knockouts keep today's switch rule |
| Leave any time by the travel menu | Pause panel: Resume / Restart / Quit | Pause panel in the forest: Resume / Travel (discovered camps, out of combat) / Leave for Gaia. No Restart |
| Gems of eight elements for pet development and inlays; armour and headgear upgrades through every rank | Evolution gems are six, by stage; no inlays; armour/headgear cannot be upgraded at all | New forest items exchange into the real inputs (existing gems, `wmats`, fusion stones). For armour and headgear the smallest honest recipe is a **refit** that raises a piece's own roll `q` inside its rarity band (never its rarity). These are decisions for the user; the defaults are the ones named here |
| Every recipe's inputs farmable in the forest | Weapon ranks and evolutions cost crystals, the paid currency | Crystals are listed in the coverage report as an existing currency with existing sources; the forest neither grants nor sells them |
| District soundscapes | Synthesised blips and the user's songs only | Synthesised beds (filtered noise surf, falls, wind; chirp patterns) per district, cross-faded by sector; boss calls as synthesised motifs |
| Touch, keyboard, gamepad parity | Gamepad = A button | New actions get key + pad button + touch at once (G / X interact, M / Y map, B dodge); a left stick for movement is added in the same place (`arcPad`). Full pad menus are out of scope |
| 60 fps targets on capable devices | The user's iMac and iPhone sit at 30–60 with heavy effects | Budgets in §3.4; `GQ` untouched |

---

## 3. Streaming and performance design

### 3.1 Static world

- `AF_TERRAIN` (W1's bake, §4.2) is decoded once when the stage is created: tile types, biome, height, floor patches.
  0.46 M cells: about 3 MB of typed arrays, a few ms to decode. Nothing is generated: decode only.
- The engine's chunk cache already streams the ground picture (40 chunks of 8×8 tiles, 3 paints a frame).
  A Traverse launch or a boss camera calls `warmView` along what it is about to show; a chunk is never painted
  synchronously beyond the 3-a-frame budget, so a dash never stalls on terrain.
- The engine's whole-map helpers are switched off or windowed for the forest (§5.4 H2): no fog buffers, no whole-floor
  minimap picture, a flow field cleared and searched only in a 96×96 window round the pet with a reused queue.

### 3.2 Sectors

- A sector is 16×16 tiles (2×2 chunks): 41 × 44 = 1,804 of them, 70–90 touched by each district. The bake writes, per
  sector, the ids of everything anchored in it: dressing props, breakables, seams, gather patches, traps, device ends,
  course shelves, slot homes, trail segments, footholds.
- Rings round the camera: **live** (the view + 1 sector: bodies, exact collision, drawn), **awake** (+2 more: packs think
  at 5 Hz as records with positions, traps keep their phase, nothing drawn), **asleep** (the rest: timestamps only).
  The rings lean one sector further in the direction of travel and cover a Traverse's whole arc before launch.
- `AF.world` emits `af:sector:in / af:sector:out` (level live | awake); every module materialises and retires its own
  things on those events. The engine's per-frame lists stay small: `propList` is not used for the forest; W1 keeps a
  pooled live-prop list and hands the visible ones to the depth sort through `ents()`.

### 3.3 Population

- 880 slot records in typed arrays (`state` Uint8, `dueAt` Float64, `hp` Uint8 fraction, `gen` Uint16): nothing per slot
  per frame. A pack (144 of them) is the unit that thinks: one group path round its patrol triangle with local
  avoidance, roles (feed, drink, rest, sentry) as offsets.
- Bodies: an engine monster is made when its pack's sector goes live and returned when it leaves (hp fraction and status
  kept on the record). Pool ≤ 48 bodies (the Rift 13 number); a district holds 67–80 slots in 12 packs, the view holds
  1–3 packs, so the cap is reached only in an evacuation, where the furthest fleeing bodies become records first.
- Drawing: one cached sprite blit a body (plus shadow). Baked frames: 7 species × modes (idle, walk, tell, strike,
  recover, hit, die) × 4–8 frames × 2 sizes ≈ 500 pictures of ~128 px ≈ 30 MB at most if all were held; held per species
  only while a pack of it is awake, capped and freed on leave (as the broods do today).
- Bosses: three actors always simulated (a state machine on the graph, 2 Hz when unseen, real route distance × real
  elapsed time). A body exists while the actor is within ~30 tiles of the camera or engaged; at most two bodies (a
  clash) plus the detached third as an actor only. Live GLM model: ≤ 12k triangles each, the size of today's lesser
  horrors, far under the 18–39k of Rift 13's guardians.
- Never-hit rule: only a body can hurt the pet; a record cannot. Damage between two unseen bosses in a clash is applied
  by the serialised exchange schedule exactly once (W5), never by both the body and the record.

### 3.4 Budgets (targets to measure against, per frame, phone at Balanced)

| Piece | Budget | Counter |
| --- | --- | --- |
| Forest update (all modules, no fight) | ≤ 1.0 ms | `AF.dev` per-module timers |
| Population update with 3 live packs | ≤ 1.5 ms (the brief's CPU target) | same |
| Ground + cliffs + far view | no more than a Rift 8–10 big-area stage costs today | `g.prof` pieces |
| Bodies drawn | ≤ 48 blits + shadows | `PERF` enemies on screen |
| GPU layers copied a frame | ≤ 4 in travel, ≤ 7 with two bosses | `PERF` layers |
| New chunks painted | ≤ 3 a frame (engine rule) | chunk paints |
| Allocation in steady travel | none per frame in forest code | heap sampling in the 20-cycle leak test |
| Save sub-tree | ≤ 24 KB JSON | `tests/_forest-save.js` |

Profiling (W9) runs the same build, device, camera, resolution, warm-up and seed before and after, three warm 60 s runs
each: terrain alone, a full grazing district, an evacuation, a crossing, two duelling bosses, a detached third, a full
party with dual summons and overlapping Strongs and Ults. Reported: median and p95 frame interval, JS ms (update, draw),
blits, GPU layers, pictures held, heap. GPU time, triangles on screen for baked sprites and transparent coverage are
reported as "not measurable here" unless the device exposes them.

---

## 4. The runtime dataset

### 4.1 `AF_DATA` (done)

`tools/forest-import.py tools/forest/Ancient_Forest.json` → `src/js/30a-forest-data.js`. One dataset; the survey JSON is
never read by the game. The importer first re-runs every check of the kit's verifier, then maps, names and indexes:

- header: `S, OFF, MW 656, MH 704, SECTOR 16, counts, defaults` (the survey's timings), `elements` (the engine's eight
  keys), `gems`, `coordSha`;
- `species[7]` `{ id, mon: 'af' + id, name, el, part, slot, behaviour }`; `trapTypes{8}`; `bosses[7]` with `moves[6]`
  `{ id, ix 0..41, name, w, a, r, cd, p, tell, attack, counter }`;
- `districts[12]` `{ id, key 'AF01', name, band, plot, centre, altM, riseM, arena, arenaR, camp, colour, texts, bosses,
  gates, pop, pad0, pads{A..P: [x, y, z]}, links[], habitats[12], traps[6], gather[6], water[] }`;
  a link is `{ ab, k: 'p', len }`, `{ ab, k: 'j', id 'AF01-J1', ix, gap, len, land[] }` or
  `{ ab, k: 't', id 'AF01-V1', ix, name, len, apexZ, sock[2] }`;
  a habitat is `{ id 'AF01-A', ix 0..143, pad, sp, el, rich, ore, pack, s0, slots: [[dx, dy, refillS], …] }`;
- `passages[23]` `{ id 'AFP01', ix, name, a, b, ga, gb, grade, len, spine[] }`.

Ids are the survey's own where it has them and positional where it has none (`AF01-T1..6`, `-G1..6`, `-J1..3`, `-V1..3`,
`AFP01..23`); a slot's id is `habitat.id + '-' + NN` and its index `habitat.s0 + n` (0..879), rebuilt, never stored.
Determinism: survey numbers are parsed as decimals into whole centimetres, become whole thousandths of a tile, and are
printed from integers; lengths use integer square roots; the output order is the survey's. `--check` compares with the
committed file. `tests/_forest-data.js` repeats the verifier on the generated data, compares every number with the
survey through the mapping, recomputes the coordinate fingerprint from the parsed numbers and runs the importer twice
for byte identity.

### 4.2 `AF_TERRAIN` (W1's bake, pass 1)

`tools/forest-bake.py` (stdlib, deterministic like the importer) reads `AF_DATA` and W1's authored shaping file
(`tools/forest/shape.json`: per link a centre-line with curve offsets, widths, shoulders, switchback landings, shelf
footprints, underpass and patch rectangles, dressing lists) and writes `src/js/30c-forest-terrain.js`:

- `rows`: tile type + biome, run-length rows (est. 250–400 KB of text for 0.46 M cells; base-93 packed if it must shrink);
- `h`: height in quarter metres, run-length by row for walkable tiles only;
- `patches[]`: `{ id, d, fl, x, y, w, h, tiles, heights, portals[] }`;
- `lines[]`: the final centre-line of every walk link and passage (what bosses, herds and pin guidance follow) and the
  final shelves of every course, with `{ gapT, riseM, catch }` a hop;
- `sectors[]`: the anchored ids of §3.2; `footholds[]`; `colliders[]` for props (circle or box, floor, height);
  `dress[]`: `[kind, x, y, rot, scale, variant]` transforms; `gather[]` positions for the 72 patches; `camps[3]`,
  `gates[46]` gate markers; `overlooks[]`; `farview[]` landmark anchors.

The bake asserts: every survey anchor stands on walkable ground of the stated height (±0.25 m); every walk link and
passage is walkable both ways within the step rule; every course is hoppable both ways at the stated gap fractions of
the measured reliable distance; every Traverse arc clears the height field by two collider heights; every trap leaves a
3 m dry bypass; each district has ≥ 1 underpass with two exits; region connectivity equals the graph's; nothing changes
when run twice. `tests/_forest-terrain.js` (node) re-checks all of it on the generated file.

**Wave 0 ships a skeleton bake first** (discs for pads, straight strips for links and spines, flat shelves, no dressing)
so every other workstream has ground to stand on the first day; shaping replaces it without moving any anchor.

---

## 5. Module plan

### 5.1 Files, in build order

Every forest file is `src/js/30*.js`: after everything else, so `MON`, `DunAI`, `DunArt`, `DunWorld`, `GLM`, `BIOMES`,
`JUMP` exist when a forest file extends them at load. One owner a file; nobody edits another workstream's file.

| File | Owner | Holds |
| --- | --- | --- |
| `30a-forest-data.js` | generated (importer; W9 keeps it) | `AF_DATA` |
| `30b-forest-core.js` | W8 (exists; additions by request) | `AF` core (§5.3) |
| `30c-forest-terrain.js` | generated (W1's bake) | `AF_TERRAIN` |
| `30d-forest-world.js` | W1 | module `world`: map, height, floors, collision rules, falls, sectors, camera hints, ground and cliff art, biomes |
| `30d2-forest-scenery.js`, `30d3-forest-farview.js` | W1 | dressing props (GLM-baked), water, canopy masks, cutaway; far-view layers and overlooks |
| `30e-forest-traverse.js` | W2 | module `traverse`: 36 courses, 36 devices (72 ends), fall catch routes |
| `30e3-forest-way.js`, `30i5-forest-way-art.js` | WAY | the traps, seams, herbs and food along the 23 passages (last section) |
| `30e2-forest-traps.js`, `30e3-forest-breakables.js`, `30e9-forest-traverse-gl.js` | W2 | 72 traps of 8 kinds; breakables and the 12 bonus interactions; device/trap/breakable models and marks |
| `30f-forest-pop.js` | W3 | module `pop`: slot records, packs, respawn, adaptive level L, evacuation, body pool |
| `30f2-forest-species.js`, `30f3-forest-species-gl.js` | W3 | module `species`: 7 `MON` entries, `DunAI.mon` behaviours and tells; models, LODs, sprite bake |
| `30g-forest-bosses.js` | W4 | module `bosses`: body, stat template, move runner, bars, stagger, hazard retirement |
| `30g1-forest-thornwake.js` … `30g7-forest-nacrecoil.js` | W4 (one sub-helper each) | a boss's model and its six moves |
| `30g2-forest-raku.js` | boss2 | Raku's rules and effects: his leaps are walked beforehand (`env.way`) and drawn where he lands; `roam: true` |
| `30g3-forest-cantor.js` | boss2 | Hollow Cantor's rules and effects: five bells on the body (`m.afBells`, shown by the model), two of them breakable in the choir (`env.prop`); `roam: true` |
| `30h-forest-hunt.js`, `30h2-forest-trails.js` | W5 | module `hunt`: roster of three, arrivals, flights, clashes, distant simulation, persistence; trail data and drawing |
| `30i-forest-items.js`, `30i2-forest-harvest.js`, `30i3-forest-exchange.js` | W6 | module `economy`: item table and transactions; mining, gathering, drops; recipes, exchanges, coverage, pins |
| `30j-forest-map.js`, `30j2-forest-hud.js` | W7 | module `map`: minimap, big map, filters, lists, boss cards; interact button, height chip, banners |
| `30k-forest-game.js` | W8 | `AF.game`: composes the modules behind the engine's stage-module interface; enter and leave |
| `30k2-forest-camp.js`, `30k3-forest-save.js`, `30k4-forest-audio.js` | W8 | modules `camp`, `audio`; `st.af` schema, migration, clock binding, loot sweep |
| `30z-forest-dev.js` | W9 | module `dev`: timers, overlays, the seeded simulation harness (behind `st.dev` / `window.__AF_DEV`) |

Tools and tests: `tools/forest-import.py` (done), `tools/forest-bake.py` + `tools/forest/shape.json` (W1),
`tools/forest-recipes.js` (W6: the coverage report), `tools/forest-prof.js` (W9); `tests/_forest-<area>-*.js`,
shared helpers in `tests/_forest-lib.js` (W9; others add, never rewrite).

### 5.2 A module

```js
AF.mod('pop', (X, made) => ({          // X: the engine's stage API (what rifts get) + §5.4's additions; made: modules built so far
  start() {}, destroy() {},
  update(dt) {},                       // every frame (dt is game time, 0 while paused)
  slow(dt) {},                         // 5 Hz: thinking that need not be per frame
  drawGround(c) {}, drawOver(c) {}, drawHud(c) {},
  ents() { return []; },               // [[y, { draw(c) }], …] for the depth sort
  tap(x, y) { return false; }, key(k) { return false; },
  cam() { return null; },              // { x, y, k, zoom } or null
  preload() { return []; },            // loading-screen jobs
}));
```

Every method is optional. `AF.game` (30k) builds the modules present in `AF.ORDER`
(`world, traverse, pop, species, bosses, hunt, economy, map, camp, audio, dev`) and fans the engine's calls out in that
order (`tap`/`key` stop at the first `true`; `cam` takes the first non-null in the order `hunt, traverse, world`).
A module reaches another only through `made.<name>` or the bus, and must run with any other module absent
(`AF.has('hunt')`): that is what lets nine workstreams test alone.

### 5.3 Shared interfaces

**Core (`AF`, exists):** `S, m(), M()`, `district(id)`, `pad(d, k)`, `slots() sites() traps() devices() courses()`,
`slotId/slotIx`, `graph()`, `route(a, b, { kinds, skip })`, `on/emit`, `mod/has/make`, `save.reg/fresh/clean`,
`clock.now/bind`, `dice(seed)`, `IDS`, `ORDER`.

**Positions.** Any forest thing that can be hit, used or shown has `{ id, x, y, z (metres), fl }`. Engine bodies get
`m.af = { kind: 'mon' | 'boss', slot | actor, fl }`.

**World (W1), read by everyone:**

```
world.tile(x, y) → T_*            world.h(x, y, fl) → metres         world.floorAt(x, y, zHint) → fl
world.sameFloor(a, b) → bool      world.los(a, b) → bool             world.canStand(x, y, fl, r) → bool
world.where(x, y) → { d, pad|null, passage|null, sector }            world.band(d) → 'shore' | 'lower' | 'high'
world.line(ref) → [[x, y, z, fl], …]   (a link's or passage's final centre-line: ref from AF.graph().edges[i].ref)
world.along(ref, dist) → { x, y, z, fl, a }                           world.safe(x, y, fl, r) → { x, y } | null
world.foothold() → { x, y, fl }   world.level(sector) → 'live' | 'awake' | 'asleep'
world.prewarm(points, secs)       world.cutaway(x, y) → 0..1
```

**Traversal (W2):** `traverse.device(ix)`, `traverse.course(ix)`, `traverse.trap(ix) → { state, t }`,
`traverse.delay(ix, s)`, `traverse.resist(actorId, type) → bool`, `traverse.bonus(d) → { done, used }`.

**Population (W3):** `pop.level() → L`, `pop.pack(hab) → { state: 'home' | 'engaged' | 'fleeing' | 'away', x, y, alive }`,
`pop.where(speciesIx) → [district ids with a living, present pack]`, `pop.evacuate(d, { from, by })`,
`pop.resume(d)`, `pop.hold(d, on)`, `pop.bodies() → live engine monsters`, `pop.slot(ix) → { state, dueAt, hp, gen }`.

**Bosses (W4):** `bosses.stats(L) → { hp, dmg }`, `bosses.spawn(actor, at) → body`, `bosses.despawn(id)`,
`bosses.body(id)`, `bosses.cast(id, moveIx, aim) → bool`, `bosses.busy(id)`, `bosses.retire(id)` (stale hazards off),
`bosses.stagger(id, s)`, `bosses.rival(id, otherId, moveIx)` (a clash exchange through the same resolver, capped by W5).

**Hunt (W5):** `hunt.roster() → [{ id, serial, sp, state, d, pad, hp, hpMax, used: [65, 30], route, prog, clash, pinned }]`
(states `incoming | patrol | engaged | fleeing | hiding | clashing | yielding`), `hunt.pin(id | null)`,
`hunt.lure(speciesIx)`, `hunt.trail(id) → { pts, head, last }`, `hunt.at(d) → actor | null`, `hunt.force(script)` (tests).

**Economy (W6):** `economy.items` (the table), `economy.have(id)`, `economy.grant(tx, [[id, n], …], { inbox }) →
{ ok, queued }`, `economy.spend(tx, [[id, n], …]) → bool`, `economy.site(ix) → { ready, dueAt, bonus }`,
`economy.mine(ix)`, `economy.patch(id)`, `economy.recipes()`, `economy.coverage()`, `economy.exchange(id, choice)`,
`economy.pin(target | null)`, `economy.pinned() → { target, needs: [{ id, sources }] }`.

**Map and HUD (W7):** `map.interact.offer({ key, kind, label, icon, d, ready, go })` (every frame while it applies; the
nearest wins, as `JUMP.offer`), `map.open() close() isOpen()`, `map.banner(o)`, `map.mark(o)` (a module's own marker).
The map *reads* the other modules' getters at 5–10 Hz; nobody pushes icons into it.

**Camp, audio (W8):** `camp.lastSafe()`, `camp.discovered(d)`, `camp.travel(d) → bool`, `camp.inCombat()`;
`audio.cue(name, o)`.

**Events** (payload is one object; add fields, never rename):

| Event | From | Payload |
| --- | --- | --- |
| `af:enter`, `af:leave` | game | `{ first }` |
| `af:sector:in`, `af:sector:out` | world | `{ sector, level }` |
| `af:district` | world | `{ d, from }` (the pet crossed a seam) |
| `af:fall`, `af:recover` | world | `{ x, y, fl, to }` |
| `af:jump:land`, `af:course:done` | traverse | `{ course, shelf, dir }` |
| `af:device:launch`, `af:device:land` | traverse | `{ device, end }` |
| `af:trap:warn`, `af:trap:fire`, `af:trap:hit` | traverse | `{ trap, victim }` |
| `af:break`, `af:bonus:done` | traverse | `{ id, d }` |
| `af:level` | pop | `{ L, was }` |
| `af:pack:aggro`, `af:pack:calm`, `af:evac:start`, `af:evac:done` | pop | `{ hab, d }` |
| `af:kill` | pop | `{ slot, sp, x, y, fl }` |
| `af:boss:hit`, `af:boss:stagger`, `af:boss:dead`, `af:boss:cast` | bosses | `{ id, dmg, hp, by, move }` |
| `af:hunt:spawn`, `:arrive` (5 s before), `:enter`, `:flee`, `:rediscover`, `:dead` | hunt | `{ id, sp, d, to, gate }` |
| `af:hunt:clash:start`, `:exchange`, `:end`, `af:hunt:yield` | hunt | `{ id, other, d, score }` |
| `af:mine:start`, `:hit`, `:done`, `:cancel`, `af:site:ready`, `af:grant` | economy | `{ site, tx, list }` |
| `af:pin`, `af:map:open`, `af:map:close` | map | `{ target }` |
| `af:camp:enter`, `af:camp:leave`, `af:rest`, `af:travel`, `af:defeat` | camp | `{ d }` |

**Clocks.** `AF.clock.now()` (ms, saved, monotonic) for anything that must survive a reload: respawns, seams, patches,
boss timers, trails, cooldowns of clashes. `X.g.t` (s) for what dies with the session: animation, tells in flight.
**Dice.** One saved stream a concern: `hunt`, `drops`; cosmetic randomness uses `Math.random`.

**Save sub-tree `st.af`** (one key, whitelisted through `AF.save`): each module registers a branch
`AF.save.reg(key, { init, clean })` with a 2–10 letter key: `core` (clock, position as district + foothold, version),
`world` (seams discovered), `trav` (bonus state, breakables broken), `pop` (non-default slots only: `[ix, state, dueAt,
gen, hp]`), `hunt` (the three actors and the dice), `eco` (inventory, timers, tx ring, kill counters, inbox), `map`
(pins, filters), `camp` (discovered, last safe). An old save has no `st.af`: `AF.save.clean(undefined)` gives a fresh
one; nothing else in the save changes.

**Id namespaces** (checked free at v628 and against the Bahamut branch, which adds materials 2500–2519 and kinds 1380–1409):

| Namespace | world W1 | traverse W2 | species W3 | bosses W4 | hunt W5 | economy W6 | ui W7/W8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GLM material ids (`AF.IDS.mat`) | 3000–3199 | 3200–3399 | 3400–3599 (20 a species) | 3600–3899 (40 a boss) | 3900–3919 | 3920–3959 | 3960–3999 |
| FGFX kinds (`AF.IDS.fx`) | 2000–2079 | 2080–2159 | 2160–2229 | 2230–2329 | 2330–2359 | 2360–2379 | 2380–2399 |
| shader block tag | `AFW-MAT/-FX` | `AFT-` | `AFS-` | `AFB-` | `AFH-` | `AFE-` | `AFU-` |
| insert after (20k5uz) | `/*</DOORS-MAT>*/` | `/*</LP-LOVE-PROPS-MAT>*/` | `/*</RL-LOVE-MAT>*/` | `/*</VO-VOICES-MAT>*/` | through W9 | through W9 | through W9 |
| insert after (20k6h) | `/*</WV-FX>*/` | `/*</PG-FX>*/` | `/*</XM-FX>*/` | `/*</CT-FX>*/` | through W9 | through W9 | through W9 |

Names: monster types `af` + species id, letters only (`afbrinebuck`: the save's monster book accepts `/^[a-z]{2,24}$/`);
boss kinds `af` + boss id; `BIOMES` keys `afshore, aflower, afhigh` (+ variants); prop, decal and gap kinds `af_*`;
items `af_*`; events `af:*`; CSS `.af-*`, DOM ids `af*`; test switches `window.__AF_*`; saves only under `st.af`.

### 5.4 Engine hooks (wave 0, one patch, owner W1, reviewed by W8)

All in `20b-game-dungeon.js` unless said. `FR` below is the forest's stage module (`AF.game.create(X)`), held in the
engine's existing `RIFT` variable so every `RIFT.*` call site serves it unchanged; `F.forest` is the floor definition's flag.

| # | Where | Hook |
| --- | --- | --- |
| H1 | `create`, the `const M =` line (24) | `F.forest ? AF.game.map(F) : …`: the map object from `AF_TERRAIN` (same fields as `genRift`'s) |
| H2 | 59, 129, 2303, 3211 | Big-map guards: `explored.fill(1)`; no fog buffers or fog pass; no whole-floor minimap picture (`FR.mini(c, box)` draws it); `buildFlow` clears and searches a window with a reused queue (good for every mode) |
| H3 | `blockT` 73, `moveEnt` 83, `los` 123 | `moveEnt` notes the mover; `blockT` asks `FR.block(tx, ty, mode, mover)` (height step, floor); `los` asks `FR.los` |
| H4 | the walking branch (1959) and `jumpTick` (1137) | the pet's move mode from `FR.petMode()` (flier while in a hop); `FR.land(J)` at touch-down decides stand / drop / fall |
| H5 | `key()` (3638); `12-arcade.js` `DUN_KEYMAP`, `arcPad` | unknown keys go to `FR.key(k)`; `g: 'act'`, `m: 'map'`; pad X, Y, B and the left stick |
| H6 | `updMon` 1447/1466/1478, `updBoss` 1513, `drawBoss` 2529 | a forest body (`m.af`): idle behaviour from `FR.idle(m, dt, d)` instead of the 7-tile auto-aggro; no lost-teleport; a forest boss updates and draws through `FR.boss(m, dt)` / `FR.drawBoss(c, m)` |
| H7 | `hitMon` 335, `hurtPet` 591, `nearestMon` 330, pickups 2142 | `FR.canHit(m, o)`, `FR.canHurt(src, o)`, `FR.sees(m)`, `FR.canPick(p)`: floors and ceilings |
| H8 | `makeBoss` 275 | `F.forest` uses the Tower's (not the rifts') health formula on the `lesser` path with the floor from L |
| H9 | the returned game object (3568) | `takeLoot()` → the run's `{ coins, gems, accs, mats, kills }`, zeroed; `warmView`, `flowBox` exposed on X |
| H10 | none | `g.koHook` (exists) set by `camp` |
| H11 | `12-arcade.js` `togglePause`, `beginPlay`; `21-dungeon.js` `dunFinish` | the forest's pause panel; no energy fee; `def.forest` → `forestFinish` |
| H12 | the 22 `F.rift` tests in 20b | audited one by one: the forest takes the rift branch for shields and `matLv`, the Tower branch for boss names; none for `foeK` |

The patch must leave every other mode byte-identical in behaviour (the hooks are `FR &&` guarded) and is proved by the
existing battery (`runbat.sh`) before anyone builds on it.

### 5.5 Existing files that change, and who changes them

| File | Change | Owner |
| --- | --- | --- |
| `src/js/20b-game-dungeon.js` | H1–H9, H12 | W1 (wave 0); later hooks only through W1 |
| `src/js/12-arcade.js` | keys, pad, pause panel, no energy fee | W8 (keys with W7) |
| `src/js/21-dungeon.js` | `dunFinish` → `forestFinish` | W8 |
| `src/js/23b-world-map.js`, `23-town.js` | `PLACES.forest`, its miniature, tap → card → enter | W8 |
| `src/js/04-state.js` | `newState`: `af: AF.save.fresh()`; `sanitize`: `s.af = AF.save.clean(o.af)` | W8 |
| `src/js/20k5uz-gl-mesh.js`, `20k6h-fire-nidhogg-moves.js` | one marked block a workstream, a pure insertion at its own anchor (table above) | W1–W4 directly; W5–W8 through W9 |
| `src/js/03c-weapons.js`, `03b2-armour.js`, `03b3-headgear.js`, `21b`, `21g` UI | only if the user accepts new recipes: a refit action | W6 |
| `src/js/09b-dev.js` | Developer tools: enter the forest, give items, place bosses | W9, after the Bahamut merge |
| `src/js/09-ui.js` | Settings: haptics and reduced flash for trails | W8 |
| `src/styles.css`, `src/body.html` | the big map sheet | W7 |
| `src/build.py` | `AF` on the test hook | W9 |
| `runbat.sh`, `docs/NOTES.md`, `docs/FOREST.md` | tests listed; one NOTES line each at the end; this document kept true | everyone (append only) |

The Bahamut branch touches `02e/02f/02g`, `07e`, `09b-dev`, `20g`, `20k5uz`, `20k6h` and adds `02fc`, `20gd–20gg`:
the forest's anchors above are far from its insertions (its material block sits at the end of the shader, its kinds
near `PB-FX`), and `09b-dev` waits for its merge.

---

## 6. Build order

```
wave 0 (serial, 1–2 helpers, ~1 day):  W1 hooks patch + skeleton bake + world module (walk, heights, floors, sectors)
                                        W8 enter/leave from Gaia, AF.game composer, st.af + clock
          │
pass 1 (parallel, the 01–05–04 slice):  W2 3 courses + 3 devices + traps of 01, 04, 05     W3 pop + Brinebuck, Lockclaw, Reedvolt
          │                             W4 Thornwake + Nacrecoil on the move runner         W5 roster, one flight, one clash
          │                             W6 items, mining, drops, tx                         W7 minimap, interact button
          │                             W1 shaping of 01, 05, 04 + their passages           W9 harness, sim, first profile
          ▼   gate: the reproducible hunt test passes in play (Thornwake 01 → Lily Beck → 05, the clash, Nacrecoil to 04)
pass 2 (parallel):                      W1 nine more districts + all passages   W2 all courses, devices, traps, bonuses
                                        W3 four more species, evacuation        W4 five more bosses (one sub-helper each)
                                        W5 full director + distant simulation   W6 exchanges, coverage report, pins
                                        W7 big map, filters, lists, boss cards  W8 camps, travel, defeat, audio, migration
          ▼   gate: every invariant test, the seeded long simulation, the coverage report with no gaps
pass 3:                                 art passes (W1–W4), regression battery, profiling on the phone and the iMac (W9),
                                        screenshots of 12 districts, the phone captures
```

Dependencies: everything in play needs wave 0. W5 needs W4's `spawn/cast` and W3's `evacuate` (stubs until then: an
actor without a body still runs the whole state machine, which is also the distant simulation). W6's drops need W3's
`af:kill` and W5's `af:hunt:dead`. W7 needs only getters. W2's gap sizes need its own reliable-jump measurement, which
needs H4; W1's final bake needs that number.

Rough sizes (new code, by the measure of comparable work in this repository): W1 250–400 KB + terrain data 300–500 KB;
W2 150–250 KB; W3 200–300 KB; W4 7 × 80–120 KB; W5 80–120 KB; W6 80–120 KB; W7 100–150 KB; W8 80–120 KB; W9 tests.
About 2–2.5 MB of source in all: the website build grows by ~6%; the Claude artifact build cannot take it (see risk 1).

---

## 7. Risks

1. **Artifact build size.** The single-file Claude build has a 16 MB cap and sits near it. Default: add every `30*.js`
   to `src/artifact-skip.txt` (the forest shows as "not built yet" there), as Rifts 03–11 once were.
2. **20b is one 456 KB closure every mode shares.** The hooks are small but touch the hottest paths (`blockT`,
   `hitMon`). Mitigation: one owner, one patch, the full battery before and after, an A/B frame-time run in a Rift.
3. **The look.** "Real for rules, painted for the eye" depends on W1's cliff, shadow and far-view painting reading as
   height in a straight-down view. It should be judged on the phone at the end of pass 1 on district 05 (four levels,
   a waterfall), before nine more districts are shaped.
4. **Memory on the iPhone.** WebKit caps canvas memory (v404). Sprite sheets for 7 species and 2 live bosses, the far
   view and 40 chunks must be budgeted and freed on leave; the 20-cycle leak test is in pass 1, not pass 3.
5. **Shared shader files.** `20k5uz` (1.2 MB) and `20k6h` (1 MB) are edited by other live branches. Pure insertions at
   distinct anchors merge cleanly; anything else must go through one hand.
6. **Scale is forever.** S = 0.5 and the 656×704 frame are baked into every coordinate. The user should see the slice
   before pass 2.
7. **SwiftShader hides GPU cost.** The test machine renders in software; frame numbers there rank changes, they do not
   predict the phone. Real numbers need the user's devices.


---

## Corrections

Where the code that was built differs from the plan above. The plan's text is left as it was written; this section wins.

### C1. The engine hooks as landed (replaces the table of 5.4)

`src/js/20b-game-dungeon.js`, one patch (commit `AF-hooks:`). `FR` is declared beside `RIFT` and is null in every mode but
the forest; every forest line is `FR &&` / `F.forest` guarded, so the Tower, the Rifts, the gates and the Super Fiends run
the statements they always ran (one null test where a hook sits). Find them with `grep -n "AF H\|AF:\|AF (" src/js/20b-game-dungeon.js`.

| # | Where (function) | What the engine asks of `FR` |
| --- | --- | --- |
| H1 | `create`: the map | `AF.game.map(F)` when `F.forest` (the same fields a rift's hand-drawn map has) |
| H2 | `explored`; fog buffers (`NOFOG`), `fogSync`; `buildFlow`; `drawHUD` minimap | all explored, no fog canvas / pixels / arrays; `FR.flow(flow)` fills the flow field (a 96 × 96 window, reused queue); `FR.mini(c, box)` draws the minimap window (true: the engine draws no dots of its own) and no whole-floor picture is ever made |
| H3 | `blockT`, `blocked`, `moveEnt`, `los` | `FR.block(tx, ty, mode)`, `FR.blocked(x, y, r, mode)`, `FR.move(e, dx, dy, mode)`, `FR.los(x0, y0, x1, y1)`: the forest owns the whole test (the plan had `blockT` alone ask, with a mover noted; a height step needs the body's own height and its last position, so the step loop itself is the world's) |
| H4 | the walking branch; `jumpTick`; `smashLand`, `diveLand`, `finLand` | `FR.petMode()` (1 in a hop); `FR.air(J, u)` every frame of a hop (the arc rebased over higher and lower ground); `FR.land(J)` at every touch-down (true: the forest has the pet, a fall; the engine's landing and its blow are skipped) |
| H5 | `key` | `FR.key(k, on)` first, for every key, press and release (true: taken). The rift convention of calling `tap(0, 0)` on Space / tap / up keys is skipped for the forest. `12-arcade.js` (new keys, pad) is W8's |
| H6 | `updMon`, `updBoss`, `drawMon`, `killMon` | a forest body (`m.af`): `FR.idle(m, dt, d)` instead of the 7-tile auto-aggro; never teleported beside the pet; not killed by a gap while `FR.holds(m)` (it stands on a patch); `FR.boss(m, dt)` instead of the engine's boss script; `FR.drawBoss(c, m, X, Y, r)` (true: drawn); **new** `FR.onKill(m, big, how)` (true: the forest pays out; the engine's drops, experience and lesser-boss banner are skipped) |
| H7 | `hitMon`, `hurtPet`, `nearestMon`, pickups, the depth sort | `FR.canHit(m, o)` (`o.afAny` passes), `FR.canHurt(src, o)`, `FR.sees(m)`, `FR.canPick(p)` (both the pull and the pick-up), **new** `FR.hides(m)` (a body on a floor the pet cannot see is not drawn) |
| H8 | `makeBoss` | `makeBoss(B, { lesser: true, F: floorDef(n), name })`: with `F.forest`, the Tower's formula on the lesser path reads monHp, hpMul, monDmg, dmgMul, loop and n from `o.F` (the floor of the forest's level); no Rift-touched Cocopet is made for it |
| H9 | the returned game object; the module's `X` | `takeLoot()` → `{ coins, gems, accs, mats, kills, xp, food }`, zeroed (food is already in the pantry and experience on the pets: reported, not owed). `X` = what a rift module gets, plus `api, cam, keys, stick(), zones, eshots, picks, ai (the monsters' own API), makeBoss, nearestMon, aggroPack, gainXP, hitstop, jumpAir, size(), TS(), SK(), toWorld, warmView, stale(), flowAt, takeLoot, collectAll, hud, finish(win, msg), anima(), vehOn()` |
| H12 | the `F.rift` tests | shields as in a rift (20% / 60%); `matLv()` also takes `FR.matLv()`; no floor Cocopet; `air().hand` and `carProps` as on a hand-drawn stage; no `foeK`; boss names from `o.name` |
| new | `getChunk`, `prepOne`; `drawWorld`; `drawBanners`; `preloadMore`; `destroy` | `FR.chunk(cx, cy, T, k)` paints the forest's ground into the engine's own chunk cache (LRU 40, 3 paints a frame, `warmView`); `FR.backdrop(c, W, H, T)` is what shows through open air; `FR.intro()` the opening card's spec (or none); `FR.preload(P)` loading jobs; `FR.destroy()` |

Unguarded on `FR` (a composer must supply them): `update, goal, ents, drawGround, drawObj, drawOver, tap` (a rift module's
own) and `block, blocked, move, los, flow, petMode, air, land, holds, canHit, canHurt, sees, canPick`, and `idle` / `boss`
once any body carries `m.af`. Guarded (optional): `key, mini, chunk, backdrop, intro, preload, destroy, drawBoss, onKill,
hides, matLv, cam, hud, act, hideHud, cineCam`.

**A module's engine hooks.** A module returns them as `engine: { … }`; the composer copies every module's members onto the
stage module it hands the engine, the first module in `AF.ORDER` to name a hook wins. The world supplies `block, blocked,
move, los, flow, petMode, air, land, holds, canHit, canHurt, sees, hides, canPick, chunk, backdrop`; `idle` is pop's,
`boss / drawBoss` the bosses', `onKill` pop's or the economy's, `mini / key` the map's, `matLv` pop's. `30d` installs a
bare `AF.game` (`map`, `create`) when none exists as it loads, so the world can be entered alone; `30k` must assign
`AF.game` outright. Tests reach the modules through the stage module: `arc.game._dbg.RIFT.made.world` (the composer
keeps `made`).

### C2. The walk rule (replaces "a step ≤ 0.75 m" of 2.2)

Heights are quarter metres. A walker's **centre** crosses onto a neighbouring tile if a surface there is no more than
**1.0 m (4 units)** above the body; the pet also takes any drop, a monster no more than 1.0 m down (`m.afDrop = true`
lifts that for one body). A body's **circle** is stopped by a tile with no walk surface (solid, open air, water) and by
ground more than **1.5 m (6 units)** above it. The bake eases every 4-neighbour step of 1.25 or 1.5 m on walked ground
down to 1.0 m, so on the ground sheet a step is ≤ 1.0 m and a ledge ≥ 1.75 m; only shelf perches (the lips of jump
courses) stand 1.25–1.5 m over what is beside them, and those are ledges. 0.75 m did not survive quarter-metre rounding
on a ramp that runs diagonally (two tiles that share only a corner differ by up to 1.25 m at the survey's steepest grade).
Ramps: GMAX 0.36 (0.72 m a tile); the survey's steepest stretch is 0.311.

In a hop the pet is a flier: open air and water do not stop it, solid does, and so does ground higher than the pet is at
that moment (+0.25 m). The hop's arc is kept in absolute height over whatever is under it. At touch-down: ground under it
→ it stands (a drop if lower); else ground within 0.75 tile at a height the hop reached → it is set there; else the fall
rule: the bake's `catch` list, then any walk surface ≥ 1 m lower within 2.5 tiles (a real lower walkway), else its most
recent stable foothold on the floor it left (recorded five times a second, standing, 0.62 tile clear of any edge, outside
enemy zones; six kept), with 1 s of recovery as a ride (safe, no orders); `af:fall` then `af:recover`.

Sight and hits: no hit, target, pickup (2 m) or aggro between surfaces more than **3 m** apart in height (the same floor)
or 2 m (different floors); `los` also stops at solid tiles, at ground more than 1.5 m over the sight line (eyes 1.25 m up)
and at a patch passed through.

### C3. The terrain file (replaces the estimates of 4.2; as of W1's pass 1)

`src/js/30c-forest-terrain.js` is **122 KB** (est. 250-400): tiles 28 KB, heights 31 KB, passages' centre-lines 23 KB, the rest
anchors. Kinds: 0 solid, 1 pad, 2 junction, 3 arena, 4 path, 5 passage, 6 shelf, 7 water, 8 open air. Point anchors are indexed
by sector by the world on first use from `AF_DATA` (`world.sector(ix)`), not stored twice.

Inputs of `tools/forest-bake.py`: `AF_DATA`; `tools/forest/shape.json` (`bow`, `arch`, `arch_more`, `moat`, `props`: W1);
`tools/forest/courses.json` (W2, the `<AF-courses>` insertions). After either changes: `python3 tools/forest-bake.py`, then
`node tests/_forest-terrain.js` and `node tests/_forest-world.js`. `--stats` prints and does **not** write; `--check` compares.

- `strips [[ref, core, bow]]`: a walk link is an S-curve, pushed sideways by up to 2 tiles (0 where it would cross a neighbour);
  `world.line(ref)` gives the bent line, with height and floor. Never assume the straight line between two pads.
- Where a link or passage crosses the survey's water it narrows to 5 m and is painted as a ford or planks. The sea fills the
  Shorelines south of the shore line. `moat`: Glowreed Island (3.5 tiles) and the Stone Lily (2.5) stand in water, their
  exits the causeways.
- **12 overlap patches**: the Spiral Gallery (AFP17 over 07 C-D) and an arch in each of the other eleven districts (a deck 3 m over
  a path, ramps of at most 0.75 m a tile): `arches [[d, link, floor, x, y, ux, uy, hw, z, ramp, hd]]`, `world.arches()`.
- `arenas [[d, pad, x, y, r, 4 rim marks]]`, `world.arenas()`; the marks stand 0.9 tile outside the ring on ground nobody walks.
- `props [[kind, x, y, tiles]]`: a tent at each camp (01 P, 05 O, 10 N) and the lantern at 01 P. The world draws the tents (gold
  flag: camp found) and puts the camp module's plain markers away with its own `camp.art(false)`.
- `courses`: a landing's record is `[x, y, z, ux, uy, half length, half width, slope]`. The nine courses of 01, 04 and 05 are W2's
  authored tiles; the other 27 are plain shelves (two sloped halves a landing, 1.5 tiles of open air on the line between two
  centres). In plain courses 11 of the 130 landing centres still stand on a path or in a pad's flat middle (none in the slice).
- `catch [[x0, y0, x1, y1, x, y]]`: seven, W2's. An authored tile never takes a path's ground nor a pad's exit (the bake refuses
  it and says so in `--stats`: ten tiles of AF05-J1, which walled the mouth of 05 C-O).

### C4. Names

- The lands are `BIOMES.afshore / aflower / afhigh` (`rift: true`: never rolled by the Tower), defined in `30d`; a
  stage's own `F.biome` should be one of them (`afshore` at the tent).
- `AF.terrain.get()` is the decoded ground (typed arrays, made once a page, shared by every entry; tiles never change:
  a breakable is an object with its own collider). `AF.terrain.map(F)` is the engine's map; `F.forest.start = { x, y }`
  and `F.forest.z` (metres) say where the pet stands (default 01 P).
- A body's height and floor are `e.afq` (quarter metres) and `e.fl`, kept by `world.engine.move`; `world.place(e, x, y,
  zMetres)` sets a body down (a spawn, a Traverse landing, a camp return), `world.zOf(e)` reads metres.
- `world.los(a, b)` takes two bodies (`{ x, y }` with `afq` / `fl` once placed); the engine's own `los(x0, y0, x1, y1)`
  takes each end at the surface nearest the pet's height.
- Sector events: `af:sector:in { sector, level }` when a sector rises to `awake` or `live` (one event a level),
  `af:sector:out { sector, level }` when it leaves that level; a module that listens for one level gets matched pairs.

### C5. Proof of the hooks (commit `AF-hooks:` c2cc111)

`runbat.sh` runs four browsers at once without the shared lock, and its list is stale: `mansion, town, juice,
gemini-dragons` have no file and `pocket` calls a function that no longer exists. Under the two-slot lock, on this
machine, with other workstreams testing, a stage takes longer to load than several tests' fixed 15–30 s waits.

### AF-stage (W8: the stage, the save, the camps, Gaia, audio)

1. **§5.2, a module's hook answers.** What the *engine* asks through its hooks is not a set of methods on the module but the
   module's `engine` object (`world.engine.block`, `pop.engine.idle`, …). The composer (`30k AF.game.create`) copies every
   module's `engine` members onto the stage module it hands the engine, the first in `AF.ORDER` winning, and copies them as they
   are (no wrapper: `blockT` and `hitMon` are the hottest calls in the game). The ground's five (`block, blocked, move, los,
   flow`) are required: the engine calls them unguarded, so without the world module the stage refuses to start
   (`AF.game.ready()` is false, the Gaia card's Enter says so). The rest have plain answers when no module gives one
   (`petMode 0, air, land false, holds false, idle, boss, canHit / canHurt / sees / canPick true`); `drawBoss, onKill, matLv,
   mini, hides, chunk, backdrop` exist only if a module gives them (the engine asks only if they exist).
   There is therefore no stand-in ground in 30k: a workstream testing alone needs `30c` + `30d` (the world) beside its own file.
2. **§5.2, when things are called.** `start()` runs when the stage is made (behind the loading picture, before the first frame is
   drawn), not when play begins; play beginning is the event `af:enter { first, resumed, d }`. `tap(x, y)` never receives key
   presses. `key(k, on)` is called first for every key, press and release (H5); `true` takes it. `preload(P)` returns jobs and is
   run by the engine's own loading screen through the stage module's `preload` (no edit in 12-arcade). `destroy()` runs in reverse
   order of `AF.ORDER`. `goal()` (a string) and `intro()` (the opening card `{ kicker, title, subs, color }`) may be given by any
   module; the first that answers wins.
3. **§5.3, events.** Listeners added while a visit is open are taken off when it closes (`AF.scope`, opened by the composer before
   the modules are made): a module need not keep its `off()`s. `AF.listeners(name)` counts them (the leak test reads it).
   Added events: `af:loot { tx, coins, gems, accs, mats, kills, why }`, `af:tx { tx }`; `af:camp:enter` carries `first`;
   `af:travel` and `af:defeat` carry `{ d, from, x, y, fl }`; `af:enter` carries `resumed` (the last visit was cut short by a
   reload) and `d`.
4. **§1.7 / §2.3, the clock.** `AF.clock.now()` is world time, as the town's crops are: it runs in the forest, through a pause,
   in town and while the game is closed (a gap of at most 14 days counts: `catchUp`'s own cap). It is not stopped by the pause
   panel: a timer that must stop with the stage belongs on `X.g.t`. It counts real session time (`performance.now()`) and device
   time later than the latest ever seen (`core.wall`): setting the device clock back adds nothing, and forward again adds nothing
   twice. A save adopted from the account brings its own clock.
5. **§5.3, the save.** `st.af = { v, core, camp, … }`; `core = { clk, wall, txn, txl, tx[≤64], n, in, at: [d, x, y, fl] | null }`,
   `camp = { seen: [district ids], last }`. Transactions are shared (`AF.tx`, 30k3), not W6's alone: `AF.tx.next(tag)` →
   `'g.<tag>.<n>'` from a saved counter; `AF.tx.grant(id, apply)` runs `apply(st)` at most once per id, records it, writes at once
   (`saveLocalNow` + `Store.touch`); an id pushed out of the ring of 64 is still refused through the low-water mark `txl`. Ids
   beginning `g.` belong to `next()`; a module may name its own (a seam and its generation). `economy.grant` should be built on it.
   The account store (the artifact's) is a document database and may refuse an array directly inside an array; `core` and
   `camp` have none, the hunt's `holds` does. It does not matter where the forest runs (the website saves JSON in this browser),
   and a build without the forest (the artifact), which could only meet a forest branch in a save moved over by its code, keeps
   `af` as one JSON string (to 64 KB; `sanitize` in a forest build reads the string back) and adds no key to a save that has none.
6. **H9, the loot.** `takeLoot` is on `X` as well as on the game object; the sweep is `AF.loot.sweep` (30k3), driven by the
   composer every 20 s out of combat (after 90 s even in one), at a camp, on travel, on defeat, on leaving, on a page hide.
   It banks coins (× the game's own `coinMul`), gems, accessories, smith's materials and kills through the game's own bankers,
   as one transaction. XP and food are written by the engine as they are earned, as before. If the engine ends the stage itself
   (`api.finish`), `forestFinish` takes the live run's pickings through the same path, so the leave that follows banks nothing twice.
7. **H10 / §2.3, defeat.** `g.koHook` is set by `camp`: it stands aside (returns false) while another party member can step in,
   so today's switch rule is untouched; when the last one falls the party is carried to the last safe camp and every member stood
   up whole. Nothing else is touched: a hunted boss keeps its damage, what the party held is kept (and banked on arrival).
   With no camp module the engine's own end plays and `forestFinish` offers "Back to camp" (a fresh entry) or "Leave for Gaia".
8. **H11, leaving.** The engine's `destroy` calls the stage module's `destroy` (W1), and `closeArcade` calls `AF.game.close()`
   before it (it also covers a stage whose making failed half-way). Both are the same idempotent close.
   Leaving uses the existing `data-arc="quit"` button of the pause panel: no new path through 12-arcade.
9. **§1.6 / §2.3, the gamepad.** The new pad inputs (left stick and D-pad as the arrows, B dodge, X interact, Y map, Start
   pause) are read only while the stage is the forest; every other stage keeps exactly the one button (A) it had. Keys `g` → `act`
   and `m` → `map` are in `DUN_KEYMAP` for every stage (the engine ignores a key it has no use for).
10. **§2.3, entering and re-entering.** A visit begins at the most recent safe camp (the survey tent, 01 P, on a first visit),
    not at the saved foothold: `core.at` is kept for the map and for a later "resume where you were". A reload in the middle of a
    visit comes back in town, as after any stage; nothing banked is lost; the next `af:enter` says `resumed`.
    The Start card shows on a first visit only; later visits go straight into play (`autoGo`).
11. **§1.8, music.** Not in the architecture: the engine would play a random Tower dungeon song in the forest. The audio module
    holds the calm roaming song (`explore`) through the music module's own `hold`, ducked to 45% so the bed and the tells can be
    heard, and lets nothing play behind the loading picture; `audio.song(k)` lets a fight hold another. No edit in 05b.
12. **§5.5, files.** Also edited by W8: `src/build.py` (`artifact_skip` accepts a pattern; the hook line is W9's) and
    `src/artifact-skip.txt` (`30*.js`). Not yet done: `09-ui.js` (haptics and reduced flash for trails: nothing to switch until
    the trails exist, pass 2). `23b`: `trees()` keeps the wood clear of the new place (a tree is rolled, then dropped: every other
    tree on the chart stands where it stood).
13. **§5.3, camps.** `camp.travel(d)`, `camp.canTravel(d) → { ok, why, text }` (`why`: `none | unknown | here | down | busy |
    combat | pursuit | air`), `camp.inCombat()`, `camp.pursuit()` with `camp.pursuitWhen(fn)` for the hunt director (or its own
    `hunt.pursuit()`), `camp.protect(x, y)` (inside a camp: where a chase stops), `camp.here()`, `camp.lastSafe()`,
    `camp.discovered(d)`, `camp.service({ key, label, note, icon, ready, open })` and `camp.host()` (the field exchange's mount
    point, listed in the pause panel while the party stands in a camp, offered on the interact button when the map module is
    there), `camp.art(false)` (the scenery takes over the plain tent marker). Known without a stage: `AF.camps`.
14. **The hunt director in the stage (W5's 30h).** `st.af` is saved by reference: nothing in the integration copies a branch, so
    the director's re-pointing of `st.af.hunt` to its live state holds, and `serialize()` writes what it holds. It runs on
    `AF.clock` as bound by 30k3 (world time: it goes on through a pause and while away; the director's own catch-up bounds an
    absence). `camp.pursuit()` asks `hunt.pursuit()` (or a supplier given to `camp.pursuitWhen`) before any field travel.
    The camp lure is the camp's own service "Set a lure": `camp.lure(sp)` → `hunt.lure(sp, 'lure')` (`-1` withdraws it),
    `camp.lures()` lists the seven with who is in the forest and who is called; event `af:lure { d, sp, live }`.
    Audio hears `af:hunt:arrive` (the tell: hush, rumble, the species' call from `call`, for `in` ms, where the party can hear
    it: its district or within 90 tiles of `flock`) and `af:hunt:flee` (the retreat call).

### W5 (hunt, `30h-forest-hunt.js`, `30h2-forest-trails.js`)

1. **§3.3 "2 Hz when unseen" / §5.3 "one saved stream".** The director has no low-frequency mode. It is an event machine:
   every timer is an absolute `AF.clock` value in the state and `hunt.tick()` carries out whatever has come due, in order.
   An idle tick costs tens of nanoseconds, so the game may call it every frame; a tick every half second, or one tick after
   an hour away, gives the same forest to the byte (tested). After an absence longer than two hours only the last two are
   lived (`C.CATCHUP`), the rest is slept through, so a return never stalls.
2. **§5.3 save branch `hunt`.** It is the director's whole state (roster, slots, bag, holds, the contest, trails, cool-downs,
   paid reward keys, timers, dice), not only "the three actors and the dice": 2–4 KB. The module keeps that object live:
   `made.hunt.state()` is `st.af.hunt` itself (the module re-points the branch to its cleaned copy when it is made), so
   the integration must save `st.af` by reference and must not keep a copy of the branch.
3. **§5.3 Hunt interface, as built.** `roster()` rows are `{ id, serial, sp, key, name, state, d, at, to, pad, hp, hpMax,
   used: [65, 30], queued, route (pad keys), prog, len, clash, pair, pinned, seen, threat, lockUntil, exposedUntil, fx, rk }`.
   `pin(id | null)`; `lure(speciesIx | id, 'lure' | 'pin')` (a wish for the next free slot; a pin on a live species pins
   it); `trail(id) → { pts, head, last, ids, style }`; `at(d)`; `force(script)`. Added: `actor(id)`, `pos(id)`, `cards({ band })`
   (what the maps show of each boss), `clash()`, `slots()`, `reservations()`, `free(d)`, `holds()`, `held(hab)`,
   `heldSlot(ix)`, `subArea(d, pad)`, `displaced()`, `pursuit()`, `want()`, `pinned()`, `look(player)`, `examine(point)`,
   `trails` (the trail queries), and the body seam `damage / stagger / exchange / kill / contact / arrived / status / rescale`.
4. **§5.3 Events.** Every hunt payload carries `t` (forest clock). Beyond the table: `af:hunt:hold`, `:evac`, `:resume`,
   `:leave`, `:cross`, `:hit`, `:engage`, `:calm`, `:threshold`, `:hurry`, `:settle`, `:lost`, `:repath`, `:wait`, `:clear`,
   `:stagger`, `:rescale`, `:pin`, `:lure`, `:trail:gone`, `af:hunt:clash:cast`, `af:hunt:clash:score`. `af:hunt:arrive`
   carries `{ at, in, gate, from, clash, flock: { x, y, z }, call: bossId, banner: districtKey }`; `af:hunt:dead` carries
   `{ rk, reward, trophy, x, y, z, fl }` (grant with `tx = rk` when `reward` is true; a contest or a yield says `loot: false`).
5. **§5.3 Population.** The evacuation contract is per pack territory (144), not per district: `af:hunt:hold { hab, key, d,
   pad, spc, on, by, transit, delay, refuge, ore: true }` is the authority (on: leave after `delay` ms for `refuge`, an
   off-map point; off: come home, already staggered into waves). `pop.evacuate(d, { from: { x, y }, by, habs: [{ hab, key,
   pad, spc, delay, refuge, lane }] })` and `pop.resume(d)` are called as well; `pop.hold(d, on)` is not used. A respawn
   asks `hunt.heldSlot(ix)` and keeps its due time. The director never writes a slot.
6. **§5.3 Bosses.** The director owns HP and state; a body mirrors `hunt.actor(id)` and stands at `hunt.pos(id)` while its
   actor is on a route. `bosses.rival(attacker, victim, moveIx, key)` takes a fourth argument and returns true only if the
   body will report the outcome with `hunt.exchange(key, { landed, dmg, stagger })`; `bosses.pick(id, { heavy, rival, cands })`
   (optional) chooses the move. `af:boss:hit { id, dmg, by }`, `af:boss:stagger`, `af:boss:dead` are heard by the module.
   `bosses.stats(L)` is asked with `pop.level() + 2`.
7. **§5.1 file order.** `30h-forest-hunt.js` sorts before `30h2-forest-trails.js` ('-' < '2'), so the director reaches
   `AF_TRAILS` at run time only (inside `create`), never while its own file is being evaluated.
8. **Scripts are not saved.** `hunt.force()` overrides (the forced branch, a forced destination or exit) are one-shot test
   and developer orders kept in memory; a reload forgets them.
Measured on the shared test machine (2 cores, software GL, other workstreams' browsers running: a load average of 6–7).
Everything went through the two-slot lock.

- `node --check`; `python3 src/build.py --test-only`; `loadchk.js` → `[] true`.
- **The engine with and without the hooks, the hot paths themselves** (`ab2.js` in the scratch folder: one browser, the two
  builds loaded in turn three times, a Rift fight from one seed, CPU only, best of 7 batches a round, best of rounds):
  `blocked()` 21 → 24 ns a call, `los()` 80 → 78 ns, `moveEnt()` 165 → 167 ns, a whole engine `update` in a fight of 14
  roused monsters 139 → 102 µs. Nothing outside the machine's noise (the medians swing ±50% between rounds on both builds).
- **Frames of the same fight** (`ab.js`, 420 frames a round, three rounds each way, medians): update 0.78 → 0.83 ms, draw
  9.9 → 9.1 ms, frame interval 33.3 → 33.3 ms (p95 50.1 → 50.1). Again inside the noise.
- **The same fight, step for step** (`tests/_forest-hooks-same.js`): a Tower floor (floor 7: 33 kills, the floor's boss woken), a
  Rift fight stage (Belfry 1) and a gate (the Oracle Shell), each made from one seed with the page's dice seeded and its
  own frame loop stopped, the game's update stepped 3,000 times under one scripted stick, taps, Strongs, dodges, hops,
  double jumps, smashes and Ults, the fight's whole state hashed at six checkpoints (the pet, every monster's kind, place,
  health and act, the shots, zones, pickups, kills, coins, combo, experience). The pre-hooks build run twice gives the same
  six hashes (the harness repeats itself); **the build with the hooks gives the same six hashes in all three stages**.
- **The forest through the hooks**: `tests/_forest-walk.js` (C6).
- **The stage battery.** `runbat.sh` runs four browsers at once without the shared lock, and its list is stale
  (`mansion, town, juice, gemini-dragons` have no file; `pocket` calls a function that no longer exists). On this
  machine, loaded as it was, a stage took 2–3 minutes to reach its Start panel, far over the 15–30 s waits the tests
  carry, so every stage test timed out on the build *before* the hooks too. The battery was therefore run with the test
  files untouched and every Playwright wait stretched (a `node -r` preload: timeouts × 10, fixed sleeps × 3), six tests to
  a hold of a slot, the patched build first and the pre-hooks build for whatever failed. Results: see the wave-0 report
  and `docs/NOTES.md`; the method is `tests/_forest-hooks-same.js` for anything the battery leaves open: two builds, the
  same stage from the same seed with the page's dice seeded and its own frame loop stopped, the game's update stepped
  3,000 times under one scripted input, the fight's whole state hashed at six checkpoints (run twice on the old build
  first: the harness must repeat itself before the comparison means anything).

### W2 (traversal and traps, `30e-forest-traverse.js`, `30e2-forest-traps.js`; pass 1: districts 01, 04, 05)

1. **The pet's reach, measured** (`tests/_forest-trav-reach.js`: rigs of known shape stamped into a block of deep forest, both axes, both
   diagonals, both ways, every frame of early press). **Measured with
   the world module's own mover and the engine's hop arithmetic in node; NOT YET confirmed on the real stage** (the browser session never got a slot in pass 1:
   `slot.sh env WRITE=1 SHOTS=1 node tests/_forest-trav-play.js` measures it in play, compares frame for frame and rewrites `reach.json`).
   Tiles, lip to lip, 1 tile = 2 m, a middle-sized pet (r 0.30). *Reach* = the widest gap a press at the last moment crosses. *Reliable*
   = the reach less half a tile: every press from the last moment to 7 frames (0.117 s) early crosses it.

   | far lip | hop: reach | hop: **reliable** | on a diagonal | double jump: reliable (second press anywhere from 8 to 28 frames after the first) |
   | --- | --- | --- | --- | --- |
   | 1.5 m or more lower | 2.00 | **1.50** | 1.34 | 2.43 |
   | 1 m lower to 0.25 m higher | 2.43 | **1.93** | 1.77 | 2.86 |
   | 0.5 / 1 m higher | 2.43 | **1.93** | 1.70 / 1.56 | 2.86 |
   | 1.5 / 2 m higher | 2.43 | **1.93** | 1.34 / 1.06 | 2.86 |
   | 3 / 3.5 m higher | - | - | - | 2.86 |

   Smallest and largest pet (r 0.27 / 0.35), level lips: 2.00 / 1.78 reliable. Highest ledge climbed with no gap: hop 2 m, double jump 4.25 m.
   A gap wants to be 2 tiles or less for a hop, 2.8 or less for a double jump. (A higher far lip costs a small or
   middle-sized pet nothing square on, since the world catches a hop on a ledge it rose above, 30d `land()`; the largest pet still loses:
   1.57 at 1 m higher, 1.07 at 2 m.)
   **A floor under the gap shortens the hop**, because the world bends a hop's arc to the ground under it. One tile of gap, level lips,
   floor so far below: reliable 1.50 at 1.25 m, 1.36 at 1.75-2.25, 1.29 at 2.5, 1.22 at 3, 1.00 at 4, 0.71 at 5; not crossed at 5.5.
2. **The gaps of the courses (the brief's 54 / 68 / 78 %).** The ground is tiles, so a lane's gap is a whole tile. Every gap is one tile
   (2 m) across a lane of four, its lips level and square to it; what lies under it sets its share of the reliable distance: open air
   **52 %**, a floor 1.25 m down **67 %**, a floor 2.5 m down **78 %**. Both ways alike. The climb between two landings is walked on the
   perches. `tools/forest/courses-make.js` authors them (from AF_DATA, `reach.json` and the base ground: a bake with
   `AF_COURSE_SKIP`), checks them and writes `tools/forest/courses.json` (what the bake stamps) and the table in 30e. After any change of the
   ground: `node tools/forest/courses-make.js && python3 tools/forest-bake.py`. `--districts 1,2,...` adds districts (pass 2).
   A pad's own tile is taken only with a fifth element: 1 (not on a path's exit), or 2 (right under a landing: also there, kept 3.4 m off the path's middle).
3. **Catch routes.** Beside every gap, on one side, a pocket below the lips and a permanent step out of it. A gully's floor runs into it
   and is walked. One tile of open air cannot be fallen into by a hop (a touch-down there is always within the world's forgiving edge); what is
   knocked into it is set down in the pocket through `AF_TERRAIN.catch`.
4. **Known exception: 04-J2 (I-M).** Its landings 2 and 3 have the paths of the district between them at the same height: that stretch is
   walked, and its two hops can be walked round. Needs an overlap patch or a raised course (W1 with W2, pass 2).
5. **Buffered Jump.** A Jump pressed within 0.9 tile of a course's lip, at a run and square to it, is kept until the last tenth of a tile.
   It goes through `JUMP.offer({ kind: 'jump' })`, so the button's look does not change; not while an enemy tell is close by.
6. **Devices.** All 36 pairs exist as data and code; the nine of 01, 04 and 05 are proven in node. Flight time `len / 24` s within 1.6-4 s plus 0.42 s of
   gathering. The drawn height is capped (4.6 tiles); the arc's real height (`AF_TRAV.arc(dev, end).at(u)`, metres) is what clearance is checked
   with: 5.0 m at the least in the slice. **AF06-V1 clears the ground by 3.8 m** where the rule is 4 (pass 2).
   The survey puts some packs' home slots within 1-3 m of a socket (01 F, 01 L, 04 H, 05 H and others): if the brief's "ambush point" means those,
   the slots should keep 4 m off (W3). Seams are all 10.7 m away or more.
7. **Traps.** Sizes are read as widths: "a 3 m plume" is 3 m across, "a 2 m disc" 2 m, "a 4 m patch" 4 m; the whip is 5 m long. A trap comes
   a quarter tile past the middle of its lane; four lanes (01 J-K and D-E, 04 G-F, 05 H-I) were widened through `courses.json` `lanes`
   (`lay_lanes` in the bake). The trigger is a circle: as far as a run covers in 85 % of the warning, less where a landing is close (04 I-O: 2.4 m).
   Harm: 8.6 % of `petCombat(pet).base.hp` handed to `hurtPet`: 8.6 % with no defence, 6.0 % behind 30 %.
8. **For W4 (bosses).** `af:trap:hit { trap, id, type, victim: 'boss', actor, stagger, resisted }`: play `stagger` seconds (0.6, or 0 while it
   resists). `actor` is `m.af.actor`, else `m.af.id`. Before a heavy cast: `traverse.closes(shape, reach) -> bool` (shape `{ x, y, r }`, `{ x, y, a, len, w }` or
   `{ x, y, a, len, spread }`) says whether it and what is up already would leave the pet no way out. `traverse.hazards()` lists the traps
   that are up, `traverse.delay(ix, s)` puts a waiting or warning trap off (a live one finishes).
9. **Events added**: `af:trap:cut { was, burst }`, `af:trap:delay { secs }`, `af:device:back` (an interrupted flight). `af:jump:land` carries `{ course,
   id, hop, shelf, dir }`. `af:device:land.end` is the end arrived at.
10. **No GPU code in pass 1**: no material, no effect kind, no change to the shared shaders. Everything is a few Canvas 2D shapes.
### W3 (population and species, `30f-forest-pop.js`, `30f2-forest-species.js`): pass 1

1. **What pass 1 populates.** All 880 slots are records with timers, health and generations; only districts 01, 04 and 05 have
   bodies (`AF_POP.C.PASS`; `null` opens all twelve). (Cinderquill's `MON` entry came later, with its rules.)
2. **§5.3 Events.** A kill is `af:pop:dead { tx, slot, id, sp, mon, species, part, el, hab, key, d, x, y, z, fl, gen, seq, due, L, how, t }`;
   `af:kill` carries the same payload (listen to one of them). `tx = 'pk<slot>g<gen>'` names one life of one slot, so a save
   rolled back to before the kill repeats the same id and a transaction ledger pays it once. The save branch already holds the
   defeat when the event goes out. Also `af:pop:arrive`, `af:evac:start / done / back`, `af:pack:aggro / calm`, `af:level { L, was, t }`.
3. **`onKill`.** The population answers the hook and returns false for a valid kill, so the engine's own rules pay experience
   and soft currency; it returns true (nothing paid) for a body that is no longer its slot's life. The economy pays parts from the event.
4. **§5.3 Population, as built.** `level() pack(hab) packs() where(sp) displaced() slot(ix) census() bodies() bodyOf(ix) count()
   evacuate(d, o) resume(d) hold(d, on) canAct(m)`. `pack().state` is `home | engaged | fleeing | away`; an away pack's x, y are its
   refuge. The authority for leaving and returning is `af:hunt:hold`; `evacuate()` only brings the lanes and the entrant.
5. **Returns.** Due times never move while a slot waits. A return in sight, within 15 m, in a hitbox or in a held territory is
   tried again every 2 s, three a pack at most; where a hidden spot exists the body is set down there and walks home.
6. **The clock.** If it runs backwards (or a save comes from a later one), a due time further away than one refill is brought to
   one refill from now: nothing returns twice and nothing waits for a week.
7. **Element.** Monsters have no element field in this engine. A roused forest creature carries its element as the mark of the
   reaction system (20j; a grazing one shows none) and takes it again six seconds after a reaction spends it.
8. **Tells** are engine warn zones whose own end is the strike, in the game's tell red, with a pose and a ground shape of the
   species' own. Chill slows a monster's walk, not its tell. A stunned or frozen monster does not strike.
9. **Habits on the baked ground.** Few packs have a survey water point or mushroom pad in reach: fishers use a bank of the baked
   water where a straight walk leads to one, else their patrol path; a Capback pack with no pad has two small fixed beds of its own.
10. **Health.** Set from hunts on the real stage (`tests/_forest-pop-play.js`): a level 36, stage 3 pet with weapon power 0.6 (a
    five-star weapon at +0), its normal attack and Strongs, alone against a whole pack, travel left out. Measured: Brinebuck 72 s,
    Saltstilt 70, Lockclaw 63, Capback 75, Reedvolt 76, Veilwing 62 (the brief: 60..100 s). The tester cannot be knocked out and
    does not dodge; other levels and weapons were not measured.
11. **Cost: not measured yet.** Two runs measured an empty territory (a boss held it) and the corrected check did not get past the
    stage's loading limit on the shared machine. Known only: the packs' 5 Hz pass took 0.23 ms and 0.96 ms on average in two runs there.
12. **The bodies are plain 2D pictures** in the engine's monster cache: no GLM material and no FGFX kind is used, and the shared
    shaders are untouched. Models, LODs and the bake are later passes (`30f3`).

### C6. Measured facts for the other workstreams

- **Region memory**: the world's typed arrays 2.21 MB (kind, engine tiles, height Int16, land: 461,824 cells), decoded
  once a page (37 ms in node, 119 ms in the loaded test browser) and kept across entries; the engine's own `explored` +
  `flow` 1.32 MB; the flow window 54 KB. No fog canvas, fog pixels or fog arrays (they would be 63 MB) and no minimap
  picture. Ground chunks are the engine's cache: at most 40 pictures of 8 × 8 tiles (1.25 MB each on a phone at 1.5×:
  37 MB held with 30 chunks). JS heap after entering: unchanged within 1 MB.
- **A sector "load" costs nothing of its own**: all ground is decoded already; going live is two events
  (`af:sector:in` awake, then live). A sector pass (the 1,804 levels compared, five a second) is 0.01–0.06 ms. What a
  newly seen sector does cost is its four ground chunks: 1.4–8.8 ms a chunk in software GL on this machine, three a
  frame at most (the engine's budget), painted a ring ahead of the view; `world.prewarm(points, secs)` holds sectors
  live and asks the painter ahead (a Traverse's arc, a boss camera).
- **Travel**: the whole engine update is 0.10–0.16 ms a step in the forest with nothing else alive; the flow window
  0.14–0.24 ms a rebuild, four a second. Rings round a phone's camera: 16 sectors live + 32 awake standing, at most
  30 + 60 in travel.
- **Terrain alone, a frame** (the engine's `world` piece, software GL, relative): 9.0 ms standing and 6.3–9.8 ms walking
  in the forest, beside 7.6–47 ms for a Rift fight stage's own `world` piece measured minutes apart on the same
  machine: the forest's ground costs what a stage's ground costs (the same chunk blits), and the far view is a flat fill
  for now.
- **Walking the region**: 01 P → 12 N on the ground route is 26 edges, 1,015 tiles (2,029 m): 242.0 s of game time
  at the pet's 4.3 tiles/s (236.0 s were it one straight line), no blocked step.
- **Limits** (C2): step up ≤ 1.0 m, monsters step down ≤ 1.0 m, the pet drops any height (drawn as a fall at 34
  tiles/s²: 12 tiles in 0.85 s); a body's circle is walled by ≥ 1.75 m; ramps ≤ 0.72 m a tile. A single hop (0.55 s,
  2 m high, 2.37 tiles long) crosses the skeleton's 1.5-tile gaps where the far lip is no more than ~1.4 m above the
  near one: 95 of the 116 shelf-to-shelf hops of the 36 courses land as the skeleton stands (19 fall: rises the perch
  slope could not absorb; W2's measured reach and W1's shaped shelves settle them). A double jump does not climb a
  5.5 m ledge. A landing within 0.45 tile of a lip is forgiven.
- **Passages on foot** (the mover, one way, seconds): AFP01 21, 02 21, 03 33, 04 22, 05 14, 06 22, 07 33, 08 23, 09 14,
  10 17, 11 23, 12 16, 13 41, 14 51, 15 48, 16 15, 17 35, 18 15, 19 32, 20 29, 21 16, 22 12, 23 32.
- **Stage start**: the forest reached its Start panel in 129–192 s on the loaded test machine (a Rift stage took as
  long there); most of it is the engine's own loading jobs, paced by frames.

### C7. The slice, pass 1 (W1: districts 01, 04, 05; AFP03, AFP04, AFP08)

- `land()`: the forgiving edge (ground within 0.75 tile) looks first at the height the pet came down to, then at any ledge the
  hop rose above. A hop that brushes past the corner of a perch it cleared is set on it.
- Plain shelves, single hops, node: 74 of 80 land, none falls, 6 come down short on their own shelf (02-J3, 03-J1, 07-J1 both
  ways, 09-J3, 12-J3): for W2's authoring in pass 2. This replaces the 95 of 116 of C6.
- Authored courses, node, with W2's driver: 72 of 72 runs (nine courses, both ways, four ways of pressing).
- The walk 01 P to 12 N again (`tests/_forest-walk.js`), on the shaped ground and the real composer (30k): 1,015 tiles in 247.6 s
  of game time (236.0 were it straight), 0 of 14,498 steps blocked, all checks pass. Ground pictures held: 36.9 MB with 30 on a
  phone, 92 MB with 40 at 1280 x 720 (the engine's own cache limit is 40, whatever their size).
- The look is plain on purpose: flat colour by band, path grain, rims, cliff faces and cast shadows. No scenery, no far view.
### W7 (navigation: `30j-forest-map.js`, `30j2-forest-hud.js`)

Pass 1 of three: the interact button, the minimap, a basic big map. Filters, height slices, clustering, the route-ordered
list, boss cards, pins and guidance, the arrival banner and the rectangle for a clash's two bars are pass 2 and 3.

1. **§5.3 / §2.3, the interact action, as built.** Two ways in, one button:
   - a module registers a provider once: `map.hud.offer({ id, label, icon, kind, col, can(), act() }) → off()`. `can()` is
     asked every frame of play: `false` / `null` = nothing here; a number = offered, that many tiles away; `true` = offered
     (0 tiles); or `{ d, ready, label, icon, note, at: { x, y } }` (`ready: false` shows the button dimmed and a press is
     refused with the note; `at` puts a small mark over the thing itself). `act(src)` runs once per fresh press while
     that provider's offer is the one shown (`src`: `touch | key | api`); `false` from it is a refusal. The same `id`
     registered again replaces the old provider. A provider's listeners need no clean-up: the HUD is cleared with the visit;
   - or it offers for a frame, as `JUMP.offer` is used: `map.interact.offer({ key, kind, label, icon, d, ready, go })`
     (the architecture's form; the camp uses it). It lives for its frame and the next.
   The nearest offer wins; at the same distance a ready one, then the earlier provider. Kinds (a look only; label, icon
   and colour may be given outright): `mine, gather, examine, camp, use`; icons `pick, leaf, print, camp, hand`.
   Nothing is offered while the pet is down, carried (`me.ride`: a Traverse flight, a fall's recovery), in a vehicle, being
   carried by the stage (`AF.game.carrying()`), or while the big map is open. Also `map.hud.current()`, `press(src)`,
   `btn() → { x, y, r, shown }`, `height()`, `providers()`, `stats`.
   Bindings: its own button, **G**, a controller's **X** (12-arcade's key `act`). It never goes through `JUMP.offer` and
   Jump's key and button never reach it: Mine cannot take a hop, a hop cannot start a strike.
2. **§2.3, where the button is.** (Since the battle's change of job, v723: over JUMP, a round glass one; docs/FOREST-TRIALS.md. Before:) Not "above the stick's side of the action cluster" but low on that side: centre
   `(W − 205, H − 52 − 88)`, a 52 px rounded square (every engine action is a disc), beside Switch and as far from Jump as
   the cluster goes (202 px between the centres on a 390 px phone). `AF_HUD.cluster(W, H)` lists the engine's buttons for all three Strong
   layouts and both Dodge / Jump layouts (the formulas of 20b `btnU, btnSs, btnSw, btnD`, Jump above Dodge, the Anima
   button); `AF_HUD.place(W, H, jump)` takes the first of five places that clears every one of them, and Jump where the
   engine last drew it (`JUMP.btn`), by 6 px. If 20b moves a button, that table must follow (`tests/_forest-hud.js` and
   the in-play test compare it with the engine's own `btnSw()` and `JUMP.btn`). On a screen narrower than about 330 px the
   place comes within a thumb of the stick's home; the button is only there while something is offered.
3. **H2, the minimap.** `engine.mini(c, box)` draws into the engine's own box and frame (top right, 88 px on a phone), but
   a window of **56 tiles** (112 m), not the engine's 26: a pad is 18 tiles across. The ground is one picture of the
   region, a pixel a tile (656 × 704, 1.76 MB), made from `AF.terrain.get()` once a visit (`AF_MAP.pixels`) and given
   back on leaving; a frame draws from a 72-tile patch of it, cut again only as the pet walks; there is no fog and nothing is revealed by walking. On it: ore (a diamond, filled when it can be mined,
   hollow when spent, a second rim when rich), camps (a tent), the three bosses, the pet (an arrow along its heading), and
   the **height chip** along the lower edge: metres over the sea, a chevron up or down where another walk surface lies
   over or under the pet, `UP` on an upper walk (`AF_HUD.height(me, world)`). A boss or a discovered camp outside the
   window is held on the rim toward where it is (a bearing, not guidance: guidance along legal routes is pass 2).
   A touch within 8 px of the box opens the big map (`map.miniBox()`: 104 px square on a phone).
4. **§5.3, the bosses on the maps.** `AF_MAP.bossMark(card)` turns a card of `hunt.cards()` into what is drawn; the
   director alone decides what is known. `shown: arena` → the head at the confirmed arena (`fight`: ringed, when
   `engaged`); `trail` → an arrow at the moving head, a print at the last
   **confirmed** sign (`card.confirmed`: where the party last saw it or examined a print; not `card.lastPrint`, the newest
   print, which runs a step behind the boss and ends at its hiding place) and the crossing in words ("Fleeing to / Crossed into …"); `search` → the broad glow of `card.glow` and a `?` over the
   sub-area, never a perch; `incoming` → a hollow dashed head at the arena it makes for; `clash` → the two heads side by
   side under one crown, drawn once for the pair. Marks are read 8 times a second (`AF_MAP.HZ`) and a trail head is drawn between the last
   two readings, never ahead of the last.
5. **§5.5, the big map's sheet is made in script.** No block in `styles.css` or `body.html`: `map.open()` builds
   `#afMap` inside `#arcade` and one `<style id="afMapCss">` the first time (as 30k does for its panels), and `destroy()`
   removes the sheet. The artifact build, which skips `30*.js`, therefore carries nothing of it.
6. **§1.7 / AF-stage 4, the map and the pause.** While the sheet is open the stage is held as the Team sheet holds it
   (`arc.paused`, no pause panel), after `arcReleaseAll()`; it does not open over the pause panel, a carry or a knocked-out
   pet. The forest clock does not stop for a sheet, so the open map calls `hunt.tick()` each time it reads the marks:
   a flight goes on moving on the map (W5 1: the director gives the same forest however it is ticked). Closing resumes
   play unless the pause panel is up. A controller's Start toggles the stage's pause and so closes the sheet.
7. **§1.6, keys and the controller on the sheet, with no edit in 12-arcade.** While it is open a capture listener on
   `window` takes every key before 12-arcade's listener on `document`: Esc / Backspace = Back (one layer: a district's
   view, then the map; the pause panel only when no layer is left), M = close, arrows pan, `+ −` zoom, `0` / Home the
   whole region, Enter the district under the middle; every other key is stopped there. The stage's own pad reading stops
   while it is paused, so the sheet reads the controller itself: stick / D-pad pan, triggers or the right stick zoom,
   A the district under the cross, X the whole region, B Back, Y close. A button acts when it is let go and only if it
   went down while the sheet was open (the Y that opened the map closes nothing; nothing is held when play resumes).
8. **§5.3, events and readers.** `af:map:open`, `af:map:close` carry `{ target: null }` for now; `af:pin` is pass 2.
   The map reads `economy.site(ix) → { ready, dueAt }` (every seam shows ready until W6 lands), `AF.camps.list / seen`,
   `hunt.cards()`, `hunt.clash()`, `world.where / zOf / surfaces`. For tests and a developer panel: `map.view()`,
   `map.marks()`, `map.markAt(id, ms)`, `map.refresh()`, `map.focus(d)`, `map.whole()`, `map.pictures()`, `map.stats`.
### W6 (economy: `30i-forest-items.js`, `30i2-forest-harvest.js`, `30i3-forest-exchange.js`, `tools/forest-recipes.js`)

Pass 1 (the slice): the truth of the live recipes and its report, the item table with exactly-once grants, mining on the 36
seams of 01, 04 and 05 with every harvest rule, the kill and boss-reward grants. Gather points, the exchange's camp panel,
Refit in the smith's UI, trophy refinement in play, pins and the loop search are pass 2 (their data is here already).

1. **§1.5 "the real recipe list", verified and generated.** `node tools/forest-recipes.js` cuts every table and function it
   needs out of the game's own source by name (`wepNeedNext`, `WEP_MAT_NEED`, `STAGES`, `GEMS`, `EVO_CRYSTALS`,
   `fuseStonesFor`, `ASCEND`, the armour and headgear catalogues, …), runs them as they stand and writes
   `docs/FOREST-RECIPES.md`: item, rank, ingredient id, count, status, source, repeatable fallback, expected effort, for all
   600 weapon ranks (60 weapons, the Anklets among them), the six evolutions, fusion, ability cards, Anima ascension, and
   armour (73 designs) and headgear (72), which have **no upgrade recipe** (checked: the five statements that write a roll
   or a rarity in piece-handling files are a developer sample, a drawing rectangle, a migration and a boss's animation).
   `tests/_forest-econ-recipes.js` regenerates and compares, and fails on a missing consumable, a circular dependency
   without a source, or a level band a path is closed to (each provoked and caught). `economy.recipes()` in the page reads
   the same tables in scope and gives the same list (`tests/_forest-econ-play.js`).
2. **§2.3 / open question 4, gems.** Sixteen gem items, not eight: `af_gem_<el>` from ordinary seams and `af_gem2_<el>`
   ("Flawless …") from rich seams, because the decision in force exchanges "by matching grade" (ordinary → quartz,
   amethyst, citrine; flawless → emerald, sapphire) and a grade must then be a property of what was mined. Starstones only
   by refining a trophy. The brief's Light gem is named "Rose Quartz", which is also the display name of the game's own
   `quartz`: two different items with one name until the user chooses.
3. **§5.3 Economy, as built.** `economy.items`, `have(id)`, `grant(tx, list, { inbox }) → { ok, queued, dup }`,
   `spend(tx, list) → bool`, `site(ix) → { ix, id, d, x, y, z, el, rich, live, ready, dueAt, bonus }`, `sites()`,
   `mine(ix)`, `canMine(ix)`, `why(ix)` (`'' | none | busy | state | far | floor | face | spent`), `mining()`,
   `nearest()`, `cancelMine(why)`, `claim()`, `inbox()`, `choices()`, `choose(i, id)`, `recipes()`, `coverage()`,
   `effort()`, `exchange(id, choice, { times, pay })`, `bagHTML()`; `patch()`, `pin()`, `pinned()` are stubs until pass 2.
   Without a stage: `AF_ECON` (`ITEMS, ORDER, EX, SOURCES, POOLS, Y, MODEL, DISTRICTS, REFIT`, `oreYield, killYield,
   bossYield, harvest1, kill1, boss1, icon(c, id, x, y, s), name(id)`). Ids of the game's own stores in lists:
   `gem:<key>`, `wmat:<key>`, `cur:fusionStones`, `cur:coins`, `cur:crystals` (never granted, never spent here).
4. **§5.3 save branch `eco`.** `{ v, inv, due, gen, ore, kills, dice, inbox[], pend[], gat, bon, pin }`: `due[site]` is an
   absolute `AF.clock` value (absent = ready), `gen[site]` the harvests taken (the next harvest's id is
   `m.<site>.<gen>`), `ore` the ordinary harvests (every third), `kills` the eligible kills (every fifth), `dice` the
   drops' own saved stream, `inbox` the grants that did not fit (24 at most, each whole), `pend` the rewards waiting for
   a choice (40; past that the oldest is granted by itself, the kind held least of, never dropped; what each offers is a short key, `part` or `ref:<slot>`). At its fullest 9.4 KB of JSON; in
   ordinary play a few hundred bytes.
5. **Transactions.** Built on the shared `AF.tx.grant`. A named id pushed out of the ring of 64 is no longer refused by
   the ring (only `g.` ids have the low-water mark), so the seam's own generation is checked inside the same step: a
   harvest is refused unless the seam is ready **and** its generation is the one the id was made of.
6. **§5.3 events.** `af:mine:start { site, id }`, `af:mine:hit { site, n }`, `af:mine:done { site, id, tx, list, queued,
   dueAt }`, `af:mine:cancel { site, why, hit }` (`why`: `dodge | reach | floor | air | down | full | late`; a blow that lands only puts the next strike off, 0.35 s each, 1.4 s at most),
   `af:site:ready { site, id }`, `af:grant { tx, list, queued, why }`, **new** `af:exchange { tx, id, paid, got }`.
7. **Kills: what the economy needs from W3 and W4/W5.** It pays on `af:pop:dead` **or** `af:kill` (either name; the
   same kill told on both is one kill): `{ slot, gen, sp, x, y, loot, base, xp, coin }`. `sp` is the species index, id or
   monster name; `gen` the slot's generation (else `pop.slot(ix).gen` is asked): the id is `k.<slot>.<gen>`, so a body
   that streams out and in, or a reload, cannot pay twice. `loot: false` (evacuated, a clash, a retreat) pays nothing.
   Read against W3's module as it stands on its branch: it sends its own `tx` (`pk<slot>g<gen>`), which is used as it is, and its
   `onKill` returns false, so the engine pays its own experience and coins and nothing is paid twice. A module that returns
   true instead may send `base: true` with `xp` and `coin`: they are then paid here by the engine's own rule.
   The economy's own `engine.onKill` answers only when no population module does. A boss: `af:hunt:dead { rk, reward, sp }` → trophy, 3 catalysts and a choice of
   4 parts under the id `rk`, only when `reward === true`.
8. **§2.3 the interact action.** Mine is a provider of W7's button (`map.hud.offer({ id: 'mine', … })`, registered in
   `start()`): MINE while the seam can be mined; dimmed with the reason (`Step closer`, `Face the ore`, `Not now`) when it
   cannot; SPENT on a spent seam, where a press answers with the deep chime and the time left; no button during the
   strikes. With only `map.interact` it offers a frame at a time; with no map module it takes `act` (G / pad X) and a tap
   on the seam itself. Jump is never taken.
9. **"Same surface".** The pet's floor is the seam's and their heights differ by no more than 1.5 m (stricter than
   `world.sameFloor`'s 3 m: a shelf over a seam is another surface). "Hit stun" is the engine's own mark of a blow that
   landed (`me.hurtT` falling back to 0); a blow dodged or warded is not one.
10. **Shader cost.** Nothing was added to the shared GLM shader or the FGFX painter: ore, sockets and icons are Canvas 2D
    drawn through `ents()` (plain for now); the id blocks 3920–3959 and 2360–2379 are unused so far.
#### Pass 2, step 1 (v635)

1. **The exchange screen (`30i5-forest-exchange-ui.js`).** A camp service (`camp.service`, key `afex`) mounted by the module `economy` through `AF_ECON.exchangeScreen(X, made,
   drawIcon)`. `AF_ECON.EX_UI` is its list: the row's words and, in `get`, the outputs it offers. A node test holds the words to the rules' counts and proves that
   everything the forest gives in play reaches one of the game's own stores through the rows offered.
2. **The rules it needed (30i3).** `quote(id, choice, { times, keep })` says what the step would pay, give and why not (`choice | short | full`), changing nothing; `exchange` takes
   `keep` (items of a pool never paid with) and `tx` (an id made when the trade was shown: the same press again is `dup`); a full bag is `full`, no longer `short`. The screen passes
   the quote's own plan as `pay`: what is shown is what is paid.
3. **New rate `ref`:** 3 refined parts for 1 chosen refined part. Refined armour and headgear parts are given in play and had no use without the Refit. The trophy rule is in play.
   The study page (`page`) and the Refit are not offered.
4. **Not offered, on purpose:** forest gems for forest gems, and parts of armour or headgear as a trade's result: nothing uses them until the Refit exists.
   When it does: add them to `get` in `EX_UI`.
5. **A pet that stands still (30f2 `space`, the Capback's return).** Stags and otters keep an attack's length away between two attacks; cornered or chased for 1.1 s they attack from
   where they are. Tapirs come back into their cloud's reach once their caps are full. `tests/_forest-pop-stand.js` measures attacks and harm of all six over 60 s and holds the three
   to the harm of herons, crabs and geckos (`LIB=` another worktree's `_forest-pop-lib.js`: that build's numbers).
6. **Pictures nobody looks at (30a2 `trim`)** go after 20 s, below the ceiling too. `stay: 1` in a bake's options keeps a picture that is wanted the moment something happens (the
   effects' shards, the pearl); `keep: 1` is never let go. Whoever draws asks again ahead of the view (30e9 `want`, 30f3 `ents`). `tests/_fa-int-back.js` walks and travels away and back.

#### Pass 2: the crowd (v636)

1. **Counts.** The survey's 144 territories keep their place and slots 0..879 and have grown; 272 further packs (`AF_PACKS`, 30a3, made by `node tools/forest/packs-make.js` from the
   survey and the baked ground) stand along the districts' walks (each district 2.5 x the survey) and along the 23 passages (165 packs, 3 to 5 bodies, one about every 13 tiles).
   2,905 slots in 416 packs. After any change of the ground, the traps, the courses or the seams of 30a: run the tool, then `tests/_forest-crowd-rules.js`.
2. **Slots of a pack are `H.ixs`,** no longer `s0 .. s0 + n`. `AF_POP.NS / NH` are the totals; `AF_DATA.counts` stays the survey's. `T().slot[ix]` replaces `AF.slots()[ix]` in 30f.
3. **The hunt director knows the 144 only.** A further pack of a district follows its nearest neighbour (`H.par`): held, fleeing and home with it. The passages' packs are never held.
4. **All seven kinds live in their own territories** (Cinderquill too, 31 of the survey's and 62 further packs). `AF_PACKS.STAND` (territory -> another kind that holds it) is empty; everything that
   names a territory's kind still asks it first (30f, 30h `kindOf`, 30e `placeOf`).
5. **`AF_POP.C`**: `PASS: null` opens all twelve districts; `BEASTS: [1, 4, 5]` is where great beasts roam; `POOL` bodies awake at once, the one number to turn (`SHARE`: its part by picture quality, which Auto steps by itself, and with fewer effects); `CALM` a passage pack's shorter sight.
   `AF_POP.passagePacks()` -> `[{ id, passage, d, x, y, z, r, sp, n }]` for whoever lays things along the passages.
6. **What a crowd may do to one pet** (30f2 `CROWD`): at most `ATK` attack at once, and every attack takes its share (`LOAD`, by how hard its kind hits) of one rhythm. A cap alone made
   it worse: blows one after another waste less of the half second of safety after a hit than blows all at once. Held by `tests/_forest-pop-crowd.js`.
7. **Tests.** `AF_SURVEY=1` gives `_forest-pop-lib.js` the survey alone (the older rules' suites run so). `_forest-crowd-rules.js`, `_forest-pop-crowd.js` (node), `_forest-crowd-cost.js` (browser).

### W4 (mini-bosses: `30g-forest-bosses.js`, `30g1-forest-thornwake.js`, `30g7-forest-nacrecoil.js`; pass 1)

1. **Two layers.** `AF_BOSS` (pure, runs in node: shapes, the stat template, the registry, the move runner) and the module
   `bosses` (bodies, the engine's hooks, the director's adapter, flight, the clash, bars, telegraphs). A boss file calls
   `AF_BOSS.def(id, spec)` once at load; the per-boss contract is the comment at the top of `30g-forest-bosses.js`
   (`r, speed, turn, far, col, policy, fallback, moves[6] { range, aim, commit, ok, begin, subs, act, mark, safe, tell },
   draw, spawn, frame`). After the commit `AF-bossrun:` it changes only by addition.
2. **§5.3 Bosses, as built.** `bosses.stats(L) → { L, hp, dmg }`, `level()` (clamp(party level + 2)), `spawn(actorRow, at) → body |
   null` (null for a species with no file yet, and for a third body), `despawn(id)`, `body(id)` (the engine monster),
   `info(id)` (the body's record: `R` the runner, `pose`, `clash`, `lv`, `dmg`), `bodies()`, `busy(id)`, `cast(id, moveIx, target)`
   (tests and the developer's panel), `retire(id)`, `stagger(id, s, { by: 'player' | 'trap', type }) → bool`, `resists(id, type)`,
   `rival(att, vic, moveIx, key) → bool`, `pick(id, { heavy, rival, cands }) → moveIx`, `safeLane()`, `inLane(x, y)`, `hold(id, on)`.
   Events: `af:boss:hit { id, dmg, by, hp }`, `af:boss:stagger { id, by, type }`, `af:boss:dead { id, sp, by, x, y, fl, trophy,
   trail, xp, xpPaid }`, `af:boss:cast { id, sp, move, name, key }`.
3. **No shared shader was grown.** Pass 1 draws the bodies and every telegraph in Canvas 2D (a body is one small vector figure, a
   telegraph a few paths): no GLM material and no FGFX kind is used yet; the blocks 3600–3749 / 2230–2279 stay reserved. The
   models (pass 3) will be a forest-only GL program compiled on entry, with these figures as the fallback.
4. **One reference hit.** `stats(L).dmg = 0.12 × (80 + 12 L)`: 12% of the health `petCombat` gives a stage-1 pet with no gear at
   the boss's level. A sub-hit costs `dmg × power / (number of sub-hits of the move)`; it is resolved once a cast, a victim and
   a sub-hit, at first contact, through `hurtPet(d, body, { ground, afAny })` (the floor is checked here, at the volume: the
   victim must be on the cast's floor within 3 m of its height). `stats(L, gear).hp = 80 s × 6.6 × gear^1.3 × (8 + 1.6 L)`: see 11;
   The body is made by `makeBoss(kind, { lesser: true, F: floorDef(AF.game.floorOf(L)), name })` and then
   given these numbers; the director's `hpMax` is the snapshot, and the level a boss was first struck at is kept in its
   actor's saved `fx.lv` (`hunt.status`), so a reload or a stronger party changes neither.
5. **The director owns HP.** The body reports what the engine took off it since the last frame (`af:boss:hit`) and then shows
   `hunt.actor(id).hp`. A body the engine kills reports the blow as lethal and is removed; `engine.onKill` answers for boss
   bodies only. If another module's `onKill` is the stage's (the first in `AF.ORDER` wins), `bosses.start()` wraps the stage
   module's so that a boss body is still answered here: pop / economy need do nothing. A dead boss body is spliced out of
   the engine's monster list by this module (the engine keeps dead bosses).
6. **Without the population module** the director asks `stats(1 + 2)`; until `pop.level()` exists the forest's own entry level
   (`F.forest.L`) stands in, in `stats` and in `level()`.
7. **Flight.** On `af:hunt:flee` the cast in hand is dropped at once, the body staggers for 0.5 s where it stands, turns to
   its gate (`AF.pad(from, gate)`) and calls until `hunt.pos(id).pause` is no longer `'call'`, then runs at `hunt.pos(id)`
   (up to 1.6 × the flight speed to come onto the route from where it stood in the arena; never set down). It is an
   ordinary monster throughout. On a road it is placed by `world.place(m, x, y, pos.z)`.
8. **The clash.** On `af:hunt:clash:start` both bodies take stations 4.5 tiles either side of the arena's centre, across
   the safe lane (`hunt.clash().safeLane`: a strip 4 m wide from 2.5 tiles out to the rim + 4, pointing away from the
   loser's way out), and show the threat for 1.5 s. `rival()` is answered true only if both have bodies and the
   attacker is free; the cast is the director's own move index, aimed at the rival, after at most 0.8 s of stepping into
   range. Its first blow on the rival is reported with `hunt.exchange(key, { landed: true, dmg: 2% × power of the victim's
   health, stagger: the victim was winding up })`; a cast that strikes nobody, is staggered, or has not struck by the
   director's own grace is reported `{ landed: false }`. Outside a keyed cast one boss never damages another. Nothing
   strikes the pet inside the lane. The winner cannot act for 2.5 s after `af:hunt:clash:end`.
9. **Traps.** `bosses.stagger(id, s, { by: 'trap', type })` staggers once and returns true; the same `type` is refused for
   20 s (`resists`). W2 calls it at a trap's activation.
10. **The fight's camera.** `bosses.cam()`; `start()` puts it behind the composer's own order (hunt, traverse, world first). A phone sees
    8.3 tiles across and the moves run to 8: the view eases to 0.70 (0.82 on a wide screen) with a boss awake within 13 tiles and
    leans a third of the way to it; in a contest it holds both bodies and the pet; it stays for the winner's 2.5 s.
11. **Health and the hunt's length (v637).** Measured in the game (`tests/_forest-hunt-dps.js`: four pets, levels 36 and 117, bare to fully armed,
    leaving every warning): a pet takes off 5.4 × the reference attack × gear^1.55 a second, whatever its level; gear = the party's best attack over the
    reference pet's at the party's level (`bosses.gear()`, in tenths). The old 80 × 3.5 knew no gear: a pet with arms on needed 9-16 s of blows. Now
    98 s bare, 82 s at gear 2, 74 s at 3, 64 s at 5.4 (the brief: 60-100). The director's `rescale()` follows the party's gear once a second for
    beasts nobody has struck; a struck one, and a saved hunt from before, keeps its health. Second flight (30%): 0.85 × the pet's run
    (`AF_HUNT.C.HURT_K`, `af:hunt:flee`.hurt; the brief says 1.15 for both), so it ends in a running fight.
    `tests/_forest-hunt-length.js` (node, before / after), `tests/_forest-hunt-play.js` (whole hunts in the game).
12. **Waiting on others.** The arena's broken scenery restored at a safe respawn (W2's breakables: `af:hunt:spawn` is the
    moment); the map's cards (W7).
13. **Told by ear (v637, `30k4a` AF_VOICE + `30k4`).** Every boss has a call (arrival; lower in retreat), a warning for each move and a blow. A
    warning starts at `af:boss:cast` and ends as the first sub-hit lands (`M.w` + the least `t0` of `c.subs`), by boss id and move index: a new rules file
    needs nothing. The listener sets `e.heard`, and 30g leaves out its plain hum. The cast itself is watched every frame (`c.dead`, `c.t`,
    `sub.on`). Pure samples, so node hears what the game plays: `tests/_forest-boss-sound.js` (`WAV=/dir` writes files to listen to).
14. **Sirocca (30g6).** Her dives are measured before they are drawn (`env.way`, her own size and 0.15 tile to spare, there and back): the red ends where she ends, she never meets a wall and lands on the cast's floor.
    New in the contract, all optional: `aim: c => heading` with `rate` (a tail's blow), `room` (open metres a move needs), `roam` (districts beyond `AF_POP.C.BEASTS`: hers are her seven homes, each tried in
    `tests/_forest-boss-sirocca.js`), `fx` (her effects stand in her own file). Any blow's `push` now stops at a lip (Backdraft, Floodplain).

### AF-int (the integration of pass 1; lines a later merge must keep)

Every one is marked `AF-int` in the code. `node tests/_forest-seams.js` runs all the real modules together and covers each.

- **30h3-forest-trailmarks.js (new; module `hunt`).** Draws the trails (30h2 is data only), offers EXAMINE on W7's button beside the
  newest print of a lost beast, says the arrival in words. `30h` hands on `drawGround`, `marks()`, and calls `start / read / stop`.
- **30h, what may roam.** `AF_HUNT.create({ able(sp), legal(sp, d) })`: a species needs its boss file, a district needs packs
  (`AF_POP.C.PASS`). Pass 1 therefore had two roaming beasts in 01, 04 and 05 (Sirocca brings her own arenas: `spec.roam`); a new `30g*` file or an opened district widens it with no
  edit here. `force({ place })` is not limited. On entry the idle beasts are rescaled to the party.
- **Traps and boss casts (30e2, 30g).** `bosses.hazards()` -> the blows still to come, `[[shape, ...], ...]` (AF_BOSS shapes; low blows are left
  out, a hop is their way out). A trap about to warn counts them (`trapShuts`); a boss about to cast asks `traverse.castShuts(blows,
  reach)` and breathes a quarter second if, beside what is already up, the cast would leave no spot in the pet's reach. The newer hazard
  waits. A blow that covers the whole reach by itself has its own counter and is not held back. Casts of a clash keep the director's
  schedule. `30g` hears `af:trap:hit { victim: 'boss' }` and staggers.
- **Writes (30k3).** `AF.tx.grant(id, apply, now)`: the item and its id go into `st` in one step; the save is asked for (`soon`) and goes out at
  the end of the frame, at most once in 500 ms; `AF.tx.commit()` writes now (leaving, page hide, camp, travel, defeat, a boss's reward).
  `AF.tx.flush()` writes what waits. This replaces "writes at once" in AF-stage 5.
- **Rewards waiting (30i).** Past 40 the oldest is granted (`settle`), never dropped.
- **Snare (30e2).** It writes the engine's own table of speed modifiers, `g.mvMods.afsnare`: `mvMod` is not offered to a stage.
- **The first minutes (30k `TIPS`, `st.af.tips.m`).** The objective line says one thing to do until each of five has been done once, in any order; then
  the place alone.
- **A Traverse sign (30e `placeOf`)** names the camp, the arena, the passage at a gate, else the species whose ground it is.
- **Engine names.** `node tests/_forest-names.js` reads what 20b really hands a stage (and the monsters' API, the sounds, what each forest module
  answers to) and looks up every use in `30*.js`; the stand-ins of the node tests may offer nothing else (`_forest-stage-names.js`). A new engine
  name: `WRITE=1`. In play `self.__afMiss` collects a name that was asked for and is not there.
- **First roster (30h).** Drawn on `af:enter` (play begins), not while the stage loads. Entered later than the first time: at start, as before.
- **The map (30j).** The sheet's two pictures are 1 x 1 while it is shut. A camp's pad has no letter. A beast on its way to an arena that is
  held: its mark beside the holder's, its words below.
- **Packs and sockets (30f).** A resting or feeding place is never within 4.55 m of a Traverse socket.
- **The new-monster card (30f2).** The engine is told its own was shown (`g.seenNew`); ours comes 1.2 s after the last body has calmed or fallen.
  Fewer effects and reduced motion reach the species' ground marks; every warning stays.
- **The attack key's aim (20b `key`, `FR.tapAim`, 30e2).** The key alone may aim at a trap's part: within 4.5 tiles, in sight, nearer than any
  monster; the snare's tip while it holds the pet; never the sac from inside its cloud. A finger aims where it taps.
- **G and M (20b `key`)** return at once in every other stage.
- **A beast's warning (30g)** is `TELL_RED` with a dark rim (the user's rule, v621). `col.tell` is for its sparks and bursts only.
- **The camera** is W4's `bosses.cam()`; after a contest its frame holds on the pet and the exposed winner.
- **Courses.** `tools/forest/reach.json` is measured in play. The courses are kept as they were proven there: re-running `courses-make.js` would make the
  78% trenches 0.25 m shallower, for the same share, and needs a re-bake.
9. **Measured** (the shared test machine, software GL: relative only). The minimap's whole draw: median 0.1-0.2 ms at both
   390 x 844 and 1280 x 800. Its mean in the play test swings (0.8 to 40 ms over the runs) because the software canvas's
   own flush waits land on whatever is drawn next, a lone dot or line of text included; the 72-tile patch made no measurable
   difference there. A reading of the marks 0.4-1.0 ms, 8 a second; a redraw of the still layer 0.4-3.9 ms, once a change of
   view; the region's picture 0.14-0.57 s once a visit. Pictures: region 1.76 MB; the open sheet 2 x 4.7 MB on a phone,
   2 x 14.5 MB at 1280 x 800, both at 2x, kept until the visit ends.

### FA-world (the graphics round: the art kit, the ground)

**The art kit** is `src/js/30a2-forest-artkit.js`, global `AF_ART`; its contract is the comment at the top of the file (space, materials, mesh
builder, bakes, live drawing). In short:

- One WebGL2 context of the forest's own. Materials are registered as GLSL snippets with an id from your range (`AF_ART.mat(id, { n, g, v })`) at file
  load; each range is compiled into its own small program together with the core materials 0..39, on first use (`AF_ART.ready('flora')` starts it early, in
  the background where the driver can). An error in one file's GLSL shows as `AF_ART.S.why` and a console warning, and breaks that range alone.
- `AF_ART.bake('owner:key', src, o)` returns a picture record at once; it is painted by the frame budget. `AF_ART.draw(c, pic, x, y, T, frame, alpha)`.
- `AF_ART.live(items, o)` + `AF_ART.blit` for the few large creatures: skinned (48 bones a draw, several draws a creature), eight floats an item, its
  soft ground shadow in the same picture, alone (`shadow: 'only'`) or none. `bake` takes the same posed items (`shadow: 'apart'` keeps it a picture of its own).
- WebGL2 promises 256 vertex uniform vectors and a draw needs 110, so there is no CPU skinning path. No WebGL2 or a software rasteriser: `usable()` is
  false and each bake runs its `o.flat(c, k, phase, frame)` painter (units: tiles, the origin the model's own; `o.fbox` its box).
- The stage calls `enter / pump / leave` (30d5): you never do. Do not open a second context, do not touch GLM or FGFX for the forest's art.

**The studio**: `/home/claude/work/slot-art.sh node tools/forest/art-studio.js out.png sheet.js [your-module.js ...]` draws a sheet of items on forest ground at
game size and enlarged, with Rift 13 crops beside them, in a page without the game (head of the file: the sheet's format).

**Memory: one budget for the forest.** `AF_ART.report()` gives every byte of the forest's own: pictures by owner, meshes by id range, working targets, shadow maps, the
kit's canvas, and what others tell it of (`AF_ART.count(name, () => bytes)`: a sky layer, decks, canvases of your own). The aim is 70 MB at full quality with one beast in
view, 30 MB with fewer effects. Kit pictures have a soft ceiling (22 MB, 9 with fewer effects): those not drawn for 20 s go first and are painted again when next drawn, so draw through
`AF_ART.draw` and keep no copy of a frame. The working target is bounded (about 25 MB for a bake, 14 for a live creature) and goes when the queue is empty; a mesh not drawn for
15 s leaves the GPU. Measured in play on fa-world alone (`tests/_forest-ground-play.js`, 390 x 844 at one pixel a point): 9 to 21 MB in all, 7 to 13 of them the ground's pictures; at a phone's 1.5 the ground's share is 2.25 times that. With beasts,
  plants and sky together it has not been measured. `tests/_forest-art-mem.js` counts Rift 13's Love stage the same way; its Love half has not finished a run yet.

**The ground** is `src/js/30d5-forest-ground.js`, global `AF_GROUND` (its head has the whole contract). 30d keeps every rule; its own painter stays as the fallback without WebGL2.

- *Shape.* The drawn edges are smooth lines through the tiles' staircase: within 0.25 tile of the real edge at nine points in ten and up to half a tile where a corner is rounded
  (`tests/_forest-ground.js`, districts 01, 04, 05).
- *See-through ground.* `AF.terrain.get().V` (from `AF_FAR.mask`, 30d3) marks where the forest mass falls away. It still stops a walker and a hop; a walkable edge there carries a
  raised root, an edge over real open air a clean lit lip. Pools keep a bank of forest about two tiles wide.
- *Engine lines in 20b* (each asks the forest's own object first): `FR.open(tx, ty)` (the backdrop's box), `FR.lay(c)` (`onAir`, after the ground and BEFORE the red warnings; a module's
  `drawGround` comes after them), `stale(x, y)` for one picture, `FR.chunkMax` / `FR.chunkNext` (22 pictures or the view's and 8, ahead of the camera's way; a dropped one is freed at once), pictures laid on whole pixels.
- *Ledges* are drawn where the walk rule has them: two tiles side by side more than 1.5 m apart, never on a ramp (proved over districts 01, 03, 04, 05, 09, 12).
- *When it is painted.* See "The ground is never bare" below (forest-stream): the forest lays and keeps its own ground pictures; the engine's chunk cache is only the way without a GPU. (`FR.chunkMax / chunk` serve that way; `chunkNext, chunkQuick` are gone.)
- *Hooks.* `onChunk` (painted once into the ground pictures; trees, undergrowth), `onFar` (the far view, before the ground), `onAir`; the drawn shape: `sd(kind, x, y)`,
  `outline(kind, box, inset)`, `airIn(box)`. Under the forest mass ('solid') lies a dark floor of roots and litter: whoever fills it stands on that.

**Shaders checked without a browser**: glslang through npm in a scratch folder (see the round's notes); it does not know WebGL's own rules (`cond ? structA : structB` is refused there).

### FA-flora (trees and plants: `30d6-forest-flora.js` AF_FLORA, `30d2-forest-scenery.js` AF_SCENERY)

- **Models** (`AF_FLORA.SP`): a plant is geometry whose vertices carry (material, hue step + place across, light step + place along); materials 40..89 share
  one GLSL source, held by id 40 and called by the rest. A crown's light is worked out when it is built (what lies between a leaf and the sun).
- **Placement** (`AF_SCENERY.make(X, T).block(bx, by)`): seeded by the tile, 8 x 8 tiles at a time, the same in every chunk that shows a part of it.
- **The cover rule** (`clear`): a plant is planted only if its picture, column by column, stays within 0.42 tile of the wood wherever it lies over standable
  ground (decks too), and nothing is rooted where the far view shows (`T.V`). Landmark trees and raised crowns (at both ends of their slide) obey it too, so nothing needs a cutaway.
- **Layers**: painted into the ground chunks (`chunk(c, R)`, tile units, `R.bare === false` paints a floor of its own): under pets, beasts, pickups and
  warnings. `drawGround` lies OVER the warnings (the engine paints them before it): its grasses and flowers fade by `warned(x, y, r)` (no leaf of a tree does), and
  over pickups by `lies`.
- **Pictures**: `PX.get` answers at once with the picture or a plain stand-in; `feed()` bakes one at a time, `preload()` does the first place on the loading
  screen. A finished picture is cut out of the kit's sheet into a canvas of its own size and the sheet given back. Sets (a band 0..2, shared 3, a landmark 10 + d)
  are let go 40 tiles away. A chunk painted with a stand-in is asked for again once, when its last picture is there (`AF_GROUND.dirty`).

### FA-mons (the graphics round: the seven monsters)

- `src/js/30f3-forest-species-gl.js`, global `AF_SPECIES_GL`: Brinebuck (and its calves), Saltstilt, Lockclaw, Capback, Reedvolt, Veilwing, Cinderquill as posed
  models on the art kit, materials 120..149. `DEF[id] = { k, foot, build(q, o), pose({ act, u }, B, o) }`; `solve(...)` gives the kit's items. A new action is one more
  branch in `pose` and its number of steps in `N`. The 2D painters in 30f2 stay: they are what a device without WebGL2 sees (`on()` false).
- How a body is drawn with a facing and the true progress of its attack although 20b's `drawMon` knows neither: `ents()` (30k, once a frame before the drawing) reads
  every body (`think`: heading, action, step), and `DunArt.monSprite`, which `drawMon` asks between the shadow and the bars, is wrapped: for a forest species it lays
  the model there and hands back a blank. 20b is untouched. Nothing here writes to a body except `drawnT`, and `mark` within one frame (next point).
- The element ball over a head (20j `drawFx`) is not painted for a creature that carries its OWN element: its mark is set aside by the last of `ents()` and given back in
  `drawOver` (and by the next `ents()` if a frame is cut short). It wears the element itself: a glow is laid live on the part it lives in and one small
  sign, each element its own shape, lies at its feet, never over the body (no second set of pictures; calves carry none). Any other element's mark is the engine's ball, as everywhere.
- Attack pictures are read from the rules' own clocks (`afAtk`, its zone's life, `until`): change a number in 30f2 and the animation follows. The strike's picture is the
  tell's last step, so claw, bill and dive arrive as the blow falls.
- Picture memory: a picture is made when a body first needs it and only then; `tests/_fa-mons-mem.js` plays each district and adds them up. A coat is a pack's, size is a
  body's own: pictures are shared by the whole pack.
- Drawn size (`BIG` in 30f3): larger than modelled, full in height and width, in length only until head to rump stands a fifth of a tile past the hit circle, the body's middle
  over that circle. `tests/_fa-mons-size.js` holds it there. Hit circles are 30f2's and unchanged. The bodies cast no long shadow: one soft dark contact shadow, laid live.
- Warnings of the packs are painted by `drawWarn` in 30f2 as the great beasts' are, with `AF.redArea`: one soft red shape, no outline; the engine's own faint one is told so (`z.drawn`).
- `EDGE` (30f3): the rim's strength and the ink a band (lower x3, elsewhere x2, a dark ink). Chosen from the sheet's kind `rim` on the lighter earth's own colours, with red under half of each body: a pale ink blurs the shapes, a stronger rim under a dark line does not.
- The crab's pictures are painted at 74 px a tile at most (`CRAB`): at High quality (94) they did not fit the monsters' 16 MB and were painted over and over.
- `ROOM` / `REST` (30f2): bodies of a kind keep apart by their drawn size, while chasing sideways only and at most at half pace (a crab behind another counts as nearer than one beside it); at home through 30f's own push (`room`).
- Cinderquill (30f2): `flare` 0.8 s, then `AF_SPECIES.LIVE.quills`, five quills at -30, -8, 0, 8, 30 degrees, 12 tiles/s, each as far as nothing shuts the sight (the lane is drawn that long); one blow a volley. A pet fits the
  22 degree gaps from 2.4 tiles out. The quills go out with the creature that threw them.
- Tests: `_fa-mons-geo.js` and `_fa-mons-live.js` (node), `_fa-mons-sheet.js` (pictures, with tools/forest/art-studio.js). `window.__FM_OFF = 1`: the 2D painters.

### Boss rules, step 2

| boss | file | roams | particular |
| --- | --- | --- | --- |
| 04 Vesperax | 30g4 | all twelve (`roam: true`) | Needle flight moves the body in `act` and cuts its own warning where a wall, a ledge or the leash stops it; a mine with no ground under it is drawn in towards the pet (`c.stand`); the heart leans so that a ribbon lies on the pet's place; a stagger in the recovery lasts double (`soft`) |
| 05 Orivane | 30g5 | all twelve (`roam: true`) | r 1.5 tiles: from an arena's middle he walks at least 4.5 (12) to 8.3 (11) tiles; Split sky locks its aim 0.6 s ahead (a disc must be left on foot); the first line of Conductors runs over the pet, the other two behind it; Royal storm warns of its whole wheel, a shadow (`mark`) shows the spokes and which way they turn |

- Added to the contract (30g, by addition): `c.poly(points, middle)` an area of any outline drawn as one; `c.stand(x, y)`; the facts `chased` and `kited`; `soft(c)`; `roam`, asked by 30h beside
  `AF_POP.C.BEASTS` (which still holds the bosses without it to 01, 04, 05); `fx(F)` six effect records in the boss's own file, `ahead()` the pieces to bake before it is seen (30g9).
- Tests: `_forest-boss-vesperax.js`, `_forest-boss-orivane.js` (node: policy, counters at the pet's pace, real ground, roaming), `_forest-boss-sim.js` (shared: drawn = struck at every moment; three kinds of pet), `_forest-boss-fight.js` (the game: BOSS, LVL).

### FA-boss1 (the living bosses: Thornwake, Raku, Hollow Cantor, Vesperax)

**`AF_BM`** (src/js/30g1a-forest-thornwake-gl.js, first half) is the kit the four are made with, on top of `AF_ART`: a field of round masses meshed once
(`field`, `mesher().skin`), combed tufts, tubes, columns, sheets; a rig of at most 48 bones with two-bone legs; feet that stand in the world and step;
springs for what hangs. One mesh a boss, one item of `AF_ART.live` a frame. Materials 160-169 and 192 Thornwake, 170-177 Raku, 178-185 Cantor, 186-191 Vesperax.

- **For a spec** (30g2, 30g3, 30g4 when their rules are written): `draw(c, b, V) { AF_BM.body('raku', c, b, V); }`, and `spawn(b) { if (AF_BM.on()) { AF_BM.hold('raku', b.m); AF_BM.warm('raku'); } }`
  (the mesh is made a few ms at a time). `body` draws the living model, else the boss's flat figure (no WebGL2, still compiling, mesh not ready).
  It reads `b.R.c`, `b.pose`, `b.m` and writes only `b.own.bm`: nothing of the rules.
- **Without the framework**: `AF_BM.draw(id, c, S)`, S as listed at the head of the file. `S.st` must be an object the caller keeps.
- **Blows**: `AF_BM.DEF[id].HIT[move]` holds the seconds from the strike's start at which each blow of the pose lands (Raku, Cantor, Vesperax). The rules'
  sub-hits should use the same `t0`s. Raku's False retreat and Throne breaker leave the ground in the pose only; `act` must move the body.
- **Cantor**: `S.bells` = five numbers 1 | 0 hides broken bells (not yet passed by `hook`). His ghosts, hands and rings on the ground are the effects' (30g9).
- **Memory**: a model is held while a body wears it (`hold`); within 4 s of the last one's death or despawn `release` gives back its buffers and arrays.
  `AF_BM.bytes(id)` says what it holds. The kit's targets and shadow map are shared by all live beasts and go when none has been drawn for a while.
- **Loading**: `AF_BM.warm()` makes every mesh; `AF_ART.ready('boss1')` starts the program.
- Tests: tests/_fa-boss1.js (node), _fa-boss1-look.js (node pictures, flat colours), _fa-boss1-studio.js (the kit's pictures), _fa-boss1-play.js (the stage).

### FA-boss2: the models of Nacrecoil, Orivane, Sirocca
- `AF_B2` (top of 30g5a) is the rig kit: skinned parts on `AF_ART.builder`, flat bone frames (reach, point, turn, floor), springs, canvas effects (bolt, gust, falls, shine).
- A model is `AF_B2.MODELS[id]`: `paint(c, S)` draws it (live GPU; without WebGL2 a plain figure for Orivane and Sirocca; Nacrecoil has 30g7 own one), `solve(S)` only poses it, `at(S, p)` gives a model point on the canvas. S is described at the
  top of 30g5a; keep one `S.st` object per body and give `S.t` in game seconds. Phases: `k` 'tell' | 'strike' | 'recover' with `ix` 0..5 and `u` 0..1; the strikes are posed on the brief's seconds.
- Cost (tests/_fa-boss2-cost.js, software GL on a shared machine: the order of size only, no phone figure): at 66 pixels a tile Nacrecoil 1157 ms, Orivane 659, Sirocca 509, Nacrecoil and Orivane
  together 1651, Xoth of Rift 13 2358: two forest bosses about 0.70 of one guardian. Taken before the sample budget below.
- Nacrecoil is not dearer than the others: that first figure was a busy machine. By parts, medians on a quiet one: Nacrecoil 119 ms, Orivane 102, Sirocca 100; more than half of each is the shadow pass and its lookups.
- Nacrecoil's colour: `S.water` 0..1 (the share of his coils on water tiles, class 7 of the terrain) goes to the hide as f1.y: lit with a pale edge on land, dark with foam in water.
- Memory: a beast's own meshes are 0.4 to 0.7 MB; the rest is the kit's shared working buffers (supersampled picture, one 8.4 MB shadow map, output canvas). `SAMPLES` and `PXMAX` in 30g5a bound the
  picture, `LONG` its long side. Measured with report() at a phone's fight scale, the most over a full turn: Nacrecoil 24.7 MB, Orivane 19.2, Sirocca 16.9, Nacrecoil and Orivane together 24.2.
  A timer gives the buffers back 1.5 s after the last beast was drawn, and lets the meshes go once the kit has left.
- To add the rules of 05 and 06: in the boss file's `draw(c, b, V)` fill an S as `AF_NACRE.body` does (30g7a) and call `paint`. Heights: `S.z` is the body's height from the rules in tiles; the dives add their own.
- **Made ahead: `AF_WARM` (30g95-forest-boss-warm.js), both kits.** A model is a generator now (`AF_BM.making(D, 1)`, `AF_B2.MODELS[id].making()`; `build()` / `mesh()` finish it in one go). `bosses.update` calls `AF_WARM.tick`:
  a beast with a body, in or announced for the pet's district, or within 70 tiles is made a shape at a time (2.6 ms a frame in a fight, 6 on the road, 14 while a body stands there unseen), then sent to the GPU; one that has been none of
  these for 8 s gives everything back. A body put down before its model is there is veiled in dust (`veiled`, `veil`) for a second at most and does nothing. A modeller of `AF_BM` must `yield` between pieces of a millisecond or so
  (`M.comb` and `M.done` are generators: `yield*`); one of `AF_B2` need not (its shapes are written down and made one by one). `tests/_forest-boss-warm.js`, `_forest-boss-warm-play.js`.
- Tests: `tests/_fa-boss2-models.js` (node: budgets, poses, ground contact, the rules unchanged by the model), `tests/_fa-boss2-arena.js` (a small page with the real 30g), `tests/_fa-boss2-sheet.js` (studio sheet).

### FA-props (the graphics round: props, devices, traps, effects, icons)

- **Files.** `30e9-forest-traverse-gl.js` (`AF_PK`: the shared part, devices, lips, traps), `30i4-forest-props.js` (`AF_PROPS`: ore, patches, camps, breakables),
  `30g9-forest-fx.js` (`AF_FX`). Every hook in another file is marked `<FA-props>` and asks `typeof` first; without WebGL2, or while a picture is not painted
  yet, the plain drawing of pass 1 stands in.
- **Models** are functions `(B[, i, n]) => shape` in tiles (x east, y to the viewer, z up, the foot at 0), written with `AF_PK.mk`'s shapes over the art kit's mesh. `AF_PK.pic(key,
  model, o)` bakes one through the kit and keeps it (`o.top`: from straight above; `o.frames`: poses). The kit's ceiling (22 MB for all, 9 with fewer effects) lets go what was not drawn for 20 s: `pic` asks for it again, `AHEAD` / `want` ask for
  everything within two screens before it is seen, and `hold` draws nothing for up to 5 s rather than the plain look, so a prop never flickers between two looks.
- **Effects.** `AF_FX.boss(b, kind, c, sub)` is the bodies' effect hook (30g `fx`): true means the move is drawn here. A move's record may have `tell, strike, run, sub, end` (moments) and
  `ground, over, air` (drawings); they read the cast's LIVE shapes (`sub.s(u)`, `sub.sw`), so what is seen is what is tested. A boss without a record gets the plain style its sub-hits name.
  From another file: `AF_FX.cur` is the running stage's instance (`earth, water, burst, stand, mark, wave, crown, bolt, flock, clash`).
- **Order.** Marks and water lie under the red areas (the traverse module's ground is drawn before the bosses'); a trap's own red is drawn after the thing that lies there. Over any
  red area whose blow is still to come (a later sub-hit, another trap, a monster's zone) no dust, stone, water or standing piece is drawn: `WARN`, `covered(x, y, r)` in `AF_FX`.
- **Next pass.** `AF_PROPS.BREAK` (nine looks: whole, four pieces, what is left; `drawBreak`), the crosswind log, its rib and the burst fig (`AF_PK.TRAP.wind, rib, fig, figGone`), the
  cut herbs and mushrooms (`patchEnts`' fourth argument) are built and wait for their rules. The patches stand as plants: they offer nothing yet.
- **Presence** (FA-flora round 2): the wide grounds are 10 to 21 tiles across and a phone shows 8.3, so no rim can be seen from their middle. `great` trees stand at every rim (one a
  cell of 10 x 8 tiles, by the cover rule); BOUGHS hang overhead (`ents`, the last of the standing things).
  FA-flora 2 (the user: they stay, fewer, spread out): each has its own place at the wood's edge (`limb(i, j)`, one at most a cell of 6 x 6 tiles, 3.6 tiles apart), is always
  whole (no fading, no holes) and keeps clear by where it hangs: at most 0.85 tile over standable ground, 2.8 square tiles in all, never over an arena, camp, find, trap or
  device. It throws a shadow (`onAir` 'flora-shade', under the warnings) and slides at most 0.45 tile with the camera, as raised crowns do.
- **Values**: agreed with the ground the user chose (rich, olive, a little less dark): in my Node view, green pixels at a median of about 88..100 of 255, red / green about 0.7.

### v636 WAY: something to do on the passages (`30e3-forest-way.js` AF_WAY, `30i5-forest-way-art.js` AF_WAYART)

The user: 'I find these long connection pathways really boring ... put more monsters, traps and things you can gather or mines here ... You can also gather materials here as well for food'.

- **Places** (`AF_WAY.layout()`): worked out once a page from the baked centre-lines and tiles with seeded dice; nothing baked changes, `AF.traps()` and `AF.sites()` stay the survey's.
  Traps are rows for 30e2 (`ix` from 72 on), seams rows for 30i2 (`AF_ECON.sites()` = the survey's 144 and these, `ix` from 144 on, twice as long in coming back: `E.backS`), finds belong to the
  module `way` (in `AF.ORDER` after `economy`). `TABLE=1 node tests/_forest-way.js` prints what each passage has.
- **Packs.** `AF_POP.passagePacks()` (`[{ id, x, y, r }]`) is asked once, first. A pack has the right of way: each set piece takes the place with the fewest packs among its traps, and a trap that still
  stands within 6 tiles of one is not there. `AF_WAY.yielded()` names the packs that cost a set piece its traps (15 of 30a3's 175). `tests/fixtures/way-moves.json` says where 5 of them can stand instead and
  which 10 find no room on their passage (`to: null`); with those moved or left out all nine trap alleys are whole (the test proves it on the real list). `AF_WAY.quiet()` and `AF_WAY.room()` (a place every 12 to 16 tiles that keeps every rule) are there for whoever lays packs anew.
- **Rules** (`tests/_forest-way.js`): traps six tiles from gates, landings, devices, camps and packs, none overlapping another, none over a find or all the ground round it; with all of a passage live
  at once the largest pet still walks through. A whip roots 0.4 tile inside the wood's edge and leaves 2 m; the others 2.8 m of dry ground.
- **Seams of all twelve districts** are in play (`AF_ECON.DISTRICTS`); each of the 144, and of the passages', is walked to from the survey tent and mined in the test.
- **Blows** put the picking hand off as they do the pick (0.35 s each, 1.4 s in all): they do not end the work.
- **Finds.** One interact button (kind `gather`); `KINDS` has pieces and hours, `RARE` the hive, hollow, shrine and basket. `AF_WAY.take(q)` is the one way in: one `AF.tx.grant` step with its timer.
- **Rare food.** 16 places, but the forest clock's day fills 5 or 6 of them (`AF_WAY.rares(day, seed)`): 5.5 a day however often one comes. The day's list and what was taken of it are in `st.af.way`.
- **Bare plants stay**: a picked bush is the same bush without its fruit (`Growing`), an empty hive a hive without comb (`Empty`).
- **Models**: material 259 (`.0` berry, `.1` carrot, `.2` pumpkin, `.3` starfruit, `.4` honeycomb), everything else from AF_PK. The boughs overhead keep off all places (30d2 `keepOff`).
- **Maps**: `made.way.marks()`; a dot with a leaf in the food's colour, a star for a rare place. The big map does not tell whether a rare place holds anything today.
- `node tests/_fa-way-view.js <dir> "name:AFP08-hive"` draws any place, find or set piece in seconds, without the game.
- **The districts' 72 herb and mushroom patches** (`layout().patches`, ids `AF01-G1` ..) are gathered as those of the ways are: 1 Leaf polish or Cap resin, back in 3 minutes, on both maps.
- **Open**: Leaf polish and Cap resin are spent by Refit alone, and Refit has no screen yet: until it has, they only lie in the bag.

### The ground is never bare (forest-stream; the user: "textures/details popping in ... when we fly from one part of the map to another you would just see huge chunks of the level without any details")

- **What was wrong.** In play a ground picture took ten frames (a step a frame) and stood as blocks of colour until then; a flight passes 15 to 20 of them a second. While the camera banks (0.045 rad) the engine left out
  every picture whose unturned place was off the left or top edge, and the far view filled only the unturned screen: black corners. The pale brown dots with a rim were the device's own arc
  (`AF_PK.drawArc`), drawn at half strength over the whole flight.
- **The overview** (`30d4` AF_OVER; `assets/forest/<ix>_<iy>.bin`, 100 packs, 11.8 MB in all, 277 KB the largest; on the site `forest/`). The whole ground by the game's own painter at 24 px a tile, with its
  see-through water and air. Packs within 60 tiles and at the ends of the devices near are fetched ahead (three at a time, 4.5 MB kept as they came); a tile (16 x 16 tiles) is decoded off the page's thread
  when it is due, 14 kept. It also knows which ground pictures hold nothing (open air: `empty`), which are never painted now.
  **Changed the ground, the plants or the map? Bake again**: `tools/forest/over-bake.js` (about 15 minutes in the art lane, goes on where it stopped), then `tools/forest/over-pack.py`. The version in the address changes by itself.
- **The painter** (`30d5`: `plan`, `tick`, `view`). Every frame: what will be in view and when (the camera's speed; a margin of 2.5 tiles; `route`: 30e tells of a device from 9 tiles off, from the press and in the air, and the
  engine's camera easing is run ahead over it). In that order, as many steps as fit in the frame's budget (3.6 ms standing, 5 near a device or 5.5 with something missing, 9 in the wind-up, 6.5 in the air; less when frames fall behind) and
  at most 1 to 3 quarters of a picture for the GPU. What would be seen for under 0.22 s once painted is left to the overview. Pictures seen only in passing are 0.62 of the size. A place waits (`lacks`) until its
  plants, stones and marks are painted, 3.5 s at most: no plant pops into finished ground.
- **How it is laid.** Sharp picture, or the overview under it; a new one comes in over 0.2 s, then the overview below goes in 0.12 s (water is see-through: both at once would show). Without the overview (no network): `rough`, each tile's colour drawn out softly.
- **The wind-up** waits for the first second of the way to be there at least softly: 0.4 s more at the most (30e `F.t0`). A carry to a camp paints in the dark and opens when the place is there (1.6 s at most, as before).
- **A leaning camera**: what fills the screen is laid wider (30d `wide`), pictures overlap by 0.4 px (turned edges are half covered, two of them let a line through).
- **Memory**: pictures of the view and four, and 10.5 MB more while a device is near or in use (4 otherwise); the overview at most 8 MB of pictures and 4.5 of packs.
- **Tests**: `tests/_forest-stream.js` (the game), `tests/_forest-stream-lite.js` (the same counts without the game, in the art lane; `SRC=` another source folder), `tests/_forest-ground-slices.js` (node).
