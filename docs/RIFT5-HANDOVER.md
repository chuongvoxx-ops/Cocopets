# Rift 5 (The Pale Aurora) in HD: handover, 2026-12-27
**Released as v654 on 2026-12-27 at the user's word, before the list below was done; `main` before it was 61bc8e0b (v653). "What is left" still stands.**
For whoever goes on with it (Claude Duet or a new session). Branch `rift5-wip`. **Not finished, never played as a whole.** The live game is `main` (v653).

## What the owner asked for (his words, 2026-12-26)
"Move onto rift 5. Remake it to the same graphical level as ancient forest, rifts 1-4. New model, props, textures, new mini bosses proper ones that's related to the theme of the rift."
And, for every boss: "Whatever you did to make the sarrukh fight so stable, remember it well, use that method from now on to build boss fights."

## Read first, in this order
1. `docs/HD-RIFTS.md`: the standard, the tools, the rules, THE WAY A BOSS FIGHT IS BUILT (10 points), "The Pale Aurora (Rift 5): the design that stays" with THE TABLE (which file does what) and the three mini bosses, and "A land's room hazard".
2. The last lines of `docs/NOTES.md` (all marked `v654`).
3. The heads of `src/js/31a-hd-stage.js` and `src/js/30a2-forest-artkit.js`. Rift 4 (`37*`) is the textbook for every part of Rift 5 (`38*`).

## State of the parts (all joined in this branch; each file passes `node --check`)
| Part | Files | State |
|---|---|---|
| Floors, walls, arenas | 381* | finished in the studio; looks approved; never run in the game |
| Sky, undersides, bridges | 382* | looks good (the aurora's eye must stay AURORA first, an eye only at the second look); plumbing written, no final report |
| Props, lands 1 and 2, frost gourds, icicle hazard | 383a* | made; third round of looks; last note: ice must be dark, deep and clear, not bright cyan stripes |
| Props, summit, its four traps | 383b* | made, first look very good; saved in the middle of work |
| Doors and the three puzzles | 384, 384b-d | made; nobody has looked at pictures of it yet |
| The nine crossings | 384r* | made, second round; nobody has looked at pictures of it yet |
| Monsters | 385a, 385b | finished, looks approved; never run in the game |
| Thul | 386* | both forms' models approved; fight, windbreaks drawn; notes open: snow on the knees like crumpled paper, root legs thicker at the knot |
| Nivora | 387* | body approved (it follows the owner's own concept art, described in the head of 20z5a: keep it); fight drawn; note: more light of her own |
| Ahuul | 388* | body grand; notes given and partly done: a solemn mouth (no grin), barnacles as crusts (no googly eyes), vents as torn slits, drifting tendrils |
| Mini boss Moraine (stage 0) | 389b, 389c | made; look not reviewed |
| Mini boss Collimar (stage 3) | 389d, 389e | finished, approved |
| Mini boss Isenhart (stage 7) | 389f, 389g | second round made after notes (real stag's face, finer coat, antlers of black ice, iron lanterns); look not reviewed |
| Frame of the guards | 389 | finished; 114 of 114 checks |

## What is left
1. Build (`python3 src/build.py --test-only $PWD/test.html`) and play all nine stages: `RIFT=aurora HTML=$PWD/test.html OUT=dir DPR=1.5 node tests/_rifthd-shots.js <0..8>`; look at EVERY picture yourself. Then each boss and guard (`tests/_aurhd-*.js`; heads say how), rides, puzzles, doors. Expect join faults: old art beside new, two parts drawing one thing, warnings missing or drawn twice.
2. Finish the open notes above.
3. Speed, before anything is called done (the owner plays on an iPhone, Safari engine, "Balanced", and wants 55+ frames; Rift 4 fell to 45 while merely walking): `tests/_v654-walk.js` (RIFT=aurora), `tests/_v651-stack.js`, `tests/_v651-mem.js`. Aims: at most 1 copy of a GL canvas a frame walking, 2 on average and 4 at worst in a stacked fight, nothing made, resized or baked in play, 155 MB at most.
4. Rules must be as before (only the three mini bosses are new): the rules tests compare every blow with an older commit.
5. `tests/_next-floor.js`, Rifts 1 to 4 once each, then `v654` -> the version number, one line a topic in docs/NOTES.md.

## The owner's rules
- **Nothing goes to `main` without his clear yes**: `main` is live at once (GitHub Pages). Show pictures first, then ask. Always `git fetch` and check that `origin/main` is an ancestor before a push.
- Plain, short, honest messages, result first, with pictures. Say what was not tested.
- Attack warnings: soft red areas, no outline. The pet must stay visible. Rifts keep to their own monsters.
- Original designs only. His concept sheets and screenshots never enter the repo (it feeds a public page).
- Damage, hits, timings, texts never change when he asks for graphics.
- Old art stays as the fallback (no WebGL2, `__HD = 0`, fewer effects). Respect fewer effects and reduced motion. No `window.__pp` in `src`.
- **He has put off moving the OLD skills onto the shared layer until all skills are remade** (2026-12-26). New things are on it from the first line.

## Tools
- Studio (art without the game, headless Chrome with software GL): `node tools/forest/art-studio.js out.png sheet.js src/js/31a-hd-stage.js src/js/<files>`, band `aurglacier`, `aurobs` or `aursummit`.
- `tools/forest/cpu-look/go.sh`: draws a skinned body with its real materials on the processor in about 20 s, no browser. Paths and file names inside must be set to yours.
- A game run on software GL takes 4 to 5 GB of memory: one at a time. Frames a second there say nothing: count copies, canvases, paint. A run whose graphics process was killed still prints "errors 0": always open its pictures.
- Paths like `/home/claude/work/...` in notes and scripts belong to the old machine: they are gone; `slot-side.sh` / `slot-art.sh` there were only queues.
- If you work with helpers: one part each, own branch, and one person who joins and looks.

## Also in this branch: v654 (not released, being tested apart from Rift 5)
New room hazards for Rifts 3 and 4, a faster Rift 4 (walking and crossings), Samael's new ultimate and stride: tested on its own on 2026-12-27, waiting for the owner's yes. If `main` has moved past v653 when you start, merge `main` in first (keep both sides of docs/NOTES.md; `v654` marks of v654 become `v654`).
