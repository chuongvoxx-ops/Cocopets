# Pocket Town (v720): the contract between its makers

The user, 2026-12-31: "I need you to remake pocket town next, it's a big job." His kit (map, atlas PDFs, JSON, eleven paintings, the brief) is in `/mnt/user-data/uploads/` (list at the end): REFERENCE ONLY, never in the repo or the bundle. The town stays the game's main screen, one place, no loading: the core 24a, its camera (oblique: screen y = y - z), its save and its HUD (23d) stay.

**Never**: words of the private story (Tilly's true nature, Thylith, the Unbinder) in ids, file names, logs or anything a player can read before the twelfth seal. No new currency, no changed price, rate or balance. No Feed, Play, shower, hunger. Rates never written in summon screens. Old saves lose nothing.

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
