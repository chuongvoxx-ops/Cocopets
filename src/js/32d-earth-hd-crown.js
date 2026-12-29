/* ---------- HD (v647) · CRYSTAL CORONATION, its new picture (32a the shared part, docs/EARTH-HD.md; every rule stays in 20k2f) ----------
   A crown of royal topaz grown out of the floor: one, two or three tiers of solid golden crystals in collars of broken dark stone. The old skill ray-cast every
   spire for every pixel, twice, every frame; here each cluster is one baked picture and its charged twin (light all through it, cracks open).
     SHAPES   crystals as true cut solids: planes -> faces (JS) and the same planes as constants in the material (GLSL), which follows the sight line INTO the
              stone: bent at the face, thrown back by the far faces, through veils, specks and the hot core, darker and redder the longer its way
     pictures (range earthcc, 3780..3819)   c<crown><i> a cluster (frame 0 plain, 1 charged); col<n>b / col<n>f the collar's far and near half (half open, open);
              stub<n> what stays in the collar after the burst (hot, cold); shard<n> 8 tumbling frames and one lying; bits: the pebbles and chips, all in one strip
     under(c, f, o)   the floor and the far half of the crowns;   over(c, f, o)   the near half, what flies, dust and light.   o: 20k2f's own things (HO there) ---------- */
