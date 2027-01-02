# rank I, every stage after seg.py; stops at the first error
set -e; cd /tmp/w-nova/py; for c in "n1.py" "n2.py" "n3.py ${N:-42000}" "st4b.py ${TPU:-362} 330 1" "st5.py" "st7.py" "st7b.py" "st8.py"; do python3 $c > /tmp/w-nova/log.txt 2>&1 || { tail -5 /tmp/w-nova/log.txt; exit 1; }; grep -E 'light \(|points|missed|sheets \[|^file|drawn in' /tmp/w-nova/log.txt || true; done
