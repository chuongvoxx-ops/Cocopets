#!/bin/bash
# the Assassin's moves in the studio (tests/_herofx-stage.js): tests/herofx.sh out.png 'a:{"m":"h_mark","strip":[0,12,12]}'
R=$(cd "$(dirname "$0")/.." && pwd); J=$R/src/js; L=""; for f in 31y0-hero-model 31y1-hero-assassin 31y1b-hero-raven 31y2-hero-moves 31y5-hero-art 31y3-hero 31y7a-fire-film 20b8-hfx 31y6-hero-more-moves 31y7-hero-party 31y8-hero-encore 31y8b-hero-encore-earth; do L="$L $J/$f.js"; done
L="$L $R/assets/hero/a1.js $R/assets/hero/a3.js $R/assets/hero/a5.js"   # (v736, v739, v742: her bodies of rank I, III and V)
[ -n "$BOY" ] && L="$J/31y0d-hero-boy.js $L $R/assets/hero/boy1.js $R/assets/hero/boy3.js $R/assets/hero/boy5.js $R/assets/hero/b1.js $R/assets/hero/b3.js $R/assets/hero/b5.js"
# JOBS=1: the Dancer and the Sage too (job in the row)
D=""; [ -n "$JOBS" ] && D="$J/31a-hd-stage.js $J/31yj1-hero-jobs.js $J/31yj2-party-fx.js $J/31yj3-hero-job-fight.js $J/31yj5-hero-change.js $R/assets/hero/dancer-clips.js $R/assets/hero/dancer-g5.js $R/assets/hero/sage-g5.js $(ls $J/31yk*.js $J/31yl*.js | tr '\n' ' ')"
N=$(ls $J/31y9*-hero-*.js 2>/dev/null); SHOTS="$2" exec /home/claude/work/slot-art.sh node $R/tools/forest/art-studio.js "$1" ${SHEETJS:-$R/tests/_herofx-stage.js} $J/02c-ability.js $R/tests/_change-pre.js $J/32a-earth-hd.js $L $N $J/31y4-hero-fight.js $D
