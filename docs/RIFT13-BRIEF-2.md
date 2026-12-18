# Cocopets · Rift 13 · Guardian rooms, breakable props, auroras and the Hall of Three Doors

Finish what you’re working on now\. Continue through the rest of your existing tasks in order\. Once those are complete, implement and test the following changes in the current Cocopets build\.

The three dungeons already look good\. Preserve their layouts and give the player more things to interact with\. Fear, Love and Sadness remain **three separate stages, each one large, uninterrupted area** with 200 regular enemies, no subsections and no puzzles\. Keep the extra 50% of playable space, gravity changes, camera rolls and existing door order\.

## 1\. Give each guardian a dedicated 3D boss room

This replaces the earlier instruction to fight the guardians on the exploration maps\. Build three separate boss rooms, one for each guardian\. The only new playable space in each room is the arena itself\. Reuse the corresponding dungeon’s existing background, sky, lighting, weather, distant scenery and materials\. Frame them from the arena so the player recognises the place immediately\. Keep the full exploration map and its actors out of the boss simulation\.

**Fear — Azathoth, the Eternal Chaos\.** Build a broad, wind\-scoured basalt arena on Whiskling Cliff\. Frame it against the hanging village, inverted rooftops, chains and violet storm\. Lanterns pull towards the edge as the ivory spikes lift and reveal Azathoth’s teeth\. Model the guardian in 3D as a floating mass of wine\-red and violet muscle with a deep circular maw and a toothed mouth on every tentacle\. Keep the floor clear for dodges, binding anchors and the Living Spring encounter\.

**Love — Xoth, the Heart of the Drowned Star\.** Fight on the Heart Orchid in the middle of the lagoon\. Reuse the fairy rainforest, inverted canopy, mist and upward waterfall\. Build Xoth in 3D from the written brief\. Use the brief as the design reference even if there is no Xoth concept art in the project\. A six\-metre black pearl opens into a single eye between four green ribs\. Five flowering tentacles anchor it to the petals\. Give it two translucent, torn fairy wings, amber drops and the crimson thread\. Preserve both opposing 34\-metre flower platforms and the mid\-fight gravity flip inside this one boss room\.

**Sadness — Yog\-Sothoth, the All Knowing\.** Follow the existing concept art\. Build a broad square stone platform at Mirror Lake with a thin layer of reflective water\. Keep the drowned roofs, clock tower and silver rain in the distance\. Have the 3D guardian rise over the platform, with golden slit\-pupil eyes embedded in violet skin and exactly 12 tendrils\. Leave all four tether posts, corners and escape lanes visible and accessible\.

Keep each guardian’s existing health, phases, attacks, summons, timings and rewards\. Move the introductions and combat triggers into the rooms\. Remove the old triggers from the exploration maps so players cannot encounter a duplicate boss\.

## 2\. Teleport from the last kill and return to the starting hall

1. Count only the 200 unique regular enemies assigned to the active stage\. Breakable props, boss summons and visual copies never count\. At 199/200 the boss room stays locked\.
2. On the final kill, save the 200/200 enemy count and pending transfer and spawn **one teleporter directly beneath the active Cocopet**, wherever it is standing\. Use the player’s position even if a ranged attack defeats an enemy across the map\. Align the ring to the local floor, wall or ceiling\. If the pet is airborne or changing gravity, wait until it lands safely\.
3. Use a brief arrival effect in the stage’s aurora colour, collect outstanding drops through the existing loot system, then automatically transport the party into the matching boss room\. No backtracking, extra key, interaction puzzle or walk to a fixed gate\.
4. Restore the party at the arena checkpoint\. Start the encounter only once the floor, camera and controls are ready\. A failed attempt restarts in that boss room with the stage still cleared\. A reload during transfer must resume the pending encounter without spawning a second portal\.
5. On victory, save the guardian clear and grant rewards once\. Return the party automatically to the **Hall of Three Doors**, beside the die\. Open the next door in the original rolled order\. After the third victory, return to the hall and continue the existing inverted\-hall reveal and Cthulhu encounter\. Leave Cthulhu’s fight unchanged\.

## 3\. Add 60 distinct breakable prop designs

Build **20 unique types per stage**\. Place multiple instances of all 20 types throughout their matching exploration map\. Each type needs a recognisable silhouette or construction\. Recolours, rotations and size variants count as the same type\.

First inspect the earlier dungeons’ breakable objects\. Reuse their damage handling, hit feedback, sound, loot rules, cleanup and persistence\. Match their placement density across the enlarged maps\. Use these designs as the roster\.

