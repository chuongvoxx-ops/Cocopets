# Pocket Town (v720): the contract between its makers

The user, 2026-12-31: "I need you to remake pocket town next, it's a big job." His kit (map, atlas PDFs, JSON, eleven paintings, the brief) is in `/mnt/user-data/uploads/` (list at the end): REFERENCE ONLY, never in the repo or the bundle. The town stays the game's main screen, one place, no loading: the core 24a, its camera (oblique: screen y = y - z), its save and its HUD (23d) stay.

**Never**: words of the private story (his kit tells which) in ids, file names, logs or anything a player can read before the twelfth seal. No new currency, no changed price, rate or balance. No Feed, Play, shower, hunger. Rates never written in summon screens. Old saves lose nothing.

| Part | Files | Global | Who asks it |
|---|---|---|---|
| Data (ready) | `24-a0-pt-data.js` | `PT` | all |
| Land | `24-hub-layout.js` (rewritten from PT), `24a*`, `24c*`, new `25a*-pt-land-*.js` | `PT_LAND` | the core |
| Buildings | new `25b*-pt-build-*.js` | `PT_BUILD` | land (footprints), core (draw) |
| Residents | new `25c*-pt-folk-*.js` | `PT_FOLK` | life, core |
| Life | new `25d*-pt-life-*.js` | `PT_LIFE` | the core, 24d |

## Contract
World pixels, x east, y south, z up; walking 230 px/s; the pet is about 60 px tall. `PT.w(id)` is a stop's forecourt. `PT.S` is set once by the land file after measuring (start with 5); nobody else writes a scale down: always ask PT.
* `PT_BUILD.kinds`: id -> `{ w, d, h, door: [dx, dy], block: [[x, y, w, h], ...] }` in world px about the foot's middle (dx, dy from there; the door faces the forecourt, mostly south). Stops' landmarks are `'s1'`..`'s36'`; houses `'h<ward>-<0..3>'`; pieces `'p:<name>'` (lamp, awning, planter, bench, cart, banner, well, crate, bridge ...). `PT_BUILD.draw(c, id, x, y, k, o)`: k = screen px a world px, o `{ t, night 0..1, fade }`; true when drawn. `PT_BUILD.jobs(ids)` -> list of small functions that make their pictures behind the loading. `PT_BUILD.live(c, id, x, y, k, o)`: what moves (sails, wheel, water, smoke), cheap.
* `PT_FOLK.draw(c, who, x, y, k, o)`: who = resident's id 1..48, `'guide'` (Tilly) or `'wind'` + 0..5 (nameless wind-up townsfolk); o `{ t, face (radians, 0 = east), act: 'idle'|'walk'|'work'|'greet'|'talk'|'happy', u 0..1, night, fade }`. `PT_FOLK.tall(who)` world px. `PT_FOLK.portrait(cv, who, o)` for a talk sheet. `PT_FOLK.jobs(ids)`.
* `PT_LAND.walk(x, y, r)`: may one stand there; `PT_LAND.level(x, y)`; `PT_LAND.path(ax, ay, bx, by)` -> points along the streets; `PT_LAND.area()` -> { old, now, ratio }; `PT_LAND.map(cv, o)`: the small map's picture.
* `PT_LIFE.start(api)`, `.step(dt)`, `.actors()` -> `[{ who, x, y, face, act, u }]`, `.places()` -> `[{ x, y, r, label, act() }]` for 24d's prompts, `.save` = `st.pt` (versioned, small).
A missing part is never an error: ask `typeof PT_BUILD !== 'undefined'`; the land draws a labelled box, life draws nothing. So each of you can run alone.
Look (the paintings): ivory stone and brass, blue slate and red tile roofs, pink blossom, warm windows, enamel animals with brass joints and winding keys. Bright, sunlit, crisp, richly detailed; ground calmer than what stands on it. Pictures are baked once (AF_ART.bake, range `ptland` 5560-5599, `ptbuild` 5600-5669, `ptfolk` 5670-5739), few lights are live. The user rejects smooth round-ended pillars: use square, ribbed or tapered shapes.
Budget for the whole town at DPR 3: 150 MB of pictures and GL, 60 frames on an iPhone; 1 GL copy a frame at most in play (AF_ART.live with slot, or none).

Fallback: without WebGL2 the old kits' pictures stay for what has one, else simple 2D.

## The land (25a, `PT_LAND`)
**Files.** 24-hub-layout (HUB from PT; `PT.S`, `PT.ox`, `PT.oy` are set there and nowhere else; `HUB_OLD` is the town before, `window.__PT = 0` before the game loads brings it back), 25a1 shape and walking, 25a2 what stands on it, 25a3 the ground's pictures, 25a4 their painter (one program in the kit's context), 25a5 maps and the gold trail, 25a6 tram, shortcuts and what can be pressed.

