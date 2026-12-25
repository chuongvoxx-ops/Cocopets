/* ---------- HD (v647) · GOD'S HAND: its new picture (docs/EARTH-HD.md; the rules, the clock and the particle lists stay in 20k2nh) ----------
   A colossal clenched fist of weathered sandstone plates over dark basalt, a bronze band broken at the wrist, a rune cut into the back of each finger. Slabs torn from the
   ground spiral up and lock together; the runes fill with amber one after another; it falls; the floor gives way: broken plates heave up round it, highest at the fist, down
   to thin cracks and loose stones that end at the skill's own radius; then it crumbles plate by plate and the ground closes.
     under(c, f, V)   the floor (cracks, molten light, dust wall, the plates behind the fist);   ent(c, f, V)   the fist, the plates in front of it, stones, dust, light
   V (one object a cast, from 20k2nh): { tx, ty, X, me, parts, seed, tier, Sz, RAD, TUNE, asmEnd, crmStart, fistAt, pitchAt, zAt, glowAt, runeAt, dustAt, wearAt }
   Drawing: the fist is ONE live body (a bone a part), everything else that is solid is cut out of two sheets baked once; the pen lays one picture under it and one over.
   SPACE  the fist's model: x across, y the palm side (toward the viewer), z up the arm; 1 = Sz tiles. The floor: tiles, y true (drawn SE high), made for the greatest radius. ---------- */
