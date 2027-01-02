/* ---------- HD · GATE_DEEP: whole places with true depth, for the zodiac gates (Taurus 31zc, Virgo 31zd; Leo's is meant to use it too) ----------
   The user: "remake Taurus and Virgo gate and the arena with new graphics matching the Aquarius gate graphic." What makes that one: plates laid over lit pits, machines let into the floor, a rim with a thickness, things hanging under it.
   So a gate's ground is a model and not a drawing: one distance field (GLSL) walked once by a ray a point, behind the loading screen, into one still picture (31v0 still), with its own shadow, its own shade in the corners, edges rubbed
   bright and dust in the hollows, all of it from the shape itself. Nothing here is drawn in play.
     GATE_DEEP.scene(o) -> the program's text   o = { map, mat, joint, lit, head, post, view: [FY, KZ], top, bot, steps, sun: [x, y, z], key, sky, below, zen, hor, soft, aa, catch }
         view: where a point (x right, y toward the eye, z up; tiles) stands on the picture: x, y * FY - z * KZ. A floor: FY 1 (its tiles stay square); a thing that stands: FY .5 (either may be GLSL: one program for both)
         map   float map(vec3 q): put(d, id) for every part, return Dm     mat   void mat(float id, vec3 q, vec3 n, inout Mt m)
         joint float joint(float id, vec3 q, vec3 n, out vec2 uv, out float s): how far inside its slab's joint (31v0a), 9. where there is none      lit   vec3 lit(vec3 q, vec3 n, float ao): lamps of its own
         catch 1: no floor of its own: what stands there only casts its shade on the ground z = 0, as far as uB.w tiles (0: none, it floats)
     GATE_DEEP.clouds(o) -> the text of a sea of cloud, seen from over it (its words below)
     GATE_DEEP.paint(src, R, px, n, B) -> { cv, jobs, ok }   R = { x, y, w, h } the picture's corner and size in the scene's own tiles; n strips; B four numbers (uB)
     GATE_DEEP.thing(src, B, box, px) -> { cv, ax, ay, k }   a thing that stands: box = { x0, x1, y0, y1 } on the picture, its foot at 0, 0
     GATE_DEEP.L   the words of the field: bx rb cy cap tor rg ex pm sn, bull star gear, and the stuffs: stone gold bronze iron glow ---------- */
