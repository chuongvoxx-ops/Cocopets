# every stage after the cutting (st1, st2); stops at the first error
set -e; cd /tmp/w-tripo/py; for c in "st3.py 79000" "st4b.py ${TPU:-465} 420 2" "st5.py" "st7.py" "st8.py"; do python3 $c > /tmp/w-tripo/log.txt 2>&1 || { tail -5 /tmp/w-tripo/log.txt; exit 1; }; grep -E 'light \(|neck \[|packed|points|miss|sheets \[|^file' /tmp/w-tripo/log.txt || true; done; node ../dec.js
