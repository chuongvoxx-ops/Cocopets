/* ---------- HD, the Mouth Beneath the Dunes: WHAT the ground is (DUN_LAND; v650 HD, docs/HD-RIFTS.md). 341-dun-ground.js is the painter that uses it ----------
   The shaders of the three lands and the three arenas, and the small things that lie in them.
   GROUND   the land from straight above: colour, HEIGHT, gloss, sand or stone, light, at every point; one program a land (SEC 0 dusk, 1 the Rust Flats, 2 the Moonlit Dunes) and kind
            sand(): wind ripples at three scales (a dune's sickle, a hand's breadth, a finger's), gentle up the wind, sharp at the crest, short down the lee, forking as real ones do
   INST     the small things in the relief: layer 0 stands by itself (road slabs, teeth: the sand drowns them by depth), 1 rides on the sand (bones, stones, needles), 2 are dents (footprints, trails)
   VIEW     every pixel's ray walked through that relief as the game's eye sees it, lit by a LOW light of the ground's own: long soft shadows, lit crests ---------- */
var DUN_LAND = (() => {
  if (typeof AF_ART === 'undefined') return null;
  const A = AF_ART;
  /* sand: dark, body, crest | rock: dark, body, worn edge | the second stone | trodden | bone | veins | deep cracks | glow */
  const SEC = [
    { key: 'dusk', light: 'dundusk', sand: ['#7C604E', '#BC9C74', '#F3E0B6'], rock: ['#0E1220', '#2A3247', '#75839E'], alt: '#465068', path: '#B49A7E', bone: '#DCCDAA', vein: '#4FC3D0', deep: '#1D0F13', glow: '#7FE6EC', grass: ['#8C7448', '#B39A62', '#6E5638'], bones: ['#DCCDAA', '#C8B48C', '#EADFC4'], stones: ['#3B3643', '#4A4452', '#8A6E54'], l: [-0.84, -0.27, 0.42], amb: 0.72, ex: 1.16, sun: [1.62, 1.33, 0.96], sky: [0.48, 0.38, 0.76], gnd: [0.36, 0.24, 0.26] },
    { key: 'noon', light: 'dunnoon', sand: ['#94604C', '#C08C6C', '#EFD2B2'], rock: ['#54211A', '#8E4530', '#C67F58'], alt: '#B9664A', path: '#CDA283', bone: '#EADCC4', vein: '#F06ABB', deep: '#35120E', glow: '#FF7CCB', grass: ['#B08A5A', '#C9A878', '#8A5C3C'], bones: ['#EADCC4', '#D8BFA0', '#F4EBDA'], stones: ['#8E4530', '#A85A3C', '#6E3024'], l: [-0.70, -0.24, 0.66], amb: 0.66, ex: 1.24, sun: [1.66, 1.46, 1.16], sky: [0.50, 0.42, 0.62], gnd: [0.42, 0.22, 0.16] },
    { key: 'night', light: 'dunnight', sand: ['#38435E', '#667692', '#CBD8EA'], rock: ['#141930', '#333E5E', '#74869E'], alt: '#4C5A7C', path: '#6C7A96', bone: '#C6CFDC', vein: '#7CFF8E', deep: '#0A0D1C', glow: '#8CFF9A', grass: ['#5E7396', '#8297B4', '#465A78'], bones: ['#C6CFDC', '#AAB6CC', '#DCE4EE'], stones: ['#333E5E', '#46547A', '#5E6E90'], l: [-0.82, -0.32, 0.44], amb: 0.58, ex: 1.10 } ];

  /* ======================= 1. the land from above ======================= */
  const HEAD = sec => `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
#define SEC ${sec}
uniform sampler2D uF,uH; uniform vec4 uO; /* the picture's corner (tiles), 1 / pixels a tile, - */ uniform vec4 uX; /* the fields' corner, 1 / side */ uniform vec4 uK; /* seed, void outside, the period (east), - */ uniform vec4 uB; /* a puzzle's bowl: middle, radius, kind */ uniform vec3 uP[12]; uniform vec4 uMk[16];
struct G{vec3 c;float h,g,m,e;}; /* colour, height, gloss, sand 1 .. stone 0, light */
/* the hand's own distances: E in from the void's edge, wd into a wall, md into a quicksand, tr from a rock, pd from the trodden way; dr the drift the wind banked behind the rocks */
struct L{float E,wd,md,tr,pd,dr;};
`;
  const SAND = `
float gn(vec2 p){ vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(h22(i)*2.-1.,f),dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),u.x),mix(dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1)),u.x),u.y); }
float vg(vec2 p){ return clamp(.5+1.25*gn(p),0.,1.); }
float fs(vec2 p){ float r=.5*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; r+=.25*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; return clamp(.5+1.34*(r+.125*gn(p)),0.,1.); }
const vec2 WD=vec2(.872,.490); /* the wind goes this way */
float rip(float x){ float f=fract(x); f=f<.70?f/.70:(1.-f)/.30; return f*f*(1.9-.9*f); }
float leeOf(float x){ float f=fract(x); return sm(.66,.80,f)*sm(1.,.88,f); }
/* a train of ripples, fr a tile, bent by wp: height; how much one stands in the lee. Two trains meet in forks */
vec2 train(vec2 q,float fr,vec2 wp,float s){ float a=dot(q,WD)+wp.x,x=a*fr,y=a*fr*1.10+.8*wp.y+s,k=sm(.38,.62,vn(q*fr*.30+s*3.1)); return vec2(mix(rip(x),rip(y),k),mix(leeOf(x),leeOf(y),k)); }
/* a dune's own back: long up the wind, a sharp brow, a steep slip face */
vec2 dune(float x){ float f=fract(x); return f<.80?vec2(pow(f/.80,1.7),0.):vec2(pow((1.-f)/.20,1.25),sm(.80,.84,f)*sm(1.,.93,f)); }
/* the columns basalt splits into: no two alike. How far inside one, its number, where in it */
vec4 colm(vec2 p){ vec2 i=floor(p),f=fract(p),lo=vec2(0.); float a=9.,b=9.,k=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.72+.14,r=g+o-f; float d=length(r)-.16*h21(i+g+2.7); if(d<a){b=a;a=d;k=h21(i+g+.5);lo=-r;}else if(d<b)b=d; } return vec4((b-a)*.62,k,lo); }
/* sand: big 0..1 how tall the dunes may stand, calm 0..1 how much feet have smoothed it */
G sand(vec2 q,float big,float calm0,float drift){ G g; float pan=sm(.43,.60,fs(q*.23+vec2(140.,60.)+.35*vg(q*.9)))*1.,calm=max(calm0,.92*pan); float a=fs(q*.21+3.),b=fs(q*.83+7.),c=fb(q*3.1+1.),e=vn(q*43.),z=h21(floor(q*62.)); vec2 w=vec2(vg(q*.62+11.),vg(q*.62+47.))-.5,w2=vec2(vn(q*2.3+5.),vn(q*2.3+31.))-.5;
  vec2 D=dune((dot(q,WD)+(vg(q*.33+27.)-.5)*3.2+(vg(q*.95+77.)-.5)*.75+w2.x*.10)*.255+.37); float dm=sm(.34,.62,a+.18*(b-.5))*big; vec2 bend=vec2(.22*D.x*dm+drift*1.2,0.);
  vec2 M=train(q,1.32,w*1.0+w2*.26+bend,3.),F=train(q,5.7,w*.60+w2*.20+bend*.8,7.); float mm=sm(.52,.80,vg(q*.47+71.))*(1.-.95*calm)*(1.-.8*D.y*dm),fm=sm(.22,.66,vg(q*.75+90.)+.22*(b-.5))*(1.-.94*calm)*(1.-.75*D.y*dm);
#if SEC==2
  const float A1=.255,A2=.030,A3=.0110;
#elif SEC==1
  const float A1=.110,A2=.020,A3=.0085;
#else
  const float A1=.225,A2=.027,A3=.0108;
#endif
  /* an older wind's ripples, crossing */ float x2=dot(q,vec2(-.52,.85))*4.3+2.6*(vg(q*.7+15.)-.5)+.5*w2.x,k2=sm(.56,.72,vg(q*.55+33.))*(1.-.9*calm); float X=(.5+.5*sin(x2*6.2832))*k2; g.h=.0065*X+A1*dm*D.x+A2*mm*M.x+A3*fm*F.x+.045*(b-.5)+.012*(c-.5)+.0022*(e-.5)+drift;
  float t=sat(.44+1.25*(b-.5)+.7*(a-.5)+.55*(c-.5)); vec3 cs=mix(uP[0],uP[1],t); cs=mix(cs,uP[2],sat(.30*F.x*fm+.10*X+.20*M.x*mm+1.0*dm*pow(D.x,5.)-.10)*.62);
  cs*=(1.-.20*F.y*fm)*(1.-.20*M.y*mm)*(1.-.24*D.y*dm); /* heavy dark grains lie in the lee */
#if SEC==0
  cs=mix(cs,cs*vec3(1.10,.88,.72),sm(.50,.72,fs(q*.37+21.))*.50); cs=mix(cs,cs*vec3(.80,.76,.94),sm(.52,.72,fs(q*.45+81.))*.50); cs=mix(cs,vec3(.80,.62,.38)*(.86+.36*c),sm(.52,.84,fs(q*.29+151.)+.06*(b-.5))*.50); /* salt and ground bone: bleached places */
#elif SEC==1
  cs=mix(cs,cs*vec3(1.05,.84,.76),sm(.50,.72,fs(q*.37+21.))*.5); cs=mix(cs,vec3(.80,.66,.54)*(.80+.5*c),sm(.62,.76,fs(q*.29+151.))*.55);
#else
  cs=mix(cs,cs*vec3(.80,.92,1.10),sm(.44,.70,fs(q*.37+21.))*.6); cs*=mix(1.,mix(.52,1.22,sat(D.x*1.1)),dm); cs=mix(cs,uP[2]*1.25,sm(.80,1.,F.x)*fm*.18+sm(.88,1.,D.x)*dm*.66); cs*=.80+.42*sm(.32,.68,a+.3*(b-.5)); /* the moon on the crests */
#endif
  cs*=.88+.24*e; cs*=1.-.34*step(.945,z)*(.5+.5*c); cs*=1.+.40*step(.990,h21(floor(q*62.)+9.));
  g.c=cs; g.g=.10; g.m=1.; g.e=0.; return g; }
/* a grey shade laid where something stands out of the sand: its colour goes in with a soft foot */
void over(inout G g,vec3 c,float h,float gl){ float d=h-g.h,k=sm(-.006,.010,d); g.c=mix(g.c*(1.-.30*sm(-.07,.0,d)),c,k); g.h=max(g.h,h); g.g=mix(g.g,gl,k); g.m=mix(g.m,0.,k); g.e*=1.-k; }
/* basalt: columns split by cooling, each worn off at its own height; the song still in some cracks. f: how far it has come up (tiles) */
void basalt(inout G g,vec2 q,float f,float sing){ if(f<-.16)return; vec2 w=q*2.35+.62*(vec2(vg(q*1.3+3.),vg(q*1.3+17.))-.5)+.16*(vec2(vn(q*4.7+3.),vn(q*4.7+17.))-.5); vec4 k=colm(w); float n=fb(q*4.1+k.y*9.),e=vn(q*31.),ck=sm(.075,.015,k.x),br=dot(k.zw,vec2(cos(k.y*41.),sin(k.y*41.)))+.10*(n-.5); /* some have lost a half */ br=step(.45,h11(k.y*23.))*sm(-.02,.03,br+.12*(h11(k.y*7.)-.5)); float top=f+.27*(k.y-.60)-.075*br+dot(k.zw,vec2(h11(k.y*31.)-.5,h11(k.y*57.)-.5))*.17*(1.-.6*br)+.026*(n-.5)-.020*sm(.20,.03,k.x)-.10*ck;
  vec3 c=mix(uP[3],uP[4],sat(.15+.62*n+.45*(h11(k.y*17.)-.2)))*(.84+.30*e); c=mix(c,uP[5],sm(.20,.08,k.x)*(1.-ck)*(.30+.5*sm(.45,.7,n))); c=mix(c,uP[4]*1.25,br*.35*(1.-ck)); { float sa=sm(.50,.66,fb(q*1.5+40.)+.30*br*n-.25*(k.y-.5)+.12*sm(.3,.05,k.x)); c=mix(c,mix(uP[0],uP[1],.35+.8*n)*.92,sa*.86*(1.-ck)); top+=sa*.012; } c*=1.-.72*ck; float h0=g.h,v=sm(.040,.004,k.x)*sing*sm(.60,.72,fs(q*.8+130.))*sm(.30,.66,vn(q*4.7+60.))*sm(.03,.10,top+.10*ck-h0); over(g,c,top,.34); g.e+=v*.75; g.c=mix(g.c,uP[9]*.7,v*.75); }
/* red rock in layers: terraces the wind cut, each bed its own colour */
void strata(inout G g,vec2 q,float f){ if(f<-.05)return; float c=fb(q*3.3+9.),e=vn(q*33.),n=(f+.030*(c-.5)+.012*(vn(q*7.)-.5))*13.,i=floor(n),u=fract(n),id=h11(i*1.7+4.); float top=(i+.86*sm(.0,.13,u)+.14*u)/13.*1.02+.010*(c-.5); vec3 cc=mix(uP[3],uP[4],sat(.25+.75*id+.5*(c-.5))); cc=mix(cc,uP[5],step(.68,id)*.65); cc*=.80+.22*e+.20*(c-.5); cc=mix(cc,uP[1]*.90,sm(.55,.80,fs(q*1.3+i*5.)+.25*(1.-u))*.60); cc=mix(cc,uP[5]*1.05,sm(.80,.97,u)*.40); cc*=mix(.42,1.,sm(.0,.26,u)); float cr=sm(.90,.96,rg(q*1.1+i*3.)); cc*=1.-.5*cr; over(g,cc,top-.022*cr,.22); }
`;
  const LANDS = [`
/* ---- the Buried Road: ochre sand; basalt comes up through it, singing in its cracks ---- */
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),pa=1.-sm(.35,1.55,l.pd+.9*(b-.5)); G g=sand(q,(1.-.72*pa)*sm(.10,.9,l.E)*mix(1.,.55,sm(1.8,3.6,l.E)),max(.55*pa*sm(.35,.6,fs(q*.9+4.)),.70*sm(1.5,3.4,l.E+1.6*(b-.5))),l.dr); g.h-=.052*pa*sm(.62,.38,fs(q*.46+31.)); /* the wind has bared the road here and there */
  g.c=mix(g.c,uP[7]*(.72+.5*b),pa*.38);
  float f=(fs(q*.29+vec2(90.,13.))-.60)*1.9+.10*(b-.5)-.30*pa-.16*sm(1.1,.3,l.tr); 
#ifdef ARENA
  f-=.80*sm(1.6,4.0,l.E);
#endif
#ifdef FLIGHT
  f-=.075;
#endif
  basalt(g,q,f*.62-.018,1.); return g; }
`, `
/* ---- the Rust Flats: clay that dried in plates and curled; the red beds under it ---- */
G loam(vec2 p,L l){ vec2 q=p+uK.x; float a=fs(q*.21+3.),b=fs(q*.83+7.),c=fb(q*3.1+1.),e=vn(q*41.),z=h21(floor(q*62.)); float pa=1.-sm(.20,1.10,l.pd+.9*(b-.5)); G g; g.m=.35; g.e=0.; g.g=.16;
  vec2 w=q*.98+.42*(vec2(vg(q*1.1),vg(q*1.1+7.))-.5)+.13*(vec2(vn(q*4.1+2.),vn(q*4.1+9.))-.5); vec3 k=cel(w); float cw=k.y-k.x,wd=.030+.055*vg(q*1.3+50.),in_=sm(wd*.5,wd,cw);
  float curl=(.35+.95*sm(.35,.65,fs(q*.31+15.)))*(1.-.85*pa)*(.5+k.z); float gone=step(.885,k.z)*(1.-pa);
  float ed=sm(.34,.02,cw-wd); float pl=.020+.040*fract(k.z*7.)*(1.-pa)+dot(fract(k.z*vec2(11.,29.))-.5,w-floor(w)-.5)*.055*(1.-pa)+curl*.082*ed*ed; /* dished, its rim lifted */
  /* flakes that peel in thin leaves, small cracks that never went through */
  float fl=fb(q*1.9+k.z*30.),lf=floor(fl*7.),fu=fract(fl*7.); pl+=.0075*(lf-3.)*(1.-.7*pa)*sm(0.,.16,fu); vec3 k2=cel(q*3.6+.5*vec2(c,b)); float c2=k2.y-k2.x,fine2=sm(.060,.012,c2)*sm(.40,.62,vg(q*.8+30.)+.25*pa)*in_; pl-=.012*fine2;
  vec3 pc=mix(uP[0],uP[1],sat(.40+.9*(b-.5)+.55*(fract(k.z*13.)-.5)+.7*(c-.5))); pc=mix(pc,uP[2],sat(.10+.50*ed*curl+.35*sm(.5,.75,fl))*.62); pc*=mix(.80,1.,sm(0.,.14,fu)); pc*=1.-.42*fine2; pc*=.88+.24*e; pc*=1.-.25*step(.95,z); pc=mix(pc,uP[7]*(.72+.55*b),pa*.55);
  float h=mix(-.075-.03*c,pl,in_); vec3 cr=mix(uP[10],uP[0]*.60,sat(.15+.9*c)); vec3 cc=mix(cr,pc,in_); cc=mix(cc,pc*.62,(1.-sm(0.,.05,cw-wd))*in_*.55);
  /* a plate that is gone: the older skin under it, in small tiles */
  if(gone>.5){ vec3 k3=cel(q*4.3+3.); float c3=k3.y-k3.x,t=sm(.03,.09,c3); h=mix(h,-.055+.018*t*k3.z+.010*(c-.5),in_); cc=mix(cc,mix(uP[10]*1.4,mix(uP[0],uP[1],k3.z)*.66*(.8+.4*c),t),in_); }
  g.c=cc; g.h=h+.05*(b-.5);
  /* the vein of rose crystal deep in some cracks */ { float v=(1.-in_)*sm(.60,.74,fs(q*.42+120.)+.05*(c-.5)); g.e=v*.85; g.c=mix(g.c,uP[9]*.75,v*.8); }
  /* dust the wind has drifted over it: it fills the cracks first */
  { G s=sand(q,.8,max(.4*pa,.55*sm(1.5,3.4,l.E)),0.); float lv=(fs(q*.33+44.)-.52)*.62+.10*(b-.5)+l.dr*1.5+.03*pa-.018; float sh=s.h*.55+lv; float d=sh-g.h,kk=sm(-.012,.020,d); g.c=mix(g.c,s.c,kk*.92); g.h=max(g.h,sh); g.m=mix(g.m,1.,kk); g.e*=1.-kk; }
  float f=(fs(q*.26+vec2(90.,13.))-.585)*1.35+.05*(b-.5)-.24*pa-.10*sm(1.0,.3,l.tr); 
#ifdef ARENA
  f-=.5*sm(1.2,2.6,l.E);
#endif
  strata(g,q,f); return g; }
`, `
/* ---- the Moonlit Dunes: cold sand, crisp; long humps of pale rock the wind has planed ---- */
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),pa=1.-sm(.10,1.00,l.pd+.8*(b-.5)); G g=sand(q,(1.-.55*pa)*sm(.10,.9,l.E)*mix(1.,.70,sm(1.8,3.6,l.E)),max(.72*pa,.62*sm(1.6,3.6,l.E+1.6*(b-.5))),l.dr); g.h-=.030*pa; g.c=mix(g.c,uP[7]*(.62+.6*b),pa*.40);
  float f=(fs(vec2(dot(q,WD)*.22,dot(q,vec2(-WD.y,WD.x))*.62)+vec2(33.,8.))-.615)*1.25+.05*(b-.5)-.22*pa-.10*sm(1.0,.3,l.tr); 
#ifdef ARENA
  f-=.5*sm(1.2,2.6,l.E);
#endif
  if(f>-.05){ float c=fb(q*3.3+9.),e=vn(q*31.),ly=sm(.35,.75,fb(q*2.1+3.)),ck=0.; { vec3 k3=cel(q*vec2(1.25,1.7)+.35*vec2(b,c)); ck=sm(.07,.02,k3.y-k3.x); f+=.09*(k3.z-.5); } vec3 cc=mix(uP[3],uP[4],sat(.30+.9*c))*(.84+.3*e); cc=mix(cc,uP[5],ly*.40); cc=mix(cc,uP[1]*.8,sm(.55,.75,fb(q*1.7+9.))*.5); cc*=1.-.7*ck; over(g,cc,f*.60+.02*(c-.5)-.07*ck,.24); }
  return g; }
` ];
  /* what every land shares: quicksand, a puzzle's bowl, the wall a bank is, the edge over the abyss */
  const GROUND = `
G ground(vec2 p){ L l=land(p); vec2 q=p+uK.x; float n1=fs(q*.95+31.),n2=vn(q*3.3+5.),n3=vn(q*11.); G g=loam(p,l);
#ifdef BOWL
  bowl(p,g,l);
#endif
  /* quicksand: a slow funnel, slumped in rings, dark and damp in its eye */
  { float d=l.md+.26*(n1-.5)+.05*(n2-.5),k=sm(-.34,.22,d); if(k>0.){ float r=d*7.5+.7*n1,u=fract(r); float ring=u<.7?u/.7:(1.-u)/.3; G s=sand(q,0.,1.,0.); vec3 c=mix(s.c*.86,mix(uP[10],uP[0],.62)*(.75+.5*n1),sm(-.05,.75,d)); c*=.78+.34*ring; g.c=mix(g.c,c,k); g.h=mix(g.h,-.015-.115*sm(-.1,1.,d)+.022*ring+.004*(n3-.5),k); g.g=mix(g.g,.30+.26*sm(.1,.8,d),k); g.m=mix(g.m,1.,k); g.e*=1.-k; } }
  /* the bank a wall is */
  float w=l.wd+(SEC==2?1.25:.60)*(vg(q*.52+44.)-.5)+.30*(vg(q*1.4+13.)-.5)+.12*(n2-.5)-.06;
  if(w>-1.){
#if SEC==0
    G s=sand(q,.4,0.,0.); float up=sm(-.70,.9,w); g.h=mix(g.h,s.h+.40*up,sm(-.7,-.1,w)); g.c=mix(g.c,s.c,sm(-.7,-.1,w)); g.m=1.; basalt(g,q,-.12+.66*sm(-.34,.55,w)*(.80+.4*vg(q*.9+66.)),.6);
#elif SEC==1
    float up=-.10+.78*sm(-.55,.75,w)*(.82+.36*vg(q*.8+80.)); strata(g,q,up);
#else
    G s=sand(q,.5,0.,0.); float cr=sm(-1.0,.55,w)*(.86+.28*vg(q*.8+80.)),fa=sm(.40,1.2,w); g.h=mix(g.h,s.h*.8+.47*cr*cr*(3.-2.*cr)-.10*fa,sm(-1.0,-.45,w)); g.c=mix(g.c,s.c*mix(1.,1.18,sm(.24,.40,w)*sm(.62,.42,w)*.8),sm(-.6,-.2,w)); g.m=1.;
    { float c=fb(q*3.3+9.),f=(fs(q*.55+vec2(20.,70.))-.52)*1.5+.40*sm(-.1,.5,w)-.30; vec3 cc=mix(uP[3],uP[4],sat(.3+.9*c)); cc=mix(cc,uP[5],sm(.6,.9,fract(f*9.+c))*.4); over(g,cc,.30*sm(-.4,.4,w)+f*.8+.03*(c-.5),.24); }
#endif
  }
#ifdef ARENA
  arena(p,g);
#endif
  if(uK.y>.5){ /* the edge over the abyss: broken stone, and between it the sand that runs away over it */
    float po=sm(.47,.60,vn(q*vec2(.62,.50)+vec2(9.,50.))*.75+.25*n1),E=l.E+.36+.52*(vg(q*.58+vec2(9.,50.))-.5)+.26*(vg(q*1.45+vec2(3.,20.))-.5)+sm(-.1,.5,l.wd)*(.8*(vg(q*.41+vec2(70.,8.))-.42));
    
#ifdef FLIGHT
    po=max(po,sm(.36,.46,vg(q*vec2(.62,.50)+vec2(9.,50.))));
#endif
    vec4 k; float st;
#if SEC==0
    k=colm(q*2.35+.62*(vec2(vg(q*1.3+3.),vg(q*1.3+17.))-.5)+.16*(vec2(vn(q*4.7+3.),vn(q*4.7+17.))-.5)); st=.34*(k.y-.5);
#elif SEC==1
    { vec3 k3=cel(q*vec2(1.5,2.1)+.2*n2); k=vec4((k3.y-k3.x)*.5,k3.z,0.,0.); st=.30*(k3.z-.5)+.10*(n2-.5); }
#else
    { vec3 k3=cel(q*vec2(1.7,2.0)+.3*n2); k=vec4((k3.y-k3.x)*.5,k3.z,0.,0.); st=.26*(k3.z-.5)+.12*(n2-.5); }
#endif
    E+=mix(st,.16*(n2-.5)+.05*(n3-.5),po); if(E<=0.){ g.h=-9.; g.c=mix(uP[3],uP[0],po)*.6; g.g=.1; g.m=po; g.e=0.; return g; }
    float er=sm(1.15,.20,E),rock=er*(1.-po);
#if SEC==0
    basalt(g,q,mix(-.4,.13,sm(0.,.6,rock)),1.);
#elif SEC==1
    { float c=fb(q*3.3+9.),e=vn(q*33.),ck=sm(.06,.015,k.x); vec3 cc=mix(uP[3],uP[4],sat(.25+.8*k.y+.5*(c-.5)))*(.82+.3*e); cc=mix(cc,uP[5],sm(.14,.05,k.x)*.35); cc=mix(cc,uP[2]*.8,sm(.45,.7,fb(q*1.9+7.))*.5); cc*=1.-.7*ck; over(g,cc,mix(-.4,.10,sm(0.,.55,rock))+.10*(k.y-.5)+.014*(c-.5)-.09*ck,.22); }
#else
    { float c=fb(q*3.3+9.),e=vn(q*33.),ck=sm(.06,.015,k.x); vec3 cc=mix(uP[3],uP[4],sat(.25+.8*k.y+.5*(c-.5)))*(.82+.3*e); cc=mix(cc,uP[5],sm(.16,.05,k.x)*.45); cc=mix(cc,uP[1]*.8,sm(.45,.7,fb(q*1.9+7.))*.5); cc*=1.-.7*ck; over(g,cc,mix(-.4,.07,sm(0.,.55,rock))+.10*(k.y-.5)+.014*(c-.5)-.09*ck,.24); }
#endif
    /* the sand: it gathers to a sharp brow, then goes */
    g.h=mix(g.h,min(g.h,.11),po*sm(1.2,.5,E)); float br=sm(.95,.22,E)*po,ov=1.-sm(0.,.24,E); g.h+=br*.075*(1.-ov); g.h-=po*ov*ov*(.20+.22*vn(q*2.7+60.)); if(po>.5){ g.c=mix(g.c,uP[2],sm(.40,.24,E)*sm(.12,.22,E)*.45*po); } g.e*=1.-ov*.6; }
  return g; }
void main(){ vec2 p=uO.xy+gl_FragCoord.xy*uO.z; if(uK.z>0.)p.x=mod(p.x,uK.z); G g=ground(p);
  if(uK.z>0.){ /* a picture that repeats eastward: its first columns grow into its last */ float y=p.x; if(y<3.2){ G k=ground(p+vec2(uK.z,0.)); float w=sm(.25,.75,y/3.2+.34*(fb((p+uK.x)*1.7)-.5)); if(y<.02)w=0.; g.c=mix(k.c,g.c,w); g.h=mix(k.h,g.h,w); g.g=mix(k.g,g.g,w); g.m=mix(k.m,g.m,w); g.e=mix(k.e,g.e,w); } }
  o0=vec4(sqrt(clamp(g.c,0.,1.)),sat(g.m)); o1=vec4(g.h,g.g,g.e,1.); gl_FragDepth=clamp(.5-g.h*.4,.0001,.9999); }`;
  /* kinds: 0 the land by its tiles, 1 the Flight's sand, 2 Sarrukh's Gullet, 3 Oneira's Whorl, 4 Thul-Ammon's Pit, 5 the land with a puzzle's bowl in it */
  const TILES = nx => `
L land(vec2 p){ vec2 u=(p-uX.xy)*uX.zw+.5/${nx}.; vec4 f=textureLod(uF,u,0.),h=textureLod(uH,u,0.); return L(-f.y,f.x,f.z,h.x,h.y,h.z); }
`;
  const KIND = nx => [{ land: TILES(nx) }, { land: `
/* the Flight's sand, a long dune seen from its side: its crest lies along y = 0, it falls toward the viewer */
L land(vec2 p){ float a=6.2832/uK.z*p.x; return L(p.y-.55-.30*sin(a*2.+.6)-.16*sin(a*5.+2.),-3.,-3.,3.,9.,0.); }
` }, { land: `
L land(vec2 p){ float r=length(p); return L(15.3-r,-3.,-3.,3.,9.,0.); }
`, arena: `
/* Sarrukh's Gullet: the sand goes down in rings, as a throat swallows; the bone of the palate shows between them, cracked, and it sings; three basalt sockets */
void arena(vec2 p,inout G g){ float r=length(p),a=atan(p.y,p.x),n1=fs(p*.8+9.),n2=vn(p*3.1),c=fb(p*3.1+uK.x+1.),e=vn(p*31.);
  /* the palate: plates of old bone in a wheel, worn, sunk, the sand lies over most of it */
  { float R0=r+.30*(n1-.5)+.10*(n2-.5),band=floor(R0/1.62),v=fract(R0/1.62),n=floor(5.+band*4.5),u=(a/6.2832+.5)*n+mod(band,2.)*.5+.16*(n1-.5),i=floor(u),f=fract(u); float id=h21(vec2(mod(i,n),band+3.)),dx=min(f,1.-f)*6.2832*max(r,.3)/n,dy=min(v,1.-v)*1.62,k=min(dx,dy)-.030-.05*n2*n2; k=min(k,(dx+dy)-.20-.18*h11(id*9.)); float dome=sm(0.,.40,k); float ck=sm(.915,.965,rg(p*.62+id*9.))*step(.35,id);
    vec3 bc=mix(uP[8]*.34,uP[8]*.70,sat(.30+.6*c+.5*(id-.5)))*(.84+.3*e); bc=mix(bc,bc*vec3(.78,.62,.50),sm(.42,.70,fs(p*1.1+31.))*.7); bc*=1.-.30*sm(.30,.10,cel(p*8.).x)*step(.55,vn(p*2.)); bc*=1.-.66*ck; bc*=mix(.62,1.,sm(0.,.10,k));
    float sink=(fs(p*.36+12.)-.42)*.46+.10*(id-.5); float ru=sin((v*1.62+.10*n2+.05*c)*30.); bc*=1.+.055*ru*(1.-.5*sm(.4,.7,c)); float hh=-.044+.046*dome+.05*(h11(id*7.)-.5)+sink*.66+.0055*ru+.010*(c-.5)-.035*ck-.30*sm(.0,-.02,k)+.05*sm(9.5,3.,r)-.10*sm(11.5,13.2,r);
    /* the rings of sand between: three great folds, sharp inward */ float fo=0.; for(int j=0;j<4;j++){ float R1=2.55+2.62*float(j)+.34*sin(a*3.+float(j)*2.)+.5*(n1-.5),d=r-R1; float w=d<0.?sm(-.34,0.,d):sm(1.55,0.,d); fo=max(fo,w*w*(.115+.025*float(j))); } g.h+=fo-.045*sm(3.0,.6,r); g.c=mix(g.c,uP[2],sm(.75,1.,fo/.14)*.30);
    float h0=g.h; over(g,bc,hh+.02,.30); float vn2=max(ck,sm(.012,-.02,k)*sm(-.10,-.01,k))*sm(.50,.70,fs(p*.42+77.)); g.e+=vn2*.75*sm(-.03,.03,hh+.05-h0); g.c=mix(g.c,uP[9]*.7,vn2*.55*sm(-.03,.03,hh+.05-h0)); }
  /* the spires' sockets */
  for(int i=0;i<3;i++){ vec2 q=p-uMk[i].xy; float t=length(q*vec2(1.,1.16)); if(t<3.0){ float an=atan(q.y,q.x); g.h-=.09*sm(1.7,.5,t); g.c*=1.-.40*sm(1.75,.6,t); basalt(g,p+float(i)*3.3,-.30+.40*exp(-pow((t-1.32-.16*sin(an*3.+float(i)))/.34,2.)),1.); float vv=sm(.030,.006,abs(fract((an/6.2832+.5)*7.+.35*(vg(p*1.7)-.5)+.05*sin(t*5.))-.5)*t*.9)*sm(3.0,1.7,t)*sm(1.1,1.5,t); g.e+=vv*.55; g.c=mix(g.c,uP[9]*.7,vv*.6); g.h-=vv*.012; } }
  /* the rim: the gum of the jaw, bone heaved up in a ridge; the teeth stand in it (things of their own) */
  { float up=sm(12.9,14.2,r+.45*(n1-.5)); basalt(g,p*.9,-.30+.42*up,.5); float gu=exp(-pow((r-14.35-.22*sin(a*9.))/.62,2.)); vec3 bc=mix(uP[8]*.34,uP[8]*.74,sat(.3+.7*c))*(.85+.3*e); bc=mix(bc,uP[3]*1.6,sm(.42,.62,fs(p*1.3+5.))*.75); bc=mix(bc,uP[1]*.8,sm(.52,.70,fb(p*1.9+15.))*.6); over(g,bc,-.10+.34*gu+.05*(c-.5)-.03*sm(.9,.96,rg(p*.8)),.30); }
}
` }, { land: `
L land(vec2 p){ float r=length(p); return L(15.3-r,-3.,-3.,3.,9.,0.); }
`, arena: `
/* Oneira's Whorl: the shell that lay here before her, thirty paces across, turned to red stone: a spiral of ribbed chambers, the clay cracked over it */
void arena(vec2 p,inout G g){ float r=length(p),a=atan(p.y,p.x),n1=fs(p*.8+9.),n2=vn(p*3.1),c=fb(p*3.1+uK.x+1.),e=vn(p*31.);
  /* r = r0 * K^turns: where one is between two seams of the coil */
  { float K=1.62,rr=max(r+.16*(n1-.5),.02),tn=log(rr/.34)/log(K)-a/6.2832,wh=floor(tn),v=fract(tn); float al=(wh+a/6.2832)*1.; float w=rr*(1.-1./K); /* the coil's width here */
    float s=abs(v-.5)*2.,tube=sqrt(sat(1.-s*s*.98)); /* round between its seams */ float rb=(al*(15.+2.*wh)+.55*v*v)+.05*(n2-.5),ru=abs(fract(rb)-.5)*2.,rib=sm(.15,.9,ru); /* ribs that lean forward */
    float in_=sm(13.6,12.7,r+.6*(n1-.5)),lay=sm(.55,.66,fs(p*.27+91.)+.05*(n2-.5)+.10*(1.-in_)-.20*sm(7.,2.,r)); float hh=-.08+(.120+.024*min(w,3.))*tube+.050*rib*tube*min(1.,w)-.03*sm(.10,.0,min(v,1.-v))+.012*(c-.5); float ck=sm(.92,.965,rg(p*.5+3.)); hh-=.05*ck;
    vec3 sc=mix(mix(uP[3],uP[0],.35),mix(uP[4],uP[0],.45),sat(.10+.55*tube+.35*rib+.5*(c-.5))); sc=mix(sc,mix(uP[5],uP[2],.35),sat(rib*tube*.70-.16+.4*(c-.5))); sc=mix(sc,mix(uP[0],uP[1],.6)*.95,sm(.0,.5,1.-tube)*.55+.30*sm(.45,.7,fs(p*.7+17.))); sc*=(.84+.3*e)*(1.-.6*ck); float mv=min(v,1.-v),seam=sm(.085,.02,mv); sc*=1.-.55*seam; float h0=g.h; float hc=hh+.075-.24*lay*lay-.25*(1.-in_); g.h=mix(g.h,min(g.h,.02+.10*lay),in_); over(g,sc,hc,.30);
    float gl=max(sm(.034,.008,mv),ck*.8)*sm(.30,.6,vn(p*3.7+2.))*sm(.42,.66,fs(p*.4+140.))*sm(-.02,.03,hc-h0+.03); g.e+=gl*.8; g.c=mix(g.c,uP[9]*.7,gl*.65); g.c*=1.-.25*sm(1.1,.2,r); }
  /* the four stones' footings: a round of dark slabs, cut to fit, in the clay */
  for(int i=0;i<4;i++){ vec2 q=p-uMk[i].xy; float t=length(q*vec2(1.,1.18)); if(t<2.3){ float an=atan(q.y,q.x),ring=step(.62,t),n=mix(1.,9.,ring),u=(an/6.2832+.5)*n,f=(.5-abs(fract(u)-.5))*6.2832*t/n,id=h21(vec2(floor(u)*ring+ring*4.,float(i)+5.)); float k=min(mix(9.,f-.025-.03*n2,ring),mix(.60-t,min(1.62+.10*id-t,t-.66),ring)); float on=sm(0.,.04,k); g.h=mix(g.h,min(g.h,-.03),sm(2.1,1.6,t)); g.c*=1.-.35*sm(2.1,1.6,t)*(1.-on); vec3 sc=mix(vec3(.040,.026,.030),vec3(.115,.080,.080),sat(.25+.6*c+.4*(id-.5)))*(.84+.3*e); sc=mix(sc,uP[1]*.6,sm(.5,.72,fb(p*2.+4.))*.6); float gr=ring>.5?sm(.028,.012,abs(t-1.16))*sm(.2,.4,vn(p*2.+3.)):sm(.028,.012,abs(t-.36)); g.c=mix(g.c,sc*(1.-.5*gr),on); g.h=mix(g.h,.055+.045*id+.03*sm(0.,.16,k)+.008*(c-.5)-.02*gr,on); g.g=mix(g.g,.36,on); g.m=mix(g.m,0.,on); g.e=mix(g.e,gr*.55*sm(.4,.6,n1),on); g.c=mix(g.c,uP[9]*.6,gr*on*.5*sm(.4,.6,n1)); } }
  /* the rim: beds of red rock, broken */
  { float up=sm(12.7,14.8,r+.7*(n1-.5)); strata(g,p,-.12+.44*up*(.75+.5*vg(p*.9))); }
}
` }, { land: `
L land(vec2 p){ float r=length(p); return L(15.3-r,-3.,-3.,3.,9.,0.); }
`, arena: `
/* Thul-Ammon's Pit: the sand slides in from all sides, step under step, to where the head breaks the black rock; eight holes his arms come up by */
void arena(vec2 p,inout G g){ float r=length(p),a=atan(p.y,p.x),n1=fs(p*.8+9.),n2=vn(p*3.1),c=fb(p*3.1+uK.x+1.),e=vn(p*31.);
  float ro=r+.85*(n1-.5)+.30*sin(a*3.+1.)+.18*sin(a*7.),inn=sm(7.6,6.6,ro); g.h-=.26*sm(7.4,1.8,ro);
  /* slip faces: each slide has a sharp lip above and a fan below */
  { float x=ro*.92+.22*(n2-.5),i=floor(x),u=fract(x); float st=sm(8.2,6.4,ro)*sm(1.7,2.7,ro)*sm(.30,.62,vg(p/max(r,.01)*1.7+vec2(i*5.,i*3.))+.25*n1); float d=u>.80?(1.-u)/.20:u/.80; g.h+=st*.060*d; g.c=mix(g.c,uP[2],st*sm(.70,.80,u)*sm(.92,.82,u)*.34); g.c*=1.-st*.42*sm(.80,.98,u); float run=vn(p/max(r,.01)*(13.+3.*i)+i*7.+x*.25); /* (round the circle, not along an angle: that has an end) */ g.h+=st*.022*(run-.5); g.c*=1.+st*.30*(run-.5); }
  g.c*=mix(1.,.62,sm(6.4,2.,ro)); g.c=mix(g.c,g.c*vec3(.86,.80,1.12),inn*.6);
  /* the black rock he broke, plates heaved outward */
  { vec2 w=p*.86+.26*(vec2(vg(p*1.7),vg(p*1.7+7.))-.5); vec3 k=cel(w); float cw=k.y-k.x-.05-.06*n2,on=sm(0.,.05,cw),pr=sm(4.75,3.9,r+1.1*(k.z-.5)+.4*(n1-.5)); vec2 lp=w-floor(w)-.5; float til=dot(lp,normalize(p+.001))*(-.22)*sm(1.,3.5,r); vec3 rc=mix(uP[3],uP[4],sat(.10+.75*c+.35*(fract(k.z*9.)-.5)))*(.84+.3*e); rc=mix(rc,uP[5],sm(.14,.02,cw)*on*.42); float ck=sm(.92,.97,rg(p*.9+k.z*5.)); rc*=1.-.6*ck; over(g,rc,mix(-.7,-.115+.08*(fract(k.z*17.)-.5)+til+.03*sm(0.,.2,cw)+.012*(c-.5)-.03*ck,pr*on),.36); float seam=pr*(1.-on); g.c=mix(g.c,uP[10]*.8,seam*.85); g.h=mix(g.h,-.36,seam*.8); g.e+=seam*sm(.42,.68,fs(p*.7+50.))*.30; g.c=mix(g.c,uP[9]*.25,seam*sm(.42,.68,fs(p*.7+50.))*.6); }
  /* the sockets */
  for(int i=0;i<8;i++){ vec2 q=p-uMk[i].xy; float t=length(q*vec2(1.,1.28))+.16*(n2-.5)+.10*sin(atan(q.y,q.x)*4.+float(i)*2.); if(t<2.9){ float ri=exp(-pow((t-1.42)/.30,2.)),r2=exp(-pow((t-2.15)/.26,2.)); g.h+=ri*.135+r2*.045; float ho=sm(1.22,.75,t); G s=sand(p+uK.x+4.,0.,1.,0.); g.c=mix(g.c,s.c,sm(2.5,1.9,t)*.7); g.m=mix(g.m,1.,sm(2.4,1.8,t)); g.h-=ho*.22; g.c=mix(g.c,uP[2]*.95,ri*sm(.80,1.,ri)*.28); g.c=mix(g.c,mix(uP[10],vec3(.030,.018,.055),.6),ho*.90); g.c*=1.-.30*sm(1.35,1.1,t)*(1.-ho); g.g=mix(g.g,.42,ho); float cr=sm(.026,.006,abs(fract((atan(q.y,q.x)/6.2832+.5)*6.+.3*(vg(p*1.9)-.5))-.5)*t*1.05)*sm(2.8,1.9,t)*sm(1.5,1.8,t); g.h-=cr*.03; g.c*=1.-.5*cr; } }
  /* the rim: the jaw's black gum */
  { float up=sm(12.8,14.5,r+.6*(n1-.5)); vec4 k=vec4(0.); float f=-.26+.42*up*(.75+.5*vg(p*.9)),cc2=fb(p*2.+3.),ck=sm(.90,.96,rg(p*.9+3.)); vec3 rc=mix(uP[3],uP[4],sat(.2+.9*cc2))*(.84+.3*e); rc=mix(rc,uP[5],sm(.55,.8,cc2)*.4); rc=mix(rc,uP[1]*.55,sm(.50,.70,fb(p*1.6+66.))*.6); over(g,rc*(1.-.6*ck),f+.07*(cc2-.5)-.04*ck+.05*sin(a*31.+3.*n1)*up,.30); }
}
` }, { bowl: `
/* the two bowls: uB.w 1 the Echo Chamber (the red beds, hollowed by sound), 2 the Grub Mounds (cold sand, slumped round every burrow) */
void bowl(vec2 p,inout G g,L l){ vec2 q0=p-uB.xy; float r=length(q0*vec2(1.,1.06)),a=atan(q0.y,q0.x),n1=fs((p+uK.x)*.8+9.),n2=vn((p+uK.x)*3.1),c=fb((p+uK.x)*3.1+1.),e=vn((p+uK.x)*31.);
#if SEC==1
  { float in_=sm(uB.z+.7,uB.z-.3,r+.7*(n1-.5)); if(in_>0.){ float x=(r+.10*(n1-.5)+.05*(n2-.5))/.56,i=floor(x),u=fract(x),id=h11(i*2.3+1.); float ck=sm(.915,.965,rg(p*.55+3.)); /* terraces: rings of sound, frozen */ float st=(i+sm(.62,.98,u))*.030; float hh=-.19+st+.016*sin(u*6.2832)*.8+.010*(c-.5)-.03*ck; vec3 sc=mix(uP[3]*1.1,uP[4]*1.12,sat(.25+.7*id+.5*(c-.5))); sc=mix(sc,uP[5],step(.62,id)*.62+.25*sm(.5,.9,u)); sc*=.84+.3*e; sc*=mix(1.,.60,sm(.90,1.,u)+sm(.08,.0,u)*.6); sc*=1.-.55*ck;
      sc=mix(sc,uP[1]*.92,sm(.46,.70,fs(p*.7+60.)+.10*(1.-u))*.58); float line=sm(.085,.035,abs(u-.02-.98*step(.5,u)))*step(2.5,mod(i+.5,3.)); float li=line*sm(.46,.66,vg(p*.9+4.))*sm(.25,.6,vn(p*5.3+9.));
      g.h=mix(g.h,hh,in_); g.c=mix(g.c,sc,in_); g.g=mix(g.g,.30,in_); g.m=mix(g.m,.1,in_); g.e=mix(g.e,li*.70+ck*.30*sm(.5,.7,n1),in_); g.c=mix(g.c,uP[9]*.62,li*.62*in_);
      /* a channel to every stone, and the stone's round seat */
      for(int j=0;j<6;j++){ if(uMk[j].z<.5)continue; vec2 d=uMk[j].xy-uB.xy,q=p-uMk[j].xy; float len=length(d); vec2 t=d/len; float al=dot(q0,t),ac=abs(dot(q0,vec2(-t.y,t.x))+.05*sin(al*3.+float(j))),ch=sm(.10,.05,ac)*step(.7,al)*sm(len-.55,len-.8,al); g.h-=ch*.045; g.c*=1.-.35*ch; float cv=sm(.040,.012,ac)*step(.7,al)*sm(len-.6,len-.8,al)*sm(.42,.68,vn(p*2.3+7.)); g.e+=cv*.50; g.c=mix(g.c,uP[9]*.55,cv*.6);
        float s=length(q*vec2(1.,1.18)); if(s<1.25){ float an=atan(q.y,q.x),rg2=step(.44,s),nn=mix(1.,8.+floor(h11(float(j)+2.)*3.),rg2),u2=(an/6.2832+.5)*nn+float(j)*.37,f=(.5-abs(fract(u2)-.5))*6.2832*s/nn,id2=h21(vec2(mod(floor(u2),nn)*rg2+rg2*4.,float(j)+5.)),k=mix(.42-s,min(f-.018-.02*n2,min(.98+.07*id2-s,s-.47)),rg2),on=sm(0.,.03,k)*step(.04,id2+rg2*0.); g.c*=1.-.4*sm(1.2,.9,s)*(1.-on); g.h=mix(g.h,min(g.h,-.12),sm(1.05,.95,s)); vec3 bc=mix(vec3(.050,.030,.034),vec3(.150,.098,.092),sat(.25+.6*c+.4*(id2-.5)))*(.84+.3*e); bc=mix(bc,uP[1]*.6,sm(.5,.72,fb(p*2.+4.))*.5); g.c=mix(g.c,bc,on); g.h=mix(g.h,-.045+.040*id2+.03*sm(0.,.14,k)+.03*r*.2,on); g.g=mix(g.g,.36,on); g.e*=1.-on; } }
      /* the middle, where the jaw's hum comes up: a small round mouth of dark glass */
      { float s=length(q0*vec2(1.,1.12)),on=sm(.78,.70,s+.03*n2); g.c=mix(g.c,vec3(.045,.024,.034)*(.6+.9*c),on); g.h=mix(g.h,-.155+.05*sm(.30,.72,s),on); g.g=mix(g.g,.62,on); float rr=sm(.05,.015,abs(fract(s*3.4+.10*n2)-.5)*.29)*sm(.35,.65,vn(p*3.1+2.)); g.h-=on*rr*.02; g.e=mix(g.e,rr*.40,on); g.c=mix(g.c,uP[9]*.40,rr*on*.6); { vec3 cc=mix(uP[0],uP[1],.3+.8*c); float du=on*sm(.48,.66,fb(p*1.9+5.)); g.c=mix(g.c,cc*.9,du*.8); g.e*=1.-du*.8; g.g=mix(g.g,.12,du); } } } }
#elif SEC==2
  { /* the bowl itself, then round every burrow a ring thrown up, slides that run in, a dark eye */ g.h-=.10*sm(uB.z+1.,1.,r); float dm=9.; vec2 dq=vec2(0.); float di=0.; for(int j=0;j<16;j++){ if(uMk[j].z<.5)break; vec2 q=p-uMk[j].xy; float t=length(q*vec2(1.,1.22)); if(t<dm){dm=t;dq=q;di=float(j);} }
    float an=atan(dq.y,dq.x),t=dm+(.14*(n2-.5)+.09*sin(an*3.+di*2.)+.03*sin(an*5.+di))*sm(.15,.8,dm); if(t<2.3){ float k=sm(2.3,1.5,t); G s=sand(p+uK.x+4.,0.,1.,0.); g.c=mix(g.c,s.c*.98,k*.85); float x=t*3.1+.3*n1,u=fract(x),d=u<.72?u/.72:(1.-u)/.28; float run=mix(.5,vn(dq/max(dm,.01)*8.+di*7.+t*.4),sm(.25,.75,dm)); d*=sm(.62,.92,dm); g.h=mix(g.h,-.03,k*.6)+exp(-pow((t-1.04)/.27,2.))*.095+k*.020*d*sm(.25,.6,vg(p*1.3+di))+k*.020*(run-.5)-.045*sm(.82,.30,t); g.c*=1.+k*.34*(run-.5); g.c=mix(g.c,uP[2],k*sm(.62,.74,u)*sm(.92,.76,u)*.18*sm(.3,.6,vg(p*1.3+di))+exp(-pow((t-1.0)/.09,2.))*.20); g.c*=1.-.30*sm(.85,.35,t); }
    float cr=sm(.93,.97,rg(p*.42+uK.x+3.))*sm(1.2,1.8,dm); g.h-=cr*.03; g.c*=1.-.45*cr; }
#endif
}
`, land: TILES(nx) } ];

  /* ======================= 2. the small things in the relief ======================= */
  const IVS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in float aM; layout(location=5) in vec4 aX; layout(location=7) in vec4 i0; layout(location=8) in vec4 i1; layout(location=9) in vec4 i2;
uniform vec4 uO,uV; /* 1 / the relief's size, the layer */ out vec3 vP; out vec2 vU; out vec4 vC,vX; flat out vec4 vI; flat out float vM; out float vZ,vNz;
void main(){ vec3 P=aP*i0.w; vec2 q=vec2(P.x*i1.x-P.y*i1.y,P.x*i1.y+P.y*i1.x); bool lies=aM<.5||(aM>4.5&&aM<5.5)||aM>6.5; float z=(P.z+dot(q,i1.zw))*(lies?1.:.695)+i0.z; if(!lies)q.y*=.72; /* (the eye looks down at 46 degrees: a standing thing is as deep as it is seen; what is part of the floor is not) */ vZ=z; vNz=aN.z; vP=aP; vU=aU; vC=aC; vX=aX; vI=i2; vM=aM; vec2 w=(q+i0.xy-uO.xy)/uO.z; gl_Position=vec4(w*uV.xy*2.-1.,-z*.8,1.); }`;
  const IFS = `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; in vec3 vP; in vec2 vU; in vec4 vC,vX; flat in vec4 vI; flat in float vM; in float vZ,vNz; uniform vec3 uP[12]; uniform vec4 uV;
`, IMAIN = `
void main(){ int m=int(vM+.5); float s=vI.w*61.; vec3 c=pow(vC.rgb,vec3(2.2))*vI.rgb; float h=vZ,g=.2,mo=0.,e=0.; float a=fb(vP.xy*4.+s),b=vn(vP.xy*31.+s);
  if(m==0){ /* a slab of the road: basalt, dressed once; worn in the middle, a border cut round it, the old marks of the song, sand in all its hollows */
    vec2 u=vU; float d=vX.x; float big=fb(vP.xy*1.1+s),rk=rg(vP.xy*.75+s*3.),ck=sm(.915,.955,rk)*step(.30,vI.w),wear=sm(.35,.75,big); c=mix(uP[3]*1.25,uP[4]*1.15,sat(.12+.62*a+.55*(big-.35)))*(.84+.3*b); c=mix(c,uP[6]*1.15,wear*.55); float ed=max(abs(u.x),abs(u.y)); c=mix(c,uP[5],sm(.86,.97,ed+.06*(a-.5))*.55);
    float bo=0.; /* the marks: arcs that answer each other */ float mk=0.; if(vI.w>.76){ float r1=length((u-vec2(-.15,0.))*vec2(1.25,1.)*1.15); mk=sm(.10,.03,abs(fract(r1*2.6)-.5)*.8)*sm(1.45,1.2,r1)*sm(.18,.30,r1)*sm(.30,.55,vn(vP.xy*1.7+s*2.)); }
    float gr=max(bo,mk*.9); h+=.016*(a-.5)+.030*(big-.5)-.020*gr-.035*ck-.008*sm(.4,.2,b)*wear; c*=1.-.55*gr; c*=1.-.72*ck; float sg=step(.55,h11(s)); e=(sm(.952,.985,rk)*step(.30,vI.w)*sm(.45,.62,vn(vP.xy*1.3+s))+mk*.22)*sg*.9; c=mix(c,uP[9]*.75,sat(e)*.7);
    float sd=sm(.60,.80,fb(vP.xy*1.35+s*5.)+.16*sm(.7,1.,ed)+.26*gr+.10*(b-.5)); vec3 sc=mix(uP[0],uP[1],sat(.3+.8*a))*(.86+.26*b); c=mix(c,sc,sd*.88); h+=sd*.012; mo=sd; g=mix(.34,.10,sd); e*=1.-sd*.7; }
  else if(m==1){ /* bone: chalk, grey in its pores, split along its length */ float r=1.-abs(2.*vn(vec2(vU.x*3.+s,vU.y*9.))-1.),po=sm(.70,.80,vn(vP.xy*53.+s)); c*=(.62+.55*a)*(1.-.34*po); c*=1.-.45*sm(.90,.97,r); c=mix(c,uP[0]*.9,sm(.55,.75,fb(vP.xy*5.+s*3.))*.5); c=mix(c,uP[10],vX.z*.92); h+=.004*(r-.5); g=.30; }
  else if(m==2){ /* stone of the land */ c*=.55+.80*a+.25*(b-.5); c=mix(c,uP[1]*.72,sm(.50,.70,a+.25*(b-.5))*.55); h+=.012*(a-.5); g=.24; }
  else if(m==3){ /* a curl of clay */ c=mix(uP[0],uP[1],sat(.35+.9*(a-.3)))*(.80+.4*b); c=mix(c,uP[2],sm(.6,1.,vX.x)*.55); c*=mix(1.,.62,vX.z); g=.18; mo=.3; }
  else if(m==4){ /* a needle of rose crystal: dark at its foot, light in it */ float u=vU.x; c=mix(uP[9]*.35,uP[9],sm(0.,.6,u)); c=mix(c,vec3(1.,.80,.92),sm(.6,1.,u)*.6); c*=.65+.6*step(.5,fract(vU.y*3.+.2)); e=.16+.55*u*u; g=.72; }
  else if(m==5){ /* a grave slab: pale, its edges gone, one line of a name nobody reads */ vec2 u=vU; float ed=vX.x,big=fb(vP.xy*1.6+s),ck=sm(.90,.955,rg(vP.xy*1.3+s*3.))*step(.35,vI.w); c=mix(uP[4],uP[5],sat(.15+.75*a+.5*(big-.4)))*(.82+.32*b); c=mix(c,uP[2]*.9,sm(.82,.97,ed)*.40); float bo=sm(.040,.014,abs(ed-.76))*sm(.25,.5,vn(vP.xy*3.+s)); float gl=0.; if(abs(u.x)<.42&&u.y>-.55&&u.y<.45){ float ry=fract(u.y*5.+.2),id=h21(vec2(floor(u.x*9.+s),floor(u.y*5.+.2))); gl=step(.45,id)*sm(.10,.2,abs(ry-.5)*.0+sm(.32,.18,abs(ry-.5))*.4)*sm(.25,.12,abs(fract(u.x*9.+s)-.5)*.8)*(1.-sm(.45,.65,big)); } float gr=max(bo,gl*.8); c*=1.-.55*gr; c*=1.-.65*ck; h+=.014*(a-.5)-.016*gr-.03*ck; float sd=sm(.52,.74,fb(vP.xy*1.7+s*5.)+.18*sm(.6,1.,ed)+.2*gr); c=mix(c,mix(uP[0],uP[1],sat(.3+.8*a)),sd*.85); h+=sd*.010; mo=sd; g=mix(.26,.1,sd); }
  if(uV.z>1.5){ /* a dent: what walked here */ vec2 u=vU; float d=0.,ri=0.; if(m==7){ /* a dead man's foot: heel, ball, the bones of five toes */ float w=mix(.40,.62,sm(-.6,.5,u.y))*(1.-.22*sm(.2,-.1,u.y)*sm(-.6,-.1,u.y)); float k=length(vec2(u.x/w,(u.y+.18)/.62)); d=sm(1.,.72,k); for(int i=0;i<5;i++){ float x=-.46+.22*float(i); d=max(d,sm(1.,.5,length((u-vec2(x,.62+.16*cos(x*2.2)))/vec2(.095,.20)))); } ri=sm(1.45,1.05,k)*(1.-d); }
      else if(m==8){ /* a serpent that throws itself sideways */ float x=u.x,y=u.y-.55*x*x*.9; d=sm(.20,.10,abs(y))*sm(1.,.86,abs(x)); ri=sm(.42,.22,y)*step(0.,y)*sm(1.,.8,abs(x))*(1.-d); } else { /* small claws */ for(int i=0;i<3;i++){ float t=(float(i)-1.)*.62; vec2 v=vec2(u.x*cos(t)-u.y*sin(t),u.x*sin(t)+u.y*cos(t)); d=max(d,sm(1.,.4,length((v-vec2(0.,.42))/vec2(.10,.44)))); } }
    float n=.80+.4*b; vec3 k=mix(uP[0]*.92,uP[2],sat(ri)*step(d,.2)); float al=max(d*.42,ri*.20)*n; o0=vec4(sqrt(clamp(k,0.,1.))*al,al); o1=vec4((-d*vX.y*.05+ri*.012)*n,0.,0.,0.); return; }
  if(uV.z>.5){ if(vNz<.02||h<.006+.012*b)discard; o0=vec4(sqrt(clamp(c,0.,1.)),1.); o1=vec4(h,g*.8,e,0.); return; }
  if(m==0||m==5){ if(vX.x>.995)discard; } o0=vec4(sqrt(clamp(c,0.,1.)),mo); o1=vec4(h,g,e,1.); }`;

  /* ======================= 3. as the eye sees it ======================= */
  const VIEW = sec => `#version 300 es
precision highp float; precision highp int;
#define SEC ${sec}
out vec4 oC; uniform sampler2D u0,u1; uniform vec4 uO; /* corner (tiles), 1 / px, canvas height */ uniform vec4 uR; /* the relief's corner, 1 / its side in tiles */ uniform vec4 uZ; /* the highest point, a pixel of the relief (tiles), seed, void */
uniform vec3 uL,uKey,uSky,uGnd,uRim,uP[12]; uniform vec4 uGl[16]; uniform float uGn,uPe,uAm;
`, VMAIN = `
float gn(vec2 p){ vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(h22(i)*2.-1.,f),dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),u.x),mix(dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1)),u.x),u.y); }
float vg(vec2 p){ return clamp(.5+1.25*gn(p),0.,1.); }
float fs(vec2 p){ float r=.5*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; r+=.25*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; return clamp(.5+1.34*(r+.125*gn(p)),0.,1.); }
float H(vec2 p){return textureLod(u1,(p-uR.xy)*uR.zw,0.).x;}
/* the light is not the same everywhere: long soft bands of shade (the jaw's teeth, high dust, thin cloud) */
float poolA(vec2 p){ vec2 q=mat2(.80,.60,-.60,.80)*(p+uZ.z); q+=1.4*vec2(vg(q*.31),vg(q*.31+9.)); float k=sm(.33,.67,fs(q*vec2(.13,.24)+vec2(4.,11.)));
#if SEC==1
  return mix(.86,1.08,k);
#elif SEC==2
  return mix(.62,1.22,k);
#else
  return mix(.72,1.15,k);
#endif
}
void main(){ vec2 s=uO.xy+vec2(gl_FragCoord.x,uO.w-gl_FragCoord.y)*uO.z; float z=uZ.x,b=z; bool hit=false;
  for(int i=0;i<80;i++){ if(H(vec2(s.x,s.y+z))>=z){hit=true;break;} b=z; z-=z>.34?.040:.020; if(z<-.66)break; }
  if(!hit){ /* the abyss: only the shade of the lip on what hangs under it */ if(uZ.w<.5){oC=vec4(0.);return;} float k=0.; for(int i=1;i<9;i++){ float d=.085*float(i); if(H(s-vec2(.04*float(i),d+.22))>-2.){k=max(k,1.-d/.75);} } k=k*k*.55; oC=vec4(uGnd*.02*k,k); return; }
  { float a=z; for(int i=0;i<5;i++){ float m=(a+b)*.5; if(H(vec2(s.x,s.y+m))>=m)a=m; else b=m; } z=a; }
  vec2 p=vec2(s.x,s.y+z),u=(p-uR.xy)*uR.zw; vec4 A=textureLod(u0,u,0.),B=textureLod(u1,u,0.); vec2 ow=vec2(H(p-vec2(.07,0.))-H(p+vec2(.07,0.)),H(p-vec2(0.,.07))-H(p+vec2(0.,.07))); ow=dot(ow,ow)>1e-5?normalize(ow):vec2(0.,1.); { vec2 pi=p-vec2(0.,uZ.y*2.2); vec2 ui=(pi-uR.xy)*uR.zw; vec4 Bi=textureLod(u1,ui,0.); if(B.x<-2.){ A=textureLod(u0,ui,0.); B=Bi; } else if(Bi.x>B.x){ float w=sm(.012,.060,Bi.x-B.x); A=mix(A,textureLod(u0,ui,0.),w); B=mix(B,Bi,w); } /* a flank: what stands behind its edge, a little farther in, so that no steps of the relief's own pixels run down it */ for(int i=2;i<5;i++){ vec2 uq=(p-ow*uZ.y*1.7*float(i)-uR.xy)*uR.zw; vec4 Bq=textureLod(u1,uq,0.); if(Bq.x>B.x+.035&&Bq.x>z+.05){ B=Bq; A=textureLod(u0,uq,0.); } } } vec3 col=A.rgb*A.rgb; float gl=B.y,so=A.a,top=B.x; if(top<-2.){ top=z; gl=.1; }
  float e=uZ.y*1.15,e2=.050; vec2 g1=vec2(H(p+vec2(e,0.))-H(p-vec2(e,0.)),H(p+vec2(0.,e))-H(p-vec2(0.,e)))/(2.*e),g2=vec2(H(p+vec2(e2,0.))-H(p-vec2(e2,0.)),H(p+vec2(0.,e2))-H(p-vec2(0.,e2)))/(2.*e2); g1=clamp(g1,-2.6,2.6); g2=clamp(g2,-2.4,2.4); vec2 gr=g1*.74+g2*.40; vec3 n=normalize(vec3(-gr,1.)),V=vec3(0.,.695,.719);
  /* a steep flank: the land cut open */
  float dp=top-z,under=sat((dp-.02)*5.),deep=sat((dp-.10)*6.),stand=sm(.0,.34,z-H(p+ow*.26)); /* stand: how far over what lies at its foot */ if(under>0.){ float x=s.x+uZ.z,cs=1.;
#if SEC==0
    { float cx=x*2.35+.25*(vn(vec2(x*2.,3.))-.5),i=floor(cx),f=fract(cx),jo=sm(.05,.0,abs(fract(z*2.3+h11(i)*5.)-.5)*.42); vec3 k=mix(uP[3],uP[4],sat(.25+.6*vn(vec2(x*9.,z*2.))+.4*(h11(i*3.)-.5)))*mix(1.35,.55,f)*(1.-.45*jo)*(.8+.4*vn(vec2(x*21.,z*17.))); k*=mix(.45,1.,sm(.0,.10,min(f,1.-f))); vec3 sk=mix(uP[0],uP[1],vn(vec2(x*17.,z*1.6)))*(.72+.5*vn(vec2(x*31.,z*3.))); col=mix(col,mix(k,sk,so),deep*.92); }
#elif SEC==1
    { float bb=z*11.+.9*vn(vec2(x*.8,z*1.5))+.35*vn(vec2(x*4.,z*5.)),i=floor(bb),f=fract(bb),id=h11(i*1.9+2.); vec3 k=mix(uP[3],uP[4],sat(.2+.8*id)); k=mix(k,uP[5],step(.66,id)*.6); k*=mix(.52,1.10,sm(0.,.30,f))*(.78+.4*vn(vec2(x*13.,z*21.))); k*=1.-.5*sm(.92,.97,vn(vec2(x*2.6+i*3.,2.))*.5+.5*vn(vec2(x*7.+i,5.))+.2); vec3 sk=mix(uP[0],uP[1],vn(vec2(x*17.,z*1.6)))*(.75+.5*vn(vec2(x*31.,z*3.))); col=mix(col,mix(k,sk,so*so),deep*.92); }
#else
    { float bb=z*7.+1.2*vn(vec2(x*.9,z*1.5)),f=fract(bb); vec3 k=mix(uP[3],uP[4],sat(.2+.8*vn(vec2(x*3.,z*5.))))*mix(.62,1.15,sm(0.,.4,f))*(.78+.4*vn(vec2(x*13.,z*17.))); vec3 sk=mix(uP[0],uP[1],vn(vec2(x*17.,z*1.6)))*(.72+.5*vn(vec2(x*31.,z*3.))); col=mix(col,mix(k,sk,so),deep*.92); }
#endif
    col*=mix(1.,cs*.92,under);
    /* the face itself: it looks outward, broken into planes; round under the edge */ vec2 fq=vec2(x*4.3+ow.y*2.,z*3.7); float f1=vn(fq),f2=vn(fq+17.); vec3 nw=normalize(vec3(ow+(vec2(f1,f2)-.5)*1.1,mix(.75,.02,sm(.0,.26,dp))+.5*(vn(fq*2.3+5.)-.5))); n=normalize(mix(n,nw,under)); col*=mix(1.,.72+.62*f1,deep); }
  /* hollows: how much of the sky the things round it take */
  float oc=0.; for(int i=0;i<10;i++){ float a=2.39996*float(i)+.7,r=.030+.036*float(i); float d=H(p+r*vec2(cos(a),sin(a)))-z; oc+=sat(d/r*.80-.05)*(1.-.045*float(i)); } oc=1.-sat(oc/5.4); oc=mix(oc,mix(.34,.92,stand),under); /* (a face sees half the sky, less at its foot) */
  /* the low light's long soft shadows */
  float sh=1.; { vec2 d=normalize(uL.xy); float sl=uL.z/length(uL.xy); vec2 pf=p+ow*.10*under; for(int i=1;i<17;i++){ float t=.0050*float(i*i)+.006; float zr=z+.004+t*sl; if(zr>uZ.x+.02)break; sh=min(sh,1.-sat((H(pf+d*t)-zr)/(.008+.13*t))); } }
  float pool; if(uPe>0.){ float y=mod(p.x,uPe); pool=mix(poolA(vec2(y+uPe,p.y)),poolA(vec2(y,p.y)),sm(0.,5.,y)); } else pool=poolA(p);
  float ndl=dot(n,uL),lt=min(2.1,sat(mix(ndl,ndl*.93+.05,so))/uL.z)*mix(.05,1.,sh); vec3 amb=mix(uGnd,uSky,sat(n.z*.5+.5)); vec3 h=normalize(uL+V); float ro=mix(.88,.16,gl),r2=ro*ro; float sp=min(2.6,.25/(r2*r2)*pow(sat(dot(n,h)),2./(r2*r2)-1.9))*(1.-.55*ro);
  vec3 c=col*(uKey*lt*pool*.66+amb*uAm*mix(.22,1.,oc)); c*=mix(.62,1.,oc); c+=col*uKey*vec3(1.,.74,.54)*under*(.10+.12*(1.-stand)); /* the lit sand throws light back at it */ c+=.04*uKey*sp*sh*pool*(1.-.8*so);
  /* a grain here and there throws the light back */ c+=so*uKey*step(.9982,h21(floor((p+uZ.z)*66.)))*sh*lt*.12*(1.-under);
  c+=col*uRim*pow(1.-sat(dot(n,V)),2.6)*sm(-.1,.7,dot(n,normalize(vec3(.35,-.72,.62))))*.22*oc;
  c+=col*(uRim*.60+uSky*.45)*sat(n.y*1.15-.10)*mix(.45,1.,oc)*sm(.05,-.30,z)*.9; /* the abyss's own light on what hangs over the edge */
  c+=col*B.z*1.9; { vec3 gs=vec3(0.); for(int i=0;i<16;i++){ if(float(i)>=uGn)break; vec4 q=uGl[i]; vec2 d=q.xy-p; float r=length(d); if(r>q.z)continue; float f=1.-r/q.z; vec3 l=normalize(vec3(d,.14)); gs+=uP[11]*f*f*q.w*(.30+.85*sat(dot(n,l))); } vec3 cg=mix(col,vec3(dot(col,vec3(.3,.5,.2))),.5); c+=(cg*1.4+.004)*gs*mix(.35,1.,oc); }
#if SEC!=2
  { float lm=sat(lt*sh*.62); vec3 g=vec3(dot(c,vec3(.32,.52,.16))); c=mix(mix(g,c,SEC==1?.95:.80)*(SEC==1?vec3(1.05,.86,.94):vec3(.94,.85,1.16)),mix(g,c,.97)*vec3(1.06,1.03,.89),sm(.08,.62,lm)); }
#endif
  c=c*(1.+c*.10)/(1.+c*.46); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.46);
  /* where the land breaks off: stone in steps, sand in a thinning veil */
  float al=1.; if(uZ.w>.5&&z<.0&&min(min(H(p+vec2(0.,uZ.y*2.5)),H(p+vec2(0.,.12))),min(H(p+vec2(0.,.26)),H(p+vec2(0.,.44))))<-2.){ /* (at the land's own edge only: a pit's floor is as deep and stays whole) */ float x=s.x+uZ.z; float ls=.20*(vn(vec2(x*2.1,3.))-.5)+.13*(vn(vec2(x*6.3,z*1.5))-.5)+.08*so*(vn(vec2(x*23.,z*1.3))-.5); if(uZ.x>.55&&uZ.x<.80){ /* an arena (its relief's height tells): the cliff stands right behind, so the stones end in broken feet, not in a dark veil */ ls+=.16*(h11(floor(x*4.3+.4*vn(vec2(x*3.,9.))))-.5); al=sm(-.44,-.37,z+ls)*sm(-.655,-.60,z); c*=mix(.66,1.,sm(-.42,-.05,z+.5*ls)); } else { al=sm(-.61,-.20,z+ls)*sm(-.655,-.58,z); c*=mix(.46,1.,sm(-.52,.0,z+.5*ls)); } }
  oC=vec4(c,1.)*al; }`;

  /* ======================= the meshes of the small things: x east, y south, z up, tiles; the material is the number INST knows ======================= */
  const LIB = (() => { let M = null; return () => { if (M) return M; M = {}; const one = (fn, q) => { const B = A.builder(q || 0.6); fn(B); return B.done(); }, R = A.rnd, W = [1, 1, 1], TAU = Math.PI * 2, n2 = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), h = (i, j) => A.hsh(X + i, Y + j, s); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; };
    /* a dressed slab, lx by ly half, t thick: its top a little hollow, its edges eaten, a corner or two gone. The top alone, falling away steeply at the edge. uv -1..1, edge byte: 0 mid .. 1 rim */
    const slab = (seed, lx, ly, t, mat, out) => one(B => { const rn = R(seed), cut = [0, 1, 2, 3].map(() => (rn() < 0.45 ? rn.r(0.12, 0.42) : rn.r(0.02, 0.07))); B.m(mat).c(W); const ed = (x, y) => { let e = Math.max(Math.abs(x), Math.abs(y)); if (out) e = out(x, y); const i = (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0), k = (Math.abs(x) - 1) * lx + (Math.abs(y) - 1) * ly + cut[i] * Math.min(lx, ly) * 1.6; e = Math.max(e, 1 + k / Math.min(lx, ly)); return e + 0.050 * (n2(x * 5 + 9, y * 5 + 9, seed) - 0.5) + 0.025 * (n2(x * 13 + 9, y * 13 + 9, seed + 1) - 0.5); };
      B.grid((u, v) => { const x = (u * 2 - 1) * 1.05, y = (v * 2 - 1) * 1.05, e = ed(x, y), dn = cl((e - 0.93) / 0.07, 0, 1); return [x * lx, y * ly, t * (1 - 0.10 * (1 - Math.min(1, e)) ) - 0.05 * t * dn - (0.9) * Math.max(0, dn - 0.55)]; }, 44, 34, { flip: true, uv: (u, v) => [(u * 2 - 1) * 1.05, (v * 2 - 1) * 1.05], e: (u, v) => cl(ed((u * 2 - 1) * 1.05, (v * 2 - 1) * 1.05), 0, 1), a: () => lx / 2 }); }, 1);
    const cl = A.cl;
    M.slab0 = slab(3, 0.86, 0.56, 0.12, 0); M.slab1 = slab(7, 0.66, 0.60, 0.12, 0); M.slab2 = slab(12, 1.05, 0.52, 0.12, 0); M.slab3 = slab(19, 0.50, 0.50, 0.12, 0); M.slab4 = slab(23, 0.78, 0.40, 0.12, 0);
    /* a grave's stone: a round head */ const head = (x, y) => (y < -0.25 ? Math.max(Math.abs(x), Math.hypot(x, (y + 0.25) / 0.75)) : Math.max(Math.abs(x), Math.abs(y))); M.grave0 = slab(31, 0.34, 0.58, 0.10, 5, head); M.grave1 = slab(37, 0.40, 0.52, 0.11, 5); M.grave2 = slab(41, 0.30, 0.62, 0.09, 5, (x, y) => Math.max(Math.abs(x) * (y < -0.4 ? 1 + (-0.4 - y) * 1.1 : 1), Math.abs(y)));
    /* bones: a long one, ribs, a joint of the back, splinters, a small skull */
    const T3 = (B, P, r, seg) => B.tube(P, r, { seg: seg || 8 });
    for (let i = 0; i < 2; i++) M['long' + i] = one(B => { const L = [0.30, 0.22][i]; B.m(1).c(W); const P = []; for (let k = 0; k <= 8; k++) { const t = k / 8 * 2 - 1; P.push([t * L, 0.015 * Math.sin(t * 2), 0.026]); } T3(B, P, t => 0.022 + 0.016 * Math.pow(Math.abs(t * 2 - 1), 4), 9); for (const s of [-1, 1]) for (const d of [-1, 1]) B.ell([s * L, d * 0.026, 0.030], [0.036, 0.030, 0.032], { seg: 8, rings: 5 }); });
    for (let i = 0; i < 3; i++) M['rib' + i] = one(B => { const L = [0.55, 0.80, 0.38][i], n = [3, 1, 4][i]; B.m(1).c(W); for (let j = 0; j < n; j++) { const P = [], o = j * 0.13 - (n - 1) * 0.065, l = L * (1 - 0.10 * Math.abs(j - (n - 1) / 2)); for (let k = 0; k <= 12; k++) { const u = k / 12, a = u * 1.9 + 0.3; P.push([o * 1.25 + Math.sin(a) * l * 0.40 - 0.10, Math.cos(a) * l * 0.60 - 0.05, 0.030 * Math.sin(u * 3.0) + 0.004 - 0.02 * u]); } T3(B, P, t => 0.026 * (1 - 0.65 * t) + 0.005, 7); } });
    for (let i = 0; i < 2; i++) M['spine' + i] = one(B => { const n = [1, 5][i]; B.m(1).c(W); for (let j = 0; j < n; j++) { const x = (j - (n - 1) / 2) * 0.155, y = 0.05 * Math.sin(j * 0.9), s = 1 - 0.09 * j; B.ell([x, y, 0.035], [0.062 * s, 0.066 * s, 0.056 * s], { seg: 9, rings: 6 }); for (const d of [-1, 1]) T3(B, [[x, y, 0.04], [x + 0.015, y + d * 0.08 * s, 0.050], [x + 0.03, y + d * 0.145 * s, 0.018]], [0.026 * s, 0.009], 6); T3(B, [[x, y, 0.07], [x + 0.03, y, 0.125 * s]], [0.022 * s, 0.008], 6); } });
    for (let i = 0; i < 3; i++) M['chip' + i] = one(B => { const rn = R(61 + i); B.m(1).c(W); for (let j = 0; j < 4 + i * 2; j++) { const a = rn() * TAU, d = j ? rn.r(0.05, 0.20) : 0, x = Math.cos(a) * d, y = Math.sin(a) * d, b = rn() * TAU, l = rn.r(0.02, 0.07); T3(B, [[x - Math.cos(b) * l, y - Math.sin(b) * l, 0.006], [x, y, 0.018], [x + Math.cos(b) * l, y + Math.sin(b) * l, 0.006]], [rn.r(0.007, 0.014), 0.004], 5); } });
    M.skull0 = one(B => { B.m(1).c(W).ell([0, 0, 0.055], [0.105, 0.080, 0.075], { seg: 12, rings: 8 }).ell([0.105, 0, 0.034], [0.080, 0.046, 0.040], { seg: 10, rings: 6 }); B.fr(1); for (const d of [-1, 1]) B.ell([0.040, d * 0.044, 0.098], [0.026, 0.021, 0.018], { seg: 8, rings: 5 }); B.ell([0.155, 0, 0.060], [0.020, 0.013, 0.012], { seg: 6, rings: 4 }); B.fr(0); for (const d of [-1, 1]) T3(B, [[-0.03, d * 0.06, 0.09], [-0.09, d * 0.15, 0.13], [-0.03, d * 0.23, 0.11], [0.03, d * 0.25, 0.10]], [0.022, 0.004], 7); });
    for (let i = 0; i < 4; i++) M['stone' + i] = one(B => { const rn = R(71 + i); B.m(2).c(W); for (let k = 0; k < [1, 3, 5, 9][i]; k++) { const s = k ? rn.r(0.018, 0.05) : [0.13, 0.080, 0.050, 0.022][i], a = rn() * TAU, d = k ? rn.r(0.07, [0, 0.19, 0.20, 0.26][i]) : 0; B.rock([Math.cos(a) * d, Math.sin(a) * d * 0.8, s * 0.12], [s * 1.25, s, s * 0.66], 80 + i * 7 + k, { sub: 1, cuts: 8, rough: 0.20 }); } });
    /* a leaf of clay that let go and rolled itself up */
    for (let i = 0; i < 3; i++) M['curl' + i] = one(B => { const L = [0.16, 0.22, 0.12][i], wd = [0.10, 0.08, 0.09][i], ph = i * 2.1; B.m(3).c(W); for (const s of [-1, 1]) { B.fr(s < 0 ? 0 : 0.6).grid((u, v) => { const t = (u * 2 - 1) * 1.25, r = L * 0.72, y = (v * 2 - 1) * wd * (1 - 0.20 * Math.abs(t)) + 0.012 * Math.sin(u * 9 + ph); return [Math.sin(t) * r, y + 0.10 * Math.sin(t) * wd, r * (1 - Math.cos(t)) * 0.62 + 0.010 + (s < 0 ? 0 : 0.006)]; }, 12, 5, { flip: s > 0, e: u => Math.abs(u * 2 - 1) }); } B.fr(0); });
    /* needles of rose crystal, splayed out of a crack */
    for (let i = 0; i < 3; i++) M['need' + i] = one(B => { const rn = R(91 + i), n = [5, 8, 3][i]; B.m(4).c(W); for (let j = 0; j < n; j++) { const a = j / n * TAU + rn.s(0.5), l = rn.r(0.09, 0.22) * (j ? 1 : 1.35), le = j ? rn.r(0.35, 0.85) : 0.12, r = l * 0.13 + 0.006, d0 = j ? 0.03 : 0, ax = [Math.cos(a) * Math.sin(le), Math.sin(a) * Math.sin(le), Math.cos(le)], e1 = A.V3.nrm(A.V3.cross(ax, [0.3, 0.2, 1])), e2 = A.V3.cross(ax, e1); B.grid((u, v) => { const t = v * TAU, k = u < 0.72 ? 1 - 0.12 * u : (1 - u) / 0.28 * 0.91, q = [Math.cos(t) * r * k, Math.sin(t) * r * k]; return [Math.cos(a) * d0 + ax[0] * l * u + e1[0] * q[0] + e2[0] * q[1], Math.sin(a) * d0 + ax[1] * l * u + e1[1] * q[0] + e2[1] * q[1], ax[2] * l * u + e1[2] * q[0] + e2[2] * q[1]]; }, 4, 6, { cv: true, uv: (u, v) => [u, v] }); } });
    /* dents: a flat card, its picture is INST's */
    const card = (m, a, b, dp) => one(B => { B.m(m).c(W).grid((u, v) => [(u * 2 - 1) * a, (v * 2 - 1) * b, 0], 1, 1, { flip: true, uv: (u, v) => [(u * 2 - 1) * 1.1, (v * 2 - 1) * 1.1], a: () => dp }); }); M.foot0 = card(7, 0.115, 0.185, 0.9); M.snake0 = card(8, 0.42, 0.34, 0.7); M.claw0 = card(9, 0.085, 0.085, 0.5);
    return M; }; })();
  return { SEC, HEAD, SAND, LANDS, GROUND, KIND, IVS, IFS, IMAIN, VIEW, VMAIN, LIB };
})();
if (typeof window !== 'undefined') window.DUN_LAND = DUN_LAND;
