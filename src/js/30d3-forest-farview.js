/* ---------- Ancient Forest: the far view (AF_FAR; helper C of the art round). docs/FA-SKY.md has the lane's notes ----------
   What shows wherever the forest falls away: modelled scenery at three depths, anchored to the world, with haze and mist between, and
   the one ancient tree with its round opening (the Sunhole) on the horizon of every band, larger the nearer one comes.
     SHORELINES    the sea far below in moving light, reefs and shoals, islands and headlands, rock stacks with their collars of surf
     LOWER FOREST  a deep valley: basalt terraces whose falls drop from pool to turquoise pool, tree towers, root bridges with lanterns
     HIGH FOREST   the whole region from above (the baked map itself: the coast, the strand with its shell and tent), clouds and their
                   shadows, treetops, the giant limbs crossing with their rope walks
   MODELS  meshes from the art kit's builder with this lane's materials (90..119, GLSL below; the light a vertex gets past the crowns over
           it is worked out here, once, into the third attribute). Each is baked ONCE per depth into a picture, hazed for its depth, its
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

  /* ======================= the materials (ids 90..119) ======================= */
  /* 90 basalt  91 bark (.1 pale root)  92 leaves (.0 emerald .1 gold-green .2 deep shade .3 blossom .4 palm)  93 moss  94 pool (edge: 1 at the rim)
     95 fall (edge: 1 at its sides)  96 land: sand, grass, pale cliff by height and slope  97 light (.0 honey .1 white)  98 vine
     99 bloom (.0 red .1 pink .2 white)  101 planks  102 canvas  103 shell  104 sea with its reefs  105 crystal
     106 the region from above (edge: how wooded, third: how high)  107 foam ring */
  const GLSL = `
float sH(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float sN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(sH(i),sH(i+vec3(1,0,0)),f.x),mix(sH(i+vec3(0,1,0)),sH(i+vec3(1,1,0)),f.x),f.y),mix(mix(sH(i+vec3(0,0,1)),sH(i+vec3(1,0,1)),f.x),mix(sH(i+vec3(0,1,1)),sH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float sF(vec3 p){return sN(p)*.5+sN(p*2.03+7.)*.27+sN(p*4.1+3.)*.15+sN(p*8.3)*.08;}
vec4 sW(vec3 p){vec3 i=floor(p),f=fract(p),b=vec3(0);float d=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(float(x),float(y),float(z)),c=i+g,o=g+vec3(sH(c),sH(c+17.),sH(c+41.))-f;float e=dot(o,o);if(e<d){d=e;b=o;}}return vec4(b,sqrt(d));}
vec4 skyMat(float idf,vec3 P,vec3 N,vec3 A,vec3 V,vec3 L,float px){
 float id=floor(idf+.004),v=floor(fract(idf+.004)*10.+.05),sh=clamp(A.z,0.,1.),e=clamp(A.y,0.,1.);
 vec3 KEY=vec3(1.62,1.46,1.12),SKY=vec3(.50,.66,.74),BNC=vec3(.30,.36,.20),c=vec3(1,0,1),em=vec3(0);
 float al=1.,sp=0.,tr=0.,nd,up=N.z,fd=smoothstep(3.,14.,px);
 if(id==92.){float g=sN(P*.42+3.)*.65+sN(P*1.3)*.35,sun=smoothstep(-.25,.8,dot(N,L))*sh;
  vec3 a=vec3(.035,.13,.085),b=vec3(.11,.32,.12),d=vec3(.34,.55,.16);if(v==1.||v==8.){b=vec3(.24,.40,.11);d=vec3(.60,.63,.19);}if(v==2.||v==7.){a=vec3(.03,.11,.09);b=vec3(.06,.23,.13);d=vec3(.18,.40,.18);}
  if(v==4.){c=mix(vec3(.16,.34,.10),vec3(.50,.58,.20),e*.6+.4*sN(P*9.));tr=.7;}
  else if(v>=5.){if(dot(N,V)<0.)N=-N;float lf=sH(floor(P*1.9)+3.);c=mix(b,d,clamp(g*.9+lf*.5-.2,0.,1.))*(.62+.62*e);if(v==9.&&sH(floor(P*2.4))<.72)c=mix(vec3(.55,.03,.05),vec3(.93,.16,.12),e);if(v==6.)c=mix(c,sH(floor(P*2.))<.5?vec3(.97,.70,.76):vec3(1.,.92,.88),.85);N=normalize(N+vec3(0.,.1,.25));tr=.6;}
  else{vec4 w=sW(P*1.7),w2=sW(P*4.6+5.);vec3 n0=N;N=normalize(N-w.xyz*.55*fd-w2.xyz*.62*fd);float cr=smoothstep(.35,.9,w.w)*.45+smoothstep(.3,.8,w2.w)*.55;
   if(dot(n0,V)<.42*sN(P*4.5)+.14*sN(P*11.))discard;
   c=mix(b,d,sun*(.2+.4*g));c=mix(c,a,.35+smoothstep(.35,1.,cr)*.55);c=mix(c,a,smoothstep(.1,-.7,n0.z)*.6);tr=.5;if(v==3.)c=mix(c,vec3(.96,.66,.74),smoothstep(.50,.38,w2.w)*smoothstep(.35,.6,sN(P*2.1+8.)));}
 }else if(id==91.){float r=sN(vec3(P.xy*3.2+sN(P*.7)*1.6,P.z*.42)),r2=sN(vec3(P.xy*8.,P.z*1.1));c=mix(vec3(.20,.14,.09),vec3(.50,.38,.25),smoothstep(.2,.8,r*.65+r2*.35));if(v==1.)c=mix(c,vec3(.62,.52,.38),.4);
  c*=.72+.5*smoothstep(.28,.5,r);float m=smoothstep(.12,.55,up+.55*(sF(P*.9)-.45));vec3 mo=mix(vec3(.18,.32,.07),vec3(.48,.60,.15),sN(P*5.));c=mix(c,mo,m*.88);N=normalize(N+(vec3(r,r2,r)-.5)*.5*fd);sp=.12;
 }else if(id==90.){float s=sN(vec3(P.xy*5.,P.z*.7)),k=smoothstep(.46,.5,abs(fract(P.z*.55+sH(floor(vec3(P.xy*1.1,0.)))*3.)-.5));c=mix(vec3(.16,.18,.20),vec3(.40,.40,.38),s*.7+.3*sN(P*9.));c*=1.-.45*k;
  float cg=sN(vec3(P.xy*.45,P.z*.3)+4.);c=mix(c,vec3(.44,.38,.30)*(.6+.6*s),smoothstep(.45,.75,cg)*.5);float m=smoothstep(.42,.8,up+1.1*(sF(P*1.1)-.5));c=mix(c,mix(vec3(.13,.27,.08),vec3(.42,.52,.17),sN(P*4.)),m);float d=smoothstep(.55,.8,sN(vec3(P.xy*2.3,P.z*.25)))*(1.-m);c=mix(c,vec3(.17,.30,.13),d*.6);sp=.25;
 }else if(id==93.){c=mix(vec3(.16,.32,.07),vec3(.50,.62,.17),sF(P*3.));N=normalize(N+(vec3(sN(P*6.),sN(P*6.+9.),.5)-.5)*.9);tr=.2;
 }else if(id==94.){float r=sN(P*vec3(3.,4.,1.)),r2=sN(P*vec3(8.,11.,1.)+4.),k=e+(r-.5)*.22;c=mix(vec3(.07,.60,.66),vec3(.38,.93,.84),smoothstep(.05,.8,k+(r2-.5)*.2));c=mix(c,vec3(.93,1.,.97),smoothstep(.86,.97,k+.06*r2));em=vec3(.75,1.,.95)*smoothstep(.68,.9,r2*r+.28)*.35+c*.28;sp=.9;sh=mix(1.,sh,.55);
 }else if(id==95.){float x=P.x*1.+P.y*.6,s=sN(vec3(x*7.,P.z*.55,1.)),s2=sN(vec3(x*17.,P.z*1.2,5.));c=mix(vec3(.42,.78,.84),vec3(1.),smoothstep(.25,.7,s*.6+s2*.4));al=smoothstep(1.,.62,e+.35*(1.-s))*(.72+.28*s);em=c*.30;sh=mix(1.,sh,.35);N=normalize(vec3(0.,.8,.5));
 }else if(id==96.){if(P.z<-.03)discard;float n1=sF(P*1.4),z=P.z+(n1-.5)*.5,st=sN(vec3(P.xy*.6,P.z*4.2)),cf=smoothstep(.72,.42,up+.18*(n1-.5));vec3 sa=mix(vec3(.78,.67,.45),vec3(.92,.83,.62),n1),gr=mix(vec3(.24,.44,.12),vec3(.58,.66,.22),sF(P*2.2+4.)),ro=mix(vec3(.50,.42,.31),vec3(.92,.84,.68),st);
  ro*=.66+.5*sN(vec3(P.xy*3.4,P.z*.5));ro=mix(ro,vec3(.30,.27,.22),smoothstep(.7,.05,P.z));float wl=smoothstep(.20,.02,P.z+(n1-.5)*.16);c=mix(sa,gr,smoothstep(.35,.75,z));if(v==1.)c=mix(c,vec3(.20,.40,.13),smoothstep(.5,1.4,z)*.6);c=mix(c,ro,cf);c=mix(c,vec3(.96,1.,.98),wl*(cf>.5?.85:.6));N=normalize(N+(vec3(n1,st,.5)-.5)*.5);
 }else if(id==97.){em=v==1.?vec3(1.3,1.35,1.3):vec3(1.55,1.12,.45);c=em;
 }else if(id==98.){c=mix(vec3(.12,.30,.09),vec3(.42,.60,.16),sN(P*6.));tr=.6;
 }else if(id==99.){c=v==0.?vec3(.86,.10,.10):v==1.?vec3(.98,.55,.68):vec3(1.,.95,.88);c*=.75+.4*sN(P*8.);tr=.5;
 }else if(id==101.){c=mix(vec3(.34,.22,.12),vec3(.70,.50,.28),sN(P*vec3(2.,2.,2.)))*(.75+.4*sN(P*13.));
 }else if(id==102.){c=mix(vec3(.96,.90,.74),vec3(.90,.70,.32),step(.5,fract(P.x*1.1)));
 }else if(id==103.){float r=.5+.5*sin(e*46.);c=mix(vec3(.98,.88,.78),vec3(.92,.62,.60),r*.5+.3*sN(P*1.5));c=mix(c,vec3(.98,.96,.93),smoothstep(.5,1.,up)*.4);sp=.6;
 }else if(id==105.){c=mix(vec3(.12,.60,.62),vec3(.75,1.,.95),pow(1.-abs(dot(N,V)),1.5)*.6+e*.4);em=c*.25;sp=1.;
 }else if(id==106.){float n1=sN(P*vec3(9.,9.,1.)),n2=sN(P*vec3(22.,22.,1.)+3.),n3=sN(P*vec3(2.6,2.6,1.));float h=A.z;sh=1.;
  if(h<.02){float dp=e;c=mix(vec3(.24,.78,.78),vec3(.05,.40,.62),smoothstep(0.,.55,dp+(n1-.5)*.16));c=mix(c,vec3(1.),smoothstep(.06,.0,dp+(n1-.5)*.05)*.8);em=vec3(.5)*smoothstep(.80,.92,n2)*.35;N=vec3(0,0,1);}
  else{c=mix(vec3(.17,.37,.12),vec3(.50,.60,.20),n1*.6+n3*.4);c*=.62+.7*n2;c=mix(vec3(.95,.87,.66),c,smoothstep(.02,.055,h+(n1-.5)*.02));N=normalize(N+vec3(n1-.5,n2-.5,.0)*1.6);
   float cl2=smoothstep(.75,.35,N.z)*.0;c=mix(c,vec3(.45,.42,.36),cl2);}
 }else if(id==107.){float f=sN(P*vec3(4.,5.,1.))*.6+sN(P*vec3(11.,13.,1.))*.4,k=abs(e-.45)*2.;al=smoothstep(.95,.25,k+f*.75);c=vec3(.95,1.,.98);em=vec3(.35);sh=1.;N=vec3(0,0,1);
 }
 nd=dot(N,L);float df=max(0.,nd)*mix(.22,1.,sh),wr=max(0.,nd*.5+.5);
 vec3 lit=KEY*df+SKY*(.30+.42*max(0.,N.z*.5+.5))*mix(.55,1.,sh)+BNC*max(0.,-N.z*.5+.5);
 vec3 o=c*lit;if(id==97.)o=c;
 o+=c*vec3(1.1,1.05,.4)*tr*pow(max(0.,1.-abs(dot(N,V))),2.)*wr*mix(.25,1.,sh)*.8;
 if(sp>0.){vec3 h=normalize(L+V);o+=vec3(1.,.96,.85)*pow(max(0.,dot(N,h)),42.)*sp*sh;}
 o+=em;o=o/(1.+max(max(o.r,o.g),o.b)*.16);
 o=pow(max(o,0.),vec3(.90))*1.03;float lu=dot(o,vec3(.3,.59,.11));return vec4(mix(vec3(lu),o,.93),al);}
`;
  /* the kit: the art round's own program (30a2) */
  const KIT = () => (typeof AF_ART !== 'undefined' && AF_ART ? AF_ART : null);
  const N = (q, n, lo) => Math.max(lo || 3, Math.round(n * q));
  const BAS = 90, BARK = 91, ROOT = 91.1, LEAF = 92, GOLD = 92.1, SHADE = 92.2, BLOS = 92.3, PALM = 92.4, MOSS = 93, POOL = 94, FALL = 95, LAND = 96, WOODED = 96.1, LAMP = 97, VINE = 98, RED = 99, PINK = 99.1, WHITE = 99.2, PLANK = 101, CANVAS = 102, SHELL = 103, CRYS = 105, REGION = 106, FOAM = 107;
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const bez = (a, b, c, d, n) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; P.push([0, 1, 2].map(k => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u * u * u * d[k])); } return P; };

  /* ======================= mesh helpers ======================= */
  /* a context: builder, crowns (what throws shade), lamps (their halos are added after the bake) */
  function ctx(seed, q) { const K = KIT(), B = (K && K.builder ? K : GLM).builder(q); return { B, q, R: rnd(seed), balls: [], lamps: [], falls: [] }; }
  const stem = (S, P, r0, r1, m, seg) => { const n = P.length - 1; for (let i = 0; i < n; i++) S.B.tube(P[i], P[i + 1], lerp(r0, r1, i / n), lerp(r0, r1, (i + 1) / n), m, { seg: seg || 7, cap0: i ? false : 'round', cap1: 'round' }); };
  /* a crown of leaf: a big mass and lesser ones round it; flat below, as a crown is */
  function crown(S, c, r, m, o) { o = o || {}; const { B, R, q } = S, rd = m === 99; if (rd) m = SHADE; const n = o.n || 7, f = (o.flat || 0.62) * 1.1, E = []; S.balls.push([c[0], c[1], c[2], r * 0.92]);
    for (let i = 0; i < n; i++) { const a = i * TAU / (n - 1) + R() * 0.9, d = i ? r * (0.55 + R() * 0.3) : 0, rr = r * (i ? 0.34 + R() * 0.24 : 0.7), e = [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d * 0.85, c[2] + (i ? (R() - 0.65) * 0.5 * r : 0.12 * r), rr]; E.push(e); B.ell([e[0], e[1], e[2]], [rr * (0.95 + R() * 0.2), rr * 0.94, rr * f], m, { seg: N(q * (S.bq || 1), 14, 7), rings: N(q * (S.bq || 1), 8, 4) }); }
    /* its leaves: the masses are the shade inside it, the leaves lie over them like scales, tips down and out, each taking its own light */
    if (q > 0.5 && m < 93) { const lm = rd ? 92.9 : m === BLOS ? 92.6 : m === SHADE ? 92.7 : m === GOLD ? 92.8 : 92.5, ls = S.leaf || 1, k = Math.round((o.lv || 1) * 96 * r * r / (ls * ls) * q); for (let i = 0; i < k; i++) { const e = E[Math.floor(R() * E.length)], a = R() * TAU, h = 1 - R() * 1.35, w = Math.sqrt(Math.max(0, 1 - h * h)), n = [Math.cos(a) * w, Math.sin(a) * w, h]; if (n[1] * 0.69 + n[2] * 0.72 < -0.25) continue;
        const L = (0.30 + R() * 0.24) * ls, p = [e[0] + n[0] * e[3] * 1.0, e[1] + n[1] * e[3] * 0.96, e[2] + n[2] * e[3] * f * 1.02], b2 = R() * TAU, t0 = [Math.cos(b2), Math.sin(b2), 0], dd = t0[0] * n[0] + t0[1] * n[1], t = [t0[0] - n[0] * dd + n[0] * 0.45, t0[1] - n[1] * dd + n[1] * 0.45, -n[2] * dd + n[2] * 0.25 - 0.55 * w], tl = Math.hypot(t[0], t[1], t[2]) || 1; t[0] /= tl; t[1] /= tl; t[2] /= tl;
        const c0 = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], W = L * 0.3, md = [p[0] + t[0] * L * 0.45, p[1] + t[1] * L * 0.45, p[2] + t[2] * L * 0.45], C = [p, [md[0] + c0[0] * W, md[1] + c0[1] * W, md[2] + c0[2] * W], [md[0] - c0[0] * W, md[1] - c0[1] * W, md[2] - c0[2] * W], [p[0] + t[0] * L, p[1] + t[1] * L, p[2] + t[2] * L]];
        B.aux(0.55 + 0.45 * ss(-0.6, 0.5, h)); B.surf((u, v) => C[(u > 0.5 ? 1 : 0) + (v > 0.5 ? 2 : 0)], 1, 1, () => lm, { e: (u, v) => (u + v) * 0.5 }); } B.aux(); } }
  /* a hanging vine with leaves */
  function vine(S, p, L, bl) { const { B, R, q } = S, P = [], n = N(q, 6, 3), s = R() * 6; for (let i = 0; i <= n; i++) { const w = i / n; P.push([p[0] + Math.sin(w * 4 + s) * 0.18 * w, p[1] + 0.05, p[2] - L * w]); } stem(S, P, 0.07, 0.03, VINE, 4);
    const k = N(q, L * 3.2, 3); for (let i = 1; i <= k; i++) { const w = i / k, x = p[0] + Math.sin(w * 4 + s) * 0.18 * w, z = p[2] - L * w; B.ell([x + (i & 1 ? 0.12 : -0.12), p[1] + 0.1, z], [0.17, 0.09, 0.13], VINE, { seg: 5, rings: 3 }); } if (bl != null) B.ell([P[n][0], P[n][1] + 0.1, P[n][2]], [0.2, 0.16, 0.18], bl, { seg: 6, rings: 4 }); }
  /* a lantern: a warm drop; its halo is laid by finish() */
  function lamp(S, p, r) { S.B.ell(p, [r, r, r * 1.3], LAMP, { seg: 6, rings: 4 }); S.lamps.push([p, r]); }
  /* a stand of basalt columns filling a patch: at(x, y) -> top height or null; each column is six-sided and stops at its own height */
  function columns(S, x0, x1, y0, y1, r, zb, at) { const { B, R } = S, dx = r * 1.74, dy = r * 1.5; let row = 0; for (let y = y0; y <= y1; y += dy, row++) for (let x = x0 + (row & 1) * dx / 2; x <= x1; x += dx) { const h = at(x, y); if (h == null) continue; const pts = [], rr = r * (0.93 + R() * 0.07), t = R() * 0.1; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + PI / 6 + t; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } B.prism(pts, zb, h + (R() - 0.5) * 0.62, BAS, { b: r * 0.12, back: false }); } }
  /* a pool: a disc, its rim marked */
  const pool = (S, c, rx, ry, m) => S.B.surf((u, w) => { const a = u * TAU, k = 1 + 0.09 * Math.sin(a * 3 + c[0]) + 0.05 * Math.sin(a * 7); return [c[0] + Math.cos(a) * rx * w * k, c[1] + Math.sin(a) * ry * w * k, c[2]]; }, N(S.q, 26, 10), 4, () => m || POOL, { e: (u, w) => w });
  /* a fall: from a lip (centre a, width w) out and down to b */
  function fall(S, a, b, w, w2) { S.falls.push([a, b, w]); S.B.surf((u, v) => { const s = u * 2 - 1, t = Math.pow(v, 0.55); return [lerp(a[0], b[0], v) + s * lerp(w, w2 || w * 1.15, v), lerp(a[1], b[1], t) + 0.12 * (1 - s * s), v < 0.06 ? a[2] : lerp(a[2], b[2], (v - 0.06) / 0.94)]; }, 6, N(S.q, 12, 6), () => FALL, { e: u => Math.abs(u * 2 - 1), flip: true });
    pool(S, [b[0], b[1] + 0.1, b[2] + 0.05], (w2 || w) * 1.5, (w2 || w) * 0.9, FOAM); }
  /* a fern or palm head: arching fronds */
  function fronds(S, p, n, L, w, m, droop) { const { B, R, q } = S, a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n + (R() - 0.5) * 0.4, ca = Math.cos(a), sa = Math.sin(a), l = L * (0.8 + R() * 0.35);
      B.surf((u, v) => { const s = v * 2 - 1, hw = w * Math.sin(PI * Math.min(1, 0.08 + u * 0.95)) * (1 - 0.3 * u), r = l * u * (1 - 0.12 * u); return [p[0] + ca * r - sa * s * hw, p[1] + sa * r * 0.9 + ca * s * hw, p[2] + l * (0.42 * u - droop * u * u) - 0.25 * Math.abs(s) * hw]; }, N(q, 7, 4), 2, () => m, { e: (u, v) => 1 - Math.abs(v * 2 - 1) }); } }
  function palm(S, p, h, lean) { const T = [p[0] + lean, p[1], p[2] + h]; stem(S, bez(p, [p[0], p[1], p[2] + h * 0.4], [p[0] + lean * 0.5, p[1], p[2] + h * 0.8], T, 6), 0.13, 0.08, ROOT, 5); fronds(S, T, 8, h * 0.62, 0.2, PALM, 0.85); }
  /* the light each vertex gets past the crowns: soft discs along the sun's line (written into the third attribute) */
  const SUN = [-0.539, 0.353, 0.765];
  function shade(M, balls) { const p = M.pos, n = M.nrm, a = M.att; for (let i = 0; i < p.length; i += 3) { if (Math.abs(a[i] - REGION) < 0.5) continue; const x = p[i] + n[i] * 0.12, y = p[i + 1] + n[i + 1] * 0.12, z = p[i + 2] + n[i + 2] * 0.12; let v = 1, own = 1;
      for (const b of balls) { const dx = b[0] - x, dy = b[1] - y, dz = b[2] - z, t = dx * SUN[0] + dy * SUN[1] + dz * SUN[2], d2 = dx * dx + dy * dy + dz * dz, r = b[3]; if (d2 < r * r * 1.7) { own = Math.min(own, 0.55 + 0.45 * ss(-0.75, 0.35, -dz / r)); continue; } if (t < 0) continue; const d = Math.sqrt(Math.max(0, d2 - t * t)); if (d < r * 1.1) v *= 1 - 0.72 * ss(r * 1.1, r * 0.5, d); }
      a[i + 2] *= Math.max(0.12, v) * own; } return M; }
  const done = S => ({ mesh: shade(S.B.done(), S.balls), lamps: S.lamps, falls: S.falls });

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
  function stack(seed, rs) { return q => { const S = ctx(seed, q), { B, R } = S; for (const [cx, cy, r, h, lean] of rs) { const ph = R() * 6;
      B.surf((u, v) => { const a = u * TAU, k = v < 0.72 ? v / 0.72 : 1, f = 1 + 0.16 * Math.sin(a * 3 + ph) + 0.09 * Math.sin(a * 7 + ph * 2) + 0.05 * Math.sin(k * 17 + a * 2), w = v < 0.72 ? r * (1.18 - 0.34 * k + 0.12 * Math.sin(k * 9 + ph)) * f : r * 0.86 * f * (1 - (v - 0.72) / 0.28), z = v < 0.72 ? k * h : h + 0.35 * Math.sin((v - 0.72) / 0.28 * PI * 0.5); return [cx + lean * k + Math.cos(a) * w, cy + Math.sin(a) * w * 0.85, z - 0.2]; }, N(q, 30, 12), N(q, 22, 9), () => LAND, {});
      pool(S, [cx, cy + 0.15, 0.02], r * 1.75, r * 1.5, FOAM);
      const n = Math.max(2, Math.round(r * 2.2)); for (let i = 0; i < n; i++) { const a = R() * TAU, d = R() * r * 0.7; if (i % 2 && r > 1) palm(S, [cx + lean + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, h], 1.5 + R(), (R() - 0.5) * 1.6); else crown(S, [cx + lean + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, h + 0.25], 0.45 + R() * 0.45, R() < 0.5 ? GOLD : LEAF, { n: 5 }); }
      for (let i = 0; i < 4; i++) vine(S, [cx + lean + (R() - 0.5) * r * 1.4, cy + r * 0.72, h - 0.1], 0.8 + R() * 1.4, null); }
    return done(S); }; }
  MAKE.stack0 = stack(5, [[0, 0, 1.9, 5.6, 0.3], [2.9, 0.9, 1.0, 3.0, 0.1], [-2.5, 1.2, 0.7, 1.7, -0.1]]);
  MAKE.stack1 = q => { const S0 = stack(13, [[-2.4, 0, 1.3, 4.4, 0.4], [2.4, 0.1, 1.5, 4.2, -0.3]])(q), S = ctx(14, q); S.B.surf((u, v) => { const a = v * TAU, x = lerp(-2.6, 2.7, u), z = 3.6 + 1.0 * Math.sin(PI * u), r = 0.8 + 0.35 * Math.abs(u * 2 - 1) + 0.12 * Math.sin(u * 13 + a * 2); return [x, Math.cos(a) * r, z + Math.sin(a) * r * 0.8]; }, N(q, 18, 8), N(q, 14, 8), () => LAND, { flip: true });
    for (let i = 0; i < 6; i++) crown(S, [-2 + i * 0.8, 0.1, 4.9 + 0.8 * Math.sin(PI * (i + 0.5) / 6)], 0.45 + S.R() * 0.3, i & 1 ? GOLD : LEAF, { n: 5 }); const D = done(S); return { mesh: merge([S0.mesh, D.mesh]), lamps: [], falls: [] }; };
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
  MAKE.shell = q => { const S = ctx(77, q), { B } = S; S.B.surf((u, v) => { const a = u * TAU, w = v * (1 + 0.1 * Math.sin(a * 3)); return [Math.cos(a) * w * 8.5, 0.6 + Math.sin(a) * w * 4.8, 0.5 * (1 - v * v * 1.12)]; }, N(q, 34, 14), 8, () => LAND, {}); pool(S, [0.4, 1.9, 0.55], 3.2, 1.7);
    for (const sd of [-1, 1]) B.surf((u, v) => { const a = lerp(-0.42, 0.98, u) * sd, r = Math.pow(v, 0.85) * 6.4 * (1 + 0.045 * Math.cos(u * 60)), t = sd * 0.16, x = Math.sin(a) * r, z = Math.cos(a) * r; return [sd * 1.1 + x * Math.cos(t) + z * Math.sin(t), -1.3 * Math.sin(v * PI * 0.9) + v * 0.4 - 0.12 * Math.cos(u * 60) * v, 0.3 + z * Math.cos(t) - x * Math.sin(t) * 0.4]; }, N(q, 60, 24), N(q, 12, 6), () => SHELL, { e: u => u, flip: sd > 0 });
    { const o = [5.4, 2.6, 0.3]; for (const sd of [-1, 1]) B.surf((u, v) => [o[0] + (u * 2 - 1) * 1.5, o[1] + sd * (1 - v) * 1.25, o[2] + v * 1.9], 8, 4, () => CANVAS, { flip: sd < 0 }); B.facet([[o[0] - 1.5, o[1] - 1.25, o[2]], [o[0] - 1.5, o[1] + 1.25, o[2]], [o[0] - 1.5, o[1], o[2] + 1.9]], CANVAS); B.tube([o[0] - 1.5, o[1], o[2] + 1.7], [o[0] - 1.5, o[1], o[2] + 3.1], 0.07, 0.05, PLANK, { seg: 5 }); B.surf((u, v) => [o[0] - 1.5 + u * 0.9, o[1] + 0.03, o[2] + 3.0 - v * 0.5 * (1 - u)], 2, 2, () => LAMP, {}); }
    lamp(S, [3.2, 3.6, 1.5], 0.2); stem(S, [[3.0, 3.6, 0.3], [2.9, 3.6, 1.3], [3.2, 3.6, 1.8]], 0.07, 0.05, PLANK, 5); for (const [x, y] of [[-5.6, -1], [-6.6, 0.8], [7.2, -0.8]]) palm(S, [x, y, 0.2], 3.6, x < 0 ? 1.1 : -1.1); for (const [x, y] of [[-4.2, 2.6], [6.4, 0.2], [-6.2, 2.2]]) crown(S, [x, y, 0.6], 0.7, GOLD, { n: 5 }); return done(S); };
  /* the ancient tree: strands parting round the Sunhole and closing over it, limbs in long sweeps, an umbrella of crowns, roots down its terraces, falls */
  const HOLE = { z: 11.5, r: 3.5 };
  MAKE.elder = q => { const S = ctx(1201, q), { B, R } = S; S.leaf = 1.7; S.bq = 0.62; const wAt = z => 5.0 + 5.6 * Math.exp(-Math.max(0, z + 1) / 3.6) + 3.6 * ss(15, 25, z);
    const strand = (s0, tw, ph, yk, r) => { const P = []; for (let i = 0; i <= 26; i++) { const u = i / 26, z = lerp(-1.5, 25.5, u), s = cl(s0 + tw * Math.sin(u * 5 + ph), -1, 1), W = wAt(z), y = yk * Math.sqrt(Math.max(0.05, 1 - s * s * 0.9)) * 2.7 * (1 + 0.6 * Math.exp(-(z + 1) / 4)), dz = (z - HOLE.z - y * 1.036) / (HOLE.r * 1.4 + 0.9), c = Math.abs(dz) < 1 ? (HOLE.r + 0.95) * Math.pow(1 - dz * dz, 0.42) : 0, x = (s < 0 ? -1 : 1) * (c + Math.abs(s) * (W - c)); P.push([x, y, z]); } stem(S, P, r, r * 0.62, BARK, 9); };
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
  function merge(L) { let nv = 0, ni = 0; for (const m of L) { nv += m.nv; ni += m.idx.length; } const o = { pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), att: new Float32Array(nv * 3), idx: new Uint32Array(ni), nv, ntri: ni / 3, gl: null }; let a = 0, b = 0; for (const m of L) { o.pos.set(m.pos, a * 3); o.nrm.set(m.nrm, a * 3); o.att.set(m.att, a * 3); for (let i = 0; i < m.idx.length; i++) o.idx[b + i] = m.idx[i] + a; a += m.nv; b += m.idx.length; } return o; }
//__REST__
  return { GLSL, MAKE, P2, HOLE };
})();
if (typeof window !== 'undefined') window.AF_FAR = AF_FAR;