**How much ground (the user's "3 x").** Method, the same for both towns: flood fill from the plaza's return point with the town's OWN live collider, a point walker, cells of 10 px, a step to a neighbour cell only where the collider lets the walker pass. Water, walls, buildings, trees, furniture, flower beds, the rim and what is cut off are not counted; bridges, courts, piers and open lawns are.
| | method | px2 at step 20 / 10 / 5 | ratio |
|---|---|---|---|
| old town | `node tests/pt-old-area.js` | 4,210,000 / 4,209,100 / 4,196,800 | 1 |
| new town, with 25b's footprints | `node tests/pt-shape.js --area` (also `PT_LAND.area()` in the game) | 12,706,400 / 12,773,600 / 12,755,500 | 3.02 / 3.03 / 3.03 |
| new town, without 25b | `BUILD=0 node tests/pt-shape.js --area` | 12,730,000 / 12,760,300 / 12,744,350 | 3.02 / 3.03 / 3.03 |
Wanted: 3 within 2 % (2.94 .. 3.06). It is tuned by `PT.S` and `BEDS` (25a1). When 25b's footprints change, run the second line again: the houses, beds and streets lay themselves round the new footprints, and the ratio moves by a percent or so.

**The shape.** `h = b + a (T floor(b / T + .5) - b)`: b a smooth hill through all streets and courts (each level at its stop's `z` x 19 px), a how much it falls in steps here. a is 0 on every street, court and north slope: every street is a ramp without a step, and walls taper into it. `level(x, y)` is px of lift (screen y = y - level). `why(x, y)` says what stops one: 1 rim, 2 water, 3 a wall (or ground hidden behind higher ground), 4 something stands there, 5 flowers.
A landmark stands so that its `door` is on `PT.w(id)` (the forecourt); the court's middle lies a little south of it; streets from the north go round the landmark. `PT_LAND.site(id)` -> `{ x, y (foot's middle), door, w, d, h }`.
More: `stand(x, y, r)` the nearest place one may stand on; `clearLine(ax, ay, bx, by)`; `leg(a, b)` a street's walked middle line; `lay()` the lists (streets, courts, sites, houses, trees, beds, pieces, tram, river); `night()` 0..1; `walkTo(stop)` walk there with the gold trail; `openMap(stop)`; `trail`.
**Life** plugs in without a call: `PT_LIFE.places()` and `.actors()` are asked by the core when they are there (`actors` may carry `key`, `z`, `id`); a stop with a life place within 70 px shows no plain "name" prompt of the land's own.
**Saves**: `st.hub.pt = 1` marks a place of this town (without it: the plaza); `st.hub.tram` the tram's stops found on foot. Everything else in `st.hub` (plots, cook, up, found, seeds) is as it was.
**Old doors**: `HUB.doors[id]` -> cottage 28, shed and plots 24, dojo and dummies 10, altar and Anima shrine 9, Fusion shrine and Glim 7, kitchen 19, Ova (summon) 34, shop, Marina and Pockets 35, workshop 15, armoury 13, forge and anvil 14, science 8, Tower gate, Rift gate and Sentinel 4 (rifts also at 6), Moss 1, party 36; lookout 4, hidden garden 30, reading bench 26, dock's end 17, hideaway 1.
**Memory**: chunks of 256 px, in view and ahead of the way (34 MB at most, 20 with fewer effects), one painted a frame.
**The first view** (`PT_LAND.first(ms, set)`, 25a3): ground in sight, then the houses in sight, the residents, then the border, made behind a cover for at most 6 s, `set(0..1)` moving the bar. The covers: the start's loading screen (12b) for a returning player; `PT_LAND.home()`'s own for a new player and for whoever comes home from a stage. `PT_LAND.lastFirst()` says what was made (`done` = all in sight). Under webdriver there is no cover unless a test sets `window.__PT_COVER` / `__BOOT_LOAD`; `window.__LOAD_CAP` = its seconds.
**What is not painted yet** shows the soft whole picture (25a7, 285 KB, 40 px a chunk; made by `slot-art.sh node tools/town/far.js`, to be run again when the land changes: `tests/pt-shape.js` says so), and the finished piece fades in over 0.2 s; a house or thing over 0.25 s. Ground and houses are asked for 1.5 screens ahead, by the tram's line, the gold trail or the way one is going; the tram slows before its stop until the view there is made. `slot-side.sh node tests/pt-cold.js` measures it by the clock.
**The whole, together** (measured in the real game, 390 x 844, DPR 3, software GL): 111.9 MB at the worst moment of a walk round the town (canvases 80.9: land 20.7, buildings 49.8; the art kit's GL 31.0), residents not in it: their sheet adds up to 20.6 MB when ten are near. The old town: 119.1 MB of canvases. The frame rate on a phone has not been measured.
**View**: hub.k is 0.97 (the old town 1.15) and the camera's middle lies 84 px over the feet. **Film**: in town the old-film layers are laid on lightly (end of styles.css): at the forge the picture's mean colour is the studio's.
**Evening**: 25a3 `drawOver` lays blue over all, then `PT_BUILD.lights`; pools of lamp light and the dark bodies of who stands before a light go into the same picture (25a2 `glows`).
**Tools**: `node tests/pt-shape.js --png x.png --area --roads --all` (seconds, no browser; `--all` walks from every stop to every other, 1260 ways); `slot-art.sh node tools/town/ground.js out.png "stop:dx:dy:w:h:k" ...` (the painted ground, `THINGS=1` with 25b on it); `slot-side.sh node tests/pt-town.js` (the game).
The brief's "10 to 20 s between paired doors" cannot go with "three times the area" at the game's walking speed (it would need 25 times the ground): the pairs are 2.6 to 3.2 s apart, the town end to end about 20 s.

## Buildings: how they are made (25b*)
| File | What |
|---|---|
| 25b0 | `PT_BUILD.kinds`: footprints, true fronts, doors, blocks, sort lines. `later(fn)` / `open()`: the files are read before the art kit (30a2), so each hands its work in and it is done at first use |
| 25b1 | the materials 5600-5628 (tiles, stone, timber, glass, brass, cloth, cards of leaves and blossom ...). Each ends in `fin(s)`: with f1.w = 1 it gives only its light (the night's picture) |
| 25b2 | `PTB_KIT(q, seed)`: carpentry (roofs in courses, walls, windows, doors, lanterns, awnings, trees, wares) and the twelve wards' palettes `PTB_KIT.W` |
| 25b3 | the 48 houses; 25b4..25b6 the 36 landmarks; 25b7 the furniture (`PT_BUILD.make[id] = K => ...` or a generator that yields between its parts) |
| 25b9 | painting (day's picture + night's light), keeping (58 MB, 26 with fewer effects), `draw`, `live`, `glow`, `lights`, `jobs`, `step`, `box`, `leave` |

* A model unit is 46 world px; the eye stands 35.5 degrees above the ground (`EL` .62). The sun is `PT_BUILD.LIGHT` (upper left, a little before the houses): use it for whatever else is baked for the town.
* `draw(.., { glow: 0 })` leaves the lights out; after the evening is laid over the view call `PT_BUILD.lights(c, [[id, x, y, fade], ..] in drawing order, k, { night, w, h, over(c2) })`: a house then hides the lamp behind it. `glow` alone lets light through what stands before it.
* A new thing: a line in 25b0, a recipe, `node tests/pt-build-units.js`, then a sheet in the studio.

## The life part, as made (`25d*`, PT_LIFE)
| File | What |
|---|---|
| `25d0-pt-life-save.js` | `PT_SAVE`: st.pt, versioned, cleaned whole (04-state asks it); every payment is one step and one write |
| `25d1-pt-life-text.js` | `PT_TEXT`: second lines, twelve errands, the opening, eleven memories (words only) |
| `25d2-pt-life-food.js` | `PT_FOOD`: market, kitchen, meals; `GOLD` = 5 is the one money factor; the engine's hooks are named `FOOD` in 20b |
| `25d3-pt-life-hunt.js` | `PT_HUNT`: the ledger; `region('plateau', adapter)` is where the reef's beasts come in when they exist |
| `25d4-pt-life-art.js` | `PT_ART`: the sheets' small SVG pictures |
| `25d5-pt-life-day.js` | `PT_DAY`: the 36 at their stops, the 12 on the road, the guide |
| `25d6-pt-life-story.js` | `PT_STORY`: what waits, the archive, old saves |
| `25d7-pt-life-ui.js` | `PT_UI`: sheets, gestures, scenes, the pill |
| `25d8-pt-life.js` | `PT_LIFE`: the contract's object, and the bridge |
| `25d9-pt-life-late.js` | packed later pages; opens only with the twelve seals (its source is kept outside the repository) |

For the core and the others:
* Nothing need be wired: with `PT_LAND` there, the bridge in 25d8 answers 24d's `places`, `extraEntities` and `update`. If the core does it itself: `PT_LIFE.core = true` (it then calls `start(api)`, `step(dt)` and draws `actors()`), or `PT_LIFE.bridge = false` to take all of it over.
* `PT_LIFE.places()` gives both forms: `{ x, y, r, label, act }` and 24d's `{ id, icon, prompt, open }`. The six plots stay 24d's own (`HUB.plots`): the land lays them near stop 24.
* `PT_LIFE.done(ward)`: 1 postbox at 28 · 2 the model in 6 turns · 3 photograph in 8 · 4 pennant over 28's gate · 5 wind chime in 15's court · 6 mail boat at 17 · 7 Crumb sits at 19 at dusk · 8 apple chute 23 to 19 · 9 long bench at 25 · 10 toy train 28 to 30 · 11 rack of casts in 31 · 12 sunshade at 35.
* `PT_LIFE.scene()` is what is being staged: `{ t, who, at, act, line, dur, i }`; the actors named in it already act it. `PT_LIFE.marks()`: the ribbon flags while a run is on.
* Tests: `node tests/_pt-life.js` (no browser), `tests/_pt-life-game.js` (the real game; `window.__PT_LIFE = 1` stands in for the land).

## Tilly at your shoulder (`25e*`, PT_GUIDE)
| File | What |
|---|---|
| `25e0-pt-guide-text.js` | `PT_GUIDE_TEXT`: 143 lines by moment, by land (rifts 0 to 7), by stop; the notebook's plain notes. A line's place is its number in the save: add at the end |
| `25e1-pt-guide-sheet.js` | `PT_GUIDE_ART`: the lamp (light and star, 80 KB) and the figure: a painted stand-in (128 KB) until `PT_FOLK.guideSheet()` (480 KB) takes its place |
| `25e2-pt-guide-voice.js` | `PT_GUIDE_VOICE`: when she speaks (pure): one in 45 s at most, 120 s on "fewer"; `st.pt.g` |
| `25e3-pt-guide-fly.js` | `PT_GUIDE`: the flight, the drawing, the caption (`#ptSay`), a stage's signals (`bind`), the town |

