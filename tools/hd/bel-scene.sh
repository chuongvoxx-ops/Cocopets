#!/bin/bash
# tools/hd/bel-scene.sh out.png 'a:{"m":1,"x":52.5,"y":78}' : the Belfry's sea, ground and islands together, no game (maps: tests/_belworld-maps.js in $MAPS)
cd "$(dirname "$0")/../.."; D=${MAPS:-/tmp/b3/maps}; { echo "window.BMAPS=["; for i in 0 1 2 3 4 5 6 7; do cat $D/map$i.json 2>/dev/null || echo '{}'; echo ","; done; echo "];window.GAP_EXT={belsea:{back(){}},belfoundsea:{back(){}},belstormsea:{back(){}}};"; } > $D/maps.js
SHOTS="$2" /home/claude/work/slot-side.sh node tools/forest/art-studio.js "$1" tools/hd/bel-scene-sheet.js $D/maps.js src/js/31a-hd-stage.js tools/hd/bel-scene-hook.js src/js/31b1-bel-ground.js src/js/31b2-bel-sea.js
