#!/bin/bash
# the studio with Kharrox: tools/hd/kharrox.sh out.png   (SHOTS as in tools/forest/art-studio.js)
cd "$(dirname "$0")/../.." && exec /home/claude/work/slot-art.sh node tools/forest/art-studio.js "$1" tools/hd/kharrox-sheet.js src/js/30g1a-forest-thornwake-gl.js tools/hd/kharrox-stub.js src/js/20t3-belfry-kharrox.js src/js/31a-hd-stage.js src/js/31b6-bel-varkul.js src/js/31b7-bel-kharrox.js
