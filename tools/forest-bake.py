#!/usr/bin/env python3
"""Ancient Forest: the terrain bake. AF_DATA (src/js/30a-forest-data.js, the imported survey) -> src/js/30c-forest-terrain.js
(const AF_TERRAIN): the region's one fixed ground. Standard library only; nothing here runs in the game, and the game never
generates ground: it decodes this file (30d-forest-world.js).

    python3 tools/forest-bake.py            # writes src/js/30c-forest-terrain.js
    python3 tools/forest-bake.py --out F    # writes F instead
    python3 tools/forest-bake.py --check    # exit 1 if the committed file differs from a fresh bake
    python3 tools/forest-bake.py --stats    # the sizes and the checks, nothing written

THE SKELETON (wave 0). Every anchor of the survey gets ground to stand on, at its own height, on the first day:
  * pads: shaped discs (A..L 18 m = 9 tiles, the junctions N O P 10 m = 5 tiles, the arena M a true circle of 21 m = 10.5 tiles);
  * walk links: straight strips pad centre to pad centre, 14 m wide at the pads and 9 m between them;
  * the 23 passages: strips along a smooth curve through their spine points (12 m at the gates, 8 m between, every third one
    narrowing to 5 m in its middle), with a flat landing at each inner spine point;
  * jump links: a shelf at each landing centre of the survey (a sloped perch along the course, so a lip is never more than a
    metre above the last), open air between them (a gap corridor a hop crosses and a walker cannot);
  * water: the survey's water line as open water where no ground was laid.
  Everything else is solid (deep forest, rock): no invisible wall, nothing walkable that was not authored.
HEIGHT. One height a walkable tile, in quarter metres (Q = 4 a metre). A link keeps its pads' heights over a flat core at
  each end and ramps between at no more than GMAX (0.36: 0.72 m a tile); inside a pad the ground follows the ramps of the
  exits it faces and is flat between them. The engine's step rule (30d): a neighbouring tile up to STEP (4 quarters, 1 m)
  higher or lower is walked; more is a ledge going up and a drop going down. Nothing is smoothed afterwards: where two
  strips part at different heights the seam between them is a real ledge.
SHAPING (pass 1 and 2) replaces the skeleton's shapes through tools/forest/shape.json (per link: centre-line offsets, widths,
  shoulders, landings; shelf footprints; underpass and overlap patches; dressing) without moving any anchor: the checks
  below (and tests/_forest-terrain.js on the written file) hold for every bake.
Deterministic: integers and IEEE doubles with + - * / sqrt only (no trigonometry, no library randomness), one fixed order,
  so two runs are byte for byte the same on any machine.
"""
import hashlib, json, math, os, sys
from decimal import Decimal

VERSION = 1
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, 'src', 'js', '30a-forest-data.js')
SHAPE = os.path.join(HERE, 'forest', 'shape.json')
DEFAULT_OUT = os.path.join(ROOT, 'src', 'js', '30c-forest-terrain.js')
PADS = 'ABCDEFGHIJKLMNOP'
Q = 4                      # height units a metre
STEP = 4                   # the walk rule: a neighbour up to this many units higher or lower is a step, not a ledge
GMAX = 0.36                # steepest authored ramp (rise over run); 0.72 m a tile
R_PAD, R_JUNC, R_ARENA = 9.0, 5.0, 10.5
CORE_PAD, CORE_JUNC, CORE_ARENA = 5.5, 3.0, 10.5      # the flat middle a link leaves alone, if its grade allows
K_SOLID, K_PAD, K_JUNC, K_ARENA, K_PATH, K_PASS, K_SHELF, K_WATER, K_GAP = 0, 1, 2, 3, 4, 5, 6, 7, 8
WALK = (0, 1, 1, 1, 1, 1, 1, 0, 0)
SAMPLE = 0.25              # tiles between centre-line samples


# ---------------------------------------------------------------- reading AF_DATA (a JS object literal)
def parse_js(text):
    """the object literal after `const AF_DATA =`: unquoted keys, double-quoted strings, numbers, arrays; numbers as Decimal"""
    i = text.index('const AF_DATA = ') + len('const AF_DATA = ')
    n = len(text)

    def ws(i):
        while i < n and text[i] in ' \t\r\n':
            i += 1
        return i

    def val(i):
        i = ws(i)
        c = text[i]
        if c == '{':
            o = {}
            i = ws(i + 1)
            while text[i] != '}':
                if text[i] == '"':
                    k, i = string(i)
                else:
                    j = i
                    while text[j] not in ':  \t\n':
                        j += 1
                    k, i = text[i:j], j
                i = ws(i)
                assert text[i] == ':', text[i - 20:i + 20]
                v, i = val(i + 1)
                o[k] = v
                i = ws(i)
                if text[i] == ',':
                    i = ws(i + 1)
            return o, i + 1
        if c == '[':
            a = []
            i = ws(i + 1)
            while text[i] != ']':
                v, i = val(i)
                a.append(v)
                i = ws(i)
                if text[i] == ',':
                    i = ws(i + 1)
            return a, i + 1
        if c == '"':
            return string(i)
        j = i
        while text[j] not in ',]} \t\r\n':
            j += 1
        t = text[i:j]
        if t in ('true', 'false', 'null'):
            return {'true': True, 'false': False, 'null': None}[t], j
        return Decimal(t), j

    def string(i):
        j = i + 1
        out = []
        while text[j] != '"':
            if text[j] == '\\':
                out.append(json.loads('"' + text[j:j + (6 if text[j + 1] == 'u' else 2)] + '"'))
                j += 6 if text[j + 1] == 'u' else 2
            else:
                out.append(text[j])
                j += 1
        return ''.join(out), j + 1

    return val(i)[0]


def f(v):
    return float(v)


# ---------------------------------------------------------------- small deterministic helpers
def hyp(x, y):
    return math.sqrt(x * x + y * y)


def hash32(a, b=0):
    h = (a * 0x9E3779B1 + b * 0x85EBCA6B + 0x27D4EB2F) & 0xFFFFFFFF
    h ^= h >> 15
    h = (h * 0x2C1B3C6D) & 0xFFFFFFFF
    h ^= h >> 12
    h = (h * 0x297A2D39) & 0xFFFFFFFF
    h ^= h >> 15
    return h


DIRS = [(0.6, 0.8), (0.8, -0.6), (-0.28, 0.96), (0.96, 0.28), (-0.8, 0.6), (-0.6, -0.8), (0.352, 0.936), (-0.936, 0.352)]   # unit vectors with exact squares


