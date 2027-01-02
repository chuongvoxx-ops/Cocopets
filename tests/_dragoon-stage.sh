#!/bin/bash
# tests/_dragoon-stage.sh out.png '<arg json>' ['name:<arg json>;name2:...' as SHOTS]     the Dragoon in the studio (see _dragoon-stage.js). LOOKS: which bodies are loaded (g5); FULL=dir: bodies packed from his full models lie there; INK=1: the Assassin's file too (the inked look)
cd "$(dirname "$0")/.."; O=$1; [ -n "$2" ] && export SHOTS="${SHOTS:-a:$2}"; D=${FULL:-assets/hero}; F="assets/hero/dragoon-clips.js"; for k in ${LOOKS:-g5}; do F="$F $D/dragoon-$k.js"; done
F="$F src/js/31a-hd-stage.js src/js/32a-earth-hd.js"; [ -n "$INK" ] && F="$F src/js/31y0-hero-model.js src/js/31y1-hero-assassin.js"; F="$F src/js/31y2b-hero-man.js src/js/31ym1-dragoon-body.js"; [ -f src/js/31ym2-dragoon-moves.js ] && F="$F src/js/31ym2-dragoon-moves.js src/js/31ym4-dragoon-fight.js"
exec /home/claude/work/slot-art.sh node tools/forest/art-studio.js $O tests/_dragoon-stage.js $F