|# |Fear · The Hanging Maw                  |Love · Evermore                   |Sadness · The Rain That Remembers        |
|-:|----------------------------------------|----------------------------------|-----------------------------------------|
|1 |Taiko drum on a timber cradle           |Giant moon orchid                 |Blown-glass weeping willow               |
|2 |Tsuzumi hourglass drum                  |Bellflower cluster                |Stained-glass heron                      |
|3 |Koto on a low stand                     |Floating lotus bed                |Crystal swan sculpture                   |
|4 |Shamisen on a leaning rack              |Crescent bed of glowing lilies    |Glass whale suspended on a plinth        |
|5 |Shakuhachi flute bundle                 |Cascading wisteria trellis        |Spun-glass jellyfish mobile              |
|6 |Bronze shrine gong                      |Spiral bed of climbing roses      |Glass sculpture of two clasped hands     |
|7 |Hanging bamboo wind chimes              |Arch of dangling bleeding hearts  |Hollow teardrop monument                 |
|8 |Carved horned oni mask                  |Fairy trumpet vine                |Frosted-glass music box                  |
|9 |Shishi dance lion head with a hinged jaw|Star-shaped crystal geode         |Glass ship in a bottle                   |
|10|Lacquered tengu mask display            |Glowing quartz spire              |Glass chandelier dripping with rain      |
|11|Straw-roofed treehouse                  |Crystal butterfly chrysalis       |Miniature glass clock tower              |
|12|Stilted fishing hut                     |Faceted crystal fountain          |Tiny slate-roofed cottage                |
|13|Abandoned cliffside tea stall           |Giant speckled fairy egg in a nest|Crooked canal house on stilts            |
|14|Timber watchtower                       |Translucent dragon egg            |Glass-fronted miniature bakery           |
|15|Rope-bound sake barrel                  |Hanging moon-moth cocoon          |Little abandoned boathouse               |
|16|Split-bamboo fish trap                  |Mushroom fairy cottage            |Model chapel with a bell gable           |
|17|Paper lantern tree                      |Hollow acorn lantern              |Miniature observatory with a glass dome  |
|18|Weathered stone guardian lion           |Curling fern cradle               |Glass-roofed greenhouse                  |
|19|Suspended wooden cargo cage             |Amber-filled pitcher plant        |Model stone bridge with glass arches     |
|20|Bundled festival parasols               |Conch-shaped nectar vessel        |Glass streetlamp with a model town inside|

- **Fear** — Cluster instruments and masks beneath swaying eaves\. Put empty treehouses and small huts on sturdy ledges\. A taiko gives one deep boom as the skin splits, a koto’s strings snap in sequence and huts collapse inward into timber and tiles\. Keep the supporting platforms and traversal anchors intact\.
- **Love** — Make flower beds especially abundant\. Let them spill over roots, border the lagoon and hang beneath inverted branches\. Flowers burst into petals and pollen, crystals fracture into glowing facets and giant eggs split into shell halves and soft light\. Preserve the double\-ring launch orchids and the Heart Orchid as unmistakable permanent landmarks\.
- **Sadness** — Line wet streets and rooftops with delicate glass sculptures and clusters of small buildings\. Let the glass catch the aqua sky\. On impact, a fine crack runs through the sculpture before it scatters into bright fragments with a fading chime\. Tiny houses shed roof tiles and their warm windows go dark\. Keep the main clock tower and navigable buildings intact\.

Give the player something to break near the first approach, along quieter stretches, at turns and around treasure\. Keep combat lanes, jumps, landings, teleporter positions and boss floors clear\. Debris should follow local gravity, fade quickly and never obstruct movement\. Breaking props is optional and has no effect on progression\.

## 4\. Animate the aurora borealis

Add moving curtains of light to the sky in all three stages and carry the same sky into their respective boss rooms\.

|Stage  |Aurora colour|Appearance                                                                            |
|-------|-------------|--------------------------------------------------------------------------------------|
|Fear   |Orange       |Ragged, ember-bright ribbons rolling behind the cliffs and storm clouds               |
|Love   |Green        |Soft emerald silk drifting between the treetops, reflected in the lagoon              |
|Sadness|Aqua         |Long, pale turquoise curtains moving slowly through silver rain and across Mirror Lake|

Use layered translucent ribbons with soft edges, vertical streaks and a slow travelling ripple\. Anchor them in the world so they remain coherent through 90° and 180° camera rolls\. Keep the original stage lighting and make the colours visible through gaps in the scenery\. Preserve strong contrast for enemies, attack warnings and the player\.

## 5\. Finish the Hall of Three Doors as a neon sci\-fi cityscape

Give the opening room with the floating die a full visual polish pass\. Replace every placeholder visible from the gameplay camera, including the floor, platform rim, die, door frames, background and temporary effects\. Keep the existing layout, camera, spawn points, collision and interactions\. Apply this finish on first arrival and every return from a guardian\.

**Adapt Fear’s background for the hall only\.** Start with the actual backdrop used by The Hanging Maw\. Reuse its cliff contours, inverted skyline, depth layers, parallax, mist and distant storm\. Create a hall\-specific variant so Fear and Azathoth’s arena keep their original appearance\. Turn the basalt columns into clustered towers of black glass and brushed metal\. Replace the hanging huts with suspended high\-rises, the rope bridges with illuminated skybridges and the lift cages with glass transit pods\.

