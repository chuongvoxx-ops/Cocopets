#!/bin/bash
R=$(cd "$(dirname "$0")/.." && pwd); J=$R/src/js; SHOTS="$2" exec /home/claude/work/slot-art.sh node $R/tools/forest/art-studio.js "$1" $R/tests/_herofx-mat.js $J/32a-earth-hd.js $J/31y7a-fire-film.js $J/20b8-hfx.js $J/31y9a0-hero-smoke-film.js $J/31y9a-hero-ink-pen.js
