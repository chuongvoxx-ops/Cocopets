# Rift 8, The Hollow Moon, in HD: the contract between its makers
The user, 2027-01-01: "remake the rift with high level of graphical details that surpass rift 6 and 7. 3 new mini bosses." And, of Vellum: "The new boss looks awesome, I expect this level of details from now on with all the bosses and animas".
Rules: docs/HD-RIFTS.md. Maps, positions, collisions, areas of the warnings, timings, numbers, texts and saves stay; only pictures, models, animation and effects are new. The three mini bosses are new creatures with moves of their own (their health and blows as the old ones'). The present art and its design: 20zh*-20zm*, 20zzk3d2 (the areas), 20zzk3j (the rides). Textbook of the newest standard: Rift 7 (401*-409*): 407a, 4070 (Vellum: bodies and skins), 409a-c (guards), 405* (brood), 401*-403* (land). Read the user's Rift 8 notes in docs/NOTES.md (v142, v143, v621 FX) first: what he had removed stays removed.
## The lands: told apart at a glance, floors calmer and darker than creatures
- `mare` stages 0-2, the Mare of Ash: charcoal and ash-blue regolith, cold white light from one side, long hard shadows, crater bowls with glassy black melt, obelisks half buried, ridges broken and OPAQUE (his note), Gaia rising large behind the rim, dust that hangs because nothing pulls it down. Accent: pale gold.
- `shafts` stages 3-5, the Moonstone Deep: a hollow of teal-black rock lined with moonstone (inner blue-white sheen that moves with the camera), brass weights and orrery rings of the old engine, silver tide far below. Accent: aquamarine and brass.
- `innertide` stages 6-9, the Moon Castle: white marble inlaid with lapis, jade and carnelian flowers, gold domes, pierced screens throwing patterned light, night gardens, lotus pools under a black sun with a thin corona. NO panorama in the pools (his note, v143). Accent: gold and deep rose.
Sky layer order: Gaia never shows through rock (v621 FX 3); the corona right after the sun, behind everything (8).
## The bosses keep who they are; body, skin, light, motion and effects new, to Vellum's standard
1. Regolith, the Moon Titan (`tsukimochi`, 20zk, 20zka): a mountain of moon rock over a molten silver heart. Half his old size stays (v621 FX 9). Needs: plates of real broken stone with crater glass, dust falling from every joint, a carved ancient face, light in the cracks that beats.
2. The Selenarch, the Weighing Engine (`selenarch`, 20zl): a scale that became a judge. Needs: engraved brass and moonstone, turning escapements, chains with weight, a lens that is an eye.
3. Ylth-Mora, the Hollow Heart (`ylthmora`, 20zm): the sea that lived inside the moon. Needs: a pearl-and-nacre bell with living light within, arms of black water and silver; never pink, never fleshy tubes.
## Three new mini bosses
- Mare: **Orrok, the Crater Hound**: a gaunt, long-legged hunting beast of black basalt in cracked white moon shell, a mane of floating moonstones, eyes of eclipse gold. Dives into the ash and hunts beneath it as a moving ridge; crater pounce; a howl that lifts the boulders and drops them.
- Shafts: **Nacreth, the Lodestone Ray**: a great ray of faceted dark crystal and nacre that swims in the air, a chain tail with a brass plumb weight. Banking glide that drags the ground's stones after it; the plumb swings as a pendulum; a pull, then a burst.
- Castle: **Mayurath, the Eclipse Peacock**: a tall bird of marble and gold with inlaid flowers for plumage; the fan of its tail opens like a pierced window, a small black sun in every eye of it. Fan opens: rays through chosen gaps; a dance of feather blades that stand in the floor and return; the court goes dark but for the fan.
| Part | Files | Range |
|---|---|---|
| Kit, ground, sky, bridges, undersides (`MOON8`) | 410*, 411* | moonworld 6450-6489 |
| Props, breakables, traps, geodes | 412* | moonprops 6490-6549 |
| Trials (Weighing, Tide Run, Siege), gates, rides | 413* | moonmech 6550-6589 |
| Brood (mooncalf, craterwisp, dustwraith, tideling, eclipsemoth, marblesentry, umbral, moonbuns) | 414* | moonmons 6590-6639 |
| Boss 1 Regolith | 415* | moonboss1 6640-6679 |
| Boss 2 Selenarch | 416* | moonboss2 6680-6719 |
| Boss 3 Ylth-Mora | 417* | moonboss3 6720-6759 |
| The three guards | 418* | moonguard1..3 6760-6849, thirty each |
`AF_ART` cap goes to `id < 6850`. Warnings: LEVI_WARN's soft red areas, no outline. Forbidden shapes: smooth round-ended pillars, pink fleshy tubes. Budgets, from the first version on: a boss at most 150k triangles in the fight (Rift 7's last boss had 321k and had to be made again), at most 140 MB a stage at DPR 3, 2 GPU waits a frame aimed, 4 at worst (`tests/_v651-stack.js`). Off switch per part, the old art behind it.

