# Cocopets · Rift 13 · 3D doors, traversal and combat polish

Finish your current task and the remaining items in your queue, then implement and test this pass in the existing Rift 13 build\. Use the Rift 13 concept art and any supplied gameplay screenshots as visual references\. Preserve the three separate stages, their layouts, gravity changes, die roll, guardian progression and existing boss phases\. The new attacks below also apply to Cthulhu\.

## 1\. Rebuild the three doors in true 3D

The doors in the Hall of Three Doors should be among the most impressive models in the game\. Build each from sculpted 3D geometry with real thickness, detailed sides and backs, recessed thresholds, bevelled edges, material variation and contact shadows\. Inspect them up close and from the side\. Reserve flat effects for the portal surface inside each frame\.

- **Fear** — Interlock chipped ivory fangs around a fractured arch\. Let the jaw shift and the teeth spread as it unlocks\.
- **Love** — Weave roots and vines around a layered pink orchid\. Unfurl the petals in sequence as the door opens\.
- **Sadness** — Build a polished silver teardrop with a deep glass interior\. Draw rain upwards through the frame as it activates\.

Keep the neon cityscape and floating die\. Reflect the selected door’s light in the shallow pool and make locked, selected and cleared states easy to distinguish during play\.

## 2\. Increase breakable prop density

Keep all 60 existing designs\. Concentrate extra clusters in large, empty stretches of Fear, Love and Sadness, especially around enemy groups and within the reach of normal attacks\. I want players to smash several props naturally while fighting\. Vary spacing and scale so clusters feel intentional\. Keep dodge lanes, device approaches and landing zones clear\. Preserve loot rules and keep prop destruction separate from the 200\-enemy count\.

## 3\. Make traversal intentional

Touching a traversal device must never move the pet\. In range, change the existing **Jump** icon and label to **Traverse**\. Only a fresh press should launch the pet in a visible arc to the linked platform\. Rotate the camera smoothly to match the destination’s gravity, including upside\-down landings\.

Restore **Jump** when out of range\. Prevent held inputs, repeated taps and arrival at another device from triggering a second jump\. Support touch, keyboard and controller through the existing Jump binding\. Keep the automatic last\-kill boss teleporter and post\-victory return unchanged\.

## 4\. Give every attack and hazard a visible impact

Review every monster attack, environmental hazard and boss ability in Rift 13\. Keep readable warning indicators, then show the actual danger through anticipation, motion, impact and recovery\. A marked strike should visibly land\. A shockwave should travel across the floor\. A hazard should visibly activate and subside\. Match effect timing, reach and direction to the damage hitbox, even on walls and ceilings\.

Use wind, splintering stone and embers in Fear, thorn lashes and luminous pollen in Love, and glass fractures and rippling water in Sadness\. Keep the pet, incoming threats and safe routes visible\.

## 5\. Refine all four boss models and animations

Improve anatomy, silhouettes, surface detail, textures, shading and lighting while preserving each design\. Give all four continuous, weighty movement between attacks\.

- **Azathoth** — He feels too stiff\. Give his whole body a slow, uneven sway with visible weight shifts\. Let tentacles trail the body at different speeds, mouths flex independently and the central maw pull back before firing, then recoil\.
- **Xoth** — Refine the black pearl, single eye, four green ribs, torn translucent wings and five flowering tentacles\. Animate wing tremors, vine tension and the crimson thread through the gravity flip\.
- **Yog\-Sothoth** — Preserve exactly 12 tendrils\. Add independent eye tracking, staggered blinks, subtle muscle movement and ripples where the tendrils touch Mirror Lake\.
- **Cthulhu** — Improve the head, facial tendrils, wings, skin and scale\. Give each existing form heavier breathing, delayed secondary movement and powerful attack follow\-through\.

## 6\. Add recurring energy\-ball waves to all four fights

Throughout each fight, interleave bursts of dodgeable energy balls with the existing attacks\. Vary the pattern on each cast using rotating spirals, staggered fans, expanding rings with gaps and crossing waves\. Randomise direction, spacing, speed and rhythm within fair limits\. Avoid consecutive repeats\.

Give Azathoth pulsing crimson orbs, Xoth luminous pollen pearls, Yog\-Sothoth violet eye\-like spheres and Cthulhu abyssal energy\. Telegraph the firing direction, leave a reachable dodge route and account for hazards already active\. Pause during transitions and clear lingering projectiles when a phase or encounter ends\.

## 7\. Give Cthulhu multi\-laser death rays

Add sweeping beams, crossing volleys and rotating laser grids with moving escape gaps\. Show energy gathering at the source, trace the paths briefly, then fire brilliant beams that scorch the arena, blast debris into the air and shatter designated scenery\. Sync damage to the live beams\. Protect essential platforms and always leave a viable escape route, especially during energy\-ball waves\.

## 8\. Protect performance and verify the results

Use the existing GPU renderer\. Instance repeated props, pool projectiles and debris, batch particles and use distance\-based detail\. Reduce decorative effects first under load\. Keep every damaging projectile, beam and warning visible\.

Compare frame times before and after in the same crowded fights on desktop and mobile where available\. Test breaking multiple props during combat, passing devices without activating them, inverted traversal, all four bosses and Cthulhu’s busiest laser patterns\. Show before\-and\-after views, including a side angle of the doors, and report what you changed, measured and could not verify\.
---
iPhone gameplay screenshots supplied with this brief (the user's own, v585 live), in /mnt/user-data/uploads/:
- a86a7c29-image.png  the hall's Fear door as it looks now (flat red portal, baked teeth): the baseline the 3D doors must beat
- ba94ef76, ff5e7192, 9fb3a982, 12f166a3  Fear: crowded fights, wide empty plank floors with few props (density target), pink enemy orbs
- 9e8b0b8f, 7d480220, bf0cb36c  Love: fern floors, launch rings, attack telegraphs (gold discs, pink circle)
- 41435feb, 5c24993d  Sadness: streets with glass props, white orbs, a ring telegraph
- aa9ca575-image.png  Sadness: "THE PARTY FALLS" under dark orbs with no visible impact (the kind of hit section 4 must make readable)
Frame rate on the user's iPhone in these shots: 44–60 fps (16.5–22.9 ms).