def lobe(pad_ix, ux, uy):
    """a pad's edge: its radius times this, a slow lobed wobble of +-9 % (the arena is a true circle and never asks)"""
    h = hash32(pad_ix, 77)
    e1, e2, e3 = DIRS[h & 7], DIRS[(h >> 3) & 7], DIRS[(h >> 6) & 7]
    a = ux * e1[0] + uy * e1[1]
    b = ux * e2[0] + uy * e2[1]
    c = ux * e3[0] + uy * e3[1]
    return 1.0 + 0.06 * a * a * a + 0.045 * b * c


def catmull(pts, step):
    """a smooth curve through pts (centripetal-free uniform Catmull-Rom: polynomials only), sampled about every `step` tiles.
    Returns [(x, y, k, u)]: k the segment, u the place within it"""
    out = []
    n = len(pts)
    for k in range(n - 1):
        p0 = pts[max(0, k - 1)]
        p1, p2 = pts[k], pts[k + 1]
        p3 = pts[min(n - 1, k + 2)]
        seg = hyp(p2[0] - p1[0], p2[1] - p1[1])
        m = max(2, int(seg / step) + 1)
        for j in range(m):
            u = j / m
            u2, u3 = u * u, u * u * u
            x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3)
            y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)
            out.append((x, y, k, u))
    out.append((pts[-1][0], pts[-1][1], n - 2, 1.0))
    return out


def profile(knots, s):
    """height (m) at arc s on a piecewise-linear profile [(s, z)]"""
    if s <= knots[0][0]:
        return knots[0][1]
    for i in range(1, len(knots)):
        if s <= knots[i][0]:
            a, b = knots[i - 1], knots[i]
            d = b[0] - a[0]
            return b[1] if d <= 0 else a[1] + (b[1] - a[1]) * (s - a[0]) / d
    return knots[-1][1]


