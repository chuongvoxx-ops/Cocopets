#!/usr/bin/env python3
"""Ancient Forest: the survey (tools/forest/Ancient_Forest.json, the user's design data) -> the game's one runtime dataset
(src/js/30a-forest-data.js, const AF_DATA). Standard library only.

    python3 tools/forest-import.py tools/forest/Ancient_Forest.json            # writes src/js/30a-forest-data.js
    python3 tools/forest-import.py tools/forest/Ancient_Forest.json --out F    # writes F instead
    python3 tools/forest-import.py tools/forest/Ancient_Forest.json --check    # exit 1 if the committed file differs

What it does, once, here, never in the game:
  * re-runs every check of the kit's own verifier on the source (the import fails if the survey is broken);
  * maps the survey's design metres to the engine's axes: +X east = tile x, +Y south = tile y, Z up kept in metres.
        tile = (metre + OFF) * S        S = 0.5 tiles a metre (1 tile = 2 m), OFF = (26, 35) m, the map 656 x 704 tiles
    The district origin is added to local X, Y here (passage spines are global already), so every coordinate in AF_DATA
    is a final map coordinate. See docs/FOREST.md for why S is 0.5;
  * gives everything a stable id and a stable index (districts, pads, links, seams, home slots, traps, gather patches,
    devices, jump courses, passages, species, bosses, moves): the order of the survey, which never changes.
Deterministic: all coordinates go through whole centimetres and whole thousandths of a tile (integers), lengths through
integer square roots, and the text is written in one fixed order, so two runs are byte for byte the same on any machine
(tests/_forest-data.js runs it again and compares).
"""
import collections, hashlib, json, math, os, sys
from decimal import Decimal, ROUND_HALF_UP

VERSION = 1
S_NUM, S_DEN = 1, 2            # tiles per metre = 1/2
OFF_M = (26, 35)               # metres added before scaling: the region sits inside the map with a rim to spare
MAP_W, MAP_H = 656, 704        # tiles (multiples of 16: the streaming sectors)
SECTOR = 16
MILLI_PER_CM = 1000 * S_NUM // (100 * S_DEN)   # thousandths of a tile in a centimetre (5)
assert MILLI_PER_CM * 100 * S_DEN == 1000 * S_NUM, 'S must give whole thousandths of a tile a centimetre'
PADS = 'ABCDEFGHIJKLMNOP'
EL_KEYS = {'Water': 'water', 'Ice': 'ice', 'Earth': 'earth', 'Fire': 'fire', 'Wind': 'wind', 'Thunder': 'thunder', 'Light': 'light', 'Dark': 'dark'}   # the engine's eight (E8, 02c)
HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_OUT = os.path.join(os.path.dirname(HERE), 'src', 'js', '30a-forest-data.js')


class Raw(str):
    """a number already written out (kept as text so nothing re-formats it)"""


def cm(v, exact=True):
    """a survey number (metres, a Decimal) in whole centimetres"""
    d = Decimal(v) * 100
    q = d.to_integral_value(rounding=ROUND_HALF_UP)
    if exact:
        assert d == q, ('a survey coordinate finer than a centimetre', v)
    return int(q)


def fx(n, den):
    """the integer n / den written as the shortest decimal (den a power of ten)"""
    sign = '-' if n < 0 else ''
    n = abs(n)
    whole, frac = divmod(n, den)
    if not frac:
        return Raw(sign + str(whole))
    digits = len(str(den)) - 1
    return Raw(sign + str(whole) + '.' + str(frac).rjust(digits, '0').rstrip('0'))


def tile_milli(c, axis):
    return (c + OFF_M[axis] * 100) * MILLI_PER_CM


def T(c, axis):
    """centimetres east / south -> tiles (text)"""
    return fx(tile_milli(c, axis), 1000)


def D(c):
    """a length or an offset in centimetres -> tiles (text), no origin"""
    return fx(c * MILLI_PER_CM, 1000)


def Z(c):
    """centimetres up -> metres (text)"""
    return fx(c, 100)


def js(o):
    if isinstance(o, Raw):
        return str(o)
    if isinstance(o, bool):
        return 'true' if o else 'false'
    if o is None:
        return 'null'
    if isinstance(o, int):
        return str(o)
    if isinstance(o, Decimal):
        t = format(o.normalize(), 'f')
        return t
    if isinstance(o, float):
        raise TypeError('a float reached the writer: use Raw text or Decimal')
    if isinstance(o, str):
        return json.dumps(o, ensure_ascii=True)
    if isinstance(o, (list, tuple)):
        return '[' + ','.join(js(v) for v in o) + ']'
    if isinstance(o, dict):
        return '{' + ','.join((k if k.isidentifier() else json.dumps(k)) + ':' + js(v) for k, v in o.items()) + '}'
    raise TypeError(type(o))


