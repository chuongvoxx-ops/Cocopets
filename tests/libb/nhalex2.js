/* as it is in the fight: the fight's own triangles and size */
window.__LBQ = 0;
SHEET = { W: 1500, H: 1200, band: 'lower', res: 70, T: 47, bg: '#2a1e28', async draw(c, A, T, a) { a = a || {}; LBM.bg(c, 1500, 1200, '#7a5a64', '#20121c'); const Y = NHALEX_BODY, one = (p, x, y, w, h, o) => { const q = LBM.nhalex(p); if (a.bare) q.G = null; const t0 = performance.now(); Y.pose(q, 0, -8); if (!a.o) { Y.gaia(q); } console.log('drawn', Y.BD.count(), Y.BD.tris(), Math.round(performance.now() - t0) + 'ms'); LBM.fit(Y.BD, c, x, y, w, h, o); }; one(a.p || {}, 0, 0, 1500, 1200, a.o); } };
