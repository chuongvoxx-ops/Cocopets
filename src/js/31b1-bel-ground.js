/* ---------- HD, the Drowned Belfry: the ground (BEL_GROUND; docs/HD-RIFTS.md) (vNEXT HD) ----------
   Floors, walls (faces, tops, what lies behind them), drops, bridges and floor marks of the nine lands, painted whole per 8 x 8 tile picture through HD.chunk('belfry').
   Only what is SEEN: what is walkable, solid or a drop is the map's, and the drawn edge keeps to the tiles' within a quarter of a tile.
   HOW   shape(): from the tiles, a smooth signed distance (tiles) to the walls' and to the drops' edge, 8 samples a tile, one small texture a picture (a few ms).
         One fragment program a family of lands (stone, foundry, storm; made only when its stage is entered): every pixel's view ray is walked through the real shape of the
         masonry: a wall WH high with plinth, cornice, ribs, pointed niches and broken tops, its far side falling into black water, the drop's coursed face over the sea.
         A wall hides no more of the floor north of it than the old picture did (0.55 tile: the ray starts there over a floor tile).
         Then small modelled things (shells, weed, barnacles, rubble, bolts) are stamped on it from AF_ART pictures (dress()).
   WHEN  behind the loading screen a picture is painted whole; in play the engine gets its canvas at once (the old picture of that place, or a plain stand-in) and the real
         one is painted into that same canvas over the next frames, nearest first, a band a frame. The tiles are read when the picture is asked for (a door's promised tiles).
   BEL_GROUND.arena(kind, c, A)   the boss arenas' floors by the same hand (20t3..20t5 ask; false: their own painter)      BEL_GROUND.hall(): the hall's dais is in the pictures ---------- */
