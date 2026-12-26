#!/bin/bash
# go.sh out W H Z cols ox oy cells.json   the real materials and the kit's light, on the processor (after aur-mons' tool)
N=/home/claude/work/aur/guard2/w/nat; o=$1; W=$2; H=$3; Z=$4; C=$5; OX=$6; OY=$7; J="$8"; t=$(mktemp -d); B=${BAND:-aurobs}; G=${BG:-$N/bg.png}
node $N/dump.js $t/a.bin $N/shader.inc $W $H $Z $B $OX $OY "$J" || exit 1
if [ $N/shader.inc -nt $N/r -o $N/r.cpp -nt $N/r ]; then g++ -O2 -ffast-math -fno-finite-math-only -std=c++17 -w -o $N/r $N/r.cpp 2>&1 | grep -E "error" | head -20; fi
nice -n 10 $N/r $t/a.bin $t/o.raw && python3 $N/comp.py $t/o.raw $o $C $Z $OX $OY "$J" $G; rm -r $t
