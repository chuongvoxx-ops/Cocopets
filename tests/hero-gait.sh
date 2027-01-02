#!/bin/bash
# tests/hero-gait.sh out.png 'name:{json};...'     her gait in the studio (hero-gait-sheet.js). MOVES=another 31y2 (before), BODY="assets/hero/b1.js ..." more bodies
cd "$(dirname "$0")/.."; J=src/js; F="$J/31y0-hero-model.js $J/31y0d-hero-boy.js $J/31y1-hero-assassin.js $J/31y1b-hero-raven.js assets/hero/a1.js assets/hero/a3.js assets/hero/a5.js $BODY ${MOVES:-$J/31y2-hero-moves.js}"
SHOTS="$2" exec /home/claude/work/slot-art.sh node tools/forest/art-studio.js "$1" tests/hero-gait-sheet.js $F