var BEL_GROUND = (() => {
  const CH = 8, RS = 8, ML = 2, MT = 2, MR = 2, MB = 3, NX = (CH + ML + MR) * RS + 1, NY = (CH + MT + MB) * RS + 1, PADT = 2;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), W1 = typeof window !== 'undefined' ? window : {};
  const ST = { pics: 0, plain: 0, stand: 0, shapeMs: 0, glMs: 0, stampMs: 0, stamps: 0, stepMax: 0, steps: 0, why: '' };
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };   /* (20n's own hash: the foundry's channels and the storm's puddles lie where 20n9b's live light on them is) */
  const rgb = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));

  /* ======================= the lands =======================
     fam: 0 stone, 1 foundry, 2 storm. g: a slab's length and depth. base, base2: its two tones. seam: the joints. q: [water, algae, silt, wear]. t: [tide on the walls, ribs, niches, ruin]
     wall: the stone of the walls. deep: the black water behind them. rings: laid in rings round the round rooms */
  const LAND = {
    belnave:    { fam: 0, g: [2.15, 1.62], base: '#8B9A96', base2: '#6F8286', seam: '#12282B', q: [0.62, 0.75, 0.7, 0.8], t: [1, 1, 1, 1], wall: '#B9BCAE', deep: '#06161C' },
    belcistern: { fam: 0, g: [1.45, 1.10], base: '#9CA5A0', base2: '#7F8D8B', seam: '#16292C', q: [0.30, 0.35, 0.45, 0.8], t: [1, 1, 0.6, 0.5], wall: '#B4B7AA', deep: '#06161C' },
    belfry:     { fam: 0, g: [2.35, 1.55], base: '#C6C8B8', base2: '#A9B0A4', seam: '#234443', q: [0.36, 0.4, 0.4, 0.6], t: [0.8, 1, 1, 0.5], wall: '#CFCEBE', deep: '#081C24', rings: 1 },
    belcause:   { fam: 0, g: [3.15, 0.98], base: '#B4B8A8', base2: '#949F95', seam: '#1D3C3D', q: [0.65, 0.75, 0.7, 0.9], t: [1, 0.5, 0, 1], wall: '#C2C3B4', deep: '#081C24' },
    belbapt:    { fam: 0, g: [1.60, 1.25], base: '#CDCEBF', base2: '#B2B8AA', seam: '#2A5150', q: [0.30, 0.25, 0.3, 0.5], t: [0.8, 1, 1, 0.3], wall: '#D2D1C2', deep: '#081C24', rings: 1 },
    beltide:    { fam: 0, g: [2.70, 1.25], base: '#B0B5A6', base2: '#929C92', seam: '#1F4241', q: [0.55, 0.6, 0.5, 0.7], t: [1, 0.6, 0.4, 0.8], wall: '#C2C3B4', deep: '#081C24' },
    belplat:    { fam: 0, g: [2.10, 1.65], base: '#C2C5B8', base2: '#A2AAA4', seam: '#26474A', q: [0.5, 0.45, 0.35, 0.8], t: [0.8, 0.6, 0, 1], wall: '#C8C8BA', deep: '#081C24', rings: 1 },
    belfoundry: { fam: 1, g: [1.85, 1.20], base: '#5A6266', base2: '#454D51', seam: '#0C1012', q: [0.4, 0.1, 0.5, 0.7], t: [0.7, 1, 1, 0.3], wall: '#6A5A50', deep: '#04121A' },
    belstorm:   { fam: 2, g: [0.42, 0.42], base: '#6C6F88', base2: '#53566C', seam: '#12131D', q: [0.8, 0.5, 0.3, 0.7], t: [0.6, 0.4, 1, 0.8], wall: '#7F8494', deep: '#0C1020' },
  };
  const WH = 1.15, WT = 1.0, DROP = 0.95;

  /* ======================= the shape of one picture ======================= */
  const GX = NX + 2 * PADT * RS, GY = NY + 2 * PADT * RS, INF = 1e6;
  const bufs = () => ({ m: new Uint8Array(GX * GY), a: new Float32Array(GX * GY), b: new Float32Array(GX * GY), t: new Float32Array(GX * GY), f: new Float32Array(Math.max(GX, GY)), v: new Int16Array(Math.max(GX, GY)), z: new Float32Array(Math.max(GX, GY) + 1) }); let B0 = null;
  /* squared distance to the nearest 0 along a line (Felzenszwalb) */
  function edt1(D, o, st, n, B) { const { f, v, z } = B; let k = 0; for (let i = 0; i < n; i++) f[i] = D[o + i * st]; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const d = q - v[k]; D[o + q * st] = d * d + f[v[k]]; } }
  const edt = (D, B) => { for (let x = 0; x < GX; x++) edt1(D, x, GX, GY, B); for (let y = 0; y < GY; y++) edt1(D, y * GX, 1, GX, B); };
  /* the signed distance of the class is(x, y) in tiles, + inside, softened by sig tiles, into channel ch of out */
  function field(X0, Y0, is, sig, out, ch, B) { const { m, a, b, t } = B, ox = X0 - PADT, oy = Y0 - PADT, n = GX * GY; let any = 0;
    const TW = Math.ceil(GX / RS) + 1, TH = Math.ceil(GY / RS) + 1, C = new Uint8Array(TW * TH); for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const v = is(ox + i, oy + j) ? 1 : 0; C[j * TW + i] = v; any |= v ? 1 : 2; }
    if (any !== 3) { const v = any === 1 ? 4 : -4; for (let i = 0; i < NX * NY; i++) out[i * 4 + ch] = v; return; }
    /* (samples stand in the middle of their little cells: a sample at (i + .5) / RS) */
    for (let y = 0, i = 0; y < GY; y++) { const ty = Math.floor((y + 0.0) / RS); for (let x = 0; x < GX; x++, i++) m[i] = C[ty * TW + Math.floor(x / RS)]; }
    for (let i = 0; i < n; i++) { a[i] = m[i] ? INF : 0; b[i] = m[i] ? 0 : INF; } edt(a, B); edt(b, B);
    for (let i = 0; i < n; i++) a[i] = (m[i] ? Math.min(40, Math.sqrt(a[i])) - 0.5 : 0.5 - Math.min(40, Math.sqrt(b[i]))) / RS;
    if (sig > 0) { const s = sig * RS, R = Math.min(PADT * RS - 1, Math.ceil(s * 2.4)), K = []; let sum = 0; for (let i = -R; i <= R; i++) { const w = Math.exp(-i * i / (2 * s * s)); K.push(w); sum += w; } for (let i = 0; i < K.length; i++) K[i] /= sum;
      for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { let v = 0; for (let k = -R; k <= R; k++) { const q = x + k; v += K[k + R] * a[y * GX + (q < 0 ? 0 : q >= GX ? GX - 1 : q)]; } t[y * GX + x] = v; }
      for (let y = PADT * RS; y < PADT * RS + NY; y++) for (let x = PADT * RS; x < PADT * RS + NX; x++) { let v = 0; for (let k = -R; k <= R; k++) v += K[k + R] * t[(y + k) * GX + x]; a[y * GX + x] = v; } }
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) out[(y * NX + x) * 4 + ch] = a[(y + PADT * RS) * GX + x + PADT * RS]; }
  /* M's tiles round picture (cx, cy) -> { f: the texture, wall, gap, any } */
  const SOLID = 0, FLOOR = 1, GAP = 2, BRIDGE = 5;
  function shape(M, cx, cy, isle) { const t0 = now(), { MW, MH, G, props } = M, X0 = cx * CH - ML, Y0 = cy * CH - MT, f = new Float32Array(NX * NY * 4); if (!B0) B0 = bufs();
    const tt = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? (M.fill === GAP ? GAP : SOLID) : G[y * MW + x]), solid = (x, y) => tt(x, y) === SOLID && !(x >= 0 && y >= 0 && x < MW && y < MH && props && props.has(y * MW + x));
    field(X0, Y0, solid, isle ? 0.16 : 0.42, f, 0, B0); field(X0, Y0, (x, y) => tt(x, y) === GAP, isle ? 0.06 : 0.12, f, 1, B0); field(X0, Y0, (x, y) => tt(x, y) === BRIDGE, 0, f, 2, B0);
    /* which way a bridge runs: + east and west, - north and south */
    let hor = 0; for (let y = cy * CH; y < cy * CH + CH; y++) for (let x = cx * CH; x < cx * CH + CH; x++) if (tt(x, y) === BRIDGE) { const ns = tt(x, y - 1) === GAP || tt(x, y + 1) === GAP, we = tt(x - 1, y) === GAP || tt(x + 1, y) === GAP; hor += ns && !we ? 1 : we && !ns ? -1 : 0; }
    let walk = false; for (let i = 0; i < NX * NY && !walk; i += 3) if (f[i * 4] < 0 && f[i * 4 + 1] < 0) walk = true;
    ST.shapeMs += now() - t0; return { X0, Y0, f, walk, hor: hor < 0 ? 0 : 1 }; }

  /* ======================= the programs ======================= */
  const HEAD = `#version 300 es
precision highp float; precision highp int; in vec2 vT; out vec4 oC;
uniform sampler2D uF; uniform vec4 uO; /* the picture's corner (tiles), its side (tiles), pixels a tile */ uniform vec4 uX; /* the texture's corner, 1 / its side in tiles */
uniform vec4 uW; /* wall height, its thickness, the drop's height, island */ uniform vec4 uG; /* slab, bridge east-west, land */ uniform vec3 uB1,uB2,uSe,uWa,uDe; uniform vec4 uQ,uT; uniform vec4 uRm[4]; /* a round room: middle, radius, kind */ uniform vec4 uLs[12]; /* channels, gratings, puddles */
uniform vec3 uL,uKey,uSky,uGnd,uRim; float PX; vec3 EM=vec3(0.);
`, COMMON = `
vec4 F(vec2 p){return textureLod(uF,(p-uX.xy)*uX.zw+.5/vec2(${NX}.,${NY}.),0.);}
float fin(float f){return smoothstep(2.0,4.5,PX/f);}
float th(float e,float w,float x){return smoothstep(w-e,w+e,x);}
struct G{vec3 c;float h,g,w;}; /* colour (linear), height (tiles), gloss, water over it */
/* ---- the masonry's shape ---- */
float ruin(vec2 q){ return uT.w*sm(.50,.74,vn(q*.42+vec2(3.7,9.1))); }
float topH(vec2 q){ float r=ruin(q); if(r<=0.)return uW.x; float d=r*(.10+.62*sm(.25,.75,vn(q*1.15+31.))); vec3 c=cel(q*2.6+.25*vn(q*4.)); return uW.x-d+min(1.,r*3.)*(.10*(c.z-.5)-.09*c.x); }
float ribAt(float x){ float u=abs(mod(x-3.5,7.)-3.5); return u; } /* distance from the middle of a brass rib (every seven tiles, where the old one stood) */
float pier(float x){ float u=abs(mod(x+1.75-3.5,3.5)-1.75); return u; } /* a stone pier every three and a half */
vec4 nicheUV(float x,float z){ float c=floor((x-3.5)/3.5),u=x-3.5-(c+.5)*3.5; return vec4(u,z,c,0.); }
float arch(vec2 u,float w,float y0,float y1){ /* a pointed arch: + inside */ float d=w-abs(u.x); if(u.y>y1){ float r=w*2.; vec2 q=vec2(abs(u.x)+w,u.y-y1); d=min(d,r-length(q)); } return min(d,u.y-y0); }
float solidW(vec3 q,float f){ float t=topH(q.xy); float z=q.z,m=0.;
  m+=.075*(1.-sm(.15,.19,z))+.03*(1.-sm(.21,.24,z)); float full=step(uW.x-.02,t); m+=full*(.05*sm(uW.x-.20,uW.x-.17,z)+.035*sm(uW.x-.09,uW.x-.07,z));
  m+=.085*(1.-sm(.17,.20,pier(q.x)))*step(z,uW.x-.14)*uT.y;
  float hi_=f+m; if(uT.z>.5){ vec4 n=nicheUV(q.x,z); if(h11(n.z*3.7+1.)<.62){ float a=arch(n.xy,.40,.30,.62); hi_-=.15*sm(0.,.03,a); } }
  return min(min(hi_,uW.y-f+.5*m),t-z); }
float solid(vec3 q){ vec2 f=F(q.xy).xy; float w=q.z>-.02?solidW(q,f.x):-1.; float e=.02*vn(vec2(q.x*3.,q.z*5.)); float b=min(-q.z,min(-f.y-e+uW.w*.12,uW.y-f.x)); return max(w,b); }
/* courses of dressed blocks on a face: u along, z up. -> distance to the joint, block id, local place */
vec4 course(vec2 u,vec2 s){ float r=floor(u.y/s.y),o=h11(r*1.31+5.)*s.x; float q=floor((u.x+o)/s.x); float x0=q*s.x-o+(h21(vec2(q,r))-.5)*.5*s.x,x1=(q+1.)*s.x-o+(h21(vec2(q+1.,r))-.5)*.5*s.x; if(u.x<x0){q-=1.;x1=x0;x0=q*s.x-o+(h21(vec2(q,r))-.5)*.5*s.x;} else if(u.x>x1){q+=1.;x0=x1;x1=(q+1.)*s.x-o+(h21(vec2(q+1.,r))-.5)*.5*s.x;} vec2 d=vec2(min(u.x-x0,x1-u.x),min(u.y-r*s.y,(r+1.)*s.y-u.y)); float R=.05; float e=d.x<R&&d.y<R?R-length(R-d):min(d.x,d.y); return vec4(e,h21(vec2(q,r)+3.),q,r); }
vec3 brass(float k){ return ramp(vec3(.10,.065,.025),vec3(.42,.29,.105),vec3(.95,.76,.40),k); }
vec3 verd(float k){ return ramp(vec3(.03,.10,.085),vec3(.10,.30,.24),vec3(.32,.55,.44),k); }
vec3 weedC(float k){ return ramp(vec3(.010,.028,.018),vec3(.045,.095,.040),vec3(.15,.21,.085),k); }
/* the net of light on a shallow bed */
float net(vec2 p){ vec2 q=p+.35*vec2(vn(p*1.7),vn(p*1.7+5.)); vec3 c=cel(q*2.3); return pow(1.-sm(0.,.22,c.y-c.x),2.)*sm(.42,.70,vn(p*.9+3.)); }
`, MAIN = `
void main(){ PX=uO.w; vec2 uv=vec2(vT.x,1.-vT.y); vec2 p=uO.xy+uv*uO.z; float x=p.x,s=p.y; vec4 f0=F(p);
  float zg=-uW.z; vec3 P=vec3(p,0.); vec3 n=vec3(0.,0.,1.); int hit=0; /* 0 floor, 1 face, 2 top, 3 the black water behind the walls, 4 the drop's face, 5 nothing */
  float z0=F(vec2(x,s+.55)).x>0.?uW.x:.55; bool quick=max(f0.x,max(F(vec2(x,s+z0*.5)).x,F(vec2(x,s+z0)).x))<-z0*.5-.12&&f0.y<-.1;
  if(!quick){ float z=z0+.01; bool in_=false; for(int i=0;i<56;i++){ float d=solid(vec3(x,s+z,z)); if(d>0.){in_=true;break;} float st=clamp(-d*.62,.022,F(vec2(x,s+z)).x>-.12?.055:.4); if(z>0.&&z-st<0.)st=z+.0005; z-=st; if(z<-1.35)break; }
    if(in_){ float a=z,b=z+.03; for(int i=0;i<5;i++){ float m=(a+b)*.5; if(solid(vec3(x,s+m,m))>0.)a=m; else b=m; } z=a; P=vec3(x,s+z,z); vec2 fp=F(P.xy).xy;
        if(z<=.004&&z>-.02&&fp.x<.0){ hit=0; P.z=0.; } else { float e=.022; vec2 k=vec2(1.,-1.); n=-normalize(k.xyy*solid(P+k.xyy*e)+k.yyx*solid(P+k.yyx*e)+k.yxy*solid(P+k.yxy*e)+k.xxx*solid(P+k.xxx*e)); hit=n.z>.72?2:1; if(hit==2&&P.z<.45&&P.z>0.&&fp.x<.14)hit=1; if(hit==1&&fp.x>.10&&fp.x<uW.y-.10&&topH(P.xy)-P.z<.06)hit=2; if(z<-.02&&fp.y>-.4&&fp.x<uW.y-.3)hit=4; if(hit==1&&P.z<.02&&fp.x<-.02&&n.z>.5)hit=0; } }
    else { vec2 fq=F(vec2(x,s-1.)).xy; hit=max(f0.x,fq.x)>uW.y-.35&&f0.y<0.?3:5; P=vec3(x,s+(hit==3?-1.1:0.),hit==3?-1.1:0.); } }
  if(uW.w>.5&&hit==4)hit=5; if(uW.w>.5&&hit==5&&f0.y<.10)hit=0;
  vec3 col=vec3(0.),em=vec3(0.); float al=1.,h=0.,gl=0.,wa=0.,oc=1.,me=0.; vec2 fp=F(P.xy).xy;
  if(hit==0){ G g; if(f0.z>.0)g=bridgeG(P.xy,-fp.y); else g=floorG(P.xy,-fp.x,-fp.y,f0.z); em=EM; col=g.c;h=g.h;gl=g.g;wa=g.w; float d=max(0.,-fp.x); oc=mix(.38,1.,1.-exp(-d*3.4))*mix(.80,1.,1.-exp(-d*1.1)); }
  else if(hit==1||hit==4){ G g=faceG(P,n,hit==4,fp); col=g.c;h=g.h;gl=g.g;me=g.w; oc=hit==4?mix(.95,.35,sat(-P.z/uW.z)):mix(.62,1.,sm(0.,.35,P.z)); if(fp.x>uW.y*.6)oc*=mix(.55,.10,sat((uW.x-P.z)/(uW.x+1.0))); if(uT.z>.5){} }
  else if(hit==2){ G g=topG(P,fp.x); col=g.c;h=g.h;gl=g.g; }
  else if(hit==3){ float r=vn(P.xy*vec2(1.3,3.4)+vec2(0.,2.*vn(P.xy*.7)));float far=sat((fp.x-uW.y)*.7); col=uDe*(.65+.75*sm(.45,.8,r)*(1.-far*.6)); float ed=fp.x-uW.y; col*=1.+.5*sm(.55,.9,fb(P.xy*vec2(.8,2.6)+7.))*(1.-far); col+=vec3(.16,.24,.24)*(1.-sm(.02,.10,ed+.06*vn(P.xy*4.)))*.6; oC=vec4(pow(col*(1.+col*.12)/(1.+col*.42),vec3(1./2.2)),1.); return; }
  else { /* the open drop: only the line of foam at the wall's foot is ours */ float foot=99.; float d=F(vec2(x,s-uW.z)).y; float fo=(1.-sm(.02,.09,abs(d-.03+.05*vn(p*4.))))*step(.0,f0.y)*step(uW.w,.5)*.75; float sh_=exp(-max(d,0.)*2.6)*.5*step(uW.w,.5)*step(0.,f0.y); vec3 fc=vec3(.80,.93,.92); oC=vec4(fc*fo,fo)+vec4(vec3(.0,.02,.03),1.)*sh_*(1.-fo); return; }
  /* ---- the relief in the light */
  vec3 dx=vec3(dFdx(P.x),dFdx(P.y),dFdx(P.z)),dy=vec3(dFdy(P.x),dFdy(P.y),dFdy(P.z)); float px1=1.6/PX; { vec2 gr=vec2(dFdx(h),-dFdy(h))*PX; float l=length(gr); gr*=l>7.?0.:min(1.,.95/max(l,.001)); if(hit==0||hit==2)n=normalize(n-vec3(gr,0.)); else n=normalize(n-vec3(gr.x,0.,-gr.y)*.9); }
  float ndl=dot(n,uL); float sh=1.; { vec3 q0=P+n*.02; for(int i=1;i<10;i++){ float t=.155*float(i); vec3 q=q0+uL*t; if(q.z>uW.x||q.z<0.)break; float f=F(q.xy).x,w=min(f,uW.y-f); if(hit!=0&&w>-.1&&t<.2)continue; sh=min(sh,sat(.5-min(w,topH(q.xy)-q.z)/(.05+.20*t))); } }
  /* the light comes through broken vaults: broad pools of it, never even */
  float pool=mix(.62,1.12,sm(.34,.66,fb(P.xy*.21+vec2(4.,11.))));
  float lit=sm(-.18,.62,ndl)*sh; vec3 amb=mix(uGnd,uSky,sat(n.z*.5+.5)); vec3 V=vec3(0.,.695,.719); vec3 H=normalize(uL+V); float ro=mix(.85,.12,gl); float r2=ro*ro; float sp=min(4.,.25/(r2*r2)*pow(sat(dot(n,H)),2./(r2*r2)-1.9))*(1.-.55*ro);
  float fr=pow(1.-sat(dot(n,V)),4.); vec3 dif=col*(1.-me),F0=mix(vec3(.04),col,me);
  vec3 c=dif*(uKey*lit*pool+amb*mix(.30,1.,oc))*mix(.62,1.,oc); c+=F0*uKey*sp*sh*pool; { vec3 rf=reflect(-V,n); vec3 env=mix(uGnd,uSky*1.5,sm(-.2,.5,rf.z))+uKey*.8*sm(.72,.97,dot(rf,uL)); c+=env*mix(F0*(1.-ro*.75),vec3(gl),fr)*mix(.4,1.,oc)*(me>.01?1.:.7); }
  /* standing water: it holds the sky between the ribs of the vault */
  if(wa>.01){ vec2 q=P.xy; q.x+=.10*(vn(q*vec2(2.,9.))-.5); float k=sm(.50,.62,vn(q*vec2(.75,.95)+vec2(1.7,6.))*.62+fb(q*vec2(1.3,1.9)+2.)*.38); float rp=sin(q.y*23.+vn(q*2.1)*9.)*.5+.5; vec3 rfl=uSky*(.03+.34*k*(.70+.30*rp)); float gli=sm(.80,.90,vn(q*vec2(3.1,17.)+3.))*sm(.55,.75,vn(q*1.3+8.)); c=mix(c,c*.72+rfl*.8+vec3(.30,.42,.40)*gli*.5,wa*mix(.40,1.,oc)); }
  c+=uRim*pow(1.-sat(dot(n,V)),2.6)*sm(-.1,.7,dot(n,normalize(vec3(.35,-.72,.62))))*.12*oc; c+=em;
  c=c*(1.+c*.12)/(1.+c*.42); c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.42); oC=vec4(c,1.)*al; }`;

  /* ---- the stone lands: worn flags in courses or rings, silt, shells, inlaid tile, carved graves; coursed limestone walls ---- */
  const MASON = `
struct Sl{float e;vec2 id,l,s;};
float rnY(float r){return (r+(h11(r*1.7+3.)-.5)*.42)*uG.y;} float rnX(float q,float r){return (q+(h21(vec2(q,r)+.5)-.5)*.62)*uG.x-h11(r+7.)*uG.x;}
Sl cut(vec2 p,vec2 a,vec2 b,vec2 id){ float k=h21(id+9.3); vec2 s=b-a; float m1=a.x+s.x*(.36+.28*h21(id+1.1)),m2=a.y+s.y*(.36+.28*h21(id+2.2)); float o=0.;
  if(k<.24||k>.90){ if(p.x<m1)b.x=m1; else {a.x=m1;o+=.25;} } if((k>.24&&k<.44)||k>.90){ if(p.y<m2)b.y=m2; else {a.y=m2;o+=.5;} }
  vec2 d=min(p-a,b-p); float R=.10+.10*h21(id+o+4.); float e=d.x<R&&d.y<R?R-length(R-d):min(d.x,d.y); return Sl(e,id+o,p-a,b-a); }
Sl slab(vec2 p){ float r=floor(p.y/uG.y); if(p.y<rnY(r))r-=1.; else if(p.y>=rnY(r+1.))r+=1.; float q=floor(p.x/uG.x+h11(r+7.)); if(p.x<rnX(q,r))q-=1.; else if(p.x>=rnX(q+1.,r))q+=1.; return cut(p,vec2(rnX(q,r),rnY(r)),vec2(rnX(q+1.,r),rnY(r+1.)),vec2(q,r)); }
Sl slabR(vec2 p){ float R=length(p),a=atan(p.y,p.x)/6.2832+.5; float r=max(0.,floor(R/uG.y)); if(R<rnY(r)&&r>0.)r-=1.; else if(R>=rnY(r+1.))r+=1.; float y0=r<.5?0.:rnY(r),y1=rnY(r+1.),rm=(y0+y1)*.5; float nn=max(5.,floor(6.2832*rm/uG.x+.5)); float o=h11(r*3.1+1.),u=(a+o)*nn,q=floor(u); q=mod(q,nn); float w=6.2832*R/nn; vec2 pp=vec2(fract(u)*w,R); return cut(pp,vec2(0.,y0),vec2(w,y1),vec2(q,r+71.)); }
`, STONE = `
/* a small mark carved or inlaid in a slab: 0 a bell, 1 a cross, 2 a wave; + inside */
float bellS(vec2 u){ float y=u.y; float w=.10+.16*sm(.25,-.28,y)+.06*sm(-.18,-.30,y); float d=min(w-abs(u.x),min(y+.30,.30-y)); d=max(d,.045-length(u-vec2(0.,-.35))); return max(d,.05-abs(length(u-vec2(0.,.34))-.03)-.02); }
float crossS(vec2 u){ float a=min(.055+.05*sm(.2,.42,abs(u.y))-abs(u.x),.44-abs(u.y)),b=min(.055+.05*sm(.1,.27,abs(u.x))-abs(u.y-.12),.28-abs(u.x)); float ring=.028-abs(length(u-vec2(0.,.12))-.17); return max(max(a,b),ring); }
G floorG(vec2 p,float dw,float dg,float br){ G g=G(vec3(0.),0.,0.,0.); vec2 w=p+.055*(vec2(vn(p*2.7),vn(p*2.7+9.))-.5)+.018*(vec2(vn(p*11.),vn(p*11.+9.))-.5);
  float a=fb(p*.45+3.),b=fb(p*1.7+7.),c3=fb(p*6.3); Sl s; float ring=9.,rr=0.; vec4 room=vec4(0.);
  { bool R=false; for(int i=0;i<4;i++){ if(uRm[i].z>0.){ float r=length(p-uRm[i].xy); if(r<uRm[i].z){R=true;room=uRm[i];rr=r;} } } if(R&&room.w>.5)s=slabR(w-room.xy); else s=slab(w); }
  float hid=h21(s.id*1.7+5.),h2=h21(s.id*2.3+11.);
  /* the slab: its own tone, a tilt, a dished top, chipped edges, pits, a crack */
  float chip=sm(.60,.80,vn(p*4.3+s.id*3.))*.085*uQ.w*sm(.30,.0,s.e)+.018*vn(p*15.); float e=s.e-chip; vec2 lc=s.l/s.s-.5; float jw=(.004+.020*h2+.030*sm(.45,.85,vn(p*1.9+13.)))*uQ.w;
  float in_=sm(jw,jw+.040,e); vec3 st=mix(uB1,uB2,sat(hid*1.05+a*.6-.33)); st*=.70+.52*c3; st=mix(st,st*vec3(1.16,1.03,.84),sm(.40,.68,b)*.62); st=mix(st,st*vec3(.80,.97,1.06),sm(.50,.74,fb(p*1.05+61.))*.7); st*=1.+(vn(p*34.)-.5)*.22*fin(34.);
  { float an=(hid-.5)*1.2+(h2<.5?0.:1.57); vec2 t2=vec2(p.x*cos(an)+p.y*sin(an),-p.x*sin(an)+p.y*cos(an)); float tl=vn(vec2(t2.x*2.2,t2.y*24.)+s.id*9.); st*=1.+(tl-.5)*.13*fin(24.); g.h+=tl*.006*fin(24.); } { float rim=sm(.0,.17,e+.05*(c3-.5)); st*=mix(.60,1.,rim); st+=st*.30*sm(.02,.05,e)*(1.-sm(.05,.11,e)); } 
  { vec3 ce=cel(p*5.2+s.id); float pit=(1.-sm(.05,.13,ce.x))*step(.74,ce.z); st*=1.-.34*pit; g.h-=pit*.010; } 
  g.h+=in_*.030+.045*sqrt(sm(.0,.16,e))+hid*.05+dot(lc,vec2(h2-.5,hid-.5))*.12+(b-.5)*.085+c3*.030; g.g=.10+.14*sm(.4,.7,a);
  float ck=0.; if(h2>.80&&s.e>.03){ float t=rg(p*.62+s.id*7.); ck=sm(.855,.90,t)*sm(.0,.1,s.e); } st*=1.-.62*ck; g.h-=ck*.030;
  /* here and there a slab of faded inlaid tile, or a carved grave */
  float spec=h21(s.id+21.7); bool big=min(s.s.x,s.s.y)>.85; float wear=sm(.38,.66,fb(p*1.3+31.));
  if(big&&spec<.085){ vec2 n2=max(vec2(2.),floor(s.s/.36+.5)),u=s.l/s.s*n2,i=floor(u),f=fract(u)-.5; float te=.5-max(abs(f.x),abs(f.y)); float t=mod(i.x+i.y,2.); vec3 A=vec3(.055,.185,.185),B=vec3(.36,.335,.245),C=vec3(.26,.115,.055); float q=length(abs(f)-.5)-.36; float m=t<.5?sm(-.02,.03,q):sm(.03,-.02,abs(length(f)-.24)-.055); vec3 tc=mix(t<.5?B:A,t<.5?A:C,m); tc*=.75+.5*h21(i+s.id*5.); float on=sm(.10,.16,s.e)*(1.-wear*.85)*step(.10,h21(i*1.3+s.id)); st=mix(st,tc*(.8+.4*c3),on*.80); st*=mix(1.,.45,on*(1.-sm(.02,.06,te))); g.h+=on*sm(.02,.08,te)*.018; g.g=mix(g.g,.45,on); }
  else if(big&&spec<.17){ vec2 u=(s.l/s.s-.5); bool land=s.s.x>s.s.y; vec2 v=land?vec2(u.y*s.s.y,u.x*s.s.x):vec2(u.x*s.s.x,-u.y*s.s.y); vec2 hs=(land?s.s.yx:s.s)*.5; float bd=min(hs.x-abs(v.x),hs.y-abs(v.y)); float gr=.016-abs(bd-.17); float m=spec<.13?bellS(v/1.05-vec2(0.,.05)):crossS(v/1.0-vec2(0.,.02)); float li=(.014-abs(fract((v.y+.36*hs.y)/.11)*.11-.055))*step(v.y,-hs.y*.42)*step(.24,bd)*step(.35,h21(floor(vec2(v.x*13.,v.y/.11)))); float k=max(max(sm(-.012,.010,gr),sm(-.012,.012,m)*step(.2,bd)),sm(-.006,.004,li)*step(-10.,li)*step(v.y,-hs.y*.42)); k*=1.-wear*.7; st*=1.-.50*k; g.h-=k*.034; }
  /* in the middle of a round room a great roundel: rings of inlay round one of four old figures, worn and broken */
  if(room.z>0.&&room.w>1.5&&rr<room.w+.75){ float R0=room.w,t=rr+.02*(vn(p*3.)-.5),an=atan(p.y-room.y,p.x-room.x),kd=floor(h21(floor(room.xy))*4.); float wr=sm(.36,.62,fb(p*.95+13.)*.75+c3*.25),on=1.-wr*.80; vec2 q=(p-room.xy)/R0;
    vec3 pale=uB1*vec3(1.02,.98,.86)*(.72+.5*c3),dark=vec3(.050,.095,.100)*(.7+.7*c3),ochre=vec3(.27,.145,.062)*(.6+.7*c3); vec3 cc=pale; float jn=0.,br=0.,dep=0.;
    if(t<R0){ float r_=t/R0; /* one great disc in a few segments, its figure in dark stone */ float sg=abs(fract(an/6.2832*3.+h11(kd)*.7)-.5)*2.; jn=1.-sm(.006,.020,abs((1.-sg)*t*1.05)); float fg=0.;
      if(kd<1.){ float a8=mod(an+3.1416/8.,.7854)-.3927,l=mod(floor((an+3.1416/8.)/.7854),2.)<.5?.92:.60; float w_=.20*(1.-r_/l); fg=sm(-.012,.012,w_-abs(a8)*r_)*step(r_,l); float hf=step(0.,a8); cc=mix(cc,mix(dark,ochre*1.1+.03,hf),fg); br=1.-sm(.010,.020,abs(r_-.30)-.004); }
      else if(kd<2.){ float b_=bellS(vec2(q.x,-q.y)*.52+vec2(0.,.03)); fg=sm(-.006,.008,b_); cc=mix(cc,dark,fg); br=1.-sm(.010,.022,abs(r_-.84)-.006); fg=max(fg,br); }
      else if(kd<3.){ float w_=sin(an*3.+r_*5.5); float f1=sm(.05,.16,w_),f2=sm(.62,.72,w_); cc=mix(cc,mix(dark,vec3(.07,.21,.20)*(.7+.6*c3),f2),f1); fg=f1; br=1.-sm(.012,.024,abs(r_-.22)-.006); }
      else { float a6=mod(an,1.0472)-.5236; float pt=abs(length(vec2(cos(a6),sin(a6))*r_-vec2(.46,0.))-.30); float p2=abs(length(vec2(cos(a6),sin(a6))*r_-vec2(.62,0.))-.22); fg=max(1.-sm(.018,.034,pt),1.-sm(.014,.030,p2)); cc=mix(cc,dark,fg); br=1.-sm(.012,.024,abs(r_-.93)-.004); }
      dep=fg; }
    else { float n=floor(6.2832*(R0+.36)/.36+.5),uu=(an/6.2832+.5)*n,f=fract(uu)-.5,tb=.26-abs(t-R0-.34),dm=abs(f)+abs(t-R0-.34)/.52; cc=mix(dark*1.1,pale*.95,sm(.47,.43,dm)); cc=mix(cc,mix(ochre,vec3(.06,.20,.19)*(.7+.6*c3),step(.5,fract(floor(uu)*.5+.1))),sm(.20,.15,dm)); cc*=.78+.44*h11(floor(uu)); cc=mix(cc,pale*.8,1.-sm(-.01,.01,tb)); jn=max(1.-sm(.004,.018,(.5-abs(f))*.36),1.-sm(.004,.02,abs(tb))); br=max(1.-sm(.016,.030,abs(t-R0-.02)),1.-sm(.016,.030,abs(t-R0-.67))); if(h11(floor(uu)*1.7+room.x)<.16)on*=.12; }
    on*=sm(R0+.75,R0+.70,t); br*=step(.22,vn(vec2(an*5.,1.))); vec3 mb=mix(brass(.30+.45*b),verd(.35+.5*c3),sm(.35,.6,fb(p*2.1+5.))); cc=mix(cc,mb,br); cc=mix(cc,uSe,jn*.85); float wh=sm(.0,.4,on); st=mix(st,cc,on*.92); in_=mix(in_,1.,wh*.97); ck*=1.-.4*wh; g.h=mix(g.h,.05-jn*.02+dep*.006+br*.010+c3*.02+(b-.5)*.05,wh); g.g=mix(g.g,.34,on*.7); st*=1.-.62*ck*wh; }
  /* the joints: black silt, green slime, broken shell */
  vec3 jo=uSe*(.6+.9*b); jo=mix(jo,weedC(sat(.02+.75*c3)),sm(.50,.70,fb(p*.6+50.)+.05*uQ.y)*uQ.y*.75); vec3 sh3=cel(p*13.); jo=mix(jo,vec3(.30,.28,.215),(1.-sm(.10,.24,sh3.x))*step(.88,sh3.z)*fin(13.)); g.c=mix(jo,st,in_);
  /* near the walls the tide's black stain, and slime creeping out of the corners */
  float nw=exp(-max(dw,0.)*1.15),tide=sm(.30,.95,nw+(a-.5)*.9)*uT.x; g.c*=mix(vec3(1.),vec3(.40,.46,.47),tide*.72);
  float slime=sm(.52,.70,nw*.55+fb(p*1.25+17.)*.72-.10+.10*(1.-in_))*uQ.y; vec3 wd=weedC(sat(fb(p*5.)*1.25-.12+vn(p*21.)*.22)); g.c=mix(g.c,wd,slime*.88); g.h+=slime*(.018+.03*vn(p*13.)); g.g=mix(g.g,.34,slime);
  /* silt: fine and pale, drifted into corners and hollows, rippled by the tide */
  float sl=sm(.54,.70,fb(p*.62+vec2(20.,4.))*.80+nw*.34+(1.-in_)*.07-hid*.08+.06*(b-.5)-.10*(1.-uQ.z)); float rp=sin(p.y*15.+p.x*4.+fb(p*1.1)*9.); vec3 si=mix(vec3(.155,.165,.130),vec3(.33,.315,.235),sat(.35+.45*b+.16*rp)); si*=1.+(vn(p*42.)-.5)*.28*fin(42.); { vec3 q=cel(p*4.1+3.); float m=(1.-sm(.05,.10,q.x))*step(.80,q.z); si=mix(si,mix(vec3(.62,.58,.47),vec3(.06,.08,.08),step(.93,q.z)),m); } g.c=mix(g.c,si,sl*.93); g.h=mix(g.h,.045+.010*rp+b*.05,sl); g.g=mix(g.g,.10,sl);
  /* standing water in what has sunk */
  float lv=fb(p*.30+vec2(41.,7.))*.78+fb(p*1.15+3.)*.22-hid*.035-.030*in_+nw*.05; float hi2=mix(.72,.50,uQ.x); float damp=sm(hi2-.13,hi2-.01,lv),wt=sm(hi2,hi2+.020,lv); g.c*=mix(1.,.62,damp); g.g=mix(g.g,.50,damp*(1.-sl*.6)); g.c=mix(g.c,g.c*vec3(.34,.56,.58)+vec3(.003,.012,.014),wt); g.c+=vec3(.05,.12,.11)*net(p)*wt*.30; g.h=mix(g.h,.012*g.h,wt); g.w=wt; float ln=wt*(1.-sm(hi2+.022,hi2+.040,lv)); g.c+=vec3(.05,.085,.08)*ln*sm(.35,.6,vn(p*2.3));
  /* the edge of a drop: a kerb of long stones, worn round */
  if(dg<.42&&uW.w<.5){ float u=abs(dFdx(dg))>abs(dFdy(dg))?p.y:p.x; float k=sm(.36,.34,dg); float q=fract(u/.95+h11(floor(u/.95))*.0),ed=min(min(q,1.-q)*.95,.35-dg); vec3 kc=mix(uB1,uB1*1.12,h11(floor(u/.95)))*(.8+.35*c3); kc*=mix(.35,1.,sm(.01,.05,ed)); g.c=mix(g.c,kc,k); g.h=mix(g.h,.06*sm(0.,.07,ed)+.02*c3-.10*sm(.10,.0,dg),k); g.w*=1.-k; g.g=mix(g.g,.35,k); g.c=mix(g.c,vec3(.62,.72,.68),(1.-sm(.015,.05,dg))*.5*k); }
  return g; }
`,
  WALLS = `
G faceG(vec3 P,vec3 n,bool drop,vec2 fp){ G g=G(vec3(0.),0.,.12,0.); vec2 u=vec2(P.x,P.z+2.); float b=fb(P.xz*2.3+3.),c3=fb(P.xz*8.),a=fb(vec2(P.x*.5,P.z*.6)+9.); vec4 k=course(u+.012*(vec2(vn(u*9.),vn(u*9.+4.))-.5),vec2(.82,.2875)); float e=k.x-.022*sm(.5,.8,vn(u*7.)); float in_=sm(.004,.030,e);
  vec3 st=uWa*(.72+.42*k.y)*(.80+.40*c3); st=mix(st,st*vec3(1.14,1.02,.84),sm(.4,.7,b)*.6); st*=1.+(vn(P.xz*31.)-.5)*.16*fin(31.); { vec3 ce=cel(u*6.+k.y*9.); float pit=(1.-sm(.05,.14,ce.x))*step(.70,ce.z); st*=1.-.35*pit; g.h-=pit*.012; }
  g.h+=in_*.034+k.y*.018+(b-.5)*.03+c3*.008; g.c=mix(mix(uSe*.8,st*.30,.55),st*mix(.72,1.,sm(.0,.13,e)),in_);
  float z=P.z; bool back=fp.x>uW.y*.55;
  /* the niche: a dark hollow, now and then light leaking in from the drowned side */
  if(!drop&&!back&&uT.z>.5){ vec4 q=nicheUV(P.x,z); if(h11(q.z*3.7+1.)<.62){ float ar=arch(q.xy,.40,.30,.62); float rim=1.-sm(.0,.05,abs(ar+.045)-.015); g.c=mix(g.c,uWa*1.10*(.8+.4*c3),rim*.85); g.h+=rim*.022; if(ar>0.){ g.c*=mix(1.,.34,sm(0.,.12,ar)); float mu=.018-abs(q.x); mu=max(mu,.018-abs(abs(q.x)-.0)); float tr=max(.022-abs(q.x),.020-abs(length(q.xy-vec2(0.,.70))-.12)); vec3 deep=mix(vec3(.004,.020,.024),vec3(.05,.24,.24),sm(.9,.25,z)*.35+.25*sm(.5,.9,h11(q.z+4.))); float gl2=sm(.05,.09,ar); vec3 wn=mix(deep,uWa*.75*(.7+.5*c3),sm(-.006,.008,tr)); g.c=mix(g.c,wn,gl2); g.h+=gl2*sm(-.01,.012,tr)*.03; } } }
  /* the brass rib */
  float r=ribAt(P.x); if(uT.y>.5&&!back&&r<.17){ float kk=1.-sm(.150,.165,r); float bd=sm(.028,.02,abs(fract(z/.36+.2)-.5)*.36-.012); float w=fb(vec2(P.x*7.,z*3.)); vec3 m=brass(sat(.40+.42*w+.4*bd-1.3*r)); m=mix(m,verd(sat(.35+.6*c3)),sm(.46,.66,fb(vec2(P.x*5.+3.,z*2.5))+.22*(1.-sm(.1,.7,z)))); vec2 rv=vec2(r-.095,(fract(z/.18)-.5)*.18); float rvt=1.-sm(.020,.032,length(rv)); m=mix(m,m*1.9,rvt); g.c=mix(g.c,m,kk); g.h=mix(g.h,.05*sqrt(sat(1.-r*r/.029))+.03*bd+.02*rvt,kk); g.g=mix(g.g,.55,kk); g.w=kk*.65; }
  /* water running down, lime under the joints; the black of the tide with its ragged line, and green bloom over it */
  float rn_=sm(.56,.74,vn(vec2(P.x*7.,z*.6+3.))); g.c*=1.-.26*rn_; float tl=.36+.14*(vn(vec2(P.x*1.7,2.))-.5)+.05*(vn(vec2(P.x*9.,5.))-.5); if(drop)tl=-.12+.10*(a-.5); float ti=sm(tl+.05,tl-.05,z)*uT.x; if(!drop||z<-.05){ g.c=mix(g.c,g.c*vec3(.20,.25,.26)+vec3(.002,.005,.006),ti*.92); g.g=mix(g.g,.52,ti); float bl=sm(.0,.05,z-tl)*sm(.22,.06,z-tl)*sm(.35,.65,b); g.c=mix(g.c,weedC(.5+.4*c3)*vec3(.9,1.15,1.2),bl*.62*uQ.y); }
  /* barnacles in the tide's black, weed at the foot */
  { vec3 ce=cel(u*8.5); float ba=sm(.50,.70,fb(u*1.9+13.))*ti; float s2=.5-.5*sm(.0,.32,ce.x); float on=ba*step(.42,ce.z)*(1.-sm(.27,.34,ce.x)); vec3 bc=mix(vec3(.46,.47,.40),vec3(.05,.07,.07),1.-sm(.05,.10,ce.x)); g.c=mix(g.c,bc*(.65+.5*ce.z),on*.88); g.h+=on*(.34-ce.x)*.10; }
  { float x=P.x*13.,i=floor(x),l=(.12+.36*h11(i*1.3+3.))*sm(.36,.62,vn(vec2(P.x*.9,7.)))*uQ.y; float zz=drop?z+uW.z:z; float q=zz/max(l,.01),c=abs(fract(x)-.5+.22*sin(zz*21.+i)); if(l>.03&&q<1.&&c<.40*(1.-q*.7)){ g.c=weedC(sat(.25+.65*q+.3*h11(i)))*1.15; g.h+=.03*(.4-c); g.g=.5; } }
  if(back&&!drop)g.c*=.60; return g; }
G topG(vec3 P,float f){ vec2 p=P.xy; G g=G(vec3(0.),0.,.12,0.); float b=fb(p*1.9+3.),c3=fb(p*7.),low=uW.x-P.z,d=f; vec2 e1=vec2(.09,0.); vec2 gd=vec2(F(p+e1).x-F(p-e1).x,F(p+e1.yx).x-F(p-e1.yx).x); float al_=abs(gd.x)>abs(gd.y)?p.y:p.x;
  /* long coping stones along both edges, mortar and rubble between them */
  float side=step(uW.y*.5,f),ff=side>.5?uW.y-f:f,cw=.36+.03*vn(vec2(al_*3.,side)); vec2 kk=vec2(al_+side*.37,.0); float q0=floor(kk.x/.78),j0=q0*.78+(h11(q0+side*7.)-.5)*.26,j1=(q0+1.)*.78+(h11(q0+1.+side*7.)-.5)*.26; if(kk.x<j0){q0-=1.;j1=j0;j0-=.78;} else if(kk.x>j1){q0+=1.;j0=j1;j1+=.78;} float id=h11(q0*1.7+side*3.+.3),e=min(min(kk.x-j0,j1-kk.x),min(ff+.02,cw-ff))-.018*vn(p*8.); float in_=sm(.004,.035,e);
  vec3 ce=cel(p*4.3+.25*vn(p*5.)); float s2=sm(.02,.16,ce.y-ce.x); vec3 wt=uWa*vec3(.50,.54,.53); vec3 st=wt*(.72+.60*id)*(.64+.66*c3); st=mix(st,st*vec3(1.16,1.03,.82),sm(.4,.7,b)*.6); st*=mix(.62,1.,sm(0.,.13,e)); st*=1.+(vn(p*31.)-.5)*.2*fin(31.); vec3 ru=mix(mix(uSe,vec3(.07,.075,.055),.6),wt*(.42+.55*ce.z)*(.6+.7*c3),s2); g.c=mix(ru,st,in_); g.h=mix(s2*.05+ce.z*.05-.05,.05*sqrt(sm(0.,.10,e))+id*.05+b*.06+c3*.03,in_);
  if(low>.06){ vec3 c4=cel(p*2.6+.25*vn(p*4.)); float s3=sm(.02,.13,c4.y-c4.x),k=sm(.05,.12,low); g.c=mix(g.c,mix(uSe*.6,wt*(.55+.7*c4.z)*(.6+.7*c3),s3),k); g.h=mix(g.h,s3*.05+c3*.04+b*.05,k); g.c*=mix(1.,.62,sat(low*1.1)); }
  float ms=sm(.52,.70,fb(p*1.1+27.)*.9+.10*(1.-in_)+.02)*uQ.y; g.c=mix(g.c,weedC(sat(fb(p*6.)*1.35-.08+.2*vn(p*23.)))*1.25,ms*.85); g.h+=ms*(.02+.03*vn(p*12.)); g.c*=mix(.85,1.,sm(.0,.5,b)); g.c*=mix(1.,.50,sm(uW.y*.45,uW.y,d)); return g; }`;


  /* ---- the foundry: riveted plate, slate and brick, brass inlay on its six-tile lines, gratings over the black sea, casting channels that still glow, soot, rust, slag */
  const FOUNDRY = `
float rivetRow(vec2 l,vec2 s,float o,float stp,out vec2 q){ vec2 c=min(l,s-l); bool ho=c.y<c.x; float al=ho?l.x:l.y,le=ho?s.x:s.y,n=max(1.,floor((le-2.*o)/stp+.5)),w=(le-2.*o)/n; float k=clamp(floor((al-o)/w+.5),0.,n); q=vec2(al-o-k*w,(ho?c.y:c.x)-o); return length(q); }
vec3 iron(float t,float ru){ vec3 a=ramp(vec3(.020,.024,.028),vec3(.075,.086,.094),vec3(.20,.225,.235),t); vec3 b=ramp(vec3(.045,.018,.008),vec3(.17,.072,.026),vec3(.36,.185,.075),t); return mix(a,b,ru); }
G floorG(vec2 p,float dw,float dg,float br){ G g=G(vec3(0.),0.,0.,0.); float a=fb(p*.45+3.),b=fb(p*1.7+7.),c3=fb(p*6.3); Sl s=slab(p); float hid=h21(s.id*1.7+5.),h2=h21(s.id*2.3+11.),ed=exp(-max(min(dw,dg),0.)*1.3);
  float ru=sm(.50,.70,fb(p*.95+31.)*.8+.22*ed+.10*(c3-.5)); vec3 c; float h=0.,gl=.3; float ty=h21(s.id+3.9);
  if(ty<.52){ /* iron plate */ float e=s.e; float in_=sm(.006,.026,e); vec2 q; float rv=rivetRow(s.l,s.s,.105,.34,q); float rr=1.-sm(.030,.044,rv); float t=.36+.30*(hid-.5)+.42*(b-.5)+.24*(c3-.5); float scr=sm(.70,.80,vn(vec2(p.x*2.+p.y*3.,p.y*34.-p.x*27.)*.6)); t+=.16*scr*sm(.45,.6,a);
    float tr=0.; if(h2>.45){ vec2 u=p/.155; u=vec2(u.x+u.y,u.x-u.y)*.5; vec2 i=floor(u),f=fract(u)-.5; float dr=mod(i.x+i.y,2.); f=dr<.5?f:f.yx; tr=sm(.10,.02,abs(f.x)-.02)*sm(.40,.34,abs(f.y)); tr*=step(.17,s.e)*(1.-.6*sm(.45,.7,a)); }
    float rs=sat(ru*1.2+sm(.055,.10,.11-abs(rv-.05))*.35*sm(.4,.6,c3)+(1.-sm(.0,.10,e))*.5*sm(.35,.6,b)); c=iron(sat(t+.22*tr),rs*.92); c*=mix(.55,1.,sm(.0,.10,e)); c=mix(c,iron(sat(t+.32),rs*.5),rr); h=in_*.03+rr*.030*sqrt(sat(1.-rv*rv/.0019))+tr*.018+(hid-.5)*.03+dot(s.l/s.s-.5,vec2(h2-.5,hid-.5))*.05+c3*.010*(1.+rs); gl=mix(.50,.14,rs); c=mix(uSe*.4,c,in_); }
  else if(ty<.76){ /* slate */ float jw=.010+.02*h2,in_=sm(jw,jw+.04,s.e-.035*sm(.5,.8,vn(p*5.))); float ly=vn(vec2(p.x*1.3+s.id.x*7.,p.y*9.+3.*vn(p*1.2))); vec3 st=mix(uB1*vec3(.70,.78,.86),uB2*vec3(.72,.76,.80),hid)*(.55+.5*c3+.35*ly); st=mix(st,st*vec3(1.2,.98,.76),sm(.45,.7,b)*.6); st*=mix(.6,1.,sm(.0,.16,s.e)); c=mix(uSe*.6,st,in_); h=in_*.03+.04*sqrt(sm(0.,.14,s.e))+floor(ly*4.)*.012+c3*.02+(hid-.5)*.05; gl=.30; }
  else { /* brick */ float R=.158,W_=.335,rw=floor(p.y/R),o=mod(rw,2.)*.5; vec2 u=vec2(p.x/W_+o,p.y/R),i=floor(u),f=fract(u); vec2 dd=min(f,1.-f)*vec2(W_,R); float bid=h21(i+17.),e=min(dd.x,dd.y)-.010*vn(p*17.); float in_=sm(.004,.022,e)*sm(.0,.02,s.e); vec3 bc=ramp(vec3(.070,.026,.016),vec3(.165,.066,.036),vec3(.27,.135,.075),sat(bid*.8+c3*.5-.12)); bc=mix(bc,vec3(.035,.032,.032),step(.80,bid)*.8); c=mix(vec3(.05,.047,.043)*(.6+.8*b),bc*(.75+.45*vn(p*23.)),in_); float miss=step(.955,h21(i+41.)); c=mix(c,vec3(.018,.016,.016),miss*in_); h=in_*(.030-.05*miss)+bid*.016+c3*.014; gl=.16; }
  /* brass laid in the lines the bell founders worked by */
  { vec2 l=abs(mod(p-vec2(1.5,2.5)+3.,6.)-3.); float d=min(l.x,l.y),t=l.x<l.y?p.y:p.x; float bz=1.-sm(.080,.090,d); if(bz>0.){ float gu=abs(sin(t*9.42))*.030; float pt=1.-sm(.008,.018,abs(d-gu)); float rv=length(vec2((fract(t)-.5),d)); float rr=1.-sm(.030,.042,rv); float w=sm(.40,.64,fb(p*2.6+5.)); vec3 m=brass(sat(.30+.45*b+.35*pt+.45*rr)); m=mix(m,verd(.3+.55*c3),w*.72); m*=mix(.45,1.,sm(.090,.066,d)); c=mix(c,m,bz); h=mix(h,.055+.012*pt+.028*rr*sqrt(sat(1.-rv*rv/.0018)),bz); gl=mix(gl,mix(.62,.2,w),bz); } float ed_=sm(.13,.085,d)*(1.-bz); c*=1.-.6*ed_; }
  /* soot, oil, casting sand and slag in the corners */
  float so=sm(.46,.74,fb(p*.52+71.)*.85+.20*ed); c*=mix(vec3(1.),vec3(.34,.33,.35),so*.82); float oi=sm(.665,.68,fb(p*.8+19.)); c=mix(c,vec3(.006,.006,.008),oi*.85); gl=mix(gl,.86,oi); h=mix(h,h*.3,oi);
  float sa=sm(.60,.72,fb(p*.75+90.)*.80+ed*.30); vec3 sc=mix(vec3(.040,.034,.030),vec3(.135,.095,.062),b)*(.8+.5*vn(p*40.)); { vec3 q=cel(p*5.3+3.); float m=(1.-sm(.10,.17,q.x))*step(.66,q.z); sc=mix(sc,mix(vec3(.028,.026,.027),vec3(.16,.065,.03),step(.88,q.z))*(.7+.8*(.17-q.x)*6.),m); h+=sa*m*.05*(1.-q.x*5.); } c=mix(c,sc,sa*.92); gl=mix(gl,.08,sa); h=mix(h,h*.4+.05*b+.03,sa);
  /* the sea seeping in: shallow water in what has sunk */
  float lv=fb(p*.30+vec2(41.,7.))*.78+fb(p*1.15+3.)*.22-.02*hid; float hi2=mix(.72,.50,uQ.x),wt=sm(hi2,hi2+.02,lv)*(1.-sa),dm=sm(hi2-.12,hi2,lv); c*=mix(1.,.62,dm); gl=mix(gl,.6,dm*(1.-sa)); c=mix(c,c*vec3(.35,.55,.60)+vec3(.002,.010,.013),wt); h=mix(h,h*.15,wt);
  /* gratings: heavy bars in a riveted frame, the black water far down between them */
  for(int i=4;i<12;i++)if(uLs[i].z>0.){ vec2 q=p-uLs[i].xy,hs=uLs[i].zw; vec2 d=abs(q)-hs; float o=max(d.x,d.y); if(o>.16)continue; if(o>.0){ c*=mix(1.,.5,1.-sm(.05,.16,o)); }
    float fr=sm(-.001,-.012,o); if(fr>0.){ wt*=1.-fr; float in2=-o; if(in2<.13){ vec2 rq; float rv=rivetRow(q+hs,hs*2.,.066,.45,rq); float rr=1.-sm(.028,.040,rv); float rs=sat(ru+.25*(c3-.4)); c=mix(c,iron(sat(.38+.35*(b-.5)+.3*rr),rs)*mix(.5,1.,sm(.0,.03,in2)*sm(.13,.10,in2)),fr); h=mix(h,.07+.03*rr,fr); gl=.42; }
      else { float fx=abs(fract((q.x+hs.x)/.24)-.5)*.24,fy=abs(fract((q.y+hs.y+.13)/.60)-.5)*.60; float bx=fx,by=fy; float b1=1.-sm(.030,.040,bx),b2=1.-sm(.034,.044,by); vec2 wq=p*vec2(1.,1.)+vec2(0.,.55); float wv=sm(.52,.78,fb(wq*vec2(1.1,2.6)+5.)); vec3 wa_=vec3(.0015,.010,.015)+vec3(.010,.085,.095)*wv*wv+vec3(.03,.20,.21)*net(wq*.8)*.16; wa_*=mix(.35,1.,sm(.13,.34,in2)); float shx=1.-sm(.03,.10,abs(fract((q.x+hs.x-.05)/.24)-.5)*.24); wa_*=1.-.45*shx; vec3 bc=iron(sat(.42+.4*(c3-.5)+.25*sm(.035,.0,bx)),sat(ru*.9+.15*c3)); float k=max(b1,b2); c=mix(wa_,bc*(.75+.4*b2),k); h=k>.0?.05*k-.01*bx:0.; gl=mix(.5,.4,k); } } }
  /* the casting channels: an iron-lipped groove, bronze still molten under a black, broken crust */
  for(int i=0;i<4;i++)if(uLs[i].w>0.){ vec2 q=vec2(max(max(uLs[i].x-p.x,p.x-uLs[i].y),0.),p.y-uLs[i].z); float d=length(q)+.012*(vn(p*7.)-.5); if(d<1.6)EM+=vec3(1.0,.36,.09)*c*exp(-max(d-.16,0.)*3.0)*1.8; if(d<.34){ float lip=sm(.335,.32,d); vec3 lc=iron(sat(.36+.4*(c3-.5)+.25*sm(.24,.20,d)*sm(.17,.20,d)),sat(ru*.6)); float an=fract(p.x/.62); float bt=1.-sm(.02,.034,length(vec2((an-.5)*.62,d-.265))); c=mix(c,lc*mix(.45,1.,sm(.33,.29,d))+bt*.10,lip); h=mix(h,.075-.09*sm(.215,.165,d)+.02*bt,lip); gl=mix(gl,.4,lip); wt*=1.-lip;
      float m=sm(.185,.165,d); if(m>0.){ vec3 ce=cel(vec2(p.x*3.6,p.y*6.)+.5*vn(p*4.)); float crk=1.-sm(.0,.16,ce.y-ce.x); float cr=step(.30,ce.z)*(1.-crk); float fl=fb(vec2(p.x*2.2,p.y*6.)); vec3 hot=ramp(vec3(.85,.12,.012),vec3(2.2,.70,.09),vec3(3.6,2.1,.62),sat(fl*1.1+.25*sm(.14,.0,d)-.12+.3*crk)); vec3 cs=vec3(.028,.014,.010)*(.6+c3); c=mix(c,cs,m); EM=mix(EM,hot*(1.-cr*.965)+vec3(.30,.05,.008)*cr*.5,m); h=mix(h,-.01+.02*cr,m); gl=.2; } } }
  g.c=c; g.h=h; g.g=gl; g.w=wt; return g; }`,
  /* ---- the storm galleries: long setts in herringbone on the old lattice, puddles holding the purple sky, gutters every nine rows, moss and lichen, a kerb of worn blocks at the edge */
  STORM = `
vec4 herr(vec2 p,out vec2 l,out vec2 sz){ vec2 c=floor(p/uG.x); for(int i=0;i<4;i++){ vec2 o=c-(i==1?vec2(1.,0.):i==3?vec2(0.,1.):vec2(0.)); float s=o.x+o.y,d=o.x-o.y; bool ho=i<2; bool ok=ho?(mod(s,2.)<.5&&mod(d,4.)<.5):(mod(s,2.)>.5&&mod(d+1.,4.)<.5); if(ok){ sz=(ho?vec2(2.,1.):vec2(1.,2.))*uG.x; l=p-o*uG.x; return vec4(o,ho?0.:1.,1.); } } l=vec2(0.); sz=vec2(1.); return vec4(c,0.,0.); }
G floorG(vec2 p,float dw,float dg,float br){ G g=G(vec3(0.),0.,0.,0.); vec2 w=p+.020*(vec2(vn(p*5.),vn(p*5.+9.))-.5),l,z; float a=fb(p*.45+3.),b=fb(p*1.7+7.),c3=fb(p*6.3),ed=exp(-max(dg,0.)*1.2);
  vec4 q=herr(w,l,z); float hid=h21(q.xy*1.7+5.),h2=h21(q.xy*2.3+11.); vec2 dd=min(l,z-l); float R=.05+.04*h2; float e=dd.x<R&&dd.y<R?R-length(R-dd):min(dd.x,dd.y); float chip=.05*sm(.62,.82,vn(p*6.+q.xy)); float in_=sm(.008,.034,e-chip*sm(.2,.0,e));
  float miss=step(.972,h21(q.xy+77.)); vec3 st=mix(uB1,uB2,sat(hid*1.1+a*.5-.32)); st*=.66+.58*c3; st=mix(st,st*vec3(1.18,1.02,.86),sm(.45,.7,b)*.45); st*=1.+(vn(p*36.)-.5)*.2*fin(36.); vec2 al=q.z<.5?p:p.yx; st*=.90+.20*vn(al*vec2(2.,17.)); st*=mix(.55,1.,sm(.0,.12,e)); st+=st*.35*sm(.015,.035,e)*(1.-sm(.035,.075,e)); float ck=sm(.87,.91,rg(p*.8+q.xy*3.))*step(.72,h2); st*=1.-.55*ck;
  float h=in_*.028+.045*sqrt(sm(0.,.12,e))-.05*sm(.02,.20,e)*sm(.55,.9,h2)+hid*.040+c3*.022+b*.03-ck*.02; float gl=.38+.25*sm(.4,.7,a);
  vec3 jo=mix(uSe*(.7+.8*b),weedC(sat(.02+.8*c3))*vec3(.85,1.,1.05),sm(.47,.66,fb(p*.7+50.))*uQ.y*1.3); st=mix(st,jo,miss); h-=miss*.06; vec3 c=mix(jo,st,in_);
  /* lichen in rosettes, moss creeping from the edge */
  { vec3 ce=cel(p*1.35+.35*vn(p*2.4)); float rd=ce.x+.10*(vn(p*9.)-.5)+.05*(vn(p*23.)-.5),sz2=.16+.20*fract(ce.z*7.); float li=(1.-sm(sz2-.03,sz2,rd))*step(.66,ce.z)*sm(.42,.60,fb(p*.5+33.)+.1*ed); float rim=sm(sz2*.45,sz2*.95,rd); vec3 lc=mix(vec3(.17,.20,.17),fract(ce.z*13.)<.4?vec3(.34,.30,.13):vec3(.36,.39,.35),rim)*(.6+.7*vn(p*17.)); c=mix(c,lc,li*.72*sm(.0,.03,e)); gl=mix(gl,.12,li*.7); h+=li*.008*rim; }
  float mo=sm(.56,.72,ed*.42+fb(p*1.2+17.)*.75-.10)*uQ.y*1.4; c=mix(c,weedC(sat(fb(p*5.)*1.3-.1+vn(p*21.)*.2))*vec3(.95,1.,1.05),sat(mo)*.88); h+=mo*(.02+.03*vn(p*13.)); gl=mix(gl,.25,sat(mo));
  /* the gutter: a running channel between two lines of dressed blocks */
  { float d=abs(mod(p.y-.5+4.5,9.)-4.5); if(d<.40){ float k=sm(.40,.385,d),up=step(mod(p.y-.5+4.5,9.),4.5); float u=p.x/.86+up*.5,i=floor(u),f=fract(u),e2=min(min(f,1.-f)*.86,min(d-.16,.385-d)); vec3 bc=mix(uB1*1.16,uB2*1.1,h11(i+up*9.))*(.65+.55*c3); bc=mix(uSe,bc*mix(.6,1.,sm(0.,.07,e2)),sm(.006,.03,e2)); float hb=.055+.03*sqrt(sm(0.,.06,e2)); float wa_=sm(.165,.15,d+.02*(vn(vec2(p.x*3.,up))-.5)); c=mix(c,bc,k); h=mix(h,hb,k); gl=mix(gl,.45,k); if(wa_>0.){ float fl=vn(vec2(p.x*1.6,p.y*19.+vn(p*2.)*2.)); c=mix(c,vec3(.010,.011,.022)+vec3(.06,.055,.11)*fl,wa_); h=mix(h,-.05+.015*fl,wa_); g.w=wa_; } } }
  /* puddles, where they always were; each holds a piece of the storm sky */
  float pu=0.; for(int i=0;i<12;i++)if(uLs[i].z>0.){ vec2 k=(p-uLs[i].xy)/uLs[i].zw; k+=.42*(vec2(fb(p*1.3+float(i)),fb(p*1.3+9.+float(i)))-.5); pu=max(pu,1.12-length(k)); } pu=max(pu,(fb(p*.42+vec2(41.,7.))-.60)*4.); pu-=.10*(h-.06)*6.; float dm=sm(-.28,.02,pu),wt=sm(.0,.05,pu); c*=mix(1.,.60,dm); gl=mix(gl,.72,dm); c=mix(c,c*vec3(.42,.42,.55),wt); c+=vec3(.05,.05,.075)*wt*(1.-sm(.05,.10,pu)); h=mix(h,h*.12,wt); g.w=max(g.w,wt);
  /* the kerb */
  if(dg<.46){ float u=abs(dFdx(dg))>abs(dFdy(dg))?p.y:p.x; float k=sm(.455,.44,dg),q2=u/.92+.3,i=floor(q2),f=fract(q2),e2=min(min(f,1.-f)*.92,.44-dg); vec3 kc=mix(uB1*1.2,uB2*1.05,h11(i+3.))*(.62+.6*c3); kc=mix(uSe,kc*mix(.55,1.,sm(0.,.10,e2)),sm(.006,.03,e2-.03*sm(.6,.8,vn(p*6.)))); c=mix(c,kc,k); h=mix(h,.07+.04*sqrt(sm(0.,.09,e2))+c3*.03,k); g.w*=1.-k; gl=mix(gl,.45,k); }
  g.c=c; g.h=h; g.g=gl; return g; }`;
  const BRIDGE_ = `
G bridgeG(vec2 p,float dg){ G g=G(vec3(0.),0.,.35,0.); bool ho=uG.z>.5; vec2 u=ho?p:p.yx; float b=fb(p*1.9+3.),c3=fb(p*7.); float n=floor(u.x/.58),f=(u.x/.58-n)*.58,e=min(f,.58-f)-.018*vn(p*7.); vec3 st=mix(uB1,uB2,h11(n+5.))*(.66+.6*c3); st=mix(st,st*vec3(1.15,1.02,.85),sm(.4,.7,b)*.5); st*=mix(.55,1.,sm(0.,.10,e)); g.c=mix(uSe*.6,st,sm(.006,.032,e)); g.h=.05*sqrt(sm(0.,.10,e))+h11(n+9.)*.05+b*.05+c3*.03; float k=1.-sm(.13,.145,dg); if(k>0.){ float t=u.x; float rv=length(vec2((fract(t/.29)-.5)*.29,dg-.07)); float rr=1.-sm(.018,.028,rv); vec3 m=mix(brass(sat(.35+.5*b+.4*rr)),verd(.3+.6*c3),sm(.42,.66,fb(p*3.+5.))); m*=mix(.5,1.,sm(.14,.11,dg)); g.c=mix(g.c,m,k); g.h=mix(g.h,.09+.02*rr,k); g.g=mix(.35,.55,k); } return g; }`;
  const FAM = [MASON + STONE + WALLS + BRIDGE_, MASON + FOUNDRY + WALLS + BRIDGE_, STORM + WALLS + BRIDGE_], PRG = [null, null, null];
  function prog(k, wait) { const A = AF_ART; if (!A.usable()) return null; let q = PRG[k]; const gl = A.gl; if (!q || q.gen !== A.gen) { q = PRG[k] = A._link(A.VS_Q, HEAD + A.LIB + COMMON + FAM[k] + MAIN, 'belground' + k); q.gen = A.gen; TEX = null; }
    if (!q.u) { if (q.bad) return null; const X = gl.getExtension('KHR_parallel_shader_compile'); if (!wait && X && !gl.getProgramParameter(q.p, X.COMPLETION_STATUS_KHR)) return null; if (!A._fin(q)) { ST.why = A.S.why; return null; } } return q; }
  let TEX = null, TGEN = -1;
  function texture(f) { const gl = AF_ART.gl; gl.activeTexture(gl.TEXTURE4); if (!TEX || TGEN !== AF_ART.gen) { TEX = gl.createTexture(); TGEN = AF_ART.gen; gl.bindTexture(gl.TEXTURE_2D, TEX); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, NX, NY); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); } gl.bindTexture(gl.TEXTURE_2D, TEX); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NY, gl.RGBA, gl.FLOAT, f); }
  /* samples a pixel: more on a real GPU, one on a software one */
  const SSF = () => (W1.__BEL_SS ? +W1.__BEL_SS : AF_ART.soft ? 1 : typeof HD !== 'undefined' && HD.low() ? 1 : 1.5);
  /* rows y0..y1 of picture J (P x P pixels) onto the kit's canvas, then into c at its place */
  function shade(J, c, y0, y1) { const A = AF_ART, L = LAND[J.land] || LAND.belnave, q = prog(L.fam, true); if (!q) return false; const gl = A.gl, u = q.u, cv = A.canvas, P = J.P, ss = SSF(), S = Math.round(P * ss), a0 = Math.floor(y0 * ss), a1 = Math.ceil(y1 * ss), HH = a1 - a0; if (cv.width < S || cv.height < HH) { cv.width = Math.max(cv.width, Math.ceil(S / 128) * 128); cv.height = Math.max(cv.height, Math.ceil(HH / 128) * 128); }
    texture(J.sh.f); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cv.height - HH, S, HH); gl.viewport(0, cv.height - S + a0, S, S); gl.useProgram(q.p); gl.bindVertexArray(null);
    const LT = A.LIGHTS[J.light] || A.LIGHTS.belchurch, v3 = (n, v) => { if (u[n]) gl.uniform3f(u[n], v[0], v[1], v[2]); }, v4 = (n, a, b, c2, d) => { if (u[n]) gl.uniform4f(u[n], a, b, c2, d); }; { const l = LT.l, k = Math.hypot(l[0], l[1], l[2]); v3('uL', l.map(v => v / k)); } v3('uKey', LT.key); v3('uSky', LT.sky); v3('uGnd', LT.gnd); v3('uRim', LT.rim);
    gl.uniform1i(u.uF, 4); v4('uO', J.x0, J.y0, CH, S / CH); v4('uX', J.sh.X0, J.sh.Y0, RS / NX, RS / NY); v4('uW', WH, WT, DROP, J.isle ? 1 : 0); v4('uG', L.g[0], L.g[1], J.sh.hor, 0); v3('uB1', rgb(L.base)); v3('uB2', rgb(L.base2)); v3('uSe', rgb(L.seam)); v3('uWa', rgb(L.wall)); v3('uDe', rgb(L.deep)); v4('uQ', ...L.q); v4('uT', ...L.t);
    if (u.uRm) { const a = new Float32Array(16); (J.rooms || []).slice(0, 4).forEach((r, i) => a.set(r, i * 4)); gl.uniform4fv(u.uRm, a); } if (u.uLs) { const a = new Float32Array(48); (J.marks || []).slice(0, 12).forEach((r, i) => a.set(r, i * 4)); gl.uniform4fv(u.uLs, a); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.beginPath(); c.rect(0, y0, P, y1 - y0); c.clip(); c.imageSmoothingEnabled = ss !== 1; c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'source-over'; c.clearRect(0, y0, P, y1 - y0); c.drawImage(cv, 0, 0, S, HH, 0, a0 / ss, P, HH / ss); c.restore(); return true; }

  /* round rooms near a picture: [x, y, radius, kind: 1 laid in rings, > 1.5 a rose of inlay of that radius in the middle] */
  function roomsAt(M, land, x0, y0) { const L = LAND[land] || {}, out = []; for (const r of M.rooms || []) { if (r.w < 8 || r.h < 8 || Math.abs(r.w - r.h) > 5) continue; const x = r.x + r.w / 2, y = r.y + r.h / 2, R = Math.max(r.w, r.h) / 2 + 1; if (x + R < x0 || x - R > x0 + CH || y + R < y0 || y - R > y0 + CH) continue; out.push([x, y, R, L.rings ? 1 : Math.min(r.w, r.h) >= 9 ? 2.35 : 0]); } return out; }
  /* the foundry's casting channels (4) and gratings (8), the storm's puddles (12), as 20n9b places them */
  function marksAt(land, x0, y0) { const o = Array.from({ length: 12 }, () => [0, 0, 0, 0]), X1 = x0 + CH, Y1 = y0 + CH; let n = 0;
    if (land === 'belfoundry') { for (let j = Math.floor((y0 - 5) / 7); j <= Math.floor((Y1 + 3) / 7); j++) { const y = j * 7 + 4.5; if (y < y0 - 2 || y > Y1 + 2) continue; for (let b = -2; b < 40; b++) if (hh(b, j, 211) < 0.5) { const a = b * 8 + 1 + hh(b, j, 213) * 2, e = a + 3 + hh(b, j, 217) * 3; if (e > x0 - 2 && a < X1 + 2 && n < 4) o[n++] = [a, e, y, 1]; } }
      n = 4; for (let py = Math.floor((y0 - 2) / 2); py <= Math.floor((Y1 + 1) / 2); py++) for (let px = Math.floor((x0 - 3) / 3); px <= Math.floor((X1 + 1) / 3); px++) if (hh(px, py, 201) < 0.16 && n < 12) o[n++] = [px * 3 + 1.5, py * 2 + 1, 1.35, 0.85]; }
    if (land === 'belstorm') for (let cy = Math.floor((y0 - 3) / 3); cy <= Math.floor((Y1 + 2) / 3); cy++) for (let cx = Math.floor((x0 - 4) / 4); cx <= Math.floor((X1 + 2) / 4); cx++) { if (hh(cx, cy, 301) > 0.5) continue; const q = [cx * 4 + 0.8 + hh(cx, cy, 303) * 2.4, cy * 3 + 0.7 + hh(cx, cy, 307) * 1.6, 0.55 + hh(cx, cy, 311) * 0.9, 0.32 + hh(cx, cy, 313) * 0.35]; if (q[0] + q[2] * 1.6 > x0 && q[0] - q[2] * 1.6 < X1 && q[1] + q[3] * 1.6 > y0 && q[1] - q[3] * 1.6 < Y1 && n < 12) o[n++] = q; }
    return o; }
  function job(M, cx, cy, P, o) { const land = o.land, x0 = cx * CH, y0 = cy * CH; return { cx, cy, x0, y0, P, land, light: o.light, isle: !!o.isle, sh: shape(M, cx, cy, !!o.isle), rooms: roomsAt(M, land, x0, y0), marks: marksAt(land, x0, y0) }; }
  /* the studio's: a picture painted whole into c (P x P) */
  function whole(M, cx, cy, P, o, c) { const J = job(M, cx, cy, P, o), t0 = now(); if (!shade(J, c, 0, P)) return false; ST.glMs += now() - t0; ST.pics++; return true; }

  /* ======================= in the game ======================= */
  let live = false, CTX = null; const JOBS = new Map(), LAST = new Map();
  const isleNow = () => { try { return !!(typeof STORM_ISLES_GL !== 'undefined' && STORM_ISLES_GL.gardenIsle && STORM_ISLES_GL.gardenIsle()); } catch (e) { return false; } };
  const steps = J => { const Z = [], n = 4; for (let i = 0; i < n; i++) Z.push(() => shade(J, J.c, Math.floor(J.P * i / n), Math.floor(J.P * (i + 1) / n))); return Z; };
  /* a plain stand-in for the few frames until the real picture is painted: the land's own flat tones */
  function standIn(J, M) { const L = LAND[J.land] || LAND.belnave, c = J.c, u = J.P / CH, { MW, MH, G, props } = M; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) { const X = J.x0 + x, Y = J.y0 + y, q = Y * MW + X, t = X < MW && Y < MH ? G[q] : M.fill; if (t === GAP) continue; c.fillStyle = t === SOLID && !(props && props.has(q)) ? L.deep : L.base2; c.fillRect(Math.floor(x * u), Math.floor(y * u), Math.ceil(u) + 1, Math.ceil(u) + 1); } c.restore(); }
  function paint(c, M, cx, cy, T, k, ctx) { const cv = c.canvas, P = cv.width, key = cx + ',' + cy, L = LAND[ctx.land]; if (!L || !AF_ART.usable() || ST.dead) { ST.plain++; return false; } CTX = ctx;
    const J = job(M, cx, cy, P, { land: ctx.land, light: ctx.light, isle: isleNow() }); J.c = c.canvas.getContext('2d'); J.cv = cv; J.key = key;
    if (!live) { const t0 = now(); if (!prog(L.fam, true)) { ST.dead = 1; ST.plain++; return false; } for (const f of steps(J)) if (f() === false) { ST.plain++; return false; } ST.glMs += now() - t0; ST.pics++; LAST.set(key, typeof WeakRef !== 'undefined' ? new WeakRef(cv) : null); return true; }
    if (!prog(L.fam, false) && PRG[L.fam] && PRG[L.fam].bad) { ST.dead = 1; ST.plain++; return false; }
    const o = LAST.get(key), old = o && o.deref(); if (old && old !== cv && old.width > 1) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(old, 0, 0, P, P); c.restore(); ST.kept = (ST.kept || 0) + 1; } else { standIn(J, M); ST.stand++; } LAST.set(key, typeof WeakRef !== 'undefined' ? new WeakRef(cv) : null); J.Z = steps(J); J.i = 0; JOBS.set(key + '|' + (++ST.jobN || (ST.jobN = 1)), J); return true; }
  /* one step a frame of the nearest waiting picture */
  function tick(ctx) { live = true; if (!JOBS.size) return; const X = ctx.X, me = (X && X.me) || { x: 0, y: 0 }; let best = null, bk = null, bd = 1e9; JOBS.forEach((J, k) => { if (J.cv.width <= 1) { JOBS.delete(k); return; } const d = (J.i ? -3 : 0) + Math.hypot(J.x0 + 4 - me.x, J.y0 + 4 - me.y); if (d < bd) { bd = d; best = J; bk = k; } });
    if (!best || !prog((LAND[best.land] || LAND.belnave).fam, false)) return; const t0 = now(); let ok = true; try { ok = best.Z[best.i++]() !== false; } catch (e) { ST.why = String(e && e.message || e); ok = false; } const d = now() - t0; ST.steps++; ST.stepMax = Math.max(ST.stepMax, d); if (!ok || best.i >= best.Z.length) { JOBS.delete(bk); ST.pics++; } }
  const finish = () => { JOBS.forEach(J => { while (J.i < J.Z.length) J.Z[J.i++](); }); JOBS.clear(); };
  if (typeof HD !== 'undefined' && HD.use) {
    HD.chunk('belfry', paint);
    HD.use('belfry', 'ground', { start(ctx) { live = false; ST.dead = 0; JOBS.clear(); LAST.clear(); CTX = ctx; const L = LAND[ctx.land]; if (L) prog(L.fam, false); }, under(c, ctx) { tick(ctx); }, leave() { live = false; JOBS.clear(); LAST.clear(); CTX = null; } });
  }
  return { whole, S: ST, LAND, shape, prog, finish, busy: () => JOBS.size };
})();
if (typeof window !== 'undefined') window.BEL_GROUND = BEL_GROUND;