# ---------------------------------------------------------------- the bake
class Bake:
    def __init__(self, D, shape):
        self.D = D
        self.shape = shape
        self.MW, self.MH = int(D['MW']), int(D['MH'])
        self.N = self.MW * self.MH
        self.kind = bytearray(self.N)
        self.h = [0.0] * self.N            # metres, walkable tiles
        self.key = [9e9] * self.N          # how firmly a tile is held (a strip: distance from its centre-line over its half width)
        self.own = [-1] * self.N           # the strip that holds it
        self.notes = []
        self.build_features()
        self.lay_strips()
        self.lay_pads()
        self.lay_courses()
        self.lay_water()
        self.quantize()
        self.anchors()
        self.check()

    # ---- features
    def build_features(self):
        D = self.D
        self.pads = []                      # ix -> dict
        for z in D['districts']:
            for i, k in enumerate(PADS):
                p = z['pads'][k]
                kind = K_ARENA if k == 'M' else K_JUNC if k in 'NOP' else K_PAD
                self.pads.append({'ix': int(z['pad0']) + i, 'd': int(z['id']), 'k': k, 'x': f(p[0]), 'y': f(p[1]), 'z': f(p[2]), 'kind': kind,
                                  'R': R_ARENA if kind == K_ARENA else R_JUNC if kind == K_JUNC else R_PAD,
                                  'core': CORE_ARENA if kind == K_ARENA else CORE_JUNC if kind == K_JUNC else CORE_PAD, 'exits': []})
        self.strips = []                    # walk links then passages: { ref, kind, a, b (pad ix), samples [(x, y, s)], L, knots, hw(s) }
        self.courses = []
        for z in D['districts']:
            p0 = int(z['pad0'])
            for li, l in enumerate(z['links']):
                a, b = self.pads[p0 + PADS.index(l['ab'][0])], self.pads[p0 + PADS.index(l['ab'][1])]
                if l['k'] == 'p':
                    self.add_link(z, l, a, b)
                elif l['k'] == 'j':
                    self.courses.append({'id': l['id'], 'ix': int(l['ix']), 'd': int(z['id']), 'a': a, 'b': b, 'land': [(f(q[0]), f(q[1]), f(q[2])) for q in l['land']]})
        for e in D['passages']:
            a = self.pads[int(D['districts'][int(e['a']) - 1]['pad0']) + PADS.index(e['ga'])]
            b = self.pads[int(D['districts'][int(e['b']) - 1]['pad0']) + PADS.index(e['gb'])]
            self.add_passage(e, a, b)

    def add_link(self, z, l, a, b):
        dx, dy = b['x'] - a['x'], b['y'] - a['y']
        L = hyp(dx, dy)
        ux, uy = dx / L, dy / L
        need = abs(b['z'] - a['z']) / (2.0 * GMAX)          # tiles of ramp at the steepest authored grade
        c = min(a['core'], b['core'], L * 0.42)
        if L - 2 * c < need:
            c = max(0.75, (L - need) / 2.0)
        knots = [(0.0, a['z']), (c, a['z']), (L - c, b['z']), (L, b['z'])]
        n = int(L / SAMPLE) + 1
        samples = [(a['x'] + ux * (L * j / n), a['y'] + uy * (L * j / n), L * j / n) for j in range(n + 1)]
        st = {'ref': z['key'] + ':' + l['ab'], 'kind': K_PATH, 'a': a, 'b': b, 'L': L, 'knots': knots, 'samples': samples, 'c': c, 'ix': len(self.strips),
              'hw': lambda s, L=L: 2.25 + 1.25 * (1.0 - min(1.0, min(s, L - s) / 9.0)) ** 2}
        self.strips.append(st)
        a['exits'].append({'ux': ux, 'uy': uy, 'st': st, 'from': 0})
        b['exits'].append({'ux': -ux, 'uy': -uy, 'st': st, 'from': 1})

    def add_passage(self, e, a, b):
        sp = [(f(q[0]), f(q[1]), f(q[2])) for q in e['spine']]
        cur = catmull(sp, SAMPLE)
        samples, s = [], 0.0
        arc_at = [0.0] * len(sp)            # arc length at each spine point
        for i, q in enumerate(cur):
            if i:
                s += hyp(q[0] - cur[i - 1][0], q[1] - cur[i - 1][1])
            samples.append((q[0], q[1], s))
            if q[3] == 0.0:
                arc_at[q[2]] = s
        L = s
        arc_at[-1] = L
        # the profile: the spine's own heights at its points, a flat landing round each inner point and a flat core at each gate,
        # each no longer than its stretch can spare: the ramp between two points never steeper than GMAX where the survey's is not
        n = len(sp)
        spare = []                                       # per stretch: the tiles of flat it can give to each of its two ends
        for i in range(n - 1):
            ell = arc_at[i + 1] - arc_at[i]
            spare.append(max(0.0, (ell - abs(sp[i + 1][2] - sp[i][2]) / (2.0 * GMAX)) / 2.0))
        knots = []
        for i, q in enumerate(sp):
            if i == 0:
                knots += [(0.0, q[2]), (min(a['core'], spare[0], (arc_at[1] - arc_at[0]) * 0.3), q[2])]
            elif i == n - 1:
                knots += [(L - min(b['core'], spare[-1], (arc_at[i] - arc_at[i - 1]) * 0.3), q[2]), (L, q[2])]
            else:
                knots += [(arc_at[i] - min(2.0, spare[i - 1]), q[2]), (arc_at[i] + min(2.0, spare[i]), q[2])]
        narrow = int(e['ix']) % 3 == 1

        def hw(s, L=L, narrow=narrow):
            w = 2.0 + 1.0 * (1.0 - min(1.0, min(s, L - s) / 10.0)) ** 2
            if narrow:
                t = abs(s / L - 0.5)                # a sheltered crossing in the middle fifth: 5 m
                if t < 0.16:
                    w = min(w, 1.25 + 0.75 * max(0.0, (t - 0.10) / 0.06))
            return w
        st = {'ref': e['id'], 'kind': K_PASS, 'a': a, 'b': b, 'L': L, 'knots': knots, 'samples': samples, 'c': knots[1][0], 'ix': len(self.strips), 'hw': hw, 'arc': arc_at, 'spine': sp}
        self.strips.append(st)
        # the way it leaves each gate pad: toward the curve a pad's radius along
        for end, pad in ((0, a), (1, b)):
            want = min(pad['R'], L / 3.0)
            q = next(m for m in (samples if end == 0 else reversed(samples)) if (m[2] if end == 0 else L - m[2]) >= want)
            dx, dy = q[0] - pad['x'], q[1] - pad['y']
            d = hyp(dx, dy)
            pad['exits'].append({'ux': dx / d, 'uy': dy / d, 'st': st, 'from': end})

    # ---- laying
    def lay_strips(self):
        """every strip stamped from its centre-line samples; a tile under several goes to the one whose centre-line is nearest for
        its width. cover[i] = { strip: (distance over half width, arc) } also reaches 2.5 half widths out near a strip's two pads,
        where the pad's ground bends to meet it (pad_height)"""
        MW, MH, key, own = self.MW, self.MH, self.key, self.own
        cover = self.cover = {}
        for st in self.strips:
            hwf, ix, L = st['hw'], st['ix'], st['L']
            ra, rb = st['a']['R'] + 2.0, L - st['b']['R'] - 2.0
            for (x, y, s) in st['samples']:
                hw = hwf(s)
                wide = hw * 2.5 if (s < ra or s > rb) else hw
                x0, x1 = max(0, int(x - wide - 1)), min(MW - 1, int(x + wide + 1))
                y0, y1 = max(0, int(y - wide - 1)), min(MH - 1, int(y + wide + 1))
                for ty in range(y0, y1 + 1):
                    dy = ty + 0.5 - y
                    row = ty * MW
                    for tx in range(x0, x1 + 1):
                        dx = tx + 0.5 - x
                        d = math.sqrt(dx * dx + dy * dy)
                        if d > wide:
                            continue
                        k = d / hw
                        i = row + tx
                        c = cover.get(i)
                        if c is None:
                            c = cover[i] = {}
                        q = c.get(ix)
                        if q is None or k < q[0]:
                            c[ix] = (k, s)
        for st in self.strips:
            st['foot'] = set()                           # every tile under the strip, whoever ends up holding it (and on whatever floor)
        for i in sorted(cover):
            best = None
            for ix in sorted(cover[i]):
                k, s = cover[i][ix]
                if k <= 1.0:
                    self.strips[ix]['foot'].add(i)
                    if best is None or k < best[0]:
                        best = (k, ix, s)
            if best:
                st = self.strips[best[1]]
                key[i], own[i] = best[0], best[1]
                self.kind[i] = st['kind']
                self.h[i] = profile(st['knots'], best[2])
        self.skey = list(key)                           # a tile's place in the strip over it (pads take key over below)
        self.lay_patches()

    def lay_patches(self):
        """where a strip passes over another's ground at least 2.5 m above it and is cut by it (their centre-lines cross on paper: a
        passage climbing over a district path), the lower one keeps the ground and the upper one becomes an overlap patch for that
        stretch: a floor of its own (1..n), entered only at its two ends, where it meets its own strip's ground within a step.
        Two routes that cross on paper never join. Strips that merely part at different heights keep a ledge between them."""
        MW, cover = self.MW, self.cover
        self.patches = []
        self.pat_at = {}                                # tile -> [(patch ix, height m)]
        for U in self.strips:
            u = U['ix']
            lo, hi = U['a']['R'] + 1.0, U['L'] - U['b']['R'] - 1.0
            lost = []                                    # (arc, tile, both centre-lines near): its tiles over another strip's ground, 2.5 m up or more
            for i in U['foot']:
                ku, su = cover[i][u]
                if not (lo < su < hi):
                    continue
                hu = profile(U['knots'], su)
                for ix in sorted(cover[i]):
                    k, s = cover[i][ix]
                    if ix != u and k <= 1.0 and hu - profile(self.strips[ix]['knots'], s) >= 2.5:
                        lost.append((su, i, ku <= 0.6 and k <= 0.6))
                        break
            lost.sort()
            groups = []
            for q in lost:
                if groups and q[0] - groups[-1][-1][0] <= 3.0:
                    groups[-1].append(q)
                else:
                    groups.append([q])
            for g in groups:
                if not any(q[2] for q in g):
                    continue                             # only its edge overhangs a neighbour: a ledge seam, not a crossing
                s0, s1 = max(lo, g[0][0] - 1.0), min(hi, g[-1][0] + 1.0)
                tiles = sorted(i for i in U['foot'] if s0 <= cover[i][u][1] <= s1)
                pix = len(self.patches)
                cells, clear, lower = {}, 99.0, set()
                for i in tiles:
                    hu = profile(U['knots'], cover[i][u][1])
                    cells[i] = hu
                    self.pat_at.setdefault(i, []).append((pix, hu))
                    under = sorted((k, ix, s) for ix, (k, s) in cover[i].items() if ix != u and k <= 1.0)
                    if self.own[i] <= -2:
                        under = []                       # a pad's ground under it: judged as it stands
                    elif under:                          # the path below keeps its ground
                        k, ix, s = under[0]
                        self.own[i], self.key[i], self.skey[i] = ix, k, k
                        self.kind[i] = self.strips[ix]['kind']
                        self.h[i] = profile(self.strips[ix]['knots'], s)
                        lower.add(self.strips[ix]['ref'])
                    elif self.own[i] == u:
                        self.own[i] = -1
                    if self.own[i] == -1 or hu - self.h[i] < 2.5:      # nothing below, or no headroom: what holds the limb up
                        self.own[i], self.kind[i], self.key[i], self.skey[i] = -1, K_SOLID, 9e9, 9e9
                    else:
                        clear = min(clear, hu - self.h[i])
                xs, ys = [i % MW for i in tiles], [i // MW for i in tiles]
                self.patches.append({'ix': pix, 'fl': pix + 1, 'upper': u, 'lower': sorted(lower), 'x': min(xs), 'y': min(ys), 'w': max(xs) - min(xs) + 1, 'h': max(ys) - min(ys) + 1, 'cells': cells, 'clear': clear, 's': (s0, s1)})
                self.notes.append('overlap patch %d (floor %d): %s passes over %s, %.1f m clear at the least (%d tiles, arc %.0f..%.0f of %.0f)' % (pix, pix + 1, U['ref'], ' '.join(sorted(lower)), clear, len(tiles), s0, s1, U['L']))

    def pad_height(self, pad, i, d, mine):
        """the ground inside a pad: flat in its middle and between its exits, meeting each of its own strips' ramps where it is
        near them (exactly on a centre-line), and following them alone at the rim, so the seam with the strip beyond is level"""
        m, acc, wsum = 0.0, 0.0, 0.0
        c = self.cover.get(i)
        if c:
            for ix in sorted(c):
                if ix not in mine:
                    continue
                k, s = c[ix]
                t = 1.0 - k / 2.5
                if t <= 0:
                    continue
                w = k * k + 0.01
                w = t * t / (w * w)                      # all but exact near a centre-line, fading to nothing 2.5 half widths out
                acc += w * profile(self.strips[ix]['knots'], s)
                wsum += w
                if t * t > m:
                    m = t * t
        t = d / pad['R']
        t = min(1.0, t * t)
        w0 = 0.6 * (1.0 - m) * (1.0 - m) * (1.0 - t * t) + 1e-6
        return (w0 * pad['z'] + acc) / (w0 + wsum)

    def lay_pads(self):
        MW, MH = self.MW, self.MH
        carved = 0
        for pad in self.pads:
            R = pad['R']
            mine = set(e['st']['ix'] for e in pad['exits'])
            x0, x1 = max(0, int(pad['x'] - R * 1.12 - 1)), min(MW - 1, int(pad['x'] + R * 1.12 + 1))
            y0, y1 = max(0, int(pad['y'] - R * 1.12 - 1)), min(MH - 1, int(pad['y'] + R * 1.12 + 1))
            for ty in range(y0, y1 + 1):
                for tx in range(x0, x1 + 1):
                    dx, dy = tx + 0.5 - pad['x'], ty + 0.5 - pad['y']
                    d = hyp(dx, dy)
                    Rr = R if pad['kind'] == K_ARENA or d < 1e-9 else R * lobe(pad['ix'], dx / d, dy / d)
                    if d > Rr:
                        continue
                    i = ty * MW + tx
                    if i in self.pat_at and self.own[i] < 0:
                        continue                         # under an overlap patch, where nothing was laid
                    hp = self.pad_height(pad, i, d, mine)
                    o = self.own[i]
                    if o >= 0 and o not in mine and abs(self.h[i] - hp) > 0.5 and self.key[i] < 1.0 and d > pad['core']:
                        carved += 1                      # another link's strip crosses this pad's rim at its own height: it keeps its ground
                        continue
                    if self.kind[i] in (K_PAD, K_JUNC, K_ARENA) and self.key[i] <= d / Rr - 2.0:
                        continue                         # a nearer pad already holds it
                    self.kind[i] = pad['kind']
                    self.h[i] = hp
                    self.key[i] = d / Rr - 2.0            # pads hold their ground against strips
                    self.own[i] = -2 - pad['ix']
        if carved:
            self.notes.append('pad rims carved for a crossing strip: %d tiles' % carved)

    def lay_courses(self):
        """shelves at the survey's landing centres and open air between them. A shelf is a blunt-ended oval along the course, sloped so the
        lip a hop leaves and the lip it reaches are never more than a metre apart in height (the rest of a step's rise is walked
        on the perch). On a pad's rim it stands as a perch above (or a step below) the pad: a real jump. It never takes a path's
        ground, a pad's exit or a pad's flat middle: where a course meets a path the path stays (the overlap patches of pass 1)."""
        MW, MH = self.MW, self.MH
        self.shelves = []
        for c in self.courses:
            pts = [(c['a']['x'], c['a']['y'], c['a']['z'])] + c['land'] + [(c['b']['x'], c['b']['y'], c['b']['z'])]
            n = len(pts)
            out = []
            for j in range(1, n - 1):
                p, prev, nxt = pts[j], pts[j - 1], pts[j + 1]
                dx, dy = nxt[0] - prev[0], nxt[1] - prev[1]
                d = hyp(dx, dy)
                ux, uy = dx / d, dy / d
                gap_t = 1.5                                         # tiles of open air between lips (W2's measured reach replaces it)
                hl = max(1.2, min(hyp(p[0] - prev[0], p[1] - prev[1]), hyp(nxt[0] - p[0], nxt[1] - p[1])) / 2.0 - gap_t / 2.0)
                rise = (nxt[2] - prev[2]) / 2.0                     # the climb this perch stands in the middle of
                slope = 0.0
                if abs(rise) > 1.0:
                    slope = (abs(rise) - 1.0) / (2.0 * hl) * (1 if rise > 0 else -1)     # metres a tile along the course
                    slope = max(-2 * GMAX, min(2 * GMAX, slope))
                out.append({'x': p[0], 'y': p[1], 'z': p[2], 'ux': ux, 'uy': uy, 'hl': hl, 'hw': 2.0, 'slope': slope})
            c['shelves'] = out
            for sh in out:
                x0, x1 = max(0, int(sh['x'] - sh['hl'] - 1)), min(MW - 1, int(sh['x'] + sh['hl'] + 1))
                y0, y1 = max(0, int(sh['y'] - sh['hl'] - 1)), min(MH - 1, int(sh['y'] + sh['hl'] + 1))
                for ty in range(y0, y1 + 1):
                    for tx in range(x0, x1 + 1):
                        dx, dy = tx + 0.5 - sh['x'], ty + 0.5 - sh['y']
                        al, ac = dx * sh['ux'] + dy * sh['uy'], -dx * sh['uy'] + dy * sh['ux']
                        qa, qc = (al / sh['hl']) ** 2, (ac / sh['hw']) ** 2
                        if qa * qa + qc * qc > 1.0:              # a broad perch: blunt ends, so the lip a hop leaves is as wide as the shelf
                            continue
                        i = ty * MW + tx
                        if WALK[self.kind[i]] and (self.own[i] >= 0 or self.skey[i] < 1.3 or abs(self.h[i] - (sh['z'] + sh['slope'] * al)) <= 0.5):
                            continue                     # a path's ground, a pad's exit, or ground already at the shelf's height: left as it is
                        if self.own[i] <= -2 and self.own[i] > -1000:
                            pd = self.pads[-2 - self.own[i]]
                            if hyp(tx + 0.5 - pd['x'], ty + 0.5 - pd['y']) < pd['core'] + 0.5:
                                continue                 # never into a pad's flat middle (its seam, its pack, its sockets)
                        self.kind[i] = K_SHELF
                        self.h[i] = sh['z'] + sh['slope'] * al
                        self.own[i] = -1000 - c['ix']
            # open air along the course, where nothing stands
            for j in range(n - 1):
                a, b = pts[j], pts[j + 1]
                L = hyp(b[0] - a[0], b[1] - a[1])
                m = int(L / 0.5) + 1
                for q in range(m + 1):
                    x, y = a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m
                    for ty in range(max(0, int(y - 3)), min(MH - 1, int(y + 3)) + 1):
                        for tx in range(max(0, int(x - 3)), min(MW - 1, int(x + 3)) + 1):
                            if hyp(tx + 0.5 - x, ty + 0.5 - y) <= 2.6 and self.kind[ty * MW + tx] == K_SOLID:
                                self.kind[ty * MW + tx] = K_GAP

    def lay_water(self):
        MW, MH = self.MW, self.MH
        for z in self.D['districts']:
            pts = [(f(p[0]), f(p[1])) for p in z['water']]
            for j in range(len(pts) - 1):
                a, b = pts[j], pts[j + 1]
                L = hyp(b[0] - a[0], b[1] - a[1])
                m = int(L / 0.5) + 1
                for q in range(m + 1):
                    x, y = a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m
                    for ty in range(max(0, int(y - 3)), min(MH - 1, int(y + 3)) + 1):
                        for tx in range(max(0, int(x - 3)), min(MW - 1, int(x + 3)) + 1):
                            if hyp(tx + 0.5 - x, ty + 0.5 - y) <= 2.2 and self.kind[ty * MW + tx] == K_SOLID:
                                self.kind[ty * MW + tx] = K_WATER

    def quantize(self):
        self.hq = [0] * self.N
        for i in range(self.N):
            if WALK[self.kind[i]]:
                self.hq[i] = int(math.floor(self.h[i] * Q + 0.5))
        # rounding and the bends of a pad's ground can leave a step a quarter or two over the rule on a ramp that is meant to be
        # walked: neighbours 5 or 6 units apart are brought to 4 (the higher one comes down); 7 and more is a ledge and stays one.
        # Shelves keep their surveyed heights.
        MW, kind, hq = self.MW, self.kind, self.hq
        fixed = 0
        for sweep in range(40):
            n = 0
            for i in range(self.N):
                if not WALK[kind[i]] or kind[i] == K_SHELF:
                    continue
                for j in (i + 1 if (i + 1) % MW else -1, i + MW if i + MW < self.N else -1):
                    if j < 0 or not WALK[kind[j]] or kind[j] == K_SHELF:
                        continue
                    d = hq[i] - hq[j]
                    if d == 5 or d == 6:
                        hq[i] = hq[j] + STEP
                        n += 1
                    elif d == -5 or d == -6:
                        hq[j] = hq[i] + STEP
                        n += 1
            fixed += n
            if not n:
                break
        self.fixed = fixed
        self.surf = {}                                  # tile -> [(floor, hq)] above the ground sheet
        for pt in self.patches:
            pt['hq'] = {i: int(math.floor(v * Q + 0.5)) for i, v in pt['cells'].items()}
            for i, v in pt['hq'].items():
                self.surf.setdefault(i, []).append((pt['fl'], v))

    # ---- anchors the survey does not place
    def hq_at(self, x, y, z=None):
        """the walk surface at a point (the one nearest height z, metres, where a patch lies over the ground), or None"""
        tx, ty = int(x), int(y)
        if tx < 0 or ty < 0 or tx >= self.MW or ty >= self.MH:
            return None
        i = ty * self.MW + tx
        c = ([self.hq[i]] if WALK[self.kind[i]] else []) + [v for (fl, v) in self.surf.get(i, [])]
        if not c:
            return None
        return c[0] if z is None else min(c, key=lambda v: abs(v - z * Q))

    def anchors(self):
        D = self.D
        # gate markers: where each passage meets its gate pad's rim
        self.gates = []
        for st in self.strips:
            if st['kind'] != K_PASS:
                continue
            for end, pad in ((0, st['a']), (1, st['b'])):
                L = st['L']
                want = min(pad['R'], L / 3.0)
                seq = st['samples'] if end == 0 else st['samples'][::-1]
                k = next(j for j, m in enumerate(seq) if (m[2] if end == 0 else L - m[2]) >= want)
                q, q2 = seq[k], seq[min(len(seq) - 1, k + 4)]
                d = hyp(q2[0] - q[0], q2[1] - q[1]) or 1.0
                self.gates.append((st['ref'], end, pad['ix'], q[0], q[1], (q2[0] - q[0]) / d, (q2[1] - q[1]) / d))
        # the three protected rest points
        self.camps = []
        for did, k in ((1, 'P'), (5, 'O'), (10, 'N')):
            p = self.pads[int(D['districts'][did - 1]['pad0']) + PADS.index(k)]
            self.camps.append((did, k, p['ix'], p['x'], p['y'], 4.0))
        # gather patches: on their pad's flat middle, a quarter turn round from the seam (or 4 tiles east where the pad has none)
        self.gather = []
        for z in D['districts']:
            hab = {h['pad']: h for h in z['habitats']}
            for gi, gdef in enumerate(z['gather']):
                p = self.pads[int(z['pad0']) + PADS.index(gdef['pad'])]
                if gdef['pad'] in hab:
                    ox, oy = f(hab[gdef['pad']]['ore'][0]) - p['x'], f(hab[gdef['pad']]['ore'][1]) - p['y']
                    d = hyp(ox, oy) or 1.0
                    gx, gy = p['x'] - oy / d * 4.0, p['y'] + ox / d * 4.0
                else:
                    best = None
                    for (ux, uy) in DIRS:                       # the direction furthest from every exit
                        worst = max([ux * e['ux'] + uy * e['uy'] for e in p['exits']] or [0.0])
                        if best is None or worst < best[0]:
                            best = (worst, ux, uy)
                    gx, gy = p['x'] + best[1] * 3.0, p['y'] + best[2] * 3.0
                self.gather.append((gdef['id'], gx, gy))
        # footholds: fixed fallbacks for the fall rule (a pad's centre, a passage's inner spine points, a link's middle)
        self.footholds = []
        for p in self.pads:
            self.footholds.append((p['x'], p['y']))
        for st in self.strips:
            if st['kind'] == K_PASS:
                for q in st['spine'][1:-1]:
                    self.footholds.append((q[0], q[1]))
            else:
                m = st['samples'][len(st['samples']) // 2]
                self.footholds.append((m[0], m[1]))

    # ---- checks (the bake refuses to write ground that breaks them)
    def flood(self, start, allow=None):
        """the tiles walked from `start` (a ground tile) by the step rule, over the ground sheet and the overlap patches:
        a node is (floor, tile); a neighbour is entered on whichever of its surfaces is within a step"""
        MW, kind, hq, surf = self.MW, self.kind, self.hq, self.surf
        seen = {(0, start)}
        stack = [(0, start, hq[start])]
        while stack:
            fl, i, h = stack.pop()
            x = i % MW
            for j in ((i - 1) if x > 0 else -1, (i + 1) if x < MW - 1 else -1, i - MW, i + MW):
                if j < 0 or j >= self.N or (allow is not None and not allow(j)):
                    continue
                if WALK[kind[j]] and abs(hq[j] - h) <= STEP and (0, j) not in seen:
                    seen.add((0, j))
                    stack.append((0, j, hq[j]))
                if j in surf:
                    for (f2, v) in surf[j]:
                        if abs(v - h) <= STEP and (f2, j) not in seen:
                            seen.add((f2, j))
                            stack.append((f2, j, v))
        return seen

    def reached(self, seen, x, y):
        i = self.tile(x, y)
        return (0, i) in seen or any((fl, i) in seen for (fl, v) in self.surf.get(i, []))

    def tile(self, x, y):
        return int(y) * self.MW + int(x)

    def check(self):
        D = self.D
        bad = []
        self.waiting = []
        tol = 1                                            # quarter metres: the survey's height +-0.25 m
        def on(name, x, y, z, t=tol):
            hq = self.hq_at(x, y, z)
            if hq is None:
                bad.append('%s at %.2f,%.2f is not on walkable ground' % (name, x, y))
            elif abs(hq - z * Q) > t + 1e-9:
                bad.append('%s at %.2f,%.2f stands at %.2f m, the survey says %.2f' % (name, x, y, hq / Q, z))
        for p in self.pads:
            on('pad %02d %s' % (p['d'], p['k']), p['x'], p['y'], p['z'])
        for st in self.strips:
            if st['kind'] == K_PASS:
                for q in st['spine']:
                    on('spine point of ' + st['ref'], q[0], q[1], q[2])
        for c in self.courses:
            for q in c['land']:
                hq = self.hq_at(q[0], q[1], q[2])
                if hq is None:
                    bad.append('landing of %s at %.2f,%.2f is not on walkable ground' % (c['id'], q[0], q[1]))
                elif abs(hq - q[2] * Q) > tol + 1e-9:
                    self.waiting.append((c['id'], q[0], q[1], hq / Q, q[2]))      # a landing centre on a path's ground or in a pad's middle: its shelf is pass 1's (a patch, a carved rim)
        loose = []
        def near(name, x, y, z, t):
            hq = self.hq_at(x, y, z)
            if hq is None:
                bad.append('%s at %.2f,%.2f is not on walkable ground' % (name, x, y))
            elif abs(hq - z * Q) > t:
                loose.append((name, hq / Q, z))
        for z in D['districts']:
            for l in z['links']:
                if l['k'] == 't':
                    for q in l['sock']:
                        near('socket of ' + l['id'], f(q[0]), f(q[1]), f(q[2]), 2)
            for h in z['habitats']:
                near('seam ' + h['id'], f(h['ore'][0]), f(h['ore'][1]), f(h['ore'][2]), 2)
                for n, s in enumerate(h['slots']):
                    near('home slot %s-%02d' % (h['id'], n + 1), f(h['pack'][0]) + f(s[0]), f(h['pack'][1]) + f(s[1]), f(h['pack'][2]), 4)
            for t in z['traps']:
                near('trap ' + t['id'], f(t['at'][0]), f(t['at'][1]), f(t['at'][2]), 2)
        for (gid, gx, gy) in self.gather:
            if self.hq_at(gx, gy) is None:
                bad.append('gather patch %s is not on walkable ground' % gid)
        self.loose = loose
        # every walk link and passage walked both ways within the step rule, on its own strip and its two pads
        for st in self.strips:
            a, b = st['a'], st['b']
            ok_own = (-2 - a['ix'], -2 - b['ix'])
            foot, cover, u = st['foot'], self.cover, st['ix']
            seen = self.flood(self.tile(a['x'], a['y']), lambda j: u in cover.get(j, ()) and cover[j][u][0] <= 0.6)
            if not self.reached(seen, b['x'], b['y']):
                bad.append('%s: no walk along the middle of its strip' % st['ref'])
            seen = self.flood(self.tile(a['x'], a['y']), lambda j: j in foot or self.own[j] in ok_own)
            if not self.reached(seen, b['x'], b['y']):
                seen = self.flood(self.tile(a['x'], a['y']))      # by any ground at all?
                bad.append('%s cannot be walked on its own ground (%s by other ground)' % (st['ref'], 'it can' if self.reached(seen, b['x'], b['y']) else 'nor'))
        # the region is one walkable piece: every pad reached from the survey tent
        seen = self.flood(self.tile(self.pads[15]['x'], self.pads[15]['y']))
        lost = [p for p in self.pads if not self.reached(seen, p['x'], p['y'])]
        if lost:
            bad.append('%d pads cannot be reached on foot from 01 P: %s' % (len(lost), ' '.join('%02d%s' % (p['d'], p['k']) for p in lost[:12])))
        self.reach = len(seen)
        # steepest step actually walked on a strip's centre-line
        worst = 0
        for pt in self.patches:
            if pt['clear'] < 2.5:
                bad.append('overlap patch %d: only %.2f m between %s and the ground under it' % (pt['ix'], pt['clear'], self.strips[pt['upper']]['ref']))
        for st in self.strips:
            prev = None
            for (x, y, s) in st['samples']:
                hq = self.hq_at(x, y, profile(st['knots'], s))
                if hq is not None and prev is not None:
                    worst = max(worst, abs(hq - prev))
                prev = hq
        self.worst_step = worst
        self.bad = bad


# ---------------------------------------------------------------- the encoding
ALPHA = ''.join(chr(c) for c in range(35, 127) if c not in (60, 92))      # 90 symbols: no quote, no backslash, no '<' (never a closing script tag)
assert len(ALPHA) == 90


def varint(n):
    """a whole number in base 45: 45..89 = a digit and more to come, 0..44 = the last digit"""
    out = []
    while n >= 45:
        out.append(ALPHA[45 + n % 45])
        n //= 45
    out.append(ALPHA[n])
    return ''.join(out)


def encode_tiles(kind, N):
    """runs of one kind in row order: symbol = kind + 9 * min(len - 1, 9); a run longer than 9 adds varint(len - 10)"""
    out = []
    i = 0
    while i < N:
        k = kind[i]
        j = i + 1
        while j < N and kind[j] == k:
            j += 1
        n = j - i
        low = min(n - 1, 9)
        out.append(ALPHA[k + 9 * low])
        if low == 9:
            out.append(varint(n - 10))
        i = j
    return ''.join(out)


def encode_heights(kind, hq, MW, N):
    """walkable tiles in row order, each as its difference from the tile to its left (if walkable), else the tile above (if
    walkable), else from 0. zigzag(n): symbols 0..57 the value, 58 + varint for more, 60..89 a run of 2..31 zeros"""
    res = []
    for i in range(N):
        if not WALK[kind[i]]:
            continue
        if i % MW and WALK[kind[i - 1]]:
            p = hq[i - 1]
        elif i >= MW and WALK[kind[i - MW]]:
            p = hq[i - MW]
        else:
            p = 0
        r = hq[i] - p
        res.append(2 * r if r >= 0 else -2 * r - 1)
    out = []
    i, n = 0, len(res)
    while i < n:
        if res[i] == 0:
            j = i
            while j < n and res[j] == 0 and j - i < 31:
                j += 1
            if j - i >= 2:
                out.append(ALPHA[60 + (j - i) - 2])
                i = j
                continue
        v = res[i]
        if v < 58:
            out.append(ALPHA[v])
        else:
            out.append(ALPHA[58] + varint(v - 58))
        i += 1
    return ''.join(out), n


def num(v, places=3):
    """a coordinate as the shortest decimal with at most `places` digits"""
    s = ('%.' + str(places) + 'f') % v
    if '.' in s:
        s = s.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def render(B, src_sha):
    D = B.D
    MW, MH = B.MW, B.MH
    tiles = encode_tiles(B.kind, B.N)
    hs, nwalk = encode_heights(B.kind, B.hq, MW, B.N)
    SEC = int(D['SECTOR'])
    SW, SH = MW // SEC, MH // SEC
    # a sector's district: the plot its middle lies in, else the nearest plot
    secd = []
    for sy in range(SH):
        for sx in range(SW):
            cx, cy = sx * SEC + SEC / 2.0, sy * SEC + SEC / 2.0
            best = None
            for z in D['districts']:
                p = [f(v) for v in z['plot']]
                dx = max(p[0] - cx, 0.0, cx - (p[0] + p[2]))
                dy = max(p[1] - cy, 0.0, cy - (p[1] + p[3]))
                d = dx * dx + dy * dy
                if best is None or d < best[0]:
                    best = (d, int(z['id']))
            secd.append(ALPHA[best[1]])
    # which strips and courses touch each sector (the point anchors are indexed by the game from AF_DATA)
    touch = {}
    for i in range(B.N):
        o = B.own[i]
        if o >= 0 or o <= -1000:
            s = (i // MW // SEC) * SW + (i % MW) // SEC
            touch.setdefault(s, set()).add(o if o >= 0 else 100000 + (-1000 - o))
    for pt in B.patches:
        for i in pt['cells']:
            touch.setdefault((i // MW // SEC) * SW + (i % MW) // SEC, set()).add(pt['upper'])
    lines = []
    lines.append('/* ---------- AF_TERRAIN: the Ancient Forest\'s ground. GENERATED by tools/forest-bake.py from src/js/30a-forest-data.js')
    lines.append('   (AF_DATA.coordSha %s). Do not edit by hand: change the bake or tools/forest/shape.json' % src_sha)
    lines.append('   and run it again (tests/_forest-terrain.js fails if this file and the bake disagree). Decoded once by 30d-forest-world.js;')
    lines.append('   nothing of the layout is ever made at load. Engineering notes: docs/FOREST.md')
    lines.append('     tiles    the map in row order as runs of one kind: symbol = kind + 9 * min(len - 1, 9); a run longer than 9 adds a varint of')
    lines.append('              (len - 10). Kinds: 0 solid, 1 pad, 2 junction, 3 arena, 4 path, 5 passage, 6 shelf (walkable: 1..6), 7 water, 8 open air.')
    lines.append('     h        the height of every walkable tile in row order, in 1/Q m, as its difference from the tile to its left if that is')
    lines.append('              walkable, else from the tile above if that is, else from 0; zigzag; symbols 0..57 the value, 58 + varint for more,')
    lines.append('              60..89 a run of 2..31 zeros.')
    lines.append('     symbols  the 90 characters # .. ~ without < and \\ ; a varint is base 45: 45..89 a digit with more to come, 0..44 the last.')
    lines.append('     STEP     a neighbouring tile up to STEP units higher or lower is walked; more is a ledge going up, a drop going down.')
    lines.append('     strips   the walk links then the passages, in AF.graph() order of their kind: [ref, flat core at each end (tiles)];')
    lines.append('              lines: a passage\'s final centre-line, x10 y10 pairs (tenths of a tile) every tile or so.')
    lines.append('     courses  [id, [x, y, z, ux, uy, half length, half width, slope m a tile along (ux, uy)] a shelf].')
    lines.append('     gates    [passage, end 0|1, pad ix, x, y, ux, uy] the 46 gate markers, facing along the passage.')
    lines.append('     camps    [district, pad, pad ix, x, y, r]; gather [id, x, y]; footholds [x, y] fixed fallbacks for the fall rule.')
    lines.append('     secD     the district of each 16 x 16 sector (symbol value 1..12), row order; secRefs: [sector, strip ix or 100000 + course ix, ...].')
    lines.append('     patches  overlap patches, a walk surface over another: [floor 1..n, x, y, w, h, the strip it belongs to, [height in 1/Q m or -1 a')
    lines.append('              cell of the rectangle, row order]]. A patch is entered only where it meets ground within a step: its two ends.')
    lines.append('     catch    [x0, y0, x1, y1, x, y]: a fall inside the rectangle lands on the lower walkway at (x, y): none in the skeleton. ---------- */')
    lines.append('const AF_TERRAIN = {')
    lines.append('  v: %d, MW: %d, MH: %d, Q: %d, STEP: %d, GMAX: %s, SECTOR: %d, walk: %d,' % (VERSION, MW, MH, Q, STEP, num(GMAX), SEC, nwalk))
    lines.append('  data: "%s",' % src_sha)
    lines.append('  tiles: "%s",' % tiles)
    lines.append('  h: "%s",' % hs)
    lines.append('  strips: [%s],' % ','.join('["%s",%s]' % (st['ref'], num(st['c'])) for st in B.strips))
    lines.append('  lines: {')
    for st in B.strips:
        if st['kind'] != K_PASS:
            continue
        pts, last = [], None
        for (x, y, s) in st['samples']:
            if last is None or s - last >= 1.0 or s == st['L']:
                pts.append('%d,%d' % (int(math.floor(x * 10 + 0.5)), int(math.floor(y * 10 + 0.5))))
                last = s
        lines.append('    %s: [%s],' % (st['ref'], ','.join(pts)))
    lines.append('  },')
    lines.append('  courses: [')
    for c in B.courses:
        lines.append('    ["%s",%s],' % (c['id'], ','.join('[%s]' % ','.join(num(v) for v in (sh['x'], sh['y'], sh['z'], sh['ux'], sh['uy'], sh['hl'], sh['hw'], sh['slope'])) for sh in c['shelves'])))
    lines.append('  ],')
    lines.append('  gates: [%s],' % ','.join('["%s",%d,%d,%s,%s,%s,%s]' % (g[0], g[1], g[2], num(g[3]), num(g[4]), num(g[5]), num(g[6])) for g in B.gates))
    lines.append('  camps: [%s],' % ','.join('[%d,"%s",%d,%s,%s,%s]' % (c[0], c[1], c[2], num(c[3]), num(c[4]), num(c[5])) for c in B.camps))
    lines.append('  gather: [%s],' % ','.join('["%s",%s,%s]' % (g[0], num(g[1]), num(g[2])) for g in B.gather))
    lines.append('  footholds: [%s],' % ','.join('[%s,%s]' % (num(p[0]), num(p[1])) for p in B.footholds))
    lines.append('  secD: "%s",' % ''.join(secd))
    lines.append('  secRefs: [%s],' % ','.join('[%d,%s]' % (s, ','.join(str(v) for v in sorted(touch[s]))) for s in sorted(touch)))
    lines.append('  patches: [')
    for pt in B.patches:
        cells = []
        for yy in range(pt['y'], pt['y'] + pt['h']):
            for xx in range(pt['x'], pt['x'] + pt['w']):
                cells.append(str(pt['hq'].get(yy * MW + xx, -1)))
        lines.append('    [%d,%d,%d,%d,%d,"%s",[%s]],' % (pt['fl'], pt['x'], pt['y'], pt['w'], pt['h'], B.strips[pt['upper']]['ref'], ','.join(cells)))
    lines.append('  ],')
    lines.append('  catch: [],')
    lines.append('};')
    return '\n'.join(lines) + '\n', {'tiles': len(tiles), 'h': len(hs), 'walk': nwalk}


def main(argv):
    out = argv[argv.index('--out') + 1] if '--out' in argv else DEFAULT_OUT
    with open(SRC, encoding='utf-8') as fh:
        D = parse_js(fh.read())
    shape = {}
    if os.path.exists(SHAPE):
        with open(SHAPE, encoding='utf-8') as fh:
            shape = json.load(fh)
    B = Bake(D, shape)
    text, sz = render(B, D['coordSha'])
    counts = [0] * 9
    for k in B.kind:
        counts[k] += 1
    info = ('forest-bake: %d x %d tiles; walkable %d (pads %d, junctions %d, arenas %d, paths %d, passages %d, shelves %d), water %d, open air %d; '
            'reached from 01 P: %d; steepest step on a centre-line %.2f m; file %d bytes (tiles %d, heights %d)'
            % (B.MW, B.MH, sz['walk'], counts[1], counts[2], counts[3], counts[4], counts[5], counts[6], counts[7], counts[8], B.reach, B.worst_step / Q,
               len(text.encode('utf-8')), sz['tiles'], sz['h']))
    for n in B.notes:
        print('note:', n)
    print('note: %d steps a quarter or two over the rule eased to it' % B.fixed)
    if B.loose:
        print('note: %d anchors stand a little off their surveyed height (a ramp reaches them): worst %s' % (len(B.loose), max(B.loose, key=lambda q: abs(q[1] - q[2]))))
    if B.waiting:
        print('note: %d of the %d landing centres lie on a path or in a pad\'s flat middle and keep that ground until their shelf is shaped: %s'
              % (len(B.waiting), sum(len(c['land']) for c in B.courses), ' '.join('%s(%+.1f)' % (w[0][2:], w[3] - w[4]) for w in B.waiting)))
    if B.bad:
        for b in B.bad[:40]:
            print('FAIL', b)
        print('forest-bake: %d checks failed; nothing written' % len(B.bad))
        return 1
    if '--stats' in argv:
        print(info)
        return 0
    if '--check' in argv:
        with open(out, encoding='utf-8') as fh:
            same = fh.read() == text
        print('forest-bake --check: %s' % ('up to date' if same else 'DIFFERS from ' + out))
        return 0 if same else 1
    with open(out, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(text)
    print(info)
    print('wrote %s' % out)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
