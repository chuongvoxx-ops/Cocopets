/* ---------- Ancient Forest: the far view (AF_FAR; helper C of the art round). docs/FA-SKY.md has the lane's notes ----------
   What shows wherever the forest falls away: modelled scenery at three depths, anchored to the world, with haze and mist between, and
   the one ancient tree with its round opening (the Sunhole) on the horizon of every band, larger the nearer one comes.
     SHORELINES    the sea far below in moving light, reefs and shoals, islands and headlands, rock stacks with their collars of surf
     LOWER FOREST  a deep valley: basalt terraces whose falls drop from pool to turquoise pool, tree towers, root bridges with lanterns
     HIGH FOREST   the whole region from above (the baked map itself: the coast, the strand with its shell and tent), clouds and their
                   shadows, treetops, the giant limbs crossing with their rope walks
   MODELS  meshes from the art kit's builder with this lane's materials (90..119, below), lit by the kit. Each is baked ONCE per depth into a picture, hazed for its depth, its
           foot let go into mist; a frame only lays pictures. Without a GPU the same meshes are painted triangle by triangle in 2D.
   LAYOUT  a jittered grid per depth, from a fixed hash (nothing stored, nothing random), plus authored pieces at the overlooks.
   COST    AF_FAR.stats: pictures held (bytes), pieces laid a frame. Pictures of a band are made when it is near and let go when it is
           left; everything goes when the stage closes (release). ---------- */
