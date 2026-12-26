/* ---------- HD, the Pale Aurora: WHAT the ground is (AUR_LAND; vNEXT HD, docs/HD-RIFTS.md). 381-aur-ground.js is the painter that uses it ----------
   The shaders of the three lands and the three arenas, and the small things that lie in them. SEC 0 the Split Iceberg (thick snow over deep glacier ice), 1 the Observatory Ruins (slate flags, brass, star charts under
   hoarfrost, ice under them), 2 the Whiteout Summit (snow the wind has packed and cut, windows of clear ice).
   GROUND   the land from straight above, three pictures: o0 colour + how much snow; o1 height, gloss, light, -; o2 ice, metal, white cracks, what lies buried
            snow(): a drift's soft back, the crust the wind has undercut in layers, small ripples      ice(): the glacier's old layers, two nets of cracks, sun cups      slab(): flags split out of squares, no two alike
   INST     the small things in the relief: layer 0 stands by itself, 1 rides on the ground, 2 are dents (footprints, a sledge's runners), 3 lies DEEP IN THE ICE (bones: only o2's fourth channel)
   VIEW     every pixel's ray walked through that relief as the game's eye sees it. In ice it goes on: each crack is a white sheet that hangs down into it, bubbles stand in strings, the bones lie a hand
            deeper, the blue closes over them; its skin mirrors the lights of the sky ---------- */
