# The human's jobs: Assassin, Dancer, Sage: the contract between their makers
The user, 2027-01-01: "Put dancer job and models in the game", then the whole Sage pack. His files are in `/mnt/user-data/uploads/` (names below): the models, numbers, texts and move sheets there are HIS WORD; the GLBs are used as made (packed smaller, never re-sculpted). Of all of it only the packed models, the portraits (webp) and the data go into the repo; blends, sheets, PDFs never.
| Pack | Read |
|---|---|
| Dancer | 16c394ba-Claude_Dancer_Import.md, e6e0eb72-Dancer_Move_Notes.md, 957d399f-Dancer_Abilities.json, 52066c9b-Dancer_Manifest.json; pictures 8a827bac (concept), 98e80967 (line-up), a18c8c87 (portraits), cfdb5585 (the 20 moves: a row a rank, 2 skills + 2 ultimates), heroes/rears b79afbbb e020583c 8e2631a7 50ad4d9a 48ff7771 69e03ea2 9deb8fb4 3580a59a f5822515 633e3a79; models `*Dancer_{Girl,Boy}_A{1,3,5}_*{_Lite,}.glb` |
| Sage | 7593644e-Cocopets_Sage_Claude_Prompt.md, f1371186-README.md, 1fd36cae-Sage.json, 5f3e3d17-SageCast.mjs + 998c652d-SageCast.test.mjs, da3c58b9-Sage_Guide.pdf; pictures 06910a9b (models), db372ec2 3c7e9220 4ae04d6d (costumes I, III, V), ecb01342 ed27a9a7 fab6b7e8 323f3999 035c153b (moves of ranks 1 to 5: top two skills, bottom two ultimates), renders 93c7b574 6b57102e 1c328aa0 1dc4a0f8 b9463654 ad36f7e6, rears 5c0841a2 4608026f aefc474c f9c9fe72 235a2346 093704fc; models `*Sage_{Female,Male}_A{1,3,5}_*{_Lite,}.glb` |
| All jobs | 6a2c04e5-Cocopets_Human_Jobs_Claude_Prompt.md, ed3006ed-Human_Jobs.json (unlocks: Dancer = first clear of Rift 3, Sage = of Rift 5; counted back for old saves), 2b2ead01 Partner Strike, 9e977efb Encore |

