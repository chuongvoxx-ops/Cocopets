# The Ancient Forest's challenges: the contract
The user, 2027-01-01: "We also need to put in challenges and puzzle pieces in ancient forest, clearing each one will give you crystals. The puzzles pieces we can reuse from the rifts, they're spread all over the map. They're glowing relics/statues on the field (glowing on the map), when approached, player can manually activate it to start the challenge/puzzles. Their rewards are materials, gears and mainly crystals (the main currency in the game), each of these challenges will get harder than the last. 10 star catching mini game (from rift 2). 10 protect the crystal where 100 enemies will keep swarming at you. 10 dodge ball where you have to dodge and bait the balls into smashing into each other. 10 rolling challenges where you have to roll to defeat enemies. 50 different treasure chests all around ancient forest, all protect by a mob of monsters. Chest containing crystals and weapons/armours, food etc, all random. They don't respawn when opened. 10 different riddles challenges where each you have to answer 3 questions, answer wrong and you have to defeat 30 enemies. Each of these challenges/mini game will give you between 300 to 1000 crystals."
Decided (told to him): the crystals of a challenge are paid once, the first time it is cleared: 300 for a kind's first, rising to 1,000 for its tenth (300, 380, 460, 540, 620, 700, 780, 860, 930, 1000), with materials or gear beside; afterwards it can be played again for fun without a reward. Chests: random crystals and one or two things (weapon, armour, food, material, headgear/accessory), from the game's own loot tables; opened once for ever.
| Part | Files | Branch, worktree |
|---|---|---|
| A: places, activation, map marks, saves, rewards, the four fighting games | 30t1..30t6 | `trials`, /home/claude/wt-trials |
| B: the relics' and chests' models and light, the chests (guards, loot, opening), the riddles (page, questions, the 30 foes) | 30t7..30t9, materials `foresttrial` 6330-6389 | `relics`, /home/claude/wt-relics |
Interface (A lands it first, in `/tmp/w-trials/INTERFACE.md` and here): `AF_TRIALS.places` (id, kind, n 1..10, x, y, level, sector), `.state(id)`, `.near()`, `.start(id)`, `.end(id, won)`, `.pay(id)`; B's `AF_RELIC.draw(c, place, state, near, t)` (field), `.icon(kind, state)` (map), `AF_CHEST`, `AF_RIDDLE.open(n, done)`.

