/* ---------- v685 HERO · what the Assassin's moves are made of ----------
   HERO_ART.load()                    ask for the pictures (one a kind, painted by the GPU over the next frames, or behind the loading screen; about 4 MB, let go with her)
   HERO_ART.put(c, name, x, y, size, { rot, sx, sy, frame (0..1), al })   one of them on the stage's canvas: size = pixels a unit. false while it is not there
     slash   a crescent of radius 1 round 0,0, opening along +x, swept from -y to +y; frame 0..1 is its life (it is swept out, shreds from within and goes)
     cut     a blade of light, 1 to each side along x, pointed at both ends        seal   her sign: a ring, eight feathers, a star, radius 1
     moon    radius 1, with its veil of light and cloud                              ink    a blot of night, radius about 1       fd fl   a raven's feather, an ivory one, half a unit each way
   HERO_ART.wings(M, A, u, t, dt)     a pair of raven wings on her back, u 0 folded .. 1 open -> an item for AF_ART.live (M: its memory, {}) ---------- */
var HERO_ART = (() => {
  if (typeof AF_ART === 'undefined' || typeof HERO_BODY === 'undefined' || !HERO_BODY) return null;
  const { cl, mix, ss, add, sub, mul, nrm, crs, mv, mm, put, frame } = HERO_BODY.kit, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const SLASH = 5020, SEAL = 5021, MOON = 5022, CUT = 5023, FEA = 5024, INK = 5025, WING = 5026;
  const OUT = 's.a=vec3(0.);s.ri=0.;s.ro=1.;s.oc=1.;';
  const MATS = {
    [SLASH]: `${OUT} vec2 p=s.p.xy; float r=length(p),a=atan(p.y,p.x),f=uFr; float H=mix(-1.50,1.42,1.-pow(1.-min(1.,f*2.6+.12),2.2)),B=mix(-1.55,1.36,sm(.24,1.,f)); float w=(a-B)/max(.04,H-B);
      float th=.52*pow(max(0.,sin(3.1416*clamp(.03+.96*w,0.,1.))),.75)*mix(1.,.62,f)+.004,v=(1.05-r)/th; float n=vn(vec2(a*2.1+3.,r*24.))*.55+vn(vec2(a*4.6,r*58.))*.45;
      float e=sm(1.05,.55,v+(n-.35)*.9*sm(.05,.5,v)+f*.55-.10)*sm(-.05,.03,v)*step(0.,w)*step(w,1.);
      vec3 c=mix(vec3(1.9,1.8,2.),vec3(1.15,.72,1.9),sm(.03,.20,v)); c=mix(c,vec3(.42,.10,1.15),sm(.16,.50,v)); c=mix(c,vec3(.055,.012,.20),sm(.45,.95,v)); c*=1.-.62*sm(.56,.68,n)*sm(.12,.35,v)*sm(1.1,.7,v); c+=vec3(1.1,.9,1.4)*sm(.86,1.,w)*sm(.6,.0,v);
      s.al=e*(1.-sm(.62,1.,f)); s.em=c*1.25;`,
    [CUT]: `${OUT} vec2 q=s.q*2.-1.; float x=abs(q.x),h=pow(max(0.,1.-pow(x,1.7)),1.15)+.001; float n=vn(vec2(q.x*7.,q.y*13.))*.6+vn(vec2(q.x*19.,q.y*31.))*.4; float v=abs(q.y)/h; float e=sm(1.,.62,v+(n-.4)*.85*sm(.2,.6,v));
      vec3 c=mix(vec3(2.2,2.1,2.3),vec3(1.2,.74,1.9),sm(.12,.30,v)); c=mix(c,vec3(.40,.09,1.10),sm(.26,.55,v)); c=mix(c,vec3(.05,.01,.19),sm(.5,.95,v)); s.al=e*step(x,.995); s.em=c*1.25;`,
    [SEAL]: `${OUT} vec2 p=s.p.xy; float r=length(p),a=atan(p.y,p.x),w=1.3/s.px; float l=0.; l=max(l,sm(w,-w,abs(r-.955)-.012)); l=max(l,sm(w,-w,abs(r-.875)-.006)); l=max(l,sm(w,-w,abs(r-.40)-.008));
      { float k=48.,q=abs(fract(a/6.2832*k)-.5); l=max(l,sm(.30,.20,q)*step(.892,r)*step(r,.935)*.8); }
      float fe=0.,ri=0.; { float k=8.,q=(fract(a/6.2832*k+.5)-.5)*6.2832/k*r,u=(r-.36)/.52; float hw=.115*pow(max(0.,sin(3.1416*clamp(u*.92+.08,0.,1.))),.7)*(1.-.35*u); hw*=1.-.30*pow(fract(u*6.-abs(q)*9.),3.)*step(.05,abs(q)/max(hw,.001)); fe=sm(w,-w,abs(q)-hw)*step(0.,u)*step(u,1.); ri=sm(w*1.2,-w*.4,abs(q)-.007)*step(0.,u)*step(u,1.); }
      float st; { vec2 q=abs(p); st=sm(w,-w,(pow(pow(q.x,.62)+pow(q.y,.62),1./.62)-.33)); }
      vec3 c=vec3(.56,.20,1.5); float al=max(l,fe*.72); c=mix(c,vec3(.20,.05,.62),fe*(1.-l)); c=mix(c,vec3(1.8,1.5,2.1),max(ri*.9,max(st,l*.45))); al=max(al,max(st,ri)); al=max(al,.20*step(r,.955)); s.al=al; s.em=c*1.3;`,
    [MOON]: `${OUT} vec2 p=s.p.xy; float r=length(p); vec3 c; float al; if(r<1.){ float z=sqrt(1.-r*r); vec3 n=vec3(p,z); vec3 k1=cel(p*2.6+4.),k2=cel(p*5.7+1.3); float cr=sm(.46,.10,k1.x)*step(.35,k1.z),rm=sm(.09,.0,abs(k1.x-.42))*step(.35,k1.z),c2=sm(.40,.12,k2.x)*step(.5,k2.z); float ma=sm(.38,.66,fb(p*1.7+7.)); float lt=sm(-.35,.95,dot(n,normalize(vec3(-.55,-.45,.70))));
      c=mix(vec3(.60,.50,.98),vec3(1.55,1.45,1.95),lt); c*=1.-.34*ma-.22*cr-.16*c2+.20*rm; c*=.90+.2*fb(p*9.); c*=mix(.52,1.,sm(.0,.38,z)); al=1.; } else { float h=exp(-(r-1.)*4.2); c=mix(vec3(.30,.09,.95),vec3(1.3,1.1,1.9),h*h*h); al=h*.80*sm(1.62,1.25,r); }
      /* thin clouds drawn over its foot */ float cd=sm(.46,.78,fb(vec2(p.x*1.3+2.,p.y*5.2+p.x*.6)))*sm(-.25,.55,p.y)*sm(1.60,1.05,length(p*vec2(.86,1.15))); c=mix(c,vec3(.075,.030,.20),cd*.88); al=max(al,cd*.62); s.al=al; s.em=c*.66;`,
    [FEA]: `${OUT} float lt=step(.5,s.x.z); vec2 q=vec2(s.q.x,s.q.y*2.-1.); float hw=pow(max(0.,sin(3.1416*pow(clamp(q.x,0.,1.),.80))),.65)*(1.-.25*q.x); float v=abs(q.y)/max(hw,.001); float bar=fract(q.x*13.-abs(q.y)*2.6); float nt=sm(.86,1.,v+.22*pow(bar,4.)+.10*vn(vec2(q.x*9.,1.))); float ra=sm(.055,.020,abs(q.y));
      vec3 c=lt>.5?mix(vec3(.62,.52,.62),vec3(1.5,1.4,1.45),v):mix(vec3(.030,.012,.070),vec3(.30,.07,.62),sm(.45,1.,v)*sm(.15,.8,q.x)); c*=1.-.35*sm(.22,.04,min(bar,1.-bar)); c=mix(c,lt>.5?vec3(1.7,1.6,1.5):vec3(.62,.48,.85),ra); s.al=max((1.-nt)*step(.06,q.x),ra*step(q.x,.97)); s.em=c;`,
    [INK]: `${OUT} vec2 p=s.p.xy; float r=length(p),a=atan(p.y,p.x); float R=.50+.24*vn(vec2(cos(a)*2.3+4.,sin(a)*2.3+4.))+.42*pow(vn(vec2(cos(a)*6.5+9.,sin(a)*6.5+2.)),3.); float n=fb(p*4.); float d=r-R-.10*(n-.5); float in_=sm(.05,-.06,d); vec3 c=mix(vec3(.020,.007,.055),vec3(.07,.018,.17),n); c+=vec3(.55,.18,1.3)*sm(.07,.0,abs(d+.02))*.75; { vec3 k=cel(p*7.+3.); float dr=sm(.24,.18,k.x)*step(.62,k.z)*sm(1.12,.7,r)*sm(.02,.2,d); in_=max(in_,dr); } s.al=in_*sm(1.18,1.0,r)*.94; s.em=c;`,
    [WING]: `float u=s.q.x,v=s.q.y*2.-1.; float bar=fract(u*15.-abs(v)*2.4),g=sm(.18,.03,min(bar,1.-bar))*sm(.06,.25,abs(v)); float hw=1.; vec3 a=mix(vec3(.022,.013,.045),vec3(.110,.030,.235),sm(.25,1.,u)); a=mix(a,vec3(.20,.17,.27),sm(.075,.02,abs(v))); a*=1.-.38*g; float lip=sm(.80,.93,abs(v)); s.a=mix(a,vec3(.30,.20,.46),lip*.7); s.n=bmp(s,-g*.004-abs(v)*.006); s.ro=.42; s.ri=.9; float nv=max(0.,dot(normalize(s.n),uV)); s.em+=vec3(.34,.10,.85)*(pow(1.-nv,2.)*.35+sm(.55,1.,u)*.16+lip*.12)*uF[0].x;`,
  };
  for (const id in MATS) AF_ART.mat(+id, { n: 'hero' + id, g: MATS[id] });

  /* ================= the pictures ================= */
  const quad = (id, x, y, fr) => () => { const B = AF_ART.builder(1); B.m(id).c([1, 1, 1]).fr(fr || 0).quad([-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0], [0, 0, 1], [0, 0, 1, 1]); return B.done(); };
  const LIST = { slash: [quad(SLASH, 1.12, 1.12), 104, 11], cut: [quad(CUT, 1, 0.075), 330, 1], seal: [quad(SEAL, 1.02, 1.02), 150, 1], moon: [quad(MOON, 1.62, 1.62), 122, 1], ink: [quad(INK, 1.2, 1.2), 92, 1], fd: [quad(FEA, 0.5, 0.11, 0), 120, 1], fl: [quad(FEA, 0.5, 0.11, 1), 120, 1] }, PICS = {};
  function load() { for (const k in LIST) { const [g, px, n] = LIST[k]; if (!PICS[k] || !PICS[k].ready) PICS[k] = AF_ART.bake('hero:' + k, () => [{ g: (LIST[k].m || (LIST[k].m = g())), blend: true, two: true, noInk: true, noShadow: true }], { px, frames: n, pitch: 90, shadow: 0, ink: 0, light: HERO_BODY.LIGHT, keep: 1, stay: 1, pri: 2 }); } }
  const ready = () => { for (const k in LIST) if (!PICS[k] || !PICS[k].ready) return false; return true; };
  function draw(c, k, x, y, size, o) { const p = PICS[k]; if (!p || !p.ready) { if (!p) load(); return false; } o = o || {}; const al = o.al == null ? 1 : o.al; if (al < 0.004) return true; c.save(); c.translate(x, y); if (o.sq) c.scale(1, o.sq); if (o.rot) c.rotate(o.rot); c.scale(o.sx == null ? 1 : o.sx, o.sy == null ? 1 : o.sy); const ok = AF_ART.draw(c, p, 0, 0, size, Math.min(p.n - 1, Math.floor((o.frame || 0) * p.n)), Math.min(1, al)); c.restore(); return ok; }

  /* ================= wings: twenty-four feathers a side, each its own bone ================= */
  let WM = null; const NF = 24;
  function wingMesh() { const B = AF_ART.builder(1); for (let i = 0; i < NF; i++) { const w = i < 12 ? 0.105 : i < 19 ? 0.135 : 0.16; B.m(WING).c([1, 1, 1]).bn(i, i, 0); B.grid((u, v) => { const s = v * 2 - 1, h = w * Math.pow(Math.max(0, sin(PI * cl(0.10 + 0.90 * u, 0.001, 0.999))), 0.55) * (1 - 0.15 * u); return [u, s * h - 0.10 * u * u, 0.05 * h / w * (1 - s * s) - 0.10 * u * u]; }, 9, 4, { a: u => u, uv: (u, v) => [u, v] }); } return B.done(); }
  function wings(M, A, u, t, dt, f) { if (!WM) WM = wingMesh(); if (!M.R) { M.R = new Float32Array(AF_ART.MAX_BONES * 8); M.L = new Float32Array(AF_ART.MAX_BONES * 8); M.f = [1, 0, 0, 0, 0, 0, 0, 0]; } const cr = A.at.cr, co = A.at.chest; if (!cr) return []; const beat = 0.10 * sin(t * 5.2) * u + (f || 0);
    for (const g of [1, -1]) { const P = M[g > 0 ? 'R' : 'L'], o = ss(0, 1, u), W = p => add(co, mv(cr, p)); /* the arm of the wing, in her chest's turn: root, elbow, wrist, tip */ const J = [[-0.075, g * 0.045, 0.045], [-0.16, g * mix(0.10, 0.40, o), mix(0.16, 0.30 + beat * 0.5, o)], [-0.22, g * mix(0.12, 0.76, o), mix(-0.02, 0.44 + beat, o)], [-0.20, g * mix(0.10, 0.98, o), mix(-0.20, 0.50 + beat * 1.3, o)]];
      const arm = v => { const k = v * 3, i = Math.min(2, Math.floor(k)), q = k - i; return [0, 1, 2].map(j => mix(J[i][j], J[i + 1][j], q)); };
      for (let i = 0; i < NF; i++) { const a = i < 12 ? i / 11 : i < 19 ? (i - 12) / 6 : (i - 19) / 4, lay = i < 12 ? 0 : i < 19 ? 1 : 2, uu = ss(0, 1, cl(u * 1.5 - (1 - a) * 0.5)), th = mix(mix(-1.62, -1.50, a), mix(-1.70, 0.62 - lay * 0.15, Math.pow(a, 1.15)), uu) + beat * 0.5 * a + 0.03 * sin(t * 7 + i), L = [mix(0.52, 1.02, Math.pow(sin(PI * mix(0.18, 0.62, a)), 1.2)), mix(0.34, 0.52, a), mix(0.22, 0.30, a)][lay] * mix(0.62, 1, uu);
        const p = arm(mix(0.10, 1, a)), d = [-0.16 - 0.10 * (1 - a), g * cos(th), sin(th)], n = mv(cr, [-1, 0.0, 0.15]); put(P, i, frame(mv(cr, d), mul(n, 1)), W([p[0] - 0.012 * (2 - lay) * -1 - lay * 0.016, p[1], p[2]]), null, L); } }
    return [{ g: WM, bones: M.R, f: M.f }, { g: WM, bones: M.L, f: M.f }]; }
  return { load, ready, put: draw, wings, PICS };
})();
if (typeof window !== 'undefined') window.HERO_ART = HERO_ART;