var AUR_LAND = (() => {
  if (typeof AF_ART === 'undefined') return null;
  const A = AF_ART;
  /* pal: 0 snow in a hollow, 1 snow, 2 snow in the light | 3 rock dark, 4 rock, 5 its worn edge | 6 ice deep, 7 ice, 8 ice white | 9 its light | 10 hoarfrost | 11 brass dark, 12 brass | 13 trodden snow */
  const SEC = [
    { key: 'ice', light: 'aurglacier', pal: ['#5F7DA6', '#96B0D0', '#E2EEF8', '#0D131F', '#232F42', '#5D7690', '#042040', '#176A94', '#C4ECF6', '#7DF0C4', '#CFE4F2', '#4A3418', '#C99A4E', '#8CA6C6'], l: [-0.80, -0.30, 0.50], amb: 0.62, ex: 1.05, stones: ['#243044', '#31435C', '#1A2232'], flat: ['#7F9CBE', '#1C5A80'] },
    { key: 'obs', light: 'aurobs', pal: ['#66809E', '#9FB4C8', '#ECF2F7', '#141C28', '#3C5060', '#8CA2B0', '#06243A', '#256F88', '#C8F2EC', '#8CF2C8', '#CBDCE6', '#54401F', '#CDA768', '#8CA2B4'], sun: [1.22, 1.40, 1.44], sky: [0.34, 0.46, 0.62], l: [-0.78, -0.30, 0.54], amb: 0.68, ex: 1.08, stones: ['#2C3E4A', '#3C525E', '#22303A'], flat: ['#2C3E4A', '#7E9CA6'] },
    { key: 'summit', light: 'aursummit', pal: ['#647DA8', '#A6B8CF', '#F0F1F2', '#181B23', '#3A3F4B', '#8E929C', '#0C4468', '#3E92BA', '#EAF6FA', '#FFB35C', '#DDE6EE', '#4A3418', '#C99A4E', '#A4B0C2'], l: [-0.84, -0.26, 0.42], amb: 0.60, ex: 0.92, stones: ['#30343F', '#454A56', '#22252E'], flat: ['#A2AFC2', '#5E93AE'] } ];

  /* ======================= 1. the land from above ======================= */
  const HEAD = (sec, arena) => `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
#define SEC ${sec}
#define ARENA ${arena}
uniform sampler2D uF,uH; uniform vec4 uO; /* the picture's corner (tiles), 1 / pixels a tile, - */ uniform vec4 uX; /* the fields' corner, 1 / side */ uniform vec4 uK; /* seed, void outside, -, - */ uniform vec3 uP[14]; uniform vec4 uMk[16]; /* what is laid into the floor: x, y, size, kind */
struct G{vec3 c;float h,g,m,e,i,k,w;}; /* colour, height, gloss, snow, light, ice, metal, white cracks */
/* distances: E in from the void's edge, wd into a wall, md into bare ice, tr from a prop, pd from the trodden way; dr the drift banked behind the props, ba where the ice is swept bare */
struct L{float E,wd,md,tr,pd,dr,ba;};
`;
  const NOISE = `
float gn(vec2 p){ vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(h22(i)*2.-1.,f),dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),u.x),mix(dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1)),u.x),u.y); }
float vg(vec2 p){ return clamp(.5+1.25*gn(p),0.,1.); }
float fs(vec2 p){ float r=.5*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; r+=.25*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; return clamp(.5+1.34*(r+.125*gn(p)),0.,1.); }
float ln(float d,float w,float px){ return 1.-sm(w-px*.5,w+px*.7,abs(d)); }
`;
  const STUFF = `
const vec2 WD=vec2(.906,.423); /* the wind goes this way */
vec2 wnd(vec2 q){ return vec2(dot(q,WD),dot(q,vec2(-WD.y,WD.x))); }
/* a drift's back: long up the wind, a brow, a short soft lee: height, how much one stands in the lee */
vec2 drift(float x){ float f=fract(x); return f<.74?vec2(sm(0.,1.,pow(f/.74,1.25)),0.):vec2(sm(0.,1.,(1.-f)/.26),sm(.74,.82,f)*sm(1.,.90,f)); }
/* the crust the wind has cut: tongues that lie over one another like scales, long down the wind, each steep where it meets it; height 0..1, the shade at a tongue's foot, its bright lip */
vec4 tong(vec2 p){ vec2 i=floor(p),f=fract(p),lo=vec2(0.); float a=9.,b=9.,k=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.80+.10,r=g+o-f; float d=length(r)-.14*h21(i+g+2.7); if(d<a){b=a;a=d;k=h21(i+g+.5);lo=-r;}else if(d<b)b=d; } return vec4((b-a)*.62,k,lo); }
vec3 crust(vec2 q,float s,float n){ vec2 a=wnd(q); a.y+=.30*(vg(a*vec2(.40,.9)+s)-.5)+.10*(vn(a*vec2(1.3,3.1)+s)-.5); a.x+=.35*(vn(a*vec2(.7,2.3)+s+5.)-.5); vec4 k=tong(vec2(a.x*.50,a.y*1.75)*n+s),m=tong(vec2(a.x*1.05,a.y*3.9)*n+s+31.); float e1=sm(.0,.17,k.x),e2=sm(.0,.16,m.x); float h=(.62-.66*k.z+.20*(k.y-.5))*e1+.34*(.55-.7*m.z)*e2*step(.45,m.y); return vec3(sat(h),(1.-sm(.0,.10,k.x))*.8,sm(-.05,-.38,k.z)*sm(.05,.16,k.x)); }
float rip(float x){ float f=fract(x); f=f<.66?f/.66:(1.-f)/.34; return f*f*(3.-2.*f); }
/* snow: big how tall the drifts may stand, calm how much feet have smoothed it, cut how deep the wind has cut the crust */
G snow(vec2 q,float big,float calm,float cut,float dr){ G g; float a=fs(q*.17+3.),b=fs(q*.60+7.),c=fb(q*2.7+1.),e=vn(q*51.); vec2 w=vec2(vg(q*.62+11.),vg(q*.62+47.))-.5;
  vec2 D=drift((dot(q,WD)+(vg(q*.27+27.)-.5)*3.8+(vg(q*.74+77.)-.5)*.8)*.195+.37); float dm=sm(.34,.64,a+.16*(b-.5))*big;
#if SEC==2
  const float A1=.200,A2=.125,A3=.0100; float ck=sm(.24,.50,vg(q*.37+71.)+.26*(b-.5)); vec3 K=crust(q,3.,1.);
#elif SEC==1
  const float A1=.110,A2=.050,A3=.0050; float ck=sm(.42,.66,vg(q*.42+71.)+.2*(b-.5)); vec3 K=crust(q,3.,1.15);
#else
  const float A1=.225,A2=.088,A3=.0070; float ck=sm(.30,.58,vg(q*.40+71.)+.24*(b-.5)); vec3 K=crust(q,3.,1.15);
#endif
  ck*=(1.-.92*calm)*cut*(1.-.6*D.y*dm); K.x+=.10*(vn(q*7.)-.5); float x=dot(q,WD)*4.6+1.5*w.x+.5*(vn(q*2.3+5.)-.5),R=rip(x)*sm(.46,.74,vg(q*.70+90.)+.2*(b-.5))*(1.-.95*calm)*(1.-.7*ck);
  g.h=A1*dm*D.x+A2*ck*(K.x-.35)+A3*R+.060*(b-.5)*(1.-.4*calm)+.012*(c-.5)+.0016*(e-.5)+dr+.007*(vg(q*3.4+23.)-.5);
  vec3 s=mix(uP[0],uP[1],sat(.62+.55*(b-.5)+.35*(c-.5)+.30*(a-.5))); s=mix(s,uP[2],sat(.16+.34*K.z*ck+.42*dm*pow(D.x,3.)+.10*R)*.55); s*=1.-.20*K.y*ck-.14*D.y*dm; s*=.955+.09*e;
#if SEC==2
  s=mix(s,s*vec3(1.05,.98,.90),sm(.45,.72,fs(q*.31+21.))*.6); s=mix(s,s*vec3(.90,.96,1.06),sm(.50,.74,fs(q*.37+81.))*.6);
#elif SEC==1
  s=mix(s,s*vec3(.86,1.02,.98),sm(.45,.72,fs(q*.31+21.))*.6); s=mix(s,s*vec3(1.05,.94,1.03),sm(.52,.74,fs(q*.37+81.))*.45);
#else
  s=mix(s,s*vec3(.80,.96,1.08),sm(.42,.72,fs(q*.31+21.))*.6); s*=.74+.42*sm(.28,.70,a+.3*(b-.5));
#endif
  g.c=s; g.g=.12; g.m=1.; g.e=0.; g.i=0.; g.k=0.; g.w=0.; return g; }
/* the net of cracks: how white a point of it is. s: seed, f: cells a tile, w: half a crack's width */
float net(vec2 q,float f,float w,float s){ vec2 v=q*f+.34*(vec2(vg(q*f*1.3+s),vg(q*f*1.3+s+9.))-.5)+.10*(vec2(vn(q*f*5.+s),vn(q*f*5.+s+9.))-.5); vec3 k=cel(v+s); return sm(w,w*.18,(k.y-k.x)/f); }
/* glacier ice from above: its year layers, bent by a thousand years of flow; two nets of cracks; its skin of sun cups */
G ice(vec2 q,float swept){ G g; float a=fs(q*.23+60.),b=fs(q*.85+33.),c=fb(q*3.1+5.),e=vn(q*43.); vec2 w=q+1.5*vec2(vg(q*.29),vg(q*.29+9.))+.25*vec2(b,-b); float y=dot(w,vec2(.38,.92))*1.35,la=vn(vec2(y*2.6,dot(w,vec2(.92,-.38))*.16)),lb=vn(vec2(y*9.,dot(w,vec2(.92,-.38))*.45+7.));
  vec3 s=mix(uP[6],uP[7],sat(-.12+.95*a+.62*(la-.42)+.22*(b-.5))); s=mix(s,uP[8]*.62,sm(.62,.95,lb)*sm(.35,.65,la)*.34); s*=.90+.16*c;
  float k1=net(q,.50,.050,3.)*(.10+.90*sm(.34,.62,vg(q*.72+5.)))*(.45+.55*vn(q*3.1)),k2=net(q,1.9,.020,17.)*sm(.50,.72,fs(q*.7+91.)),k3=net(q*mat2(.8,.6,-.6,.8),.25,.036,29.)*sm(.25,.45,vg(q*.41+15.));
  g.w=max(max(k1,k2*.7),k3); g.h=.020*(vg(q*1.7+4.)-.5)+.016*(b-.5)-.014*max(k1,k3)-.006*k2+.0012*(e-.5);
  float fr=sm(.56,.80,fs(vec2(wnd(q).x*.42,wnd(q).y*2.1)+12.)+.22*(c-.5))*sm(.35,.62,vg(q*.33+61.))*(1.-.75*swept); s=mix(s,uP[10]*.72,fr*.34); /* powder the wind draws over it */ g.w=max(g.w,.0);
  g.c=s; g.g=mix(.92,.42,fr); g.m=0.; g.e=0.; g.i=1.; g.k=0.; return g; }
/* o laid over g where it stands higher; soft: tiles over which its foot goes in */
void over(inout G g,G o,float soft){ float d=o.h-g.h,k=sm(-soft*.4,soft*.6,d); g.c*=1.-.28*sm(-.08,.0,d)*(1.-k); g.c=mix(g.c,o.c,k); g.h=max(g.h,o.h); g.g=mix(g.g,o.g,k); g.m=mix(g.m,o.m,k); g.e=mix(g.e,o.e,k); g.i=mix(g.i,o.i,step(.5,k)); g.k=mix(g.k,o.k,k); g.w=mix(g.w,o.w,step(.5,k)); }
/* snow of a depth t (tiles; under 0: none) over whatever is there: a crust with an edge, powder before it */
void cover(inout G g,G s,float t,vec2 q){ float d=t+.030*(vn(q*4.3)-.5)+.012*(vn(q*13.)-.5),k=sm(-.004,.012,d); float pw=sm(-.13,-.01,d)*(1.-k)*sm(.30,.70,vn(vec2(wnd(q).x*3.,wnd(q).y*11.))); g.c=mix(g.c,uP[1]*.95,pw*.5); g.g=mix(g.g,.25,pw*.7); g.w*=1.-pw*.7; g.c*=1.-.22*sm(-.07,.0,d)*(1.-k)*(1.-pw);
  float h=g.h*(1.-sm(0.,.12,d))+.030*k+.10*sm(0.,.22,d)+s.h*sm(0.,.20,d); g.c=mix(g.c,s.c,k); g.h=mix(g.h,h,k); g.g=mix(g.g,s.g,k); g.m=mix(g.m,1.,k); g.e*=1.-k; g.i*=1.-step(.5,k); g.k*=1.-k; g.w*=1.-k; }
/* the lumps ice breaks into: how far inside one, its number, where in it */
vec4 lump(vec2 p){ vec2 i=floor(p),f=fract(p),lo=vec2(0.); float a=9.,b=9.,k=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.76+.12,r=g+o-f; float d=length(r)-.18*h21(i+g+2.7); if(d<a){b=a;a=d;k=h21(i+g+.5);lo=-r;}else if(d<b)b=d; } return vec4((b-a)*.62,k,lo); }
/* blocks the pressure has heaved up, each tilted its own way, blue in their sides, snow on the flat ones. f: how far they have come up; fr: lumps a tile */
void heave(inout G g,vec2 q,float f,float fr,float tl,float sn){ if(f<-.22)return; vec2 w=q*fr+.50*(vec2(vg(q*1.2+3.),vg(q*1.2+17.))-.5); vec4 k=lump(w); float n=fb(q*4.1+k.y*9.),e=vn(q*37.),ck=sm(.075,.012,k.x); vec2 t=vec2(h11(k.y*31.)-.5,h11(k.y*57.)-.5); float top=f+.30*(k.y-.62)*sm(-.2,.2,f)+dot(k.zw,t)*tl+.016*(n-.5)-.030*sm(.16,.02,k.x)-.12*ck;
  G o; float la=vn(vec2(dot(k.zw,normalize(t+.01))*7.+k.y*20.,k.y*9.)); o.c=mix(uP[6]*2.2+.012,uP[7]*1.18,sat(.30+.75*la+.5*(n-.5))); o.c=mix(o.c,uP[8]*.62,.30*sm(.35,.75,vn(q*2.3+k.y*5.))); o.c=mix(o.c,uP[8]*.85,sm(.17,.04,k.x)*(1.-ck)*(.30+.45*n)); o.c*=1.-.55*ck; o.h=top; o.g=.80; o.m=0.; o.e=0.; o.i=1.; o.k=0.; o.w=sm(.80,.95,rg(q*1.3+k.y*7.))*.8; over(g,o,.018);
  /* snow has settled on what lies flat */ float fl=1.-length(t)*1.9,on=sm(.32,.62,fl*.6+.8*(fb(q*1.6+40.)-.3)+sn)*sm(.05,.13,k.x)*step(g.h-.004,top)*step(.0,f+.18); if(on>0.){ G s=snow(q,0.,.6,.3,0.); g.c=mix(g.c,s.c*1.04,on); g.h+=on*(.030+.045*sm(.05,.26,k.x)); g.m=mix(g.m,1.,on); g.g=mix(g.g,.12,on); g.i*=1.-step(.5,on); g.w*=1.-on; } }
/* the bedrock: black, cleft in leaves, snow in its seams */
void rock(inout G g,vec2 q,float f){ if(f<-.10)return; vec3 k=cel(q*vec2(1.25,1.75)+.30*(vec2(vg(q*1.5),vg(q*1.5+9.))-.5)); float c=fb(q*3.3+9.),e=vn(q*39.),d=k.y-k.x,ck=sm(.07,.012,d),lf=(f+.5*(c-.5)*.18+.10*(k.z-.5))*9.,u=fract(lf); G o; o.c=mix(uP[3],uP[4],sat(.10+.95*c+.35*(k.z-.5)))*(.80+.38*e); o.c=mix(o.c,uP[5],sm(.20,.06,d)*(1.-ck)*.34+.30*sm(.12,.02,u)*step(0.,f)); o.c*=1.-.6*ck; o.h=(floor(lf)+sm(0.,.2,u))/9.*.92-.05*ck+.006*(e-.5); o.g=.26; o.m=0.; o.e=0.; o.i=0.; o.k=0.; o.w=0.; float sn=sm(.50,.66,fb(q*1.9+30.)+.25*ck+.20*sm(.25,.0,u)-.06); o.c=mix(o.c,mix(uP[0],uP[1],.3+.8*c),sn*.92); o.m=sn; o.h+=sn*.014; o.g=mix(o.g,.12,sn); over(g,o,.02); }
/* brass let into a floor: worn bright, brown in its pits, green where water stood, hoar on it. old 0..1 */
void brass(inout G g,float k,vec2 p,float old){ if(k<=.002)return; float w=fb(p*5.3+uK.x),e=vn(p*47.); vec3 c=mix(uP[11],uP[12],sat(.22+.75*w+.35*(e-.5)-.45*old*w)); c=mix(c,vec3(.045,.20,.15)*(.7+.6*e),sm(.50,.72,fb(p*2.6+31.)+.12*old)*.75); float hoar=sm(.52,.74,fb(p*3.7+70.)+.10*(e-.5)+.12*old); c=mix(c,uP[10]*.85,hoar*.62); g.c=mix(g.c,c,k); g.k=mix(g.k,.9*(1.-hoar*.8),k); g.g=mix(g.g,mix(.60,.2,hoar),k); g.h-=k*.004; g.m*=1.-k; g.i*=1.-step(.5,k); g.w*=1.-k; g.e*=1.-k; }
/* frost that grows in feathers: 0..1: fine white branches out of branches, no two alike */
float fern(vec2 p){ vec2 w=p*2.3+.55*(vec2(vn(p*3.1),vn(p*3.1+9.))-.5); float r=1.-abs(2.*vn(w)-1.),a=1.-abs(2.*vn(w*2.7+3.7*r)-1.),b=1.-abs(2.*vn(w*6.9+2.9*a+7.)-1.); return sat(sm(.80,.99,r)*.8+sm(.74,.98,a)*.60*(.35+r)+sm(.66,.98,b)*.42*(.25+a)); }
/* flags: a square of 2.7 split again and again, each course begins elsewhere. c its middle, s half its size, d how far inside its edge, k its number */
struct R{vec2 c,s;float d,k;};
R slab(vec2 p,float B){ float row=floor(p.y/B),sh=h11(row*3.17+uK.x)*B; vec2 q=vec2(p.x+sh,p.y),bi=floor(q/B),lo=bi*B,hi=lo+B; float s=h21(bi*1.37+uK.x+3.); for(int i=0;i<4;i++){ vec2 z=hi-lo; float r=h11(s*91.7+float(i)*7.3),t=mix(.34,.66,floor(h11(s*53.1+float(i)*3.)*3.+.5)/3.); if(max(z.x,z.y)<B*.50+B*.36*r)break; if(z.x*(.75+.5*r)>z.y){ float m=lo.x+z.x*t; if(q.x<m){hi.x=m;s=h11(s*77.7+1.3);}else{lo.x=m;s=h11(s*53.3+2.1);} }else{ float m=lo.y+z.y*t; if(q.y<m){hi.y=m;s=h11(s*61.7+3.7);}else{lo.y=m;s=h11(s*43.9+5.3);} } }
  R o; o.s=(hi-lo)*.5; o.c=(hi+lo)*.5-vec2(sh,0.); o.k=s; vec2 d=abs(p-o.c)-o.s; float r=.05; vec2 qq=d+r; o.d=-(length(max(qq,0.))+min(max(qq.x,qq.y),0.)-r); return o; }
/* slate: split from its bed by hand: leaves of it have come away in steps, a dull shine along the grain, rust and lichen; hair cracks white with frost. k its number */
vec3 slate(vec2 p,float k,out float h,out float gl){ float an=h11(k*17.)*3.14; vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*p; float n1=fs(q*vec2(.7,1.1)+k*31.),n2=fb(q*3.3+k*17.),n3=vn(q*vec2(17.,43.)),e=vn(p*53.); float t=(n1*.75+.25*n2)*5.,i=floor(t),u=fract(t); h=(i+sm(0.,.10,u))*.0065+.003*(n3-.5); vec3 c=mix(uP[3],uP[4],sat(.34+.46*n1+.28*(n2-.5)+.14*(h11(i+k*9.)-.5))); c=mix(c,uP[5],sm(.10,.02,u)*.10+.16*sm(.60,.85,n2)); c*=.86+.26*n3; c=mix(c,c*vec3(1.30,.92,.72),sm(.62,.80,fs(p*.9+k*7.))*.5); c=mix(c,c*vec3(.72,1.08,1.0),step(.72,h11(k*7.))*.6); gl=mix(.62,.34,n2); return c*(.92+.16*e); }
`;
  /* the three lands' floors */
  const LANDS = [`
/* ---- the Split Iceberg: smooth deep snow on the ice; where the wind has swept it one looks down ---- */
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),pa=1.-sm(.25,1.25,l.pd+.8*(b-.5)); G g=ice(q,sm(-.2,.3,l.md)); G s=snow(q,(1.-.80*pa)*sm(.1,.9,l.E),max(.80*pa,.55*sm(1.7,3.4,l.E+1.4*(b-.5))),1.,0.); s.c=mix(s.c,uP[13]*(.80+.4*b),pa*.5);
  float t=(fs(q*.255+vec2(44.,9.))-.435)*.95+.10*(b-.5)+l.dr*1.6+.07*pa+.16*sm(-1.5,-.3,l.wd)-.34*l.ba-.55*sm(-.55,.10,l.md+.14*(b-.5)); 
#if ARENA==1
  t=-.10+.62*sm(4.6,1.2,l.E+2.2*(vg(p*.33+5.)-.5))+l.dr*2.+.20*(fs(q*.33+3.)-.62);
#endif
  float f=(fs(q*.30+vec2(90.,13.))-.640)*2.0+.10*(b-.5)-.40*pa-.30*sm(1.3,.4,l.tr)-.5*sm(-.8,-.1,l.md)-.6*l.ba;
#if ARENA==1
  f=-1.;
#endif
  heave(g,q,f*.55-.02,1.55,.30,.0); cover(g,s,t,q); return g; }
`, `
/* ---- the Observatory Ruins: slate flags heaved by the ice under them, frost in every joint, snow drifted over ---- */
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),e=vn(q*17.); G g=ice(q,0.); g.h-=.105; g.c*=.80;
#if ARENA==2
  R r; { float d=length(p),R0=3.05,W=1.52,ri=floor((d-R0)/W),f=fract((d-R0)/W)*W,n=max(6.,floor(6.2832*(R0+(ri+.5)*W)/(1.35+.5*h11(ri*3.7)))),a=atan(p.y,p.x)/6.2832+.5+h11(ri*5.1)*.1,u=fract(a)*n,i=floor(u); float ac=(.5-abs(fract(u)-.5))*6.2832*d/n; r.d=min(ac,min(f,W-f)); r.k=h21(vec2(i+ri*7.,ri*3.+1.)); r.s=vec2(.7,W*.5); float am=(i+.5)/n-.5-h11(ri*5.1)*.1; r.c=(R0+(ri+.5)*W)*vec2(cos(am*6.2832),sin(am*6.2832)); }
  const float lo=1.;
#else
  R r=slab(p,3.6); const float lo=0.;
#endif
  L lc=land(r.c); float E=lc.E,k2=h11(r.k*37.); float waste=sm(.56,.76,fs(r.c*.31+uK.x+15.)+.16*(k2-.5)); bool gone=(k2<.035+.55*waste*waste&&lc.tr>1.1&&lo<.5&&lc.pd>.7)||E<-.02+.22*k2; 
#if ARENA==2
  { float cr=abs(p.x*.30-p.y*.95+3.6+1.1*sin(p.x*.55)+.8*(vg(p*.5)-.5)); gone=k2<.35&&cr<1.0&&length(p)>4.2&&length(p-vec2(11.4,.4))>2.4&&length(p+vec2(11.4,-.4))>2.4; }
#endif
  float chip=.05*sm(.58,.80,vn(p*4.3+r.k*9.))*step(.25,r.k); float j=r.d-chip-.012*(vn(p*19.)-.5)-.008-.012*h11(r.k*9.); float on=gone?0.:sm(.0,.011,j),bev=sm(.0,.055,j); vec2 ti=(vec2(h11(r.k*31.),h11(r.k*57.))-.5)*(.05+.16*waste+.10*sm(1.2,.3,E)); float hs,gl; vec3 c=slate(p,r.k,hs,gl)*(.72+.56*h11(r.k*3.)); float hc=net(p+r.k*13.,.42,.012,r.k*9.)*step(.55,h11(r.k*23.)); hs-=.012*hc; c=mix(c,uP[10]*.8,hc*.34); c=mix(c,uP[5]*.95,(1.-bev)*on*.30);
  float hoar=sm(.50,.78,fs(p*.62+uK.x+70.)+.34*sm(.22,.0,j)+.10*(e-.5)),fe=fern(p*1.5+r.k*5.)*sm(.35,.7,vn(p*1.9))+.35*sm(.55,.9,vn(p*39.)); c=mix(c,uP[10]*(.50+.35*e),hoar*(.10+.32*(1.-bev)+.15*fe)); gl=mix(gl,.2,hoar*.6);
  float h=.018*bev+hs+dot(p-r.c,ti)+.030*(k2-.5)*(1.+1.5*waste); if(on>0.){ g.c=mix(uP[3]*.55,c,on); g.h=mix(g.h,h,on); g.g=gl; g.m=0.; g.i=0.; g.w=0.; } 
  /* the joints are full of snow */ float js=(1.-sm(.002,.022+.040*sm(.45,.75,fs(p*.8+50.)),j))*step(-.5,-float(gone)); if(!gone){ float k=js*sm(.32,.55,fb(p*1.7+9.)+.06); g.c=mix(g.c,mix(uP[0],uP[1],.5+.5*e),k*.95); g.h=mix(g.h,h-.014,k); g.m=mix(g.m,1.,k); g.i*=1.-k; g.g=mix(g.g,.12,k); } gFlag=on*(1.-hoar*.6);
  marks(p,g,l); return g; }
`, `
/* ---- the Whiteout Summit: snow packed hard as wood, cut by the wind into ridges and tongues; bare clear ice between, black rock through it ---- */
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),pa=1.-sm(.20,1.15,l.pd+.8*(b-.5)); G g=ice(q,sm(-.2,.3,l.md)); G s=snow(q,(1.-.6*pa)*sm(.1,.9,l.E),max(.62*pa,.18*sm(1.7,3.4,l.E+1.4*(b-.5))),1.,0.); s.c=mix(s.c,uP[13]*(.85+.3*b),pa*.5);
  float t=(fs(vec2(wnd(q).x*.20,wnd(q).y*.42)+vec2(44.,9.))-.335)*.9+.08*(b-.5)+l.dr*1.6+.06*pa+.16*sm(-1.5,-.3,l.wd)-.30*l.ba-.60*sm(-.55,.10,l.md+.14*(b-.5));
#if ARENA==3
  { float d=length((p-vec2(0.,1.2))*vec2(1.,1.2)); t+=.16*sm(3.4,1.5,d); }
#endif
  float f=(fs(q*.27+vec2(33.,8.))-.640)*1.7+.08*(b-.5)-.40*pa-.30*sm(1.3,.4,l.tr)-.5*sm(-.8,-.1,l.md)-.5*l.ba;
#if ARENA==3
  f=-1.;
#endif
  cover(g,s,t,q); rock(g,q,f*.55); return g; }
` ];
  /* what is laid into a floor (uMk): kind 1 a chart of the sky, 2 a rose of the winds, 3 the moon's months; 10 a shelter's worn floor, 11 a brazier's round, 12 a lane the wind sweeps (its row y), 13 an ice run (x, from y, length), 14 a rail (y, from x, length) */
  const MARKS = `
float gFlag=0.;
void ringd(vec2 v,out float r,out float a){ r=length(v); a=atan(v.x,-v.y)/6.28318; }
float tick(float a,float r,float n,float w){ return sm(w+.012,w-.004,abs(fract(a*n+.5)-.5)/n*6.28318*r); }
void chart(vec2 p,inout G g,vec4 k){ vec2 v=p-k.xy; float r,a; ringd(v,r,a); float S=k.z,px=uO.z; if(r>S+.35)return; float old=.35+.4*vn(p*.7);
  if(k.w<1.5){ /* the northern sky as they knew it: great rings, a slant ecliptic, stars joined into beasts that no one knows now */
    float m=max(ln(r-S,.040,px),ln(r-S+.16,.012,px)); m=max(m,tick(a,r,72.,.010)*step(S-.16,r)*step(r,S)); m=max(m,ln(r-S*.62,.014,px)); m=max(m,ln(length(v-vec2(S*.20,-S*.12))-S*.70,.020,px)*step(r,S-.16)); m=max(m,tick(a,r,8.,.008)*step(.30,r)*step(r,S-.16)*.8); m=max(m,ln(r-.26,.030,px)); brass(g,m*gFlag,p,old);
    /* the stars: cut into the slate, white with frost */ float st=0.; vec2 q=v/.74,c=floor(q); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 A=c+vec2(x,y); float ha=h21(A+k.xy); if(ha<.34)continue; vec2 o=A+.5+(h22(A+k.xy)-.5)*.7; if(length(o*.74)>S-.35)continue; float R=mix(.030,.085,h21(A+k.xy+5.)); vec2 d=(q-o)*.74; st=max(st,sm(R,R*.35,abs(d.x)*abs(d.y)*26.+length(d))); for(int j=0;j<2;j++){ vec2 B=A+(j==0?vec2(1.,0.):vec2(float(int(ha*50.)&1),1.)); if(h21(B+k.xy)<.34||h21(A*3.+float(j)*5.+k.xy)<.40)continue; vec2 o2_=B+.5+(h22(B+k.xy)-.5)*.7; if(length(o2_*.74)>S-.35)continue; vec2 e=o2_-o; float L_=length(e); e/=L_; float s=dot(q-o,e),w=abs(dot(q-o,vec2(-e.y,e.x)))*.74; st=max(st,(1.-sm(.006,.006+px*1.2,w))*step(.14,s)*step(s,L_-.14)*.8); } } st*=step(r,S-.2)*gFlag; g.c=mix(g.c,uP[10]*.95,st*.85); g.h-=st*.008; }
  else if(k.w<2.5){ /* a rose of the winds: sixteen points, the long ones of brass, half of each in shade */
    float m=max(ln(r-S,.036,px),ln(r-S*.55,.016,px)); m=max(m,tick(a,r,32.,.014)*step(S-.14,r)*step(r,S)); float n=8.,u=fract(a*n+.5)-.5,big=mod(floor(a*n+.5),2.)==0.?1.:.66; float w=(1.-r/(S*.94*big))*.42*step(r,S*.94*big); float ang=abs(u)/n*6.28318*r; float pt=sm(.012,-.012,ang-w*S*.42); m=max(m,pt*step(.2,r)*(u>0.?1.:.0)); m=max(m,pt*step(.2,r)*sm(.03,.0,abs(ang-w*S*.42))); m=max(m,ln(r-.20,.05,px)); brass(g,m*gFlag,p,old); }
  else { /* the moon's month: twelve moons on a ring, waxing and waning, let in with pale stone */
    float m=max(ln(r-S,.030,px),ln(r-S*.60,.022,px)); m=max(m,tick(a,r,12.,.010)*step(S*.60,r)*step(r,S*.66)); float u=a*12.,i=floor(u+.5),an=i/12.*6.28318; vec2 o=S*.80*vec2(sin(an),-cos(an)),d=v-o; float R=S*.066,l=length(d),ph=mod(i,12.)/12.; m=max(m,ln(l-R,.016,px)); brass(g,m*gFlag,p,old); float lit=ph<.5?step(-cos(ph*6.283*1.)*R*sqrt(sat(1.-d.y*d.y/(R*R))),d.x):step(d.x,cos((ph-.5)*6.283)*R*sqrt(sat(1.-d.y*d.y/(R*R)))); float mo=sm(R,R-.02,l)*lit*gFlag; g.c=mix(g.c,mix(uP[5]*.9,uP[8]*.62,fb(p*6.))*(1.-.35*sm(.6,.8,vn(p*17.))),mo*.85); g.g=mix(g.g,.5,mo); vec2 e=v; float cr=sm(.02,-.02,length(e)-S*.40)*sm(-.02,.02,length(e-vec2(S*.14,-S*.03))-S*.33); brass(g,cr*gFlag,p,old); } }
void marks(vec2 p,inout G g,L l){
#if SEC==1&&ARENA==0
  /* the meridians: a line of brass through the middle of each house, due south and due east, with its degrees */
  for(int i=0;i<16;i++){ vec4 k=uMk[i]; if(k.w<.5)break; if(k.w>9.)continue; vec2 v=p-k.xy,av=abs(v); if(max(av.x,av.y)>14.)continue; float d=min(av.x,av.y),al=max(av.x,av.y); if(length(v)>k.z&&d<.4){ float m=max(ln(d,.022,uO.z),ln(d-.11,.006,uO.z)); float q=al*4.,f=abs(fract(q+.5)-.5)/4.,five=mod(floor(q+.5),4.)<.5?1.:0.; m=max(m,sm(.010+uO.z*.5,.010-uO.z*.5,f)*step(d,mix(.11,.19,five))); brass(g,m*gFlag*sm(.25,.6,l.E),p,.5); } chart(p,g,k); }
#endif
}
/* what the trials have worn into a floor */
void worn(vec2 p,inout G g,L l){
#if ARENA==0
  vec2 q=p+uK.x; for(int i=0;i<16;i++){ vec4 k=uMk[i]; if(k.w<.5)break; if(k.w<9.)continue; vec2 v=p-k.xy;
    if(k.w<11.5){ /* a round of old flags, warm: the snow has drawn back from it */ float r=length(v*vec2(1.,1.12)),S=k.z; float ed=r+.16*(vg(p*1.3)-.5); float on=sm(S+.22,S+.02,ed); if(on>0.){ float a=atan(v.y,v.x)/6.28318+.5,ri=r<S*.36?0.:r<S*.70?1.:2.,n=ri<.5?1.:ri<1.5?7.:12.,u=a*n+ri*.37,f=ri<.5?9.:(.5-abs(fract(u)-.5))*6.28318*r/n,d=min(f,ri<.5?S*.36-r:ri<1.5?min(r-S*.36,S*.70-r):r-S*.70),id=h21(vec2(floor(fract(a)*n+ri*.37)+ri*9.,k.y)),hs,gl; d-=.012+.03*sm(.6,.8,vn(p*4.7)); vec3 c=slate(p,id,hs,gl)*(.85+.4*id)*vec3(1.22,1.04,.92); float o=sm(0.,.016,d); c=mix(vec3(.030,.026,.030),c,o); c=mix(c,uP[1]*.9,sm(S-.30,S+.05,ed)*sm(.35,.6,vn(p*5.)));
        g.c=mix(g.c,c,on); g.h=mix(g.h,-.02+.024*sm(0.,.06,d)+hs+.02*(id-.5),on); g.g=mix(g.g,.5,on); g.m*=1.-on; g.i*=1.-step(.5,on); g.w*=1.-on; brass(g,ln(r-S*.52,.022,uO.z)*on*(k.w>10.5?1.:.0),p,.4); g.e*=1.-on; } }
    else if(k.w<12.5){ /* where the wind always blows: the crust is planed away in long scars down to the ice */ float d=abs(v.y+.18*sin(p.x*.7+k.y)+.5*(vg(vec2(p.x*.22,k.y))-.5)); float on=sm(1.25,.55,d)*sm(.2,.9,l.E); float n=fs(vec2(q.x*.22,q.y*1.9)+31.)+.22*(vn(vec2(q.x*1.1,q.y*8.))-.5); float cut=sm(.42,.60,n)*on; if(on>0.){ G o=ice(q,1.); g.h-=on*.030*sm(.30,.45,n); g.c*=1.-.10*on*sm(.36,.44,n)*sm(.50,.44,n); g.c=mix(g.c,o.c,step(.5,cut)); g.h=mix(g.h,o.h-.045,step(.5,cut)); g.g=mix(g.g,o.g,step(.5,cut)); g.m*=1.-step(.5,cut); g.i=max(g.i,step(.5,cut)); g.w=mix(g.w,o.w,step(.5,cut)); g.k*=1.-step(.5,cut); } }
    else if(k.w<13.5){ /* an ice run: a trough polished by a hundred blocks */ float y=(v.y)/k.z; float d=abs(v.x+.05*sin(p.y*1.7+k.x))+.05*(vn(p*3.1)-.5); if(y>-.02&&y<1.02){ float on=sm(.66,.60,d)*sm(-.02,.03,y)*sm(1.02,.97,y),lip=sm(.94,.68,d+.22*(vn(p*1.7+9.)-.5))*(1.-on)*sm(-.02,.03,y)*sm(1.02,.97,y)*sm(.40,.60,vg(p*vec2(.9,.42)+k.x*3.1)+.12*(vn(p*3.)-.5)); if(on+lip>0.){ G o=ice(p*vec2(1.,.6)+k.x*3.,1.); float st=vn(vec2(p.x*19.,p.y*.55)); o.c=mix(o.c*1.12,uP[8]*.72,.26*st+.20*sm(.45,.62,d)); { G sn=snow(q,0.,.5,.5,0.); g.c=mix(g.c,sn.c,sm(.1,.5,lip)); } g.m=max(g.m,sm(.1,.5,lip)); g.g=mix(g.g,.12,lip); g.i*=1.-step(.3,lip); g.k*=1.-sm(.1,.5,lip); g.h=mix(g.h,.030+.030*lip,sm(.1,.5,lip)); float s=step(.5,on); g.c=mix(g.c,o.c,s); g.h=mix(g.h,-.075+.055*(d/.62)*(d/.62)+.004*st,s); g.g=mix(g.g,.92,s); g.m*=1.-s; g.i=max(g.i,s); g.w=mix(g.w,o.w*.7,s); g.k*=1.-s; } } }
  }
#endif
}
`;
  /* what every land shares: the banks its walls are, the edge over the drop */
  const GROUND = `
void arena(vec2 p,inout G g,L l);
G ground(vec2 p){ L l=land(p); vec2 q=p+uK.x; float n1=fs(q*.95+31.),n2=vn(q*3.3+5.),n3=vn(q*11.); G g=loam(p,l);
#if SEC==1
  { /* snow over the flags: thin tongues down the wind, deep against walls and props */ G s=snow(q,.8,.25,1.,0.); float t=(fs(vec2(wnd(q).x*.22,wnd(q).y*.40)+vec2(44.,9.))-.600)*1.05+.10*(n1-.5)+l.dr*1.7+.30*sm(-1.3,-.2,l.wd)+.12*sm(.95,.35,l.E)-.05-.10*sm(1.2,.2,l.pd)-.55*sm(-.55,.10,l.md);
#if ARENA==2
    float R0=length(p); t=(fs(q*.24+vec2(4.,9.))-.66)*.9+.34*sm(13.0,14.8,R0+.9*(n1-.5))-.5*sm(1.9,1.5,length(vec2(abs(p.x)-11.4,p.y-.4)))-.3*sm(3.5,3.1,R0);
#endif
    cover(g,s,t,q); }
#endif
  worn(p,g,l);
  /* the bank a wall is */
#if ARENA==0
  float w=l.wd+.55*(vg(q*.52+44.)-.5)+.28*(vg(q*1.4+13.)-.5)+.10*(n2-.5)-.06;
  if(w>-1.){
#if SEC==1
    /* what is left of the galleries' walls: great squared blocks, each still as high as it is; snow on their heads */
    R r=slab(p+31.,2.1); float wd=mix(land(r.c-31.).wd,l.wd,.25),k2=h11(r.k*37.); float up=sm(-.42,.75,wd+.30*(k2-.5))*(.30+.46*k2*k2); if(wd+.25*(k2-.5)>-.34){ float hs,gl; G o; o.c=slate(p*1.2,r.k,hs,gl)*(.85+.45*k2); float j=r.d-.05*sm(.55,.8,vn(p*5.))*step(.3,k2); o.c=mix(o.c,uP[5],sm(.08,.02,j)*.35); o.h=up+hs-.05*sm(.05,.0,j)+dot(p+31.-r.c,vec2(k2-.5,h11(r.k*9.)-.5))*.06; o.g=.35; o.m=0.; o.e=0.; o.i=0.; o.k=0.; o.w=0.; over(g,o,.012); }
    { G s=snow(q,.6,.3,.8,0.); float us=sm(-.95,.80,w); s.h=s.h*.8+.50*us*us*(3.-2.*us)-.34*sm(.40,.66,fs(q*.62+19.)+.12*(n2-.5))-.05; if(w>-.95)over(g,s,.030); }
#else
    G s=snow(q,.5,.2,1.,0.); float up=sm(-.95,.70,w),hi=(SEC==2?.44:.50)*(.72+.56*vg(q*.55+80.)); s.h=s.h*.7+hi*up*up*(3.-2.*up); g.h=mix(g.h,max(g.h,s.h),sm(-.95,-.5,w)); float k=sm(-.8,-.35,w); g.c=mix(g.c,s.c,k); g.m=mix(g.m,1.,k); g.i*=1.-step(.5,k); g.w*=1.-k; g.g=mix(g.g,.12,k); g.k*=1.-k;
#if SEC==0
    heave(g,q,-.20+.74*sm(-.30,.65,w)*(.55+.9*sm(.38,.66,vg(q*.62+66.))),1.15,.46,.06);
#else
    rock(g,q,-.16+.66*sm(-.25,.70,w)*(.35+1.1*sm(.40,.66,vg(q*.62+66.))));
#endif
#endif
  }
#endif
  arena(p,g,l);
  if(uK.y>.5){ /* the edge over the drop: ice broken off sharp, and between, the snow that hangs out over it */
    float po=sm(.44,.56,vn(q*vec2(.66,.54)+vec2(9.,50.))*.78+.22*n1); float E=l.E+.33+.42*(vg(q*.58+vec2(9.,50.))-.5)+.20*(vg(q*1.45+vec2(3.,20.))-.5)+sm(-.1,.5,l.wd)*(.6*(vg(q*.41+vec2(70.,8.))-.42));
#if ARENA>0
    E=l.E+.33+.36*(vg(q*.58+vec2(9.,50.))-.5)+.16*(vg(q*1.45+vec2(3.,20.))-.5); 
#endif
#if SEC==1
    /* here the flags themselves broke: whole stones stand out, others are gone (loam); under them the ice */ float fl=step(.5,1.-g.m)*(1.-g.i); vec4 k=lump(q*1.45+.4*(vec2(vg(q*1.3+3.),vg(q*1.3+17.))-.5)); float E1=E+.26*(k.y-.5)-.02; float cut=mix(E1,E+.06,fl); if(cut<=0.){ g.h=-9.; g.c=uP[6]; g.g=.1; g.m=0.; g.e=0.; g.i=1.; g.k=0.; g.w=0.; return g; }
    if(g.i>.5&&l.E<1.2)heave(g,q,-.16+.10*sm(1.,.2,E),1.45,.22,.1);
#else
    vec4 k=lump(q*(SEC==0?1.55:1.75)+.50*(vec2(vg(q*1.2+3.),vg(q*1.2+17.))-.5)); float br=.36*(k.y-.5)+.05*(n2-.5); E+=mix(br,.10*(n2-.5)+.03*(n3-.5),po); if(E<=0.){ g.h=-9.; g.c=mix(uP[6],uP[1],po); g.g=.1; g.m=po; g.e=0.; g.i=1.-step(.5,po); g.k=0.; g.w=0.; return g; }
    float er=sm(1.05,.20,E),ro=er*(1.-po); heave(g,q,mix(-.42,(SEC==0?.10:.02),sm(0.,.60,ro)),SEC==0?1.55:1.75,.30,.02);
    /* the cornice: it swells, curls over and ends round */ G s=snow(q,.2,.4,.6,0.); float cv=po*sm(1.35,.55,E); g.c=mix(g.c,s.c,cv); g.m=mix(g.m,1.,cv); g.i*=1.-step(.5,cv); g.w*=1.-cv; g.g=mix(g.g,.12,cv); g.h=mix(g.h,.045+s.h*.5,cv); float ov=1.-sm(0.,.30,E); g.h+=po*(.085*sm(1.1,.32,E)*(1.-ov)-.17*ov*ov); g.c=mix(g.c,uP[2],po*sm(.62,.34,E)*sm(.10,.26,E)*.40);
#endif
  }
  return g; }
void main(){ vec2 p=uO.xy+gl_FragCoord.xy*uO.z; G g=ground(p); o0=vec4(sqrt(clamp(g.c,0.,1.)),sat(g.m)); o1=vec4(g.h,g.g,g.e,sat(g.m)); o2=vec4(sat(g.i),sat(g.k),sat(g.w),0.); gl_FragDepth=clamp(.5-g.h*.4,.0001,.9999); }`;
  const LAND = nx => [`
L land(vec2 p){ vec2 u=(p-uX.xy)*uX.zw+.5/${nx}.; vec4 f=textureLod(uF,u,0.),h=textureLod(uH,u,0.); return L(-f.y,f.x,f.z,h.x,h.y,h.z,h.w); }
`, `
/* Thul's Sheltered Ice Cave: a bowl */
L land(vec2 p){ float r=length(p),dr=0.; for(int s=-1;s<=1;s+=2){ vec2 v=p-vec2(5.*float(s),-2.); float al=v.y+.5*(vn(p*1.7)-.5),x=v.x+.45*sin(v.y*.62+float(s)*1.3)*sm(.5,4.,v.y); /* what the pillar keeps from the wind: a heap at its foot, a tail that thins out down the wind */ float w=(1.25-.16*max(al,0.))*(.62+.76*vn(vec2(p.x*.9,p.y*.8+7.))); dr+=.12*sm(1.55,.95,length(v)+.5*(vn(p*1.3)-.5)); dr+=.17*sm(max(w,.05),max(w,.05)*.15,abs(x))*sm(-.4,.8,al)*sm(6.6,2.6,al)*(.20+1.05*vg(vec2(p.x*1.9,p.y*.8)+3.)); dr+=.030*(vn(p*5.3)-.5)*sm(3.,1.5,abs(x))*sm(7.,5.,abs(al)); } return L(13.35-r,-3.,-3.,9.,9.,dr,0.); }
`, `
/* Nivora's Telescope Platform: a disc */
L land(vec2 p){ return L(15.75-length(p),-3.,-3.,9.,9.,0.,0.); }
`, `
/* Ahuul's Broad Summit: an oval, with a prow of snow to the north */
L land(vec2 p){ vec2 R=vec2(18.,13.); float k=length(p/R),E=k<.05?12.:(1.-k)*k/length(p/(R*R)); vec2 b=abs(p-vec2(0.,-12.6))-vec2(1.75,1.55); E=max(E,-(length(max(b+.6,0.))+min(max(b.x+.6,b.y+.6),0.)-.6)); return L(E+.12,-3.,-3.,9.,9.,0.,0.); }
`];
  const ARENAS = ['\nvoid arena(vec2 p,inout G g,L l){}\n', `
/* the Sheltered Ice Cave: clear dark ice, thirty paces of it, white with the blows it has had; the wind has drawn the snow into long tails; round it the pressure has heaved the ice into a wall */
void arena(vec2 p,inout G g,L l){ float r=length(p),a=atan(p.y,p.x),n1=fs(p*.8+9.),n2=vn(p*3.1); if(g.i>.5){ g.w*=.30; g.c*=mix(.62,1.,sm(3.,12.,r+2.*(n1-.5))); /* one great wound in the middle: rays and rings */ float ray=0.; for(int i=0;i<3;i++){ float n=7.+4.*float(i),u=a/6.28318*n+.5*(vg(vec2(r*.55,float(i)*7.))-.5)*2.+float(i)*.37; float w=abs(fract(u)-.5)/n*6.28318*r; ray=max(ray,sm(.030,.004,w)*sm(2.2+3.*h11(floor(u)+float(i)*9.)+2.*float(i),1.,r)*sm(.15,.5,r)); } float ri=sm(.028,.004,abs(r-1.25-.30*(vg(vec2(a*2.,3.))-.5)))+sm(.024,.004,abs(r-2.6-.5*(vg(vec2(a*3.,9.))-.5)))*sm(.4,.6,vn(vec2(a*4.,1.))); g.w=max(g.w,max(ray,ri*.8)); g.h-=.010*max(ray,ri); }
  float up=sm(12.4,14.1,r+.7*(n1-.5)); heave(g,p,-.30+.80*up*(.62+.8*vg(p*.55+3.)),.95,.52,-.02); }
`, `
/* the Telescope Platform: four meridians and a ring of degrees in brass; a dais of three steps; the seats of the two vanes and of their windbreaks; a parapet, half fallen */
void arena(vec2 p,inout G g,L l){ float r=length(p),a=atan(p.x,-p.y)/6.28318,px=uO.z,n1=fs(p*.8+9.); float fl=gFlag;
  /* the great circles */ float m=0.; { vec2 v=abs(p); float d=min(v.x,v.y); if(r>3.1){ m=max(ln(d,.045,px),ln(d-.17,.010,px)); float q=max(v.x,v.y)*3.,f=abs(fract(q+.5)-.5)/3.; m=max(m,sm(.012+px*.5,.012-px*.5,f)*step(d,.17)); } }
  m=max(m,max(ln(r-9.2,.050,px),max(ln(r-9.62,.016,px),ln(r-8.42,.012,px)))); float t72=tick(a,r,72.,.016),t8=mod(floor(a*72.+.5),9.)==0.?1.:0.,t24=mod(floor(a*72.+.5),3.)==0.?1.:0.; m=max(m,t72*step(mix(mix(8.95,8.72,t24),8.42,t8),r)*step(r,9.2)); m=max(m,tick(a,r,180.,.008)*step(9.2,r)*step(r,9.62)); m=max(m,ln(length(p-vec2(1.9,-1.2))-10.6,.030,px)*step(4.4,r)*step(r,13.6)); m=max(m,ln(r-13.7,.024,px));
  /* the eight winds */ { float u=fract(a*8.+.5)-.5,big=mod(floor(a*8.+.5),2.)==0.?6.1:4.9; float w=(big-r)/(big-2.9)*.40,ang=abs(u)/8.*6.28318*r; if(r>2.9&&r<big)m=max(m,max(sm(.012,-.012,ang-w)*step(0.,u),sm(.030,.0,abs(ang-w)))); }
  brass(g,m*fl*(1.-g.m),p,.40+.3*n1);
  /* the dais */ if(r<3.05){ float st=r<2.15?2.:r<2.55?1.:0.,ed=st>1.5?2.15-r:st>.5?2.55-r:2.95-r; if(r<2.95){ float n=st>1.5?9.:st>.5?18.:24.,u=(a+.5)*n+st*.3,f=(.5-abs(fract(u)-.5))*6.28318*r/n,id=h21(vec2(floor(u),st+5.)),hs,gl; float d=min(f+step(r,.95)*9.,min(ed,st>1.5?abs(r-.95):9.)); vec3 c=slate(p,id,hs,gl)*(1.05+.5*id); d-=.02*sm(.6,.8,vn(p*4.7)); float o=sm(0.,.015,d); c=mix(uP[3]*.4,c,o); c=mix(c,uP[5],sm(.07,.02,ed)*.55); float ho=sm(.50,.76,fs(p*.9+3.)+.3*sm(.12,.0,ed)); c=mix(c,uP[10]*.75,ho*(.18+.15*fern(p*1.5))); g.c=c; g.h=.075+.080*st+hs+.012*sm(0.,.05,d); g.g=gl; g.m=0.; g.i=0.; g.w=0.; g.k=0.; g.e=0.; brass(g,max(ln(r-1.45,.05,px),ln(r-1.62,.014,px)),p,.3); } G s=snow(p+uK.x,0.,.5,.4,0.); float h0=g.h; cover(g,s,(fs(p*.55+20.)-.70)*.9,p); g.h=max(g.h,h0); }
  /* the vanes' seats, the slots their windbreaks rise from */ for(int s=-1;s<=1;s+=2){ vec2 v=p-vec2(11.4*float(s),.4); float d,b; ringd(v,d,b); if(d<1.75){ float n=12.,u=(b+.5)*n,f=(.5-abs(fract(u)-.5))*6.28318*d/n,id=h21(vec2(floor(u),float(s)+3.)),hs,gl; float k=min(d<1.05?9.:f,min(1.68-d,abs(d-1.05))); vec3 c=slate(p,id,hs,gl)*(1.05+.4*id); float o=sm(0.,.015,k-.01); g.c=mix(uP[3]*.4,c,o); g.h=.035+.012*sm(0.,.05,k)+hs; g.g=gl; g.m=0.; g.i=0.; g.w=0.; g.e=0.; g.k=0.; float mm=max(ln(d-1.38,.035,px),tick(b,d,8.,.030)*step(1.38,d)*step(d,1.62)); mm=max(mm,max(ln(d-.30,.03,px),tick(b,d,4.,.022)*step(.3,d)*step(d,.95))); brass(g,mm,p,.35); float ho=sm(.50,.72,fs(p*1.1+3.)); g.c=mix(g.c,uP[10]*.75,ho*(.14+.18*fern(p*1.5))*(1.-mm)); }
    vec2 w=abs(p-vec2(7.*float(s),0.))-vec2(.17,1.75); float e=max(w.x,w.y); if(e<.12){ float o=sm(.0,-.02,e); brass(g,1.-o,p,.35); g.h=mix(.03,-.16,o); g.c=mix(g.c,uP[6]*.45,o); g.k*=1.-o; g.g=mix(g.g,.3,o); } }
  /* the parapet: blocks to the round, some fallen; a rounded head of snow */ { float n=44.,u=(a+.5)*n,i=floor(u),f=(.5-abs(fract(u)-.5))*6.28318*r/n,id=h21(vec2(i,3.)),fa=step(.80,id),d=min(r-14.72,15.85-r); float hw=mix(.36+.05*h11(id*9.),.10+.10*h11(id*5.),fa); float k=min(f,d)-.03*sm(.55,.8,vn(p*5.)); if(d>-.02){ float hs,gl; G o; o.c=slate(p*1.3,id,hs,gl)*(.95+.4*id); o.c=mix(o.c,uP[5],sm(.07,.02,k)*.4); o.h=hw+hs-.04*sm(.04,.0,k); o.g=.35; o.m=0.; o.e=0.; o.i=0.; o.k=0.; o.w=0.; float sn=sm(.30,.50,fs(p*.55+9.)+.26*sm(.02,.22,d)-.12-.3*fa); G s=snow(p+uK.x,0.,.5,.3,0.); o.c=mix(o.c,s.c*1.04,sn); o.h+=sn*(.03+.12*sm(.0,.42,d)); o.m=sn; over(g,o,.012); } } }
`, `
/* the Broad Summit: three hearths of dark stone in the shelters, the star ember's seat, the whale's own road scoured across it by the wind of its passing */
void arena(vec2 p,inout G g,L l){ float px=uO.z,n1=fs(p*.8+9.),n2=vn(p*3.1);
  for(int i=0;i<4;i++){ vec2 o=i==0?vec2(-11.4,1.6):i==1?vec2(11.4,1.6):i==2?vec2(0.,9.2):vec2(0.,1.2); float S=i==3?1.75:1.95; vec2 v=(p-o)*vec2(1.,1.12); float r,a; ringd(v,r,a); float ed=r+.22*(vg(p*1.3)-.5); if(ed<S+.9){ float on=sm(S+.20,S,ed); g.c*=1.-.10*sm(S+.8,S+.1,ed)*(1.-on); if(on>0.){ float ri=r<.55?0.:r<1.22?1.:2.,n=ri<.5?1.:ri<1.5?8.:13.,u=(a+.5)*n+ri*.37,f=ri<.5?9.:(.5-abs(fract(u)-.5))*6.28318*r/n,d=min(f,ri<.5?.55-r:ri<1.5?min(r-.55,1.22-r):r-1.22),id=h21(vec2(floor(u)+ri*9.,float(i))),hs,gl; d-=.012+.03*sm(.6,.8,vn(p*4.7)); vec3 c=slate(p,id,hs,gl)*(.95+.5*id)*(i==3?vec3(1.):vec3(1.25,1.04,.90)); c=mix(vec3(.030,.026,.030),c,sm(0.,.016,d)); c=mix(c,uP[1]*.9,sm(S-.35,S+.05,ed)*sm(.35,.6,vn(p*5.))); float up=i==3?.055+.05*step(r,1.22):-.02; g.c=mix(g.c,c,on); g.h=mix(g.h,up+.024*sm(0.,.06,d)+hs+.02*(id-.5),on); g.g=mix(g.g,.5,on); g.m*=1.-on; g.i*=1.-step(.5,on); g.w*=1.-on; g.k*=1.-on;
        if(i==3){ float k5=3.14159/5.,b=mod(a*6.28318,2.*k5)-k5,t=1.-abs(b)/k5; float e=1.02*mix(1.,.42,t); float st=max(ln((r-e)*.8,.034,px),ln(r-1.40,.028,px)); st=max(st,sm(.02,-.02,r-e)*step(0.,b)*.9); brass(g,st*on,p,.35); } else { float so=sm(.95,.2,r+.3*(n1-.5)); g.c=mix(g.c,vec3(.022,.018,.018),so*.75); g.g*=1.-so*.5; brass(g,ln(r-1.22,.018,px)*on,p,.5); } } } }
  /* the telescope's litter */ { vec2 v=p-vec2(7.6,-7.4); float r=length(v*vec2(1.,1.2)); float on=sm(1.35,1.1,r+.3*(n1-.5)); if(on>0.){ float hs,gl; vec3 c=slate(p,.37,hs,gl); g.c=mix(g.c,c,on); g.h=mix(g.h,.02+hs,on); g.m*=1.-on; g.i*=1.-step(.5,on); g.w*=1.-on; g.g=mix(g.g,.4,on); } } }
`];

  /* ======================= 2. the small things in the relief ======================= */
  const IVS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in float aM; layout(location=5) in vec4 aX; layout(location=7) in vec4 i0; layout(location=8) in vec4 i1; layout(location=9) in vec4 i2;
uniform vec4 uO,uV; /* 1 / the relief's size, the layer */ out vec3 vP; out vec2 vU; out vec4 vC,vX; flat out vec4 vI; flat out float vM; out float vZ; out vec3 vN;
void main(){ vec3 P=aP*i0.w; vec2 q=vec2(P.x*i1.x-P.y*i1.y,P.x*i1.y+P.y*i1.x); bool lies=aM>6.5; float z=(P.z+dot(q,i1.zw))*(lies?1.:.695)+i0.z; if(!lies)q.y*=.72; vZ=z; vN=vec3(aN.x*i1.x-aN.y*i1.y,aN.x*i1.y+aN.y*i1.x,aN.z); vP=aP; vU=aU; vC=aC; vX=aX; vI=i2; vM=aM; vec2 w=(q+i0.xy-uO.xy)/uO.z; gl_Position=vec4(w*uV.xy*2.-1.,-z*.8,1.); }`;
  const IFS = `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; in vec3 vP; in vec2 vU; in vec4 vC,vX; flat in vec4 vI; flat in float vM; in float vZ; in vec3 vN; uniform vec3 uP[14]; uniform vec4 uV;
`, IMAIN = `
void main(){ int m=int(vM+.5); float s=vI.w*61.; vec3 c=pow(vC.rgb,vec3(2.2))*vI.rgb; float h=vZ,g=.2,mo=0.,e=0.,mt=0.; float a=fb(vP.xy*4.+s),b=vn(vP.xy*31.+s);
  if(uV.z>2.5){ /* in the ice: old bone, brown and blue, its shade its own */ if(vN.z<.0)discard; vec3 n=normalize(vN); float l=.30+.70*sat(dot(n,normalize(vec3(-.6,-.45,.66)))); l*=.62+.5*a; l*=1.-.5*sm(.86,.96,rg(vP.xy*2.+s)); o0=vec4(0.); o1=vec4(0.); o2=vec4(0.,0.,0.,sat(.14+.86*l*vI.r)); return; }
  if(m==0){ /* a lump of ice: clear in the middle, white at its edges */ float r=vX.x; c=mix(uP[7]*.9,uP[8]*.95,sat(.10+.85*sat(1.-vN.z)+.5*(a-.5))); c=mix(c,uP[2],sm(.75,.95,vN.z)*sm(.40,.6,a)*.8); g=.75; mo=sm(.75,.95,vN.z)*sm(.40,.6,a); }
  else if(m==1){ /* a clod of snow */ c=mix(uP[0],uP[2],sat(.35+.5*vN.z+.4*(a-.5)))*(.94+.1*b); g=.12; mo=1.; }
  else if(m==2){ /* stone, a cap of snow on it */ c*=.55+.80*a+.25*(b-.5); float sn=sm(.72,.90,vN.z+.35*(a-.5)); c=mix(c,mix(uP[1],uP[2],.5),sn*.9); mo=sn; h+=sn*.012; g=.24; }
  else if(m==3){ /* brass */ float w=sm(.50,.72,a+.2*b); c=mix(uP[11],uP[12],sat(.25+.9*a)); c=mix(c,vec3(.045,.20,.15),w*.7); float sn=sm(.80,.97,vN.z+.5*(a-.5)); c=mix(c,uP[10],sn*.6); mt=.9*(1.-sn*.7)*(1.-w*.5); g=.6; }
  else if(m==4){ /* a frond of rime */ c=mix(uP[10]*.55,uP[2],sat(vU.x*1.2)); g=.35; e=.02; }
  if(uV.z>1.5){ /* a dent */ vec2 u=vU; float d=0.,ri=0.; if(m==7){ /* a boot that came by once: sole and heel, the edge thrown up */ float w=mix(.44,.60,sm(-.5,.5,u.y))*(1.-.24*sm(.15,-.15,u.y)*sm(-.6,-.2,u.y)); float k=length(vec2(u.x/w,(u.y+.02)/.92)); d=sm(1.,.84,k)*(.8+.2*step(.5,fract(u.y*4.5))); ri=sm(1.38,1.05,k)*(1.-d); }
      else if(m==8){ /* the runners of a sledge */ float x=abs(abs(u.x)-.74); d=sm(.20,.12,x)*sm(1.,.92,abs(u.y)); ri=sm(.34,.22,x)*(1.-d)*sm(1.,.9,abs(u.y)); }
      else if(m==9){ /* three toes and a spur, as long as an arm: nothing that walks here now */ for(int i=0;i<4;i++){ float t=i==3?3.14:(float(i)-1.)*.62,Ln=i==3?.36:.90; vec2 v=vec2(u.x*cos(t)-u.y*sin(t),u.x*sin(t)+u.y*cos(t)); float y=sat(v.y/Ln); float k=abs(v.x)/(.15*(1.-.75*y)+.015); d=max(d,sm(1.,.7,k)*step(-.05,v.y)*sm(1.,.92,v.y/Ln)); ri=max(ri,sm(1.7,1.1,k)*step(-.1,v.y)*sm(1.05,.9,v.y/Ln)); } d=max(d,sm(.24,.16,length(u))); ri*=1.-d; }
      else { for(int i=0;i<3;i++){ float t=(float(i)-1.)*.62; vec2 v=vec2(u.x*cos(t)-u.y*sin(t),u.x*sin(t)+u.y*cos(t)); d=max(d,sm(1.,.4,length((v-vec2(0.,.42))/vec2(.10,.44)))); } }
    float n=.82+.36*b; o0=vec4(0.); /* (blended by how much snow there is: 381) */ o1=vec4((-d*vX.y*.062+ri*.019)*n,0.,0.,0.); o2=vec4(0.,0.,0.,0.); return; }
  if(vN.z<.02||h<.004+.010*b)discard; if(uV.z>.5){ o0=vec4(sqrt(clamp(c,0.,1.)),1.); o1=vec4(h,g*.8,e,0.); o2=vec4(0.,mt,0.,1.); return; }
  o0=vec4(sqrt(clamp(c,0.,1.)),mo); o1=vec4(h,g,e,1.); o2=vec4(0.,mt,0.,0.); }`;

  /* ======================= 3. as the eye sees it ======================= */
  const VIEW = (sec, arena) => `#version 300 es
precision highp float; precision highp int;
#define SEC ${sec}
#define ARENA ${arena}
out vec4 oC; uniform sampler2D u0,u1,u2; uniform vec4 uO; /* corner (tiles), 1 / px, canvas height */ uniform vec4 uR; /* the relief's corner, 1 / its side in tiles */ uniform vec4 uZ; /* the highest point, a pixel of the relief (tiles), seed, void */
uniform vec3 uL,uKey,uSky,uGnd,uRim,uP[14]; uniform vec4 uGl[16]; uniform float uGn,uAm;
#if ARENA==3
#define DEEP 3.3
#else
#define DEEP .70
#endif
`, VMAIN = `
float H(vec2 p){return textureLod(u1,(p-uR.xy)*uR.zw,0.).x;}
vec4 W(vec2 p){return textureLod(u2,(p-uR.xy)*uR.zw,0.);}
/* light through a moving sky: long soft bands */
float pool(vec2 p){ vec2 q=mat2(.80,.60,-.60,.80)*(p+uZ.z); q+=1.4*vec2(vg(q*.31),vg(q*.31+9.)); float k=sm(.30,.70,fs(q*vec2(.12,.22)+vec2(4.,11.)));
#if SEC==2
  return mix(.80,1.10,k);
#else
  return mix(.70,1.18,k);
#endif
}
/* the curtains of the aurora, mirrored: how much light stands in that part of the sky, which colour */
vec3 lights(vec2 q){ vec2 w=q+.9*vec2(vg(q*.21+3.),vg(q*.21+17.)); float x=w.x*.55+.9*sin(w.y*.33),c=pow(sat(1.-abs(fract(x*.36)-.5)*2.4),1.6),r=.50+.50*vn(vec2(w.x*2.6,w.y*.30)); float b=sm(.25,.75,fs(q*.13+40.));
#if SEC==2
  return vec3(1.,.72,.42)*.13*sm(.50,.8,fs(q*vec2(.10,.35)+9.))+uSky*.42;
#elif SEC==1
  return mix(uP[9],vec3(.95,.30,.62),sm(.45,.62,fs(q*.17+77.)))*c*r*(.35+.9*b)+uSky*.10;
#else
  return mix(uP[9],vec3(.30,.85,.95),.35)*c*r*(.06+.44*b)+uSky*.17;
#endif
}
/* what one sees in the ice under p, looking down and north: x white of the cracks' sheets, y of the bubbles, z bone, w how deep the clear goes */
vec4 depth_(vec2 p){ float cs=0.,wb=.05*(vn(p*3.7)-.5),jt=vn(p*41.)-.5; for(int i=1;i<23;i++){ float t=float(i)+jt; float d=.0011*t*t+.014*t; float v=W(p+vec2(wb*d*4.+.10*d,-.66*d)).z; cs+=v*exp(-2.4*d); } cs*=.105*(.35+.95*vn(vec2(p.x*7.,p.y*1.6)));
  /* strings of bubbles, each with its own foot */ float bu=0.; for(int k=0;k<2;k++){ float f=k==0?2.7:4.6; vec2 q=vec2(p.x*f,p.y*f*.55+float(k)*4.); vec2 c=vec2(floor(q.x),floor(q.y)); float h=h21(c+float(k)*17.+3.); if(h<(k==0?.88:.86))continue; vec2 o=vec2(c.x+.3+.4*h11(h*91.),0.); float y=fract(q.y)*6.,i=floor(y),r=(.13+.16*h11(h*37.+i))*(1.-i/9.)*(k==0?1.:.8); vec2 e=vec2((q.x-o.x+.10*(h11(i+h*9.)-.5)),(fract(y)-.5)*.303); float l=length(e); bu=max(bu,(sm(r,r*.55,l)*.45+sm(r*.35,0.,length(e+r*.3))*.9)*step(i,4.+3.*h11(h*5.))*(k==0?.6:.42)); }
  /* what lies buried, a pace down: bent by the ice's skin, broken at every crack, in most places only guessed */
  vec2 q=p+uZ.z,v=q*.5+.34*(vec2(vg(q*.65+3.),vg(q*.65+12.))-.5)+.10*(vec2(vn(q*2.5+3.),vn(q*2.5+12.))-.5); float id=cel(v+3.).z; vec2 at=p+vec2(0.,-.60)+(vec2(h11(id*31.),h11(id*57.))-.5)*.20+.075*(vec2(vn(q*2.1+40.),vn(q*2.1+51.))-.5)+.020*(vec2(vn(q*9.),vn(q*9.+7.))-.5); float cr=sm(.32,.60,vg(q*.36+91.)+.18*(id-.5)),ra=mix(.115,.030,cr),bo=W(at).w*.20; for(int i=0;i<8;i++){ float an=.7854*float(i); bo+=W(at+ra*(i%2==0?1.:.55)*vec2(cos(an),sin(an))).w*.10; } bo*=mix(.50,1.,cr);
  return vec4(cs,bu,bo,fs(p*.42+vec2(70.,33.))); }
void main(){ vec2 s=uO.xy+vec2(gl_FragCoord.x,uO.w-gl_FragCoord.y)*uO.z; float z=uZ.x,b=z; bool hit=false;
#if ARENA==3
  for(int i=0;i<150;i++){
#else
  for(int i=0;i<84;i++){
#endif
    if(H(vec2(s.x,s.y+z))>=z){hit=true;break;} b=z; z-=z>.34?.040:.020; if(z<-DEEP)break; }
  if(!hit){ /* the drop: only the shade of the lip on what hangs under it */ if(uZ.w<.5){oC=vec4(0.);return;} oC=vec4(0.); return; }
  { float a=z; for(int i=0;i<5;i++){ float m=(a+b)*.5; if(H(vec2(s.x,s.y+m))>=m)a=m; else b=m; } z=a; }
  vec2 p=vec2(s.x,s.y+z),u=(p-uR.xy)*uR.zw; vec4 A=textureLod(u0,u,0.),B=textureLod(u1,u,0.),C=textureLod(u2,u,0.); vec2 ow=vec2(H(p-vec2(.07,0.))-H(p+vec2(.07,0.)),H(p-vec2(0.,.07))-H(p+vec2(0.,.07))); ow=dot(ow,ow)>1e-5?normalize(ow):vec2(0.,1.);
  { vec2 ui=(p-vec2(0.,uZ.y*2.2)-uR.xy)*uR.zw; vec4 Bi=textureLod(u1,ui,0.); if(B.x<-2.){ A=textureLod(u0,ui,0.); B=Bi; C=textureLod(u2,ui,0.); } else if(Bi.x>B.x){ float w=sm(.012,.060,Bi.x-B.x); A=mix(A,textureLod(u0,ui,0.),w); B=mix(B,Bi,w); C=mix(C,textureLod(u2,ui,0.),w); } for(int i=2;i<5;i++){ vec2 uq=(p-ow*uZ.y*1.7*float(i)-uR.xy)*uR.zw; vec4 Bq=textureLod(u1,uq,0.); if(Bq.x>B.x+.035&&Bq.x>z+.05){ B=Bq; A=textureLod(u0,uq,0.); C=textureLod(u2,uq,0.); } } }
  vec3 col=A.rgb*A.rgb; float gl=B.y,so=A.a,ic=C.x,me=C.y,top=B.x,em=B.z; if(top<-2.){ top=z; gl=.1; }
  float e=uZ.y*1.15,e2=.050; vec2 g1=vec2(H(p+vec2(e,0.))-H(p-vec2(e,0.)),H(p+vec2(0.,e))-H(p-vec2(0.,e)))/(2.*e),g2=vec2(H(p+vec2(e2,0.))-H(p-vec2(e2,0.)),H(p+vec2(0.,e2))-H(p-vec2(0.,e2)))/(2.*e2); g1=clamp(g1,-2.6,2.6); g2=clamp(g2,-2.4,2.4); vec2 gr=mix(g1*.74+g2*.40,g1*.42+g2*.60,so); vec3 n=normalize(vec3(-gr,1.)),V=vec3(0.,.695,.719);
  float dp=top-z,under=sat((dp-.02)*5.),deep=sat((dp-.10)*6.),stand=sm(.0,.34,z-H(p+ow*.26)),lit=0.;
  /* ---- a steep flank: over the drop it is always the glacier; inside the land it is what the thing is made of ---- */
  if(under>0.){ /* (along the face by the screen, not by the relief: that comes in steps, and prints them) */ float x=s.x+uZ.z,al=s.x+.25*s.y+uZ.z,isl=sm(-.04,-.16,z-.0),edge=step(H(p+ow*.45+vec2(0.,.10)),-2.); float fi=max(ic,edge*isl);
    /* ice: beds of old snow, blue and white, split upright into slabs; light comes through it near its top */ float cx=al*2.1+.5*(vn(vec2(al*1.1,z*1.7))-.5),i=floor(cx),f=fract(cx),id=h11(i*1.9+3.); float zz=z+.10*(vn(vec2(al*1.3,3.))-.5)+.05*(id-.5),bd=vn(vec2(zz*16.,al*.35)),b2=vn(vec2(zz*47.,al*1.1+7.)),fa=vn(vec2(al*7.+id*9.,z*3.1)); vec3 k=mix(uP[6]*1.35,uP[7]*1.08,sat(.30+.75*(bd-.35)+.35*(id-.5)+.35*(fa-.5))); k=mix(k,uP[8]*.80,sm(.66,.92,b2)*.30+.30*sm(.045,.0,min(f,1.-f))); k*=mix(1.12,.72,f); k=mix(k,uP[8]*.72,sm(.075,.0,dp)*.60); lit=sm(.34,.02,dp)*.5*fi;
#if ARENA==3
    k=mix(k,mix(uP[7],uP[8],.35),sm(.4,2.9,-z)*.55);
#endif
    vec3 kr=mix(uP[3],uP[4],sat(.25+.9*vn(vec2(al*9.,z*5.))))*(.7+.5*vn(vec2(al*23.,z*31.)));
#if SEC==1
    { float cr=z/.17,bx=al/.62+.5*mod(floor(cr),2.),d=min((.5-abs(fract(bx)-.5))*.62,(.5-abs(fract(cr)-.5))*.17); float hs=h21(vec2(floor(bx),floor(cr)+9.)); kr=mix(uP[3],uP[4],sat(.25+.5*hs+.6*(vn(vec2(al*9.,z*17.))-.3)))*(.75+.45*hs); kr=mix(uP[3]*.3,kr,sm(.004,.018,d)); kr=mix(kr,uP[10]*.7,sm(.55,.75,vn(vec2(al*3.,z*4.)))*.45); fi=max(ic,edge*sm(-.10,-.15,z)); }
#endif
    vec3 ks=mix(uP[0]*.86,uP[1],.25+.5*vn(s*3.1)+.25*vn(vec2(s.x*2.,z*17.)))*mix(.92,1.05,sm(.30,.0,dp)); vec3 fk=mix(mix(kr,ks,so),k,fi); col=mix(col,fk,deep*.94); gl=mix(gl,mix(.2,.80,fi),deep); em*=1.-deep; me*=1.-deep; so*=1.-fi*deep; ic=max(ic*(1.-deep),0.);
    vec2 fq=vec2(al*3.3,z*2.9); float f1=vn(fq),f2=vn(fq+17.); vec3 nw=normalize(vec3(ow+(fi>.5?vec2(id-.5,.4*(f1-.5)):(vec2(f1,f2)-.5))*mix(.7,1.5,fi),mix(.75,.02,sm(.0,.26,dp))+.4*(vn(fq*2.3+5.)-.5))); n=normalize(mix(n,nw,under)); col*=mix(1.,.80+.40*f1,deep); }
  float nv=sat(dot(n,V));
  /* ---- into the ice ---- */
  float bone=0.,sheet=0.; vec3 aur=vec3(0.); 
  /* the lights lie on the land itself, green and rose */
#if SEC==1
  { vec2 w=mat2(.80,.60,-.60,.80)*(p+uZ.z); float k=sm(.44,.74,fs(w*vec2(.13,.40)+31.)),t=sm(.42,.60,fs(w*vec2(.09,.16)+77.)); aur=mix(vec3(.16,.92,.60),vec3(1.,.32,.66),t)*k; }
#elif SEC==0
  aur=vec3(.10,.80,.58)*sm(.52,.80,fs(mat2(.80,.60,-.60,.80)*(p+uZ.z)*vec2(.12,.36)+31.))*.55;
#endif
  if(ic>.02){ vec4 D=depth_(p+n.xy*-.10); float rz=sm(.07,.20,z); vec3 dk=col*mix(mix(.46,1.,rz),1.05,sm(.28,.70,D.w)); dk=mix(dk,uP[6]*.55,sm(.62,.32,D.w)*.42*(1.-rz)); lit+=rz*.30*ic; bone=D.z; dk=mix(dk,mix(uP[7]*.75,mix(uP[7],vec3(.40,.56,.56),.72)*mix(.40,1.05,sm(.10,.90,D.z)),.85),sm(.02,.42,D.z)*.62); sheet=sat(D.x*1.5); dk=mix(dk,uP[7]*.8,sm(.05,.30,D.z)*.22*vn(p*3.3+7.)); dk=mix(dk,uP[8]*.90,sheet*.55); dk=mix(dk,uP[8],sat(C.z*C.z)*.62); dk+=uP[8]*D.y*.20; col=mix(col,dk,ic); so*=1.-ic; }
  float oc=0.; for(int i=0;i<10;i++){ float a=2.39996*float(i)+.7,r=.030+.036*float(i); float d=H(p+r*vec2(cos(a),sin(a)))-z; oc+=sat(d/r*.80-.05)*(1.-.045*float(i)); } oc=1.-sat(oc/5.4); oc=mix(oc,mix(.40,.95,stand),under);
  float sh=1.; { vec2 d=normalize(uL.xy); float sl=uL.z/length(uL.xy); vec2 pf=p+ow*.10*under; for(int i=1;i<17;i++){ float t=.0050*float(i*i)+.006; float zr=z+.004+t*sl; if(zr>uZ.x+.02)break; sh=min(sh,1.-sat((H(pf+d*t)-zr)/(.008+.15*t))); } }
  float pl=pool(p),ndl=dot(n,uL); /* snow lets the light in: it wraps round a hump */ float lt=min(1.9,sat(mix(ndl,(ndl+.16)/1.16,so))/uL.z)*mix(.05,1.,sh); lt=mix(lt,mix(.55,1.,.5*lt)+.25*lt,ic*.7); vec3 amb=mix(uGnd,uSky,sat(n.z*.5+.5)); vec3 h=normalize(uL+V); float ro=mix(.88,.14,gl),r2=ro*ro; float sp=min(2.6,.25/(r2*r2)*pow(sat(dot(n,h)),2./(r2*r2)-1.9))*(1.-.55*ro);
  vec3 ky=uKey;
#if SEC==2
  ky*=vec3(.90,1.,1.15);
#endif
  vec3 c=col*(ky*lt*pl*.62+amb*uAm*mix(.26,1.,oc))*(1.-me*.7); c*=mix(.66,1.,oc);
  /* the shade on snow is blue, and never black: light goes through it */ c+=so*uP[1]*uSky*(1.-sat(lt*sh))*.13*mix(.5,1.,oc); c+=so*uP[0]*uKey*sm(-.35,.25,ndl)*(1.-sh)*.05;
  c+=mix(vec3(.045),col*1.6,me)*uKey*sp*sh*pl*(1.-.85*so)*(me>.0?1.+.6*me:1.);
  /* the sky in what is polished */ { vec3 r=reflect(-V,normalize(mix(vec3(0.,0.,1.),n,ic>.5?.12:.75))); float f0=mix(.05,.55,me),fr=f0+(1.-f0)*pow(1.-nv,4.); vec3 sk=lights(p+uZ.z+r.xy/max(r.z,.25)*2.6); float po=sm(.30,.85,gl)*(1.-so)*(1.-under*.6); c+=sk*po*mix(fr*1.5+.10,.8,me)*mix(vec3(1.),col*2.2,me)*mix(.35,1.,oc)*(ic>.5?1.25:SEC==1?.70:.4); }
#if SEC==2
  c*=mix(vec3(1.),mix(vec3(.72,.86,1.04),vec3(1.),sm(.45,.95,oc)),so);
#endif
  c+=col*aur*sat(n.z*1.3-.2)*mix(.4,1.,oc)*mix(.62,.34,so);
  c+=uP[8]*uP[7]*lit*(.45+.5*pl); /* thin ice lit through */
  /* grains of the crust that throw the light at the eye */ { vec2 gq=(p+uZ.z)*58.; vec2 gi=floor(gq); float gh=h21(gi); if(gh>.9945&&so>.5){ vec2 gf=fract(gq)-.5; float tw=(gh-.9945)/.0055; c+=so*mix(uKey,vec3(1.),.4)*sm(.55,.05,length(gf))*(.25+1.1*tw*tw)*mix(.25,1.,sh)*pl*(1.-under)*(SEC==2?.55:.75); } }
  c+=col*uRim*pow(1.-nv,2.6)*sm(-.1,.7,dot(n,normalize(vec3(.35,-.72,.62))))*.26*oc;
  c+=mix(col,uP[7],.35)*(uRim*.55+uSky*.40)*sat(n.y*1.15-.10)*mix(.45,1.,oc)*sm(.05,-.30,z)*.75;
  c+=col*em*1.9; { vec3 gs=vec3(0.); for(int i=0;i<16;i++){ if(float(i)>=uGn)break; vec4 q=uGl[i]; vec2 d=q.xy-p; float r=length(d); if(r>q.z)continue; float f=1.-r/q.z; vec3 l=normalize(vec3(d,.14)); gs+=uP[9]*f*f*q.w*(.30+.85*sat(dot(n,l))); } vec3 cg=mix(col,vec3(dot(col,vec3(.3,.5,.2))),.4); c+=(cg*1.3+.004)*gs*mix(.35,1.,oc); }
#if SEC==2
  { float lm=sat(lt*sh*.70); c=mix(c*vec3(.90,.97,1.10),c*vec3(1.06,1.0,.92),sm(.10,.70,lm)); }
#endif
  c=c*(1.+c*.10)/(1.+c*.46); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.42);
  /* where the land breaks off: long teeth of ice, sharp at their ends */
  float al=1.; if(uZ.w>.5&&z<.0&&min(min(H(p+vec2(0.,uZ.y*2.5)),H(p+vec2(0.,.12))),min(H(p+vec2(0.,.26)),H(p+vec2(0.,.44))))<-2.){ float x=s.x+uZ.z,to=0.;
#if ARENA==3
    for(int k=0;k<3;k++){ float fr=k==0?.31:k==1?.95:2.7,cx=x*fr+float(k)*3.7,i=floor(cx),f=fract(cx)-(.30+.4*h11(i*3.1+float(k))); to=max(to,(.25+.75*h11(i*7.7+float(k)*3.))*(1.-pow(abs(f)*1.7,1.05))*(k==0?2.6:k==1?1.7:.9)); } float D=.75+to; al=sm(-D-.02,-D+.05,z); c*=mix(.70,1.,sm(-D,-D*.35,z)); c=mix(c,vec3(.60,.67,.76),sm(-1.1,-3.1,z)*.62);
#else
    for(int k=0;k<3;k++){ float fr=k==0?1.5:k==1?3.4:7.3,cx=x*fr+float(k)*3.7,i=floor(cx),f=fract(cx)-(.30+.4*h11(i*3.1+float(k))); to=max(to,(.40+.60*h11(i*7.7+float(k)*3.))*(1.-pow(abs(f)*1.9,1.15))*(k==0?.42:k==1?.38:.28)); } float D=.20+to; al=sm(-D-.008,-D+.020,z); c*=mix(.62,1.,sm(-D,-D*.30,z)); c+=uP[8]*.10*sm(.05,.0,abs(z+D))*step(.30,D);
#endif
  }
  oC=vec4(c,1.)*al; }`;

  /* ======================= the meshes of the small things: x east, y south, z up, tiles; the material is the number INST knows ======================= */
  const cl = A.cl, LIB = (() => { let M = null; return () => { if (M) return M; M = {}; const one = (fn, q) => { const B = A.builder(q || 0.6); fn(B); return B.done(); }, R = A.rnd, W = [1, 1, 1], TAU = Math.PI * 2, T3 = (B, P, r, seg) => B.tube(P, r, { seg: seg || 8 });
    /* splinters and lumps of ice, clods of snow, stones */
    for (let i = 0; i < 4; i++) M['chunk' + i] = one(B => { const rn = R(31 + i); B.m(0).c(W); for (let k = 0; k < [1, 3, 5, 8][i]; k++) { const s = k ? rn.r(0.025, 0.06) : [0.15, 0.10, 0.07, 0.035][i], a = rn() * TAU, d = k ? rn.r(0.09, [0, 0.20, 0.24, 0.30][i]) : 0; B.rock([Math.cos(a) * d, Math.sin(a) * d * 0.8, s * 0.20], [s * 1.25, s * 0.85, s * 0.75], 80 + i * 7 + k, { sub: 1, cuts: 9, flat: 1 }); } });
    for (let i = 0; i < 3; i++) M['blade' + i] = one(B => { const rn = R(51 + i), n = [3, 4, 5][i]; B.m(0).c(W); for (let j = 0; j < n; j++) { const a = j * 2.2 + rn.s(0.6), l = rn.r(0.10, 0.24) * (j ? 1 : 1.4), le = rn.r(0.15, 0.75), r = l * 0.17 + 0.010, ax = [Math.cos(a) * Math.sin(le), Math.sin(a) * Math.sin(le), Math.cos(le)], e1 = A.V3.nrm(A.V3.cross(ax, [0.3, 0.2, 1])), e2 = A.V3.cross(ax, e1); B.grid((u, v) => { const t = v * TAU, k = u < 0.55 ? 1 : (1 - u) / 0.45, q = [Math.cos(t) * r * k, Math.sin(t) * r * k * 0.55]; return [Math.cos(a) * 0.05 * j + ax[0] * l * u + e1[0] * q[0] + e2[0] * q[1], Math.sin(a) * 0.04 * j + ax[1] * l * u + e1[1] * q[0] + e2[1] * q[1], ax[2] * l * u + e1[2] * q[0] + e2[2] * q[1]]; }, 4, 5, { cv: true, uv: (u, v) => [u, v] }); } });
    for (let i = 0; i < 3; i++) M['clod' + i] = one(B => { const rn = R(41 + i); B.m(1).c(W); for (let k = 0; k < [2, 5, 9][i]; k++) { const s = k ? rn.r(0.018, 0.05) : [0.10, 0.07, 0.04][i], a = rn() * TAU, d = k ? rn.r(0.06, 0.24) : 0; B.rock([Math.cos(a) * d, Math.sin(a) * d * 0.8, s * 0.10], [s * 1.25, s, s * 0.7], 180 + i * 7 + k, { sub: 1, cuts: 5, rough: 0.25 }); } });
    for (let i = 0; i < 4; i++) M['stone' + i] = one(B => { const rn = R(71 + i); B.m(2).c(W); for (let k = 0; k < [1, 3, 5, 8][i]; k++) { const s = k ? rn.r(0.018, 0.05) : [0.15, 0.09, 0.055, 0.025][i], a = rn() * TAU, d = k ? rn.r(0.07, [0, 0.19, 0.20, 0.26][i]) : 0; B.rock([Math.cos(a) * d, Math.sin(a) * d * 0.8, s * 0.12], [s * 1.3, s, s * 0.62], 80 + i * 7 + k, { sub: 1, cuts: 8, flat: 1 }); } });
    /* what the astronomers left: a wheel, a broken ring, screws, a pointer */
    const wheel = (B, r, n) => { B.m(3).c(W).lathe([[r, 0], [r, 0.022], [r * 0.80, 0.026], [r * 0.80, 0.0]], { seg: 26 }); B.lathe([[r * 0.22, 0], [r * 0.20, 0.04], [0.001, 0.045]], { seg: 12 }); for (let i = 0; i < n; i++) { const a = i / n * TAU; B.at(Math.cos(a) * r, Math.sin(a) * r, 0.012, { rz: a }, () => B.box([0, 0, 0], [r * 0.12, r * 0.10, 0.010], 0.003)); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; T3(B, [[Math.cos(a) * r * 0.15, Math.sin(a) * r * 0.15, 0.016], [Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, 0.016]], 0.011, 5); } };
    M.cog0 = one(B => wheel(B, 0.13, 14)); M.cog1 = one(B => { wheel(B, 0.08, 10); B.at(0.14, 0.07, 0, () => wheel(B, 0.055, 8)); });
    M.arc0 = one(B => { const P = []; for (let i = 0; i <= 14; i++) { const a = 0.3 + i / 14 * 2.6; P.push([Math.cos(a) * 0.34 - 0.05, Math.sin(a) * 0.34 - 0.20, 0.022 + 0.035 * Math.sin(i / 14 * 3)]); } B.m(3).c(W); T3(B, P, 0.018, 6); for (let i = 1; i < 14; i++) B.ell([P[i][0] * 1.06, P[i][1] * 1.06, P[i][2]], 0.011, { seg: 5, rings: 4 }); });
    M.hand0 = one(B => { B.m(3).c(W); T3(B, [[-0.20, 0, 0.016], [0.14, 0.01, 0.020]], [0.012, 0.008], 5); B.box([0.18, 0.012, 0.018], [0.05, 0.030, 0.007], 0.003).lathe([[0.034, 0.0], [0.030, 0.03], [0.001, 0.03]], { seg: 10 }); });
    /* flowers of rime */ for (let i = 0; i < 2; i++) M['rime' + i] = one(B => { const rn = R(91 + i), n = 9 + i * 5; B.m(4).c(W); for (let j = 0; j < n; j++) { const a = j / n * TAU + rn.s(0.2), l = rn.r(0.05, 0.12), z = rn.r(0.015, 0.05); B.quad([Math.cos(a - 0.12) * 0.012, Math.sin(a - 0.12) * 0.012, 0.010], [Math.cos(a - 0.10) * l, Math.sin(a - 0.10) * l, z], [Math.cos(a + 0.10) * l, Math.sin(a + 0.10) * l, z], [Math.cos(a + 0.12) * 0.012, Math.sin(a + 0.12) * 0.012, 0.010]); } });
    /* in the ice: a joint of the back with its ribs, one alone, a skull as long as the pet, the fingers of a wing, a leg; one tile is one tile */
    const rib = (B, x, d, l, sw) => { const P = []; for (let k = 0; k <= 12; k++) { const u = k / 12, a = u * 2.0; P.push([x + sw * Math.pow(u, 1.7) * 2.1 + 0.09 * Math.sin(u * 3.1), d * (0.08 + Math.sin(a * 0.86) * l * 0.60), 0.13 - (1 - Math.cos(a)) * l * 0.10]); } T3(B, P, t => 0.082 * (1 - 0.58 * t * t) + 0.004 + 0.030 * Math.exp(-t * t * 90), 8); B.ell(P[0], [0.10, 0.075, 0.075], { seg: 8, rings: 6 }); };
    const vert = (B, x, s) => { B.ell([x - 0.07, 0, 0.10], [0.11 * s, 0.155 * s, 0.12 * s], { seg: 12, rings: 8 }).ell([x + 0.10, 0, 0.10], [0.10 * s, 0.135 * s, 0.11 * s], { seg: 12, rings: 8 }); T3(B, [[x + 0.04, 0, 0.18], [x - 0.12, 0, 0.36 * s]], [0.070 * s, 0.020], 7); for (const d of [-1, 1]) T3(B, [[x, d * 0.05, 0.12], [x - 0.04, d * 0.30 * s, 0.14]], [0.075 * s, 0.030], 7); };
    M.dvert0 = one(B => { B.m(20).c(W); vert(B, 0, 1); for (const d of [-1, 1]) rib(B, 0, d, 1.25, -0.22); }); M.dvert1 = one(B => { B.m(20).c(W); vert(B, 0, 0.92); for (const d of [-1, 1]) rib(B, 0, d, 0.80, -0.20); }); M.dvert2 = one(B => { B.m(20).c(W); vert(B, 0, 0.80); });
    M.dskull0 = one(B => { B.m(20).c(W).ell([0, 0, 0.16], [0.42, 0.30, 0.20], { seg: 16, rings: 10 }).ell([0.52, 0, 0.10], [0.46, 0.17, 0.12], { seg: 14, rings: 8 }).ell([0.92, 0, 0.10], [0.14, 0.13, 0.09], { seg: 10, rings: 7 }); for (const d of [-1, 1]) { T3(B, [[-0.18, d * 0.20, 0.24], [-0.62, d * 0.36, 0.34], [-1.02, d * 0.34, 0.30]], [0.085, 0.055, 0.010], 8); T3(B, [[-0.10, d * 0.28, 0.14], [-0.42, d * 0.52, 0.18]], [0.06, 0.010], 7); T3(B, [[0.10, d * 0.24, 0.26], [0.36, d * 0.17, 0.26]], [0.05, 0.03], 7); T3(B, [[-0.05, d * 0.30, 0.02], [0.45, d * 0.24, 0.0], [0.95, d * 0.10, 0.02]], [0.05, 0.045, 0.02], 7); for (let j = 0; j < 6; j++) T3(B, [[0.36 + j * 0.10, d * (0.19 - j * 0.012), 0.06], [0.37 + j * 0.10, d * (0.26 - j * 0.014), 0.05]], [0.020, 0.004], 5); } });
    M.dwing0 = one(B => { B.m(20).c(W); T3(B, [[0, 0, 0.1], [0.75, 0.10, 0.12], [1.45, -0.15, 0.1]], t => 0.075 + 0.060 * Math.pow(Math.abs(t * 2 - 1), 3), 9); for (let j = 0; j < 4; j++) { const a = -0.55 + j * 0.42, l = 2.4 - 0.32 * j; T3(B, [[1.45, -0.15, 0.1], [1.45 + Math.cos(a) * l * 0.5, -0.15 + Math.sin(a) * l * 0.5 + 0.10, 0.08], [1.45 + Math.cos(a + 0.2) * l, -0.15 + Math.sin(a + 0.2) * l, 0.05]], [0.072, 0.046, 0.010], 7); B.ell([1.45 + Math.cos(a) * l * 0.5, -0.15 + Math.sin(a) * l * 0.5 + 0.10, 0.08], 0.075, { seg: 8, rings: 6 }); } B.ell([1.45, -0.15, 0.1], 0.15, { seg: 9, rings: 6 }); });
    M.dleg0 = one(B => { B.m(20).c(W); T3(B, [[0, 0, 0.1], [0.55, 0.12, 0.12]], t => 0.075 + 0.06 * Math.pow(Math.abs(t * 2 - 1), 3), 8); T3(B, [[0.58, 0.12, 0.1], [0.95, -0.12, 0.1]], t => 0.062 + 0.045 * Math.pow(Math.abs(t * 2 - 1), 3), 8); for (let j = 0; j < 4; j++) { const a = -1.1 + j * 0.42; T3(B, [[0.97, -0.13, 0.08], [0.97 + Math.cos(a) * 0.26, -0.13 + Math.sin(a) * 0.26, 0.09], [0.97 + Math.cos(a) * 0.44, -0.13 + Math.sin(a) * 0.44, 0.04]], [0.036, 0.028, 0.004], 6); } });
    /* dents: a flat card, its picture is INST's */
    const card = (m, a, b, dp) => one(B => { B.m(m).c(W).grid((u, v) => [(u * 2 - 1) * a, (v * 2 - 1) * b, 0], 1, 1, { flip: true, uv: (u, v) => [(u * 2 - 1) * 1.4, (v * 2 - 1) * 1.4], a: () => dp }); }); M.foot0 = card(7, 0.135, 0.195, 0.95); M.sled0 = one(B => { B.m(8).c(W).grid((u, v) => [(u * 2 - 1) * 0.36, (v * 2 - 1) * 0.30, 0], 1, 1, { flip: true, uv: (u, v) => [(u * 2 - 1) * 1.1, (v * 2 - 1)], a: () => 0.8 }); }); M.beast0 = card(9, 0.50, 0.50, 0.95); M.claw0 = card(10, 0.085, 0.085, 0.5);
    return M; }; })();
  const layer = n => (/^d(vert|skull|wing|leg)/.test(n) ? 3 : /^(foot|sled|beast|claw)/.test(n) ? 2 : 1);
  const ground = (sec, ar, nx) => HEAD(sec, ar) + A.LIB + NOISE + STUFF + MARKS + LAND(nx)[ar] + LANDS[sec] + GROUND + ARENAS[ar];
  return { SEC, ground, NOISE, IVS, inst: () => IFS + A.LIB + IMAIN, view: (sec, ar) => VIEW(sec, ar) + A.LIB + NOISE + VMAIN, LIB, layer };
})();
if (typeof window !== 'undefined') window.AUR_LAND = AUR_LAND;