## The interface (part A, landed first; part B builds against it)
Files: `30t1-forest-trials-data.js` the places (generated: `node tools/forest/trials-make.js [--check] [--table]`), `30t2-forest-trials.js` `AF_TRIALS` (places, state, save, rewards, the registries),
`30t3` the stage part (AF module `trials`: offers, the arena, the run, the reward's flight), `30t4` the foes, `30t5` / `30t6` the four games and their art. B's: `30t7..30t9`. B needs no AF module and no line in 30b, 30k, 30j: it registers with AF_TRIALS at load.
Measures: tiles (x east, y south), heights in metres, seconds of stage time (`X.g.t`). `X` and `made` are what every forest module gets (docs/FOREST.md 5.2, C1).

**Places.** `AF_TRIALS.places`: 100 of
`{ id: 'star3', kind: 'star' | 'ward' | 'dodge' | 'roll' | 'riddle' | 'chest', n (1..10; chests 1..50), level (danger 1..10; = n, a chest's ceil(n / 5)), x, y (the foot of the relic, the middle of its ground), z (m), d (district 1..12), sector, r (radius of its free, flat ground), name: 'Falling Stars III' }`
`AF_TRIALS.place(id)`, `.of(kind)` the list by step, `.KINDS[kind]` `{ name, verb, col, glow, icon, count, how }`, `.ORDER` the kinds, `.CRYSTALS` the ten sums, `.count(kind)` -> `{ done, all }`.

**State.** `AF_TRIALS.state(id)` -> `'dark'` (its land has not been visited: on no map) | `'unknown'` (land known, the place not yet seen: a soft unknown glow on the maps) | `'known'` | `'run'` (its game is on now) | `'done'` (cleared, or a chest opened).
`AF_TRIALS.near()` -> the nearest place within 14 tiles or null; `.live` -> the stage part or null (no forest running).
`AF_TRIALS.start(id)` -> bool (what the button does); `AF_TRIALS.end(id, won, why)`; `AF_TRIALS.pay(id)` -> `{ ok, first, crystals, lines: [{ icon, text, n }] }`: once for ever, atomic with the mark in the save (AF.tx), written at once; `ok: false` the second time. The stage part calls it on a win; B never does.

**Drawing (B gives, all optional; a plain stand-in is drawn while absent or false is returned).** `q = { X, sx, sy (screen px of the place's foot), T (px a tile), near (0..1 how near the pet, eased), k (0 at rest .. 1 its game on: a relic sinks to its plinth / wakes), won (s since it was cleared this visit, else -1), low, calm }`
- `AF_RELIC.draw(c, place, state, near, t, q)` -> true: the standing thing, sorted by its foot with everything else. Kinds: the five and `chest`.
- `AF_RELIC.ground(c, place, state, near, t, q)` -> true: its light on the ground, under everything.
- `AF_RELIC.icon(kind, state)` -> `fn(c, x, y, r)` or null: its mark on both maps (r: half its size in px, 4 on the small map, 7..11 on the large). Called for state `unknown` (one soft glow, no kind told), `known`, `run`, `done` (dimmed; A lays the tick over it).
- `AF_RELIC.want(places)`: the places within two screens, five times a second: ask for your pictures here (AF_PK.pic / AF_ART.bake); let them go by the kit's own rule.

**A game** (the four of A, B's `riddle` and `chest` alike): `AF_TRIALS.game(kind, make, o)` at load.
`make(T)` runs when the button is pressed and returns `G`: `{ update(dt), ground(c) (under things), ents() -> [[y, { draw(c) }], …], over(c) (in the world, over things), hud(c) (screen), goal() -> the line of text, tap(x, y), key(k, on), stop(won) (let go of everything) }`, all optional.
`T`: `{ X, made, P (the place), n (1..10), level, x, y, r, t (s since the start), low, calm, dice (AF.dice, a new throw each try), first (not yet cleared), win(), lose(why), say(title, sub, col), text(x, y, s, col, size), spot(r0, r1, petGap) -> { x, y } free ground in the arena, foe(sp, x, y, o) -> a body, foes() -> the living ones, clear(), tough (hp and damage by the step) }`.
`o`: `{ arena: true (the circle of light, wild beasts kept out, leaving = given up, knock-out = lost and tried again; false: none of these), can(place) -> true | { ready, label, note } (the button; asked each frame in reach), reach (tiles, 1.7), part(X, made, S) -> a module object (start update slow ents drawGround drawOver tap key destroy) that lives for the whole visit }`. For a chest: `arena: false`, its guards live in `part`, `can` says when it may be opened.
Exactly one game runs at a time. `T.win()` pays, shows and ends; `T.lose()` ends and leaves the relic ready to try again.

**Foes** (30t4), for the 30 of a wrong answer, a chest's guards and the hundred: `AF_TRIALS.pack(X, made, { n (step), hp, dmg (more factors) })` -> `{ add(sp, x, y, o) -> body, list(), alive(), clear(quiet), scale }`; `T.foe` uses the run's own.
`sp`: an index 0..6 or name of AF_DATA.species, or `'land'` (a kind of the district). `o`: `{ role: 'hunt' (goes for the pet with its species' own moves, the forest's crowd rule holds) | 'post' (stands at home until the pet is within `wake` tiles or it is hit; then its whole pack) | 'own' (its brain is `ai(m, dt)`), hp, dmg, spd, size (factors), leader: true, wake: 6, on(m) (it has fallen) }`.
They are engine bodies (`m.trial`), hit and hurt as every monster, drawn by 30f3, scaled to the party's level as the packs are; they pay no experience, coins or parts (a game can be played again for nothing). They are gone when the run ends or the visit does.

**Rewards of a chest**: `AF_CHEST.loot(place, dice)` -> `{ crystals, list }` with list items `{ coins } | { mat: 'iron' | …, n } (the smith's) | { item: 'af_…', n } (the forest's bag) | { food: key, n } | { gem: key, n } | { stones: n } | { acc: a piece of rollAccessory (ring place = armour, necklace = headgear, bracelet) } | { weapon: wepNew(…) }`. `AF_TRIALS.pay` banks them through the game's own bankers in one step with the mark.

**Riddles**: `AF_RIDDLE.open(n, done)` opens the page, `done(true | false)`; its game is `AF_TRIALS.game('riddle', …)` in B's file: right three times `T.win()`, a wrong answer: thirty `T.foe('land', …, { role: 'hunt' })`, all down = `T.win()`.

**Events**: `af:trial:start`, `af:trial:end { id, kind, n, won, why, first }`, `af:trial:pay { id, crystals, lines }`.
**Tests**: `made.trials` in the stage has `run` (the running `{ T, G, P }` or null), `begin(id)`, `quit()`; `window.__AF_TRIALS = { free: 1 }` lets a relic be started beside roused beasts.

## The places
[kind, step, x, y, height (m), district, radius of its free ground]: `src/js/30t1-forest-trials-data.js`; `node tools/forest/trials-make.js --table` prints more of each.

## How part A is built (30t1..30t6)
- **Places.** `trials-make.js` measures every tile's free round (walk rule, no overlap walk, no more than 2 m of height, clear of camps, arenas, devices, landings, traps, seams, finds, patches, gates), then lays the games
  (a kind's step has its district: `STEPS`; district 1 the first, 12 the tenth), then the fifty chests off the roads. After any change of the ground, traps, seams or finds: run it, then `node tests/_forest-trials.js`.
- **Shared edits.** 30b `ORDER` ('trials' before 'pop': its `idle` and `onKill` answer for the challenges' beasts and hand the rest on), 30k `CAM_ORDER`, 30f (`quiet(z)` the wild ones slip away from a round and keep off;
  `guest / unguest` a beast that is nobody's slot; `canAct`; the pool counts them), 30f2 `pre` (`m.af.brain` moves a body instead of its kind's own moves), 30j (marks on both maps, the count of each kind on the page).
- **Beasts of a challenge**: `m.af = { kind: 'mon', trial: pack, role }`. Those that hunt are in the population's list (its crowd rule and its warnings hold for them); those moved by a game are not.
- **The run** wraps `g.koHook` (the camp's) and puts it back; only the last one down loses, or anyone where only steps and the roll are allowed (`T.lock`: the engine's own `g.trialLock`, `g.rollOnly`, `g.dodgeK`).
- **Difficulty** is in one table a game at the head of each (30t5 `STAR WARD DODGE ROLL`), the beasts' in 30t4 `TOUGH`. `node tests/_forest-trials.js` plays 1, 5, 10 of each to a win and to a loss (`PLAY=all`: every step).
- **Look**: `node tests/_forest-trials-view.js <dir> "ward5:4,20,w"` (through slot-art.sh) plays a place with a bot and photographs it on its real ground, without the game; `tests/_forest-trials-game.js` is the game itself.
- **Pictures** (30t6) are the props' own materials: no new program. A relic's game asks for its art within 14 tiles (`warm`), the kit lets it go after 20 s unseen.

## Part B as made: relics, chests, riddles
| File | What |
|---|---|
| `30t7-forest-relics.js` (`AF_RELIC`, materials 6330-6348) | the five statues, the four chests, their light, the map marks, the owl's face on the page |
| `30t8-forest-chests.js` (`AF_CHEST`) | which design stands where, the guards (12 to 30, one leader), the seal, loot, the opening |
| `30t9-forest-riddles.js` (`AF_RIDDLE`) | 96 questions in three bands, the choice of three, the page, the game with its thirty beasts |

- A statue is CARVED: a field of distances (blocks, eggs, limbs, spirals joined softly, cut away) becomes one skin by surface nets (`sculpt()`); the field also tells the stone where it is hollow and where worn. Lines are ribbons laid on that skin (`ribbon`, `sign`, `creep`). One figure takes 0.3 to 0.9 s of work and is made in slices (`tick(3)` a frame, from the chests' `part`), never in one go; a picture is only asked for once its figure is carved.
- Light is a second picture of the same model holding nothing but light, laid over with 'lighter' (`f0.x` = 1, light `BLACK`). States are only how strong it is; cleared has one in calm gold.
- The land (0 shore, 1 jungle, 2 highland) is a number in the stone's material and other plants at the foot (`foot`).
- The opened chest stays open and empty. Its guards come when the pet is within 21 tiles and go at 32; one that fell stays down for the visit.
- Quick look without a browser is worth having: a mesh drawn with a z-buffer in node takes seconds.
- Tests: `node tests/_forest-riddles.js` (questions, facts, loot, pay); `tests/_forest-riddle-page.js` (the page at four sizes); `tests/_forest-relics-sheet.js` (studio); `tests/_forest-relics-play.js` (the real stage).
- **Where the button stands (the user's change of job is above SWITCH since v723).** The forest's interact button is over JUMP now, round, in the engine's own glass (`SLEEK.btn`, slot `afi`); JUMP itself turns into TRAVERSE, so both can be there. `AF_HUD.place` keeps clear of every button and its word, the job's too; on a low screen it stands beside JUMP.
- **A stage starts while the engine is still being made** (20b calls `AF.game.create` before `Tz`, `SK` exist): a module's `start()` must not ask X for the view. `tests/_forest-pop-lib.js` throws there as the game does (`E.early`).
- **Meshes are carved ahead in slices** (`AF_RELIC.tick(2)`; generators to the bottom: `ribbon`, `sign`, `creep`, `lay`, `foot`, `hoard`): a longer piece without a `yield` is a stumble in play.
- A picture of the page while the canvas is not drawn anew shows the film's lens piled up on itself (orange and turquoise): draw while photographing.
