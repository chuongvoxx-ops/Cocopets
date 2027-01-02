#!/bin/bash
# tests/_dragoon-new.sh out.png '<arg json>'     as _dragoon-stage.sh, with the girl's new bodies (v747 rank V, v748 rank III, v750 rank I: 31ym1b, assets/hero/dragoon-girl5.js, -girl3.js, -girl1.js; NEW=1 only that one). LOOKS: which old bodies are loaded as well; SHEET: another sheet than _dragoon-stage.js
cd "$(dirname "$0")/.."; O=$1; [ -n "$2" ] && export SHOTS="${SHOTS:-a:$2}"; F="assets/hero/dragoon-clips.js"; for k in $LOOKS; do F="$F assets/hero/dragoon-$k.js"; done
for k in ${NEW:-5 3 1}; do F="$F assets/hero/dragoon-girl$k.js"; done; F="$F src/js/31a-hd-stage.js src/js/32a-earth-hd.js src/js/31y0-hero-model.js src/js/31y1-hero-assassin.js src/js/31y1b-hero-raven.js src/js/31ym1-dragoon-body.js src/js/31ym1b-dragoon-wyvern-girl.js src/js/31ym2-dragoon-moves.js"; grep -q DRAGOON_CHAIN src/js/31ym4-dragoon-fight.js && F="$F src/js/31ym4-dragoon-fight.js"
exec /home/claude/work/slot-art.sh node tools/forest/art-studio.js $O ${SHEET:-tests/_dragoon-stage.js} $F
