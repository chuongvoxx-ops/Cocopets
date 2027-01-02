#!/bin/bash
# the change of jobs in the studio: tests/change.sh out.png 'a:{"strip":[0,15,14]}' ; JOBFILES="more files" JOBS='["dancer"]' for real jobs ; STUDIO=another tree, whose art kit is used
R=$(cd "$(dirname "$0")/.." && pwd); J=$R/src/js; L=""; for f in 31y0-hero-model 31y1-hero-assassin 31y1b-hero-raven 31y2-hero-moves 31y5-hero-art 31y3-hero 31y6-hero-more-moves 31y7-hero-party 31y8-hero-encore 31y8b-hero-encore-earth 31y4-hero-fight 31yj1-hero-jobs 31yj2-party-fx 31yj3-hero-job-fight 31yj5-hero-change; do L="$L $J/$f.js"; done
L="$L $R/assets/hero/a1.js $R/assets/hero/a3.js $R/assets/hero/a5.js"   # (v736, v739, v742: her bodies of rank I, III and V)
echo "window.__JOBS=${JOBS:-[\"dummy\"]};" > /tmp/w-jobs/_jobs.js; SHOTS="$2" exec /home/claude/work/slot-art.sh node ${STUDIO:-$R}/tools/forest/art-studio.js "$1" $R/tests/_change-stage.js $J/02c-ability.js $R/tests/_change-pre.js $L $R/tests/_job-dummy.js $JOBFILES /tmp/w-jobs/_jobs.js
