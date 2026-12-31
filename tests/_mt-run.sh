#!/bin/bash
# Regolith in the studio: _mt-run.sh out.png shotfile [sheet]
cd "$(dirname "$0")/.."; P=/tmp/mt-pre-$$.js; echo 'window.__LBS = window.__LBS || 0; var st = null, reduceMotion = false;' > $P
MODS="${MODS:-}"; SHOTS="$(cat $2)" /home/claude/work/slot-art.sh node tools/forest/art-studio.js $1 ${3:-tests/_mt-sheet.js} $P ${PRE:-} src/js/31a-hd-stage.js src/js/4060-lib-boss-kit.js src/js/4061-lib-boss-air.js src/js/4064-lib-boss-form.js $(ls src/js/415*.js) 2>&1 | grep -v "proxy\|accounts\|Allowed\|If a host\|Use the Read\|^$\|fonts" | tail -45 | cut -c1-900
rm -f $P
