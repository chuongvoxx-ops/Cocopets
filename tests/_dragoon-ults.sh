#!/bin/bash
# tests/_dragoon-ults.sh out.png '<arg json>' ['name:<arg json>;name2:...' as SHOTS]     the Dragoon's ten ultimates in the studio (see _dragoon-ults.js). LOOK: g5; ICE=file: another 31ym3 (a snapshot)
cd "$(dirname "$0")/.."; O=$1; [ -n "$2" ] && export SHOTS="${SHOTS:-a:$2}"; J=${J:-src/js}
F="$J/31a-hd-stage.js $J/32a-earth-hd.js $J/31y7a-fire-film.js $J/20b8-hfx.js assets/hero/dragoon-clips.js assets/hero/dragoon-${LOOK:-g5}.js $J/31yj2-party-fx.js $J/31y9a0-hero-smoke-film.js ${PEN:-$J/31y9a-hero-ink-pen.js} $J/31y9b-hero-scenes.js $J/31ym1-dragoon-body.js"
[ -n "$NEW" ] && F="assets/hero/dragoon-girl$NEW.js ${F% *} $J/31y0-hero-model.js $J/31y1-hero-assassin.js $J/31y1b-hero-raven.js $J/31ym1-dragoon-body.js $J/31ym1b-dragoon-wyvern-girl.js" # NEW=5|3|1: that girl in her new body (v747; "look":"g5"|"g3"|"g1")
[ -f $J/31ym2-dragoon-moves.js ] && F="$F $J/31ym2-dragoon-moves.js"; F="$F ${ICE:-$J/31ym3-dragoon-ice.js} $J/31ym4-dragoon-fight.js"; [ -f $J/31ym5-dragoon-show.js ] && F="$F $J/31ym5-dragoon-show.js"
F="$F $(ls $J/31ym3b*.js $J/31ym6*.js $J/31ym7*.js 2>/dev/null | tr '\n' ' ')"
exec /home/claude/work/slot-art.sh node tools/forest/art-studio.js $O tests/_dragoon-ults.js $F