## The brood (414a, 414b; materials 6590-6601)
`414a-moon-mons-models.js` (`MOON_MONS_GL`): ten bodies, posed by (action, how far into it): calf, wisp, wraith, tide, moth, sentry, shade, herald, bun, seal. One moon in five matters: dust, cratered shell whose bowls hold liquid silver, moonstone, black melt, and in the castle marble inlaid with lapis, jade, carnelian.
Coats by land: 0 pale shell on dark ash; 1 pearl shell, slate hide, aquamarine, brass; 2 the night side (indigo shell, bronze hide, gold in the craters) so that they stand out on marble. Leaders: black melt, embers, a crest.
`414b-moon-mons-play.js` (`MOON_MONS`): the play: actions read from the rules' clocks, warnings (LEVI_WARN), tide pools, what a blow leaves, the fallen. It hangs on `MOON8.use('mons', ...)` with `early: 1` (its pictures before the land's), cap 14 MB (7 with fewer effects). `window.__MM8_OFF = 1`: the old brood.
- `MOON_MONS.put(c, id, act, u, dir, x, y, T, r, alpha, lead)` draws one body for whoever needs it; `.fx(name, x, y, z, s, turn)` one of its effects (slam, erupt, crater, flare, stoneb, marbleb, splash, snuff ...).
- It paints EVERY `warn` area of the rift without a painter of its own and every enemy `stall`: whoever has a painter sets `z.drawn` to a function.
- The seal crystal (Tide Run) is drawn here unless `MOON_MECH.seal` is set. The gravity geodes are 412's; while the brood is on, 20zi5's burst of light at their implosion sleeps.
- What lies on the floor is painted from right above (the rules' areas are true circles on the screen) and may be turned.
- The rings, sparks and clouds the old AIs ask for are held back (`hush`); their shakes, blows and MOON.onLand stay.
Test: `tests/_moonhd-mons.js 0 4 6 7 2 7c`.
Measured (software GL, DPR 1.5, res 56): warmed 382 pictures 9.1 MB on stage 0, 560 pictures 11.0 MB on stage 7, effects 1.2 MB; siege 9.7 MB; forty at once: no picture made in play but leaders (warmed since).

## Props, traps, trials, gates, crossings (412*, 413*): what is where
| File | What |
|---|---|
| 412a1 `MOONP_KIT` | materials 6490-6507 (rock with pits and dust, tooled basalt, moonstone, cut crystal, chased metal, marble, `INLAY`: five patterns of stones set flush, needles, petals, water, glass) and shapes: `crag` (rock with real craters), `monolith` (a dressed stone, its corners broken), `archWall`, `cusps`, `jali` (a pierced screen, three nets), `onion`, `lotus`, `cluster`, `sign` (eight signs of the first people), `gear`, `chain`; `castle` (412a2): `kiosk`, `niche`, `lampOf`, `panel`, `flower`, `bloomOf`. A mesh of 413 uses the same range: `moonmech` 6550-6589 is free |
| 412a2, 412a3 | models: `MOONP_DEF` (15 props, 5 of loot, `grandring`: the one in the middle of a Gravity Orrery, found by the circle of rings round it), `MOONP_SMALL`, `MOONP_EDGE`, `MOONP_REM` |
| 412a4 `MOON_PROPS_HD` | in the game, as 403a4: a picture a kind made once behind the loading screen; `lightOf(h)` gives a tall thing the land's light a little higher, so that its shadow ends in a picture of sane breadth |
| 412b `MOON_TRAPS_HD` | floor machines, the room's laser (a crack of moonlight between two crescent stands), gravity geodes (`m.hdDraw`; its fall into a black point) |
| 413s `MOON_MECH` | three gates in two sizes with a view behind them, the seal, the three trials (takes `MOON_PROPS.stage` over), the halls' standing pieces (`boulder`, `hallring`, `heartlamp`: ask `MOON_MECH.pic(c, name, v, x, y, T)`) |
| 413t `MOON_CROSS_KIT`, 413u `MOON_CROSS` | the thirteen crossings: models, and what the game asks through STORM_ISLES_GL's XR registry; the old ones of 20zzk3j stay behind |
Off: `__MOONPHD`, `__MOONTHD`, `__MOONMHD`, `__MOONRHD` = 0. Tests (through slot-side.sh): `_moonhd-props.js 0 4 7 8`, `_moonhd-trials.js 1 3 6`, `_moonhd-rides.js <0|4|7|8> [kind ...]`.
