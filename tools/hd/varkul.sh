#!/bin/bash
# the studio with Varkul: tools/hd/varkul.sh out.png   (SHOTS as in tools/forest/art-studio.js)
cd "$(dirname "$0")/../.." && exec /home/claude/work/slot-art.sh node tools/forest/art-studio.js "$1" tools/hd/varkul-sheet.js src/js/30g1a-forest-thornwake-gl.js src/js/20t2-belfry-varkul.js src/js/31a-hd-stage.js src/js/31b6-bel-varkul.js