**Make the city feel impossibly deep\.** From the starting camera, the platform should appear suspended between a metropolis dropping away into cloud below and an inverted skyline descending from the ocean overhead\. Trace tower edges in electric cyan, violet and magenta neon\. Give the nearest buildings recessed windows, rooftop beacons and animated signs with abstract symbols\. Let a train of lights slip across a distant bridge and vanish into fog\. Keep a dark gap behind each doorway and leave the moon\-shaped shadow above the die unobstructed for the Cthulhu reveal\.

**Finish the platform and die\.** Keep the circular black\-green stone dais, its recognisable chipped edge, the shallow pool and all twelve gold seal lines\. Add bevelled edges, inset metal panels, fine engraved seams and soft neon reflections that ripple across the water\. Give the floating six\-sided die polished obsidian faces, gold bevels and recessed luminous pips\. Check all six faces, with opposite sides adding to seven\. The settled top face must match the saved roll\. Keep the die’s warm gold light brighter than the cool skyline\.

**Make the selected door unmistakable\.** Keep Fear’s ivory teeth and broken arch, Love’s flowering roots and pink orchid, and Sadness’s silver teardrop and rising rain\. After the roll, send a single pulse from the pool along the floor to the selected threshold\. Keep locked doors dim and let cleared doors show their completed arenas\. On the third return, let the skyline dim as the die opens into the launch ring\. Preserve the existing timing, inversion and final battle\.

Use the existing GPU renderer\. Batch repeated towers, use emissive window patterns and inexpensive distant light trails, and keep bloom restrained\. Keep the city outside the playable space\. The pet, individual pips, door silhouettes and interaction prompt must stay clear on a phone screen\.

## 6\. Verify the changes in game

- Capture the hall from the same gameplay camera before and after the polish pass\. Check first entry, all six die outcomes, the returns after each guardian and the transition to Cthulhu\. Verify that no placeholders remain, city lights never obscure the selected door, and the original Fear background still appears in Fear and its boss room\. Compare frame times with the city visible on mobile and desktop\.
- Play all three stages through the last kill, teleporter, matching boss room, victory and return to the hall\. Check the third return leads to Cthulhu without rerolling the die\.
- Test a ranged final kill, a ceiling landing, simultaneous final kills, a reload during transfer and a boss wipe\. Confirm one teleporter, one reward and no repeated dungeon clear\.
- Verify that every stage actually contains all 20 breakable types\. Hit them with normal attacks and area attacks, check drops and revisit the same ground\. Confirm props never advance the enemy counter or destroy a route\.
- Reuse meshes and materials, instance repeated props, pool fragments and keep the sky effect lightweight\. Compare frame times before and after in a crowded view while several props break at once\. Check mobile and desktop views\.
- Report what you implemented, what you tested and anything still unverified\. Include screenshots of each populated stage and its matching boss room if the build supports capture\.
---
Concept art supplied with this brief (the user's own), in /mnt/user-data/uploads/:
- 7b7e9fa9-image.png  Love boss room: Xoth over the Heart Orchid, green aurora, waterfalls, the inverted flower above
- 25c067b7-image.png  Sadness boss room: Yog-Sothoth over the square wet stone platform, four tether posts (eye, spiral, crescent, triangle), aqua aurora, drowned town and clock tower
- 2e45eac7-image.png  Fear boss room: Azathoth over the basalt arena on Whiskling Cliff, chains, lanterns, ivory spikes, orange aurora, hanging village
- 6c8d645f-image.png  The Hall of Three Doors as a neon sci-fi city: the die, the pool, the three doors (teeth arch, orchid roots, silver teardrop), the moon shadow
- Fear props: 41b04657 (taiko, tsuzumi, koto, shamisen, shakuhachi, gong), 572c449a (chimes, oni mask, shishi head, tengu mask, treehouse, stilted hut, tea stall, watchtower), 6db028cc (sake barrel, fish trap, lantern tree, guardian lion, cargo cage, parasols)
- Love props: cac0ad0f / f5a97b5d (moon orchid, moon lily, bellflowers, lotus bed, crescent lily bed, wisteria trellis, rose spiral, bleeding-heart arch, trumpet vine), 6011a758 (star geode, quartz spire, crystal chrysalis, crystal fountain, fairy egg in a nest, dragon egg); moon-moth cocoon, mushroom cottage, acorn lantern, fern cradle, pitcher plant and conch vessel have no art: design from the text
- Sadness props: 62bbf8e5 (glass willow, heron, swan, whale, jellyfish mobile, clasped hands), 471d26f6 (teardrop monument, music box, ship in a bottle, chandelier, glass clock tower, slate cottage, canal house, bakery), cc756f7a (boathouse, chapel, observatory, greenhouse, glass-arched bridge, streetlamp with a town inside)
