#!/bin/bash
# Bahamut in the studio: _ba-run.sh out.png shotfile [sheet]      (SHOTS from the file; every module he needs)
cd "$(dirname "$0")/.."; P=/tmp/ba-pre-$$.js; echo 'const ANIMA_SIZE = [0, 2.1, 2.6, 3.1]; const ANIMA_POWER = [0, 1.6, 2.5, 3.6]; var st = null, reduceMotion = false;' > $P
SHOTS="$(cat $2)" /home/claude/work/slot-art.sh node tools/forest/art-studio.js $1 ${3:-tests/_ba-hd-sheet.js} $P src/js/20k5uz-gl-mesh.js src/js/30g1a-forest-thornwake-gl.js src/js/31b6-bel-varkul.js src/js/31t1-raziel-hd.js src/js/02f7-raziel-model.js src/js/02fc-bahamut-model.js src/js/20gg-bahamut-dmg.js src/js/20gf-bahamut-fx.js src/js/20gd-bahamut-moves.js src/js/20ge-bahamut-ultimate.js src/js/32a-earth-hd.js $(ls src/js/31x*.js) 2>&1 | grep -v "proxy\|accounts\|Allowed\|If a host\|Use the Read\|^$\|fonts" | tail -14 | cut -c1-1500
rm -f $P