def connected(nodes, edges):
    nodes = set(nodes)
    seen = {min(nodes)}
    while True:
        old = len(seen)
        for a, b in edges:
            if {a, b} <= nodes and {a, b} & seen:
                seen.update([a, b])
        if old == len(seen):
            break
    assert nodes == seen, ('unreachable', sorted(nodes - seen))


def verify_source(world):
    """the kit's verify_forest.py, check for check (on the survey as it was given)"""
    districts = {z['id']: z for z in world['districts']}
    passages = world['passages']
    assert set(districts) == set(range(1, 13))
    assert len({tuple(sorted(e['areas'])) for e in passages}) == len(passages) == 23
    pairs = [e['areas'] for e in passages]
    connected(districts, pairs)
    for e in passages:
        assert e['grade'] < Decimal('0.32')
        for j, area in enumerate(e['areas']):
            z = districts[area]
            pad = e['gates'][j]
            assert z['gatePads'][str(e['areas'][1 - j])] == pad
            x, y, h = z['pads'][pad]
            u, v = z['origin']
            assert [Decimal(q) for q in e['spine'][0 if j == 0 else -1]] == [x + u, y + v, h]
    slots, sites, monsters, elements = [], [], set(), set()
    dist = lambda p, q: math.dist([float(a) for a in p], [float(b) for b in q])
    for z in districts.values():
        assert list(z['pads']) == list(PADS)
        counts = collections.Counter(e['kind'] for e in z['links'])
        assert counts['traverse'] == counts['jump'] == 3
        connected(z['pads'], [e['ab'] for e in z['links'] if e['kind'] == 'path'])
        assert len(z['habitats']) == 12 and sum(h['rich'] for h in z['habitats']) == 2
        assert 60 <= z['population'] == sum(h['count'] for h in z['habitats']) <= 80
        assert len(z['traps']) == len(z['gather']) == 6
        paths = {l['ab'] for l in z['links'] if l['kind'] == 'path'}
        for t in z['traps']:
            assert t['on'] in paths and t['type'] in world['traps']
            for l in z['links']:
                for p in l.get('sockets', []) + l.get('landings', []):
                    assert dist(p, t['at']) >= 6
        for h in z['habitats']:
            assert len(h['slots']) == h['count']
            assert h['id'] == 'AF%02d-%s' % (z['id'], h['pad'])
            for i, s in enumerate(h['slots']):
                assert s['id'] == '%s-%02d' % (h['id'], i + 1)   # (the id rule the game rebuilds ids from)
            for l in z['links']:
                for p in l.get('sockets', []):
                    assert dist(p, h['ore']) >= 4
            sites.append(h['id'])
            slots.extend(s['id'] for s in h['slots'])
            monsters.add(h['monster'])
            elements.add(h['element'])
    assert len(slots) == len(set(slots)) == 880
    assert len(sites) == len(set(sites)) == 144
    assert len(elements) == 8 and elements == set(world['gemRoles']) == set(EL_KEYS)
    assert len(monsters) == 7 and monsters == {m['name'] for m in world['species']}
    assert len(world['bosses']) == 7 and world['designDefaults']['bossCap'] == 3
    for b in world['bosses']:
        connected(b['homes'], pairs)
        assert len(b['moves']) == 6
        assert all(b['name'] in districts[n]['possibleBosses'] for n in b['homes'])
    assert len({a['name'] for b in world['bosses'] for a in b['moves']}) == 42
    return dict(districts=12, passages=23, seams=len(sites), slots=len(slots), traps=sum(len(z['traps']) for z in districts.values()), species=len(monsters), bosses=7, moves=42)


def ident(name):
    return ''.join(ch for ch in name.lower() if ch.isalpha())


def isqrt_len(pts):
    """a polyline's plan length in thousandths of a tile (whole numbers all the way)"""
    tot = 0
    for a, b in zip(pts, pts[1:]):
        tot += math.isqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)
    return tot