var AF_FAR = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const rnd = s => { let q = (s * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const low = () => !!(typeof st !== 'undefined' && st && st.lowFx), calm = () => low() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const GY = 0.72, ZK = 0.695, P2 = p => [p[0], p[1] * GY - p[2] * ZK];

  /* ======================= the materials (ids 90..119; the art kit lights them) ======================= */
  const BAS = 90, BARK = 91, ROOT = 91.1, LEAF = 92, GOLD = 92.1, SHADE = 92.2, BLOS = 92.3, PALM = 92.4, MOSS = 93, POOL = 94, FALL = 95, LAND = 96, WOODED = 96.1, LAMP = 97, VINE = 98, RED = 99, PINK = 99.1, WHITE = 99.2, PLANK = 101, CANVAS = 102, SHELL = 103, CRYS = 105, REGION = 106, FOAM = 107, CARD = 108;
  const KIT = () => (typeof AF_ART !== 'undefined' && AF_ART ? AF_ART : null);
  (() => { const K = KIT(); if (!K) return; const M = (id, n, g) => K.mat(id, { n, g });
    /* (90 also carries the cell noise the ones after it use: a snippet is a function's body, so it may end one and begin another) */
    M(BAS, 'far basalt: columns, cracks across them, moss where it is flat', `vec3 P=s.p;float a=vn(vec3(P.xy*5.,P.z*.7)),k=sm(.45,.5,abs(fract(P.z*.55+h21(floor(P.xy*1.1))*3.)-.5)),g=vn(vec3(P.xy*.45,P.z*.3)+4.);s.a=lin(mix(vec3(.20,.23,.26),vec3(.46,.46,.44),a*.7+.3*vn(P*9.)))*(1.-.5*k);s.a=mix(s.a,lin(vec3(.50,.43,.34))*(.6+.6*a),sm(.45,.75,g)*.5);
      float m=sm(.42,.8,s.n.z+1.1*(fb(P*1.1)-.5));s.a=mix(s.a,lin(mix(vec3(.17,.33,.11),vec3(.46,.58,.20),vn(P*4.))),m);s.a=mix(s.a,lin(vec3(.20,.33,.15)),sm(.55,.8,vn(vec3(P.xy*2.3,P.z*.25)))*(1.-m)*.6);s.ro=mix(.55,.95,m);
      } vec4 sW(vec3 p){vec3 i=floor(p),f=fract(p),b=vec3(0);float d=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(x,y,z),c=i+g,o=g+vec3(h31(c),h31(c+17.3),h31(c+41.7))-f;float e=dot(o,o);if(e<d){d=e;b=o;}}return vec4(b,sqrt(d));`);
    M(91, 'far bark: long ridges, moss on its back; .1 pale root', `vec3 P=s.p;float r=vn(vec3(P.xy*3.2+vn(P*.7)*1.6,P.z*.42)),r2=vn(vec3(P.xy*8.,P.z*1.1));s.a=lin(mix(vec3(.25,.18,.13),vec3(.58,.45,.31),sm(.2,.8,r*.65+r2*.35)));if(fract(s.id)>.05)s.a=mix(s.a,lin(vec3(.66,.56,.42)),.4);s.a*=.6+.6*sm(.28,.5,r);
      float m=sm(.18,.6,s.n.z+.55*(fb(P*.9)-.45));s.a=mix(s.a,lin(mix(vec3(.20,.35,.09),vec3(.50,.62,.18),vn(P*5.))),m*.88);s.n=normalize(s.n+(vec3(r,r2,r)-.5)*.5);s.ro=mix(.75,.95,m);s.sh=m*.3;`);
    M(92, 'a crown: the shade inside it (.0 emerald .1 gold .2 deep .3 blossom), .4 palm', `float v=floor(fract(s.id)*10.+.05);vec3 P=s.p;float g=vn(P*.42+3.)*.65+vn(P*1.3)*.35;vec3 a=vec3(.05,.17,.12),b=vec3(.14,.37,.15);if(v==1.)b=vec3(.29,.44,.13);if(v==2.){a=vec3(.04,.15,.12);b=vec3(.08,.27,.16);}
      if(v==4.){s.a=lin(mix(vec3(.18,.36,.12),vec3(.54,.62,.24),(1.-s.x.x)*.6+.4*vn(P*9.)));s.tr=.7;s.ro=.5;}else{vec4 w=sW(P*1.7),w2=sW(P*4.6+5.);if(dot(s.n,s.v)<.40*vn(P*4.5)+.12*vn(P*11.)){s.al=0.;return;}s.n=normalize(s.n-w.xyz*.5-w2.xyz*.5);s.a=lin(mix(b,a,.25+.6*sm(.3,.95,w2.w*.6+w.w*.4)))*(.8+.4*g);s.tr=.35;s.ro=.9;}`);
    M(CARD, 'a leaf of a crown: .0 emerald .1 gold .2 deep .3 blossom .4 red', `float v=floor(fract(s.id)*10.+.05),e=s.x.x;vec3 P=s.p;float g=vn(P*.42+3.)*.65+vn(P*1.3)*.35,r=h31(floor(P*1.9)+3.);vec3 b=vec3(.13,.36,.14),d=vec3(.40,.61,.20);if(v==1.){b=vec3(.28,.44,.13);d=vec3(.66,.69,.23);}if(v==2.){b=vec3(.08,.27,.16);d=vec3(.22,.46,.21);}
      vec3 c=mix(b,d,sat(g*.9+r*.5-.2))*(.62+.6*e);if(v==3.)c=mix(c,h31(floor(P*2.))<.5?vec3(.98,.70,.78):vec3(1.,.93,.90),.85);if(v==4.&&h31(floor(P*2.4))<.72)c=mix(vec3(.60,.05,.08),vec3(.95,.20,.16),e);s.a=lin(c);s.tr=.5;s.ro=.6;s.ri=.6;`);
    M(MOSS, 'far moss', `vec3 P=s.p;s.a=lin(mix(vec3(.18,.35,.09),vec3(.54,.66,.20),fb(P*3.)));s.n=normalize(s.n+(vec3(vn(P*6.),vn(P*6.+9.),.5)-.5)*.9);s.sh=.5;s.ro=.95;`);
    M(POOL, 'a pool: deep in the middle, white at its rim', `vec3 P=s.p;float r=vn(P*vec3(3.,4.,1.)),r2=vn(P*vec3(8.,11.,1.)+4.),k=s.x.x+(r-.5)*.22;s.a=lin(mix(vec3(.05,.56,.62),vec3(.34,.92,.84),sm(.05,.8,k+(r2-.5)*.2)));s.a=mix(s.a,vec3(.86,1.,.95),sm(.86,.97,k+.06*r2));s.em=s.a*.22+vec3(.5,.8,.7)*sm(.68,.9,r2*r+.28)*.3;s.ro=.12;s.n=normalize(s.n+vec3(r-.5,r2-.5,0.)*.18);`);
    M(FALL, 'falling water: streaks, open at its sides', `vec3 P=s.p;float x=P.x+P.y*.6,a=vn(vec3(x*7.,P.z*.55,1.)),b=vn(vec3(x*17.,P.z*1.2,5.));s.a=lin(mix(vec3(.46,.82,.88),vec3(1.),sm(.25,.7,a*.6+b*.4)));if(s.x.x+.5*(1.-a)>1.12)s.al=0.;s.em=s.a*.30;s.n=normalize(vec3(-.2,.5,.6));s.ro=.4;`);
    M(LAND, 'land by its height: surf, sand, grass; pale banded cliff where it is steep; .1 wooded', `vec3 P=s.p;if(P.z<-.03){s.al=0.;return;}float n1=fb(P*1.4),z=P.z+(n1-.5)*.5,st=vn(vec3(P.xy*.6,P.z*4.2)),cf=sm(.72,.42,s.n.z+.18*(n1-.5));vec3 sa=mix(vec3(.84,.74,.52),vec3(.98,.90,.70),n1),gr=mix(vec3(.25,.45,.14),vec3(.60,.68,.25),fb(P*2.2+4.)),ro=mix(vec3(.56,.48,.37),vec3(.96,.89,.74),st);
      ro*=.66+.5*vn(vec3(P.xy*3.4,P.z*.5));ro=mix(ro,vec3(.34,.31,.26),sm(.7,.05,P.z));vec3 c=mix(sa,gr,sm(.35,.75,z));if(fract(s.id)>.05)c=mix(c,vec3(.22,.42,.15),sm(.5,1.4,z)*.6);c=mix(c,ro,cf);float wl=sm(.20,.02,P.z+(n1-.5)*.16);s.a=lin(mix(c,vec3(.95,1.,.98),wl*(cf>.5?.85:.6)));s.n=normalize(s.n+(vec3(n1,st,.5)-.5)*.5);s.ro=.92;`);
    M(LAMP, 'a lantern', `s.a=vec3(.2);s.em=vec3(2.6,1.7,.55);s.ri=0.;`);
    M(VINE, 'far vines', `s.a=lin(mix(vec3(.15,.34,.11),vec3(.46,.65,.20),vn(s.p*6.)));s.tr=.5;s.ro=.7;`);
    M(99, 'far flowers: .0 red .1 pink .2 white', `float v=floor(fract(s.id)*10.+.05);s.a=lin((v==0.?vec3(.90,.14,.13):v==1.?vec3(.98,.60,.72):vec3(1.,.96,.90))*(.75+.4*vn(s.p*8.)));s.tr=.5;`);
    M(PLANK, 'far planks and rope', `s.a=lin(mix(vec3(.38,.26,.15),vec3(.76,.56,.34),vn(s.p*2.))*(.75+.4*vn(s.p*13.)));`);
    M(CANVAS, 'the tent', `s.a=lin(mix(vec3(.97,.92,.78),vec3(.92,.72,.34),step(.5,fract(s.p.x*1.1))));s.tr=.3;`);
    M(SHELL, 'the split shell', `float r=.5+.5*cos(s.x.x*60.*1.36);s.a=lin(mix(mix(vec3(.93,.66,.62),vec3(1.,.92,.84),r*.7+.3*vn(s.p*1.5)),vec3(1.,.98,.95),sm(.5,1.,s.x.y)*.4));s.ro=.3;s.tr=.25;`);
    M(CRYS, 'far crystal', `s.a=lin(vec3(.25,.72,.72));s.em=s.a*(.3+pow(1.-abs(dot(s.n,s.v)),1.5));s.ro=.1;`);
    M(REGION, 'the region from above: edge how far out to sea, along how high', `vec3 P=s.p;float n1=vn(P.xy*9.),n2=vn(P.xy*22.+3.),n3=vn(P.xy*2.6),h=s.x.y;vec3 c;if(h<.008){float dp=s.x.x;c=mix(vec3(.26,.82,.80),vec3(.06,.42,.64),sm(0.,.55,dp+(n1-.5)*.16));c=mix(c,vec3(1.),sm(.05,.0,dp+(n1-.5)*.05)*.8);s.em=vec3(.25)*sm(.80,.92,n2);s.n=vec3(0,0,1);s.ro=.35;}
      else{c=mix(vec3(.18,.38,.14),vec3(.52,.62,.24),n1*.6+n3*.4)*(.62+.7*n2);c=mix(vec3(.97,.89,.68),c,sm(.02,.055,h+(n1-.5)*.02));s.n=normalize(s.n+vec3(n1-.5,n2-.5,0.)*1.6);}s.a=lin(c);`);
    M(FOAM, 'a ring of foam', `float f=vn(s.p.xy*vec2(4.,5.))*.6+vn(s.p.xy*vec2(11.,13.))*.4,k=abs(s.x.x-.45)*2.;if(k+f*.75>.78){s.al=0.;return;}s.a=vec3(.9,1.,.96);s.em=vec3(.22);s.n=vec3(0,0,1);`);
  })();
  const N = (q, n, lo) => Math.max(lo || 3, Math.round(n * q));
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const bez = (a, b, c, d, n) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; P.push([0, 1, 2].map(k => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u * u * u * d[k])); } return P; };

  /* ======================= mesh helpers ======================= */
  /* a context: the kit's mesh builder under the few shapes used here; lamps (their halos are added after the bake), falls (their water moves) */
  function ctx(seed, q) { const k = KIT().builder(q); return { k, q, R: rnd(seed), lamps: [], falls: [], B: {
    ell(c, r, m, o) { o = o || {}; k.m(m).ell(c, r, { seg: o.seg, rings: o.rings, t1: o.th1 }); },
    tube(a, b, r0, r1, m, o) { k.m(m).tube([a, b], [r0, r1], { seg: (o && o.seg) || 6 }); },
    surf(fn, nu, nv, m, o) { o = o || {}; k.m(m()).grid(fn, nu, nv, { e: o.e, a: o.a, flip: o.flip }); },
    facet(P, m) { k.m(m).face(P); }, box(c, h, b, m) { k.m(m).box(c, h, b); } } }; }
  const stem = (S, P, r0, r1, m, seg) => { S.k.m(m).tube(P, [r0, r1], { seg: seg || 7 }); };
  /* a crown of leaf: a big mass and lesser ones round it; flat below, as a crown is */
  function crown(S, c, r, m, o) { o = o || {}; const { B, R, q } = S, rd = m === 99; if (rd) m = SHADE; const n = o.n || 7, f = (o.flat || 0.62) * 1.1, E = [];
    for (let i = 0; i < n; i++) { const a = i * TAU / (n - 1) + R() * 0.9, d = i ? r * (0.55 + R() * 0.3) : 0, rr = r * (i ? 0.34 + R() * 0.24 : 0.7), e = [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d * 0.85, c[2] + (i ? (R() - 0.65) * 0.5 * r : 0.12 * r), rr]; E.push(e); B.ell([e[0], e[1], e[2]], [rr * (0.95 + R() * 0.2), rr * 0.94, rr * f], m, { seg: N(q * (S.bq || 1), 14, 7), rings: N(q * (S.bq || 1), 8, 4) }); }
    /* its leaves: the masses are the shade inside it, the leaves lie over them like scales, tips down and out, each taking its own light */
    if (q > 0.5 && m < 93) { const lm = CARD + (rd ? 0.4 : m === BLOS ? 0.3 : m === SHADE ? 0.2 : m === GOLD ? 0.1 : 0), k3 = S.k, ls = S.leaf || 1, k = Math.round((o.lv || 1) * 96 * r * r / (ls * ls) * q); for (let i = 0; i < k; i++) { const e = E[Math.floor(R() * E.length)], a = R() * TAU, h = 1 - R() * 1.35, w = Math.sqrt(Math.max(0, 1 - h * h)), n = [Math.cos(a) * w, Math.sin(a) * w, h]; if (n[1] * 0.69 + n[2] * 0.72 < -0.25) continue;
        const L = (0.30 + R() * 0.24) * ls, p = [e[0] + n[0] * e[3] * 1.0, e[1] + n[1] * e[3] * 0.96, e[2] + n[2] * e[3] * f * 1.02], b2 = R() * TAU, t0 = [Math.cos(b2), Math.sin(b2), 0], dd = t0[0] * n[0] + t0[1] * n[1], t = [t0[0] - n[0] * dd + n[0] * 0.45, t0[1] - n[1] * dd + n[1] * 0.45, -n[2] * dd + n[2] * 0.25 - 0.55 * w], tl = Math.hypot(t[0], t[1], t[2]) || 1; t[0] /= tl; t[1] /= tl; t[2] /= tl;
        const c0 = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], W = L * 0.3, md = [p[0] + t[0] * L * 0.45, p[1] + t[1] * L * 0.45, p[2] + t[2] * L * 0.45], C = [p, [md[0] + c0[0] * W, md[1] + c0[1] * W, md[2] + c0[2] * W], [md[0] - c0[0] * W, md[1] - c0[1] * W, md[2] - c0[2] * W], [p[0] + t[0] * L, p[1] + t[1] * L, p[2] + t[2] * L]];
        const nn = [n[0] + t[0] * 0.25, n[1] + t[1] * 0.25, n[2] + 0.15], nl = Math.hypot(nn[0], nn[1], nn[2]); nn[0] /= nl; nn[1] /= nl; nn[2] /= nl; k3.m(lm); const i0 = k3.vert(C[0], nn, 0, 0, 0, 0), i1 = k3.vert(C[1], nn, 0, 0, 0.5, 0.5), i2 = k3.vert(C[2], nn, 0, 0, 0.5, 0.5), i3 = k3.vert(C[3], nn, 0, 0, 1, 1); k3.tri(i0, i1, i3); k3.tri(i0, i3, i2); } } }
  /* a hanging vine with leaves */
  function vine(S, p, L, bl) { const { B, R, q } = S, P = [], n = N(q, 6, 3), s = R() * 6; for (let i = 0; i <= n; i++) { const w = i / n; P.push([p[0] + Math.sin(w * 4 + s) * 0.18 * w, p[1] + 0.05, p[2] - L * w]); } stem(S, P, 0.07, 0.03, VINE, 4);
    const k = N(q, L * 3.2, 3); for (let i = 1; i <= k; i++) { const w = i / k, x = p[0] + Math.sin(w * 4 + s) * 0.18 * w, z = p[2] - L * w; B.ell([x + (i & 1 ? 0.12 : -0.12), p[1] + 0.1, z], [0.17, 0.09, 0.13], VINE, { seg: 5, rings: 3 }); } if (bl != null) B.ell([P[n][0], P[n][1] + 0.1, P[n][2]], [0.2, 0.16, 0.18], bl, { seg: 6, rings: 4 }); }
  /* a lantern: a warm drop; its halo is laid by finish() */
  function lamp(S, p, r) { S.B.ell(p, [r, r, r * 1.3], LAMP, { seg: 6, rings: 4 }); S.lamps.push([p, r]); }
  /* a stand of basalt columns filling a patch: at(x, y) -> top height or null; each column is six-sided and stops at its own height */
  function columns(S, x0, x1, y0, y1, r, zb, at) { const { B, R } = S, dx = r * 1.74, dy = r * 1.5; let row = 0; for (let y = y0; y <= y1; y += dy, row++) for (let x = x0 + (row & 1) * dx / 2; x <= x1; x += dx) { const h = at(x, y); if (h == null) continue; S.k.m(BAS).prism([x, y], r * (0.94 + R() * 0.07), zb, h + (R() - 0.5) * 0.62, 6, { a0: PI / 6 + R() * 0.1, bev: r * 0.12 }); } }
  /* a pool: a disc, its rim marked */
  const pool = (S, c, rx, ry, m) => S.B.surf((u, w) => { const a = u * TAU, k = 1 + 0.09 * Math.sin(a * 3 + c[0]) + 0.05 * Math.sin(a * 7); return [c[0] + Math.cos(a) * rx * w * k, c[1] + Math.sin(a) * ry * w * k, c[2]]; }, N(S.q, 26, 10), 4, () => m || POOL, { e: (u, w) => w });
  /* a fall: from a lip (centre a, width w) out and down to b */
  function fall(S, a, b, w, w2) { S.falls.push([a, b, w]); S.B.surf((u, v) => { const s = u * 2 - 1, t = Math.pow(v, 0.55); return [lerp(a[0], b[0], v) + s * lerp(w, w2 || w * 1.15, v), lerp(a[1], b[1], t) + 0.12 * (1 - s * s), v < 0.06 ? a[2] : lerp(a[2], b[2], (v - 0.06) / 0.94)]; }, 6, N(S.q, 12, 6), () => FALL, { e: u => Math.abs(u * 2 - 1), flip: true });
    pool(S, [b[0], b[1] + 0.1, b[2] + 0.05], (w2 || w) * 1.5, (w2 || w) * 0.9, FOAM); }
  /* a fern or palm head: arching fronds */
  function fronds(S, p, n, L, w, m, droop) { const { B, R, q } = S, a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n + (R() - 0.5) * 0.4, ca = Math.cos(a), sa = Math.sin(a), l = L * (0.8 + R() * 0.35);
      B.surf((u, v) => { const s = v * 2 - 1, hw = w * Math.sin(PI * Math.min(1, 0.08 + u * 0.95)) * (1 - 0.3 * u), r = l * u * (1 - 0.12 * u); return [p[0] + ca * r - sa * s * hw, p[1] + sa * r * 0.9 + ca * s * hw, p[2] + l * (0.42 * u - droop * u * u) - 0.25 * Math.abs(s) * hw]; }, N(q, 7, 4), 2, () => m, { e: (u, v) => 1 - Math.abs(v * 2 - 1) }); } }
  function palm(S, p, h, lean) { const T = [p[0] + lean, p[1], p[2] + h]; stem(S, bez(p, [p[0], p[1], p[2] + h * 0.4], [p[0] + lean * 0.5, p[1], p[2] + h * 0.8], T, 6), 0.13, 0.08, ROOT, 5); fronds(S, T, 8, h * 0.62, 0.2, PALM, 0.85); }
  const SUN = [-0.6, -0.14, 0.79];
  const done = S => ({ mesh: S.k.done(), lamps: S.lamps, falls: S.falls });

  /* ======================= the models (units: tiles at the layer's scale; the foot at the origin, z up, +y toward the eye) ======================= */
  const MAKE = {};
  /* a tree tower: buttress fins, a braided trunk, tiers of limbs each with its crowns, vines and a few lanterns */
  function tower(seed, H, tiers) { return q => { const S = ctx(seed, q), { B, R } = S;
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + R() * 0.5, L = 2.4 + R() * 1.6; stem(S, bez([Math.cos(a) * 0.5, Math.sin(a) * 0.45, 3.4 + R() * 1.6], [Math.cos(a) * 0.9, Math.sin(a) * 0.8, 1.4], [Math.cos(a) * L * 0.6, Math.sin(a) * L * 0.55, 0.3], [Math.cos(a) * L, Math.sin(a) * L * 0.9, -0.5], 6), 0.5, 0.16, BARK, 7); }
    B.tube([0, 0, -0.4], [0, 0, H], 1.0, 0.5, BARK, { seg: N(q, 12, 6), rings: 6, cap0: false });
    for (let i = 0; i < 6; i++) { const P = [], a0 = i * TAU / 6; for (let k = 0; k <= 12; k++) { const u = k / 12, r = lerp(1.0, 0.42, u) + 0.08 * Math.sin(u * 12 + i); P.push([Math.cos(a0 + u * 2.6) * r, Math.sin(a0 + u * 2.6) * r * 0.9, u * H]); } stem(S, P, 0.42, 0.2, BARK, 6); }
    tiers.forEach(([z, L0, r, n], ti) => { for (let i = 0; i < n; i++) { const a = i * TAU / n + ti * 0.9 + R() * 0.4, L = L0 * (0.75 + R() * 0.45), c = Math.cos(a), s = Math.sin(a) * 0.85, E = [c * L, s * L, z + 0.9 + R() * 0.9]; stem(S, bez([c * 0.3, s * 0.3, z - 0.6], [c * L * 0.4, s * L * 0.4, z], [c * L * 0.8, s * L * 0.8, z + 0.5], E, 6), 0.34, 0.12, BARK, 6);
        crown(S, vadd(E, [0, 0, 0.4]), r * (0.8 + R() * 0.4), R() < 0.3 ? GOLD : ti ? LEAF : SHADE); if (s > -0.3) { vine(S, vadd(E, [R() - 0.5, 0.4, -0.2]), 1.6 + R() * 2.6, R() < 0.4 ? PINK : null); if (R() < 0.6) lamp(S, vadd(E, [-c * 0.8, 0.5, -0.9]), 0.13); } } });
    crown(S, [0, 0, H + 1.2], tiers[tiers.length - 1][2] * 1.45, LEAF); crown(S, [1.2, 0.5, H + 0.2], tiers[0][2] * 0.8, GOLD); return done(S); }; }
  MAKE.tower0 = tower(41, 15, [[6.4, 3.6, 1.5, 4], [10.4, 3.4, 1.6, 4], [13.6, 2.6, 1.5, 4]]);
  MAKE.tower1 = tower(97, 10.5, [[6.2, 4.6, 1.9, 5], [9.2, 3.4, 1.9, 5]]);
  /* the terraces: three steps of basalt columns, a pool on each, a fall from each into the next, growth on every ledge */
  function terrace(seed, mir) { return q => { const S = ctx(seed, q), { R } = S, m = mir ? -1 : 1, L = [[0.4 * m, -4.2, 9.5, 5.2, 3.2], [-1.6 * m, -0.6, 6.0, 4.7, 2.9], [1.4 * m, 3.0, 2.8, 5.4, 2.8]];
    const F = [], top = (x, y) => { for (const f of F) if (Math.abs(x - f[0]) < f[3] && y > f[1] && y < f[2]) return f[4]; let h = null; for (let i = 0; i < 3; i++) { const [cx, cy, z, rx, ry] = L[i], dx = (x - cx) / (rx * 1.28), dy = (y - cy) / (ry * 1.25), d = dx * dx + dy * dy, w = 0.16 * Math.sin(x * 1.7 + i * 2) + 0.1 * Math.sin(y * 2.3 + x); if (d < 1 + w) { const rim = Math.hypot((x - cx) / rx, (y - cy) / ry), hh = z + (rim > 0.86 ? (y < cy ? 1.0 + 0.7 * Math.sin(x * 2.1) : 0.18) : -0.4); if (h == null || hh > h) h = hh; } } return h; };
    for (let i = 0; i < 3; i++) { const l = L[i], n = L[i + 1], fx = i < 2 ? lerp(l[0], n[0], 0.55) : l[0] - 0.4 * m; F.push([fx, l[1] + l[4] * 0.8, l[1] + l[4] * 1.25, 1.35, i < 2 ? n[2] - 0.5 : -0.4]); if (i < 2) F.push([fx + 2.6 * m, l[1] + l[4] * 0.72, l[1] + l[4] * 1.2, 0.7, n[2] - 0.5]); }
    columns(S, -8.6, 8.6, -8.2, 7, 0.55, -1.2, top);
    L.forEach(([cx, cy, z, rx, ry], i) => { pool(S, [cx, cy, z + 0.02], rx * 0.92, ry * 0.92); if (i < 2) { const n = L[i + 1], fx = lerp(cx, n[0], 0.55); fall(S, [fx, cy + ry * 0.8, z + 0.06], [fx, cy + ry * 1.12 + 0.3, n[2] + 0.05], 1.15); fall(S, [fx + 2.6 * m, cy + ry * 0.7, z + 0.04], [fx + 2.6 * m, cy + ry * 1.02, n[2] + 0.05], 0.5); } });
    fall(S, [L[2][0] - 0.4 * m, L[2][1] + 2.2, 2.86], [L[2][0] - 0.4 * m, L[2][1] + 3.5, -1.2], 1.2, 1.6); fall(S, [0.8 * m, -6.6, 13.2], [0.8 * m, -5.4, 9.55], 0.8);
    columns(S, -3.4, 4.8, -9.2, -6.8, 0.55, 6, (x, y) => 12.9 + Math.sin(x * 1.3) * 0.9 + (y < -8 ? 0.6 : 0));
    for (let i = 0; i < 30; i++) { const l = L[i % 3], a = (i % 2 ? 0.05 : 0.95) * PI + (R() - 0.5) * 1.5, x = l[0] + Math.cos(a) * l[3] * 1.12, y = l[1] - Math.abs(Math.sin(a)) * l[4] * 0.9 + (i % 5 === 4 ? l[4] * 1.4 : 0), z = l[2] + 0.5; crown(S, [x, y, z + 0.5], 0.75 + R() * 0.7, R() < 0.35 ? GOLD : R() < 0.5 ? LEAF : SHADE, { n: 5 }); if (R() < 0.6) crown(S, [x + 0.7, y + 0.6, z + 0.2], 0.4, R() < 0.6 ? 99 : BLOS, { n: 4 }); }
    for (let i = 0; i < 16; i++) { const l = L[i % 3], a = 0.12 * PI + (i / 16) * 0.8 * PI, x = l[0] + Math.cos(a) * l[3] * 1.2, y = l[1] + Math.sin(a) * l[4] * 1.18; vine(S, [x, y, l[2] + 0.2], 1.2 + R() * 1.8, R() < 0.3 ? RED : null); }
    for (const [x, y, z, h, r] of [[-5.4 * m, -5.4, 10, 3.6, 2.0], [5.8 * m, -3.6, 7, 3.0, 1.7]]) { stem(S, bez([x, y, z - 1], [x, y, z + 1.4], [x + 0.6, y, z + 2], [x + 0.8, y, z + h], 6), 0.36, 0.2, BARK, 7); crown(S, [x + 0.9, y, z + h + 0.5], r, LEAF); crown(S, [x - 0.8, y + 0.6, z + h - 0.4], r * 0.7, GOLD); }
    return done(S); }; }
  MAKE.terr0 = terrace(11, false); MAKE.terr1 = terrace(29, true);
  /* a root bridge: braided strands under moss, a rail of lanterns, roots and vines hanging */
  MAKE.bridge = q => { const S = ctx(63, q), { B, R } = S, Lb = 9.5, at = u => [lerp(-Lb, Lb, u), Math.sin(u * 5) * 0.5, 2.6 * Math.sin(PI * u)];
    for (let k = 0; k < 4; k++) { const P = []; for (let i = 0; i <= 22; i++) { const u = i / 22, p = at(u), h = k * TAU / 4 + u * 11, r = 0.55 + 0.5 * Math.pow(Math.abs(u * 2 - 1), 3); P.push([p[0], p[1] + Math.cos(h) * r, p[2] + Math.sin(h) * r * 0.7]); } stem(S, P, 0.42, 0.42, BARK, 7); }
    for (let i = 0; i < 26; i++) { const p = at((i + 0.5) / 26); B.ell([p[0], p[1], p[2] + 0.55], [0.6, 0.72, 0.3], MOSS, { seg: N(q, 9, 5), rings: 4 }); }
    for (let i = 0; i <= 10; i++) { const p = at(0.05 + i * 0.09), y = p[1] + 0.85; B.tube([p[0], y, p[2] + 0.4], [p[0], y, p[2] + 1.5], 0.06, 0.05, PLANK, { seg: 5 }); if (i % 2 === 0) lamp(S, [p[0], y, p[2] + 1.62], 0.17); if (i < 10) { const n = at(0.05 + (i + 1) * 0.09), Q = []; for (let j = 0; j <= 4; j++) { const u = j / 4; Q.push([lerp(p[0], n[0], u), lerp(y, n[1] + 0.85, u), lerp(p[2], n[2], u) + 1.35 - 0.9 * u * (1 - u)]); } stem(S, Q, 0.035, 0.035, PLANK, 4); } }
    for (let i = 0; i < 15; i++) { const p = at(0.05 + R() * 0.9); vine(S, [p[0], p[1] + 0.5, p[2] - 0.2], 1.4 + R() * 3.4, R() < 0.35 ? PINK : null); }
    for (const e of [0, 1]) { const p = at(e), s = e ? 1 : -1; crown(S, vadd(p, [s * 0.8, -0.4, 1.0]), 1.9, LEAF); crown(S, vadd(p, [s * 1.6, 0.8, 0]), 1.3, SHADE); crown(S, vadd(p, [-s * 0.7, 0.9, -0.1]), 0.7, BLOS); } return done(S); };
  /* treetops from above: a close mass of crowns, a few emergent ones, birds of blossom */
  function tops(seed, n, W, D2) { return q => { const S = ctx(seed, q), { R } = S; for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / n), x = Math.cos(a) * d * W, y = Math.sin(a) * d * D2, r = 1.5 + R() * 1.4, z = 1.6 * (1 - d * d) + R() * 1.3; crown(S, [x, y, z], r, R() < 0.2 ? GOLD : R() < 0.25 ? SHADE : R() < 0.1 ? BLOS : LEAF, { flat: 0.7 }); }
    for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * W * 1.5, y = D2 * (0.7 + R() * 0.3); vine(S, [x, y, 0.4], 2 + R() * 2, null); } return done(S); }; }
  MAKE.tops0 = tops(7, 17, 7.4, 4.6); MAKE.tops1 = tops(19, 9, 4.6, 3.2);
  /* a sea stack: pale banded rock rising from its collar of surf, grass and palms on its head; 1 has an arch through it */
  function stack(seed, rs, more) { return q => { const S = ctx(seed, q), { B, R } = S; for (const [cx, cy, r, h, lean] of rs) { const ph = R() * 6;
      B.surf((u, v) => { const a = u * TAU, k = v < 0.72 ? v / 0.72 : 1, f = 1 + 0.16 * Math.sin(a * 3 + ph) + 0.09 * Math.sin(a * 7 + ph * 2) + 0.05 * Math.sin(k * 17 + a * 2), w = v < 0.72 ? r * (1.18 - 0.34 * k + 0.12 * Math.sin(k * 9 + ph)) * f : r * 0.86 * f * (1 - (v - 0.72) / 0.28), z = v < 0.72 ? k * h : h + 0.35 * Math.sin((v - 0.72) / 0.28 * PI * 0.5); return [cx + lean * k + Math.cos(a) * w, cy + Math.sin(a) * w * 0.85, z - 0.2]; }, N(q, 30, 12), N(q, 22, 9), () => LAND, {});
      pool(S, [cx, cy + 0.15, 0.02], r * 1.75, r * 1.5, FOAM);
      const n = Math.max(2, Math.round(r * 2.2)); for (let i = 0; i < n; i++) { const a = R() * TAU, d = R() * r * 0.7; if (i % 2 && r > 1) palm(S, [cx + lean + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, h], 1.5 + R(), (R() - 0.5) * 1.6); else crown(S, [cx + lean + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, h + 0.25], 0.45 + R() * 0.45, R() < 0.5 ? GOLD : LEAF, { n: 5 }); }
      for (let i = 0; i < 4; i++) vine(S, [cx + lean + (R() - 0.5) * r * 1.4, cy + r * 0.72, h - 0.1], 0.8 + R() * 1.4, null); }
    if (more) more(S, q); return done(S); }; }
  MAKE.stack0 = stack(5, [[0, 0, 1.9, 5.6, 0.3], [2.9, 0.9, 1.0, 3.0, 0.1], [-2.5, 1.2, 0.7, 1.7, -0.1]]);
  MAKE.stack1 = stack(13, [[-2.4, 0, 1.3, 4.4, 0.4], [2.4, 0.1, 1.5, 4.2, -0.3]], (S, q) => { S.B.surf((u, v) => { const a = v * TAU, x = lerp(-2.6, 2.7, u), z = 3.6 + 1.0 * Math.sin(PI * u), r = 0.8 + 0.35 * Math.abs(u * 2 - 1) + 0.12 * Math.sin(u * 13 + a * 2); return [x, Math.cos(a) * r, z + Math.sin(a) * r * 0.8]; }, N(q, 18, 8), N(q, 14, 8), () => LAND, { flip: true });
    for (let i = 0; i < 6; i++) crown(S, [-2 + i * 0.8, 0.1, 4.9 + 0.8 * Math.sin(PI * (i + 0.5) / 6)], 0.45 + S.R() * 0.3, i & 1 ? GOLD : LEAF, { n: 5 }); });
  /* an island or a headland: low land with a beach round it, woods and palms, shoals about it */
  function island(seed, W, D2, H, nt, open) { return q => { const S = ctx(seed, q), { B, R } = S, a1 = R() * 6, hAt = (x, y) => { const dx = x / W, dy = y / D2, d = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx), k = 1 + 0.17 * Math.sin(a * 3 + a1) + 0.1 * Math.sin(a * 5 + a1 * 2), u = d / k, bay = open ? 0.8 * Math.exp(-((x - W * 0.25) ** 2 / (W * W * 0.05) + (y - D2 * 0.75) ** 2 / (D2 * D2 * 0.2))) : 0; return H * Math.max(-0.9, 1 - Math.pow(u, 1.5) - bay) * (0.75 + 0.3 * Math.sin(x * 0.9 + a1) * Math.sin(y * 1.1)) + 0.05; };
      B.surf((u, v) => { const x = (u * 2 - 1) * W * 1.35, y = (v * 2 - 1) * D2 * 1.35, h = hAt(x, y); return [x, y, h * (h > 0.75 ? 1.35 : 1)]; }, N(q, 46, 18), N(q, 30, 12), () => WOODED, {});
      for (let i = 0; i < nt; i++) { const a = i * 2.4, d = 0.72 * Math.sqrt((i + 0.4) / nt), x = Math.cos(a) * d * W, y = Math.sin(a) * d * D2, h = hAt(x, y); if (h < 0.4) continue; if (h < 0.9 || i % 5 === 0) palm(S, [x, y, h], 1.1 + R() * 0.7, (R() - 0.5) * 1.2); else crown(S, [x, y, h * 1.25 + 0.25], 0.6 + R() * 0.6, R() < 0.3 ? GOLD : R() < 0.4 ? SHADE : LEAF, { n: 5 }); }
      return done(S); }; }
  MAKE.isle0 = island(3, 7.5, 4.2, 2.6, 34, true); MAKE.isle1 = island(8, 4.2, 2.6, 1.3, 14, false);
  /* a giant limb crossing the view: moss on its back, a plank walk with rope and lanterns, orchids, curtains of green beneath */
  function limb(seed, sg) { return q => { const S = ctx(seed, q), { B, R } = S, W = 15, at = u => [lerp(-W, W, u), Math.sin(u * 4 + seed) * 0.8, sg * (u - 0.5) * 5 + 1.4 * Math.sin(u * 5)], rad = u => lerp(1.7, 0.75, u);
    const P = []; for (let i = 0; i <= 24; i++) P.push(at(i / 24)); stem(S, P, 1.7, 0.75, BARK, 14);
    for (let k = 0; k < 3; k++) { const Q = []; for (let i = 0; i <= 26; i++) { const u = i / 26, p = at(u), h = k * TAU / 3 + u * 7, r = rad(u) * 0.86; Q.push([p[0], p[1] + Math.cos(h) * r, p[2] + Math.sin(h) * r]); } stem(S, Q, 0.5, 0.24, BARK, 7); }
    for (let i = 0; i < 34; i++) { const u = (i + R()) / 34, p = at(u), r = rad(u); B.ell([p[0], p[1] + (R() - 0.5) * r, p[2] + r * 0.88], [0.7 + R() * 0.4, 0.5 + r * 0.35, 0.3], MOSS, { seg: N(q, 9, 5), rings: 4 }); }
    for (let i = 0; i < 40; i++) { const u = 0.08 + i / 40 * 0.84, p = at(u), r = rad(u); B.box([p[0], p[1] + 0.25, p[2] + r * 1.12], [0.3, 0.62, 0.06], 0.02, PLANK); if (i % 5 === 0) { const y = p[1] + 0.9; B.tube([p[0], y, p[2] + r * 1.05], [p[0], y, p[2] + r * 1.05 + 1.15], 0.06, 0.05, PLANK, { seg: 5 }); lamp(S, [p[0], y, p[2] + r * 1.05 + 1.3], 0.18); if (i < 35) { const n = at(u + 5 / 40 * 0.84), r2 = rad(u + 0.105), Q = []; for (let j = 0; j <= 5; j++) { const w = j / 5; Q.push([lerp(p[0], n[0], w), lerp(y, n[1] + 0.9, w), lerp(p[2] + r * 1.05, n[2] + r2 * 1.05, w) + 1.0 - 1.3 * w * (1 - w)]); } stem(S, Q, 0.035, 0.035, PLANK, 4); } } }
    for (let i = 0; i < 22; i++) { const u = 0.03 + R() * 0.94, p = at(u), r = rad(u); vine(S, [p[0], p[1] + r * 0.6, p[2] - r * 0.5], 1.6 + R() * 4, R() < 0.3 ? PINK : R() < 0.2 ? WHITE : null); }
    for (let i = 0; i < 9; i++) { const u = R(), p = at(u), r = rad(u); if (i % 3 === 0) crown(S, [p[0], p[1] - r * 0.9, p[2] + r * 1.3], 0.9 + R() * 0.6, i & 1 ? GOLD : LEAF); else crown(S, [p[0], p[1] + r * 0.75, p[2] + r * 0.45], 0.42, i & 1 ? RED : BLOS, { n: 5 }); }
    for (const [u, dy, L] of [[0.3, -1, 4], [0.62, -1, 5], [0.98, 0, 3]]) { const p = at(u), E = vadd(p, [L * 0.8, dy * 1.6, L * 0.55]); stem(S, bez(p, vadd(p, [L * 0.2, dy * 0.4, L * 0.3]), vadd(E, [-L * 0.3, 0, -0.5]), E, 6), 0.42, 0.16, BARK, 7); crown(S, E, 2.0, LEAF); crown(S, vadd(E, [-1.6, 0.8, -0.3]), 1.4, GOLD); crown(S, vadd(E, [1.7, 0.6, -0.5]), 1.3, SHADE); vine(S, vadd(E, [0.4, 1, -0.6]), 2.4, null); }
    return done(S); }; }
  MAKE.limb0 = limb(2, 1); MAKE.limb1 = limb(6, -1);
  /* the split shell and the survey tent (01's landmark, seen again from 10) */
  MAKE.shell = q => { const S = ctx(77, q), { B } = S; S.B.surf((u, v) => { const a = u * TAU, w = v * (1 + 0.1 * Math.sin(a * 3)); return [Math.cos(a) * w * 8.5, 0.6 + Math.sin(a) * w * 4.8, 0.5 * (1 - v * v * 1.12)]; }, N(q, 34, 14), 8, () => LAND, { flip: true }); pool(S, [0.4, 1.9, 0.55], 3.2, 1.7);
    for (const sd of [-1, 1]) B.surf((u, v) => { const a = lerp(-0.42, 0.98, u) * sd, r = Math.pow(v, 0.85) * 6.4 * (1 + 0.045 * Math.cos(u * 60)), t = sd * 0.16, x = Math.sin(a) * r, z = Math.cos(a) * r; return [sd * 1.1 + x * Math.cos(t) + z * Math.sin(t), -1.3 * Math.sin(v * PI * 0.9) + v * 0.4 - 0.12 * Math.cos(u * 60) * v, 0.3 + z * Math.cos(t) - x * Math.sin(t) * 0.4]; }, N(q, 60, 24), N(q, 12, 6), () => SHELL, { e: u => u, a: (u, v) => v, flip: sd > 0 });
    { const o = [5.4, 2.6, 0.3]; for (const sd of [-1, 1]) B.surf((u, v) => [o[0] + (u * 2 - 1) * 1.5, o[1] + sd * (1 - v) * 1.25, o[2] + v * 1.9], 8, 4, () => CANVAS, { flip: sd > 0 }); B.facet([[o[0] - 1.5, o[1] - 1.25, o[2]], [o[0] - 1.5, o[1] + 1.25, o[2]], [o[0] - 1.5, o[1], o[2] + 1.9]], CANVAS); B.tube([o[0] - 1.5, o[1], o[2] + 1.7], [o[0] - 1.5, o[1], o[2] + 3.1], 0.07, 0.05, PLANK, { seg: 5 }); B.surf((u, v) => [o[0] - 1.5 + u * 0.9, o[1] + 0.03, o[2] + 3.0 - v * 0.5 * (1 - u)], 2, 2, () => LAMP, {}); }
    lamp(S, [3.2, 3.6, 1.5], 0.2); stem(S, [[3.0, 3.6, 0.3], [2.9, 3.6, 1.3], [3.2, 3.6, 1.8]], 0.07, 0.05, PLANK, 5); for (const [x, y] of [[-5.6, -1], [-6.6, 0.8], [7.2, -0.8]]) palm(S, [x, y, 0.2], 3.6, x < 0 ? 1.1 : -1.1); for (const [x, y] of [[-4.2, 2.6], [6.4, 0.2], [-6.2, 2.2]]) crown(S, [x, y, 0.6], 0.7, GOLD, { n: 5 }); return done(S); };
  /* the ancient tree: strands parting round the Sunhole and closing over it, limbs in long sweeps, an umbrella of crowns, roots down its terraces, falls */
  const HOLE = { z: 11.5, r: 3.5 };
  MAKE.elder = q => { const S = ctx(1201, q), { B, R } = S; S.leaf = 1.7; S.bq = 0.62; const wAt = z => 5.0 + 5.6 * Math.exp(-Math.max(0, z + 1) / 3.6) + 3.6 * ss(15, 25, z);
    const strand = (s0, tw, ph, yk, r) => { const P = []; for (let i = 0; i <= 26; i++) { const u = i / 26, z = lerp(-1.5, 25.5, u), s = Math.sign(s0) * cl(Math.abs(s0) + tw * Math.sin(u * 5 + ph), 0.03, 1), W = wAt(z), y = yk * Math.sqrt(Math.max(0.05, 1 - s * s * 0.9)) * 2.7 * (1 + 0.6 * Math.exp(-(z + 1) / 4)), dz = (z - HOLE.z - y * 1.036) / (HOLE.r * 1.4 + 0.9), c = Math.abs(dz) < 1 ? (HOLE.r + 0.95) * Math.pow(1 - dz * dz, 0.42) : 0, x = (s < 0 ? -1 : 1) * (c + Math.abs(s) * (W - c)); P.push([x, y, z]); } stem(S, P, r, r * 0.62, BARK, 9); };
    for (let i = 0; i < 15; i++) strand(-1 + (i + 0.5) / 7.5, 0.1 + R() * 0.12, R() * 6, 1, 1.15 + R() * 0.45); for (let i = 0; i < 11; i++) strand(-1 + (i + 0.5) / 5.5, 0.12, R() * 6, -0.7, 1.35);
    for (let k = 0; k < 3; k++) { const P = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU, r = HOLE.r + 0.6 + 0.3 * Math.sin(a * 3 + k * 2.1); const y = 0.9 + 0.6 * Math.sin(a * 2 + k * 2); P.push([Math.cos(a) * r, y, HOLE.z + y * 1.036 + Math.sin(a) * r * 1.4]); } stem(S, P, 0.62, 0.62, BARK, 8); }
    for (let i = 0; i < 15; i++) { const a = PI * (0.02 + i / 14 * 0.96), L = 11 + R() * 8, c = Math.cos(a), s = Math.sin(a); stem(S, bez([c * 6, s * 2.6, 3.4], [c * 9, s * 4, 1.0], [c * L * 0.8, s * L * 0.42, 0.4 - R()], [c * L, s * L * 0.52, -3 - R() * 1.5], 9), 1.05, 0.24, BARK, 8); if (i % 3 === 1) crown(S, [c * L * 0.75, s * L * 0.4 + 0.4, 0.9], 1.0, i & 1 ? 99 : GOLD); }
    const limbs = [[-1, 19, 17, 4.5, 1.5], [-1, 13, 21, 9, 1.35], [-1, 20, 24, 7, 1.3], [1, 18, 18, 5.5, 1.5], [1, 14, 22, 9, 1.3], [1, 21, 24, 6.5, 1.3], [-1, 7, 24, 12, 1.2], [1, 7, 24, 12.5, 1.2], [-1, 16, 14.5, -0.4, 1.0], [1, 17, 14, 0.2, 1.0]];
    limbs.forEach(([sd, L, z0, up, r], i) => { const y = (i % 3 - 1) * 2.4, E = [sd * L, y, z0 + up], P = bez([sd * 3.4, y * 0.4, z0 - 2], [sd * L * 0.35, y * 0.5, z0 + up * 0.75], [sd * L * 0.7, y, z0 + up * 0.55], E, 11); stem(S, P, r, r * 0.34, BARK, 9);
      for (let k = i < 8 ? 6 : 5; k <= 11; k++) { const p = P[k], n = i < 8 ? 2 : 1; for (let j = 0; j < n; j++) { const a = R() * TAU, d = 1 + R() * 1.6; crown(S, [p[0] + Math.cos(a) * d, p[1] + (j ? 1.5 : -1.5) + Math.sin(a), p[2] + 1.0 + R() * 1.3], (i < 8 ? 1.9 : 1.2) + R() * 1.0, R() < 0.28 ? GOLD : R() < 0.22 ? SHADE : LEAF); } if (R() < 0.85) vine(S, [p[0] + R() - 0.5, p[1] + 1.4, p[2] - 0.3], 2 + R() * 4.6, R() < 0.2 ? PINK : null); }
      if (i > 7 || i === 0 || i === 3) for (let k = 2; k < 11; k += 1) { const p = P[k]; lamp(S, [p[0], p[1] + r, p[2] + r * 0.9 + 0.5], 0.24); if (k < 10) stem(S, [[p[0], p[1] + r, p[2] + r * 0.8], [P[k + 1][0], P[k + 1][1] + r, P[k + 1][2] + r * 0.8]], 0.12, 0.12, PLANK, 5); } });
    for (let i = 0; i < 30; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 30); crown(S, [Math.cos(a) * d * 16, Math.sin(a) * d * 4 - 0.6, 32 - d * d * 4.5 + R() * 1.6], 2.3 + R() * 1.4, R() < 0.35 ? GOLD : LEAF); }
    for (let i = 0; i < 9; i++) crown(S, [-9 + i * 2.25, 3.2 + (i & 1), 26 + (i % 3) * 0.9], 1.9 + R() * 0.6, i % 3 ? LEAF : GOLD);
    columns(S, -7.5, 6.5, 3.4, 9.5, 0.8, -7, (x, y) => (Math.abs(x + 0.6) < 6.4 - (y - 3) * 0.3 ? 1.2 - (y - 3.4) * 1.05 + Math.sin(x * 1.1) * 0.5 : null)); pool(S, [-1, 5.0, 0.75], 3.6, 1.2); pool(S, [0.6, 7.6, -1.9], 4.0, 1.3);
    fall(S, [-2.8, 3.6, 6.4], [-2.6, 4.5, 0.8], 0.8); fall(S, [-0.6, 6.0, 0.8], [-0.2, 6.9, -1.85], 1.3); fall(S, [1.2, 8.8, -1.9], [1.4, 9.6, -7], 1.6); fall(S, [4.6, 4.2, 1.2], [4.8, 5.4, -5], 0.7);
    for (let i = 0; i < 12; i++) { const x = -8 + i * 1.4; crown(S, [x, 6.4 + Math.sin(i * 2) * 2.6, -0.8 - R() * 1.6], 0.7 + R() * 0.6, i % 4 === 1 ? 99 : i & 1 ? LEAF : GOLD, { n: 5 }); }
    return done(S); };

  /* ======================= the gap mask (a stand-in for the world's own V: docs/FA-SKY.md) ======================= */
  const vn2 = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), a), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b); };
  /* 1 where the forest falls away: every open-air tile, and the solid ones but for islands of standing forest along the rims */
  function mask(T) { const { MW, MH, K, N } = T, V = new Uint8Array(N), D = new Uint8Array(N).fill(255), q = new Int32Array(N * 2); let n = 0;
    for (let i = 0; i < N; i++) if (K[i] && K[i] !== 8) { D[i] = 0; q[n++] = i; }
    for (let h = 0; h < n; h++) { const i = q[h], x = i % MW, d = D[i] + 1; if (d > 9) continue; for (let k = 0; k < 4; k++) { const j = k === 0 ? (x ? i - 1 : -1) : k === 1 ? (x < MW - 1 ? i + 1 : -1) : k === 2 ? i - MW : i + MW; if (j >= 0 && j < N && D[j] > d) { D[j] = d; q[n++] = j; } } }
    const keep = new Uint8Array(N); if (T.raw) { for (const p of T.raw.props || []) for (let y = -2; y <= 1; y++) for (let x = -2; x <= p[3] + 1; x++) keep[(Math.floor(p[2]) + y) * MW + Math.floor(p[1]) + x] = 1;
      for (const a of T.raw.arenas || []) for (let k = 0; k < 4; k++) for (let y = -2; y <= 1; y++) for (let x = -1; x <= 1; x++) keep[(Math.floor(a[5][k * 2 + 1]) + y) * MW + Math.floor(a[5][k * 2]) + x] = 1; }
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = y * MW + x; if (K[i] === 8) { V[i] = 1; continue; } if (K[i] || keep[i]) continue; const d = D[i]; V[i] = d > 5 || vn2(x / 5.5, y / 5.5, 5) + d * 0.045 > 0.40 ? 1 : 0; }
    /* no lone tiles either way */
    for (let p = 0; p < 2; p++) for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const i = y * MW + x; if (K[i] || keep[i]) continue; const s = V[i - 1] + V[i + 1] + V[i - MW] + V[i + MW]; if (V[i] && s < 2) V[i] = 0; else if (!V[i] && s > 2) V[i] = 1; }
    return V; }

  /* ======================= the region itself, seen from the heights: a relief of the baked map ======================= */
  const RK = 40;   // (tiles a model unit)
  const COAST = [[-90, 640], [10, 622], [60, 633], [115, 637], [185, 606], [205, 640], [225, 658], [300, 686], [345, 680], [395, 640], [425, 622], [470, 614], [570, 598], [612, 570], [656, 590], [760, 560]];
  const coast = x => { for (let i = 1; i < COAST.length; i++) if (x <= COAST[i][0]) { const a = COAST[i - 1], b = COAST[i]; return lerp(a[1], b[1], ss(a[0], b[0], x)); } return COAST[COAST.length - 1][1]; };
  let PADZ = null; const padz = () => PADZ || (PADZ = AF.D.districts.map(d => [d.centre[0], d.centre[1], d.altM + d.riseM / 2]));
  function altAt(x, y) { let s = 0, w = 0; for (const p of padz()) { const d2 = (x - p[0]) ** 2 + (y - p[1]) ** 2 + 900, k = 1 / (d2 * d2); s += p[2] * k; w += k; } return s / w; }
  MAKE.region = q => { const S = ctx(501, q), { B } = S, x0 = -110, x1 = 766, y0 = -60, y1 = 860, h = (x, y) => { const c = coast(x) + 9 * (vn2(x / 14, 1, 3) - 0.5) + 14 * (vn2(x / 45, 9, 4) - 0.5), d = c - y; if (d < 0) return [0, d]; const a = altAt(x, y) / 240, n = vn2(x / 26, y / 26, 7) * 0.65 + vn2(x / 9, y / 9, 8) * 0.35; return [Math.min(1, d / 30) * (0.035 + a * 0.85 + (n - 0.3) * (0.10 + a * 0.25)) + 0.02, d]; };
    let cx = NaN, cy = 0, cv = null; const at = (u, v) => { const x = lerp(x0, x1, u), y = lerp(y0, y1, v); if (x !== cx || y !== cy) { cx = x; cy = y; cv = h(x, y); } return cv; };
    B.surf((u, v) => [(lerp(x0, x1, u) - 328) / RK, (lerp(y0, y1, v) - 352) / RK, Math.max(0, at(u, v)[0]) * 3.0], N(q, 130, 60), N(q, 130, 60), () => REGION, { e: (u, v) => cl(-at(u, v)[1] / 130, 0, 1), a: (u, v) => cl(at(u, v)[0], 0, 1) }); return done(S); };

  /* ======================= the pictures ======================= */
  const PIC = {}, STATS = { baked: 0, bakeMs: 0, meshMs: 0, flat: 0, laid: 0, frames: 0, frameMs: 0, tris: 0, released: 0, log: [] };
  /* no GPU: the mesh's triangles painted back to front, a flat colour each, in the materials' own middling colours */
  const FLAT = { 90: [96, 98, 92], 91: [112, 84, 56], 92: [40, 92, 46], 93: [106, 138, 48], 94: [60, 200, 190], 95: [226, 246, 250], 96: [214, 196, 146], 97: [255, 220, 130], 98: [84, 132, 48], 99: [220, 60, 60], 101: [146, 106, 62], 102: [240, 224, 180], 103: [244, 214, 196], 105: [140, 230, 220], 106: [84, 124, 56], 107: [240, 255, 250], 108: [92, 142, 52] };
  const BC = { 0.1: [150, 152, 56], 0.2: [44, 96, 54], 0.3: [250, 190, 206], 0.4: [226, 48, 40] };
  function flat(M, s) { const p = M.raw.P, n = M.raw.N, a = M.raw.M, x = M.raw.X, I = M.raw.I; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 3) { const X = p[i], y = p[i + 1] * GY - p[i + 2] * ZK; if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const cv = mkc((x1 - x0) * s + 4, (y1 - y0) * s + 4), g = cv.getContext('2d'), ox = 2 - x0 * s, oy = 2 - y0 * s, L = [];
    for (let i = 0; i < I.length; i += 3) { const u = I[i], v = I[i + 1], w = I[i + 2]; if (n[u * 3 + 1] * 0.69 + n[u * 3 + 2] * 0.72 < -0.05) continue; L.push([(p[u * 3 + 1] + p[v * 3 + 1] + p[w * 3 + 1]) * 0.6945 + (p[u * 3 + 2] + p[v * 3 + 2] + p[w * 3 + 2]) * 0.7195, u, v, w]); } L.sort((A, B) => A[0] - B[0]);
    for (const [, u, v, w] of L) { const id = Math.floor(a[u] + 0.004), fr = Math.round((a[u] - id) * 10) / 10; if (id === 96 && p[u * 3 + 2] < -0.03) continue; let c = (id === 92 || id === 108) && BC[fr] ? BC[fr] : FLAT[id] || FLAT[92]; if (id === 106 && x[u * 4 + 1] < 0.008) c = [44, 160, 184]; if (id === 96 && p[u * 3 + 2] > 0.6 && n[u * 3 + 2] > 0.6) c = [110, 150, 60]; const k = 0.62 + 0.6 * Math.max(0, n[u * 3] * SUN[0] + n[u * 3 + 1] * SUN[1] + n[u * 3 + 2] * SUN[2]); g.fillStyle = 'rgb(' + c.map(q => Math.min(255, Math.round(q * k))).join() + ')'; g.beginPath(); for (const q of [u, v, w]) g.lineTo(p[q * 3] * s + ox, (p[q * 3 + 1] * GY - p[q * 3 + 2] * ZK) * s + oy); g.fill(); }
    STATS.flat++; return { cv, s, foot: [ox, oy] }; }
  /* a model's picture at s px a unit, from the kit, on a canvas of its own size (so its memory is let go with it) */
  function render(name, M, s, ink) { const K = KIT(); if (K.usable()) { const p = K.bake('sky:' + name, M, { px: s, q: 1, h: 1, shadow: 0, ink, light: 'sky', now: true }), r = p.fr[0]; if (r) { const cv = mkc(r.w, r.h); cv.getContext('2d').drawImage(r.cv, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); K.free('sky'); return { cv, s, foot: [r.ax, r.ay], gl: true }; } K.free('sky'); STATS.err = K.S.why; } return flat(M, s); }
  const GLOW = {}; function glowS(col) { if (GLOW[col]) return GLOW[col]; const s = mkc(64, 64), g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.25, `rgba(${col},.5)`); gr.addColorStop(0.6, `rgba(${col},.13)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GLOW[col] = s); }
  const HON = '255,214,122', WHT = '255,250,226';
  /* where a model's foot goes into the mist: [gone, whole], in units below its foot on the picture */
  const FOOT = { tower0: [2.2, -1.6], tower1: [2.4, -1.4], terr0: [6.6, 2.4], terr1: [6.6, 2.4], tops0: [3.4, 0.2], tops1: [2.6, 0], elder: [11.5, 4.5] };
  /* bake one: L gives the haze (colour, strength), stronger toward the foot */
  function bake(key, name, s, L) { const t0 = nowMs(); let D; try { D = MAKE[name](KIT().usable() ? (low() ? 0.6 : 1) : 0.42); } catch (e) { STATS.err = name + ': ' + (e && e.stack || e); return null; } const t1 = nowMs(), P = render(name, D.mesh, s, L.ink == null ? 0 : L.ink), g = P.cv.getContext('2d'), W = P.cv.width, H = P.cv.height, f = P.foot; g.save();
    if (L.ha) { g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(${L.haze},${(L.ha * 0.72).toFixed(3)})`); gr.addColorStop(1, `rgba(${L.haze},${Math.min(1, L.ha * 1.35).toFixed(3)})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    const FT = FOOT[name]; if (FT) { const y1 = f[1] + FT[0] * s, y0 = f[1] + FT[1] * s, gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(0, y0, W, H - y0 + 1); }
    g.restore(); const lamps = D.lamps.map(([p, r]) => { const q = P2(p); return [f[0] + q[0] * s, f[1] + q[1] * s, r * s]; });
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, y, r] of lamps) { const R = Math.max(2.5, r * 4.6); g.globalAlpha = 0.6 * (1 - (L.ha || 0) * 0.7); g.drawImage(glowS(HON), x - R, y - R, R * 2, R * 2); } g.restore();
    const o = { cv: P.cv, s, foot: f, lamps, name, falls: D.falls.map(([a, b, w]) => { const p = P2(a), q = P2(b); return [f[0] + p[0] * s, f[1] + p[1] * s, f[0] + q[0] * s, f[1] + q[1] * s, w * s]; }), gl: !!P.gl };
    STATS.baked++; STATS.tris += D.mesh.tris; STATS.meshMs += t1 - t0; STATS.bakeMs += nowMs() - t0; if (STATS.log.length < 60) STATS.log.push(key + ' ' + W + 'x' + H + ' ' + D.mesh.tris + 't ' + Math.round(t1 - t0) + '+' + Math.round(nowMs() - t1) + 'ms'); return o; }
  const BW = { t: -1e9, n: 0 }; let LOADING = false;
  const budget = () => { if (LOADING) return true; const t = nowMs(); if (t - BW.t > 14) { BW.t = t; BW.n = 0; } return BW.n < 1; };
  function pic(name, li, s, L) { const key = name + '|' + L.key + li, h = PIC[key]; if (h) { h.used = STATS.frames; if (Math.abs(s / h.s - 1) < 0.24 || !budget()) return h; } else if (!budget()) return null; BW.n++; const p = bake(key, name, s, L); if (!p) return h || null; if (h) h.cv.width = h.cv.height = 1; p.used = STATS.frames; return (PIC[key] = p); }
  const mem = () => { let m = 0; for (const k in PIC) m += PIC[k].cv.width * PIC[k].cv.height * 4; for (const k in TILE) m += TILE[k].width * TILE[k].height * 4; if (BUF) m += BUF.width * BUF.height * 4; return m; };

  /* ======================= the soft tiles: sea, valley, light on the water, mist ======================= */
  const TILE = {};
  /* per-pixel tiles from wrapping noise: fn(u, v, n, cell) -> [r, g, b, a]; n(u, v, freq, seed) and cell(...) wrap */
  function pix(S, fn) { const cv = mkc(S, S), g = cv.getContext('2d'), im = g.createImageData(S, S), D = im.data, pn = (x, y, f, s) => { x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (X, Y) => hash(((X % f) + f) % f, ((Y % f) + f) % f, s); return lerp(lerp(h(i, j), h(i + 1, j), p), lerp(h(i, j + 1), h(i + 1, j + 1), p), q); };
    const cell = (x, y, f, s) => { x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y); let d1 = 9, d2 = 9, id = 0, ex = 0, ey = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = ((i + a) % f + f) % f, Y = ((j + b) % f + f) % f, px = i + a + 0.15 + 0.7 * hash(X, Y, s), py = j + b + 0.15 + 0.7 * hash(X, Y, s + 9), dx = px - x, dy = py - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = hash(X, Y, s + 5); ex = dx; ey = dy; } else if (d < d2) d2 = d; } return [Math.sqrt(d1), Math.sqrt(d2), id, ex, ey]; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = fn((x + 0.5) / S, (y + 0.5) / S, pn, cell), k = (y * S + x) * 4; D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = c[3] == null ? 255 : c[3]; } g.putImageData(im, 0, 0); return cv; }
  const mx = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const TILES = {
    sea: () => pix(320, (u, v, n) => { const w = n(u, v, 4, 3) * 0.55 + n(u, v, 9, 4) * 0.3 + n(u, v, 21, 5) * 0.15, reef = ss(0.50, 0.62, w), sh = ss(0.40, 0.30, w); let c = mx([18, 128, 168], [36, 176, 196], n(u, v, 6, 8)); c = mx(c, [94, 222, 208], sh * 0.9); c = mx(c, [232, 236, 190], ss(0.29, 0.2, w) * 0.55); c = mx(c, [16, 92, 122], reef * (0.35 + 0.5 * n(u, v, 34, 6))); const r = Math.pow(n(u, v, 60, 7), 6); return [c[0] + r * 60, c[1] + r * 60, c[2] + r * 50]; }),
    valley: () => pix(320, (u, v, n, cell) => { const c1 = cell(u, v, 17, 2), rv = Math.abs(n(u, v, 3, 11) + 0.35 * n(u, v, 7, 12) - 0.70), lit = cl(0.62 + (c1[3] * 0.5 + c1[4] * 0.7) * 0.55 - c1[0] * 0.55, 0, 1); let c = mx([12, 58, 52], mx([52, 122, 70], [120, 158, 72], c1[2]), lit); c = mx(c, [10, 50, 50], ss(0.14, 0.0, c1[1] - c1[0]) * 0.7); c = mx(c, [30, 84, 70], ss(0.075, 0.05, rv)); c = mx(c, mx([42, 184, 178], [150, 236, 220], n(u, v, 24, 6)), ss(0.05, 0.034, rv)); return c; }),
    caus: () => pix(176, (u, v, n, cell) => { const w = cell(u + 0.02 * Math.sin(v * TAU * 2), v + 0.02 * Math.sin(u * TAU * 3), 6, 3), e = w[1] - w[0]; return [236, 255, 246, 255 * Math.min(1, Math.exp(-e * e * 90) * 0.75 + Math.exp(-e * e * 18) * 0.22)]; }),
    mist: () => pix(192, (u, v, n) => { const f = n(u, v, 3, 21) * 0.5 + n(u, v, 7, 22) * 0.3 + n(u, v, 15, 23) * 0.2; return [255, 255, 255, 255 * ss(0.42, 0.78, f) * 0.95]; }),
    cloud: () => { const cv = mkc(512, 200), g = cv.getContext('2d'), R = rnd(88); for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 46; i++) { const u = i / 45 * 2 - 1, a = Math.pow(1 - u * u, 0.7), r = (22 + R() * 34) * (0.35 + a * 0.75), x = 256 + u * 205, y = 128 - R() * 62 * a - (pass === 2 ? 14 : 0) + (pass === 0 ? 16 : 0), c = ['150,178,204', '226,234,240', '255,253,246'][pass], k = pass === 2 ? 0.75 : 1; const gr = g.createRadialGradient(x, y, r * k * 0.1, x, y, r * k); gr.addColorStop(0, `rgba(${c},.62)`); gr.addColorStop(0.55, `rgba(${c},.34)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.fill(); } return cv; },
    shad: () => { const cv = mkc(128, 64), g = cv.getContext('2d'); g.scale(1, 0.5); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(6,30,44,.8)'); gr.addColorStop(0.5, 'rgba(6,30,44,.42)'); gr.addColorStop(1, 'rgba(6,30,44,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return cv; },
    ray: () => { const cv = mkc(64, 256), g = cv.getContext('2d'); let gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,246,206,0)'); gr.addColorStop(0.3, 'rgba(255,246,206,.55)'); gr.addColorStop(0.5, 'rgba(255,248,214,1)'); gr.addColorStop(0.62, 'rgba(255,246,206,.6)'); gr.addColorStop(1, 'rgba(255,246,206,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); g.globalCompositeOperation = 'destination-in'; gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,.2)'); gr.addColorStop(0.15, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); return cv; },
    drop: () => pix(48, (u, v, n) => [255, 255, 255, 255 * ss(0.55, 0.8, n(u, v, 9, 3) * 0.6 + n(u, v, 4, 5) * 0.4) * ss(0, 0.2, u) * ss(1, 0.8, u)]) };
  const tile = k => TILE[k] || (TILE[k] = TILES[k]());
  function lay(g, cv, S, ox, oy, w, h) { const x0 = ((ox % S) + S) % S - S, y0 = ((oy % S) + S) % S - S; for (let y = y0; y < h; y += S) for (let x = x0; x < w; x += S) g.drawImage(cv, x, y, S + 0.6, S + 0.6); }

  /* ======================= the bands and their depths ======================= */
  /* z: a world tile there is z tiles on the screen; sc: how big a model unit is there; sp: the grid's spacing; haze, its strength; w: [model, weight, ...]; land: the same inland */
  const LV = {
    shore: { key: 's', L: [{ z: 0.15, sc: 2.3, sp: 40, haze: '178,226,232', ha: 0.42, p: 0.8, w: ['isle0', 5, 'isle1', 3, 'stack0', 3, 'stack1', 2], land: ['isle0', 5, 'tops0', 5, 'isle1', 1] },
      { z: 0.27, sc: 1.75, sp: 27, haze: '120,204,214', ha: 0.2, p: 0.72, w: ['stack0', 5, 'stack1', 4, 'isle1', 4, 'isle0', 2], land: ['tops0', 5, 'isle0', 3, 'stack0', 2, 'tower1', 2] },
      { z: 0.44, sc: 1.4, sp: 25, haze: '20,80,100', ha: 0.1, p: 0.62, ink: 0.5, w: ['stack0', 5, 'stack1', 4, 'isle1', 4], land: ['tops1', 4, 'stack0', 3, 'tower1', 2, 'isle1', 2] }] },
    lower: { key: 'l', L: [{ z: 0.15, sc: 1.75, sp: 34, haze: '176,214,176', ha: 0.5, p: 0.9, w: ['terr0', 5, 'terr1', 4, 'tower0', 4, 'tops0', 3] },
      { z: 0.27, sc: 1.35, sp: 26, haze: '74,140,122', ha: 0.26, p: 0.85, w: ['terr1', 4, 'tower0', 4, 'tower1', 4, 'bridge', 4, 'terr0', 3, 'tops0', 2] },
      { z: 0.44, sc: 1.15, sp: 25, haze: '6,38,38', ha: 0.2, p: 0.7, ink: 0.5, w: ['tower1', 4, 'bridge', 5, 'terr0', 3, 'tops0', 3, 'tower0', 3, 'terr1', 2] }] },
    high: { key: 'h', L: [{ z: 0.13, sc: 1.7, sp: 44, haze: '196,224,226', ha: 0.42, p: 0.62, w: ['tops0', 6, 'tower0', 3, 'terr0', 2] },
      { z: 0.25, sc: 1.5, sp: 34, haze: '128,176,170', ha: 0.22, p: 0.72, w: ['limb0', 5, 'limb1', 4, 'tops0', 5, 'tower1', 2] },
      { z: 0.42, sc: 1.3, sp: 34, haze: '16,52,44', ha: 0.12, p: 0.6, ink: 0.5, w: ['limb1', 5, 'limb0', 5, 'tops1', 4] }] } };
  const RAD = { tower0: 9, tower1: 9, terr0: 14, terr1: 14, bridge: 12, tops0: 9, tops1: 7, stack0: 6, stack1: 6, isle0: 10, isle1: 7, limb0: 18, limb1: 18, shell: 9 };
  const bandAt = y => (y > 515 ? 'shore' : y > 247 ? 'lower' : 'high');
  /* authored: the piece an overlook is composed round: { b: band key, li: depth, x, y (world), n: model, fl } */
  const SET = [];
  function pickOf(W, h) { let t = 0; for (let i = 1; i < W.length; i += 2) t += W[i]; h *= t; for (let i = 0; i < W.length; i += 2) if ((h -= W[i + 1]) < 0) return W[i]; return W[0]; }
  const CELL = new Map();
  function cellOf(b, li, L, i, j) { const k = L.key2 + i + ',' + j; let e = CELL.get(k); if (e !== undefined) return e; e = null; const s = 100 + li * 17; if (hash(i, j, s) < L.p) { const x = (i + 0.12 + 0.76 * hash(i, j, s + 1)) * L.sp, y = (j + 0.12 + 0.76 * hash(i, j, s + 2)) * L.sp, W = L.land && coast(x) - y > 26 ? L.land : L.w; e = { x, y, n: pickOf(W, hash(i, j, s + 3)), fl: hash(i, j, s + 4) < 0.5 }; }
    if (CELL.size > 900) CELL.clear(); CELL.set(k, e); return e; }

  /* ======================= per frame ======================= */
  let BUF = null, CUR = null;
  const KTREE = { x: 338, y: 232 };
  const LIST = [];
  function layer(g, o, B, li, a) { const L = B.L[li], { w, h, T, cx, cy, kb, alt } = o, z = L.z * alt, Tz = T * z * kb, s = Tz * L.sc, sp = L.sp, hw = w / 2, hh = h / 2, R = 16 * L.sc; L.key2 = L.key2 || B.key + li + '_'; L.key = B.key; LIST.length = 0;
    const i0 = Math.floor((cx - hw / Tz - R) / sp), i1 = Math.floor((cx + hw / Tz + R) / sp), j0 = Math.floor((cy - hh / Tz - R) / sp), j1 = Math.floor((cy + hh / Tz + R * 1.8) / sp);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const e = cellOf(B.key, li, L, i, j); if (e) LIST.push(e); }
    for (const e of SET) if (e.b === B.key && e.li === li) { for (let q = LIST.length - 1; q >= 0; q--) if (Math.abs(LIST[q].x - e.x) < 14 * L.sc && Math.abs(LIST[q].y - e.y) < 14 * L.sc) LIST.splice(q, 1); LIST.push(e); }
    LIST.sort((p, q) => p.y - q.y || p.x - q.x); g.globalAlpha = a;
    for (const e of LIST) { const X = hw + (e.x - cx) * Tz, Y = hh + (e.y - cy) * Tz, r = (RAD[e.n] || 12) * s; if (X + r < 0 || X - r > w || Y + r * 0.7 < 0 || Y - r * 1.7 > h) continue; const p = pic(e.n, li, s, L); if (!p) continue; const m = s / p.s, W = p.cv.width * m, H = p.cv.height * m, fx = p.foot[0] * m, fy = p.foot[1] * m;
      if (e.fl) { g.save(); g.translate(X, 0); g.scale(-1, 1); g.drawImage(p.cv, -fx, Y - fy, W, H); g.restore(); } else g.drawImage(p.cv, X - fx, Y - fy, W, H); STATS.laid++;
      if (li && !o.low) live(g, p, X, Y, m, e.fl ? -1 : 1, o.t, e.x, a); } g.globalAlpha = 1; }
  /* what moves on a laid picture: water running down its falls, its lanterns breathing */
  function live(g, p, X, Y, m, f, t, ph, a) { const d = p.falls.length ? tile('drop') : null; for (let i = 0; i < p.falls.length && i < 7; i++) { const [x0, y0, x1, y1, w] = p.falls[i], H = (y1 - y0) * m, W = w * m * 1.7; if (H < 5) continue; const x = X + ((x0 + x1) / 2 - p.foot[0]) * m * f - W / 2, y = Y + (y0 - p.foot[1]) * m, S = Math.max(14, W * 1.5), u = ((t * (26 + S * 0.6) + ph * 9 + i * 7) % S); g.globalAlpha = 0.5 * a; for (let q = u - S; q < H; q += S) { const a0 = Math.max(0, -q), b0 = Math.min(S, H - q); if (b0 - a0 > 1) g.drawImage(d, 0, a0 / S * 48, 48, (b0 - a0) / S * 48, x, y + q + a0, W, b0 - a0); } }
    if (p.lamps.length) { const S = glowS(HON); g.globalCompositeOperation = 'lighter'; for (let i = (Math.floor(ph) & 1); i < p.lamps.length; i += 2) { const L = p.lamps[i], v = 0.5 + 0.5 * Math.sin(t * (1.1 + (i % 5) * 0.23) + ph + i * 1.9), r = Math.max(4, L[2] * m * 6) * (0.8 + 0.3 * v); g.globalAlpha = (0.18 + 0.34 * v) * a; g.drawImage(S, X + (L[0] - p.foot[0]) * m * f - r, Y + (L[1] - p.foot[1]) * m - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over'; } g.globalAlpha = a; }
  /* the ancient tree: by its bearing and distance; the sun in its hole */
  function elder(g, o) { const { w, h, T, kb, cx, cy } = o, dx = KTREE.x - cx, dy = cy - KTREE.y, d = Math.hypot(dx, dy), k = 52 / (d + 92), s = T * kb * k, X = w / 2 + T * kb * (2.6 * Math.tanh(dx / 150) + dx * 0.004), Y = h / 2 + T * kb * (lerp(4.4, -3.3, ss(-120, 190, dy)) + k * 4.5);
    const L = { key: 'e', haze: d > 300 ? '170,214,226' : d > 120 ? '176,212,190' : '186,214,196', ha: lerp(0.20, 0.52, ss(40, 420, d)) }, p = pic('elder', 0, s, L); if (!p) return; const m = s / p.s;
    const q = P2([0, 0.6, HOLE.z + 0.6]), HX = X + q[0] * s, HY = Y + q[1] * s, r = HOLE.r * s, t = o.t || 0;
    /* the light behind the opening first: a bright day through it */
    g.globalAlpha = 1; g.fillStyle = 'rgb(255,250,224)'; g.beginPath(); g.arc(HX, HY, r * 1.12, 0, TAU); g.fill(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55; g.drawImage(glowS(WHT), HX - r * 5, HY - r * 5, r * 10, r * 10); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(p.cv, X - p.foot[0] * m, Y - p.foot[1] * m, p.cv.width * m, p.cv.height * m); STATS.laid++;
    if (!o.low) live(g, p, X, Y, m, 1, t, 3, 1);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.62 + 0.06 * Math.sin(t * 0.7); g.drawImage(glowS(HON), HX - r * 3.4, HY - r * 3.4, r * 6.8, r * 6.8); if (!o.low) { const S = tile('ray'); for (let i = 0; i < 5; i++) { g.save(); g.translate(HX, HY); g.rotate(-0.9 + i * 0.43 + 0.03 * Math.sin(t * 0.2 + i)); g.globalAlpha = 0.20 + 0.06 * Math.sin(t * 0.33 + i * 2); g.drawImage(S, -r * 0.8, r * 0.2, r * 1.6, r * 7.5); g.restore(); } } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  /* birds a long way down, with their shadows; a slow round each */
  function birds(g, o, n, col, k) { const { w, h, T, kb, cx, cy, t } = o, S = T * kb; for (let i = 0; i < n; i++) { const z = 0.3 + 0.05 * (i % 3), wx = w * 1.5, wy = h * 1.4, a = t * (0.16 + 0.03 * i) + i * 2.1, X = ((i * 397 - cx * z * S + Math.cos(a) * S * 2.4 + t * S * 0.22) % wx + wx) % wx - w * 0.25, Y = ((i * 611 - cy * z * S + Math.sin(a) * S * 1.5) % wy + wy) % wy - h * 0.2, r = S * (0.17 + 0.05 * (i % 3)) * k, f = Math.sin(t * 6.5 + i * 1.7) * (Math.sin(t * 0.8 + i) > -0.2 ? 1 : 0.15), hd = Math.cos(a) * 0.5;
      for (let q = 0; q < 2; q++) { g.save(); g.translate(X + (q ? 0 : S * 0.35), Y + (q ? 0 : S * 0.75)); g.rotate(hd); g.globalAlpha = q ? 0.95 : 0.22; g.fillStyle = q ? col : '#06303c'; g.beginPath(); g.moveTo(-r, -r * 0.35 * f); g.quadraticCurveTo(-r * 0.45, -r * (0.42 + 0.2 * f), 0, 0); g.quadraticCurveTo(r * 0.45, -r * (0.42 + 0.2 * f), r, -r * 0.35 * f); g.quadraticCurveTo(r * 0.4, -r * 0.1, 0, r * 0.26); g.quadraticCurveTo(-r * 0.4, -r * 0.1, -r, -r * 0.35 * f); g.fill(); g.restore(); } } g.globalAlpha = 1; }
  const GRAD = {}; const vgrad = (g, k, h, st) => { const c = GRAD[k]; if (c && c.h === h && c.g === g) return c.v; const v = g.createLinearGradient(0, 0, 0, h); for (const [u, col] of st) v.addColorStop(u, col); GRAD[k] = { h, g, v }; return v; };
  const REG = { key: 'h', haze: '150,204,216', ha: 0.16 };
  function band(g, o, b, a) { const { w, h, T, kb, cx, cy, t } = o, B = LV[b], S = T * kb; g.globalAlpha = a;
    const mist = (z, al, sz, dy) => { g.globalAlpha = al * a; lay(g, tile('mist'), S * sz, -cx * z * S + t * S * 0.10, -cy * z * S + dy * S, w, h); g.globalAlpha = a; };
    if (b === 'shore') { lay(g, tile('sea'), S * 9, -cx * 0.09 * S, -cy * 0.09 * S, w, h); if (!o.low) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.30 * a; lay(g, tile('caus'), S * 2.6, -cx * 0.10 * S + t * S * 0.05, -cy * 0.10 * S + t * S * 0.03, w, h); g.globalAlpha = 0.20 * a; lay(g, tile('caus'), S * 4.1, -cx * 0.10 * S - t * S * 0.04, -cy * 0.10 * S + t * S * 0.05, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; }
      g.fillStyle = vgrad(g, 's', h, [[0, 'rgba(214,240,240,.86)'], [0.16, 'rgba(188,232,236,.55)'], [0.42, 'rgba(150,220,226,.12)'], [0.7, 'rgba(6,70,104,.0)'], [1, 'rgba(6,60,96,.34)']]); g.fillRect(0, 0, w, h); }
    else if (b === 'lower') { lay(g, tile('valley'), S * 7.5, -cx * 0.09 * S, -cy * 0.09 * S, w, h); g.fillStyle = vgrad(g, 'l', h, [[0, 'rgba(226,232,178,.90)'], [0.2, 'rgba(190,220,178,.70)'], [0.5, 'rgba(112,176,154,.44)'], [1, 'rgba(8,52,56,.50)']]); g.fillRect(0, 0, w, h); }
    else { const Tz = S * 0.0205, p = pic('region', 0, Tz * RK * 0.6, REG); g.fillStyle = '#4fb0c4'; g.fillRect(0, 0, w, h); if (p) { const m = Tz * RK / p.s; g.drawImage(p.cv, w / 2 + (328 - cx) * Tz - p.foot[0] * m, h / 2 + ((352 - cy) * Tz) - p.foot[1] * m + S * 1.2, p.cv.width * m, p.cv.height * m); }
      if (!o.low) for (let q = 0; q < 2; q++) { const im = tile(q ? 'cloud' : 'shad'); for (let i = 0; i < 6; i++) { const cz = 0.055 + 0.012 * (i % 3), W = S * (3.6 + (i % 3) * 1.3), px = w * 1.7, py = h * 1.35, X = ((i * 523 * kb - cx * cz * S + t * S * (0.05 + 0.01 * i)) % px + px) % px - w * 0.35, Y = ((i * 389 * kb - cy * cz * S) % py + py) % py - h * 0.17; g.globalAlpha = (q ? 0.86 : 0.5) * a; g.drawImage(im, X - W / 2 + (q ? 0 : S * 0.7), Y - W * 0.2 + (q ? 0 : S * 1.3), W, W * (q ? 0.39 : 0.42)); } } g.globalAlpha = a;
      g.fillStyle = vgrad(g, 'h', h, [[0, 'rgba(232,244,240,.80)'], [0.22, 'rgba(206,234,236,.42)'], [0.55, 'rgba(180,222,230,.10)'], [1, 'rgba(20,84,110,.16)']]); g.fillRect(0, 0, w, h); }
    if (!o.low) layer(g, o, B, 0, a);
    if (b !== 'high') { if (!o.drew) { elder(g, o); o.drew = 1; g.globalAlpha = a; } mist(0.2, b === 'lower' ? 0.62 : 0.2, 7, 0); } else mist(0.18, 0.34, 7, 0);
    layer(g, o, B, 1, a); if (b === 'high' && !o.drew) { elder(g, o); o.drew = 1; g.globalAlpha = a; }
    if (!o.low) birds(g, o, b === 'lower' ? 3 : 5, b === 'lower' ? '#F4F0D8' : '#FFFFFF', 1);
    mist(0.35, b === 'lower' ? 0.40 : b === 'high' ? 0.3 : 0.10, 8.5, 2);
    layer(g, o, B, 2, a); g.globalAlpha = 1; }
  /* the far view into the engine's canvas, in the box it clips to: W, H the screen, T a tile's size, cam in tiles, t the stage's clock */
  function draw(c, W, H, T, cam, t) { const t0 = nowMs(), m = c.getTransform ? c.getTransform() : null, k = m ? cl(Math.hypot(m.a, m.b), 0.5, 4) : 1, lo = low(), kb = Math.max(0.5, k * 0.5) * (lo ? 0.75 : 1), w = Math.ceil(W * kb), h = Math.ceil(H * kb);
    if (!BUF || BUF.width < w || BUF.height < h || BUF.width * BUF.height > w * h * 2) { if (BUF) BUF.width = BUF.height = 1; BUF = mkc(w, h); for (const q in GRAD) delete GRAD[q]; } const g = BUF.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = true;
    const cx = cam.x, cy = cam.y; t = calm() ? 0 : t || 0; STATS.laid = 0; STATS.frames++;
    const q = { w, h, T, cx, cy, kb, t, low: lo, alt: 1 - 0.2 * ss(0, 220, altAt(cx, cy)) }, b = bandAt(cy), f = cy > 380 ? cl((cy - 503) / 24, 0, 1) : cl((cy - 235) / 24, 0, 1), up = cy > 380 ? 'lower' : 'high', dn = cy > 380 ? 'shore' : 'lower';   /* (two lands meet over 24 tiles of the way up; the higher, the deeper and smaller all of it) */
    if (f < 1) band(g, q, up, 1); if (f > 0) { q.drew = 0; band(g, q, dn, f); }
    if (b !== CUR || STATS.frames % 120 === 0) { CUR = b; trim(); }
    /* shafts of sun over it all */
    if (!lo) { const S = tile('ray'); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const sx = w * (0.1 + i * 0.38) - ((cx * 0.35 * kb * 6) % (w * 0.38)) + Math.sin(t * 0.13 + i * 1.7) * 9 * kb; g.save(); g.translate(sx + w * 0.2, -10); g.rotate(0.42); g.globalAlpha = (b === 'lower' ? 0.24 : 0.13) + 0.05 * Math.sin(t * 0.21 + i * 2.3); g.drawImage(S, -w * 0.09, 0, w * (0.16 + 0.05 * i), h * 1.25); g.restore(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    c.save(); c.imageSmoothingEnabled = true; c.drawImage(BUF, 0, 0, w, h, 0, 0, W, H); c.restore(); STATS.frameMs = STATS.frameMs * 0.92 + (nowMs() - t0) * 0.08; return true; }
  /* pictures not laid for a while (a land left behind) are let go */
  function trim() { for (const k in PIC) { const p = PIC[k]; if (STATS.frames - p.used > 600) { p.cv.width = p.cv.height = 1; delete PIC[k]; } } }
  function preload(cam, T, kb) { const b = bandAt(cam.y), B = LV[b], jobs = [], alt = 1 - 0.2 * ss(0, 220, altAt(cam.x, cam.y)), add = f => jobs.push(() => { LOADING = true; try { f(); } catch (e) { STATS.err = String(e && e.stack || e); } LOADING = false; });
    for (const k of b === 'shore' ? ['sea', 'caus', 'mist', 'ray'] : b === 'lower' ? ['valley', 'mist', 'ray', 'drop'] : ['cloud', 'shad', 'mist', 'ray', 'drop']) add(() => tile(k));
    B.L.forEach((L, li) => { L.key = B.key; if (li || !low()) for (const n of new Set((L.land && coast(cam.x) - cam.y > 60 ? L.land : L.w).filter(q => typeof q === 'string'))) add(() => pic(n, li, T * L.z * alt * kb * L.sc, L)); }); return jobs; }
  function release() { for (const k in PIC) { PIC[k].cv.width = PIC[k].cv.height = 1; delete PIC[k]; } for (const k in TILE) { TILE[k].width = TILE[k].height = 1; delete TILE[k]; } for (const k in GLOW) delete GLOW[k]; for (const k in GRAD) delete GRAD[k]; if (BUF) { BUF.width = BUF.height = 1; BUF = null; } CELL.clear(); CUR = null; STATS.released++; }
  const clock = () => { try { const L = AF.game && AF.game.live && AF.game.live(); if (L && L.X && L.X.g) return L.X.g.t; } catch (e) {} return nowMs() / 1000; };
  if (typeof AF_GROUND !== 'undefined') AF_GROUND.onFar('sky', 0, (c, W, H, T, cam) => { try { return draw(c, W, H, T, cam, clock()); } catch (e) { if (!STATS.err) console.warn('AF_FAR', e); STATS.err = String(e); return false; } });
  return { MAKE, P2, HOLE, mask, render, draw, preload, release, tile, glowS, clock, LV, SET, PIC, get stats() { return Object.assign({ mem: mem(), pics: Object.keys(PIC).length }, STATS); } };
})();
if (typeof window !== 'undefined') window.AF_FAR = AF_FAR;
