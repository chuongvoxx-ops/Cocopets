#!/bin/bash
# Gharaal in the studio: _gh-run.sh out.png shotfile [sheet]
cd "$(dirname "$0")/.."; P=/tmp/w-gharaal/pre-$$.js; echo 'window.__LBS = window.__LBS || 0; var st = null, reduceMotion = false;' > $P; [ -n "$LOW" ] && echo 'st = { lowFx: true };' >> $P; [ -n "$CALM" ] && echo 'reduceMotion = true;' >> $P
SHOTS="$(cat $2)" /home/claude/work/slot-art.sh node tools/forest/art-studio.js $1 ${3:-tests/_gh-sheet.js} $P ${PRE:-} src/js/31a-hd-stage.js src/js/4060-lib-boss-kit.js src/js/4061-lib-boss-air.js src/js/4064-lib-boss-form.js tests/_gh-stubs.js src/js/20zx-rift-fiend-basilica-3.js $(ls src/js/427*.js) 2>&1 | grep -v "proxy\|accounts\|Allowed\|If a host\|Use the Read\|^$\|fonts" | tail -45 | cut -c1-2200
rm -f $P
