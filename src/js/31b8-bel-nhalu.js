/* ---------- the Drowned Belfry's two sea bosses on the forest's art kit (vNEXT HD, `belboss2`): what both share, then NHALU ----------
   Only what is SEEN: the rules, the hit circles, the weak points' places and every timing are 20t4's (Nhalu) and 20t5's (Uldroth) and are not touched.
   Both creatures are skinned meshes on AF_B2 (30g5a: the rig kit of the forest's far-ranging bosses: pieces, bones, springs, one live picture a frame).
   BEL_B2 below holds what a sea beast is made of: fins (rays, a torn clear web, a fringe), barnacles, needle teeth, ropes of weed that lag behind, a body half under
   water, and the materials of both (515-549). window.__HD = 0, no WebGL2 or a software rasteriser: the old pictures, whole. ---------- */
const BEL_B2 = (() => {
  if (typeof AF_B2 === 'undefined' || typeof AF_ART === 'undefined') return null;
  const { sin, cos, max, min, pow, abs, sqrt, hypot, PI, TAU, GY, cl, lerp, ss, hash, add, sub, mul, dot, cross, nrm, mix, floor } = AF_B2;
  const M = { SKIN: 515, WEB: 516, RAY: 517, SLIT: 518, LAMP: 519, EYE: 520, TOOTH: 521, MOUTH: 522, BARN: 523, WEED: 524, EEL: 530, VEIL: 531, BRASS: 532, GLASS: 533, FLAME: 534, IRIS: 535, WATER: 525 };

  /* ================= shapes ================= */
  /* a fin about its own root: a fan of rays, u 0 at the root .. 1 at the edge, v across it. o: { L its length, sp its spread (radians), n spans between rays, ch the root's
     width, sd a seed, prof(v) 0..1 how long there, cut how deep the scallops, brk rays snapped, curl, rip, lean (the whole fan turned), put(along, across, lift) -> the point } */
  const fan = o => { const n = o.n, len = [], bad = [], pr = o.prof || (v => 0.62 + 0.38 * sin(PI * (0.1 + 0.8 * v)));
    for (let k = 0; k <= n; k++) { bad.push(o.brk && k > 0 && k < n && hash(o.sd * 3.1 + k * 7) < o.brk); len.push(pr(k / n) * (0.93 + 0.14 * hash(o.sd + k * 3)) * (bad[k] ? 0.62 + 0.12 * hash(o.sd * 5 + k) : 1)); }
    const at = (u, v, past) => { const x = v * n, k = min(n - 1, floor(x)), e = x - k, cut = (o.cut == null ? 0.2 : o.cut) * (0.7 + 0.7 * hash(o.sd * 9 + k)) * pow(sin(PI * e), 0.7) * ss(0.35, 1, u), l = o.L * lerp(len[k], len[k + 1], e) * (1 - cut) * u * (past || 1), th = (v - 0.5) * o.sp + (o.lean || 0) + (o.sweep || 0) * u * u * (v - 0.5);
      return o.put(l * cos(th), (v - 0.5) * o.ch * (1 - u * u * 0.6) + l * sin(th), (o.rip || 0) * sin(x * PI) * u * o.L + (o.curl || 0) * u * u * o.L); };
    return { at, n, bad, len, o }; };
  /* its rays (solid, into the shadow and the ink) and its web (clear: an item of its own) */
  const rays = (G, f, r, m) => { for (let k = 0; k <= f.n; k++) { const P = [], K = G.n(7), end = f.bad[k] ? 0.97 : 1.05 + 0.05 * hash(k + f.o.sd); for (let i = 0; i <= K; i++) P.push(f.at(i / K, k / f.n, i === K ? end : 1)); const rr = r * (k === 0 || k === f.n ? 1.25 : 1); G.wire(P, u => rr * pow(1 - u, f.bad[k] ? 0.35 : 0.75) + r * 0.10, m == null ? M.RAY : m, 4, { up: [0.1, 0.2, 0.97] }); } };
  const web = (G, f, o) => G.sheet((u, v) => f.at(max(u, 0.02), v), G.n(o && o.nu || 8), f.n * max(2, G.n(3)), o && o.m || M.WEB, { e: (u, v) => v * f.n + f.o.sd * 16, a: u => u, x: (u, v) => abs(v * 2 - 1), out: [0.3, 0.4, 0.8] });
  /* a turned thing about an axis: p its foot, d where it grows; R the profile [[along, radius], ..] */
  const turned = (G, p, d, R, m, k, o) => { const D = nrm(d); let X = cross(abs(D[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], D); X = nrm(X); const Y = cross(D, X), N = R.length - 1, wob = o && o.wob || 0, sd = o && o.sd || 0; G.sheet((u, v) => { const i = Math.round(u * N), a = v * TAU, r = R[i][1] * (1 + wob * sin(a * 3 + sd) + wob * 0.6 * sin(a * 5 + sd * 2)); return add(add(p, mul(D, R[i][0])), add(mul(X, cos(a) * r), mul(Y, sin(a) * r))); }, N, k, m, { cv: true, flip: o && o.flip, e: (u, v) => v, a: u => u }); };
  /* a cluster of barnacles on a skin: at(i, r) -> [point, normal] */
  const barnacles = (G, n, sd, r, at) => { for (let i = 0; i < n; i++) { const q = at(i, hash(sd + i * 3.7), hash(sd * 2 + i * 5.3)), s = r * (0.55 + 0.75 * hash(sd * 3 + i)), t = [hash(i + sd) - 0.5, hash(i * 2 + sd) - 0.5, hash(i * 3 + sd) - 0.5]; turned(G, add(q[0], mul(q[1], -s * 0.35)), add(q[1], mul(t, 0.5)), [[0, s * 1.05], [s * 0.45, s * 0.86], [s * 0.95, s * 0.56], [s * 1.12, s * 0.46], [s * 1.02, s * 0.34], [s * 0.55, s * 0.18], [s * 0.5, 0.001]], M.BARN, G.n(8), { wob: 0.09, sd: i }); } };
  /* a needle tooth: from p along d, l long, bowed toward b */
  const tooth = (G, p, d, l, r, b) => G.horn([p, add(p, add(mul(d, l * 0.35), mul(b, l * 0.10))), add(p, add(mul(d, l * 0.72), mul(b, l * 0.10))), add(p, add(mul(d, l), mul(b, -l * 0.12)))], r, M.TOOTH, 5, 5, { pw: 0.75 });
  /* a strand of weed of n bones (its bind: along -x from its own origin, seg long each): a stem and leaves to both sides, frilled */
  const strand = (G, B, n, seg, w, sd, m) => { const L = n * seg, on = p => { const f = cl(-p[0] / seg, 0, n - 1.001), i = floor(f); return [B + i, B + min(n - 1, i + 1), f - i]; }; G.on(on, () => {
      G.sheet((u, v) => { const s = v * 2 - 1, h = w * 0.62 * (0.35 + 0.65 * pow(sin(PI * (0.10 + 0.82 * u)), 0.7)) * (1 + 0.35 * sin(u * 31 + sd + s * 2) * abs(s)); return [-L * u, s * h, 0.45 * h * sin(u * 21 + sd * 2 + s * 1.6) * abs(s) + 0.03 * sin(u * 9 + sd)]; }, G.n(18), 2, m || M.WEED, { a: u => u * L + sd, x: (u, v) => abs(v * 2 - 1), out: [0, 0, 1] });
      for (let i = 0; i < 9; i++) { const u = 0.07 + 0.098 * i + 0.03 * hash(sd + i), g = i % 2 ? 1 : -1, q = 0.75 + 0.5 * hash(sd * 3 + i); G.blade([-L * u, 0.2 * w * g, 0], [-0.9, (0.45 + 0.4 * hash(i + sd * 2)) * g, 0.10], [0, 0, 1], w * 3.6 * q * (1 - 0.4 * u), w * 0.36, m || M.WEED, { nu: 5, nv: 1, bend: -0.10 * w * 3, wave: 0.22 * w, side: 0.5 * w * g, a: q => q + sd + i }); } }); };

  /* ================= ropes ================= */
  /* a rope that lags: n joints from root (the model's space), each drawn to where it would rest (dir(i, v) -> the direction of its link) with a stiffness that falls along it.
     Kept in the world, so it streams behind what moves. bones b .. b + n - 1 are laid along it */
  const T3 = [0, 0, 0], D3 = [0, 0, 0];
  function rope(S, s, dt, F, snap, key, b, n, seg, root, dir, o) { o = o || {}; const X0 = S.x, Y0 = S.y / GY; let W = s[key]; const fresh = !W || snap; if (!W) W = s[key] = new Float64Array(n * 6 + 6); let tx = root[0] + X0, ty = root[1] + Y0, tz = root[2]; const k0 = o.k0 || 90, k1 = o.k1 || 14, z = o.z || 0.55, lo = o.lo == null ? 0.05 : o.lo;
    for (let i = 0; i <= n; i++) { const q = i * 6; if (i) { dir(i - 1, (i - 1) / max(1, n - 1), D3); const l = hypot(D3[0], D3[1], D3[2]) || 1; tx += D3[0] / l * seg; ty += D3[1] / l * seg; tz = max(lo, tz + D3[2] / l * seg); }
      if (fresh) { W[q] = tx; W[q + 1] = ty; W[q + 2] = tz; W[q + 3] = W[q + 4] = W[q + 5] = 0; continue; } if (!i) { W[0] = tx; W[1] = ty; W[2] = tz; continue; }
      const kf = lerp(k0, k1, i / n), m = max(1, Math.ceil(dt / 0.02)), h = dt / m; T3[0] = tx; T3[1] = ty; T3[2] = tz; for (let e = 0; e < m; e++) for (let c = 0; c < 3; c++) { W[q + 3 + c] += (kf * (T3[c] - W[q + c]) - 2 * sqrt(kf) * z * W[q + 3 + c]) * h; W[q + c] += W[q + 3 + c] * h; } }
    for (let i = 1; i <= n; i++) { const q = i * 6, p = q - 6, dx = W[q] - W[p], dy = W[q + 1] - W[p + 1], dz = W[q + 2] - W[p + 2], l = hypot(dx, dy, dz) || 1, m = seg / l; W[q] = W[p] + dx * m; W[q + 1] = W[p + 1] + dy * m; W[q + 2] = max(lo, W[p + 2] + dz * m); }
    for (let i = 0; i < n; i++) { const q = i * 6, e = q + 6; F.aim(b + i, W[q] - W[e], W[q + 1] - W[e + 1], W[q + 2] - W[e + 2], o.up ? o.up[0] : 0, o.up ? o.up[1] : 0, o.up ? o.up[2] : 1); F.at(b + i, W[q] - X0, W[q + 1] - Y0, W[q + 2]); F.sc[b + i] = o.s || 1; } return W; }

  /* ================= what the surfaces are =================
     f0 = (the light within 0..2, health lost 0..1 and, in its whole part, how dead 0..31, the lure's / lantern's light, a blow's flash), f1 = (the water's height over his ground, or -9; where the lamp hangs x, y, z) */
  /* under the water he fades into its green; a line of foam where it cuts him */
  const SEA = `if(s.f1.x>-8.){float wz=s.w.z-s.f1.x,wn=vn(s.w.xy*3.1+s.t*.7)*.12;if(wz<wn){float k=sat((wn-wz)*.95);s.a=mix(s.a*vec3(.45,.75,.78),vec3(.02,.10,.12),k);s.em*=1.-.65*k;s.ro=.5;s.ri=0.;s.al*=.86*pow(1.-k,1.5);}float fl=(1.-sm(.0,.075,abs(wz-wn*.8-.02)));s.a=mix(s.a,vec3(.80,.95,.93),fl);s.em+=vec3(.30,.42,.40)*fl;}`;
  /* the lamp near him: its light on what is close and faces it */
  const LIT = `vec3 lv=s.f1.yzw-s.w;float ll=length(lv);s.em+=s.a*vec3(.40,1.15,1.05)*s.f0.z*sat(dot(s.n,lv/max(ll,.01))*.7+.35)*1.9/(1.+ll*ll*1.6);`;
  const HD0 = `float hurt=fract(s.f0.y)/.99,dead=floor(s.f0.y)/31.;`;
  const TQ = 'vec3(.12,.80,.72)', FL = `s.em+=s.f0.w*vec3(.42,.5,.5);`;
  const mat = AF_ART.mat;
  mat(M.SKIN, { n: "the Herald's hide: slate green, wet, blotched, pale grooves under the throat; .1 the head, .2 the jaw, .3 limbs and hands",
    g: `${HD0}float k=fract(s.id),v=s.q.y,nv=sat(dot(s.n,s.v));vec3 p=s.p;float A=fb(p*1.15+3.),B=fb(p*3.1+A*2.),C=vn(p*11.),D=vn(p*31.)*fine(s,20.);
      float bel=sm(.56,.78,v+(B-.5)*.22);
      vec3 c=ramp(lin(vec3(.055,.135,.140)),lin(vec3(.150,.295,.265)),lin(vec3(.36,.53,.44)),sat(B*1.35-.20+(A-.5)*.6));
      /* rosettes: dark spots ringed pale, larger along the back */
      vec3 q=cel(vec2(p.x*1.5+p.z*1.1,p.y*1.7-p.z*.35)*1.5+A*1.1);float sr=.45+.75*q.z,d0=sqrt(q.x)+(C-.5)*.10,sp=1.-sm(.20*sr,.27*sr,d0),rg1=(1.-sm(.30*sr,.44*sr,d0))*(1.-sp);float on=step(.18,q.z)*(1.-bel)*sm(.30,.52,A+(q.z-.5)*.3);c=hue(c,.86);c=mix(c,lin(vec3(.03,.075,.085)),sp*.80*on);c=mix(c,lin(vec3(.46,.64,.53)),rg1*.42*on);
      /* the pale underside, in long grooves that open when the throat fills */
      float gr=abs(fract(s.q.y*9.+.5)-.5)*2.,gv=k<.25?bel:bel*.3;vec3 b=mix(lin(vec3(.42,.47,.45)),lin(vec3(.74,.76,.70)),sm(.2,.8,B));b=mix(b,b*vec3(1.05,.86,.86),sm(.45,.8,A)*.5);c=mix(c,b*(.72+.36*C),bel);c*=mix(1.,.40,(1.-sm(.05,.42,gr))*gv);
      /* old wounds: pale crossed scars; new ones that show the light within */
      float sc=(1.-sm(.006,.022,abs(vn(p*1.7+11.)-.52)))*sm(.58,.66,vn(p*.9+5.));c=mix(c,lin(vec3(.60,.68,.62)),sc*(k>.25?.0:.42));
      float hk=sm(.28,.40,hurt)*.5+sm(.60,.72,hurt)*.5,wq=abs(fb(p*1.7+20.)-.5),wm=sm(.60-.22*hk,.72-.22*hk,vn(p*1.1+31.))*step(.01,hk),ck=(1.-sm(.012,.045,wq))*wm,cc=(1.-sm(.004,.013,wq))*wm;
      float h=B*.055+C*.012+D*.0035-sp*on*.012+gr*gv*.028-ck*.03;s.n=bmp(s,h);s.oc=mix(.62,1.,sm(.25,.6,B))*(1.-.4*(1.-gr)*gv);
      vec3 ir=.5+.5*cos(6.283*(nv*1.1+A*1.2+vec3(.05,.38,.62)));c+=ir*vec3(.02,.055,.06)*pow(1.-nv,1.3)*(1.-.5*bel);
      s.a=mix(c,lin(vec3(.03,.05,.06)),ck*.9);float wet=sm(.35,.7,vn(vec3(p.xy*2.,p.z*.7-s.t*.25))*.6+C*.4);s.ro=mix(.44,.13,wet)+.3*ck;s.ri=1.35-.75*bel;s.sh=.10;s.tr=.10*bel;
      /* the light of the throat through the skin near it, and in the wounds */
      vec3 tc=k<.05?vec3(1.02,0.,3.22):k<.15?vec3(.30,0.,-.60):vec3(.25,0.,-.45);float td=length((p-tc)*(k<.05?vec3(1.,.85,.9):vec3(.8,.75,1.)));float g=k<.25?s.f0.x*exp(-td*td*(k<.05?1.35:1.1)):0.;
      s.em=${TQ}*(g*(.16+.42*bel)*(.65+.35*gr)+cc*(.45+.6*s.f0.x)*(1.-dead*.9));s.a*=1.-.35*dead;${LIT}${FL}${SEA}` });
  mat(M.WEB, { n: "a fin's web: clear, wet, teal at the root, violet and rose at its torn edge, light in its veins", v: `float a=uTm*2.1+P.z*1.6+P.x*1.9+P.y*1.3,am=.045*x.y*x.y;P.x+=am*sin(a);P.z+=am*.6*cos(a*1.3+1.);`,
    g: `${HD0}float u=sat(s.x.y),r=fract(s.q.y),m=min(r,1.-r),nv=sat(abs(dot(s.n,s.v))),w=vn(vec2(s.q.y*1.7,u*3.)),id=floor(s.q.y);
      float br=u*7.+abs(r-.5)*3.+w*1.5,vv=abs(fract(br)-.5)*2.,vein=(1.-sm(.0,.16,1.-vv))*fine(s,8.)*sm(.05,.25,u),ray=1.-sm(.02,.12,m);
      vec3 c=ramp(lin(vec3(.05,.26,.28)),lin(vec3(.13,.55,.52)),lin(vec3(.55,.52,.74)),sat(u*1.12+(w-.5)*.35));c=mix(c,lin(vec3(.92,.70,.76)),sm(.84,1.,u+(w-.5)*.2)*.7);
      vec3 ir=.5+.5*cos(6.283*(nv*.8+u*.7+w*.6+vec3(.0,.36,.66)));c*=.72+.45*ir;c=mix(c,c*.45,ray*.6);c*=mix(.72,1.12,sm(.0,.45,m));s.a=c;s.n=bmp(s,sin(r*3.1416)*.03*u+vein*.006);
      s.ro=.16;s.tr=.85;s.ri=1.5;s.al=mix(.90,.60,sm(.05,.9,u))+.25*vein+.2*ray;float pu=pow(.5+.5*sin(u*5.-s.t*2.1+id*.9),6.);
      s.em=c*(.10+.10*u)+${TQ}*(vein*(.10+.42*s.f0.x*(.35+.65*pu))+pow(1.-u,3.)*.30*s.f0.x)*(1.-.92*dead);
      float hk=sm(.3,.4,hurt)*.5+sm(.62,.72,hurt)*.5,tn=vn(vec2(s.q.y*2.7,u*4.6)+3.);if(tn>.86-.13*hk&&u>.45-.2*hk&&m>.07)s.al=0.;if(vn(vec2(s.q.y*11.,u*2.5))>1.78-u&&m>.05)s.al=0.;s.al=min(s.al,1.);s.a*=1.-.4*dead;${LIT}${FL}${SEA}` });
  mat(M.RAY, { n: 'the rays: dark horn, pale and clear at the tip', g: `${HD0}float g=vn(vec2(s.q.x*14.,s.q.y*4.)),u=s.x.y;s.a=mix(lin(vec3(.13,.30,.31)),lin(vec3(.70,.76,.72)),sm(.2,1.,u+.2*(g-.5)));s.a*=.75+.4*g;s.ro=.30;s.tr=.3;s.ri=1.2;s.em=s.a*.05;${LIT}${FL}${SEA}` });
  mat(M.SLIT, { n: 'the light in the throat', g: `float nv=sat(dot(s.n,s.v)),f=fb(s.p*5.+vec3(0.,0.,s.t*.7)),g=s.f0.x;s.a=vec3(.01,.05,.05);s.em=mix(${TQ}*.9,vec3(.82,1.,.95),sat(pow(nv,2.)*(.25+.75*g)*(.5+.8*f)))*g*(.55+.9*f);s.em+=vec3(.004,.02,.02);s.ro=.2;s.ri=0.;${SEA}` });
  mat(M.LAMP, { n: 'the lure: a clear bell of flesh, a hot heart; .1 the small lights along him', g: `${HD0}float k=fract(s.id),nv=sat(dot(s.n,s.v)),L=s.f0.z;if(k<.05){float f=fb(s.p*6.+s.v*.7+vec3(0.,0.,s.t*.5)),rb=.5+.5*sin(s.q.y*44.);vec3 co=mix(${TQ},vec3(.86,1.,.95),pow(nv,2.2)*sat(.35+.8*L));s.a=lin(vec3(.25,.65,.60));s.ro=.06;s.tr=.6;s.em=co*(.10+1.35*L*(.35+.65*pow(nv,1.5))*(.65+.5*f))+vec3(.5,.9,.85)*pow(1.-nv,3.)*(.15+.5*L);s.ri=1.4;s.al=1.;}
      else{float ph=.5+.5*sin(s.t*1.7-(s.p.x+s.p.z*.6)*1.9);float g=(.18+.82*ph*ph*ph)*(1.-dead);s.a=lin(vec3(.10,.30,.30));s.em=mix(${TQ},vec3(.7,1.,.95),pow(nv,2.)*.7)*g*(.35+.75*s.f0.x);s.ro=.1;s.ri=.8;}${SEA}` });
  mat(M.EYE, { n: "the Herald's eye: dark glass over a gold-green iris; uv.x the lid's shade", g: `${HD0}vec3 e=normalize(s.p-vec3(.72,.80*sign(s.p.y),.42)),ax=normalize(vec3(.62,.52*sign(s.p.y),.60));ax=normalize(ax);float c0=dot(e,ax);vec3 sd=normalize(cross(vec3(0.,0.,1.),ax)),up=cross(ax,sd);vec2 q=vec2(dot(e,sd),dot(e,up));float r=length(q),a=atan(q.y,q.x);
      float n1=vn(vec2(a*7.,r*6.)),n2=vn(vec2(a*21.,r*3.));vec3 ir=ramp(lin(vec3(.98,.88,.50)),lin(vec3(.36,.72,.56)),lin(vec3(.02,.20,.24)),sat(r*1.55-.10+.3*(n1-.5)));ir*=.65+.6*n2;float pu=1.-sm(.10,.15,length(q*vec2(.42,1.35)));s.a=mix(ir,vec3(.004,.010,.012),max(pu,sm(.70,.86,r)));if(c0<0.)s.a=vec3(.01,.02,.02);
      float al=1.-.93*dead;s.ro=.04;s.em=s.a*(.75+.5*s.f0.x)*al+vec3(1.)*(1.-sm(.05,.13,length(q-vec2(-.24,.34))))*(.4+.6*al);s.ri=.25;${FL}${SEA}` });
  mat(M.TOOTH, { n: 'needle teeth and claws: clear horn, brown at the gum', g: `${HD0}float u=s.x.y,g=vn(vec2(s.q.x*22.,s.q.y*5.));s.a=ramp(lin(vec3(.30,.23,.16)),lin(vec3(.80,.76,.60)),lin(vec3(.93,.97,.90)),sat(u*1.3+.2*(g-.5)));s.ro=.12;s.tr=.55;s.ri=1.3;s.em=s.a*(.07+.06*s.f0.x);${LIT}${FL}${SEA}` });
  mat(M.MOUTH, { n: 'the mouth: wet flesh, folds, the throat behind it alight', g: `${HD0}float a=fb(s.p*5.),b=sin(s.q.x*34.+a*5.)*.5+.5;s.a=ramp(lin(vec3(.13,.03,.08)),lin(vec3(.42,.13,.20)),lin(vec3(.74,.38,.42)),sat(a*.9+b*.22));s.n=bmp(s,b*.014+a*.03);s.ro=.14;s.tr=.25;s.ri=.5;float d=length(s.p-vec3(.12,0.,-.12));s.em=${TQ}*s.f0.x*exp(-d*d*.75)*(.8+.8*b);${FL}${SEA}` });
  mat(M.BARN, { n: 'barnacles: bone grey cones, ribbed, dark mouths', g: `float u=s.x.y,rb=.5+.5*sin(s.q.y*56.5),n=vn(s.p*9.);s.a=mix(lin(vec3(.36,.38,.34)),lin(vec3(.78,.76,.66)),sat(rb*.6+n*.5));s.a=mix(s.a,lin(vec3(.40,.52,.46)),sm(.5,.8,n)*.4);s.a*=mix(1.,.10,sm(.62,.86,u));s.n=bmp(s,rb*.012);s.ro=.75;s.oc=mix(.5,1.,sm(0.,.35,u));${LIT}${FL}${SEA}` });
  mat(M.WEED, { n: 'sea weed: a ribbon with a rib, olive to amber, clear at its frill', g: `float v=s.x.x,n=vn(vec2(s.q.x*7.,v*3.)),sp=sm(.62,.7,vn(vec2(s.q.x*19.,v*7.)+4.));s.a=ramp(lin(vec3(.05,.085,.055)),lin(vec3(.17,.21,.10)),lin(vec3(.44,.38,.17)),sat(v*.75+n*.45-.1));s.a=mix(s.a,lin(vec3(.46,.42,.20)),(1.-sm(.05,.14,v))*.4);s.a*=1.-.35*sp;s.tr=.65;s.ro=.2;s.ri=1.1;s.em=s.a*.05;s.n=bmp(s,n*.015);${LIT}${FL}${SEA}` });

  mat(M.WATER, { n: 'the sea thrown about: glassy teal, white where it breaks; .1 a rushing sheet seen from above (uv 0..1, seamless along u)', g: `float k=fract(s.id),nv=sat(abs(dot(s.n,s.v)));
      if(k>.05){float u=s.q.x*6.2832,v=s.q.y;vec3 p=vec3(cos(u)*.62,sin(u)*.62,v*2.4),st=vec3(p.xy*.9,v*11.);float a=fb(p*2.1),b=fb(st+a*1.4),l=rg(vec2(b*1.6+cos(u)*.8,v*9.+sin(u)*.9+a*2.)),e=min(v,1.-v)*2.;
        float edge=sm(.0,.30,e+(vn(vec3(p.xy*4.5,v*5.))-.5)*.34),foam=sm(.66,.92,l*.55+b*.62)*.9+sm(.70,.82,vn(p*17.))*sm(.4,.7,b)*.5;foam=sat(foam+sm(.42,.12,e+(b-.5)*.6)*.65);
        s.a=mix(mix(lin(vec3(.035,.20,.26)),lin(vec3(.10,.46,.50)),sm(.3,.7,b)),lin(vec3(.86,.98,.96)),foam);s.n=bmp(s,b*.05+foam*.02);s.ro=mix(.08,.6,foam);s.em=s.a*mix(.10,.22,foam);s.al=edge*mix(.80,.96,foam);s.oc=1.;}
      else{float h=s.x.y,e=s.x.x,n=fb(s.p*3.7+1.),f=fb(vec3(s.p.xy*6.5,s.p.z*3.)),foam=sat(sm(.52,.95,h+.55*(n-.45))+sm(.60,.72,f)*.55*sm(.1,.6,h)+s.x.z);vec3 c=mix(lin(vec3(.03,.19,.25)),lin(vec3(.13,.58,.60)),sm(.0,.85,h*.8+n*.35));s.a=mix(c,lin(vec3(.88,.98,.97)),foam);s.n=bmp(s,n*.07+f*.02);s.ro=mix(.07,.7,foam);s.tr=.5;s.em=s.a*mix(.13,.20,foam)+vec3(.12,.34,.33)*pow(1.-nv,2.)*(1.-foam);s.ri=1.4;s.al=mix(.86,.97,foam)*sm(1.,.80,e);}` });

  /* ================= water, on the canvas: a few baked pieces laid many times, everything told by the clock =================
     sheet: rushing water from above, seamless along its flow; crest: a piece of a breaker, painted in sixteen directions (four frames, a loop) */
  const LOW = AF_B2.low, own = 'hd:b2', P1 = (q, f) => AF_B2.part(q, f).g;
  const CREST = [[-1.35, 0.0], [-0.95, 0.22], [-0.55, 0.66], [-0.20, 1.12], [0.12, 1.38], [0.42, 1.36], [0.62, 1.12], [0.64, 0.92], [0.50, 1.02], [0.33, 0.98], [0.26, 0.62], [0.30, 0.28], [0.46, 0.0]], ND = 16;
  const PIECE = {
    sheet: () => AF_ART.bake(own + 'sheet', q => P1(1, G => G.sheet((u, v) => [u * 4, (v - 0.5) * 2.4, 0], 2, 2, M.WATER + 0.1, { out: [0, 0, 1], e: (u, v) => v })), { px: LOW() ? 40 : 72, pitch: 90, shadow: 0, ink: 0, keep: 1, h: 3 }),
    crest: k => AF_ART.bake(own + 'crest' + k, (q, ph) => P1(q, G => { const C = CREST, w = ph * TAU;
      G.on(0, () => G.sheet((u, v) => { const x = u * (C.length - 1), i = min(C.length - 2, floor(x)), e = x - i, y = (v * 2 - 1), k = (0.84 + 0.16 * sin(y * 2.6 + w) + 0.07 * sin(y * 6.3 - w * 2)) * (1 - 0.22 * pow(abs(y), 3)), dx = 0.13 * sin(y * 2.1 + w + 1) + 0.05 * sin(y * 7 + w * 2); return [lerp(C[i][0], C[i + 1][0], e) + dx * lerp(C[i][1], C[i + 1][1], e), y * 0.98, lerp(C[i][1], C[i + 1][1], e) * k]; }, 24, 18, M.WATER, { out: () => [-0.3, 0, 1], e: (u, v) => 0, x: (u, v) => max(pow(abs(v * 2 - 1), 2.2), 1 - ss(0, 0.16, u) * 0.999), l: u => (u < 0.5 ? ss(0.12, 0.44, u) : 0.72 - 0.62 * ss(0.62, 0.9, u)) }));
      G.on(0, () => { for (let i = 0; i < 36; i++) { const y = hash(i * 1.7) * 1.7 - 0.85, h = (0.84 + 0.16 * sin(y * 2.6 + w)) * (1 - 0.22 * pow(abs(y), 3)), o = (hash(i * 5.1) + ph * (1 + floor(hash(i) * 2))) % 1, r = (0.030 + 0.050 * hash(i * 3)) * (1 - 0.5 * y * y) * (1 - 0.5 * o); G.ell([0.46 + 0.13 * sin(y * 2.1 + w + 1) + 0.34 * o, y, (1.34 + 0.10 * sin(o * 9) - 1.15 * o * o) * h], [r * 1.2, r * 1.5, r], M.WATER, 6, 4, 0); }
        G.sheet((u, v) => { const y = v * 1.9 - 0.95, k = 0.5 + 0.5 * sin(y * 9 + w) * sin(y * 4 - w); return [0.34 + u * (0.42 + 0.25 * k) + 0.1 * sin(y * 5 + w), y, 0.16 * sin(PI * u) * (0.6 + 0.8 * k) + 0.02]; }, 5, 22, M.WATER, { out: [0, 0, 1], x: (u, v) => max(pow(abs(v * 2 - 1), 2.2), pow(u, 3)), l: () => 0.95 }); }, 1); }), { h: 1.6, frames: 4, angle: k * 360 / ND, shadow: 0, ink: 0, stay: 1 }),
  };
  const PICS = {}; let PGEN = -1; const piece = (n, k) => { if (PGEN !== AF_ART.gen) { PGEN = AF_ART.gen; for (const k in PICS) delete PICS[k]; } const q = k == null ? n : CR[k]; return PICS[q] && AF_ART.has(own + q) ? PICS[q] : (PICS[q] = PIECE[n](k)); }, CR = Array.from({ length: ND }, (_, k) => 'crest' + k);
  const NOW = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  /* the sheet laid along a path: P = [[x, y, half width], ..] in canvas px, T a tile, sc how far it has run (tiles), al(i / n) its strength */
  function flow(c, P, T, sc, al, wide) { const p = piece('sheet'), r = p.ready && p.fr[0]; if (!r) return; p.at = NOW(); const x0 = r.x + 2, W = r.w - 4, H = r.h, k = W / 3.94, m = c.getTransform(), a0 = c.globalAlpha; let acc = 0; const n = P.length - 1;
    for (let i = 0; i < n; i++) { const A = P[i], B = P[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], l = hypot(dx, dy); if (l < 0.5) continue; const a = al(i / n) * a0; acc += l / T; if (a < 0.01) continue; const w = (A[2] + B[2]) / 2 * (wide || 1), co = dx / l, si = dy / l; c.setTransform(m.a * co, m.d * si, -m.a * si, m.d * co, m.a * A[0] + m.e, m.d * A[1] + m.f); c.globalAlpha = min(1, a);
      const s0 = ((((acc - l / T) - sc) * k) % W + W) % W, sw = max(1, l / T * k), ov = 0.8; if (s0 + sw <= W) c.drawImage(r.cv, x0 + s0, r.y, sw, H, 0, -w, l + ov, w * 2); else { const f = (W - s0) / sw; c.drawImage(r.cv, x0 + s0, r.y, max(0.5, W - s0), H, 0, -w, l * f + ov, w * 2); c.drawImage(r.cv, x0, r.y, sw * (1 - f), H, l * f, -w, l * (1 - f) + ov, w * 2); } }
    c.setTransform(m); c.globalAlpha = a0; }
  /* a piece of a breaker (two tiles wide, one and a half high at s 1) rolling along the canvas angle a: one of the sixteen ways it is painted */
  const roller = (c, x, y, T, t, s, al, a) => AF_ART.draw(c, piece('crest', ((Math.round(a / TAU * ND) % ND) + ND) % ND), x, y, T * s, floor(t * 9), al);
  /* drops flung from a point (u 0..1 of their flight): n of them, reach R and height Z in tiles */
  let DROP = null; const dropPic = () => { if (DROP) return DROP; DROP = document.createElement('canvas'); DROP.width = 16; DROP.height = 24; const g = DROP.getContext('2d'); const q = g.createLinearGradient(0, 0, 16, 24); q.addColorStop(0, '#FFFFFF'); q.addColorStop(0.45, '#BDEFEA'); q.addColorStop(1, '#2C8C98'); g.fillStyle = q; g.beginPath(); g.moveTo(8, 1); g.bezierCurveTo(15, 11, 15, 23, 8, 23); g.bezierCurveTo(1, 23, 1, 11, 8, 1); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(6, 15, 1.7, 3.6, 0.2, 0, TAU); g.fill(); return DROP; };
  function drops(c, x, y, T, u, n, R, Z, sd, sz, z0) { if (u <= 0 || u >= 1) return; const D = dropPic(), a0 = c.globalAlpha; if (LOW()) n = Math.ceil(n * 0.4); for (let i = 0; i < n; i++) { const a = hash(i * 3.1 + sd) * TAU, r = R * (0.25 + 0.75 * hash(i * 5.3 + sd)) * u, h = Z * (0.5 + 0.7 * hash(i * 7.7 + sd)), z = (z0 || 0) * (1 - u) + 4 * h * u * (1 - u), s = (sz || 0.16) * (0.6 + 0.8 * hash(i * 9 + sd)) * T; c.globalAlpha = a0 * min(1, (1 - u) * 3); c.drawImage(D, x + cos(a) * r * T - s * 0.33, y + sin(a) * r * GY * T - z * AF_B2.ZK * T - s, s * 0.66, s); } c.globalAlpha = a0; }
  /* a ring of breakers r tiles round a point, sq as flat, from the far side to the near one; half: 0 its far half (behind what stands there), 1 the near one, 2 both */
  const RING = {}, ringOf = n => RING[n] || (RING[n] = Array.from({ length: n }, (_, i) => (i + 0.5) / n * TAU).sort((p, q) => sin(p) - sin(q)));
  function ring(c, x, y, T, t, r, s, al, n, half, sq) { if (al < 0.02 || r <= 0) return; const L = ringOf(LOW() ? Math.ceil(n * 0.6) : n), q = LOW() ? 1.25 : 1; for (let i = 0; i < L.length; i++) { const a = L[i], sn = sin(a); if (half === 0 ? sn >= -0.05 : half === 1 ? sn < -0.05 : false) continue; const rr = r * (1 + 0.035 * sin(a * 5 + t * 9)); roller(c, x + cos(a) * rr * T, y + sn * rr * (sq || 1) * T + T * 0.12 * s, T, t + hash(i), s * q * (0.9 + 0.2 * hash(i * 3)), al, a); } }
  /* a splash s tiles wide where something strikes the water: a small breaker runs out from it, beads fly up; u 0..1 */
  function splash(c, x, y, T, u, s, al, sd) { if (u <= 0 || u >= 1) return; const v = 1 - (1 - u) * (1 - u), a0 = c.globalAlpha; lay(c, MIST(), x, y - T * s * 0.35, T * s * (0.5 + 0.6 * u), T * s * (0.5 + 0.4 * u), 0.7 * (1 - u) * al); ring(c, x, y, T, u + sd, s * (0.16 + 0.42 * v), s * 0.40 * sin(PI * min(1, 0.22 + 0.80 * u)), al * (1 - ss(0.6, 1, u)), 9, 2, 0.8); c.globalAlpha = a0 * al; drops(c, x, y, T, u, 16, s * 0.9, s * 1.25, sd * 7, 0.11 + 0.05 * s); c.globalAlpha = a0; }
  /* a bank of mist, a ring of white water (broken arcs that creep), a wet place on the stone */
  const MIST = () => AF_B2.glow('rgba(226,248,246,.55)', 'rgba(206,238,238,.36)', 'rgba(190,226,228,.14)'), DARK = () => AF_B2.glow('rgba(6,26,34,.62)', 'rgba(8,32,40,.50)', 'rgba(10,38,46,.24)');
  const lay = (c, p, x, y, rx, ry, al) => { if (al < 0.01) return; const g = c.globalAlpha; c.globalAlpha = g * min(1, al); c.drawImage(p, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = g; };
  function foam(c, x, y, rx, ry, T, t, al, sd) { const n = LOW() ? 9 : 18, g = c.globalAlpha; c.lineCap = 'round'; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = (i + 0.35 * sin(t * 0.7 + i * 1.7 + sd)) / n * TAU + k * 0.5 + t * 0.05 * (k ? -1 : 1), w = 0.5 + 0.5 * sin(i * 2.3 + sd + t * 1.9), d = (k ? 0.16 : 0.03) + 0.07 * sin(i * 1.3 + t * 1.4 + k), l = (0.5 + 0.5 * w) * TAU / n * 0.52; c.globalAlpha = g * al * (k ? 0.35 : 0.85) * (0.35 + 0.65 * w); c.strokeStyle = k ? '#BFE9E6' : '#F1FFFC'; c.lineWidth = max(1, T * (0.035 + 0.075 * w) * (k ? 0.7 : 1)); c.beginPath(); c.ellipse(x, y, rx + d * T, ry + d * T * GY, 0, a - l, a + l); c.stroke(); } c.globalAlpha = g; }
  const waterJobs = () => [() => piece('sheet'), ...CR.map((_, k) => () => piece('crest', k))];

  return { dropPic, flow, ring, splash, roller, drops, lay, foam, MIST, DARK, piece, waterJobs, M, fan, rays, web, turned, barnacles, tooth, strand, rope, SEA, LIT, HD0, TQ, FL };
})();
