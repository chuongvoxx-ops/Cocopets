#!/bin/bash
# tests/hero-man.sh out.png 'name:{json};...'     the male Dragoon's gait in the studio (hero-man-sheet.js). OLD=a folder with an older src/js (before); LOOKS: bodies loaded (b1); BODY: more files
cd "$(dirname "$0")/.."; J=${OLD:-src/js}; F="assets/hero/dragoon-clips.js"; for k in ${LOOKS:-b1}; do F="$F assets/hero/dragoon-$k.js"; done; F="$F $BODY"
F="$F src/js/31a-hd-stage.js src/js/32a-earth-hd.js src/js/31y0-hero-model.js src/js/31y1-hero-assassin.js src/js/31y1b-hero-raven.js $J/31y2-hero-moves.js"; [ -f $J/31y2b-hero-man.js ] && F="$F $J/31y2b-hero-man.js"; F="$F src/js/31ym1-dragoon-body.js $(ls src/js/31ym1?-*.js) $J/31ym2-dragoon-moves.js src/js/31ym4-dragoon-fight.js"
SHOTS="$2" exec /home/claude/work/slot-art.sh node tools/forest/art-studio.js "$1" tests/hero-man-sheet.js $F