* She is a light, not a thing of the fight: 20b makes `TG = PT_GUIDE.bind({...})` once a stage, steps it with the clock and draws it right after the sparks (`PF('parts')`): over the bodies, under the warnings laid over, numbers, HUD. At most 7 `drawImage` a frame, 2 with lowFx; no layer of her own.
* In town `PT_LIFE` hands her in as one depth entity (`PT_GUIDE.town()`), and `PT_DAY.light` keeps the big figure out of the actors; portraits and scenes keep the fine model.
* **The residents' own small figure** (`PT_FOLK.guideSheet()`, 25c9) is asked for only in town, once she has a moment (it needs the art kit and a few frames' work), never in a stage. It then serves everywhere for the session.
* `PT_GUIDE.hide(s)`, `whirl()`, `circle(x, y)`, `lead(x, y, how far, s)` for whoever stages something in the field.
* While `PT_LIFE.home()` is false there is no light; once `PT_STORY.here()` is false the notebook's notes stand in the same caption, and the Settings row is named after it.
* Tests: `node tests/_pt-guide.js`; `slot-art.sh node tests/_pt-guide-sheet.js` (her, enlarged); `slot-side.sh node tests/_pt-guide-game.js`.

## How the hero goes through the town (v739, `31y2` GAIT, `stroll`, `goTown`)
What was wrong (v738), so that it does not come back: the legs took a fixed 1.78 units a stride, so the town's speed (230 px/s = 4.0 of her units) made 2.3 strides a second and a dash 5.2; trunk and arms swung to the middle of a stand, not to the leg's reach, a quarter of a stride out of step, and went through springs that lagged (by reckoning) up to 75 degrees behind the feet; the foot rolled about the ankle, so the ball slid (7 % of a stride) and sank under the ground; the forward leg locked; the body was turned 24 degrees off the way and, up and across, the legs pointed up to 23 degrees off the way on the screen; at a stop the legs froze for 0.17 s in mid stride, then slid together.
* `HERO_MOVES.stroll(T, x, y, t, U)` turns the town's pixels into her own space for EVERY job (she is seen from 24 degrees, the town is flat: across is steeper in her space). It keeps the length of the way; `pace` (up to 1.25 straight up or down) is the Assassin's alone.
* `GAIT.at(v, run)`: faster = a longer flight, never longer legs. 1.6 strides a second at a run, 2.1 at a dash, 0.5 to 1.6 at a walk; walk below 1.3 units a second, run above 3.
* A standing foot is nailed by its ball to the ground gone by (`FT`), whatever the gait says; too far off, it takes a quick small step. At a stop the foot in the air comes down, then the other is brought up.
* The gait goes over the pose AFTER the springs: never put a cyclic motion through a spring.
* Straight up and down a foot still moves over the picture of the ground (her 24 degrees against the town's flat ground): that is the camera's, not the gait's.
* The fight's run is untouched (bit for bit, `mode: 'fight'`).
* Tests: `node tests/hero-gait.js` (numbers on the bones; give it an old src/js to compare), `tests/hero-gait.sh out.png 'a:{"rows":[[0,230],[90,230]]}'` (studio strips and films), `slot-side.sh node tests/hero-gait-town.js` (the real town on a clock of our own).

