#!/bin/bash
# tests/_anima-load.sh leo|taurus|ophiuchus   what an Anima costs a loading screen (tests/_anima-load.js)
cd "$(dirname "$0")/.."; J=src/js; B="$J/30g1a-forest-thornwake-gl.js $J/31b6-bel-varkul.js $J/32a-earth-hd.js $J/31t1-raziel-hd.js"; P=$(mktemp /tmp/anima-load-XXXX.js); trap 'rm -f $P' EXIT
case $1 in leo) F="$J/31m1-mich-hd.js $J/31m1b-mich-stuff.js $J/31m2-mich-hd-draw.js $J/31m3-mich-pen.js $J/31m4-mich-hd-fx.js $J/31m5-mich-film.js $J/31m6-mich-judgment.js"; E="[MICHAEL_HD, HDMC, MICH_PEN, MICH_JUDGE]";;
 taurus) F="$(ls $J/31za[1-7]*.js | sort)"; E="[BELIAL_HD, HDBL, BELIAL_PEN, BELIAL_MAKE]";;
 ophiuchus) F="$J/20k5uz-gl-mesh.js $J/02fc-bahamut-model.js $(ls $J/31x[1-8]*.js | sort)"; E="[BAHAMUT_HD, HDBH, BAHAMUT_PEN, typeof BAHAMUT_MAKE !== 'undefined' ? BAHAMUT_MAKE : null]";; esac
echo "globalThis.ANIMA_LOAD = () => $E;" > $P; /home/claude/work/slot-art.sh node tools/forest/art-studio.js /tmp/anima-load-$1.png tests/_anima-load.js $B $F $P
