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

## What a job is (made by `jobs`, used by the two others; write it down here exactly as it lands, first thing, so the others can build against it)
`HERO_JOBS.add(key, { name, role, el, weapon, unlock: { rift }, looks: { a1, a3, a5 }, bonus, passive, moves: { key: [slot, rank, name, glyph, cost, cd, desc, el] }, start: [strong, strong2, ult], body(lookKey) -> file, make() -> the poser (HERO_MOVES.make's contract), fight(ctx) -> { normal, strong, ult, update, under, over, off }, pic(look, boy) })`.
Costs in MP: a skill 14 or 18, an ultimate 65 with cd 20, as the Assassin's; cooldowns of skills from the files. P is the K of 31y4.

## The party's effects (made by `jobs` in 31yj; every number in per cent of the recipient's own; the strongest of a kind counts, a new one refreshes, nobody down is helped, Anima and helpers are not members)
`PARTY_FX.heal(who, pct)`, `.barrier(who, pct, s, { onBreak })`, `.cleanse(who, n)`, `.buff(who, kind: 'as' | 'ms' | 'normal' | 'dr', pct, s)`, `who`: 'party' | 'active' | 'weakest' | a member; `.members()`, `.token(kind, { s, on })` (the next switch, the next normal, the next finisher), `.finisher()` (seconds since a normal chain ended: the Dancer's one second), foes: `.slow(m, pct, s)`, `.freeze(m, s)`, `.root(m, s)`, `.pull(m, x, y, d)`, `.stagger(m)` through what the game already has (bosses' immunities stand). They live on the fight's clock: a switch never ends them, a new floor does. Shown small at the portraits (no boxes).
