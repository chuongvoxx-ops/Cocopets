#!/bin/bash
# tests/_dancer-stage.sh out.png '<arg json>' ['name:<arg json>;name2:...' as SHOTS]     the Dancer's powers on a small stage in the studio (see _dancer-stage.js)
cd "$(dirname "$0")/.."; O=$1; [ -n "$2" ] && export SHOTS="${SHOTS:-a:$2}"
F="src/js/31a-hd-stage.js src/js/32a-earth-hd.js src/js/31y7a-fire-film.js src/js/20b8-hfx.js assets/hero/dancer-clips.js assets/hero/dancer-${LOOK:-g5}.js src/js/31yj2-party-fx.js src/js/31yk1-dancer-body.js src/js/31yk2-dancer-moves.js src/js/31yk3-dancer-pen.js src/js/31yk5-dancer-things.js src/js/31yk6-dancer-fight.js src/js/31yk7-dancer-show.js"
exec /home/claude/work/slot-art.sh node tools/forest/art-studio.js $O tests/_dancer-stage.js $F
