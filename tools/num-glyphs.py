# the numerals of the damage numbers (20b4n): outlines of 0-9 ! + and minus out of Cormorant (Christian Thalmann and the Cormorant Project Authors, SIL Open Font License 1.1: free to embed), as short SVG paths in 1000 units an em.
#   python3 tools/num-glyphs.py <600.woff2> <700.woff2> <700 italic.woff2>
import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
def face(f, chars):
    t = TTFont(f); gs = t.getGlyphSet(); cm = t.getBestCmap(); k = 1000 / t['head'].unitsPerEm; out = {}
    for c in chars:
        g = cm[ord(c)]; p = SVGPathPen(gs, lambda v: str(int(round(v)))); gs[g].draw(TransformPen(p, (k, 0, 0, -k, 0, 0))); b = BoundsPen(gs); gs[g].draw(b); out['-' if c == '\u2212' else c] = [round(gs[g].width * k), p.getCommands(), round(-b.bounds[3] * k), round(-b.bounds[1] * k)]   # advance, outline, top and foot
    return out
a, b, i = sys.argv[1:4]; N = face(a, '0123456789+\u2212'); B = face(b, '0123456789+\u2212'); B['!'] = face(i, '!')['!']; N['!'] = face(i, '!')['!']
print(json.dumps({'n': N, 'b': B}, separators=(',', ':')))
