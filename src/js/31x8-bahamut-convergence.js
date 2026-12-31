/* ---------- HD (v722) · CONVERGENCE: the light Bahamut gathers between his jaws ----------
   After the user's word ("the way the energy ball formed in his mouth looks really bad"): made anew. It is a body in the same picture as he is: a small star seated between his teeth, the near ones before it and the far ones behind it
   (its mesh is laid among his own, 31x2 `more`), and it lights him (31x1 OB1). What stands round it, its crown, its arcs, the threads that feed it, is the pen's (31x3 corona, plasma, volt).
     look(t)          the star at the film's second t: { r how large (units of his body), k how bright, wild, heat, hush (0..1: how much of everything else is quiet), glow (the fire deep in his throat) }
     item(N, o, t)    it, for the picture he is painted in
     act(X)           -> f(N): what the film does with his neck, his jaws and his tongue after his pose is read (31x1 crane)
     coil(i, u, t, hush, out)   where the eight tendrils and the finer threads run that wind in upon it
     near(t)          0 the stage .. 1 the eye is at his jaws ---------- */
var BAHAMUT_BALL = (() => {
  'use strict';
  if (typeof HDBH === 'undefined' || !HDBH || !HDBH.crane || typeof BAHAMUT_FILM === 'undefined' || !BAHAMUT_FILM) return null;
  const { sin, cos, min, max, abs, PI, exp, pow, hypot, atan2 } = Math, TAU = PI * 2, { ss, bump, mix, cl, track, D } = BAHAMUT_FILM, { mv, mm, M3, rotX, rotY, slerp, hh } = HDB1, { add, sub, mul, mad, nrm, crs, lerp, len } = AF_BM;

  /* its life: a spark; a core that will not hold, spits and falls in on itself; dark; then it takes, and grows with his heart; one breath of silence, small and white; and it goes */
  const T0 = 3.42, FALL = 4.12, TAKE = 4.34, HUSH = 6.24, BEATS = [4.78, 5.16, 5.50, 5.80, 6.05];
  const R1 = track([[T0, 0], [3.52, 0.022], [3.70, 0.018], [3.90, 0.042], [4.04, 0.052], [4.16, 0.014], [4.30, 0.009], [TAKE, 0.012], [4.45, 0.058], [4.62, 0.040], [5.0, 0.046], [5.4, 0.084], [5.8, 0.128], [6.1, 0.166], [HUSH, 0.182], [6.35, 0.034], [6.42, 0.014], [6.56, 0.016], [D.conv, 0.085], [6.72, 0.13], [7.1, 0.10], [9.2, 0.07], [9.5, 0]]);
  function look(t) { if (t < T0 || t > 9.5) return null; let r = max(0, R1(t)), p = 0; for (const b of BEATS) { const u = t - b; if (u > -0.05) { p += exp(-pow((u - 0.05) / 0.07, 2)); r += 0.0055 * ss(0, 0.10, u) * (1 - ss(HUSH, 6.34, t)); } } const young = t < TAKE ? 1 - ss(4.16, 4.24, t) : 0, hush = bump(t, 6.26, 6.37, 6.55, D.conv), late = t > D.conv; r *= 1 + 0.10 * p; if (young) r *= 1 + 0.22 * sin(t * 47) * sin(t * 31);
    return { r, p, k: (late ? 1.5 * (1 - ss(9.0, 9.4, t)) : (0.35 + 0.65 * ss(0.02, 0.13, r)) * ss(T0, 3.55, t) * (young ? 0.7 + 0.5 * sin(t * 61) * sin(t * 23) : 1) * (1 + 0.45 * p) * (t > 4.16 && t < TAKE ? 0.25 : 1) + 1.1 * bump(t, TAKE - 0.02, TAKE + 0.05, TAKE + 0.10, TAKE + 0.45)) + 0.25 * hush, wild: late ? 0.6 : young ? 0.9 : 0.30 + 0.35 * p - 0.25 * hush, heat: late ? 1 : young ? 0.75 : 0.26 + 0.24 * ss(4.6, 6.1, t) + 0.36 * p + 0.80 * hush + 0.6 * bump(t, TAKE - 0.02, TAKE + 0.04, TAKE + 0.12, TAKE + 0.5), hush }; }
  const near = t => ss(2.55, 3.40, t) * (1 - ss(D.conv + 0.02, 7.15, t)), glow = t => ss(2.75, 3.5, t) * (1 - ss(9.1, 9.6, t));

  /* the star itself */
  AF_ART.mat(4869, { n: 'the gathered star: cells that boil, dark lanes between them, white fire within', v: `vec3 D=normalize(P);float h=vn(D*3.1+vec3(uTm*.9,f0.w,-uTm*.7))*.6+vn(D*7.3-uTm*1.9)*.4;P*=1.+(h-.5)*(.05+.42*f0.y);`, g: `s.a=vec3(0.);s.ro=1.;s.ri=0.;s.sh=-1.;float wi=s.f0.y,ht=s.f0.z,T=s.t;vec3 D=normalize(s.p);float mu=sat(dot(normalize(s.n),s.v)),e2=1.-mu*mu;
    /* a crust of dark crimson that boils in heads of three sizes, bent by the flow under it so that no two are alike; they drift, close over one another and tear, and the white depth is seen only in what is open between them */
    float T1=T*.42;vec3 w=D*1.7+vec3(0.,s.f0.w,T*.13),q=vec3(vn(w*1.5+T1),vn(w*1.5+9.1-T1),vn(w*1.5+4.7+T1*.8))-.5;vec3 w2=D*3.9+q*2.4,q2=vec3(vn(w2+T*.6),vn(w2+5.3-T*.5),vn(w2+8.9+T*.4))-.5;vec3 P1=D*3.3+q*2.2+q2*.80+vec3(T*.24,0.,-T*.17)+s.f0.w;vec2 c1=wo(P1),c2=wo(P1*2.15+q2*.9+vec3(0.,T*.33,0.)),c3=wo(P1*4.7+q*1.3-T*.45);
    float fn1=fb(D*5.2+q2*1.6+q*2.-vec3(0.,0.,T*.5)),m=c1.x*.60+c2.x*.30+c3.x*.13+(fn1-.5)*.42,dep=exp(-e2*(3.4-2.0*ht)),th=.665-.11*dep-.24*ht-.07*wi,cr=sm(th-.05,th+.17,m),lp=sm(th-.17,th,m);
    float h=.055+.15*sat(1.-c2.x*1.1)*fn1*2.+.10*c3.x+.20*lp+.66*cr*mix(.62,1.12,dep);h*=mix(.16,1.,pow(mu,.75));h+=dep*dep*(.10+.34*ht);
    vec3 c=h<.25?mix(vec3(.018,.0,.003),vec3(.30,.0015,.008),h/.25):h<.50?mix(vec3(.30,.0015,.008),vec3(1.35,.040,.030),(h-.25)/.25):h<.74?mix(vec3(1.35,.040,.030),vec3(2.9,.50,.13),(h-.50)/.24):mix(vec3(2.9,.50,.13),vec3(4.4,3.4,2.5),sat((h-.74)/.34));
    c+=vec3(2.1,.36,.10)*pow(1.-mu,7.)*(.25+1.3*fn1*fn1)+vec3(.9,.02,.03)*pow(1.-mu,3.)*.5;s.em=c*(.72+.28*s.f0.x);` });
  let G = null; const mesh = () => G || (G = (() => { const b = AF_ART.builder(1); b.m(4869).c([1, 1, 1]); b.grid((u, v) => { const t = u * PI, a = v * TAU; return [sin(t) * cos(a), sin(t) * sin(a), cos(t)]; }, 30, 44, { cv: true }); return b.done(); })());
  const seat = N => HDBH.place(N, 'mouth');
  function item(N, t, seed) { const L = look(t); if (!L || L.r < 0.004 || t > D.conv + 0.5) return null; const p = seat(N); /* (set back by as much as it swells: the hook of the beak and the near teeth stay before it) */ return { g: mesh(), x: p[0] + (N.hd.R.x[0] > 0 ? -1 : 1) * 0.012, y: p[1] - 0.92 * L.r, z: p[2], s: L.r, rz: t * 0.5, f: [min(1.6, L.k), L.wild, L.heat, (seed || 0) % 7, -1, 0, 0, 0], two: true, noShadow: true, noInk: true }; }
  /* its light, for his materials (31x1): where, how strong */
  const light = (N, t) => { const L = look(t); return L && L.k > 0.01 ? { p: seat(N), k: L.k * (0.30 + 1.5 * ss(0.015, 0.17, L.r)) } : null; };

  /* ================= the hand of the film on him ================= */
  /* how wide his jaws are (radians): drawn shut for a beat, then the weight of the jaw falls, hangs, and strains open; it gives with every beat of what it holds; at the ray it is thrown to its end and trembles */
  const JW = track([[2.2, 0.62], [2.45, 0.14], [2.62, 0.08], [2.98, 0.56], [3.12, 0.50], [3.55, 0.70], [4.16, 0.66], [4.42, 0.76], [4.62, 0.62], [5.2, 0.64], [5.7, 0.78], [6.2, 1.00], [6.27, 1.03], [6.40, 0.84], [6.56, 0.82], [6.68, 1.02], [7.0, 0.94], [9.15, 0.90], [9.35, 0.40], [9.8, 0.34]]);
  const TIP = track([[2.3, 0.10], [2.62, -0.16], [3.1, 0.12], [3.6, 0.20], [4.2, 0.16], [4.45, 0.20], [5.5, 0.17], [6.2, 0.30], [6.5, 0.06], [6.72, 0.16], [9.2, 0.10], [9.8, 0.0]]);   /* the head thrown back as the upper jaw lifts */
  const ARCH = track([[2.2, 0.1], [2.8, 0.42], [3.6, 0.50], [4.6, 0.36], [6.1, 0.36], [6.5, 0.86], [6.68, 0.02], [7.1, 0.34], [9.1, 0.28], [9.8, 0.2]]);   /* how far the neck is drawn back into its bow */
  const fr3 = (f, roll) => { const x = nrm(f), y = nrm(crs([0, 0, 1], x)), z = crs(x, y), R = M3(x, y, z); return roll ? mm(R, rotX(roll)) : R; };
  function act(X) { return N => { const t = X.t, k = ss(2.28, 2.95, t) * (1 - ss(9.25, 9.95, t)), cry = ss(11.45, 12.05, t) * (1 - ss(13.1, 13.9, t)); if (cry > 0.001) { /* over the cloud he throws his head up and cries out: neck, jaws and tongue with it */ const w = 0.035 * sin(t * 47) * cry, up = 0.42 * ss(11.9, 12.2, t) - 0.25 * bump(t, 11.45, 11.75, 11.85, 12.1); HDBH.crane(N, { k: 0.85 * cry, V: mm(fr3([X.dir * 0.35, 0.9, 0]), rotY(-0.30)), H: fr3([X.dir * 0.72, 0.62, up + w]), m: 0.5, jaw: 0.12 + 0.86 * ss(11.85, 12.12, t) * (1 - ss(13.0, 13.7, t)) + w, tg: [0.2, 0.1 * sin(t * 9)] }); return; } if (k < 0.001) return; const dir = X.dir, L = look(t), b = t > D.conv - 0.12 ? ss(D.conv - 0.12, D.conv + 0.04, t) : 0, tr = (t > D.conv ? 0.020 * (1 - ss(9.0, 9.25, t)) : 0.010 * ss(4.3, 6.2, t) * (1 - (L ? L.hush : 0))) * (X.calm ? 0.4 : 1);
      const A = X.aim || [dir * 0.55, -0.83], tip = TIP(t), side = [dir * cos(tip), 0.20 + 0.03 * sin(t * 0.9), sin(tip)], ray = [A[0], 0.12, max(-0.52, -A[1])], f = add(lerp(side, ray, b), [0, tr * sin(t * 71), tr * sin(t * 83 + 1)]), H = fr3(f, 0.05 * sin(t * 0.8) + dir * 0.06), ar = ARCH(t) + 0.02 * sin(t * 1.7), V = fr3([dir * cos(ar * 0.6), 0.25, 0]), bow = mm(V, rotY(-ar * 1.25));
      HDBH.crane(N, { k, V: bow, H, m: 0.50, jaw: mix(0.2, JW(t), k) + tr * 0.8 * sin(t * 97), tg: [0.10 + 0.10 * sin(t * 2.3) + 0.12 * (L ? L.p || 0 : 0), 0.05 * sin(t * 3.1)] });
      }; }
  /* one of what winds in upon the star, u 0 far off .. 1 at it, in units of his body from the star: 0..7 the tendrils, then the threads. A plane of its own, slowly turning; it breathes, and all of them are drawn taut in the hush */
  /* v722b seven streams: each comes over the edge of the page, wide and soft, turns once round in the open half before his jaws (never over his face: a[0], a[1] where it comes from and where it goes in, degrees from the way he looks), and ends on the skin of the star, wound a little about it with its spin */
  const CL = [[122, 54, 1.35], [93, 22, 1.10], [66, -10, 1.30], [36, -34, 1.05], [8, -66, 1.25], [-22, -92, 1.10], [-50, -112, 1.30]];
  let cT = -1, cR = 0.03; function coil(i, u, t, dir, out) { if (t !== cT) { const L = look(t); cT = t; cR = max(0.010, L ? L.r : 0); } const [a0, a1, r0] = CL[i % CL.length], v = 1 - u, r = cR * 0.97 + (r0 - cR) * pow(v, 1.75), sw = pow(u, 1.25), sg = a1 > a0 ? 1 : -1, g = (a0 + (a1 - a0) * sw) * PI / 180 + sg * 0.85 * pow(u, 9) + (0.10 * sin(t * 0.9 + i * 2.1) + 0.07 * sin(t * 1.7 - u * 5 + i)) * v; out[0] = cos(g) * r * dir; out[1] = -0.05 - 0.20 * v; out[2] = sin(g) * r; return out; }
  return { coil, streams: CL.length, look, item, light, act, near, glow, seat, T0, FALL, TAKE, HUSH, BEATS };
})();
if (typeof window !== 'undefined') window.BAHAMUT_BALL = BAHAMUT_BALL;
