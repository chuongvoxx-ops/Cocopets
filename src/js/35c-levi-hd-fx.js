/* ---------- HD (v650) · LEVIATHAN'S ICE, the solid part: crystals as pictures (35c2 is the light, the frost and the laying of it all) ----------
   After the user's sheet: ice is cut glass with a deep blue heart, every edge a white line, cracks and smaller facets seen through its faces, rime on its foot.
   LEVI_ICEHD: everything that stands or flies is a mesh of true facets, baked ONCE by the art kit (owner 'levifx', materials 3900..3909) and laid as a picture:
     spire(v)   a tall crystal with its lesser ones round one foot (0..3; frame 1 the same, cracked through)
     crest(v)   a comb of jagged blades all leaning one way: what the breath raises as it passes (0..3; the odd ones lean left)
     pillar(v)  one long column of the Prison (0..1; frame 1 cracked)          lance(v)  a great blade for the world's freezing, laid at any angle (0..2)
     shard(v)   a splinter, tumbling (0..2; 8 frames)       orb()  a ball of cut ice, turning (8 frames)       tomb(v)  clear ice round a frozen monster (0..1; frame 1 cracked)
     floe(v)    a slab broken out of a frozen floor, lying (0..2)
     list()     every picture as a job; bytes are small: about 5 MB in all at a phone's sharpness ---------- */
