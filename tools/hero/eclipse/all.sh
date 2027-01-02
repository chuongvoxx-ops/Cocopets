# every stage after the cutting (st1, st2); stops at the first error
set -e; cd /tmp/w-raven5/py; for c in "st3.py" "st4b.py ${TPU:-436} 420 2" "st5.py" "st7.py" "st8.py"; do python3 $c > /tmp/w-raven5/log.txt 2>&1 || { tail -5 /tmp/w-raven5/log.txt; exit 1; }; grep -E 'neck|packed|light \(|neck |packed|points|miss|sheets \[|^file|aura' /tmp/w-raven5/log.txt || true; done
