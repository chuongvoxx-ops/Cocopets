#!/usr/bin/env python3
"""v601 (Armour II): print the forty catalogue rows of src/js/03b2b-armour30.js (ARM40_ITEMS) from the kit's v3 manifest
and the packed rectangles armour30-pack.py --set 40 wrote (tools/armour40-frames.json). Every field comes from the data:
the id, code, family, name, rank (its index in the manifest's ranks), role, materials, description, suggested headgear,
the kit's source rectangles [chest, left, right], the packed ones, and the fit numbers.

usage: python3 -I tools/armour40-rows.py KIT_DIR
"""
import json, os, sys
kit = sys.argv[1]
db = json.load(open(os.path.join(kit, 'armour-40.json')))
fr = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'armour40-frames.json')))
P = ('chest', 'left', 'right')
rows = []
for i in db['items']:
    pk = fr[i['family']]['frames'][i['id']]
    f = i['fit']
    row = [i['id'], i['code'], i['family'], i['name'], db['ranks'].index(i['rank']), i['role'], i['materials'], i['description'], i['stylePair'],
           [i['frames'][p] for p in P], [pk[p] for p in P], [f['centreDepth'], f['heightPerWidth'], f['shoulderScale']]]
    rows.append('  ' + json.dumps(row, ensure_ascii=True, separators=(', ', ': ')))
print(',\n'.join(rows))