def build(world):
    sp_names = [m['name'] for m in world['species']]
    el_names = list(world['gemRoles'])
    xs, ys = [], []

    def P3(p, org=(0, 0)):
        """a survey point [x, y, z] (local with its district's origin, or global) -> [tile x, tile y, metres up] and its milli-tile pair"""
        cx, cy, cz = cm(p[0]) + org[0], cm(p[1]) + org[1], cm(p[2], exact=False)
        mx, my = tile_milli(cx, 0), tile_milli(cy, 1)
        xs.append(mx); ys.append(my)
        return [T(cx, 0), T(cy, 1), Z(cz)], (mx, my)

    out_d, n_slot, n_site, n_trap, n_dev, n_jump, n_pad = [], 0, 0, 0, 0, 0, 0
    for z in world['districts']:
        key = 'AF%02d' % z['id']
        org = (cm(z['origin'][0]), cm(z['origin'][1]))
        pads, pad_mm = {}, {}
        for k in PADS:
            pads[k], pad_mm[k] = P3(z['pads'][k], org)
        links, nj, nt = [], 0, 0
        for l in z['links']:
            a, b = l['ab'][0], l['ab'][1]
            if l['kind'] == 'path':
                links.append({'ab': l['ab'], 'k': 'p', 'len': fx(isqrt_len([pad_mm[a], pad_mm[b]]), 1000)})
            elif l['kind'] == 'jump':
                nj += 1
                land = [P3(p, org) for p in l['landings']]
                links.append({'ab': l['ab'], 'k': 'j', 'id': '%s-J%d' % (key, nj), 'ix': n_jump, 'gap': l['gapFractions'],
                              'len': fx(isqrt_len([pad_mm[a]] + [m for _, m in land] + [pad_mm[b]]), 1000), 'land': [p for p, _ in land]})
                n_jump += 1
            else:
                nt += 1
                sock = [P3(p, org) for p in l['sockets']]
                links.append({'ab': l['ab'], 'k': 't', 'id': '%s-V%d' % (key, nt), 'ix': n_dev, 'name': l['name'],
                              'len': fx(isqrt_len([m for _, m in sock]), 1000), 'apexZ': Z(cm(l['apexZ'], exact=False)), 'sock': [p for p, _ in sock]})
                n_dev += 1
        assert nj == 3 and nt == 3 and [l['name'] for l in z['links'] if l['kind'] == 'traverse'] == z['devices']
        habs = []
        for h in z['habitats']:
            habs.append({'id': h['id'], 'ix': n_site, 'pad': h['pad'], 'sp': sp_names.index(h['monster']), 'el': el_names.index(h['element']), 'rich': 1 if h['rich'] else 0,
                         'ore': P3(h['ore'], org)[0], 'pack': P3(h['packCentre'], org)[0], 's0': n_slot,
                         'slots': [[D(cm(s['offsetXY'][0])), D(cm(s['offsetXY'][1])), s['refillS']] for s in h['slots']]})
            n_site += 1; n_slot += len(h['slots'])
        traps = []
        for i, t in enumerate(z['traps']):
            traps.append({'id': '%s-T%d' % (key, i + 1), 'ix': n_trap, 'on': t['on'], 'type': t['type'], 'at': P3(t['at'], org)[0]})
            n_trap += 1
        gather = [{'id': '%s-G%d' % (key, i + 1), 'pad': g['pad'], 'type': g['type']} for i, g in enumerate(z['gather'])]
        water = [[T(cm(p[0]) + org[0], 0), T(cm(p[1]) + org[1], 1)] for p in z['water']]
        ox, oy = tile_milli(org[0], 0), tile_milli(org[1], 1)
        xs.extend([ox, ox + 320 * 100 * MILLI_PER_CM]); ys.extend([oy, oy + 240 * 100 * MILLI_PER_CM])
        out_d.append({
            'id': z['id'], 'key': key, 'name': z['name'], 'band': z['band'], 'pad0': n_pad,
            'plot': [T(org[0], 0), T(org[1], 1), D(320 * 100), D(240 * 100)],
            'centre': [T(cm(z['centre'][0]), 0), T(cm(z['centre'][1]), 1)],
            'altM': z['altitudeM'], 'riseM': z['riseM'], 'arena': z['arena'], 'arenaR': D(cm(z['arenaRadiusM'])), 'camp': z['camp'],
            'colour': z['colour'], 'vista': z['vista'], 'route': z['route'], 'secret': z['secret'], 'flora': z['flora'],
            'bosses': [ident(n) for n in z['possibleBosses']], 'gates': {str(k): v for k, v in z['gatePads'].items()}, 'pop': z['population'],
            'pads': pads, 'links': links, 'habitats': habs, 'traps': traps, 'gather': gather, 'water': water,
        })
        n_pad += 16
    out_p = []
    for i, e in enumerate(world['passages']):
        sp = [P3(p) for p in e['spine']]
        out_p.append({'id': 'AFP%02d' % (i + 1), 'ix': i, 'name': e['name'], 'a': e['areas'][0], 'b': e['areas'][1], 'ga': e['gates'][0], 'gb': e['gates'][1],
                      'grade': e['grade'], 'len': fx(isqrt_len([m for _, m in sp]), 1000), 'spine': [p for p, _ in sp]})
    assert min(xs) >= 8000 and min(ys) >= 8000 and max(xs) <= (MAP_W - 8) * 1000 and max(ys) <= (MAP_H - 8) * 1000, ('the region must sit inside the map with a rim', min(xs), max(xs), min(ys), max(ys))
    species = [{'id': ident(m['name']), 'mon': 'af' + ident(m['name']), 'name': m['name'], 'el': EL_KEYS[m['element']], 'part': m['part'], 'slot': m['slot'].lower(), 'behaviour': m['behaviour']} for m in world['species']]
    traps = {k: {'name': t['name'], 'tell': t['tellS'], 'active': t['activeS'], 'reset': t['resetS'], 'effect': t['effect']} for k, t in world['traps'].items()}
    bosses = []
    for bi, b in enumerate(world['bosses']):
        bid = ident(b['name'])
        bosses.append({'id': bid, 'ix': bi, 'name': b['name'], 'kind': b['kind'], 'el': EL_KEYS[b['element']], 'homes': b['homes'], 'trail': b['trail'], 'trophy': b['trophy'],
                       'moves': [{'id': '%s%d' % (bid, mi + 1), 'ix': bi * 6 + mi, 'name': m['name'], 'w': m['windup'], 'a': m['active'], 'r': m['recovery'], 'cd': m['cooldown'], 'p': m['power'],
                                  'tell': m['tell'], 'attack': m['attack'], 'counter': m['counter']} for mi, m in enumerate(b['moves'])]})
    dd = world['designDefaults']
    counts = {'districts': len(out_d), 'pads': n_pad, 'passages': len(out_p), 'sites': n_site, 'slots': n_slot, 'traps': n_trap, 'devices': n_dev, 'jumps': n_jump, 'species': len(species), 'bosses': len(bosses), 'moves': sum(len(b['moves']) for b in bosses)}
    assert counts == {'districts': 12, 'pads': 192, 'passages': 23, 'sites': 144, 'slots': 880, 'traps': 72, 'devices': 36, 'jumps': 36, 'species': 7, 'bosses': 7, 'moves': 42}, counts
    return collections.OrderedDict([
        ('v', VERSION), ('schema', 'cocopets.ancient-forest.runtime.v1'), ('source', world['schema']),
        ('S', fx(1000 * S_NUM // S_DEN, 1000)), ('OFF', list(OFF_M)), ('MW', MAP_W), ('MH', MAP_H), ('SECTOR', SECTOR),
        ('counts', counts),
        ('defaults', {'oreS': dd['regularOreS'], 'richOreS': dd['richOreS'], 'herbS': dd['herbsS'], 'mineHitsS': dd['harvestHitsS'], 'bossCap': dd['bossCap'], 'flightHP': dd['flightHP'],
                      'pursuitS': dd['pursuitS'], 'clashChance': dd['clashChance'], 'clashLimitS': dd['clashLimitS'], 'clashCooldownS': dd['clashCooldownS'],
                      'repopS': dd['repopulateDelayS'], 'bossReplaceS': dd['bossReplaceS'], 'calmRoamS': dd['calmRoamS']}),
        ('elements', [EL_KEYS[e] for e in el_names]), ('gems', [world['gemRoles'][e] for e in el_names]),
        ('species', species), ('trapTypes', traps), ('bosses', bosses), ('districts', out_d), ('passages', out_p),
    ])


def coord_hash(data):
    """a fingerprint of every coordinate and id in the dataset, in file order (the test recomputes it from the parsed file)"""
    h = hashlib.sha256()

    def add(*a):
        h.update(('|'.join(str(v) for v in a) + '\n').encode('ascii'))
    for d in data['districts']:
        add('D', d['key'], *d['plot'], *d['centre'], d['arenaR'])
        for k in PADS:
            add('P', d['key'], k, *d['pads'][k])
        for l in d['links']:
            add('L', d['key'], l['ab'], l['k'], l['len'], *(v for p in l.get('land', []) + l.get('sock', []) for v in p), l.get('apexZ', ''))
        for hb in d['habitats']:
            add('H', hb['id'], *hb['ore'], *hb['pack'], *(v for s in hb['slots'] for v in s))
        for t in d['traps']:
            add('T', t['id'], *t['at'])
        for p in d['water']:
            add('W', d['key'], *p)
    for e in data['passages']:
        add('S', e['id'], e['len'], *(v for p in e['spine'] for v in p))
    return h.hexdigest()


def render(data, src_sha):
    L = []
    L.append('/* ---------- AF_DATA: the Ancient Forest survey as the game uses it. GENERATED by tools/forest-import.py from')
    L.append('   tools/forest/Ancient_Forest.json (sha256 %s). Do not edit by hand: change the survey or the importer and' % src_sha)
    L.append('   run it again (tests/_forest-data.js fails if this file and the importer disagree).')
    L.append('   Every x, y is a final map coordinate in tiles (tile = (metre + OFF) * S; +x east, +y south), every z is metres up (absolute).')
    L.append('   Offsets and lengths are tiles; times are seconds. A home slot is [dx, dy, refill s] from its pack centre, its id')
    L.append("   `${habitat.id}-${String(n + 1).padStart(2, '0')}` and its index habitat.s0 + n. Engineering notes: docs/FOREST.md ---------- */")
    L.append('const AF_DATA = {')
    for k, v in data.items():
        if k == 'districts':
            L.append('  districts: [')
            for d in v:
                L.append('    {' + ','.join('%s:%s' % (kk, js(vv)) for kk, vv in d.items() if kk not in ('pads', 'links', 'habitats', 'traps', 'gather', 'water')) + ',')
                L.append('      pads: ' + js(d['pads']) + ',')
                L.append('      links: [')
                for l in d['links']:
                    L.append('        ' + js(l) + ',')
                L.append('      ],')
                L.append('      habitats: [')
                for hb in d['habitats']:
                    L.append('        ' + js(hb) + ',')
                L.append('      ],')
                L.append('      traps: ' + js(d['traps']) + ',')
                L.append('      gather: ' + js(d['gather']) + ',')
                L.append('      water: ' + js(d['water']) + ' },')
            L.append('  ],')
        elif k in ('species', 'bosses', 'passages'):
            L.append('  %s: [' % k)
            for it in v:
                if k == 'bosses':
                    L.append('    {' + ','.join('%s:%s' % (kk, js(vv)) for kk, vv in it.items() if kk != 'moves') + ', moves: [')
                    for m in it['moves']:
                        L.append('      ' + js(m) + ',')
                    L.append('    ] },')
                else:
                    L.append('    ' + js(it) + ',')
            L.append('  ],')
        elif k == 'trapTypes':
            L.append('  trapTypes: {')
            for kk, vv in v.items():
                L.append('    %s: %s,' % (kk, js(vv)))
            L.append('  },')
        else:
            L.append('  %s: %s,' % (k, js(v)))
    L.append('  coordSha: %s,' % js(coord_hash(data)))
    L.append('};')
    return '\n'.join(L) + '\n'


def main(argv):
    args = [a for a in argv[1:] if not a.startswith('--')]
    if not args:
        print(__doc__)
        return 2
    src = args[0]
    out = argv[argv.index('--out') + 1] if '--out' in argv else DEFAULT_OUT
    if '--out' in argv:
        args.remove(out)
    with open(src, 'rb') as f:
        raw = f.read()
    world = json.loads(raw.decode('utf-8'), parse_float=Decimal)
    got = verify_source(world)
    text = render(build(world), hashlib.sha256(raw).hexdigest())
    if '--check' in argv:
        with open(out, encoding='utf-8') as f:
            same = f.read() == text
        print('forest-import --check: %s' % ('up to date' if same else 'DIFFERS from ' + out))
        return 0 if same else 1
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    print('forest-import: %(districts)d districts, %(passages)d passages, %(seams)d seams, %(slots)d slots, %(traps)d traps, %(species)d species, %(bosses)d bosses, %(moves)d moves' % got)
    print('wrote %s (%d bytes)' % (out, len(text.encode('utf-8'))))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