var GATE_DEEP = (() => {
  if (typeof GATE_PEN === 'undefined' || !GATE_PEN || typeof GATE_STONE === 'undefined' || !GATE_STONE) return null;
  const G = GATE_PEN, L = `
const float TA=6.2831853;
float Dm,Im; void put(float d,float i){if(d<Dm){Dm=d;Im=i;}} void cut(float d){Dm=max(Dm,-d);}
float bx(vec3 q,vec3 b){vec3 d=abs(q)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);} float rb(vec3 q,vec3 b,float r){return bx(q,b-r)-r;} float b2(vec2 q,vec2 b){vec2 d=abs(q)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float ex(float d,float z,float h){vec2 w=vec2(d,abs(z)-h);return min(max(w.x,w.y),0.)+length(max(w,0.));} float exr(float d,float z,float h,float r){return ex(d+r,z,h-r)-r;}
float cy(vec3 q,float r,float h){return ex(length(q.xy)-r,q.z,h);} float cyr(vec3 q,float r,float h,float e){return exr(length(q.xy)-r,q.z,h,e);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 h=b-a;p-=a;return length(p-h*sat(dot(p,h)/dot(h,h)))-r;} float tor(vec3 q,float R,float r){return length(vec2(length(q.xy)-R,q.z))-r;}
float rg(vec3 q,float R,float w,float h){return b2(vec2(length(q.xy)-R,q.z),vec2(w,h));} float seg(vec2 p,vec2 a,vec2 b){vec2 h=b-a;p-=a;return length(p-h*sat(dot(p,h)/dot(h,h)));}
float cone(vec3 q,float r0,float r1,float h){float k=sat(q.z/h);return max(length(q.xy)-mix(r0,r1,k),abs(q.z-h*.5)-h*.5)*.92;}
/* n times round: p turned so that the nearest lies along +x; its number in i */
vec2 pm(vec2 p,float n,out float i){float a=atan(p.y,p.x)/TA*n;i=floor(a+.5);float b=i/n*TA;i=mod(i,n);float c=cos(b),s=sin(b);return vec2(c*p.x+s*p.y,-s*p.x+c*p.y);}
float sn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;} float wob(vec3 q,float s){return sin(q.x*s+1.3*sin(q.z*s*.7))*sin(q.y*s*1.1+.7)*sin(q.z*s*.9+1.9);}
/* the bull's sign, a stroke w wide: a disc under a cup of horns, 1 from its middle to its top */
float bull(vec2 p,float w){vec2 a=p-vec2(0.,.30);float d=abs(length(a)-.40);vec2 b=p+vec2(0.,.62);float r=length(b),an=atan(b.y,b.x);float e=(an>.10&&an<3.04)?abs(r-.52):min(length(b-.52*vec2(cos(.10),sin(.10))),length(b-.52*vec2(-cos(.10),sin(.10))));return min(d,e)-w;}
/* a star of n points, r to a point, k how deep between */
float star(vec2 p,float r,float n,float k){float i;vec2 q=pm(p,n,i);q.y=abs(q.y);vec2 a=vec2(r,0.),b=r*k*vec2(cos(TA/n*.5),sin(TA/n*.5)),e=b-a,w=q-a;float t=sat(dot(w,e)/dot(e,e));float d=length(w-e*t);return (e.x*w.y-e.y*w.x)>0.?-d:d;}
/* a wheel's edge: n teeth, t deep */
float gear(vec2 p,float R,float n,float t){float a=atan(p.y,p.x)/TA*n,f=abs(fract(a)-.5)*2.;return (length(p)-R-t*sm(.30,.62,f))*.80;}
struct Mt{float k;vec3 a,b,w,d,j;float ro,me,bu;vec3 e;}; /* k 0 stone 1 metal 2 light */
const vec3 GOLD=vec3(.62,.38,.115),BRZ=vec3(.245,.135,.052),IRON=vec3(.040,.042,.055);
void stone(inout Mt m,vec3 a,vec3 b,vec3 w,vec3 d,vec3 j){m.k=0.;m.a=a;m.b=b;m.w=w;m.d=d;m.j=j;m.ro=.62;m.me=0.;m.bu=1.;}
void metal(inout Mt m,vec3 a,vec3 pat,float ro){m.k=1.;m.a=a;m.b=pat;m.w=a*1.9+.05;m.d=pat*.35;m.ro=ro;m.me=1.;m.bu=.45;}
void glow(inout Mt m,vec3 c){m.k=2.;m.a=vec3(.01);m.e=c;m.ro=.5;m.me=0.;m.bu=0.;}
/* a stone's colour: no two alike, its skin in drifts and not in patches, rubbed light at the edges, dust in what is low */
vec3 tone(vec2 p,Gs g,float s,vec3 a,vec3 b,vec3 w,vec3 d,vec3 jt){vec2 q=p+.34*(vec2(gv(p*2.3+s*9.),gv(p*2.3+s*9.+40.))-.5)+.09*(vec2(gv(p*9.1),gv(p*9.1+40.))-.5);float n1=gf(q*.9+s*31.),n2=gf(q*3.1+s*17.),n3=t0(p*.30+s).r,n4=t0(p*.13+s*3.).g;vec3 r=mix(a,b,sat(-.02+.72*n1+.60*(n2-.5)+.34*(n3-.3)));r*=(.66+.68*fract(s*13.7))*(1.+.055*cos(vec3(0.,2.1,4.2)+s*43.));
 r=mix(r,w,(1.-sm(.15,1.,g.bev))*g.on*(.22+.50*sm(.3,.75,n2)));r=mix(r,d*(.6+.8*n3),sm(.44,.88,gf(q*.55+70.)+.30*(1.-g.bev))*(.16+.34*(1.-g.bev)));r*=1.-.20*sm(.55,.85,n4);float sc=gv(rot(s*6.)*p*vec2(1.3,46.));r=mix(r,w*.55,.16*sm(.82,.97,sc)*sm(.45,.7,n1));r*=(1.-.74*g.crk)*(1.-.55*g.pit);return mix(jt*(.5+gv(p*11.)),r,g.on);}
vec3 lamp(vec3 q,vec3 n,vec3 p,vec3 c,float r){vec3 v=p-q;float d=length(v),a=sat(1.-d/r);return c*a*a*(.30+.70*max(0.,dot(n,v/max(d,.001))));}
float tri(vec3 q,vec3 w,float s){return t0(q.yz*s).r*w.x+t0(q.xz*s+.3).g*w.y+t0(q.xy*s+.6).r*w.z;}
vec3 tri3(vec3 q,vec3 w,float s){return t0(q.yz*s).rgb*w.x+t0(q.xz*s+.3).rgb*w.y+t0(q.xy*s+.6).rgb*w.z;}
`;
  const f = (v, d) => (v == null ? d : v), num = v => (typeof v === 'string' ? '(' + v + ')' : n1(v)), n1 = v => { const s = String(+v); return /[.e]/.test(s) ? s : s + '.'; }, v3 = a => `vec3(${a.map(n1).join(',')})`;
  function scene(o) { const [FY, KZ] = o.view || [1, 0.75], ZT = f(o.top, 1), ZB = f(o.bot, -4), W = o.wear == null ? 0.045 : o.wear;
    return GATE_STONE.GLSL + L + `uniform vec4 uA,uB;
#define FY ${num(FY)}
#define KZ ${num(KZ)}
const float ZT=${n1(ZT)},ZB=${n1(ZB)}; const vec3 SUN=${v3(o.sun || [-0.60, -0.34, 0.72])},KEY=${v3(o.key || [2.1, 1.75, 1.35])},SKY=${v3(o.sky || [0.30, 0.34, 0.55])},LOW=${v3(o.below || [0.8, 0.4, 0.15])},ZEN=${v3(o.zen || [0.10, 0.10, 0.22])},HOR=${v3(o.hor || [0.9, 0.55, 0.28])};
` + (o.head || '') + `
float map(vec3 q){ Dm=1e3; Im=0.; ${o.map} return Dm; }
void mat(float id,vec3 q,vec3 n,inout Mt m){ ${o.mat} }
float joint(float id,vec3 q,vec3 n,out vec2 uv,out float s){ uv=abs(n.z)>.6?q.xy:abs(n.y)>.6?q.xz:q.yz; s=.37; ${o.joint || ''} return 9.; }
vec3 lit(vec3 q,vec3 n,float ao){ vec3 c=vec3(0.); ${o.lit || ''} return c; }
vec3 env(vec3 r){ float h=sat(r.z*.5+.5); vec3 c=mix(HOR,ZEN,sm(.45,.95,h)); c=mix(LOW*.55,c,sm(.30,.52,h)); return c*(.75+.5*sm(.2,.9,-r.x*.6-r.y*.5+.3)); }
float shadow(vec3 q,vec3 l){ float t=.035,r=1.; for(int i=0;i<${f(o.soft, 22)};i++){ float d=map(q+l*t); r=min(r,9.*d/t); t+=clamp(d,.03,.45); if(r<.01||t>${n1(f(o.reach, 5))})break; } return sm(0.,1.,sat(r)); }
float occ(vec3 q,vec3 n){ float a=0.,k=1.; for(int i=0;i<5;i++){ float h=.03+.055*float(i*i); a+=(h-map(q+n*h))*k; k*=.62; } return sat(1.-1.35*a); }
/* four looks a point: the later ones begin near where the first one met something, and keep its shade where they see the same face */ float gB=-1.,gT=-1.,gS=1.,gA=1.,gI=-1.; vec3 gN=vec3(0.);
vec4 shade(vec2 s){
  vec3 D=normalize(vec3(0.,-KZ/FY,-1.)),o0=vec3(s.x,(s.y+KZ*ZT)/FY,ZT); float t=0.,mx=(ZT-ZB)/-D.z,d=1.; bool hit=false; if(gB>.3)t=gB-.28; float pd=1e3; bool near=false;
  for(int i=0;i<${f(o.steps, 90)};i++){ d=map(o0+D*t); if(i==0&&t>0.&&d<.02){ t=0.; continue; } if(d<.0025){hit=true;break;} if(d>pd&&pd<.045)near=true; pd=d; t+=d*${n1(f(o.relax, 0.85))}; if(t>mx)break; } if(!hit&&t<mx&&d<.03)hit=true; gB=near||!hit?-1.:t;
  vec3 q=o0+D*t;
${o.catch ? `  if(!hit||q.z<0.){ if(uB.w<.01)return vec4(0.); t=ZT/-D.z; q=o0+D*t; q.z=.002; float sh=shadow(q,normalize(SUN)),a=occ(q,vec3(0.,0.,1.)); float al=(1.-(.42+.58*sh)*(.30+.70*a))*sm(uB.w,uB.w*.72,length(vec2(q.x,q.y*1.15))); return vec4(vec3(.004,.003,.006)*al,al*.92); }
` : '  if(!hit){ gT=-1.; return vec4(0.); }\n'}  float id=Im; vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 e=vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))*2.-1.; n+=e*map(q+e*.0045); } n=normalize(n);
  bool same=id==gI&&dot(n,gN)>.985&&abs(t-gT)<.06; float wr=0.,cv=0.,ao=0.,kk=1.; for(int i=0;i<7;i++){ if(same&&i>1)break; float h=i==0?-${n1(W)}:i==1?.07:.03+.055*float((i-2)*(i-2)),e=map(q+n*h); if(i==0)wr=sat(1.-e/h); else if(i==1)cv=sat(1.-e/h); else { ao+=(h-e)*kk; kk*=.62; } } ao=same?gA:sat(1.-1.35*ao); vec3 N0=n,wt=pow(abs(n),vec3(3.)); wt/=wt.x+wt.y+wt.z;
  Mt m; stone(m,vec3(.03),vec3(.12),vec3(.3),vec3(.1),vec3(.01)); m.e=vec3(0.); mat(id,q,n,m);
  vec3 T1=normalize(abs(n.x)>.7?vec3(0.,1.,0.):vec3(1.,0.,0.)-n*n.x),T2=cross(n,T1),alb; vec3 n3=tri3(q,wt,.37),n4=tri3(q,wt,.061); float gr=tri(q,wt,.93);
  if(m.k<.5){ vec2 uv,u1; float sd=0.,s1; Gs g,g1; const float K=.013; float gx=0.,gy=0.; for(int i=0;i<3;i++){ float j=joint(id,q+(i==1?T1*K:i==2?T2*K:vec3(0.)),n,u1,s1); g1=gstone(u1,j,s1); if(i==0){ g=g1; uv=u1; sd=s1; } else if(i==1)gx=g1.h; else gy=g1.h; }
    n=normalize(n-(T1*(gx-g.h)+T2*(gy-g.h))/K*.95*m.bu); alb=tone(uv,g,sd,m.a,m.b,m.w,m.d,m.j); float ew=wr*sm(.30,.62,n3.r+.25*wr)*g.on; alb=mix(alb,m.w*(.75+.5*gr),.72*ew); alb=mix(alb,m.d*(.5+.6*n3.g),.55*cv*sm(.35,.7,n4.r)*g.on); }
  else if(m.k<1.5){ float h0=tri(q,wt,.41)+.5*gr,h1=tri(q+T1*.02,wt,.41)+.5*tri(q+T1*.02,wt,.93),h2b=tri(q+T2*.02,wt,.41)+.5*tri(q+T2*.02,wt,.93); n=normalize(n-(T1*(h1-h0)+T2*(h2b-h0))*m.bu*.55);
    float pt=sm(.42,.74,n3.r*.6+n4.g*.5+.35*cv-.30*wr); alb=mix(m.a*(.55+.75*n3.g),m.b*(.5+.8*gr),pt*.80); m.ro=mix(m.ro,.72,pt); m.me=mix(1.,.35,pt); alb=mix(alb,m.w,wr*sm(.25,.6,n3.b)*.80); m.ro=mix(m.ro,.25,wr*.6); alb*=1.-.55*cv; }
  else { alb=m.a; float f0=max(0.,-dot(n,D)); m.e*=(.42+.90*f0*f0)*(.80+.40*n3.r); }
  vec3 l=normalize(SUN),V=-D,H=normalize(l+V); float nl=max(0.,dot(n,l)),sh=same?gS:dot(N0,l)>0.?shadow(q+N0*.012,l):0.; gT=t; gS=sh; gA=ao; gI=id; gN=N0; float df=nl*sh;
  vec3 c=alb*(1.-.75*m.me)*(KEY*df+SKY*(.42+.58*n.z)*ao+SKY*.9*max(0.,dot(n,normalize(vec3(.30,.80,.35))))*ao); /* from under: the lit sea it hangs over */ c+=alb*LOW*sat(.42-.55*n.z+.40*n.y)*sm(.1,-2.6,q.z)*(.25+.75*ao);
  float a2=m.ro*m.ro,nh=max(0.,dot(n,H)),nv=max(.02,dot(n,V)),dd=nh*nh*(a2*a2-1.)+1.,sp=a2*a2/(3.1416*dd*dd)*.25/max(.12,mix(nl,1.,.3)*nv); vec3 F0=mix(vec3(.035),alb*1.35,m.me),fr=F0+(1.-F0)*pow(1.-nv,5.)*(1.-m.ro)*.7;
  c+=min(sp,7.)*fr*KEY*df; vec3 rr=reflect(D,n); c+=env(rr)*fr*ao*ao*mix(1.,.35,m.ro)*(m.me>.5?1.5:.8); c+=lit(q,n,ao)*(alb*(1.-.5*m.me)+m.me*alb*.9); c+=m.e;
  vec4 r=vec4(c,1.); ${o.post || ''} r.rgb=r.rgb/(1.+.14*r.rgb); return vec4(pow(max(r.rgb,0.),vec3(1./2.2))*r.a,r.a); }
void main(){ vec2 p=uA.xy+u*uA.zw,k=uA.zw/uP.xy; ${f(o.aa, 4) === 1 ? 'o=shade(p);' : 'const vec2 J[4]=vec2[4](vec2(-.125,-.375),vec2(.375,-.125),vec2(.125,.375),vec2(-.375,.125)); vec4 c=vec4(0.); for(int i=0;i<4;i++)c+=shade(p+k*J[i]); o=c*.25;'} }`; }
  /* a sea of cloud far under a gate, one picture (uA: its corner and size in tiles). Each colour a pair: the north's, the south's: lt what the low sun lights, md what the sky does, sd the shade, up the light that comes through from under, dp what is under it all, vn its veins; stars where the south is; sd1 another sea */
  function clouds(o) { const P = (a, x, y) => `mix(${v3(a[0])},${v3(a[1])},sm(${n1(x)},${n1(y)},v))`, K = n1(f(o.seed, 0)); return `uniform vec4 uA; const float TH=3.4;
/* one noise in three ways: slices of the picture's own noise, one melting into the next */
float n3(vec2 p,float z,float f){ float k=floor(z),w=z-k; w=w*w*(3.-2.*w); vec2 a=vec2(.371,.613); return mix(t0(p*f+k*a).r,t0(p*f+(k+1.)*a).r,w); }
float cover(vec2 p){ return sm(${n1(f(o.c0, 0.36))},${n1(f(o.c1, 0.70))},t0(p*.0125+.21+${K}).r*.66+t0(p*.033+.6+${K}).r*.40); }
float dens(vec3 q){ float h=q.z,c=cover(q.xy); q.xy+=${K}*31.; float b=n3(q.xy,h*2.2,.036)*.60+n3(q.xy+9.,h*5.,.098)*.29+n3(q.xy+3.,h*11.,.27)*.13+n3(q.xy,h*17.,.71)*.05; float lim=mix(.86,.36,c)+.34*h*h-.10*(1.-h); return sat((b-lim)*5.5); }
void main(){ vec2 p=uA.xy+u*uA.zw; float v=sat(u.y); vec3 L=normalize(${v3(o.sun || [-0.62, -0.50, 0.52])}),acc=vec3(0.); float tr=1.; const int N1=46;
  vec3 lt=${P(o.lt, 0.26, 0.80)},md=${P(o.md, 0.24, 0.78)},sd=${P(o.sd, 0.22, 0.76)},up=${P(o.up, 0.25, 0.70)};
  float j=h2(floor(u*uP.xy))*.9; for(int i=0;i<N1;i++){ float z=1.-(float(i)+j)/float(N1); vec3 q=vec3(p+vec2(0.,.60*z*TH),z); float d=dens(q); if(d>.004){ float s=0.; for(int k=1;k<6;k++){ float t=.055*float(k*k)*.72; vec3 w=q+vec3(L.xy*t*TH,L.z*t); if(w.z<1.)s+=dens(w)*(.55+.2*float(k)); } float li=exp(-s*1.55)+.10*exp(-s*.35),am=.10+.90*q.z*q.z; float a=1.-exp(-d*.62); vec3 c=mix(sd,md,am*.8)+lt*li*(.30+.70*q.z); c+=up*.55*sq(1.-q.z); acc+=c*a*tr; tr*=1.-a; if(tr<.01)break; } }
  vec3 dp=${P(o.dp, 0.18, 0.66)}; float n=t0(p*.021).r*.7+t0(p*.07+.4).r*.4; dp*=.45+1.1*n; dp+=${P(o.vn, 0.2, 0.7)}*sq(sm(.40,.85,t0(p*.027+.7).b*.6+t0(p*.011+.2).r*.5))*.9; vec2 g=p*5.; float st=h2(floor(g)); dp+=vec3(1.,.95,1.1)*step(.965,st)*sm(.20,.03,length(fract(g)-.5-.3*(vec2(h2(floor(g)+2.),h2(floor(g)+5.))-.5)))*sm(${n1(f(o.st0, 0.3))},${n1(f(o.st0, 0.3) + 0.3)},v)*(.25+1.6*sq(h2(floor(g)+3.)));
  vec3 c=acc+dp*tr; c*=${n1(f(o.lum, 0.36))}*(1.-.30*sm(.25,.5,abs(u.x-.5))); o=vec4(pow(max(c/(1.+.20*c),0.),vec3(1./2.2)),1.); }`; }
  const set = (R, B) => (g, l) => { g.uniform4f(l('uA'), R.x, R.y, R.w, R.h); const b = l('uB'); if (b) g.uniform4f(b, B ? B[0] : 0, B ? B[1] || 0 : 0, B ? B[2] || 0 : 0, B ? B[3] || 0 : 0); };
  function paint(src, R, px, n, B) { const P = { cv: null, R, px, ok: 0, why: '' }, W = Math.round(R.w * px), H = Math.round(R.h * px); P.jobs = [() => { const c = (P.cv = document.createElement('canvas')); c.width = W; c.height = H; }]; for (let i = 0; i < n; i++) P.jobs.push(() => { if (P.why || !P.cv) return; const w = G.still(P.cv.getContext('2d'), src, W, H, Math.round(H * i / n), Math.round(H * (i + 1) / n), set(R, B)); if (w) P.why = w; else if (i === n - 1) P.ok = 1; }); P.drop = () => { if (P.cv) P.cv.width = P.cv.height = 1; P.cv = null; P.ok = 0; }; return P; }
  function thing(src, B, b, px) { const W = Math.ceil((b.x1 - b.x0) * px), H = Math.ceil((b.y1 - b.y0) * px), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const w = G.still(cv.getContext('2d'), src, W, H, 0, H, set({ x: b.x0, y: b.y0, w: W / px, h: H / px }, B)); return w ? { why: w } : { cv, ax: -b.x0 * px, ay: -b.y0 * px, k: px }; }
  return { scene, clouds, paint, thing, L };
})();
if (typeof window !== 'undefined') window.GATE_DEEP = GATE_DEEP;