var LEVI_ICEHD = (() => {
  if (typeof AF_ART === 'undefined' || !AF_ART) return null;
  const V = AF_ART.V3, TAU = Math.PI * 2, { sin, cos, min, max, abs, PI } = Math, { add, sub, mul, dot, nrm, cross } = V, mix = (a, b, u) => a + (b - a) * u, ICE = 3900, CLEAR = 3901, PITCH = Math.asin(0.58) * 180 / PI;
  const LIGHT = { l: [-0.55, 0.34, 0.76], key: [1.45, 1.52, 1.62], sky: [0.16, 0.24, 0.40], gnd: [0.03, 0.09, 0.19], rim: [0.40, 0.80, 1.10], shade: [0.05, 0.12, 0.30], ink: [0.015, 0.05, 0.14] };

  /* ================= the ice =================
     A face knows its rim (s.x.x 1 on it), its height on the crystal (s.x.y), a tone of its own (s.x.z), and how clear it is (colour alpha free). f0.x: how much light is in it */
  const SEEN = `float e=s.x.x,h=s.x.y,fr=s.x.z,pxe=(1.-e)/max(fwidth(e),1e-5);vec3 p=s.p,q0=s.q.xyy;float nv=sat(dot(s.n,s.v));
    /* the world inside, seen through this face: smaller facets and flaws at two depths, shifted by the eye's way through the ice */
    vec3 rd=normalize(-s.v-s.n*.55),q=p+rd*.10,g=p+rd*.26;vec2 a2=vec2(q.x*2.+q.y*2.6+fr*7.,q.z*1.15-q.y*.5+fr*3.),b2=vec2(g.x*3.4-g.y*2.2+fr*5.+3.,g.z*2.1+g.x*.6);vec3 c1=cel(a2*1.25),c2=cel(b2*1.1);
    float l1=1.-sm(.0,.055,c1.y-c1.x),l2=1.-sm(.0,.075,c2.y-c2.x);float cloud=fb(q*vec3(2.6,2.6,1.3)+fr*4.),veil=sm(.50,.80,fb(g*vec3(5.,5.,2.)+2.));
    /* flaws: straight ones */ vec3 c3=cel(vec2(q.x*4.+q.y*3.+fr*11.,q.z*2.6+q.x*1.3));float hair=(1.-sm(0.,.030,c3.y-c3.x))*sm(.44,.62,cloud);float crk=0.;if(uFr>.3){vec3 c4=cel(vec2(p.x*5.-p.y*4.+2.,p.z*3.4+p.y));crk=(1.-sm(0.,.050,c4.y-c4.x))+l1*.5;}`;
  AF_ART.mat(ICE, { n: 'glacial ice: a deep blue heart, facets within facets, white rims, light up its middle, rime on its foot', g: SEEN + `
    float ln=1.-sm(.5,1.7,pxe/max(1.,s.px*.009)),bev=sm(.80,.86,e)*(1.-ln),up=dot(s.n,normalize(vec3(-.45,.30,.84)));
    /* a tone a facet, a slope across it, the tones of what is behind it */
    float t=.17+(fr-.5)*.80+up*.26+(c1.z-.5)*.42+(c2.z-.5)*.24+(cloud-.5)*.34;t+=bev*.16+.10*s.f0.y;t+=sm(.70,1.,h)*.24-.12*sm(.15,.5,h)*(1.-sm(.5,.85,h));t=sat(t);
    vec3 c=t<.34?mix(vec3(.003,.022,.105),vec3(.008,.115,.42),t/.34):t<.70?mix(vec3(.008,.115,.42),vec3(.070,.50,.98),(t-.34)/.36):mix(vec3(.070,.50,.98),vec3(.70,.95,1.08),(t-.70)/.30);
    float lit=exp(-pow(p.x*2.2+.12*sin(p.z*5.),2.))*sm(.0,.35,h)*(1.-h*.5);
    s.a=c*.30;s.em=c*(.46+.34*nv)+vec3(.03,.50,.98)*lit*(.08+.34*s.f0.x)*(.35+c1.z)+vec3(.55,.92,1.15)*(l1*.30+l2*.14+hair*.55)*(.35+.65*nv)+vec3(.62,.82,.98)*veil*.16;
    /* what its polish mirrors: one hard window, a low cold sky */
    vec3 rr=reflect(-s.v,s.n);float wd=dot(rr,normalize(vec3(-.50,.42,.75)));s.em+=vec3(.95,1.08,1.2)*(sm(.86,.90,wd)*.62+sm(.55,.97,wd)*.20)+vec3(.10,.42,.75)*sm(.1,-.7,rr.z)*.22;
    s.em+=vec3(.95,1.08,1.16)*(ln*1.05+bev*.13)+vec3(1.1,1.3,1.4)*sm(.955,1.,h)*.6+vec3(1.,1.2,1.3)*min(1.,crk)*.85;
    float fo=sm(.24,-.04,h+(vn(p*vec3(9.,9.,5.))-.5)*.30+(fb(p*17.)-.5)*.20),sn=sat(s.n.z*1.1-.35)*sm(.42,.62,fb(p*4.+7.))*.8;fo=max(fo*.92,sn)*(1.-s.f0.y);float gr=vn(p*46.);
    s.a=mix(s.a,vec3(.60,.76,.96),fo);s.em=mix(s.em,vec3(.09,.21,.40)+vec3(.55,.70,.82)*pow(gr,4.)*fine(s,30.),fo);s.n=normalize(mix(s.n,bmp(s,fb(p*13.)*.02),fo));s.ro=mix(.09,.9,fo);s.sh=fo*.4;s.ri=1.2;s.oc=mix(1.,.8,fo);if(s.f0.z>.5)s.al=sm(.015,.17,h+(vn(p*vec3(11.,11.,7.))-.5)*.10);` });
  AF_ART.mat(CLEAR, { n: 'clear ice round a thing: seen through in the middle of a face, white on its edges and where it turns away', g: SEEN + `
    float ln=1.-sm(.7,2.3,pxe/max(1.,s.px*.010)),fre=pow(1.-nv,2.2),bev=sm(.76,.90,e);float t=sat(.35+(fr-.5)*.8+(c1.z-.5)*.5);vec3 c=mix(vec3(.010,.13,.46),vec3(.36,.84,1.05),t);
    vec3 rr=reflect(-s.v,s.n);float wd=dot(rr,normalize(vec3(-.50,.42,.75))),gl=sm(.84,.90,wd)*.8+sm(.55,.97,wd)*.2;float fo=sm(.30,.0,h+(vn(p*9.)-.5)*.3);
    float w=ln+l1*.35+l2*.14+hair*.6+min(1.,crk)*.9;s.a=mix(c*.3,vec3(.70,.82,.95),fo);s.em=mix(c*(.55+.35*nv)+vec3(.95,1.08,1.18)*(w+gl*.8+bev*.12),vec3(.12,.2,.32),fo*.8);s.al=sat(.30+.16*t+.42*fre+w*.8+gl*.6+bev*.10+fo*.55);s.ro=.1;s.ri=1.;` });

  /* ================= the cutter: one facet of any corners, its rim told apart, its normal its own ================= */
  function face(B, P, ax, H, r, id) { const n0 = P.length; let c = [0, 0, 0]; for (const p of P) c = add(c, p); c = mul(c, 1 / n0); let n = nrm(cross(sub(P[1], P[0]), sub(P[n0 - 1], P[0]))); const out = sub(c, ax(c)); let O = P; if (dot(n, out) < 0) { n = mul(n, -1); O = P.slice().reverse(); }
    const hz = p => AF_ART.cl(p[2] / H, 0, 1); B.m(id || ICE).c([1, 1, 1]).fr(r).oc(1); const m = B.vert(c, n, 0, 0, 0, hz(c)); const I = O.map(p => B.vert(p, n, 0, 0, 1, hz(p))); for (let i = 0; i < n0; i++) B.tri(m, I[i], I[(i + 1) % n0]); }
  /* a crystal: foot o, way d (its axis), l long, w its half width; n sides, flat: how much thinner the other way; tip: where it begins to close (0..1); seed; sl: its point off its axis; H: the height its frost and light count by */
  function gem(B, o, d, l, w, q) { q = q || {}; d = nrm(d); const n = q.n || 6, R = AF_ART.rnd(q.seed || 1), u = nrm(cross(abs(d[2]) < 0.95 ? [0, 0, 1] : [0, 1, 0], d)), v = cross(d, u), fl = q.flat || 1, tip = q.tip == null ? 0.72 : q.tip, tw = q.turn || R() * TAU, K = [], id = q.id;
    for (let i = 0; i < n; i++) K.push({ a: tw + (i + 0.55 * (R() - 0.5)) / n * TAU, r: 0.80 + 0.38 * R(), t: tip + (R() - 0.5) * 0.20, b: 0.86 + 0.12 * R() });
    const at = (z, a, r) => add(add(o, mul(d, z * l)), add(mul(u, cos(a) * r * w), mul(v, sin(a) * r * w * fl))), sl = q.sl == null ? 0.35 : q.sl, ap = at(1, R() * TAU, sl), foot = q.dbl ? at(-0.32, R() * TAU, 0.2) : null, z0 = q.z0 == null ? 0 : q.z0, ax = c => { const z = dot(sub(c, o), d); return add(o, mul(d, z)); }, H = q.H || l;
    const F = (P, r) => face(B, P, ax, H, r, id);
    for (let i = 0; i < n; i++) { const a = K[i], b = K[(i + 1) % n], A0 = foot || at(z0, a.a, a.r * a.b), B0 = foot || at(z0, b.a, b.r * b.b), A1 = at(a.t, a.a, a.r), B1 = at(b.t, b.a, b.r), r = 0.08 + 0.84 * R();
      if (foot) F([foot, B1, A1], r); else F([A0, B0, B1, A1], r);
      /* the crown: a bevel first on every other side, then the point */
      if (R() < 0.55 && !q.sharp) { const k = 0.45 + 0.2 * R(), A2 = V.lerp(A1, ap, k), B2 = V.lerp(B1, ap, k * (0.8 + 0.3 * R())), m = add(V.lerp(A2, B2, 0.5), mul(sub(V.lerp(A2, B2, 0.5), ax(V.lerp(A2, B2, 0.5))), 0.12)); F([A1, B1, B2, m, A2], 0.35 + 0.6 * R()); F([A2, m, ap], R()); F([m, B2, ap], R()); }
      else F([A1, B1, ap], 0.25 + 0.75 * R()); } }
  /* the rubble and rime a crystal breaks out of */
  function rubble(B, n, rx, ry, s, seed, H) { AF_ART.scatter(n, seed, (i, r) => { const a = r() * TAU, k = 0.55 + 0.45 * r(), out = [cos(a), sin(a), 0]; gem(B, [out[0] * rx * k, out[1] * ry * k, -0.05 * s], [out[0] * (0.5 + r()), out[1] * (0.5 + r()), 0.55 + 0.6 * r()], s * (0.5 + 0.9 * r()), s * (0.20 + 0.14 * r()), { n: 4 + (i & 1), seed: seed * 13 + i, tip: 0.35, H, sharp: 1 }); }); }

  const once = f => { let g = null; return q => g || (g = f(q)); }, mesh = f => once(q => { const B = AF_ART.builder(q); f(B); return B.done(); });
  const bake = (k, src, o) => AF_ART.bake('levifx:' + k, src, Object.assign({ light: LIGHT, shadow: 0, ink: 0.40, inkFire: 1, pitch: PITCH, q: 1, pri: 2, stay: 1 }, o));
  const still = m => (q, ph) => [{ g: m(q), f: [0.6] }], blade = (x, y, h, w, lean, seed, o) => B => gem(B, [x, y, -0.06], [lean, 0.02, 1], h, w, Object.assign({ seed, H: 1.6 }, o));

  /* f0.x light in it, f0.y 1 without rime (what never stood on a floor), f0.z 1: its foot is lost in the frost it breaks out of */
  const spire = v => bake('spire' + v, still(mesh(B => { const s = v & 1 ? -1 : 1, H = 1.55, L = [
    [[0, 0, 0.06, 1.55, 0.205], [-0.26, -0.03, -0.42, 0.92, 0.135], [0.25, 0.08, 0.40, 1.02, 0.140], [0.10, 0.20, 0.16, 0.66, 0.115], [-0.13, 0.19, -0.26, 0.54, 0.10], [0.40, 0.02, 0.86, 0.52, 0.09], [-0.42, 0.06, -0.92, 0.46, 0.085]],
    [[0.02, 0, 0.20, 1.40, 0.185], [0.24, -0.02, 0.62, 0.98, 0.140], [-0.22, 0.02, -0.18, 1.02, 0.135], [-0.04, 0.20, 0.05, 0.60, 0.115], [0.24, 0.17, 0.52, 0.48, 0.095], [-0.40, 0.10, -0.70, 0.46, 0.085]],
    [[0, 0, -0.04, 1.62, 0.165], [0.19, 0.03, 0.18, 1.20, 0.135], [-0.20, 0.05, -0.24, 0.82, 0.125], [0.36, 0.09, 0.60, 0.62, 0.095], [-0.36, 0.10, -0.62, 0.50, 0.090], [0.06, 0.21, 0.10, 0.48, 0.100]],
    [[0, 0.02, 0.10, 1.18, 0.225], [-0.25, 0.04, -0.34, 0.90, 0.150], [0.27, 0.05, 0.50, 0.78, 0.140], [0.04, 0.22, 0.04, 0.50, 0.12], [0.44, 0.10, 0.95, 0.42, 0.08], [-0.42, 0.12, -0.9, 0.42, 0.08]]][v];
    L.forEach(([x, y, ln, h, w], i) => gem(B, [s * x, y, -0.06], [s * ln * 0.55, y * 0.4, 1], h, w, { n: i ? 5 + (i & 1) : 6, seed: v * 31 + i * 7 + 3, tip: 0.62 + 0.10 * ((i * 7 + v) % 3) / 2, H })); rubble(B, 11, 0.46, 0.32, 0.17, 5 + v, H); })), { h: 1.7, frames: 2 });
  const crest = v => bake('crest' + v, still(mesh(B => { const s = v & 1 ? -1 : 1, R = AF_ART.rnd(40 + v), H = 1.0; for (let i = 0; i < 5; i++) { const x = -0.52 + i * 0.25 + 0.05 * R(), k = [0.50, 0.85, 1.12, 0.74, 0.95][(i + (v >> 1) * 2) % 5]; gem(B, [s * x, (i & 1 ? 0.10 : -0.05) + 0.05 * R(), -0.05], [s * (0.62 + 0.25 * R()), 0.05, 1], (0.92 + 0.15 * R()) * k, 0.185 * (0.7 + 0.35 * k), { n: 4, flat: 0.62, turn: 0.3 + R(), seed: 70 + v * 9 + i, tip: 0.18 + 0.14 * R(), sharp: 1, H, sl: 0.2 }); } rubble(B, 6, 0.62, 0.18, 0.14, 25 + v, H); })), { h: 1.0 });
  const pillar = v => bake('pillar' + v, still(mesh(B => { const H = 2.6; gem(B, [0, 0, -0.06], [0.02 * (v ? -1 : 1), 0, 1], 2.62, 0.20, { n: 6, seed: 11 + v * 5, tip: 0.80, H, sl: 0.1 }); gem(B, [-0.17, 0.06, -0.06], [-0.05, 0, 1], 1.72 + 0.3 * v, 0.095, { n: 5, seed: 21 + v, tip: 0.84, H }); gem(B, [0.18, 0.05, -0.06], [0.05, 0, 1], 1.95 - 0.35 * v, 0.10, { n: 5, seed: 31 + v, tip: 0.82, H });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; gem(B, [cos(a) * 0.26, sin(a) * 0.20, -0.06], [cos(a) * 0.42, sin(a) * 0.4, 1], 0.55 + 0.38 * ((i * 3 + v) % 4) / 3, 0.115, { n: 4, seed: 50 + i + v * 7, tip: 0.22, sharp: 1, H }); } rubble(B, 9, 0.40, 0.30, 0.15, 65 + v, H); })), { h: 2.7, frames: 2 });
  const lance = v => bake('lance' + v, (m => (q, ph) => [{ g: m(q), f: [0.6, 0, 1] }])(mesh(B => { const H = 3.0; gem(B, [0, 0, -0.05], [0, 0, 1], 3.0, [0.26, 0.21, 0.30][v], { n: 5, seed: 81 + v * 3, tip: [0.30, 0.42, 0.22][v], H, sl: 0.15, sharp: 1, flat: 0.7 }); gem(B, [0.20, 0.03, -0.05], [0.10, 0, 1], 1.9 - 0.3 * v, 0.15, { n: 4, seed: 91 + v, tip: 0.26, H, sharp: 1 }); gem(B, [-0.19, 0.04, -0.05], [-0.12, 0, 1], 1.5 + 0.25 * v, 0.15, { n: 4, seed: 95 + v, tip: 0.30, H, sharp: 1 }); gem(B, [0.05, 0.12, -0.05], [0.03, 0, 1], 1.0, 0.13, { n: 4, seed: 99 + v, tip: 0.3, H, sharp: 1 }); })), { h: 3, pitch: 12, px: 112 });   /* (laid up to twice its size) */
  const shard = v => bake('shard' + v, (m => (q, ph) => [{ g: m(q), rz: ph * TAU, rx: ph * TAU * 0.5 + 0.4 * sin(ph * TAU), ry: 0.5, f: [0.5, 1] }])(mesh(B => gem(B, [0, 0, -0.10], [0.2, 0.1, 1], [0.62, 0.50, 0.42][v], [0.13, 0.17, 0.20][v], { n: 4 + (v & 1), seed: 7 + v * 5, dbl: 1, tip: 0.30, sharp: 1, H: 1.5, flat: 0.55 }))), { h: 0.8, frames: 8 });
  const orb = () => bake('orb', (m => (q, ph) => [{ g: m(q), rz: ph * TAU / 5, rx: 0.4, f: [0.25, 1] }])(mesh(B => { const n = 5, P = [], id = CLEAR, C = () => [0, 0, 0.30]; const pt = (th, a) => [sin(th) * cos(a) * 0.30, sin(th) * sin(a) * 0.30, 0.30 + cos(th) * 0.30]; const L = [0.0, 0.62, 1.22, 1.92, 2.52, PI], F = (Q, r) => face(B, Q, C, 1.2, r, ICE);
    for (let j = 1; j < 5; j++) P.push(Array.from({ length: n }, (_, i) => pt(L[j], (i + (j & 1 ? 0 : 0.5)) / n * TAU))); const T0 = pt(0, 0), T1 = pt(PI, 0); let k = 0; const r = () => ((k = (k * 7 + 5) % 23) + 1) / 24;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; F([T0, P[0][i], P[0][j]], r()); for (let q = 0; q < 3; q++) { const A = P[q], D = P[q + 1], odd = q & 1 ? 1 : 0; if (!odd) { F([A[i], A[j], D[i]], r()); F([A[j], D[j], D[i]], r()); } else { F([A[i], A[j], D[j]], r()); F([A[i], D[j], D[i]], r()); } } F([T1, P[3][i], P[3][j]], r()); } })), { h: 0.7, frames: 8, pitch: 25 });
  const tomb = v => bake('tomb' + v, (m => (q, ph) => [{ g: m(q), blend: true, f: [0.5] }])(mesh(B => { const H = 1.35, id = CLEAR, s = v ? -1 : 1; gem(B, [0.05 * s, 0.0, -0.04], [0.10 * s, 0, 1], 1.52, 0.42, { n: 6, seed: 5 + v * 4, tip: 0.44, H, id, sl: 0.3, flat: 0.8 }); gem(B, [-0.32 * s, 0.10, -0.04], [-0.20 * s, 0.05, 1], 1.10, 0.27, { n: 5, seed: 15 + v, tip: 0.42, H, id }); gem(B, [0.40 * s, 0.10, -0.04], [0.36 * s, 0.05, 1], 0.92, 0.23, { n: 5, seed: 25 + v, tip: 0.40, H, id }); for (let i = 0; i < 5; i++) { const x = -0.52 + i * 0.26; gem(B, [x, 0.24 - 0.10 * abs(x), -0.04], [x * 0.9, 0.35, 1], 0.36 + 0.14 * ((i * 3 + v) % 3), 0.12, { n: 4, seed: 35 + i + v * 5, tip: 0.3, H, sharp: 1, id: i & 1 ? ICE : CLEAR }); } })), { h: 1.4, frames: 2, ink: 0 });
  const floe = v => bake('floe' + v, still(mesh(B => { const R = AF_ART.rnd(120 + v), n = 5 + v, H = 1.1, A = Array.from({ length: n }, (_, i) => { const a = (i + 0.5 * R()) / n * TAU, r = 0.36 + 0.24 * R(); return [cos(a) * r, sin(a) * r * 0.8]; }), z = [0.16, 0.10, 0.20][v], C = () => [0, 0, 0.0], tl = 0.12 * (v - 1); const T1 = A.map(([x, y]) => [x, y, z + x * tl]), D = A.map(([x, y]) => [x * 0.86, y * 0.86, -0.06]); const m = [0.05, -0.03, z + 0.03]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(B, [m, T1[i], T1[j]], C, H, 0.62 + 0.36 * R()); face(B, [T1[i], T1[j], D[j], D[i]], C, H, 0.05 + 0.35 * R()); } rubble(B, 4, 0.5, 0.36, 0.10, 130 + v, H); })), { h: 0.7 });

  const ALL = [['spire', 4], ['crest', 4], ['pillar', 2], ['lance', 3], ['shard', 3], ['orb', 1], ['tomb', 2], ['floe', 3]], S = { spire, crest, pillar, lance, shard, orb, tomb, floe };
  const list = () => ALL.flatMap(([n, k]) => Array.from({ length: k }, (_, i) => () => S[n](i)));
  return Object.assign(S, { list, LIGHT, PITCH, gem, face, SEEN /* vNEXT (35d2) */ });
})();
if (typeof window !== 'undefined') window.LEVI_ICEHD = LEVI_ICEHD;
