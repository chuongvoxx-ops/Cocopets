#!/bin/bash
# tools/hd/bel-far.sh out.png 'a:{"list":1};b:{"sea":1,"x":0,"y":9}' : what lies and stands in the Belfry's sea, no game
cd "$(dirname "$0")/../.."; SHOTS="$2" /home/claude/work/slot-side.sh node tools/forest/art-studio.js "$1" tools/hd/bel-far-sheet.js src/js/31a-hd-stage.js tools/hd/bel-scene-hook.js src/js/31b1-bel-ground.js src/js/31b2-bel-sea.js
