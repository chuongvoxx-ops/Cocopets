#!/bin/bash
# tests/_pet-lance.sh out.png '<arg json>'  (or SHOTS='a:{..};b:{..}')     the four pet ultimates in the studio (see _pet-lance.js)
cd "$(dirname "$0")/.."; O=$1; [ -n "$2" ] && export SHOTS="${SHOTS:-a:$2}"; J=src/js
exec /home/claude/work/slot-art.sh node tools/forest/art-studio.js $O tests/_pet-lance.js $J/31a-hd-stage.js $J/32a-earth-hd.js $J/31y7a-fire-film.js $J/20b8-hfx.js $J/31y9a0-hero-smoke-film.js $J/31y9a-hero-ink-pen.js $J/31ym3-dragoon-ice.js $J/31ym3b-dragoon-wyvern.js $J/31ym4-dragoon-fight.js $J/31ym5-dragoon-show.js $J/31ym6a-dragoon-heaven.js $J/31ym8-pet-lance.js $J/31ym8b-pet-lance-moves.js $J/31ym8c-pet-lance-strong.js
