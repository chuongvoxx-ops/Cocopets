#!/bin/bash
# tools/hd/bel-ground-check.sh out.png (maps: see bel-ground.sh)
cd "$(dirname "$0")/../.."; /home/claude/work/slot-side.sh node tools/forest/art-studio.js "$1" tools/hd/bel-ground-check.js src/js/31a-hd-stage.js src/js/31b1-bel-ground.js ${MAPS:-/tmp/b3/maps}/maps.js
