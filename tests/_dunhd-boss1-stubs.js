// (HD dunes, bosses 1) what the two fights (20y dunes-1, dunes-2) need of the game, for the art studio: the whole fight without the game (tests/_dunhd-boss1-fight.js)
var st = { lowFx: false }, DEFS = {}, FIEND_DEFS = DEFS; const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mulberry32 = s => AF_ART.rnd(s);
const hexRGB = h => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, __gs = new Map();
function glowSprite(col) { let s = __gs.get(col); if (s) return s; s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), [r, q, b] = hexRGB(col), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${r},${q},${b},1)`); gr.addColorStop(0.22, `rgba(${r},${q},${b},.62)`); gr.addColorStop(0.55, `rgba(${r},${q},${b},.18)`); gr.addColorStop(1, `rgba(${r},${q},${b},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); __gs.set(col, s); return s; }
function blitSized(c, img, x, y, w, h) { c.drawImage(img, x, y, w, h); }
var FiendToon = {}, RiftFiend = { TAU: Math.PI * 2, TN: {}, frame: () => () => [0, 0, 0], tubeLite() {}, ell() {}, sorted() {}, hit: (key, p, r, m) => ({ key, dx: p[0] - m.x, dy: p[1] - p[2] - m.y, r }), define(o, impl) { DEFS[o.id] = impl; impl.FD = o; } };
RiftFiend.TN = new Proxy({}, { get: () => () => [] });
var arcFont = 'sans-serif';
var AF = { redArea(c, path, T, u, live) { const R = '#F0303F'; c.save(); path(); c.clip(); c.fillStyle = R; c.globalAlpha = live ? 0.42 : 0.17 + 0.13 * u; c.fill(); c.strokeStyle = R; c.lineJoin = 'round'; for (const [w, a] of [[1.1, 0.035], [0.7, 0.045], [0.36, 0.06]]) { c.lineWidth = T * w; c.globalAlpha = a * (live ? 1.6 : 0.7 + 0.6 * u); c.stroke(); } c.restore(); } };   /* (30b's own words) */