var EARTH_HD_CC = (() => {
  if (typeof EARTH_HD === 'undefined' || !EARTH_HD) return null;
  const A = AF_ART, HD = EARTH_HD, V3 = A.V3, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, { SE, CE } = HD, cl = v => (v < 0 ? 0 : v > 1 ? 1 : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const GEM = 3780, ROCK = 3781, RG = 'earthcc';

  /* ================= the cut solids =================
     a list of planes n.p <= d in a space where the crystal is one unit tall, its foot at z 0; the last plane is its foot */
  const RND = A.rnd;
  function point(seed, r, top, o) { o = o || {}; const R = RND(seed), P = [], flat = o.flat || 0.14; let a0 = R.r(0, 1);
    for (let i = 0; i < 6; i++) { const a = a0 + i / 6 * TAU + R.s(0.10), q = r * (1 + (i % 2 ? -flat : flat) * 0.6 + R.s(0.08)), t = o.taper == null ? 0.045 : o.taper, c = cos(t), s = sin(t); P.push([cos(a) * c, sin(a) * c, s, q * c]); }
    /* the point: six slopes that meet near z 1, none the same: some faces broad, some mere slivers */
    const ax = R.s(r * 0.34), ay = R.s(r * 0.34); for (let i = 0; i < 6; i++) { const p = P[i], a = Math.atan2(p[1], p[0]) + R.s(0.12), zt = top + R.s((1 - top) * 0.26), rr = r * (1 + R.s(0.05)), e = Math.atan2(rr, 1 - zt), n = [cos(a) * cos(e), sin(a) * cos(e), sin(e)]; P.push([...n, n[0] * ax + n[1] * ay + n[2] * (1 + R.s(0.012))]); }
    P.push([0, 0, -1, 0]); return P; }
  /* snapped off: one slanting break right across it, two or three bites out of its rim */
  function broken(seed, r, h) { const R = RND(seed), P = point(seed + 9, r, 0.6).slice(0, 6), a0 = R.r(0, 6); for (let i = 0; i < 6; i++) { const a = a0 + (i ? Math.PI * (0.75 + 0.25 * i) + R.s(0.4) : 0), e = i ? R.r(0.35, 0.80) : R.r(0.75, 0.95), n = [cos(a) * cos(e), sin(a) * cos(e), sin(e)]; P.push([...n, n[2] * h * (i ? R.r(1.05, 1.45) : 0.80) + (i ? r * 0.30 * cos(e) : 0) + (i > 3 ? 9 : 0)]); } P.push([0, 0, -1, 0]); return P; }
  function splinter(seed, r, l) { const R = RND(seed), P = [], a0 = R.r(0, 6), k = 5 + (seed % 2); for (let i = 0; i < 6; i++) { const a = a0 + (i % k) / k * TAU + R.s(0.18), t = R.s(0.10); P.push([cos(a) * cos(t), sin(a) * cos(t), sin(t), r * R.r(0.70, 1.15)]); } for (let i = 0; i < 6; i++) { const s = i < 4 ? 1 : -1, a = R.r(0, 6), e = s > 0 ? R.r(0.35, 0.75) : R.r(0.9, 1.3), n = [cos(a) * cos(e), sin(a) * cos(e), s * sin(e)]; P.push([...n, Math.abs(n[2]) * l * R.r(0.75, 1) + r * 0.3 * cos(e)]); } P.push([0, 0, -1, l]); return P; }
  const SH = [point(31, 0.098, 0.64), point(47, 0.106, 0.68), point(58, 0.094, 0.60), point(73, 0.128, 0.64), point(94, 0.142, 0.58), broken(12, 0.34, 0.62), broken(27, 0.30, 0.80), splinter(5, 0.20, 0.50), splinter(8, 0.26, 0.50), splinter(14, 0.17, 0.50), splinter(23, 0.22, 0.50)], NP = 13;
  /* its faces: every plane's polygon, cut by all the others; a fan from the middle, whose edge value runs 0 there to 1 on the rim (the fine light lines) */
  const MESH = []; function solid(k) { if (MESH[k]) return MESH[k]; const P = SH[k], B = A.builder(1); B.m(GEM); B.c([1, 1, 1]);
    P.forEach((p, i) => { if (i === NP - 1 && k < 7) return; const n = [p[0], p[1], p[2]], u = V3.nrm(Math.abs(n[2]) < 0.9 ? V3.cross([0, 0, 1], n) : [1, 0, 0]), w = V3.nrm(V3.cross(n, u)), u2 = V3.cross(w, n), o = V3.mul(n, p[3]); let G = [[-2, -2], [2, -2], [2, 2], [-2, 2]].map(q => V3.add(o, V3.add(V3.mul(u2, q[0]), V3.mul(w, q[1]))));
      P.forEach((q, j) => { if (j === i || !G.length) return; const D = g => g[0] * q[0] + g[1] * q[1] + g[2] * q[2] - q[3], N = []; for (let a = 0; a < G.length; a++) { const x = G[a], y = G[(a + 1) % G.length], dx = D(x), dy = D(y); if (dx <= 1e-6) N.push(x); if ((dx < -1e-6 && dy > 1e-6) || (dx > 1e-6 && dy < -1e-6)) N.push(V3.lerp(x, y, dx / (dx - dy))); } G = N; });
      if (G.length < 3) return; const m = V3.mul(G.reduce((a, b) => V3.add(a, b)), 1 / G.length), h = (q, e) => B.vert(q, n, i, q[2], e, 0), c = h(m, 0), id = G.map(q => h(q, 1)); for (let a = 0; a < id.length; a++) B.tri(c, id[a], id[(a + 1) % id.length]); });
    return (MESH[k] = B.done()); }
  const f4 = v => { const s = v.toFixed(5); return s.indexOf('.') < 0 ? s + '.' : s; }, PLN = `const vec4 PL[${SH.length * NP}]=vec4[](${SH.map(s => s.map(p => `vec4(${p.map(f4).join(',')})`).join(',')).join(',')});`;

  /* f0: the crystal's own x axis in the world, its seed; f1: its own z axis, the shape's number (+ .5: lying free, no dark foot). uFr: the frame (0 plain, .5 charged) */
  A.mat(GEM, { n: 'royal topaz', g: `${PLN}
    int sh=int(s.f1.w)*${NP}; float fre=fract(s.f1.w)>.25?1.:0.,ch=uFr>.4&&fre<.5?1.:0.,sd=s.f0.w; vec3 X=s.f0.xyz,Z=s.f1.xyz,Y=cross(Z,X); mat3 R=mat3(X,Y,Z);
    vec3 p=s.p,n=s.n*R,V=uV*R; bool side=abs(n.z)<.2; vec3 tg=normalize(vec3(-n.y,n.x,1e-4)); float tu=dot(p,tg);
    /* growth lines across the long faces, a slight wave on the slopes: the light in them breaks */
    float w1=vn(vec2(p.z*52.+sd*7.,s.q.x*3.7+sd)),w2=vn(vec2(p.z*11.+sd,s.q.x*5.1)); vec3 nb=n; nb.z+=side?(w1-.5)*.07+(w2-.5)*.10:0.; nb+=tg*(vn(vec2(tu*21.+sd,p.z*3.))-.5)*.07; bool brk=s.f1.w>4.5&&s.f1.w<6.4&&s.q.x>5.5; if(brk){vec3 o=vec3(.17*cos(sd*2.),.17*sin(sd*2.),.45);float l=length(p-o)+.02*vn(p*17.);nb+=(vec3(vn(p*14.),vn(p*14.+5.),vn(p*14.+9.))-.5)*.5+normalize(p-o)*.22*sin(l*70.);} nb=normalize(nb);
    vec3 d=refract(-V,nb,.645),q=p; float I=0.,L=0.,Tr=1.,cor=0.,hot=0.,vei=0.,spk=0.; 
    for(int b=0;b<4;b++){ float t=9.;int hi=0; for(int i=0;i<${NP};i++){vec4 pl=PL[sh+i];float dn=dot(pl.xyz,d);if(dn>1e-4){float k=(pl.w-dot(pl.xyz,q))/dn;if(k>1e-4&&k<t){t=k;hi=i;}}} t=min(t,2.);
      /* feathers: small old breaks healed inside, discs of light with one bright rim */
      for(int j=0;j<5;j++){float fj=float(j),a=h11(sd*3.1+fj*7.7)*6.283,e=h11(sd*5.3+fj*3.1)*2.2-.6;vec3 fn=normalize(vec3(cos(a),sin(a),e)),o=vec3((h11(sd+fj*2.3)-.5)*.11,(h11(sd+fj*4.1)-.5)*.11,.10+.13*fj+.1*h11(sd*2.+fj));float k=dot(o-q,fn)/dot(fn,d);if(k>0.&&k<t){vec3 v=q+d*k-o;float ra=.045+.05*h11(sd+fj*9.),l=length(v)/ra+(vn(v*42.+fj)-.5)*.55;float f=1.-sm(.93,1.,l);vei+=Tr*exp(-(L+k)*3.)*f*(.06+.30*sm(.2,1.,l)*sm(-1.,1.,dot(v,uL*R)/ra)+.25*pow(vn(v*120.),4.));}}
      /* specks */
      {float k=min(t,.10);vec3 v=(q+d*k*.5)*30.,g=floor(v);float r=h31(g+sd);if(r>.90)spk+=Tr*(1.-sm(.10,.22,length(fract(v)-.5)))*exp(-L*3.);}
      /* the heart's hot line */
      {vec2 cr=vec2(d.y,-d.x);float l=length(cr);if(l>1e-3){float ds=abs(dot(q.xy,cr))/l,k=clamp(-dot(q.xy,d.xy)/(l*l),0.,t);float z=q.z+d.z*k;hot=max(hot,Tr*exp(-ds*ds/.0017)*(.72+.45*vn(vec2(z*8.+sd,3.)))*sm(1.04,.55,z));cor+=Tr*exp(-(L+k)*2.4)*exp(-ds*ds/.00012)*(.25+.85*vn(vec2(z*17.+sd,1.)))*sm(.02,.30,z)*sm(.98,.66,z);}}
      q+=d*t; L+=t; vec4 pl=PL[sh+hi]; float ab=exp(-L*mix(2.3,1.4,ch)),ft=.45+1.1*h11(float(hi)*3.7+sd*2.); vec3 fw=R*pl.xyz; /* the far faces, seen from inside: each lets in the light of its own side */ I+=Tr*ab*(b==0?.62:.40)*(.10+1.25*pow(sat(dot(fw,uL)*.5+.5),2.2)*ft+.35*sm(.6,.95,dot(fw,vec3(.62,-.62,.48))));
      if(hi==${NP - 1}&&fre<.5){I+=Tr*.05*ab;Tr=0.;break;}
      float c0=dot(pl.xyz,d),k2=1.-2.4025*(1.-c0*c0); vec3 wd=R*(k2>0.?refract(d,-pl.xyz,1.55):d);
      float en=mix(.05,.85,sm(-.05,.55,wd.z))*ft+2.6*sm(.72,.96,dot(wd,uL))+1.1*sm(.80,.95,dot(wd,normalize(vec3(.65,-.5,.35))))+.55*sm(.85,.97,dot(wd,normalize(vec3(.5,.75,-.2))));
      float go=k2>0.?(b==3?1.:.88*sm(0.,.18,k2)):(b==3?.6:0.); I+=Tr*go*en*ab; Tr*=1.-go; if(Tr<.03)break; d=reflect(d,pl.xyz); q-=pl.xyz*1e-4; }
    float foot=fre>.5?.85:sm(-.03,.50,p.z),ndl=dot(s.n,uL),lit=sm(-.20,.80,ndl),up=sm(.35,1.,p.z);
    /* what comes back out, in the stone's own colours: brown-red in the depth, honey, clear gold, pale where the light goes straight through */
    float k=I*(.34+1.08*lit)*(.16+.90*foot+.26*up); k=pow(k*1.16,1.42); k=k/(1.+.18*k);
    vec3 c0=vec3(.060,.008,.002),c1=vec3(.40,.080,.004),c2=vec3(1.12,.42,.010),c3=vec3(1.80,1.02,.075),c4=vec3(2.3,1.85,.55); if(ch>.5){k=k*.95+.05+.46*hot*hot;}
    vec3 col=k<.16?mix(c0,c1,k/.16):k<.42?mix(c1,c2,(k-.16)/.26):k<.80?mix(c2,c3,(k-.42)/.38):mix(c3,c4,sat((k-.80)/.7));
    vec3 gold=vec3(1.35,.62,.030),pale=vec3(1.9,1.38,.42);
    s.a=mix(vec3(.16,.030,.004),vec3(.36,.13,.008),foot)*(.30+.70*lit); s.em=col*.86+vei*mix(gold,pale,.4)*(.10+.42*foot)*(.45+.55*lit)+spk*pale*.35*foot+cor*mix(gold,pale,.25)*.36;
    /* the sky and the sun's window on the polished faces: each face its own even light */
    vec3 r=reflect(-uV,normalize(R*nb)); float win=sm(.32,.40,r.z)*(1.-sm(.80,.90,r.z))*sm(.55,-.35,r.x); if(brk)win*=.45*vn(p*23.); s.em+=vec3(1.15,.80,.26)*win*.24*(side?sm(.42,.62,vn(vec2(p.z*7.+tu*9.+sd*3.,sd)))*.9+.08:.8)*(.4+.6*lit); s.ro=.12; s.ri=.55;
    /* the edges: a thin line of light, brightest toward the sun; a hair of dark beside it */
    float px=(1.-s.x.x)/max(fwidth(s.x.x),1e-5),ln=1.-sm(.7,2.3,px),dk=sm(1.8,3.2,px)*(1.-sm(3.2,7.,px)); s.em*=1.-.30*dk; s.em=mix(s.em,mix(gold,pale,.35+.65*lit)*(.35+1.0*lit)*mix(.35,1.,foot),ln*(.45+.45*lit)); 
    s.oc=mix(.5,1.,foot);
    if(ch>.5){ vec2 cu=vec2(tu*4.6+sd,p.z*2.7); vec3 e1=cel(cu+.30*vec2(vn(cu*2.3),vn(cu*2.3+7.))); float e=e1.y-e1.x,on=sm(.44,.58,vn(cu*.8+sd*1.7)),ck=(1.-sm(.012,.050,e))*on,hl=exp(-e*e*70.)*on; s.em=s.em*vec3(1.10,1.0,.80)+vec3(1.5,1.02,.36)*hot*hot*.40+vec3(1.25,.48,.03)*(.10+.30*hot)+vec3(1.4,.62,.06)*hl*.55+vec3(2.3,1.75,.80)*ck; s.a*=.8; }` });
  /* the floor's stone broken open: a worn top, dark raw sides, chipped bright rims; f0.x: how hot from below */
  A.mat(ROCK, { n: 'broken floor', g: `float top=s.x.z; vec3 p=s.p; float a=fb(p*5.),b=vn(p*31.),g=vn(p*90.),e4=fb(p*13.+4.); float px=(1.-s.x.x)/max(fwidth(s.x.x),1e-5); vec2 cu=(top>.8?p.xy:vec2(atan(p.y,p.x)*.8,p.z))*3.4+.55*vec2(fb(p*6.),fb(p*6.+7.)); vec3 ce=cel(cu); float e=ce.y-ce.x,cr=(1.-sm(.015,.06,e))*sm(.35,.55,vn(p*3.+9.));
    s.n=bmp(s,a*.050+e4*.030+b*.008*fine(s,20.)-cr*.03+(top<.5?.05*floor(vn(p*vec3(6.,6.,22.))*4.)/4.:0.)); s.a*=(.40+.95*a)*(.72+.56*e4)*(1.+(g-.5)*.34*fine(s,60.))*(.86+.28*ce.z); s.a*=mix(vec3(.50,.47,.50),vec3(1.05,1.,.94),top); s.a*=1.-.68*cr; s.oc=mix(1.,.45,cr);
    float ed=(1.-sm(.4,1.8+4.*b,px)); s.a=mix(s.a,s.a*1.8+.03,ed*.55*sm(.25,.6,e4+.15)); float vg=(1.-sm(.01,.045,e))*sm(.55,.72,vn(p*3.+9.))*(1.-top); s.em=vec3(1.,.44,.06)*vg*.55; float lo=sm(.15,-.08,s.w.z)*sm(.75,.30,length(s.w.xy)); s.em+=vec3(1.,.36,.05)*lo*s.f0.x*(1.-.75*top)*(.6+.6*a); s.ro=.9;` });

  /* the dark that lies round a foot (laid under the slabs, in their picture) */
  A.mat(3782, { n: 'soft shade', g: `s.al=.74*sm(1.,.60,length(s.q));s.a=vec3(.012,.008,.014);s.em=vec3(0.);s.ro=1.;s.ri=0.;` });

  /* ================= the clusters ================= */
  const HT = [1.7 * 1.15, 2.25 * 1.15, 2.8 * 1.15], SZ7 = 1.15;   /* (as tall as at level 7; drawn a little smaller below) */
  const axis = (az, le) => [cos(az) * sin(le), sin(az) * sin(le), cos(le)];
  /* one crystal: shape k, its foot (x, y, z), its axis, a turn about it, its height */
  function gem(k, x, y, z, ax, spin, h, seed, free) { const Z = V3.nrm(ax), t = V3.nrm(Math.abs(Z[2]) < 0.95 ? V3.cross([0, 0, 1], Z) : V3.cross([0, 1, 0], Z)), t2 = V3.cross(Z, t), X = V3.add(V3.mul(t, cos(spin)), V3.mul(t2, sin(spin))), Y = V3.cross(Z, X); return { g: solid(k), m: new Float32Array([X[0] * h, X[1] * h, X[2] * h, 0, Y[0] * h, Y[1] * h, Y[2] * h, 0, Z[0] * h, Z[1] * h, Z[2] * h, 0, x, y, z, 1]), f: [X[0], X[1], X[2], seed, Z[0], Z[1], Z[2], k + (free ? 0.5 : 0)] }; }
  const azOf = (k, i) => (i + k * 0.5) / 6 * TAU;
  /* how tall and how far it leans: the near ones are lower and lean out more (they hide less), the far ones stand up */
  /* the pictures: a tier's left half, laid mirrored for its right half (a crown is even); the inner tier wears the outer one's, smaller */
  const FOLD = [[2, 1, 1, 2, 3, 3], [2, 1, 2, 3, 4, 3], [1, 1, 2, 3, 3, 2]], own = (k, i) => FOLD[k][i], pk = k => (k === 1 ? 1 : 2), flips = (k, i) => cos(azOf(k, i)) > 0.01, SCK = [HT[0] / HT[2], 1, 1];
  const near = (k, i) => sin(azOf(k, i)), tall = (k, i) => { const n = near(k, i); return HT[k] * (n > 0 ? mix(1, 0.80, n) : mix(1, 1.04, -n)) * (1 + (A.hsh(pk(k), own(k, i), 3) - 0.5) * 0.10); }, leanOf = (k, i) => 0.27 + 0.13 * max(0, near(k, i)) + (A.hsh(pk(k), own(k, i), 5) - 0.5) * 0.06;
  function cluster(k, i) { const az = azOf(k, i), H = tall(k, i), le = leanOf(k, i), R = RND(k * 71 + i * 13 + 5), L = [], main = [0, 1, 2][(i + k) % 3], ax = axis(az, le), r = H * 0.12;
    L.push(gem(main, 0, 0, -0.03, ax, R.r(0, 6), H * 1.0, R.r(1, 9)));
    const n = 4 + (i % 2), a0 = az + R.s(0.4); for (let j = 0; j < n; j++) { const out = [0.15, 1.55, -1.45, 0.85, -0.75, 2.6][j] + R.s(0.22), a = a0 + out, hh = H * [0.50, 0.60, 0.42, 0.36, 0.30, 0.26][j] * R.r(0.9, 1.1), sp = 0.26 + 0.20 * (j / n) + R.s(0.05), b = axis(a, sp), q = V3.nrm(V3.add(V3.mul(ax, 0.75), V3.mul(b, 0.9))), d = r * R.r(0.95, 1.25); L.push(gem(hh > H * 0.45 ? 3 : 3 + (j % 2), cos(a) * d, sin(a) * d, -0.03, q, R.r(0, 6), hh, R.r(1, 9))); }
    return L; }
  const O = { h: 3, inkW: 0.9 }, CS = [0.62, 0.80, 1];   /* (CS: how large a crown's collars are) */

  /* ================= the collar: the floor burst open round a foot =================
     slabs hinged on their outer edge, lifted by what came up through them, rubble between. half: -1 the far ones (behind the crystals), 1 the near ones. open 0..1 */
  function slab(B, x, y, rz, w, l, th, tilt, seed, c) { const R = RND(seed), n = 6, I = [-cos(rz), -sin(rz), 0], S = [-sin(rz), cos(rz), 0], ct = cos(tilt), st = sin(tilt), D = V3.add(V3.mul(I, ct), [0, 0, st]), N = V3.add(V3.mul(I, -st), [0, 0, ct]);
    const pts = [[0, -0.5], [0, 0.42], [R.r(0.35, 0.70), 0.52], [1, R.r(-0.1, 0.3)], [R.r(0.55, 1), R.r(-0.42, -0.15)], [0.25, -0.56]].map(p => [(p[0] + R.s(0.12)) * l, (p[1] + R.s(0.10)) * w]), at = (p, h, k) => { const u = p[0] * k + l * 0.45 * (1 - k), v = p[1] * k; return [x + D[0] * u + S[0] * v + N[0] * h, y + D[1] * u + S[1] * v + N[1] * h, D[2] * u + N[2] * h]; };
    const T1 = pts.map(p => at(p, 0, 0.90)), T0 = pts.map(p => at(p, -th * 0.22, 1)), B0 = pts.map((p, i) => at(p, -th * (0.85 + 0.35 * A.hsh(i, seed, 3)), 0.86 + 0.1 * A.hsh(i, seed, 4)));
    const fan = (G, nn, fr) => { B.fr(fr); const m = V3.mul(G.reduce((a, b) => V3.add(a, b)), 1 / G.length), c0 = B.vert(m, nn, 0, 0, 0, 0), id = G.map(q => B.vert(q, nn, 0, 0, 1, 0)); for (let a = 0; a < id.length; a++) B.tri(c0, id[a], id[(a + 1) % id.length]); };
    B.m(ROCK).c(c); fan(T1, N, 1); for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = (a, b, c2, d, fr) => { let nn = V3.nrm(V3.cross(V3.sub(b, a), V3.sub(d, a))); const m = V3.sub(V3.lerp(a, c2, 0.5), V3.lerp(T1[0], T1[3], 0.5)); if (V3.dot(nn, m) < 0) nn = V3.mul(nn, -1); fan([a, b, c2, d], nn, fr); }; q(T1[i], T1[j], T0[j], T0[i], 0.6); q(T0[i], T0[j], B0[j], B0[i], 0); } fan(B0, V3.mul(N, -1), 0); }
  let SKIRT = null; const skirt = () => SKIRT || (SKIRT = (() => { const B = A.builder(1), r = 1.02; B.m(3782); B.quad([-r, -r, 0], [r, -r, 0], [r, r, 0], [-r, r, 0], [0, 0, 1], [-1, -1, 1, 1]); return B.done(); })());
  const STONE = ['#574C45', '#463E3B', '#62564B', '#3B3536'];
  function collar(n, half, open) { const B = A.builder(1), R = RND(n * 31 + 7), m = 9; let a0 = R.r(0, 1); for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU + R.s(0.13), r1 = R.r(0.62, 0.84), l = R.r(0.26, 0.48), w = R.r(0.26, 0.58), th = R.r(0.09, 0.17), ti = R.r(0.40, 1.05), sd = 100 + n * 40 + i, c = STONE[(R() * 4) | 0], y = sin(a) * r1; if ((sin(a) > -0.12 ? 1 : -1) !== half) continue; slab(B, cos(a) * r1, y, a, w, l, th, ti * open, sd, c); }
    if (half < 0) { B.m(ROCK).c('#241D1C').fr(0.5); B.disc([0, 0, 0.004], 0.72, { rings: 3, seg: 22, wob: a => 1 + 0.10 * sin(a * 3 + n) + 0.07 * sin(a * 7 + n * 2), z: u => (u > 0.95 ? -0.01 : 0) }); }   /* the hole's dark floor */
    /* rubble thrown up between them */
    A.scatter(half > 0 ? 9 : 6, n * 17 + half * 5 + 3, (i, q) => { const a = (half > 0 ? 0 : Math.PI) + q.r(0.15, 2.99), r = q.r(0.40, 0.95), s = q.r(0.045, 0.115) * (r > 0.8 ? 0.7 : 1); B.m(ROCK).c(STONE[i % 4]).fr(0.5); B.rock([cos(a) * r, sin(a) * r, s * 0.35 * open + (r < 0.6 ? 0.05 * open : 0)], [s, s * 0.9, s * 0.8], n * 50 + i + (half > 0 ? 0 : 20), { cuts: 8, rough: 0.16, flat: 1, sub: 1 }); });
    return B.done(); }

  /* ================= the pictures =================
     the strip of pebbles comes first: it is wider than half a page, so the kit opens its one large page and everything fits in 6 MB */
  const NB = 4, BF = 5, BC = 0.44, NS = 4, SF = 6, SL = 0.70, PC = {}, VW = [0, CE, SE];
  const bits = () => { const L = []; for (let v = 0; v < NB; v++) for (let f = 0; f < BF; f++) { const B = A.builder(1), i = v * BF + f; B.at(0, 0, 0, { rz: 0.4 * v, rx: f / BF * TAU, ry: 0.5 + 0.3 * v }, () => { B.m(ROCK).c(STONE[v]).fr(0.5); B.rock([0, 0, 0], [0.155, 0.12 + 0.02 * v, 0.115], 7 + v * 3, { cuts: 9, rough: 0.14, flat: 1, sub: 1 }); }); const d = (i % 2) * 0.9; L.push({ g: B.done(), x: i * BC, y: VW[1] * d, z: VW[2] * d }); } return L; };
  /* a shard turning over (six pictures), then as it lies (the seventh) */
  const shard = v => (q, ph, f) => { const s = 7 + v, l = SL * [1, 0.86, 1.04, 0.92][v]; if (f >= SF) return [gem(s, 0, 0, l * 0.12, [0.94, 0.34, 0.06], 1 + v, l, 3 + v, true)]; const a = f / SF * TAU + v; return [gem(s, 0, 0, 0, [cos(a) * 0.92, sin(a) * 0.55, sin(a) * 0.80], a + v, l, 3 + v, true)]; };
  const stub = n => { const R = RND(n + 60), L = [gem(5, 0, 0, -0.03, [0.10 - 0.2 * n, 0.08, 1], n * 2.4 + 0.6, 0.92, 2.2 + n * 3)]; for (let j = 0; j < 4; j++) { const a = 0.4 + j * 1.55 + n + R.s(0.3), h = [0.62, 0.46, 0.56, 0.38][j] * R.r(0.9, 1.1); L.push(gem(6, cos(a) * 0.36, sin(a) * 0.36, -0.03, axis(a, 0.28 + R.r(0, 0.2)), R.r(0, 6), h, 1.7 + j + n * 4)); } return L; };
  HD.skill('coronation', { range: RG, get pens() { return [PEN]; }, free() { for (const k in PC) delete PC[k]; }, pics: E => { for (const k in PC) delete PC[k]; const L = [], P = (k, src, o) => L.push(() => (PC[k] = E.pic(RG + ':' + k, src, o)));
    const MK = { c: q => P('c' + q, () => cluster(+q[0], +q[1]), { h: 2.4, frames: 2, inkW: 0.9 }), col: q => { const n = +q[0], h = q[1] === 'b' ? -1 : 1; P('col' + q, (z, ph, f) => (h < 0 ? [{ g: collar(n, h, [0.45, 1][f]), f: [0.7] }, { g: skirt(), blend: true, noInk: true, noShadow: true }] : [{ g: collar(n, h, [0.45, 1][f]), f: [0.7] }]), { h: 1, frames: 2 }); }, stub: q => P('stub' + q, () => stub(+q), { h: 1, frames: 2 }), shard: q => P('shard' + q, shard(+q), { h: 1, frames: SF + 1, ink: 0.4 }) };
    /* in this order their frames fill the kit's pages best: 6 MB up to a sharpness of 110 px a tile (every phone) */
    P('bits', bits, { h: 0.5, ink: 0.4 }); for (const k of 'c11 c22 c23 col0b c14 c13 shard1 shard2 shard0 stub0 col1b shard3 col1f stub1 c21 c12 col0f'.split(' ')) { const m = /^([a-z]+)(.*)$/.exec(k); MK[m[1]](m[2]); } return L; } });

  /* ================= the pen ================= */
  const PEN = HD.pen('earthcc pen', {
    /* a fissure in the floor's stone: Q0 its length (tiles), Q1 how far it has run 0..1, Q2 heat 0..1, Q3 seed, Ch which side of it is the lower one on the screen */
    seam: `float x=u.x*Q.x; vec4 n=tn(vec2(x*.21,Q.w*.137)),m=tn(vec2(x*.83,Q.w*.31+.4)); float y=u.y-(n.r-.5)*.80-(m.b-.5)*.42,run=Q.y*Q.x*1.04,hd=run-x-(n.b-.5)*.25,on=sm(0.,.08,hd); float w=(.10+.26*m.r*m.r+.10*n.a)*sm(-.1,.30,x)*sm(-.1,.50,Q.x-x+.10)*(.25+.75*sm(0.,.45,hd)); float e=abs(y),g=sm(w+.05,w*.80,e),lo=y*Ch;
      /* broken stone: the rim toward the light catches it, the other wall falls away dark; hair cracks run off to the sides */
      float ch=.45+.9*tn(vec2(x*1.9,Q.w*.7+u.y*.1)).b,lp=sm(-w-.015,-w-.05,lo)*sm(-w-.20*ch-.03,-w-.07,lo),sh=sm(w+.26,w,lo)*step(0.,lo)*.60; float fk=(1.-sm(.015,.075,tn(vec2(x*.27+Q.w*.3,u.y*.11+Q.w*.17)).g))*exp(-u.y*u.y*2.6)*sm(.10,.5,hd);
      float dk=max(g*.97,max(sh,fk*.62)); 
      /* molten: a thin thread deep in the gap; while it runs, a hot length behind the head, then slow bright drops along it */
      float f=tn(vec2(x*.42-T*.22,Q.w*.2)).r,fr=step(Q.y,1.),hh=exp(-max(hd,0.)*1.5)*fr,dr=pow(.5+.5*sin(x*2.1-T*5.2+Q.w*2.),10.); float ht=Q.z*(.30+.75*f+.75*dr)+1.25*hh*sat(Q.z*2.5); float th=exp(-sq(y/(w*.34+.012)))*ht,wa=exp(-sq(y/(w*.95+.02)))*ht; vec3 em=vec3(1.,.36,.05)*wa*.42+mix(vec3(1.,.46,.07),vec3(1.,.90,.62),sat(th*1.15-.35))*th*1.35+vec3(1.,.38,.05)*exp(-u.y*u.y*5.)*ht*.15;
      c=vec4(vec3(.86,.78,.66)*lp*(1.-g)*.62+em,min(1.,dk+lp*(1.-g)*.62+max(em.r,em.g)*.25))*on;`,
    /* a front running out over the floor, on a ribbon laid round the ring (y 1 its outer side): torn tongues of light on a rolling crest of dust and grit. Q0 seed, Q1 age 0..1, Q2 light 0..1, Q3 its last radius in tiles (so that a small ring's grain is no finer than a large one's) */
    front: `float a=u.x,fr=max(3.,floor(Q.w*2.3+.5)); vec4 n=tn(vec2(a*3.,Q.x*.21-Q.y*.05)),m=tn(vec2(a*fr,Q.x*.37+u.y*.10-Q.y*.25)),k=tn(vec2(a*fr*3.,Q.x*.11+u.y*.22-Q.y*.5)); float h=u.y-.42+(n.r-.5)*.62+(m.r-.5)*.46;
      vec2 w=vec2(a*fr+n.r*.12,u.y*.26+Q.x*.17-Q.y*.24); vec4 d1=tn(w),d2=tn(w+vec2(-.022,.045)); float D=.94*sm(.24,-.06,h+(k.b-.5)*.25)*sm(-1.,-.25,u.y+(m.r-.5)*.5)*sm(Q.y*1.15-.30,Q.y*1.15+.22,d1.r*.65+n.r*.35),l=sat(.52+(d1.r-d2.r)*3.4+u.y*.2); vec3 sd=mix(vec3(.40,.33,.29),vec3(.86,.73,.55),l*l*(3.-2.*l));
      float tg=sm(.38,.66,m.r*.55+k.r*.45+.06-Q.y*.28),ed=exp(-sq((h-.02)*(9.+5.*m.b)))*tg*(.55+.9*k.r),sp=step(.90,k.b)*exp(-sq((h-.22)*4.))*.8,vl=exp(-sq((h+.12)*4.))*sm(.35,.7,k.r)*.30; float f=(ed*1.25+sp+vl)*Q.z,g=sm(1.,.86,u.y)*sm(-1.,-.80,u.y);
      vec3 em=mix(vec3(1.,.50,.09),C,sat(f*1.5))*f*.95+vec3(1.,.90,.62)*sq(sat(f-.75))*1.1+vec3(.85,.42,.10)*D*sm(-.6,.1,u.y)*d1.b*.30*Q.z; c=vec4(sd*D+em,min(1.,D+min(.5,max(em.r,em.g)*.35)))*g;`,
    /* the dust that rolls behind it, a lit body: Q0 seed, Q1 age */
    roll: `float a=u.x,fr=max(3.,floor(Q.w*2.3+.5)); vec4 n=tn(vec2(a*fr,u.y*.16+Q.x*.3-Q.y*.10)); vec2 w=vec2(a*fr*2.+n.r*.10,u.y*.24+Q.x*.17-Q.y*.22+n.b*.10); vec4 m=tn(w),m2=tn(w+vec2(-.018,.035)); float H=sm(1.,.25,abs(u.y+.05+(n.r-.5)*.9)+(.5-m.r)*.75); float er=sm(Q.y*1.1-.2,Q.y*1.1+.25,m.r*.6+n.r*.4+.12*H); float l=sat(.5+(m.r-m2.r)*3.4+u.y*.12); float d=H*er*(1.-Q.y*.55)*sm(1.,.88,abs(u.y)); c=vec4(mix(C*vec3(.42,.38,.41),C*1.08,l*l*(3.-2.*l))*d,d);`,
    /* what stands or flies throws this on the floor: x from its foot (-1) to its tip (1) */
    shade: `float x=u.x*.5+.5,w=mix(.92,.34,x); float f=sm(w,w*.35,abs(u.y))*sm(0.,.10,x)*sm(1.,.45,x); c=vec4(vec3(.020,.012,.030)*f,f);`,
    pool: `float g=sm(1.,.15,r); c=vec4(vec3(.020,.012,.022)*g,g);` });
  const FLR = '#F2700C', AMB = '#FF9A2A', GLD = '#FFC24E', PAL = '#FFE7A6', SAND = '#C2AA86', hs = A.hsh, eo = u => 1 - (1 - u) * (1 - u) * (1 - u);
  /* a ring as a ribbon: one list of points, used again */
  const NR = 56, RPT = Array.from({ length: NR + 1 }, () => [0, 0]);
  function ring(kind, X, Y, R, w, a, col, q0, q1, q2, q3) { if (!(a > 0.01) || R < 1) return; for (let i = 0; i <= NR; i++) { const b = -i / NR * TAU, p = RPT[i]; p[0] = X + cos(b) * R; p[1] = Y + sin(b) * R * SE; } PEN.ribbon(kind, RPT, w, a, col, q0, q1, q2, q3); }
  const LPS = []; const line = n => LPS[n] || (LPS[n] = Array.from({ length: n }, () => [0, 0]));

  /* ================= laying a picture =================
     at whole device pixels where nothing moves it (a copy: as sharp as it was baked). Q: the canvas's scale and place, read once a pass */
  const Q = { a: 1, e: 0, f: 0 }; const place = c => { const m = c.getTransform(); Q.a = m.a || 1; Q.e = m.e; Q.f = m.f; };
  const B0 = { x: 0, y: 0, s: 1, r: null };
  function put(c, pic, f, x, y, T, a, sq) { sq = sq || 1; const r = pic && pic.fr[f]; B0.r = null; if (!r) return false; const s = T / pic.k; B0.r = r; B0.s = s; B0.x = (Math.round((x - r.ax * s) * Q.a + Q.e) - Q.e) / Q.a; B0.y = (Math.round((y - r.ay * s * sq) * Q.a + Q.f) - Q.f) / Q.a; if (a > 0.004) { c.globalAlpha = a > 1 ? 1 : a; c.drawImage(r.cv, r.x, r.y, r.w, r.h, B0.x, B0.y, r.w * s, r.h * s * sq); } return true; }
  /* rows v0..v1 (px of the picture) of the one laid last, or of another frame of the same picture */
  let LIM = 1e9; function rows(c, r, v0, v1, a) { v0 = max(0, Math.round(v0)); v1 = min(r.h, LIM, Math.round(v1)); if (!(a > 0.004) || v1 <= v0) return; c.globalAlpha = a > 1 ? 1 : a; c.drawImage(r.cv, r.x, r.y + v0, r.w, v1 - v0, B0.x, B0.y + v0 * B0.s, r.w * B0.s, (v1 - v0) * B0.s); }
  /* the charged twin over it: whole up to a height (u 0 the foot .. 1 the tip), a soft edge above; or a band travelling up */
  function flood(c, r, vT, vF, lv, a) { if (a < 0.01) return; const N = 10, wd = 0.24, y = u => vF + (vT - vF) * u; rows(c, r, y(lv - wd), r.h, a); for (let i = 0; i < N; i++) rows(c, r, y(lv - wd + wd * (i + 1) / N), y(lv - wd + wd * i / N), a * (1 - (i + 0.5) / N)); }
  function band(c, r, vT, vF, lv, wd, a) { if (a < 0.01) return; const N = 13, y = u => vF + (vT - vF) * u; for (let i = 0; i < N; i++) { const z = (i + 0.5) / N * 2 - 1, g = 1 - z * z; rows(c, r, y(lv + (i + 1) / N * 2 * wd - wd), y(lv + i / N * 2 * wd - wd), a * g * g); } }

  /* ================= the crowns ================= */
  const LST = [], REC = Array.from({ length: 18 }, (_, n) => { const k = n / 6 | 0, i = n % 6; return { n, k, i, az: azOf(k, i), y: 0, x: 0 }; });
  const GX = [0.60, 0.72, 0.95];   /* half the width of a cluster, tiles */
  const grown = p => { const u = cl(p / 0.24); return u < 1 ? 1 - Math.pow(1 - u, 3) + sin(u * Math.PI) * 0.09 : 1 + 0.035 * Math.exp(-(p - 0.24) * 14) * sin((p - 0.24) * 34); };
  function sized(o) { return (1 + 0.025 * (o.ev - 1)) / SZ7; }
  /* the clusters of one half (front: nearer than the middle), far ones first */
  function gather(o, front, st) { LST.length = 0; for (const r of REC) { if (r.k >= o.NCR) break; if ((st.deep[r.n] === 0) !== front) continue; if (o.t < o.ER(r.k) + r.i * 0.018) continue; const R = o.crowns[r.k].R; r.wx = o.cx + cos(r.az) * R; r.wy = o.cy + sin(r.az) * R * SE; r.x = o.H.sx(r.wx); r.y = o.H.sy(r.wy); LST.push(r); } LST.sort((a, b) => a.y - b.y); return LST; }
  /* the near half: a cluster with somebody just in front of it is laid behind the bodies (deep); one that would hide somebody behind it stands low and solid
     (sunk to a third of its height, in LOW, eased over time), never see-through */
  const BD = []; function stand(o, f) { const T = o.T, H = o.H, st = f.ccS || (f.ccS = { low: new Float32Array(18), deep: new Uint8Array(18), t: o.t }), dt = cl((o.t - st.t) * 1), sz = sized(o); st.t = o.t; BD.length = 0; BD.push(H.sx(o.me.x), H.sy(o.me.y), 1); for (const m of H.living()) BD.push(H.sx(m.x), H.sy(m.y), 0);
    for (const r of REC) { if (r.k >= o.NCR) break; const R = o.crowns[r.k].R, s1 = sin(r.az); if (s1 < -1e-9) { st.low[r.n] = 0; st.deep[r.n] = 1; continue; } const x = H.sx(o.cx + cos(r.az) * R), y = H.sy(o.cy + s1 * R * SE), Hh = tall(r.k, r.i) * T * sz, le = leanOf(r.k, r.i), ux = sin(le) * cos(r.az) * Hh, uy = (cos(le) * CE - sin(le) * s1 * SE) * Hh, w = GX[r.k] * T * sz; let lo = 0, dp = 0;
      for (let q = 0; q < BD.length; q += 3) { const by = BD[q + 1], pet = BD[q + 2], v = cl((y - by) / uy), dx = Math.abs(BD[q] - x - ux * v * 0.8), in1 = 1 - ss(0.62, 1, dx / (w * 0.80 + T * (pet ? 0.42 : 0.26))); if (in1 < 0.02) continue; if (by >= y - T * 0.06) { if (by - y < T * 1.25 && in1 > 0.25) dp = 1; } else if (by > y - uy - T * 0.15) lo = max(lo, in1); }
      st.deep[r.n] = dp; st.low[r.n] = o.t < o.ER(r.k) + 0.1 ? lo : st.low[r.n] + (lo - st.low[r.n]) * (1 - Math.exp(-dt * 7)); } return st; }
  function crowns(c, o, front, f) { const { t, T, out } = o, sz = sized(o), S0 = f.ccS, L = gather(o, front, S0), ch = ss(o.HOLD, o.HOLD + o.CHG, t); if (!L.length) return;
    for (const r of L) { const { k, i } = r, p = t - o.ER(k) - i * 0.018, xb = o.XB(k), S = CS[k] * sz * T, Tz = T * sz, n = (k + i) % 2, H = tall(k, i) * Tz, le = leanOf(k, i), ux = sin(le) * cos(r.az) * H, uy = (cos(le) * CE - sin(le) * sin(r.az) * SE) * H; const A0 = out, lw = S0.low[r.n]; const cb = PC['col' + n + 'b'], cf = PC['col' + n + 'f'], pic = PC['c' + pk(k) + own(k, i)], fl = flips(k, i), ls = 1 - 0.22 * lw, Tp = Tz * SCK[k] * ls;
      if (t < xb + 0.07) { /* standing */
        const g = grown(p - 0.034) * (1 - 0.46 * lw), vx = ux * ls, vy = uy * ls, fr = p < 0.075 ? 0 : 1, tr = ch * ch * T * 0.026 * (t < xb ? 1 : 0), jx = sin(t * 71 + i * 2.1) * tr, jy = sin(t * 59 + i) * tr * 0.4, ca = A0; put(c, cb, fr, r.x, r.y, S, ca);
        const al = t < xb ? A0 : (t - xb < 0.05 ? A0 : 0), x = r.x + jx - vx * (1 - g), y = r.y + jy + vy * (1 - g); if (!put(c, pic, 0, x, y, Tp, 0)) continue; if (fl) c.setTransform(-Q.a, 0, 0, Q.a, Math.round(2 * (Q.e + x * Q.a)) - Q.e, Q.f); const P0 = pic.fr[0], P1 = pic.fr[1], vF = P0.ay, vT = P0.ay - vy / B0.s, cut = g < 1 ? (r.y + 0.17 * S - B0.y) / B0.s : P0.h; LIM = Math.round(cut); if (t < xb) rows(c, P0, 0, cut, al);
        const hot = Math.exp(-p * 4.2) * 0.95; if (hot > 0.02) rows(c, P1, 0, cut, al * hot);
        const hc = (t - (o.LAST + 0.35 + k * 0.12 + i * 0.045)) / 0.95; if (hc > -0.15 && hc < 1.2 && ch < 0.5) band(c, P1, vT, vF, hc, 0.17, al * 0.52);
        if (ch > 0.01) { if (ch < 0.97) flood(c, P1, vT, vF, ch * 1.24, al * (0.55 + 0.45 * ch)); else rows(c, P1, 0, P1.h, al); }
        LIM = 1e9; if (fl) c.setTransform(Q.a, 0, 0, Q.a, Q.e, Q.f); put(c, cf, fr, r.x, r.y, S, ca); }
      if (t >= xb) { /* what is left: the snapped stubs in their collar; they cool; then one after another they sink, the slabs fall shut and lie flat */
        const q = t - xb, e = cl((t - o.XL - 0.80 - 0.30 * hs(r.n, 7, 1)) / 0.66), dn = e * e * 0.5 * S, fr = e < 0.30 ? 1 : 0, al = A0 * (1 - ss(0.70, 1, e)), sq = 1 - 0.42 * ss(0.30, 1, e), st = PC['stub' + n]; if (al < 0.01) continue; if (t >= xb + 0.07) put(c, cb, fr, r.x, r.y, S, al, sq);
        const cool = ss(0.10, 0.95, q); if (e < 0.8 && put(c, st, 0, r.x, r.y + dn, S, 0)) { const cut = (r.y + 0.16 * S - B0.y) / B0.s, a2 = al * ss(0, 0.05, q); rows(c, st.fr[0], 0, cut, a2); rows(c, st.fr[1], 0, cut, a2 * (1 - cool)); } put(c, cf, fr, r.x, r.y, S, al, sq); } } c.globalAlpha = 1; }

  /* ================= under: the floor, then the far half ================= */
  function under(c, f, o) { if (!PC.bits || !PC.bits.ready) return false; stand(o, f); const { t, T, X, Y, H, out, ev } = o, P = PEN, RR = o.RMAX * T, sz = sized(o), chg = ss(o.HOLD, o.HOLD + o.CHG, t), xb0 = o.XB(0), gone = 1 - ss(xb0, xb0 + 0.5, t), ch = chg * gone, pulse = t > o.ER(0) ? Math.exp(-(t - o.ER(0)) * 3) : 0; place(c); c.save();
    /* the star of fissures: it opens from the middle, glows, and closes cold */
    { const tr = t / o.TR, shut = 1 - ss(o.XL + 0.5, o.XL + 1.65, t), a = out * shut; let heat = 0.62 - 0.24 * ss(o.LAST, o.LAST + 0.6, t) * (1 - ch) + 0.25 * pulse + 0.38 * ch - 0.60 * ss(xb0 + 0.1, xb0 + 1.3, t); heat = max(0, heat) * (t > o.ER(0) + 0.5 && ch < 0.01 && t < xb0 ? 0.80 + 0.06 * sin(t * 2.6) : 1);
      if (a > 0.01) for (let i = 0; i < o.star.length; i++) { const l = o.star[i], u = cl((tr - l.d0) / (1 - l.d0)); if (u <= 0) continue; const n = l.p.length, LP = line(n); for (let j = 0; j < n; j++) { LP[j][0] = X + l.p[j][0] * T; LP[j][1] = Y + l.p[j][1] * T * SE; } P.ribbon('seam', LP, T * 0.20 * (0.6 + 0.4 * shut), a, PAL, l.len, u * 1.02, heat, i + ev, LP[n - 1][0] >= LP[0][0] ? 1 : -1); } }
    /* light under the whole of it: only while it gathers, breaks and charges */
    { const g = (0.10 * ss(0, 1, t / o.TR) * (1 - ss(o.LAST, o.LAST + 0.7, t)) + 0.16 * pulse + 0.24 * ch) * out; if (g > 0.045) P.floor('glow', X, Y, RR * 0.66, g, FLR, 0.2); }
    /* shadows of what stands, the light at its foot */
    for (const r of REC) { const { k, i } = r; if (k >= o.NCR) break; const p = t - o.ER(k) - i * 0.018; if (p < 0) continue; const R = o.crowns[k].R, x = H.sx(o.cx + cos(r.az) * R), y = H.sy(o.cy + sin(r.az) * R * SE), xb = o.XB(k), g = min(1, grown(p)), Hh = tall(k, i) * T * sz * (1 - 0.56 * f.ccS.low[r.n]), S = CS[k] * sz * T, st = t < xb ? 1 : 1 - ss(0, 0.10, t - xb);
      if (st > 0.01) { const le = leanOf(k, i), L = Hh * g * 0.62, dx = (0.55 / 0.74 * cos(le) + sin(le) * cos(r.az)) * L, dy = (-0.42 / 0.74 * cos(le) + sin(le) * sin(r.az)) * L * SE, ln = Math.hypot(dx, dy) || 1, w = S * 0.46; P.quad('shade', x + dx * 0.5, y + dy * 0.5, dx * 0.55, dy * 0.55, -dy / ln * w * 0.7, dx / ln * w * 0.7, 0.42 * out * st, PAL); }
      const lg = (Math.exp(-p * 4.5) * 0.75 + 0.50 * ch * (t < xb ? 1 : 0)) * out; if (lg > 0.11) P.floor('glow', x, y, T * (0.58 + 0.14 * k), lg, FLR, 0.8); }
    /* each tier's front: it ends at that tier's true reach */
    for (const cr of o.crowns) { const p = t - o.ER(cr.k); if (p < 0 || p > 0.75) continue; const R = cr.R * T * eo(cl(p / 0.2)), q = cl(p / 0.75); ring('front', X, Y, R, T * (0.44 + 0.10 * cr.k + 0.20 * q), out * ss(0, 0.05, p) * (1 - ss(0.55, 1, q)), GLD, cr.k * 2.3 + 1, q, 1 - ss(0.12, 0.62, q), cr.R); }
    /* the finale: the great front, then the dust it drives; the middle breaks open and cools */
    if (t >= xb0) { const p = t - xb0, R = RR * 1.05 * eo(cl(p / 0.22)), q = cl(p / 0.7); if (p < 1.5) P.floor('fiss', X, Y, RR * 0.72, out * (1 - ss(0.75, 1.5, p)), '#ffffff', 1.2 * eo(cl(p / 0.22)), 7 + ev, 1.0 - 0.75 * ss(0, 1.2, p), 0.075);
      if (p < 1.0) { ring('front', X, Y, R * (1 + 0.05 * q), T * (0.80 + 0.30 * p), out * ss(0, 0.04, p) * (1 - ss(0.55, 1, p)), GLD, 5.1, p, 1 - ss(0.10, 0.60, p), o.RMAX); if (p > 0.10) ring('roll', X, Y, RR * (0.20 + 0.62 * eo(cl(p / 0.60))), T * (0.42 + 0.3 * p), 0.75 * out * ss(0.10, 0.18, p), SAND, 9.7, p, 0, o.RMAX * 0.8); }
      const g = 0.42 * Math.exp(-p * 5) * out; if (g > 0.05) P.floor('glow', X, Y, RR * 0.62, g, FLR, 0.4); }
    /* shadows of what flies and lies */
    for (const q of o.shards) { const a = out * (1 - ss(q.life - 0.45, q.life, q.t)) * 0.5, s = T * 0.30 * q.s / (1 + q.z * 0.35); P.floor('pool', H.sx(q.x), H.sy(q.y), s, a, PAL); }
    P.flush(c, t); c.restore(); if (lies(o)) { c.save(); crowns(c, o, false, f); c.restore(); } else { const O2 = o; EARTH_HD.after(c, () => { place(c); crowns(c, O2, false, f); }); } return true; }

  /* ================= over: the near half, what flies, dust and light ================= */
  function turned(c, r, s, x, y, a, rot) { c.setTransform(Q.a * cos(rot), Q.a * sin(rot), -Q.a * sin(rot), Q.a * cos(rot), x * Q.a + Q.e, y * Q.a + Q.f); c.globalAlpha = a > 1 ? 1 : a; c.drawImage(r.cv, r.x, r.y, r.w, r.h, -r.ax * s, -r.ay * s, r.w * s, r.h * s); }
  function pebble(c, v, turn, x, y, T, k, a) { const r = PC.bits.fr[0], cw = BC * PC.bits.k, f = ((Math.floor(turn / TAU * BF) % BF) + BF) % BF, i = (v % NB) * BF + f, w = cw, s = T * k / PC.bits.k, sx = r.ax + (i - 0.5) * cw; if (a < 0.01) return; c.globalAlpha = a > 1 ? 1 : a; c.drawImage(r.cv, r.x + max(0, sx), r.y, min(w, r.w - max(0, sx)), r.h, x - w * s / 2 + (max(0, sx) - sx) * s, y - r.ay * s, min(w, r.w - max(0, sx)) * s, r.h * s); }
  function over(c, f, o) { if (!PC.bits || !PC.bits.ready) return false; const { t, T, X, Y, H, out } = o, P = PEN, sz = sized(o), xb0 = o.XB(0), RR = o.RMAX * T, TAIL = o.shards; place(c); if (!lies(o)) { c.save(); crowns(c, o, true, f); c.restore(); } c.save();
    for (const p of o.pebbles) if (t >= p.t0) pebble(c, p.v, p.ph, H.sx(p.x + (p.jx || 0)), H.sy(p.y) - p.z * T * 1.4, T, p.s * 3.4, out * ss(0, 0.15, t - p.t0));
    for (const q of o.chips) pebble(c, q.v + (q.big ? 1 : 0), q.rot, H.sx(q.x), H.sy(q.y) - q.z * T, T, q.s * (q.big ? 3.9 : 3.4), out * (1 - ss(q.life - 0.3, q.life, q.t)));
    /* the splinters nobody counts: from every spire, on their own arcs worked out from the clock */
    const NJ = EARTH_HD.ease() < 0.8 ? 3 : 5;   /* v651: (fewer while the phone is behind) */
    if (t >= xb0) for (const r of REC) { if (r.k >= o.NCR) break; const p = t - o.XB(r.k); if (p < 0 || p > 1.5) continue; const R = o.crowns[r.k].R, bx = o.cx + cos(r.az) * R, by = o.cy + sin(r.az) * R * SE, H0 = tall(r.k, r.i) * sz * 0.8; for (let j = 0; j < NJ; j++) { const h1 = hs(r.n, j, 1), h2 = hs(r.n, j, 2), h3 = hs(r.n, j, 3), z0 = H0 * (0.15 + 0.8 * (j + h1) / NJ), sp = 1.6 + 3.2 * h2, a = r.az + (h3 - 0.5) * 2.6, vz = 1.5 + 4 * h1, tl = (vz + Math.sqrt(vz * vz + 28 * z0)) / 14, u = min(p, tl), d = sp * u, z = p < tl ? z0 + vz * p - 7 * p * p : 0, S = PC['shard' + (j + r.i) % NS]; if (!S || !S.ready) continue; const F = p < tl ? S.fr[Math.floor(p * (9 + 6 * h2) + h3 * 6) % SF] : S.fr[SF], k = (0.26 + 0.26 * h3) * (0.75 + 0.15 * r.k), al = out * (1 - ss(1.05, 1.45, p)); if (al > 0.01) turned(c, F, T * k / S.k, H.sx(bx + cos(a) * d), H.sy(by + sin(a) * d * SE) - (z + 0.03) * T, al, p < tl ? h3 * 6 + p * (h1 - 0.5) * 12 : (h3 - 0.5) * 1.6); } }
    for (const q of TAIL) { const S = PC['shard' + q.v % NS]; if (!S || !S.ready) continue; const a = out * (1 - ss(q.life - 0.45, q.life, q.t)), F = q.rest ? S.fr[SF] : S.fr[((Math.floor((q.t * 1.5 + q.rot) / TAU * SF * 1.3) % SF) + SF) % SF]; turned(c, F, T * min(1, 0.70 * q.s) / S.k, H.sx(q.x), H.sy(q.y) - q.z * T, a, q.rest ? ((q.rot % 1.2) - 0.6) : q.rot); }
    c.restore(); c.save();
    for (const q of TAIL) { const h = Math.exp(-q.t * 5); if (h > 0.22 && q.v % 2) P.box('glow', H.sx(q.x), H.sy(q.y) - q.z * T, T * 0.30 * q.s, T * 0.30 * q.s, h * 0.6 * out, GLD, 1); else if (q.rest) { const g = (0.35 + 0.15 * sin(q.t * 9 + q.v)) * (1 - ss(q.life - 0.8, q.life - 0.2, q.t)) * out; if (g > 0.10 && q.v % 2) P.floor('glow', H.sx(q.x), H.sy(q.y), T * 0.32 * q.s, g, AMB, 1); } }
    /* dust at the feet, thinner near the pet */
    { const px = H.sx(o.me.x), py = H.sy(o.me.y) - T * 0.45; const many = o.puffs.length > 24; let pn = 0; for (const p of o.puffs) { if (p.t < 0 || (many && ++pn % 3 === 0)) continue; const q = p.t / p.life, x = H.sx(p.x), y = H.sy(p.y) - p.z * T, r = T * p.s * (0.62 + 0.62 * q), a = sin(min(1, q * 5) * Math.PI / 2) * (1 - q * q) * (p.thin ? 0.65 : 0.95) * out * (0.35 + 0.65 * ss(0.3 * T, T, Math.hypot(x - px, y - py))); if (a > 0.05) P.box('dust', x, y - r * 0.25, r, r * 0.86, a, SAND, (p.s * 97) % 13, 0.12 + 0.85 * q, 0.55 * (1 - q) * (1 - q), 0.92, 0.75); } }
    /* a tier breaks out: a short burst of light from each foot; the gleam's glint at the points */
    for (const r of REC) { if (r.k >= o.NCR) break; const p = t - o.ER(r.k) - r.i * 0.018, xb = o.XB(r.k); if (p < 0) break; if (p > 0.3 && t < o.LAST) continue; const R = o.crowns[r.k].R, x = H.sx(o.cx + cos(r.az) * R), y = H.sy(o.cy + sin(r.az) * R * SE), S = CS[r.k] * sz * T; if (p < 0.26) P.box('rays', x, y - S * 0.05, S * 0.85, S * 1.05, 0.8 * out * (1 - p / 0.26), GLD, p / 0.26, r.n * 1.7, 0.9);
      const Hh = tall(r.k, r.i) * T * sz * (1 - 0.58 * f.ccS.low[r.n]), le = leanOf(r.k, r.i), ux = sin(le) * cos(r.az) * Hh, uy = (cos(le) * CE - sin(le) * sin(r.az) * SE) * Hh; if (t < xb) { const hc = (t - (o.LAST + 0.35 + r.k * 0.12 + r.i * 0.045)) / 0.95, g = Math.exp(-Math.pow((hc - 1) * 6, 2)); if (g > 0.08 && r.i % 2 === r.k % 2) P.box('star', x + ux * 0.98, y - uy * 0.98, T * 0.34, T * 0.34, g * 0.9 * out, PAL, 4, 0.4, 1); const ch = ss(o.HOLD, o.HOLD + o.CHG * 0.9, t); if (ch > 0.05 && r.k > 0) P.box('glow', x + ux * 0.46, y - uy * 0.46, S * 0.66, uy * 0.66, ch * (0.42 + 0.06 * sin(t * 31 + r.n)) * out, AMB, 0.4); }
      else { const e = t - xb; if (e < 0.32) { const z = 1 - e / 0.22; if (z > 0) { if (r.i % 2) P.box('star', x + ux * 0.45, y - uy * 0.45, T * (0.55 + 0.18 * r.k), T * (0.55 + 0.18 * r.k), out * z, PAL, 6, r.n, 1); P.box('glow', x + ux * 0.45, y - uy * 0.45, Hh * 0.19, Hh * 0.32, 0.9 * out * z, GLD, 0.8); } } } }
    /* the heart of the burst, warm and short */
    if (t >= xb0) { const p = t - xb0; if (p < 0.34) { P.box('glow', X, Y - T * 0.35, RR * 0.40, RR * 0.34, 0.55 * Math.exp(-p * 8) * out, GLD, 0.9); P.box('rays', X, Y, RR * 0.55, RR * 0.66, 0.70 * out * (1 - p / 0.34), GLD, p / 0.34, 2.7 + o.ev, 0.9); } }
    for (const p of o.motes) { const q = p.t / p.life, r = T * p.s * (1.7 + q), a = sin(q * Math.PI) * (0.6 + 0.4 * sin(p.t * 17 + p.s * 99)) * out; if (a > 0.06) { const b = (p.s * 911) % 1 > 0.4; P.box(b ? 'glow' : 'star', H.sx(p.x), H.sy(p.y) - p.z * T, b ? r * 0.42 : r * 0.9, b ? r * 0.42 : r * 0.9, a, b ? GLD : PAL, 4, 0, 1); } }
    if (t > o.XL + 0.8) for (const r of REC) { if (r.k >= o.NCR) break; const e = (t - o.XL - 0.80 - 0.30 * hs(r.n, 7, 1)) / 0.66 - 0.30; if (e <= 0 || e >= 0.7) continue; const R = o.crowns[r.k].R, w = CS[r.k] * sz * T * (0.70 + 0.5 * e); P.box('dust', H.sx(o.cx + cos(r.az) * R), H.sy(o.cy + sin(r.az) * R * SE) - w * 0.12, w, w * 0.55, 0.75 * out * sin(e / 0.7 * Math.PI), SAND, r.n * 1.3, 0.30 + e, 0, 0, 0.8); }
    P.flush(c, t); c.restore(); return true; }

  /* once all three tiers are broken, what is left of them lies on the floor: laid before every red warning, pickup and body (20k2f's drawFloor) */
  const lies = o => o.t > o.XL + 0.35;
  function floor(c, f, o) { if (!lies(o) || !under(c, f, o)) return; place(c); c.save(); crowns(c, o, true, f); c.restore(); }
  /* v701: one shard of the crystal, turning, for others (the Encore's earth, 31y8b): v which, turn its turning, s how large (tiles in px), rot its lie */
  function sliver(c, v, turn, x, y, s, a, rot) { const S = PC['shard' + ((v % NS) + NS) % NS]; if (!S || !S.ready || a < 0.01) return; const F = S.fr[((Math.floor(turn) % SF) + SF) % SF]; if (!F) return; place(c); c.save(); turned(c, F, s / S.k, x, y, a, rot); c.restore(); }
  return { sliver, under: (c, f, o) => lies(o) ? !!(PC.bits && PC.bits.ready) : under(c, f, o), over, floor, PEN, PC, own, pk, flips, SCK, collar, CS, SH, solid, gem, cluster, azOf, tall, leanOf, GEM, ROCK, HT, O };
})();
if (typeof self !== 'undefined') self.EARTH_HD_CC = EARTH_HD_CC;