var EARTH_HD_GH = (() => {
  if (typeof EARTH_HD === 'undefined' || !EARTH_HD) return null;
  const A = EARTH_HD.kit, { SE, CE } = EARTH_HD, TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, abs = Math.abs, exp = Math.exp;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, n3 = A.n3, hs = (i, k) => A.hsh(i, k, 771);
  const LIB = 3700, SAND = 3701, CORE = 3705, RUNE = 3702, BRONZE = 3703, GEM = 3704, TOP = 3710, BROKEN = 3711, PIT = 3712, RUBBLE = 3714;
  const RMAX = 3.36;   /* the radius the floor's pictures are made for (tiles) */

  /* ================= what things are made of =================
     the fist's f0: x the runes' light, y the light under it, z the dust on it, w how far the runes have lit (0..4); f1: x gilding 0..1, y its wear, z the seams' light */
  const CLIP = 'if(s.w.z<0.){s.al=0.;return;}';
  A.mat(LIB, { n: 'a helper all of these share: broken cells (nearest, second, a tone a cell), four looked at instead of the nine of cel()', g: `}
  vec3 c4(vec2 p){p-=.5;vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 g=vec2(x,y),o=h22(i+g)*.62-.31;float d=length(g+o-f);if(d<a){b=a;a=d;k=fract(o.x*7.3+o.y*3.1+.5);}else if(d<b)b=d;}return vec3(a,b,k);}
  void ghL(inout S s){` });
  A.mat(SAND, { n: 'weathered sandstone; colour = its tint; edge = worn; uv = the face in units; free byte .5+: this plate has a gilded rim', g: `${CLIP}
    vec3 p=s.p;float e=s.x.x,a=vn(p*3.3+s.c.r*9.)*.6+vn(p*9.7)*.4,g=vn(s.q*46.),b=vn(s.q*20.+3.),st=vn(vec2(p.x*3.+p.y*2.,(p.z+p.x*.16+a*.03)*46.));
    vec3 c=c4(s.q*3.1+(a-.5)*.8+s.c.g*17.);float cr=max(sm(.008,.036,c.y-c.x),sm(.56,.40,a+c.z*.25)),ck=1.-cr;
    s.n=normalize(mix(bmp(s,a*.055+b*.030+st*.008+g*.007-ck*.06),flat_(s),.42));
    s.a*=(.40+.86*a)*(.93+.12*st)*(.80+.38*g);s.a=mix(s.a,s.a*vec3(.62,.56,.60),sm(.54,.26,a+(b-.5)*.12)*.75);s.a*=1.-.30*sm(.66,.80,b)*sm(.35,.6,g);s.a*=mix(1.,.16,ck);s.a*=.84+.26*c.z;float hol=s.x.w;s.a*=mix(vec3(.20,.17,.19),vec3(1.),hol);
    float w=sm(.34,.90,e+(b-.5)*.9);s.a=mix(s.a,s.a*1.55+vec3(.05,.038,.022),w*.8);s.oc=mix(.5,1.,cr)*hol;s.ro=.86;
    if(s.f1.x>.01&&s.x.z>.5){float k=sm(.52,.66,e+(b-.5)*.35)*sm(.24,.40,vn(s.q*12.+8.)+s.f1.x*.12)*s.f1.x*cr;s.a=mix(s.a,vec3(.92,.52,.13)*(.7+.5*b),k);s.me=k*.9;s.ro=mix(s.ro,.30,k);}
    if(s.f1.y>.01){float q=sm(.05+.09*s.f1.y,.0,abs(vn(p*9.+5.)-.5))*s.f1.y;s.a*=1.-.8*q;}
    if(s.f0.z>.01){float d=sm(.18,.70,s.n.z+(a-.5)*1.1+(b-.5)*.4)*s.f0.z;s.a=mix(s.a,vec3(.50,.40,.28)*(.75+.4*g),d*.80);s.me*=1.-d;}
    if(s.f0.y>.01)s.em+=s.a*vec3(1.7,.78,.20)*s.f0.y*sm(.35,-.75,s.n.z)*sm(.85,.0,p.z);` });
  A.mat(CORE, { n: 'the basalt under the plates, amber in its seams', g: `${CLIP}
    vec3 p=s.p;float a=vn(p*6.),b=vn(p*22.);s.n=normalize(mix(bmp(s,a*.10+b*.03),flat_(s),.35));s.a*=(.55+.7*a)*(.8+.4*b);s.ro=.55;
    float v=sm(.055,.0,abs(vn(p*7.5+4.)-.5));s.em=mix(vec3(.9,.22,.03),vec3(1.8,1.0,.32),v)*(v*.9+.10)*s.f1.z;` });
  /* (the backslash-free glyphs: an upright rune a finger, cut into the plate; uv -1..1 over the plate, y up the finger; the id's fraction says which) */
  A.mat(RUNE, { n: 'a finger plate with its rune', g: `vec2 q0=s.q;s.q=s.q*vec2(.10,.13)+s.id*9.;m${SAND}(s);if(s.al<.5)return;vec2 q=(q0-vec2(0.,-.10))*vec2(1.,1.22);float k=fract(s.id),d=9.;
#define SG(ax,ay,bx,by) d=min(d,length((q-vec2(ax,ay))-(vec2(bx,by)-vec2(ax,ay))*clamp(dot(q-vec2(ax,ay),vec2(bx,by)-vec2(ax,ay))/dot(vec2(bx,by)-vec2(ax,ay),vec2(bx,by)-vec2(ax,ay)),0.,1.)));
    float ix=floor(k*10.+.5);
    if(ix<.5){SG(-.46,-.55,0.,.02)SG(0.,.02,.46,-.55)SG(-.46,.08,0.,.65)SG(0.,.65,.46,.08)}
    else if(ix<1.5){SG(0.,-.80,0.,-.42)SG(0.,-.42,.42,.02)SG(.42,.02,0.,.46)SG(0.,.46,-.42,.02)SG(-.42,.02,0.,-.42)SG(0.,.46,0.,.82)}
    else if(ix<2.5){SG(-.46,-.66,-.46,.24)SG(-.46,.24,0.,.72)SG(0.,.72,.46,.24)SG(.46,.24,.46,-.66)SG(0.,-.66,0.,.10)}
    else {SG(-.44,.62,.44,.62)SG(-.44,.62,.44,-.62)SG(.44,.62,-.44,-.62)SG(-.44,-.62,.44,-.62)}
#undef SG
    float w=.105,c=sm(w+.035,w-.02,d),on=sat(s.f0.w-ix);on=on*sm(-1.1,1.1,on*3.2-1.1-q0.y);
    s.a*=mix(1.,.16,c);s.n=normalize(mix(s.n,bmp(s,sm(w-.03,w+.09,d)*.10),.8));s.me*=1.-c;s.oc*=mix(1.,.6,c);
    float h=s.f0.x*on;s.em+=mix(vec3(1.5,.42,.05),vec3(2.6,1.75,.75),sm(w,.0,d))*c*h*1.5+s.a*vec3(2.6,.95,.18)*exp(-max(d-w,0.)*4.5)*h*.8;` });
  A.mat(BRONZE, { n: 'old bronze, its gilding left on the high places', g: `${CLIP}
    vec3 p=s.p;float a=vn(p*7.),b=vn(p*30.),e=s.x.x;s.n=bmp(s,a*.05+b*.022);float k=sm(.40,.62,e*.55+a*.45);s.me=.85;s.ro=mix(.55,.28,k);
    s.a=mix(vec3(.23,.115,.045)*(.7+.7*b),vec3(.95,.62,.20),k);s.a=mix(s.a,vec3(.10,.22,.17),sm(.62,.80,1.-a)*(1.-k)*.7);if(s.f0.z>.01){float d=sm(.2,.8,s.n.z+(a-.5))*s.f0.z;s.a=mix(s.a,vec3(.56,.44,.30),d*.8);s.me*=1.-d*.8;}
    s.em+=s.a*vec3(1.5,.7,.2)*s.f0.y*sm(.3,-.8,s.n.z)*.5;` });
  A.mat(GEM, { n: 'amber', g: `${CLIP}float nv=sat(dot(s.n,s.v)),a=vn(s.p*16.);s.n=normalize(mix(s.n,flat_(s),.6));s.a=vec3(.85,.36,.06);s.ro=.10;s.em=mix(vec3(.30,.07,.0),vec3(1.5,.75,.20),pow(nv,2.)*(.5+a))*(.45+1.3*s.f0.x);s.ri=1.4;` });
  /* the floor. f0: x the light left in it */
  A.mat(TOP, { n: 'the floor plates: old paving, a cut line, cracks', g: `${CLIP}
    vec2 q=s.q;float a=fb(q*1.7+3.),b=vn(q*9.),g=vn(q*34.);vec3 c=c4(q*1.25+(a-.5)*.7);float cr=sm(.010,.055,c.y-c.x);vec2 t=abs(fract(q*.72+.31)-.5);float ln=sm(.030,.008,min(t.x,t.y));
    s.n=bmp(s,a*.05+b*.012+g*.004-(1.-cr)*.03-ln*.03);s.a*=(.46+.70*a)*(.78+.36*b)*(.88+.22*g)*mix(.24,1.,cr)*(1.-.55*ln);s.a=mix(s.a,s.a*1.32+.02,sm(.55,1.,s.x.x+(b-.5)*.6)*.8);s.ro=.9;` });
  A.mat(BROKEN, { n: 'its broken sides: layers of rock, dark below', g: `${CLIP}
    vec3 p=s.p;float a=vn(p*4.5),b=vn(p*15.),st=vn(vec3(p.xy*1.5,p.z*26.+a*2.));s.n=normalize(mix(bmp(s,a*.10+b*.035+st*.02),flat_(s),.45));s.a*=(.45+.65*a)*(.65+.5*st)*(.8+.4*b);s.a=mix(s.a,s.a*1.5+.02,sm(.5,1.,s.x.x+(b-.5)*.8));s.a*=mix(.30,1.,s.x.y);s.ro=.95;
    s.em=vec3(1.4,.44,.06)*s.f0.x*sm(.50,.02,s.w.z)*sm(.55,0.,s.x.y)*(.35+.9*b);` });
  A.mat(PIT, { n: 'the pit under the fist', g: `float a=vn(s.p*3.),b=vn(s.p*11.);s.n=bmp(s,a*.12+b*.04);s.a*=(.4+.8*a)*(.7+.5*b);s.ro=1.;` });
  A.mat(RUBBLE, { n: 'loose stones', g: `${CLIP}vec3 p=s.p;float a=vn(p*7.+s.c.r*20.),b=vn(p*24.);s.n=normalize(mix(bmp(s,a*.05+b*.012),flat_(s),.55));s.a*=(.5+.75*a)*(.78+.4*b);s.a=mix(s.a,s.a*1.35+.02,sm(.2,.9,s.n.z)*.35);s.ro=.95;` });

  /* ================= the mason: one cut stone =================
     centre p, half sizes h; o: { b bevel, n cells a side, chip, wob, seed, def(p) (bends it, in the model's space), m, c, face: { axis+sign -> { m } } } */
  const C1 = ['#C49A66', '#B58A59', '#CFAB79', '#A67E52'], TERRA = '#A65B38', DARK = '#372D2A';
  function stone(B, p, h, o) {
    o = o || {}; const b = min(o.b == null ? 0.034 : o.b, h[0], h[1], h[2]), n = o.n || 3, sd = o.seed || 1, chip = o.chip == null ? 0.034 : o.chip, wob = o.wob == null ? 0.020 : o.wob;
    const rn = A.rnd(sd * 3 + 1), cuts = []; for (let i = 0; i < (o.cuts == null ? 4 : o.cuts); i++) { const m = A.V3.nrm([(rn() < 0.5 ? -1 : 1) * rn.r(0.35, 1), (rn() < 0.5 ? -1 : 1) * rn.r(0.35, 1), (rn() < 0.5 ? -1 : 1) * rn.r(0.35, 1)]), full = abs(m[0]) * h[0] + abs(m[1]) * h[1] + abs(m[2]) * h[2]; cuts.push([m, full - b * 0.75 - rn.r(0.02, 0.055) * (o.cut || 1)]); }   /* (broken corners: planes that take a little off) */
    const row = n => H => { const L = n > 1 ? [-H, -(H - b * 0.42), -(H - b)] : [-H, -(H - b)]; for (let i = 1; i < n; i++) L.push(-(H - b) + 2 * (H - b) * i / n); if (n > 1) L.push(H - b, H - b * 0.42, H); else L.push(H - b, H); return L; }, RF = h.map(row(n)), RC = h.map(row(1));
    const at = c => { const q = [0, 1, 2].map(k => (c[k] > h[k] - b ? h[k] - b : c[k] < b - h[k] ? b - h[k] : c[k])); let d = [c[0] - q[0], c[1] - q[1], c[2] - q[2]]; const l = Math.hypot(d[0], d[1], d[2]) || 1, near = (abs(d[0]) > 1e-6 ? 1 : 0) + (abs(d[1]) > 1e-6 ? 1 : 0) + (abs(d[2]) > 1e-6 ? 1 : 0); let e = b;
      const w = [p[0] + c[0], p[1] + c[1], p[2] + c[2]], ch = near > 1 ? ss(0.56, 0.74, n3(w[0] * 11 + sd * 3.1, w[1] * 11, w[2] * 11 + sd)) : 0; e -= ch * chip * (near > 2 ? 1.5 : 1); e -= (n3(w[0] * 5 + sd, w[1] * 5, w[2] * 5 + 9) - 0.5) * 2 * wob;
      const r0 = [0, 1, 2].map(k => q[k] + d[k] / l * e); for (const [m, lim] of cuts) { const t = r0[0] * m[0] + r0[1] * m[1] + r0[2] * m[2]; if (t > lim) for (let k = 0; k < 3; k++) r0[k] -= m[k] * (t - lim); } const r = [p[0] + r0[0], p[1] + r0[1], p[2] + r0[2]]; return o.def ? o.def(r) : r; };
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, R = (o.fine || [2]).includes(s * (ax + 1)) ? RF : RC, U = R[u], V = R[v], F = o.face && o.face[s * (ax + 1)]; if (o.skip && o.skip.includes(s * (ax + 1))) continue; const edge = (c, H) => (abs(c) > H - b * 0.2 ? 1 : abs(c) > H - b * 0.7 ? 0.75 : abs(c) > H - b * 1.05 ? 0.35 : 0);
      B.m(F ? F.m : o.m == null ? SAND : o.m); B.c(o.c || C1[sd % 4]); B.oc(o.oc || (s * (ax + 1) === 2 || s * (ax + 1) === 3 ? 1 : 0.62));
      B.grid((a, z) => { const c = [0, 0, 0]; c[ax] = s * h[ax]; c[u] = U[Math.round(a * (U.length - 1))]; c[v] = V[Math.round(z * (V.length - 1))]; return at(c); }, U.length - 1, V.length - 1, { flip: s < 0, e: (a, z) => max(edge(U[Math.round(a * (U.length - 1))], h[u]), edge(V[Math.round(z * (V.length - 1))], h[v])), uv: (a, z) => (F && F.uv ? F.uv(U[Math.round(a * (U.length - 1))] / h[u], V[Math.round(z * (V.length - 1))] / h[v]) : [U[Math.round(a * (U.length - 1))] + sd * 0.7, V[Math.round(z * (V.length - 1))] + ax]) }); }
    B.oc(1); return B; }
  /* a length of finger: a squarish limb swept along a curve in the plane across `side`; W half its width, H half its thickness (functions of t 0..1 along it), its ends cut and bevelled */
  function digit(B, pts, side, W, H, o) { o = o || {}; const C = A.spline(pts, 4), n = C.length - 1, sd = o.seed || 1, seg = o.seg || 18, L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + A.V3.len(A.V3.sub(C[i], C[i - 1]))); const TT = L[n], bv = o.bev == null ? 0.030 : o.bev, rows = [[0, 0.004, 0], [0, 0.62, 0], [0, 0.90, bv * 0.25], [0, 1, bv]]; for (let i = 1; i < n; i++) if (L[i] > bv * 1.6 && L[i] < TT - bv * 1.6) rows.push([i, 1, null]); rows.push([n, 1, -bv], [n, 0.90, -bv * 0.25], [n, 0.62, 0], [n, 0.004, 0]);
    const F = C.map((p, i) => { const t = A.V3.nrm(A.V3.sub(C[min(n, i + 1)], C[max(0, i - 1)])), s = A.V3.nrm(A.V3.sub(side, A.V3.mul(t, A.V3.dot(side, t)))); return [s, A.V3.cross(t, s), t]; }), pw = 2 / (o.sq || 3.6), se = v => Math.sign(v) * Math.pow(abs(v), pw);
    const at = (r, v) => { const [i, k, off] = rows[r], a = v * TAU + 0.2, f = F[i], d = off == null ? L[i] : i ? TT + off : off, t = cl(d / TT); let ca = se(cos(a)), sa = se(sin(a)); const w = (typeof W === 'function' ? W(t) : W) * k, h = (typeof H === 'function' ? H(t) : H) * k, p = C[i], q = [0, 1, 2].map(j => p[j] + f[0][j] * ca * w + f[1][j] * sa * h + f[2][j] * (off || 0)); const m = (n3(q[0] * 7 + sd, q[1] * 7, q[2] * 7) - 0.5) * 0.022 + ss(0.60, 0.74, n3(q[0] * 13 + sd * 2, q[1] * 13, q[2] * 13)) * 0.020 * ss(0.62, 0.9, abs(ca * sa)); return [0, 1, 2].map(j => q[j] - (f[0][j] * ca + f[1][j] * sa) * m); };
    const HO = []; let ho = 0;   /* (the hollows, in the order the grid makes its points in) */
    B.m(o.m == null ? SAND : o.m).c(o.c || C1[sd % 4]); if (o.ho) B.oc(() => HO[ho++]); const out = B.grid((u, v) => { const r = Math.round(u * (rows.length - 1)), q = at(r, v); if (o.ho) { const a = v * TAU + 0.2, i = rows[r][0]; HO.push((1 - o.ho * ss(0.45, 1, abs(se(cos(a))))) * (rows[r][1] < 0.95 ? 0.45 : 1) * (o.hz ? o.hz(L[i] / TT) : 1)); } return q; }, rows.length - 1, seg, { cv: true, flip: true, e: (u, v) => { const r = Math.round(u * (rows.length - 1)), a = v * TAU + 0.2; return max(rows[r][1] === 1 ? 0 : 0.2, rows[r][2] != null && rows[r][1] > 0.8 ? 0.9 : 0, 0.85 * ss(0.72, 1, abs(se(cos(a)) * se(sin(a))))); }, uv: (u, v) => { const [i, k, off] = rows[Math.round(u * (rows.length - 1))]; return [(off == null ? L[i] : i ? TT : 0) + k * 0.05 + sd * 0.7, abs(v - 0.5) * 0.9 + sd * 1.3]; } }); B.oc(1); return out; }
  /* a bend round a point: turned by a about x (rx), y (ry), z (rz) */
  const turn = (o, rx, ry, rz) => p => { let x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2]; if (ry) { const c = cos(ry), s = sin(ry), t = x * c + z * s; z = -x * s + z * c; x = t; } if (rx) { const c = cos(rx), s = sin(rx), t = y * c - z * s; z = y * s + z * c; y = t; } if (rz) { const c = cos(rz), s = sin(rz), t = x * c - y * s; y = x * s + y * c; x = t; } return [x + o[0], y + o[1], z + o[2]]; };

  /* ================= the fist: its parts =================
     j: the old part whose flight and fall it follows (the glints and puffs of 20k2nh come at that moment) */
  const FX = [-0.424, -0.141, 0.142, 0.412], FW = [0.128, 0.134, 0.129, 0.114], FZ = [0.040, 0, 0.024, 0.095], X1 = [1, 0, 0];
  let FIST = null;
  function fist() {
    if (FIST) return FIST; const B = A.builder(1), P = [];
    const part = (rank, j, fn) => { B.bn(P.length); fn(); P.push({ rank, j, c: null, r: 0 }); };
    const gilt = v => B.fr(v ? 0.8 : 0);
    const TN = ['#C89961', '#C39359', '#CE9F68', '#BC8C54'];
    /* the bend and the second bone, what the viewer sees of each: a great square knuckle, a back that narrows upward, the rune's plate set on it */
    for (let i = 0; i < 4; i++) part(2, 5 + i, () => { const x = FX[i], w = FW[i], z = FZ[i], l = i === 3 ? -0.03 : 0;
      gilt(1); digit(B, [[x, 0.135, 0.128 + z], [x, 0.27, 0.130 + z], [x, 0.372, 0.168 + z], [x, 0.405, 0.30 + z], [x, 0.395, 0.47 + z + l], [x, 0.360, 0.585 + z + l]], X1, t => w * (1.02 - 0.10 * ss(0.45, 1, t) + 0.03 * exp(-Math.pow((t - 0.40) * 5, 2))), t => 0.124 + 0.020 * exp(-Math.pow((t - 0.40) * 5.5, 2)) - 0.012 * ss(0.6, 1, t), { seed: 31 + i, c: TN[i], seg: 16, ho: 0.80, hz: t => 1 - 0.55 * ss(0.72, 1, t) });
      stone(B, [x, 0.512, 0.405 + z + l * 0.5], [w * 0.74, 0.028, 0.130], { b: 0.018, n: 4, chip: 0.012, wob: 0.006, cuts: 3, cut: 0.5, seed: 41 + i, c: C1[(i + 2) % 4], fine: [2], def: q => [q[0], q[1] - 0.10 * (q[2] - 0.40 - z), q[2]], face: { 2: { m: RUNE + i * 0.1, uv: (a, b) => [-b, a] } } }); });
    /* their last bones, curled into the palm under the thumb */
    for (let i = 0; i < 4; i++) part(2, 5 + i, () => { const x = FX[i], w = FW[i], z = FZ[i], l = i === 3 ? -0.03 : 0; gilt(0); digit(B, [[x, 0.350, 0.610 + z + l], [x, 0.310, 0.690 + z * 0.8 + l], [x, 0.190, 0.745 + z * 0.6 + l]], X1, t => w * (0.92 - 0.10 * t), 0.105, { seed: 51 + i, c: TN[i], seg: 10, bev: 0.04, ho: 0.7, hz: t => 0.75 - 0.3 * t }); });
    /* the thumb: one tapering limb of two joints, slung from the side of the hand down across the fingers, its nail in a gilded rim */
    part(3, 11, () => { gilt(0); digit(B, [[-0.440, -0.040, 0.985], [-0.545, 0.150, 0.955], [-0.550, 0.340, 0.910], [-0.462, 0.500, 0.842], [-0.330, 0.592, 0.782], [-0.236, 0.628, 0.747]], [0.35, 0.05, 1], t => 0.150 - 0.012 * t + 0.012 * exp(-Math.pow((t - 0.92) * 7, 2)), t => 0.122 - 0.006 * t, { seed: 71, c: '#C89A62', seg: 18, ho: 0.45, bev: 0.022 });
      gilt(0); digit(B, [[-0.350, 0.580, 0.790], [-0.318, 0.597, 0.777], [-0.286, 0.611, 0.765]], [0.35, 0.05, 1], 0.158, 0.130, { m: BRONZE, c: '#C08A3C', seed: 74, seg: 18, bev: 0.012 }); });
    part(3, 12, () => { gilt(0); const D = [[-0.226, 0.630, 0.744], [-0.090, 0.668, 0.694], [0.050, 0.664, 0.645], [0.160, 0.630, 0.612], [0.228, 0.578, 0.592]]; digit(B, D, [0.33, 0, 1], t => (0.146 - 0.030 * t + 0.012 * exp(-Math.pow((t - 0.62) * 5, 2))) * (1 - 0.42 * ss(0.80, 1, t)), t => (0.116 - 0.012 * t) * (1 - 0.35 * ss(0.78, 1, t)), { seed: 72, c: '#C89A62', seg: 18, bev: 0.022, ho: 0.45 });
      gilt(0); stone(B, [0.128, 0.766, 0.620], [0.066, 0.020, 0.068], { b: 0.018, n: 2, chip: 0.006, cuts: 0, seed: 73, c: '#DDA868', def: turn([0.128, 0.756, 0.620], -0.06, 0.32, -0.30) }); });
    /* the palm: one broad mass of three great plates that lap over one another, their seams tight */
    const dome = (x0, y0, w, k) => q => [q[0], q[1] > 0 ? q[1] - k * Math.pow((q[0] - x0) / w, 2) - 0.30 * max(0, q[2] - y0) : q[1], q[2]];
    part(2, 10, () => { gilt(0); stone(B, [-0.262, 0.150, 0.900], [0.262, 0.225, 0.190], { b: 0.050, n: 6, wob: 0.014, seed: 61, c: C1[0], fine: [2, -1, 3], cuts: 3, def: dome(-0.05, 0.93, 0.55, 0.085) }); });
    part(2, 9, () => { gilt(0); stone(B, [0.262, 0.145, 0.890], [0.262, 0.230, 0.200], { b: 0.050, n: 6, wob: 0.014, seed: 81, c: C1[1], fine: [2, 1, 3], cuts: 3, def: dome(0.05, 0.92, 0.55, 0.085) }); });
    part(3, 9, () => { gilt(1); stone(B, [0.020, 0.200, 1.060], [0.335, 0.150, 0.082], { b: 0.034, n: 6, wob: 0.010, seed: 82, c: C1[2], fine: [2, 3], cuts: 3, def: dome(0, 1.05, 0.5, 0.075) }); });
    /* the back of the hand (its edge shows at both sides) and the little finger's side */
    part(3, 14, () => { gilt(0); stone(B, [-0.275, -0.255, 0.58], [0.265, 0.075, 0.300], { b: 0.05, n: 2, seed: 91, c: C1[2], fine: [-1, 3] }); });
    part(3, 13, () => { gilt(0); stone(B, [0.270, -0.255, 0.58], [0.255, 0.075, 0.300], { b: 0.05, n: 2, seed: 92, c: C1[0], fine: [1, 3] }); });
    part(3, 17, () => { gilt(0); stone(B, [0.0, -0.195, 0.96], [0.36, 0.085, 0.130], { b: 0.05, n: 2, seed: 93, c: C1[1], fine: [3] }); });
    part(3, 20, () => { gilt(0); stone(B, [0.520, -0.040, 0.62], [0.050, 0.225, 0.330], { b: 0.035, seed: 94, c: C1[3], fine: [1, 2] }); });
    part(3, 15, () => { gilt(0); stone(B, [-0.530, -0.050, 0.62], [0.050, 0.215, 0.330], { b: 0.035, seed: 95, c: C1[3], fine: [-1, 2] }); });
    /* the wrist, narrower than the hand */
    part(4, 21, () => { gilt(0); stone(B, [-0.150, 0.075, 1.150], [0.148, 0.155, 0.085], { b: 0.036, seed: 101, c: C1[3] }); });
    part(4, 18, () => { stone(B, [0.150, 0.075, 1.150], [0.148, 0.155, 0.085], { b: 0.036, seed: 102, c: C1[2] }); });
    part(4, 19, () => { stone(B, [0, -0.130, 1.14], [0.285, 0.085, 0.090], { b: 0.036, n: 2, seed: 103, c: C1[0], fine: [3] }); });
    /* the band: bronze, cast with two ribs, broken open at the front right; an amber stone in it */
    const band = (a0, a1) => { const pr = [[0, 0], [1, 0.004], [1, 0.032], [0.5, 0.042], [0.5, 0.112], [1, 0.122], [1, 0.154], [0, 0.158]], n = max(4, Math.round((a1 - a0) * 6)), at = (a, q, w) => [cos(a) * w * 1.08, 0.005 + sin(a) * w * 0.82, 1.190 + q[1] + 0.014 * sin(a * 2 + 1)]; B.m(BRONZE).c('#C08A3C'); B.grid((u, v) => { const a = lerp(a0, a1, u), q = pr[Math.round(v * 7)], jag = u < 0.01 || u > 0.99 ? 0.05 * (hs(Math.round(v * 7), Math.round(a * 9)) - 0.5) : 0; return at(a + jag, q, 0.300 + 0.045 * q[0] + 0.012 * (n3(a * 5, q[1] * 30, 3) - 0.5)); }, n, 7, { e: (u, v) => [0, 0.6, 1, 0.1, 0.1, 1, 1, 0.4][Math.round(v * 7)], flip: true });
      for (const a of [a0, a1]) B.grid((u, v) => { const q = pr[Math.round(v * 7)]; return at(a, q, 0.300 + 0.045 * q[0] - u * 0.05); }, 1, 7, { e: () => 0.5 }); };
    part(5, 22, () => { band(1.02, 4.0); const x = cos(1.66) * 0.340 * 1.08, y = 0.005 + sin(1.66) * 0.340 * 0.82; B.m(GEM).c('#E08A20'); B.ell([x, y + 0.008, 1.268], [0.056, 0.036, 0.050], { seg: 8, rings: 5 }); B.m(BRONZE).c('#C08A3C'); const r = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * TAU; r.push([x + cos(t) * 0.062, y + 0.010, 1.268 + sin(t) * 0.056]); } B.tube(r, 0.013, { seg: 5, cap: 0, e: () => 0.9 }); });
    part(5, 22, () => band(4.25, 6.90));
    /* the broken forearm: standing slabs with torn tops, and pieces that never quite join it */
    const torn = (sd, z0, k) => q => (q[2] > z0 ? [q[0], q[1], q[2] + (n3(q[0] * 9 + sd, q[1] * 9, 4) - 0.55) * k * ss(z0, z0 + 0.12, q[2])] : q);
    part(6, 23, () => stone(B, [-0.155, 0.090, 1.440], [0.150, 0.150, 0.100], { b: 0.040, n: 4, seed: 111, c: C1[1], fine: [2, -1, 3], def: torn(1, 1.40, 0.24) }));
    part(6, 24, () => stone(B, [0.155, 0.085, 1.455], [0.148, 0.150, 0.115], { b: 0.040, n: 4, seed: 112, c: C1[3], fine: [2, 1, 3], def: torn(5, 1.40, 0.32) }));
    part(6, 25, () => stone(B, [-0.01, -0.115, 1.470], [0.285, 0.085, 0.140], { b: 0.040, n: 4, seed: 113, c: C1[0], fine: [2, 3], def: torn(9, 1.40, 0.36) }));
    part(6, 23, () => stone(B, [-0.235, 0.06, 1.625], [0.060, 0.050, 0.044], { b: 0.03, n: 2, wob: 0.03, seed: 121, c: TERRA, def: turn([-0.235, 0.06, 1.625], 0.5, 0.4, 0.6) }));
    part(6, 24, () => stone(B, [0.045, 0.10, 1.700], [0.080, 0.054, 0.050], { b: 0.03, n: 2, wob: 0.03, seed: 122, c: C1[2], def: turn([0.045, 0.10, 1.70], -0.4, 0.5, 0.3) }));
    part(6, 25, () => stone(B, [0.255, 0.02, 1.670], [0.044, 0.046, 0.038], { b: 0.025, n: 2, wob: 0.03, seed: 123, c: C1[0], def: turn([0.255, 0.02, 1.67], 0.3, -0.6, 0.2) }));
    /* the fingers. Their first bones run forward under the fist: the striking face, seen as it tips over us */
    for (let i = 0; i < 4; i++) part(1, 1 + i, () => { const x = FX[i], w = FW[i], z = FZ[i]; gilt(1); digit(B, [[x, -0.31, 0.200 + z], [x, -0.16, 0.140 + z], [x, 0.10, 0.128 + z]], X1, w, t => 0.125 + 0.018 * (1 - t), { seed: 11 + i, c: TN[i], seg: 12, ho: 0.75 }); });
    /* the basalt core, last: most of it is hidden, and what is hidden costs nothing then */
    part(0, 0, () => { gilt(0); stone(B, [0, 0.0, 0.52], [0.46, 0.29, 0.40], { m: CORE, c: DARK, b: 0.10, wob: 0.05, seed: 3 }); stone(B, [0, 0.0, 1.20], [0.26, 0.19, 0.28], { m: CORE, c: DARK, b: 0.08, wob: 0.05, seed: 5 }); });
    const mesh = B.done(); mesh.boneBB.forEach((b, k) => { const q = P[k]; q.c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]; q.r = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2; q.i = k; });
    /* its triangles, the nearest to the viewer first (as it hangs and stands): what lies behind them is thrown away before it is shaded */
    { const V = new Float32Array(mesh.v), I = mesh.i, n = I.length / 3, y = 0.3, a = 0.35, d = [CE * cos(a) + SE * sin(a), SE * cos(a) - CE * sin(a)], D = [-sin(y) * 0.9, d[0], d[1]], K = new Float32Array(n), O = Array.from({ length: n }, (_, i) => i), J = I.slice(); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = I[i * 3 + k] * 10; K[i] += V[v] * D[0] + V[v + 1] * D[1] + V[v + 2] * D[2]; } O.sort((p, q) => K[q] - K[p]); O.forEach((o, i) => { I[i * 3] = J[o * 3]; I[i * 3 + 1] = J[o * 3 + 1]; I[i * 3 + 2] = J[o * 3 + 2]; }); }
    /* each part's outermost points in 26 directions, from its middle: enough to know its place on the screen to a hair */
    { const V = new Float32Array(mesh.v), U = new Uint8Array(mesh.v), D = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) D.push([x, y, z]); const best = P.map(() => D.map(() => [-1e9, 0])); for (let i = 0; i < mesh.n; i++) { const b = best[U[i * 40 + 36]], x = V[i * 10], y = V[i * 10 + 1], z = V[i * 10 + 2]; for (let k = 0; k < 26; k++) { const d = D[k][0] * x + D[k][1] * y + D[k][2] * z; if (d > b[k][0]) { b[k][0] = d; b[k][1] = i; } } }
      P.forEach((p, k) => { const E = [...new Set(best[k].map(q => q[1]))], o = p.ext = new Float32Array(E.length * 3); E.forEach((i, n) => { for (let j = 0; j < 3; j++) o[n * 3 + j] = V[i * 10 + j] - p.c[j]; }); }); }
    return (FIST = { mesh, P, n: P.length }); }

  /* ================= the poses: 20k2nh's own maths for these parts, in quaternions ================= */
  const qm = (a, b, o) => { const x = a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], y = a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], z = a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], w = a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]; o[0] = x; o[1] = y; o[2] = z; o[3] = w; return o; };
  const qv = (q, v, o) => { const x = q[0], y = q[1], z = q[2], w = q[3], a = y * v[2] - z * v[1] + w * v[0], b = z * v[0] - x * v[2] + w * v[1], c = x * v[1] - y * v[0] + w * v[2]; const X = v[0] + 2 * (y * c - z * b), Y = v[1] + 2 * (z * a - x * c), Z = v[2] + 2 * (x * b - y * a); o[0] = X; o[1] = Y; o[2] = Z; return o; };
  const qa = (k, a, o) => { const s = sin(a / 2); o[0] = k[0] * s; o[1] = k[1] * s; o[2] = k[2] * s; o[3] = cos(a / 2); return o; };
  const QF = [0, 0, 0, 1], QP = [0, 0, 0, 1], Q1 = [0, 0, 0, 1], V1 = [0, 0, 0], V2 = [0, 0, 0], ZX = [1, 0, 0], ZY = [0, 1, 0], ZZ = [0, 0, 1], PVT = [0, 0.05, 0.5];
  /* what each part does in this cast: from the old part it follows, a little apart from its brothers */
  function plan(V) { const F = fist(), old = V.parts, seen = {}; return F.P.map((p, i) => { const q = old[p.j] || old[old.length - 1], k = seen[p.j] = (seen[p.j] || 0) + 1, h = n => hs(i * 7 + n, V.seed % 9973); const a0 = Math.atan2(q.s0[1], q.s0[0]) + (k - 1) * 0.55, r0 = Math.hypot(q.s0[0], q.s0[1]) * (k > 1 ? 0.85 + 0.3 * h(1) : 1);
      return { p, ts: q.ts + (p.rank ? 0 : 0), tc: q.tc + (k - 1) * 0.07, a0, r0, ax: q.ax, ang: q.ang, bul: q.bul, ax2: q.ax2, wr: q.wr, vo: q.vo * 0.62, vz: q.vz * 0.6, land: 0, h: h(3) }; }); }
  const DUR = 0.42, G2 = 6.4;
  /* the old picture's tilt, but it lands leaning back a little more (the back of the fingers and their runes stay in sight over the plates) */
  const tiltAt = (V, t) => { const a = V.pitchAt(t), U = V.TUNE; return t < U.fall ? a : lerp(a, 0.27, ss(U.fall, U.impact, t)); };
  const S1 = { n: 0, x0: 0, y0: 0, x1: 0, y1: 0, bones: new Float32Array(8 * 48) };
  function pose(V, L, t) {
    const F = FIST, Sz = V.Sz, fp = V.fistAt(t), yaw = V.TUNE.yaw, B = S1.bones; qa(ZZ, yaw, QF); qa(ZX, tiltAt(V, t), Q1); qm(QF, Q1, QF); qa(ZY, t < V.TUNE.impact ? 0.06 * sin(t * 2.2) : 0.02, Q1); qm(QF, Q1, QF);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; const crumble = V.TUNE.crumble;
    for (let i = 0; i < F.n; i++) { const l = L[i], p = l.p, c = p.c, o = i * 8; V1[0] = (c[0] - PVT[0]) * Sz; V1[1] = (c[1] - PVT[1]) * Sz; V1[2] = (c[2] - PVT[2]) * Sz; qv(QF, V1, V1); let hx = V1[0] + fp.Tf[0], hy = V1[1] + fp.Tf[1], hz = V1[2] + fp.Tf[2], sp = 1, turned = false;
      if (t < l.ts) sp = 0;
      else if (t < l.ts + DUR) { const u = (t - l.ts) / DUR; if (!p.rank) sp = 0.25 + 0.75 * ss(0, 1, u); else { const e = 1 - Math.pow(1 - u, 2.6), a1 = Math.atan2(hy, hx), r1 = Math.hypot(hx, hy); let da = a1 - l.a0; while (da < 0.5) da += TAU; while (da > 0.5 + TAU) da -= TAU; if (da > 4.2) da -= TAU; const a = l.a0 + da * e, r = lerp(l.r0, r1, e) + sin(u * PI) * l.bul; hx = cos(a) * r; hy = sin(a) * r; hz = lerp(-0.3, hz, Math.pow(e, 0.8)) + sin(u * PI) * l.bul * 0.5; qa(l.ax, l.ang * (1 - e), QP); turned = true; sp = 0.62 + 0.38 * e; } }
      else if (t >= l.tc && !p.rank) { const u = t - l.tc; sp = 1 - 0.75 * ss(0, 0.7, u); hz -= 3.2 * u * u; if (u > 0.75) sp = 0; }
      else if (t >= l.tc) {   /* it slips, falls, strikes the ground once, lies there, sinks into it */
        const u = t - l.tc, dl = Math.hypot(V1[0], V1[1]) || 1, zf = p.r * Sz * 0.34, h0 = max(0, hz - zf), tl = (l.vz + Math.sqrt(l.vz * l.vz + 4 * G2 * h0)) / (2 * G2), v1 = (2 * G2 * tl - l.vz) * 0.24, ub = min(u, tl + v1 / G2), out = l.vo * (min(u, tl) + max(0, ub - tl) * 0.5); hx += V1[0] / dl * out; hy += V1[1] / dl * out;
        if (u < tl) hz = hz + l.vz * u - G2 * u * u; else { const w = u - tl; hz = zf + max(0, v1 * w - G2 * w * w); const sk = max(0, t - (V.TUNE.life - 1.0) - l.h * 0.20); hz -= sk * sk * 5.5; } qa(l.ax2, l.wr * (min(u, tl) + max(0, ub - tl) * 0.6), QP); turned = true; sp = 1 - 0.12 * cl(u); if (hz < -p.r * Sz * 0.75) sp = 0; }
      if (sp <= 0) { B[o] = B[o + 1] = B[o + 2] = 0; B[o + 3] = 1; B[o + 7] = 1e-5; l.on = false; continue; }
      const s = Sz * sp; if (turned) qm(QF, QP, Q1); else { Q1[0] = QF[0]; Q1[1] = QF[1]; Q1[2] = QF[2]; Q1[3] = QF[3]; }
      V2[0] = c[0] * s; V2[1] = c[1] * s; V2[2] = c[2] * s; qv(Q1, V2, V2); B[o] = Q1[0]; B[o + 1] = Q1[1]; B[o + 2] = Q1[2]; B[o + 3] = Q1[3]; B[o + 4] = hx - V2[0]; B[o + 5] = hy - V2[1]; B[o + 6] = hz - V2[2]; B[o + 7] = s; l.on = true; n++;
      if (hz + p.r * s < 0) continue; /* how far it reaches on the screen: its outermost points, turned (row X and row Y of the turn, seen from the camera) */
      const x = Q1[0], y = Q1[1], z = Q1[2], w = Q1[3], H = p.ext, ax = s * (1 - 2 * (y * y + z * z)), ay = s * 2 * (x * y - z * w), az = s * 2 * (x * z + y * w), bx = s * (SE * 2 * (x * y + z * w) - CE * 2 * (x * z - y * w)), by = s * (SE * (1 - 2 * (x * x + z * z)) - CE * 2 * (y * z + x * w)), bz = s * (SE * 2 * (y * z - x * w) - CE * (1 - 2 * (x * x + y * y))), X = hx, Y = SE * hy - CE * hz;
      for (let j = 0; j < H.length; j += 3) { const X1 = X + ax * H[j] + ay * H[j + 1] + az * H[j + 2], Y1 = Y + bx * H[j] + by * H[j + 1] + bz * H[j + 2]; if (X1 < x0) x0 = X1; if (X1 > x1) x1 = X1; if (Y1 < y0) y0 = Y1; if (Y1 > y1) y1 = Y1; } }
    /* one that is not there is a speck inside one that is (far away it would stretch the light's own map over nothing) */
    { let a = 0; while (a < F.n - 1 && !L[a].on) a++; const q = L[a].p.c, m = a * 8; V2[0] = q[0] * B[m + 7]; V2[1] = q[1] * B[m + 7]; V2[2] = q[2] * B[m + 7]; QP[0] = B[m]; QP[1] = B[m + 1]; QP[2] = B[m + 2]; QP[3] = B[m + 3]; qv(QP, V2, V2); for (let i = 0; i < F.n; i++) if (!L[i].on) for (let k = 0; k < 3; k++) B[i * 8 + 4 + k] = B[m + 4 + k] + V2[k]; }
    S1.n = n; S1.x0 = x0 - 0.09; S1.y0 = y0 - 0.09; S1.x1 = x1 + 0.09; S1.y1 = y1 + 0.09; return n; }

  /* ================= the floor: its plates, its cracks, its stones (tiles, the greatest radius) ================= */
  /* a plate broken out of the floor: in its own frame x along the break, y from its hinge (0, the outer side) to the raised edge (L); its top at z 0 */
  function plate(L, w, th, seed, o) {
    const B = A.builder(1), rn = A.rnd(seed), O = [], jag = (a, b, n, k) => { for (let i = 0; i < n; i++) { const t = i / n, nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1, j = i ? (rn() - 0.5) * 2 * k : 0; O.push([lerp(a[0], b[0], t) + nx / l * j, lerp(a[1], b[1], t) + ny / l * j]); } };
    const w0 = w * rn.r(0.42, 0.52), w1 = w * rn.r(0.42, 0.52), i0 = w * rn.r(0.24, 0.40), i1 = w * rn.r(0.24, 0.40), y0 = L * rn.r(0.72, 0.95), y1 = L * rn.r(0.72, 0.95), px = rn.s(0.18) * w;
    jag([-w0, 0], [w1, 0], 4, 0.05); jag([w1, 0], [i1, y1], 4, 0.06); jag([i1, y1], [px, L * 1.06], 3, 0.05); jag([px, L * 1.06], [-i0, y0], 3, 0.05); jag([-i0, y0], [-w0, 0], 4, 0.06);
    const n = O.length, cx = O.reduce((s, p) => s + p[0], 0) / n, cy = O.reduce((s, p) => s + p[1], 0) / n, at = (i, k) => { const p = O[((i % n) + n) % n], d = Math.hypot(p[0] - cx, p[1] - cy) || 1, f = max(0, 1 - k / d); return [cx + (p[0] - cx) * f, cy + (p[1] - cy) * f]; }, off = rn() * 40, idx = u => Math.round(u * n);
    const up = (x, y) => (n3(x * 2.4 + off, y * 2.4, 1) - 0.5) * 0.05, uv = (x, y) => [x + off, y + off * 0.7];
    B.m(TOP).c(o.c); { const I = i => at(i, 0.045 + 0.05 * hs(i, seed)); B.grid((u, v) => { const p = I(idx(u) % n), x = lerp(cx, p[0], max(0.006, v)), y = lerp(cy, p[1], max(0.006, v)); return [x, y, up(x, y)]; }, n, 4, { cu: true, e: (u, v) => (v > 0.99 ? 0.8 : v > 0.7 ? 0.2 : 0), uv: (u, v) => { const p = I(idx(u) % n); return uv(lerp(cx, p[0], v), lerp(cy, p[1], v)); } });
      const Z = [[0, 0], [1, -0.05], [1, -th * 0.45], [0.93, -th * 0.72], [0.80, -th]], row = (i, j) => { const q = Z[j]; if (!j) { const p = I(i); return [p[0], p[1], up(p[0], p[1])]; } const k = 0.03 * (j - 1) + 0.07 * (hs(i * 5 + j, seed + 3) - 0.35) * (j > 1 ? 1 : 0.3), p = at(i, j === 4 ? 0.12 + k : k); return [p[0], p[1], q[1] - 0.05 * hs(i * 3 + j, seed) * (j > 1 ? 1 : 0.4)]; };
      B.m(BROKEN).c(o.s); B.grid((u, v) => row(idx(u) % n, Math.round(v * 4)), n, 4, { cu: true, e: (u, v) => [1, 0.8, 0.1, 0.1, 0][Math.round(v * 4)], a: (u, v) => 1 - v * 0.75 }); B.grid((u, v) => { const p = row(idx(u) % n, 4); v = min(v, 0.994); return [lerp(p[0], cx, v), lerp(p[1], cy, v), p[2] - 0.10 * v * hs(idx(u) % n, 5)]; }, n, 2, { cu: true, a: () => 0.12 }); }
    return B.done(); }
  /* the plates: [angle, hinge radius, length, width, tilt in degrees, thickness]; made once from a seed */
  const h01 = i => A.hsh(i, 41, 9);
  const RING = (() => { const L = [], put = (n, a0, r, len, w, tilt, th, ring) => { for (let i = 0; i < n; i++) { const h = k => A.hsh(i * 13 + k, ring * 77, 5), a = a0 + (i + (h(1) - 0.5) * 0.5) / n * TAU; L.push({ a, r: r + (h(2) - 0.5) * 0.28, L: len * (0.82 + 0.4 * h(3)), w: w * (0.82 + 0.4 * h(4)), tilt: tilt * (0.75 + 0.5 * h(5)) * PI / 180, th: th * (0.85 + 0.4 * h(6)), ring, seed: ring * 100 + i, h: h(7) }); } }; put(8, 0.22, 2.34, 1.20, 1.70, 48, 0.38, 0); put(10, 0.05, 2.74, 0.70, 1.05, 24, 0.22, 1);
    { for (let i = 0; i < 5; i++) { const h = k => A.hsh(i * 17 + k, 901, 5), a = 2.95 + (i + (h(1) - 0.5) * 0.5) / 5 * 3.7; L.push({ a, r: 2.20 + 0.22 * h(2), L: 1.00 + 0.55 * h(3), w: 0.60 + 0.25 * h(4), tilt: (58 + 14 * h(5)) * PI / 180, th: 0.40, ring: 2, seed: 200 + i, h: h(7) }); } }
    for (const q of L) { const s = sin(q.a), side = 1 - ss(0.25, 0.75, s), j = A.hsh(q.seed, 3, 9); if (q.ring === 0) { q.L *= lerp(0.62, 1.12, side); q.tilt *= lerp(0.50, 1.12, side); q.r += lerp(0.18, 0, side); } if (q.ring === 1) { q.r += (j - 0.45) * 0.62; q.L *= 0.7 + 0.6 * h01(q.seed); q.w *= 0.7 + 0.5 * j; } } return L; })();
  const FC = ['#96846C', '#8B7860', '#A2917A', '#83715A'], KF = [0.52, 1];
  /* the box of some items on the screen (tiles round their own origin), above the floor */
  function boxOf(mk, n) { const b = [9, 9, -9, -9]; for (let k = 0; k < n; k++) for (const it of mk(k)) { const F = new Float32Array(it.g.v), cz = cos(it.rz || 0), sz = sin(it.rz || 0), cx = cos(it.rx || 0), sx = sin(it.rx || 0), S = it.s || 1; for (let i = 0; i < it.g.n; i++) { const x = F[i * 10] * S, y = F[i * 10 + 1] * S, z = F[i * 10 + 2] * S, y2 = y * cx - z * sx, z2 = y * sx + z * cx + (it.z || 0); if (z2 < -0.12) continue; const X = x * cz - y2 * sz, Y = (x * sz + y2 * cz) * SE - max(0, z2) * CE; if (X < b[0]) b[0] = X; if (X > b[2]) b[2] = X; if (Y < b[1]) b[1] = Y; if (Y > b[3]) b[3] = Y; } } return [b[0] - 0.05, b[1] - 0.05, b[2] + 0.05, b[3] + 0.05]; }
  /* a sheet: many small things baked as one picture, side by side, and cut out again. add(items, box in tiles [left, top, right, bottom] round its own origin) */
  function sheet(W) { const C = []; return { C, add(mk, b, n) { C.push({ X: 0, Y: 0, b: b || boxOf(mk, n || 1), mk }); return C.length - 1; }, pack() { let x = 0, y = 0, h = 0; for (const c of C.slice().sort((p, q) => q.b[3] - q.b[1] - p.b[3] + p.b[1])) { const b = c.b, w = b[2] - b[0] + 0.04; if (x + w > W) { x = 0; y += h; h = 0; } c.X = x - b[0] + 0.02; c.Y = (y - b[1] + 0.02) / SE; x += w; h = max(h, b[3] - b[1] + 0.04); } return y + h; }, items: k => { const L = []; for (const c of C) for (const it of c.mk(k)) { it.x = (it.x || 0) + c.X; it.y = (it.y || 0) + c.Y; L.push(it); } return L; } }; }
  /* one cell on the canvas: its origin at x, y (screen), T a tile, stretched kx, ky about that origin */
  function cell(c, pic, sh, i, fr, x, y, T, kx, ky, a) { if (!pic || !(a > 0.004)) return; const r = pic.fr[fr] || pic.fr[0]; if (!r) { A.draw(c, pic, x, y, T, 0, 0.001); return; } pic.at = performance.now(); const q = sh.C[i], b = q.b, k = pic.k, sx = Math.floor(r.ax + (q.X + b[0]) * k), sy = Math.floor(r.ay + (q.Y * SE + b[1]) * k), sw = min(r.w - sx, Math.ceil((b[2] - b[0]) * k)), sh1 = min(r.h - sy, Math.ceil((b[3] - b[1]) * k)), s = T / k, ox = sx - r.ax - q.X * k, oy = sy - r.ay - q.Y * SE * k;
    const g = c.globalAlpha; if (a < 1) c.globalAlpha = g * a; c.drawImage(r.cv, r.x + sx, r.y + sy, sw, sh1, x + ox * s * kx, y + oy * s * ky, sw * s * kx, sh1 * s * ky); if (a < 1) c.globalAlpha = g; }

  /* the cracks: each a line from the pit to the radius (or a branch); all of them one flat list; the pen draws them, so they can run and close */
  const CRACKS = (() => { const L = [], rn = A.rnd(88), N = 17; for (let i = 0; i < N; i++) { const a0 = (i + rn.s(0.28)) / N * TAU, r0 = 1.72 + 0.25 * rn(), r1 = i % 3 === 1 ? RMAX * rn.r(0.80, 0.90) : RMAX * rn.r(0.965, 0.998), P = [], n = 9; let a = a0; for (let k = 0; k <= n; k++) { const t = k / n, r = lerp(r0, r1, t); P.push([cos(a) * r, sin(a) * r]); a += rn.s(0.052) * (1.25 - t * 0.5); } const w = rn.r(0.24, 0.36) * (i % 3 === 1 ? 0.72 : 1), one = { P, w, a: a0, main: true }; L.push(one); one.kids = [];
      for (let b = 0; b < 2; b++) { const k = 3 + b * 2 + (rn() < 0.5 ? 1 : 0), p = P[k], q = P[k + 1], d = Math.atan2(q[1] - p[1], q[0] - p[0]) + (b ^ (i & 1) ? 1 : -1) * rn.r(0.5, 0.9), l = rn.r(0.30, 0.62) * (1 - k / n * 0.35), Q = []; let e = d; for (let j = 0; j <= 5; j++) { const pr = Q[j - 1] || p; Q.push(j ? [pr[0] + cos(e) * l / 5, pr[1] + sin(e) * l / 5] : [p[0], p[1]]); e += rn.s(0.35); } const lim = Q.map(v => { const r = Math.hypot(v[0], v[1]), f = r > RMAX ? RMAX / r : 1; return [v[0] * f, v[1] * f]; }); one.kids.push({ P: lim, w: w * (1 - k / n) * 0.72 }); } } const F = []; L.forEach((k, i) => { F.push({ P: k.P, w: k.w, i, at: 0 }); for (const q of k.kids) F.push({ P: q.P, w: q.w, i, at: Math.hypot(q.P[0][0], q.P[0][1]) / RMAX }); }); for (const q of F) { let l = 0; for (let j = 1; j < q.P.length; j++) l += Math.hypot(q.P[j][0] - q.P[j - 1][0], q.P[j][1] - q.P[j - 1][1]); q.len = l; const a = q.P[0], b = q.P[q.P.length - 1], dx = b[0] - a[0], dy = (b[1] - a[1]) * SE; q.lit = -dx / (Math.hypot(dx, dy) || 1); q.sc = q.P.map(() => [0, 0]); } return F; })();
  /* the pit: a torn bowl, dark, full of broken rock */
  function pitMesh() { const B = A.builder(1), R = 1.86, wob = a => 0.86 + 0.24 * n3(cos(a) * 2.6 + 4, sin(a) * 2.6 + 4, 2) + 0.10 * (n3(cos(a) * 9 + 4, sin(a) * 9 + 4, 7) - 0.5); B.m(PIT).c('#241C19'); B.disc([0, 0, 0], R, { rings: 6, seg: 46, wob, z: u => -0.30 * (1 - u * u) }); const rn = A.rnd(31);
    B.m(RUBBLE); for (let i = 0; i < 46; i++) { const a = rn() * TAU, r = R * Math.pow(rn(), 0.6) * 0.92, s = rn.r(0.08, 0.26) * (r < 0.9 ? 1.25 : 0.9); B.c(rn() < 0.45 ? '#4A3D36' : rn() < 0.6 ? '#8F7657' : '#A98C64'); B.at(cos(a) * r, sin(a) * r, -0.02 + (1.86 - r) * 0.10, { rz: rn() * 6, rx: rn.s(0.6) }, () => B.rock([0, 0, 0], [s, s * rn.r(0.7, 1), s * rn.r(0.55, 0.9)], i + 40, { sub: 1, flat: true, cuts: 5, rough: 0.22 })); } return B.done(); }

  const SH = sheet(10.6), SF = sheet(5.05), ST = { plates: [], stones: 0, pit: 0, rocks: 0 };
  /* the first sheet, painted twice (a plate half risen and wholly): the plates with the rubble under them; the second: the pit, handfuls of loose stones, tumbling stones (three, eight turns each) */
  const NCL = 6;
  function sheets() { if (SH.C.length) return;
    const RB = [0, 1, 2, 3].map(v => { const B = A.builder(1), rn = A.rnd(v + 900); B.m(RUBBLE); for (let j = 0; j < 6; j++) { const z = rn.r(0.12, 0.25); B.c(j % 3 ? '#4A3E36' : '#806A4E'); B.at(rn.s(0.52), rn.r(0.50, 1.02), 0, { rz: rn() * 6, rx: rn() }, () => B.rock([0, 0, 0], [z, z * 0.8, z * 0.7], j + v * 7, { sub: 1, flat: true, cuts: 5, rough: 0.2 })); } return B.done(); });   /* (the rubble under a raised edge, 1 = the plate's length on the floor) */
    RING.forEach((q, i) => { const g = plate(q.L, q.w, q.th, q.seed + 5, { c: q.ring === 2 ? '#7C6650' : FC[i % 4], s: q.ring === 2 ? '#5C4838' : '#6E573F' }), rz = q.a + PI / 2, z = Math.min(q.L * cos(q.tilt), q.L * sin(q.tilt) * 1.6);
      ST.plates[i] = SH.add(k => [{ g, rz, rx: q.tilt * KF[k], z: -0.02 - (1 - KF[k]) * 0.10 }, { g: RB[i % 4], rz, s: z, z: -0.30 * (1 - KF[k]) }], null, 2); });
    ST.pit = SF.add((g => () => [{ g }])(pitMesh())); ST.stones = SF.C.length;
    for (let i = 0; i < NCL; i++) { const B = A.builder(1), rn = A.rnd(i + 300); B.m(RUBBLE); for (let j = 0; j < 4; j++) { const z = rn.r(0.035, 0.105) * (j ? 0.8 : 1.15); B.c(rn() < 0.5 ? '#8E7759' : rn() < 0.5 ? '#A48C68' : '#66543F'); B.at(rn.s(0.22), rn.s(0.26), z * 0.45, { rz: rn() * 6, rx: rn() }, () => B.rock([0, 0, 0], [z, z * 0.8, z * 0.7], j + i * 9, { sub: 1, flat: true, cuts: 5, rough: 0.2 })); } const g = B.done(); SF.add(() => [{ g }]); }
    ST.rocks = SF.C.length; for (let v = 0; v < 3; v++) { const B = A.builder(1); B.m(RUBBLE).c(['#A98C64', '#5A4A40', '#A66440'][v]); B.rock([0, 0, 0], [0.20, 0.155, 0.135], v * 7 + 3, { sub: 2, flat: true, cuts: 8, rough: 0.2 }); const g = B.done(); for (let j = 0; j < 8; j++) SF.add(() => [{ g, rx: j / 8 * TAU, rz: v + j * 0.4, z: 0.6, noShadow: true }], [-0.23, -0.6 * CE - 0.21, 0.23, -0.6 * CE + 0.21]); }
    ST.h = [SH.pack(), SF.pack()]; }

  let P1 = null, P2 = null;
  const PEN = EARTH_HD.pen('gods hand', {
    /* a shadow gathering on the floor: Q0 how tight (0 wide and thin .. 1 close and dark) */
    shade: `float n=tn(u*.22+.3).r,d=r+(n-.5)*.16;float a=mix(sm(1.,.05,d)*.9,sm(.98,.45,d),Q.x);c=vec4(C*a,a);`,
    /* dust torn upward off a falling thing: Q0 seed, Q1 its age (it slides) */
    wake: `float n=tn(vec2(u.x*.22+Q.x*.137,u.y*.06+Q.y*.35+Q.x*.31)).r,m=tn(vec2(u.x*.8+Q.x*.137,u.y*.10+Q.y*.7)).b;float d=sm(1.,.2,abs(u.x)+.5*(n-.5))*sm(1.,.7,abs(u.x))*sm(-1.,-.55,u.y)*sm(1.,-.4,u.y)*sm(.34,.66,n*.6+m*.5);c=vec4(C*(.72+.4*m)*d,d);`,
    /* all that the blow lays on the floor, in one disc of 1.34 the radius (four looks at the noise, instead of four discs): the bruised ground, torn at its rim; the wall of dust rolling out; the front
       of light; the glow. Q0 the dust's front 0..1, Q1 seed, Q2 its age, Q3 the bruise's strength, C: r the glow, g the dust, b the front's strength; Ch where the front is (in radii) */
    blow: `float a=an*.15915,q=r*1.34;vec2 sd=vec2(Q.y*.31,Q.y*.17);vec4 n=tn(vec2(a*3.,r*.55-Q.x*.45)+sd.x),m=tn(vec2(a*8.,r*1.5-Q.x*1.2)+sd.y),k=tn(u*.56+sd);
      float b=sm(1.,.52,q+(k.r-.5)*.55+(k.b-.5)*.16)*sm(1.,.95,q)*Q.w;c=vec4(vec3(.09,.063,.059)*b,b);vec3 am=vec3(1.,.65,.23);
      float g=exp(-q*q*5.2)*C.r,h=q-Ch+(n.r-.5)*.004;g+=(exp(-sq(h/.045))*1.2+step(h,0.)*exp(h/.22)*.34*(.4+n.r))*mix(1.,sm(.28,.62,n.r),.95)*C.b*sm(1.,.985,q);vec4 L=lit(am,g);c=L+c*(1.-L.a);
      if(C.g>.004){float y=(r-Q.x+(n.r-.5)*.16)/.17,H=step(y,0.)*exp(y*1.5)+step(0.,y)*exp(-sq(y*3.4));H*=sm(.12+Q.z*.55,.62+Q.z*.38,n.r*.55+m.r*.5+.22);vec4 m2=tn(vec2(a*8.-.012,r*1.5-Q.x*1.2+.03)+sd.y);float l=sat(.5+(m.r-m2.r)*3.2+dot(dr,vec2(-.30,.34))*sm(-.6,.6,y)),d=H*(1.-Q.z)*sm(1.,.92,r)*sm(.02,.12,r)*C.g;vec3 D=vec3(.823,.733,.596);c=vec4(mix(D*vec3(.46,.42,.44),D*1.10,l)*d,d)+c*(1.-d);}`,
    /* the bruise alone, once the dust is gone: the same, on a disc of the radius itself */
    bruise: `vec4 k=tn(u*.418+vec2(Q.x*.31,Q.x*.17));float b=sm(1.,.52,r+(k.r-.5)*.55+(k.b-.5)*.16)*sm(1.,.95,r);c=vec4(C*b,b);`,
    /* the runes' light on the floor round the shadow (it falls past the fist, not through it): Q0 how near it is */
    spill: `float g=sm(1.,.25,r);g*=g*mix(.55,1.,sm(.10,.62,r))*(.85+.3*tn(u*.3).r);c=vec4(C*g*.62,g*.10);`,
    /* a crack in the floor (a ribbon; its jagged edges crisp): Q0 seed, Q1 how far it has run 0..1.2, Q2 the molten light in it 0..1, Q3 its length in tiles, Ch which wall shows (-1..1), C the stone */
    gash: `float x=u.x,sd=u.y<0.?-1.:1.,y=abs(u.y);vec4 n=tn(vec2(x*Q.w*.42+Q.x*.173,Q.x*.317+sd*.11)),m=tn(vec2(x*Q.w*.9+Q.x*.17,u.y*.08+Q.x*.31-T*.04));float hw=(.20+.62*n.b+.16*(n.r-.5))*sm(Q.y,Q.y-.22,x),aa=fwidth(u.y)*1.1,in1=sm(hw+aa*.5,hw-aa*.5,y);
      float wall=in1*sm(hw*.30,hw*.85,y)*sat(sd*Ch);vec3 col=mix(vec3(.030,.020,.016),C*(.22+.55*m.b),wall);float lip=(1.-in1)*sm(hw+.05+aa*1.6,hw+aa*.4,y)*step(.02,hw)*(.35+.65*n.r),dk=(1.-in1)*sm(min(1.,hw+.38),hw,y)*.30*step(.02,hw);
      float h=sat(Q.z*(1.30-x*.85)*(.6+.8*n.r)),q=y/max(hw,.02),co=in1*sm(1.02,.30,q);vec3 hot=mix(vec3(.70,.11,.012),mix(vec3(1.,.45,.07),vec3(1.,.90,.58),sat(h*1.8-1.+m.b*.4)),sat(h*1.6));float a=in1+(1.-in1)*max(lip*.75,dk);
      vec3 pre=col*in1+(1.-in1)*(C*1.12*lip*.75);pre=mix(pre,hot*(.7+.6*m.b),co*h);pre+=hot*exp(-y*y*4.5)*sm(1.,.55,y)*h*.42;c=vec4(pre,a)*sm(0.,.03,x);`,
  });

  /* ================= the drawing ================= */
  const AMBER = '#FFA63A', GOLD = '#FFD27A', PALE = '#FFF1D2', DUST = '#C4A780', F8 = new Float32Array(8), BL = [0, 0, 0], IT = { g: null, bones: S1.bones, f: F8 }, ITEMS = [IT], BOX = [0, 0, 0, 0], OPT = { px: 0, pitch: EARTH_HD.PITCH, light: EARTH_HD.LIGHT, shadow: 0, selfShadow: 0, ink: 0.62, inkFire: 1, t: 0, sky: 0, ss: 1.4, box: BOX };
  /* the fist as it stands in the floor does not move, only its light dies: its picture is kept and made again now and then (kp: its place from the cast's own point, device pixels; f: whose it is) */
  let KEEP = null; const KP = { f: null, x: 0, y: 0, w: 0, h: 0, k: 0, t: -1 };
  let WK = 1; const taper = u => max(min(1.1, WK), WK * Math.pow(1 - u, 0.72));
  function drawCracks(X0, Y0, TT, p, left, heat) { for (let i = 0; i < CRACKS.length; i++) { const k = CRACKS[i], e = ss(0.04, 0.55, left - 0.06 - 0.30 * hs(k.i, 4)), run = ss(k.at * 0.12, k.at * 0.12 + 0.13, p + 0.015) * 1.24 * (0.25 + 0.75 * e); if (e < 0.01) continue; const Q = k.sc; for (let j = 0; j < Q.length; j++) { Q[j][0] = X0 + k.P[j][0] * TT; Q[j][1] = Y0 + k.P[j][1] * TT * SE; } WK = k.w * TT * 0.92 * (0.05 + 0.95 * e); PEN.ribbon('gash', Q, taper, ss(0, 0.45, e), '#8C745A', i * 1.7 + 0.5, run, min(1, heat * (k.at ? 0.75 : 1.1)), k.len, k.lit); } }
  /* how far a plate has risen at p seconds after the blow (0..1, over 1 as it springs), and how it goes back at the end */
  function rise(q, p, left) { const d = q.ring === 1 ? 0.075 + q.h * 0.05 : 0.012 + q.h * 0.035, u = p - d; if (u <= 0) return 0; let k = u < 0.085 ? ss(-0.03, 0.085, u) * 1.10 : 1 + 0.13 * exp(-(u - 0.085) * 9) * cos((u - 0.085) * 26); const e = left - (q.ring === 1 ? 0.28 : 0.05) - q.h * 0.30; if (e < 0.42) k *= ss(0, 0.42, e); return k; }
  /* front: those before the fist (every monster nearer to the viewer is drawn after them), the far ones first */
  const ORDER = RING.map((q, i) => i).sort((a, b) => sin(RING[a].a) * RING[a].r - sin(RING[b].a) * RING[b].r);
  function drawPlates(c, X0, Y0, T, sc, p, left, front) { const TT = T * sc; for (const i of ORDER) { const q = RING[i], s = sin(q.a); if ((s > 0.12) !== front) continue; const k = rise(q, p, left); if (k < 0.05) continue; const f = k < 0.74 ? 0 : 1; cell(c, P1, SH, ST.plates[i], f, X0 + cos(q.a) * q.r * TT, Y0 + s * q.r * SE * TT, TT, 1, f ? 0.45 + 0.55 * k : max(0.3, k / KF[0]), ss(0.14, 0.34, k)); } }
  const alphaOf = f => (f.dead ? cl(1 - (f.t - f.deadT) / 0.3) : 1);

  function under(c, f, V) {
    const t = f.t, X = V.X, T = X.Tz(), X0 = X.sx(V.tx), Y0 = X.sy(V.ty), al = alphaOf(f), sc = V.RAD / RMAX, R = V.RAD * T, U = V.TUNE, L = f.hdL || (f.hdL = plan(V)); if (!L || !fist()) return false; f.hdV = V;
    const g0 = c.globalAlpha; if (al < 1) c.globalAlpha = g0 * al;
    if (t < U.impact + 0.05) {   /* the shadow: wide and thin while it hangs, close and black as it comes */
      const fp = V.fistAt(t), hi = max(0, fp.Tf[2] - 0.5 * V.Sz), near = cl(1 - hi / (U.height + 0.2 * V.tier + 0.8)), ga = ss(U.rise0, U.rise0 + 0.8, t), w = V.Sz * T * lerp(1.02, 0.70, near); PEN.floor('shade', X0 + T * 0.10 * (1 - near), Y0, w, (0.40 + 0.40 * near) * ga * (1 - 0.30 * min(1, V.runeAt(t)) * (1 - near)), '#0A0610', near); const rg = V.runeAt(t); if (rg > 0.05) PEN.floor('spill', X0, Y0, R * 1.02, min(0.5, 0.36 * rg) * (0.55 + 0.45 * near), AMBER, near); puffs(f, X, T, al, true, V.ty); PEN.flush(c, t); }
    else if (f.hitDone) { const p = t - U.impact, left = U.life - t, TT = T * sc, heat = exp(-p * 1.25);
      { const k = (0.5 + 0.5 * ss(0, 0.06, p)) * (0.06 + 0.94 * ss(0.24, 0.62, left)); cell(c, P2, SF, ST.pit, 0, X0, Y0, TT, k, k, cl((left - 0.22) / 0.06)); }
      { const q = min(1, p / (1.05 + 0.15 * V.tier)), e = 1 - Math.pow(1 - q, 2.4), w = min(1, p / 0.34), wall = q < 1; BL[0] = p < 0.9 ? 0.68 * exp(-p * 7) + 0.20 * heat : 0; BL[1] = wall ? cl(p / 0.04) : 0; BL[2] = 0.75 * (1 - w); const on = 0.52 * ss(0, 0.10, p) * ss(0.05, 0.75, left);
        if (wall) PEN.floor('blow', X0, Y0, R * 1.34, 1, BL, 0.40 + 0.38 * e, f.seed % 11, q * 0.80, on, 0.30 + 0.655 * (1 - (1 - w) * (1 - w))); else PEN.floor('bruise', X0, Y0, R, on, '#17100F', f.seed % 11); }
      drawCracks(X0, Y0, TT, p, left, heat);
      puffs(f, X, T, al, true, V.ty); PEN.flush(c, t);
      for (let i = 0; i < NCL * 2; i++) { const a = (i + hs(i, 8) * 0.8) / (NCL * 2) * TAU, r = (0.80 + 0.17 * hs(i, 9)), d = 0.10 + 0.10 * r, u = p - d; if (u <= 0) continue; const h = 0.34 * hs(i, 10) + 0.12, w = u * 3.4 / Math.sqrt(h) * 0.5, hop = w < 1 ? 4 * h * w * (1 - w) : 0, s = 0.85 + 0.4 * hs(i, 11), e = ss(0, 0.3, left - 0.05 - 0.35 * hs(i, 12)); cell(c, P2, SF, ST.stones + i % NCL, 0, X0 + cos(a) * r * R, Y0 + sin(a) * r * R * SE - hop * TT, TT * s, 1, 0.4 + 0.6 * e, cl(u * 14) * e); }
      drawPlates(c, X0, Y0, T, sc, p, left, false); }
    c.globalAlpha = g0; return true; }

  /* the soft hole where the pet stands behind the fist: cut into the live picture on the kit's own canvas before it is laid (no second canvas) */
  let HOLE = null, HG = -1;
  function holeMade() { const gl = A.gl; if (HG !== A.gen) { HG = A.gen; const P = A._link(`#version 300 es
precision highp float;uniform vec4 uQ;out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=vec4(uQ.xy+u*uQ.zw,0.,1.);}`, `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform float K;void main(){float r=length(u);o=vec4(0.,0.,0.,K*(1.-smoothstep(.35,1.,r)));}`, 'hand hole'); HOLE = A._fin(P) ? { P, v: gl.createVertexArray() } : null; } return HOLE; }
  /* (vNEXT: over the finished picture, wherever the kit has it: its `after`) */
  let HN = 0; const VL = [0, 0, 0], veilOver = (gl, W, H) => hole(W, H, VL[0], VL[1], VL[2], 0.62);
  function hole(W, H, x, y, r, k) { if (!holeMade()) return; const gl = A.gl, u = HOLE.P.u; gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(HOLE.P.p); gl.bindVertexArray(HOLE.v); gl.uniform4f(u.uQ, x / W * 2 - 1, 1 - y / H * 2, r / W * 2, r / H * 2); gl.uniform1f(u.K, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.bindVertexArray(null); }

  function body(c, f, V, X0, Y0, T, al) {
    const t = f.t, U = V.TUNE, L = f.hdL || (f.hdL = plan(V)); if (!pose(V, L, t)) return true; const M = c.getTransform(), dev = max(0.25, Math.hypot(M.a, M.b)), k = T * dev, cw = c.canvas.width, chh = c.canvas.height, ox = X0 * M.a + M.e, oy = Y0 * M.d + M.f, straight = abs(M.b) < 1e-4;
    /* its box in whole pixels of the canvas (so that it is laid one to one, as sharp as it was drawn), no more of it than can be seen */
    let a0 = S1.x0 * k + ox, b0 = S1.y0 * k + oy, a1 = S1.x1 * k + ox, b1 = min(S1.y1 * k + oy, oy + 4 * k); const SL = straight && A.sheetOn ? 'hand ' + (f.hdI || (f.hdI = ++HN)) : null, mg = SL ? 12 : 0; /* vNEXT: its place in the kit's sheet; a little more than is seen, for the frame it comes late */ if (straight) { a0 = max(-mg, a0); b0 = max(-mg, b0); a1 = min(cw + mg, a1); b1 = min(chh + mg, b1); } a0 = Math.floor(a0); b0 = Math.floor(b0); a1 = Math.ceil(a1); b1 = Math.ceil(b1); if (a1 - a0 < 2 || b1 - b0 < 2) return true;
    BOX[0] = (a0 - ox) / k; BOX[1] = (b0 - oy) / k; BOX[2] = (a1 - ox - 1e-3) / k; BOX[3] = (b1 - oy - 1e-3) / k;
    const me = V.me, veil = me.y < V.ty + 0.2 && !me.dead, still = KEEP && straight && !veil && t > U.impact + 0.16 && t < V.crm - 0.02, rx = Math.round(ox), ry = Math.round(oy);
    /* vNEXT: standing still, or hanging: made anew every other time, the sheet keeps it (no canvas of its own to fill and copy) */
    if (SL && !veil) { const p = still || (t > V.asm + 0.06 && t < U.fall - 0.02) ? A.held(SL) : null, m = p && p.m; if (m && m.k === k && t > m.t && t - m.t < (still ? (t < U.impact + 0.36 ? 0.030 : 0.062) : 0.021)) { const dy = still || m.z == null ? 0 : Math.round((m.z - V.fistAt(t).Tf[2]) * CE * k); if (still ? m.z == null && a0 - rx >= m.x - mg && b0 - ry >= m.y - mg && a1 - rx <= m.x + m.w + mg && b1 - ry <= m.y + m.h + mg : m.z != null && (dy <= 0 || m.y + ry > 0)) { lay(c, M, p.cv, p.sx, p.sy, m.w, m.h, m.q, rx + m.x, ry + m.y + dy, al); return true; } } }
    if (still && !SL && KP.f === f && KP.k === k && t - KP.t < (t < U.impact + 0.36 ? 0.030 : 0.062) && a0 - rx >= KP.x && b0 - ry >= KP.y && a1 - rx <= KP.x + KP.w && b1 - ry <= KP.y + KP.h) { lay(c, M, KEEP, 0, 0, KP.w, KP.h, KP.q, rx + KP.x, ry + KP.y, al); return true; }
    /* hanging in the air, whole: made anew every second frame, moved with the hand in between (its turn is a fraction of a degree a frame); as sharp, half the work */
    const hov = !still && KEEP && straight && !veil && t > V.asm + 0.06 && t < U.fall - 0.02, zf = hov ? V.fistAt(t).Tf[2] : 0;
    if (hov && !SL && KP.f === f && KP.k === k && t - KP.t < 0.021 && t > KP.t && KP.z != null) { const dy = Math.round((KP.z - zf) * CE * k); if (dy <= 0 || KP.y + ry > 0) { lay(c, M, KEEP, 0, 0, KP.w, KP.h, KP.q, rx + KP.x, ry + KP.y + dy, al); return true; } }
    const ru = V.runeAt(t), gl0 = V.glowAt(t), hang = t < U.impact; F8[0] = min(1.6, hang ? ru * 1.05 : ru + 0.10 * exp(-(t - U.impact))); F8[1] = hang ? min(1.4, ru) * 0.95 : 1.5 * exp(-(t - U.impact) * 3.2); F8[2] = V.dustAt(t); F8[3] = hang ? (t < U.hover ? 0.6 * ss(0.7, U.hover, t) : 0.6 + 3.9 * cl((t - U.hover) / (U.fall - U.hover - 0.05))) : 4.5; F8[4] = V.tier === 2 ? 1 : V.tier === 1 ? 0.35 : 0; F8[5] = V.wearAt(t); F8[6] = gl0 * 0.9;
    IT.g = FIST.mesh; /* v648 (the user: "You could lower the resolution of god hand aswell"): while it moves it is made at 0.8 of the canvas's sharpness, 0.65 when the phone is behind; standing in the floor at all of it */
    const rq = (typeof window !== 'undefined' && window.__EARTH_GHQ) || (!straight ? 1 : SL ? min(still ? 1 : 0.8, A.share()) : still ? 1 : EARTH_HD.late() ? 0.65 : 0.8), dw = a1 - a0, dh = b1 - b0; OPT.ss = OPT.fix || (rq < 1 ? 1.2 : 1.4); OPT.px = k * rq; OPT.t = t; OPT.after = null; OPT.slot = SL; OPT.shr = SL && rq < (still ? 1 : 0.8) ? rq / (still ? 1 : 0.8) : 1; if (SL) { const m = OPT.m || (OPT.m = {}); m.x = a0 - rx; m.y = b0 - ry; m.w = dw; m.h = dh; m.q = rq; m.k = k; m.t = t; m.z = still ? null : V.fistAt(t).Tf[2]; }
    if (veil) { const px = V.X.sx(me.x) * M.a + M.e - a0, py = (V.X.sy(me.y) - T * 0.45) * M.d + M.f - b0; VL[0] = px * rq; VL[1] = py * rq; VL[2] = T * 0.95 * dev * rq; holeMade(); OPT.after = veilOver; }
    const l = A.live(ITEMS, OPT); if (!l) return false;
    if (SL && l.none) return true; if (SL && l.m) { const m = l.m; lay(c, M, l.cv, l.sx, l.sy, m.w, m.h, m.q, rx + m.x, ry + m.y, al); return true; }
    if ((still || hov) && l.sw <= KEEP.width && l.sh <= KEEP.height) { const g = KEEP.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(l.cv, 0, 0, l.sw, l.sh, 0, 0, l.sw, l.sh); KP.f = f; KP.k = k; KP.t = t; KP.x = a0 - rx; KP.y = b0 - ry; KP.w = dw; KP.h = dh; KP.q = rq; KP.z = hov ? zf : null; }
    if (straight) lay(c, M, l.cv, 0, 0, dw, dh, rq, a0, b0, al); else A.blit(c, l, X0, Y0, T, al); return true; }
  /* one to one on the canvas's own pixels */
  function lay(c, M, cv, sx, sy, w, h, q, x, y, a) { const g = c.globalAlpha; c.globalAlpha = g * a; c.drawImage(cv, sx, sy, w * q, h * q, (x - M.e) / M.a, (y - M.f) / M.d, w / M.a, h / M.d); c.globalAlpha = g; }

  const DUSTL = '#D2BB98';
  function puffs(f, X, T, al, north, ty) { for (const q of f.dust) { if ((q.y < ty) !== north) continue; const u = q.t / q.life, x = X.sx(q.x), y = X.sy(q.y) - CE * T * q.z; if (q.streak) { const r = T * q.s; PEN.box('wake', x, y, r * 0.8, r * 4.2, 0.62 * min(1, u * 6) * (1 - u) * al, DUSTL, q.sd, u); } else { const r = T * q.s * (0.62 + 0.85 * u); PEN.box('dust', x, y + r * 0.25, r * 1.2, r * 0.92, min(1, u * 5) * (1 - u * u) * al * 0.82, DUSTL, q.sd * 3, 0.10 + u * 0.88, 0.9 * (q.warm || 0) * max(0, 1 - u * 2.4), 0.72, 0.8); } } }
  const RK = i => ST.rocks + i;
  function ent(c, f, V) {
    const t = f.t, X = V.X, T = X.Tz(), X0 = X.sx(V.tx), Y0 = X.sy(V.ty), al = alphaOf(f), U = V.TUNE, sc = V.RAD / RMAX, Sz = V.Sz; if (!fist()) return false;
    /* rubble that rises with the slabs, circling in */
    const g0 = c.globalAlpha; if (al < 1) c.globalAlpha = g0 * al; const rub = side => { if (t > 1.12 || t < 0.08) return; for (let i = 0; i < 18; i++) { const u = (t - 0.10 - 0.42 * hs(i, 21)) / (0.50 + 0.25 * hs(i, 22)); if (u <= 0 || u >= 1) continue; const a = hs(i, 23) * TAU + u * (2.2 + 1.6 * hs(i, 24)), r = lerp(1.1 + 1.5 * hs(i, 25), 0.30, u * u) * Sz / 2.9, y = sin(a) * r; if ((y > 0) !== side) continue; const z = Math.pow(u, 1.35) * (U.height + 0.5 * hs(i, 26)), s = (0.55 + 0.75 * hs(i, 27)) * (1 - 0.5 * u * u * u) * cl(u * 9); cell(c, P2, SF, RK((i % 3) * 8 + Math.floor(u * 14 + i) % 8), 0, X0 + cos(a) * r * T, Y0 + (y * SE - z * CE + 0.6 * CE * s) * T, T * s, 1, 1, 1); } };
    rub(false); if (!body(c, f, V, X0, Y0, T, al)) { c.globalAlpha = g0; return false; } if (al < 1) c.globalAlpha = g0 * al; rub(true);
    const p = t - U.impact; if (p > 0 && f.hitDone) drawPlates(c, X0, Y0, T, sc, p, U.life - t, true);
    for (const q of f.chips) { const e = 1 - ss(q.life * 0.72, q.life, q.t), s = q.s * 4.6 * (0.35 + 0.65 * e); if (e < 0.02) continue; const v = q.sd % 5 < 3 ? 0 : q.sd % 5 === 3 ? 1 : 2; cell(c, P2, SF, RK(v * 8 + ((Math.floor(q.rot * 1.9 + q.sd) % 8) + 8) % 8), 0, X.sx(q.x), X.sy(q.y) - CE * T * q.z + 0.6 * CE * T * s, T * s, 1, 1, cl(e * 3)); }
    c.globalAlpha = g0;
    /* over it: dust, the glints of the joints, the flash */
    if (t < U.impact) { const r = V.runeAt(t); if (r > 0.3 && t > U.hover) { const fp = V.fistAt(t), y = Y0 - CE * T * max(0, fp.Tf[2] - 0.52 * Sz); PEN.box('glow', X0, y, Sz * T * 0.50, Sz * T * 0.22, min(0.34, 0.24 * r) * al, AMBER, 0.8); } }
    for (const q of f.specks) { if (q.t < 0) continue; const u = q.t / q.life, k = sin(min(1, u * 1.6) * PI) * al, s = T * q.s; if (u < 0.63 && Math.floor(q.s * 1e4) % 5 < 3) PEN.box('star', X.sx(q.x), X.sy(q.y) - CE * T * q.z, s * 1.15, s * 1.15, k, GOLD, 4, 0.4 + q.s * 9, 1.4); }
    if (t < U.impact) for (let i = 0; i < f.hdL.length; i++) { const l = f.hdL[i], u = (t - l.ts) / 0.42; if (!l.p.rank || u <= 0.02 || u > 0.8 || i % 2) continue; const o = i * 8, B = S1.bones; if (B[o + 7] < 0.01) continue; const c0 = l.p.c; V2[0] = c0[0] * B[o + 7]; V2[1] = c0[1] * B[o + 7]; V2[2] = c0[2] * B[o + 7]; QP[0] = B[o]; QP[1] = B[o + 1]; QP[2] = B[o + 2]; QP[3] = B[o + 3]; qv(QP, V2, V2); const x = B[o + 4] + V2[0], y = B[o + 5] + V2[1], z = B[o + 6] + V2[2]; PEN.box('dust', X0 + x * T, Y0 + (y * SE - (z - 0.25) * CE) * T, T * 0.44, T * 0.62, 0.55 * (1 - u / 0.8) * al, DUST, i + 3, 0.25 + u * 0.6, 0, 0.8); }   /* earth streaming off it as it lifts */
    puffs(f, X, T, al, false, V.ty);
    if (t > U.fall && t < U.impact + 0.06) { const fp = V.fistAt(t), u = cl((t - U.fall) / (U.impact - U.fall)), yk = Y0 - CE * T * (fp.Tf[2] + 0.25 * Sz); for (let i = 0; i < 7; i++) { const h = hs(i, 41), x = X0 + (i / 6 - 0.5) * Sz * T * 1.02; PEN.box('wake', x, yk - T * (0.6 + 1.2 * h), T * (0.16 + 0.16 * h), T * (1.5 + 1.1 * hs(i, 42)), 0.60 * ss(0.10, 0.45, u) * al, DUSTL, i * 3.1 + f.seed % 13, t * 5 % 1); } }
    if (f.hitDone && !f.dead && p < 0.22) { const k = 1 - p / 0.22; PEN.box('glow', X0, Y0 - T * 0.2, V.RAD * T * 0.95, V.RAD * T * 0.55, 0.46 * k * k, GOLD, 0.7); if (p < 0.12) PEN.box('rays', X0, Y0 + T * 0.35, V.RAD * T * 0.95, V.RAD * T * 0.95, 0.60 * (1 - p / 0.12), GOLD, 0.1, f.seed % 9, 0.95); }
    /* the last dust over what crumbles */
    if (t > U.crumble + 0.25 && t < U.life) for (let i = 0; i < 9; i++) { const u = (t - U.crumble - 0.25 - i * 0.095) / 0.78; if (u <= 0 || u >= 1) continue; const a = i * 2.4 + f.seed, r = (i < 4 ? 0.26 : 0.46) * Sz; PEN.box('dust', X0 + cos(a) * r * T, Y0 + (sin(a) * r * SE - 0.18 - 0.35 * u) * T, T * (0.62 + 0.6 * u), T * (0.42 + 0.42 * u), 0.72 * cl(u * 5) * al, DUSTL, i * 5 + f.seed % 50, 0.12 + 0.88 * u, 0, 0.75, 0.8); }
    PEN.flush(c, t); return true; }

  EARTH_HD.skill('godshand', { range: 'earthgh', pens: [PEN], pics: E => [
      () => { fist(); A.sendMesh(FIST.mesh); holeMade(); return null; }, () => { sheets(); return null; },
      () => (P2 = E.pic('earthgh:floor', q => SF.items(0), { h: 1, q: 1, shadow: 0 })),
      () => (P1 = E.pic('earthgh:plates', (q, ph, k) => SH.items(k), { h: 1, q: 1, frames: 2, shadow: 0 })),
      () => { const k = E.px; KEEP = document.createElement('canvas'); KEEP.width = min(620, Math.ceil(5.05 * k)); KEEP.height = min(860, Math.ceil(7.0 * k)); KP.f = null; return null; }], free() { P1 = P2 = null; if (KEEP) KEEP.width = KEEP.height = 1; KEEP = KP.f = null; if (FIST) A.freeMesh(FIST.mesh); } });
  return { under, ent, fist, makeSheets: sheets, keep: () => (KEEP ? KEEP.width + 'x' + KEEP.height : 0) + ' ' + KP.w + 'x' + KP.h, pose, plan, S1, OPT, bodyOnly(c, f) { const V = f.hdV; body(c, f, V, V.X.sx(V.tx), V.X.sy(V.ty), V.X.Tz(), 1); }, RING, CRACKS, SH, SF, ST, get pics() { return [P1, P2]; }, PEN, cell };
})();
if (typeof self !== 'undefined') self.EARTH_HD_GH = EARTH_HD_GH;