What stands in the game wins over a file where they differ (the party's rules, MP costs instead of a "gauge", the Limit, saves, prices of a rank): 31y3 is the place to learn it. The Assassin stays free from the start and stays as she is, to the last number.

## Files, ranges, branches
| Part | Files | Range | Branch, worktree |
|---|---|---|---|
| The job system: which job, its rank, moves, looks, unlock, page, saves; the party's effects (below); passives | 31y1..31y8 (edits, small), new 31yj* | herojob 6180-6189 | `jobs`, /home/claude/wt-jobs |
| Dancer: packed bodies, clips, four rings, normal chain, 20 moves, their pictures | 31yk*, assets/hero/dancer* | dancerfx 6190-6259 | `dancer`, /home/claude/wt-dancer |
| Sage: packed bodies, clips, the Pearl Lens, normal chain, 20 moves, their pictures | 31yl*, assets/hero/sage* | sagefx 6260-6329 | `sage`, /home/claude/wt-sage |
Bodies: Lite models in play; each look and avatar is one file beside the page fetched when worn (as assets/hero/b1.js), aim under 1.3 MB each; Full models only for the big picture in the menu, as a still webp made from them, or not at all. Only the worn body is in memory. The skinned draw takes 48 bones at most: bones without a point go, small ones are joined.

## THE INTERFACE (branch `jobs`; what lands is what stands here)
Words. `el` is the game's own element word: `'fire'`, `'frost'` (Ice), `'spark'` (Thunder), `'shadow'` (Dark). `e8` is the family word: `'fire' 'ice' 'thunder' 'dark'` (`e8Of(el)`), used for colours and pictures. **P** (one second of normal attacks) is `ctx.P(base)` = `K * base / IV` of 31y4 = 6.667 base; `base` is what the stage hands to every move. **W** = 0.9 tile. Lengths are tiles, times are seconds of `g.t`, the clock all her blows already use (a pause stops it).

### 1. Registering (at load, last line of your data file: 31yk0 / 31yl0)
```js
if (typeof HERO_JOBS !== 'undefined' && HERO_JOBS) HERO_JOBS.add('dancer', {
  name: 'Dancer', role: 'Fire and tempo', el: 'fire', els: ['fire'],          // els: e8 words, the dots on her card
  col: { main: '#FF8A3C', pale: '#FFE9B8', deep: '#A3201E', ink: '#2A0A0C', ui: ['#E8B84A', '#C5303A', '#1E9C93'] },   // main pale deep ink: her light in the shared films; ui: three colours of her pages
  weapon: { fam: 'an', word: 'Anklets', line: 'Four floating anklets' },      // fam: 'an' anklets, 'sa' satellites (03c WEP_FAM)
  unlock: { rift: 3 },                                                        // the number; its seal is the clear
  looks: { a1: { name: 'Festival Dancer', r: 1 }, a3: { name: 'Flame Weaver', r: 3 }, a5: { name: 'Phoenix Waltz', r: 5 } },
  bonus: null,                                                                // like 31y3 JOBS.assassin ({ hp, dr, spd, as, cd } of six numbers each) or null: none
  passive: { id: 'spiral', name: 'Phoenix Spiral', short: '...', desc: '...', mods: { dive: 1.25 } },   // or null
  normal: { key: 'hd_rings', name: '...', glyph: '...', desc: '...', presses: 8, iv: 0.30 },
  note: '8 taps, 8 hits',                                                     // her page's words on the normal
  moves: { hd_silk: ['strong', 1, 'Silk Reel', 'orb', 14, 7, 'words', 'fire'], ... },   // [slot 'strong' | 'ult', rank, name, glyph, MP, cooldown, words, el]
  start: ['hd_silk', 'hd_quick', 'hd_tides'],
  body, make, fight, pics });
```
Keys: Dancer `hd_...`, Sage `hs_...` (`/^h[a-z]?_[a-z0-9]{2,14}$/`; never `s_`: the pets own it). Glyphs: a name of `GLYPHS`; more with `GLYPHS.my_name = [...]`.
A move's cooldown is lowered by the rank's `cd` only; MP: 14 or 18, ultimate 65 / 20 s.

### 2. The body and the pictures
```js
body: { key(look, boy) -> 'dg1',           // your own word for one of six bodies
  has(k), load(k) -> Promise<bool>,        // is it here / fetch it. HERO_JOBS.file('dancer-g1', () => !!(window.HERO_DANCER && window.HERO_DANCER.g1)) fetches assets/hero/dancer-g1.js (hero/... beside the page)
  make(all) -> bool, made(), wear(k) -> k worn now, worn, drop(),   // make: in steps (all: at once); wear: lets the last one go; drop: everything let go (another job is worn): made() is false after it
  LIGHT, own: ['dancer'], ranges: ['dancerfx'] },                   // for AF_ART.hold: what you made and which programs you need
make() -> her                              // the poser, below
pics(look, boy) -> { face: 'data:...webp or url', full: 'url of the big picture' }   // HERO_JOBS.dir() is 'hero/' or 'assets/hero/'
```
Order: `load(key)` -> `wear(key)` (which one is wanted) -> `make` (called again and again until `made()`) -> `wear(key)` again and again until `worn === key` (a slice a call if you like; 60 s at most, then the job is left out). All of it happens in HERO.ready(), behind the loading pictures, never in a fight.
The poser (as HERO_MOVES.make): `{ A: { at: { head: [x,y,z] } }, step(I, dt), items(o), reset(), get/set yaw, spd }`. `items(o)` gives the list for `AF_ART.live` (body, what floats round it; `o.bare`: town, `o.trail === false`: a still). Space: 1 unit = 1 tile at play, x the way she faces, y her right, z up, feet at 0, world yaw worked into the bones; about 1.7 high (she is drawn at 1.06 h of a pet's h).
`I` is 31y2's, unchanged: `{ t, yaw, mode: 'fight' | 'calm', move: [dx, dy], z, vz, act, u, roll, whirl, hurt, dead, dive, smash, land, slam, glad, sleep, talk, rim, still }`. `act` / `u` (0..1 of it): your own acts (set by `ctx.act(name, secs)`) and these of the shared films, which every poser must answer somehow (never throw at one it does not know):
`sl1` `sl2` (the two slides), `ps` (Partner Strike: she drops in, blows at u 0.31, 0.60, 0.95), `out` (leaps out of the picture), `en` (Encore, 2.5 s: blows at 0.32 0.62 0.92 1.24 2.00 s), `l1` `l2` `l3` (the Limit, 1.8 / 2.4 / 3.0 s: gather, float over them, strike down at the end; `z` is given).

### 3. The fight: `fight(ctx)` -> your moves
Made once a stage (a new floor is a new stage), beside the shared part of 31y4, which keeps the Encore, the Partner Strike, the Limit, the dive's follow-ups, her drawing, the switch.
```js
return {
  normal(A, base, T) -> total,        // one press; g.normalT is already T (iv over all speeds): set it if this press is longer
  strong(key, A, base), ult(key, A, base),
  can(slot, key, A) -> '' | 'words',  // before MP is spent: words = refused, shown over her, nothing is paid
  update(dt),                         // every frame, also while a pet is played (dt of the fight; ctx.on() tells who)
  under(c, T, t), over(c, Q, T, t),   // the floor under those who fight; the air over them. Q is the stage's light pass (Q.glow Q.star Q.ring Q.beam) and may be null
  kinds: { name(c, Q, f, u, T) },     // your own pictures for ctx.fx({ k: 'name', x, y, life, wait, ... }); u 0..1 of its life; `floor: 1` in the fx draws it under (Q null)
  lock(), busy(),                     // she is carried by a move (stick waits) / no new normal yet. Optional
  off(why), on(),                     // she leaves the field or takes the job off: 'switch' | 'job' | 'end'; on: she puts it on (part 5). What hangs on her goes; what is laid in the place stays (it runs on in update/under/over)
  get live(),                         // something of yours is still to be drawn or run
  veil, sky(c, W, H), night,          // optional, as 31y4's: your own dark behind those who fight
  pose(I)                             // optional: change I before the poser takes it
}
```
`A` = `{ t: the foe aimed at or null, x, y, a }`. `ctx`:
| | |
|---|---|
| `H S me g her K IV P(base) W` | the stage's hooks (20b, beside HERO_DUN.create), the shared state, she, the stage, the poser |
| `on() low() calm() live(m)` | is she played, in this job; few effects; reduced motion; a foe that can be struck |
| `hit(m, dmg, o)` | one blow. `o`: `{ el, src, kb, freeze, stun, noText, plain, wsec }`; el default her normal's. **src**: none = a normal's first hit on its main foe (earns MP; the normal buffs and tokens hear it), `'normal2'` its other hits, `'strong'`, `'ult'` |
| `strike(list, dmg, o)` | one blow on each: texts, reactions and flashes kept few, `o.last` the closing one |
| `inside(x, y, R)` `lane(x, y, a, len, wide)` `cone(x, y, a, R, half)` | who stands there: living, in sight, nearest first, 30 at most (`.slice(0, 8)` for the Sage) |
| `near(x, y, R, except)` `pick(A, R)` `thick(A, t, R)` | nearest foe; the aimed one within R; the thick of them `{x, y}` |
| `to(m) face(a) act(name, secs)` | her aim, her turn, her film |
| `later(s, f)` `field(s, f)` `lasting(s, f)` | on g.t. later: hers, gone when she begins another move or leaves. field: goes on through her next moves, gone when she leaves. **lasting**: goes on through a switch (auras, pools, delayed blows) |
| `begin(busy)` | start of a move: cuts what `later` still held, returns its number; `busy` seconds without a normal |
| `step(n)` | which press of a chain of n this is (0..n-1); starts again when the last is 0.6 s past |
| `finisher({ x, y, m })` | call it with the chain's last blow: the one second of the Dancer, the finisher token |
| `glide(dx, dy, s)` `free(x, y)` `sight(x0, y0, x1, y1)` `brk(x, y, r, a)` `brkAll(x, y, r)` | carries her, scenery stops her; may stand there; seen from there; pots and props |
| `fx(o)` | a picture. Shared kinds that take any colour or element: `ele` `{ e: e8, x, y, r }`, `wave` `{ r, col, col2 }`, `crack`, `rubble`, `spark`, `skim`, `dome`; and your `kinds`. `keep: 1`: it stays when she leaves (for what `lasting` lays) |
| `motes(x, y, n, v, o)` | small lights in her colours (the Assassin's feathers) |
| `sfx shake(n, s) hitstop(s) flash(a, col) ring(x, y, r0, r1, s, col, w) light(x, y, r, a)` | the stage's |
| `pal(e8)` `ribbon(c, Q, T, points, e8, width, alpha, t, seed)` | the elements' colours, a line of an element (screen points) |
| `moon(null, c, e8, X, Y, R, { rot, sy, sq, frame, al })` | a crescent of an element, on the screen |
| `J` `chain` `mix sst cl` | your own entry of `HERO.DEF`; `{ k, next }`; small sums |
| `pfx` | PARTY_FX |

**A chain.** Budget of a whole chain on one foe = presses x iv x P, so a press is worth `ctx.K * base * iv / 0.42`; the Dancer's 8 x 0.30 s, the Sage's 4 x 0.42 s. `T` already holds attack speed: scale your beats by `T / iv`.
**Partner Strike, Encore, Limit** need nothing of you: rules, times and pictures are the shared ones, her body is your poser, her cuts are lit in `col`.

### 4. The party's effects: `PARTY_FX` (a live stage; without one every call does nothing and returns 0 / [] / null)
Every pct is of the recipient's own. `who`: `'party' | 'active' | 'weakest'`, a member of `members()`, or its index. Nobody down is helped, Anima and helpers are no members. Of one kind on one member the strongest counts and each runs out by itself; the same `id` again only refreshes. Seconds run with the fight, through switches.
| Call | |
|---|---|
| `members()` | `[{ i, name, hero, active, down, hp, max, f, x, y }]`, x y: its portrait on the screen (for a light that flies there) |
| `heal(who, pct, { quiet })` | -> what was gained in all. A curse that forbids healing refuses it |
| `barrier(who, pct, s, { onBreak(i) })` | a shield of pct of max HP; a stronger one that is left wins. onBreak: only when blows eat it, not when time does |
| `cleanse(who, n)` | -> how many were taken off (chill, slowing push: what the game lays on a member); never a curse of the stage |
| `buff(who, kind, pct, s, { id })` | `'as'` normal attack speed, `'ms'` movement, `'normal'` damage of normals, `'dr'` damage taken less |
| `token(kind, { s, n, on(e), id })` | -> `{ left, off() }`. `'switch'`: e `{ i, x, y }`, someone else has taken the field; `'normal'`: e `{ m, x, y, i }`, a normal of whoever is played has struck; `'finisher'`: e `{ m, x, y, i }`, a chain of whoever is played has ended with a blow |
| `finisher()` | seconds since her own chain ended (99: long ago) |
| `slow(m, pct, s)` `freeze(m, s)` `root(m, s)` `pull(m, x, y, d)` `stagger(m, s)` | -> did it take. Bosses: slow two thirds of it, freeze is a chill, no root, no pull, stagger a quarter; what is fixed is not pulled |
| `el(i)` | the element word of member i's normal attack |

### 5. Switched in the middle of a fight (31yj5; the user, 2026-12-31)
Several jobs come along: `JOB_SLOTS = [[20, 1], [50, 2], [100, 3]]` and `JOB_EXTRA = true` (beside the worn one) in 31yj1 are the whole rule, by her own level alone (`HERO.level()`, as the display shows it: "Just the hero's level"; at 82 the worn job and two more); `st.human.eqj` keeps which. The button JOB (key R) stands over SWITCH and shows the next one's face; a tap goes through them in turn, 0.8 s a change, 1.5 s from its end to the next.
**What the Dancer and the Sage must do for it**
1. `fight(ctx)` is made once at the stage's start for EVERY job taken along and lives as long as the stage. `ctx.on()` is true only while she is played AND wears this job: ask it before you do anything to her body (`me`, the camera, her films), never keep the answer.
2. Two more hooks, both optional: `off('job')`: she takes this job off now (in mid-air, inside the light). End what hangs on HER (a charge, a stance, a trail at her hands). KEEP pools, pulses, traps, flying rings, tokens, buffs: they are yours and go on. (`off('switch')`, a pet takes over, means the same; `off('end')`: everything.) `on()`: she has just put it on: start clean; the chain is at 0 already.
3. `update(dt)`, `under`, `over`, your `kinds` go on being called while another job or a pet is worn. `later` and `field` blows of a move already begun still fall. What you draw at her hands or feet you draw only when `ctx.on()`.
4. Every blow keeps your element whoever is worn: `ctx.hit` puts `normal.el` in; a move of another element gives its own `el`.
5. The body: `load`, `make`, `wear` happen behind the loading screen, beside the other jobs' bodies: no shared globals, nothing left for the first fight frame, `drop()` gives all of it back. `make()` (the poser) must be cheap: it is called several times a stage.
6. The poser: on its very first `step` after `reset()` it may get `roll` 0.5 (the middle of the somersault, tucked): no spring may start from a rest pose far away. It must know `roll` 0..1 (one whole turn), `land` (seconds since she touched the ground; a short kneel into the stance), `z` / `vz`, `rim`.
7. `change: { shed: ['ember', 'petal'], bell: 587 }` in `add`: as what the light runs off her (`feather ember petal frost spark star`) and her bell in Hz. Without it: Dancer embers and petals, Sage frost, sparks and stars (HERO_FIGHT.OWN).
8. A move that carries her or plays a film says so through `lock()`: the change waits (a tap is kept 0.35 s). Do not lock longer than she is truly carried.
Cooldowns belong to the stage, one set a job, and run on. HP keeps its share, MP its amount. `tests/change.sh out.png 'a:{"strip":[0,15,14],"floor":"grass"}'` draws the change in the studio (JOBFILES, JOBS for a real job); `tests/jobs-switch.js` has the rules.

### 6. Loading, testing
`HERO.setJob('dancer')` puts her on (in the menu; in a fight the JOB button does it; tests: `HERO.setJob('dancer', { force: true })` also when locked); Tests write her rank straight: `st.human.jobs.dancer = { got: 1, rank: 5 }`. `tests/_job-dummy.js` is a whole second job on the Assassin's body, the shortest example of everything above; `tests/jobs-units.js` plays it on a stub stage in node (3 s: copy its form for your own rules), `tests/jobs-game.js` in the real game.
Saves: `st.human = { on, boy, acc, wep, job, jobs: { [key]: { rank, look, mv, wep, got, seen } }, eqj: [key ...], pas: [id | null x 3] }`.
