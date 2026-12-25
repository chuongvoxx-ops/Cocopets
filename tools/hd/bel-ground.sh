#!/bin/bash
# the Belfry's ground alone, no game: tools/hd/bel-ground.sh out.png 'a:{"m":0,"x":24,"y":18}' (maps from tests/_belworld-maps.js in $MAPS, default /tmp/bw)
cd "$(dirname "$0")/../.."; D=${MAPS:-/tmp/bw}; { echo "window.BMAPS=["; for i in 0 1 2 3 4 5 6 7; do cat $D/map$i.json; echo ","; done; echo "];"; } > $D/maps.js
SHOTS="$2" /home/claude/work/slot-side.sh node tools/forest/art-studio.js "$1" tools/hd/bel-ground-sheet.js src/js/31a-hd-stage.js src/js/31b1-bel-ground.js $D/maps.js
