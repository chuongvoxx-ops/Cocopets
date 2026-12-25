# The earth skills in HD (vNEXT)

The user: "Can we try remaking the 3 earth skills to match with the graphical fidelity of the dungeon? No blur or reducing the resolution. I want the
effects on these skills to be on the same graphical fidelity as Ancient Forest and Drowned Belfry. ... perhaps the new graphic will run a lot better and smoother."

So two goals of equal weight: **as good as the forest and the Belfry to look at, and much cheaper to draw than today.** Never softened, never at less than the
canvas's own sharpness.

| Skill | new file | old file (keeps the rules) | materials | range |
|---|---|---|---|---|
| God's Hand `godshand` | 32b-earth-hd-hand.js | 20k2nh-earth-godshand.js | 3700..3739 | earthgh |
| Mercury's Hammer `mercuryhammer` | 32c-earth-hd-hammer.js | 20k2r-earth-mercury-hammer.js | 3740..3779 | earthmh |
| Crystal Coronation `coronation` | 32d-earth-hd-crown.js | 20k2f-earth-ult-5.js | 3780..3819 | earthcc |

## What must not change
Damage, hit shapes, timings, sounds, shakes, flashes, the pet's stance, the particle LISTS and the random numbers drawn for them: all stay in the old file. The
old file gets only one line at the top of each of its draw functions: `if (typeof EARTH_HD !== 'undefined' && EARTH_HD && EARTH_HD.use(f, 'godshand') && EARTH_HD_GH.under(c, f, V)) return;`
(V: whatever the closure must hand over). What is drawn must tell the truth about the reach: the broken floor and the shock front end at the skill's real radius.
The ground is seen from above and ahead: a circle on the floor is an ellipse 0.55 high (SE), a height of 1 is drawn 0.835 high (CE). Susano O's Dark Spikes
reuses `U.coronation` with a variant V: with a variant the old picture stays.

## The shared part (32a, read its header)
`EARTH_HD.skill(key, { range, pics: E => [() => pic, ...], pens: [pen], free() })`. Everything is made behind the loading screen (jobs), or in slices when a skill is put on mid-stage.
`EARTH_HD.pic(key, src, o)` = `AF_ART.bake` with the skills' camera, light, ink and sharpness. Names start with the range: `earthgh:slab3`. `AF_ART.draw(c, pic, x, y, T, frame, alpha)` lays one: an ordinary picture copy, nearly free.
`AF_ART.live(items, ...)` + `AF_ART.blit`: ONE live body a skill a frame (the fist, the hammer), with bones for its parts.
`EARTH_HD.pen(name, kinds)`: soft things. Base kinds: glow star dust dring shock spark rays fiss grain strand; your own go beside them. Their noise is one texture, `tn(p)`: never write an fbm loop.

## The budget (Balanced, iPhone; count it with tests/_earth-hd.js)
* **pen: at most 1.5 screens shaded in any frame, 0.6 on average; at most 2 flushes a frame** (one under the bodies, one over). One flush = one GPU copy.
* pictures: at most 6 MB a skill; baked once; no canvas made during play; no `createRadialGradient`, no `getImageData`.
* JS: at most 1.5 ms a frame on this machine. No arrays or closures made per particle per frame where a loop will do.
* loading: at most 250 ms a skill of work on a phone (few big bakes, `h` small).

## The look
Solid matter carries it: real broken stone with thickness, chipped edges, moss-free dry sandstone, dark basalt cores, ink like the dungeon's, a shadow under all that stands or
flies. Light is an accent: warm, small, inside cracks and edges; it never bleaches the picture and never hides monsters or the red warnings. Dust is a lit body, sand-coloured, that
rolls and tears, not a grey fog. Every effect has a beginning (gathering), a moment (few frames, the brightest) and an end that is worth watching (settling, crumbling, glowing out). Nothing just fades as a flat sheet: it sinks, cools, crumbles.
Nothing has a visible box, a hard cut or a straight edge where it ends.

## Tools
* studio (seconds): `bash /home/claude/work/slot-art.sh node tools/forest/art-studio.js out.png sheet.js src/js/32a-earth-hd.js src/js/32b-earth-hd-hand.js` (tests/_earth-hd-pen.js is an example sheet; DPR, IOS=1)
* game: `python3 src/build.py --test-only $PWD/test.html`, then `HTML=$PWD/test.html OUT=/tmp/x AT=0.6,1.2 bash /home/claude/work/slot-earth.sh node tests/_earth-hd.js godshand` (HD=0: the old picture; EVO=1|4|7; STAGE; LOW=1)
* before: /home/claude/work/earth/before (pictures and costs of v646)

## Baseline (v646, evo 7, software GL, DPR 2; an empty frame of the same place draws in about 46 ms)
draw ms a frame, average (worst quarter second): God's Hand 119 (162), Hammer 88 (121), Coronation 153 (224). Aim: under 70 (90) for the hand and the hammer, under 80 (100) for the Coronation.
The machine has two cores and is shared: look at the studio first (seconds), run the game test only when the studio picture is right, never two browsers of your own at once, never kill what is not yours.
