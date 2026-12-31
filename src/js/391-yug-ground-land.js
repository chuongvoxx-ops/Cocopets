/* ---------- HD, the Yuggoth Engine: WHAT the ground is (YUG_LAND; v719 HD, docs/HD-RIFTS.md). 391-yug-ground.js is the painter that uses it ----------
   The shaders of the three lands and the three arenas, and the small things that lie in them. SEC 0 the Torn Hull (great hull plates, torn, their heat still in their colours, over fused ash with the void's light in its
   cracks), 1 the Coolant Vaults (a wet steel deck; through its gratings pipes and glowing coolant far below), 2 the Engine Heart (the earth it bored into: trodden dirt, rocks, scree; its own plates, pipes and cable half buried in it, its heat in the cracks).
   GROUND   the land from straight above, three pictures: o0 colour + how soft it is (ash, flesh: takes prints); o1 height, gloss, light, soft; o2 how far one sees INTO it, metal, which light (0 the land's own, 1 the other), what lies buried
            steel(): rolled, brushed, dented, sooted      panel(): one plate with all that is on it (rivets, sunk fields, slots, tread, a hatch, the makers' writing)      ash(), soil(): what is not steel
   INST     the small things in the relief: layer 1 rides on the ground, 2 are dents, 3 lies far down under the gratings
   VIEW     every pixel's ray walked through that relief as the game's eye sees it. New here: what glows throws its light on what is near it (24 looks round every point), and stands as a long streak in whatever is wet
            or polished below it; steel mirrors a sky of long lamps; through a grating one looks down past pipes to what flows there. All of it painted ONCE, behind the loading screen: a frame of play pays nothing for it ---------- */
var YUG_LAND = (() => {
  if (typeof AF_ART === 'undefined') return null;
  const A = AF_ART;
  /* pal: 0 steel dark, 1 steel, 2 its worn edge | 3 earth / flesh dark, 4 its middle, 5 its light | 6 the deep dark, 7 the deep, 8 what shines in it | 9 the land's light | 10 dust, film | 11 copper dark, 12 copper | 13 the other light */
  const SEC = [
    { key: 'hull', light: 'yugwreck', pal: ['#232838', '#59627A', '#C9D2E6', '#17111F', '#3B3048', '#7A6C8A', '#0A0318', '#4A1590', '#D79BFF', '#B658FF', '#6A5F78', '#4A2414', '#D08A4E', '#46F0B0'], l: [-0.80, -0.32, 0.52], amb: 0.66, ex: 1.05, stones: ['#2A2434', '#3A3246', '#1C1824'], flat: ['#3D4356', '#2A2234'] },
    { key: 'vault', light: 'yugcool', pal: ['#1E2C38', '#54707F', '#D2E8EE', '#101A20', '#2C424C', '#6E8C92', '#03181C', '#0E7E7A', '#A8FFF0', '#38E8D0', '#5E7A80', '#4A2A18', '#D8955A', '#FFB53C'], l: [-0.76, -0.30, 0.58], amb: 0.70, ex: 1.04, stones: ['#2A3A44', '#3A4E58', '#1C2A32'], flat: ['#3E5662', '#14606A'] },
    { key: 'heart', light: 'yugheart', pal: ['#262329', '#5C565E', '#DCD2CE', '#12060A', '#3F161F', '#83494F', '#140304', '#A82E1C', '#FFD08A', '#FF9A38', '#66363C', '#4A2018', '#C47C50', '#FF6A3C'], l: [-0.80, -0.30, 0.52], amb: 0.72, ex: 0.98, stones: ['#55333A', '#6E464A', '#3A2026'], flat: ['#48202A', '#3A383E'] } ];

  /* ======================= 1. the land from above ======================= */
  const HEAD = (sec, arena) => `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
#define SEC ${sec}
#define ARENA ${arena}
uniform sampler2D uF,uH; uniform vec4 uO; /* the picture's corner (tiles), 1 / pixels a tile, - */ uniform vec4 uX; /* the fields' corner, 1 / side */ uniform vec4 uK; /* seed, void outside, -, - */ uniform vec3 uP[14]; uniform vec4 uMk[16]; /* what is laid into the floor: x, y, size, kind */
struct G{vec3 c;float h,g,m,e,i,k,w;}; /* colour, height, gloss, soft, light, how far one sees in, metal, which light */
/* distances: E in from the void's edge, wd into a wall, lv into a live plate, tr from a prop, pd from the trodden way */
struct L{float E,wd,lv,tr,pd,dr,ba;};
`;
  const NOISE = `
float gn(vec2 p){ vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(h22(i)*2.-1.,f),dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),u.x),mix(dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1)),u.x),u.y); }
float vg(vec2 p){ return clamp(.5+1.25*gn(p),0.,1.); }
float fs(vec2 p){ float r=.5*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; r+=.25*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; return clamp(.5+1.34*(r+.125*gn(p)),0.,1.); }
float ln(float d,float w,float px){ return 1.-sm(w-px*.5,w+px*.7,abs(d)); }
`;
  const STUFF = `
float net(vec2 q,float f,float w,float s){ vec2 v=q*f+.34*(vec2(vg(q*f*1.3+s),vg(q*f*1.3+s+9.))-.5)+.10*(vec2(vn(q*f*5.+s),vn(q*f*5.+s+9.))-.5); vec3 k=cel(v+s); return sm(w,w*.18,(k.y-k.x)/f); }
vec4 lump(vec2 p){ vec2 i=floor(p),f=fract(p),lo=vec2(0.); float a=9.,b=9.,k=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.76+.12,r=g+o-f; float d=length(r)-.18*h21(i+g+2.7); if(d<a){b=a;a=d;k=h21(i+g+.5);lo=-r;}else if(d<b)b=d; } return vec4((b-a)*.62,k,lo); }
struct R{vec2 c,s;float d,k;}; float gA=1.5708; /* (a ring's plate: the way outward; each plate is dressed in its own frame) */
R slab(vec2 p,float B){ float row=floor(p.y/B),sh=h11(row*3.17+uK.x)*B; vec2 q=vec2(p.x+sh,p.y),bi=floor(q/B),lo=bi*B,hi=lo+B; float s=h21(bi*1.37+uK.x+3.); for(int i=0;i<4;i++){ vec2 z=hi-lo; float r=h11(s*91.7+float(i)*7.3),t=mix(.34,.66,floor(h11(s*53.1+float(i)*3.)*3.+.5)/3.); if(max(z.x,z.y)<B*.50+B*.36*r)break; if(z.x*(.75+.5*r)>z.y){ float m=lo.x+z.x*t; if(q.x<m){hi.x=m;s=h11(s*77.7+1.3);}else{lo.x=m;s=h11(s*53.3+2.1);} }else{ float m=lo.y+z.y*t; if(q.y<m){hi.y=m;s=h11(s*61.7+3.7);}else{lo.y=m;s=h11(s*43.9+5.3);} } }
  R o; o.s=(hi-lo)*.5; o.c=(hi+lo)*.5-vec2(sh,0.); o.k=s; vec2 d=abs(p-o.c)-o.s; float r=.05; vec2 qq=d+r; o.d=-(length(max(qq,0.))+min(max(qq.x,qq.y),0.)-r); return o; }

vec3 rot3(float t){ return vec3(cos(t),sin(t),0.); }
/* the colours steel keeps from a great heat: straw, copper, purple, blue, pale */
vec3 temper(float t){ t=sat(t); return t<.25?mix(vec3(.50,.44,.34),vec3(.62,.34,.11),t*4.):t<.5?mix(vec3(.62,.34,.11),vec3(.40,.09,.34),t*4.-1.):t<.75?mix(vec3(.40,.09,.34),vec3(.08,.14,.60),t*4.-2.):mix(vec3(.08,.14,.60),vec3(.22,.42,.52),t*4.-3.); }
/* rolled steel: brushed one way, dented, sooted. k its number */
vec3 steel(vec2 p,float k,out float h,out float gl,out float me){ vec2 q=h11(k*17.)<.5?p:p.yx; float n1=fs(q*.62+k*31.),n2=fb(q*3.1+k*17.),br=vn(q*vec2(1.7,61.)+k*9.),b2=vn(q*vec2(5.,127.)),e=vn(p*57.);
  vec3 c=mix(uP[0],uP[1],sat(.34+.58*(n1-.2)+.24*(br-.5)+.16*(b2-.5)+.42*(h11(k*3.1)-.5))); float so=sm(.50,.86,fs(p*.74+uK.x+7.)+.20*(n2-.5)); c=mix(c,uP[3]*1.1,so*.50);
  /* long scratches */ float sc=0.; for(int i=0;i<2;i++){ float a=h11(k*7.+float(i)*3.)*6.28; vec2 w=mat2(cos(a),sin(a),-sin(a),cos(a))*p; sc=max(sc,sm(.93,.985,vn(vec2(w.x*.9,w.y*23.)+float(i)*9.))*sm(.4,.7,vn(w*.9+5.))); } c=mix(c,uP[2]*.75,sc*.42);
  h=.0018*(br-.5)-.012*sm(.66,.86,vg(p*1.35+k*5.))+.0012*(e-.5)-.0018*sc; gl=mix(.76,.44,n2)-.30*so; me=.88-.5*so; return c*(.92+.16*e); }
void rust(inout vec3 c,inout float gl,inout float me,vec2 p,float a){ float n=fb(p*4.3+11.),k=sm(.54,.76,n+a); c=mix(c,mix(vec3(.050,.018,.012),vec3(.26,.088,.030),sat(n*1.5-.25+.35*vn(p*29.))),k*.80); gl=mix(gl,.15,k); me=mix(me,.12,k); }
/* rivets along a plate's border: how far to the nearest */
float rivet(vec2 lp,vec2 s,float in_,float st){ vec2 d=s-abs(lp); bool x=d.x<d.y; float u=x?lp.y:lp.x,v=x?d.x:d.y,Ln=(x?s.y:s.x)-in_,n=max(1.,floor(2.*Ln/st)),w=2.*Ln/n,f=(u+Ln)/w; f=(f-clamp(floor(f+.5),0.,n))*w; return length(vec2(f,v-in_)); }
/* the makers' writing: signs of strokes, rings and points, no two alike; u in signs */
float glyph(vec2 u,float k){ vec2 i=floor(u),f=fract(u)-.5; float a=h21(i+k),b=h21(i*1.7+k+5.),c=h21(i*2.3+k+9.),m=0.; if(a<.14)return 0.; const float w=.070; m=max(m,sm(w+.03,w-.02,abs(f.x+(a-.55)*.42))*step(abs(f.y),.36)); m=max(m,sm(w+.03,w-.02,abs(f.y-(b-.5)*.52))*step(abs(f.x),.34)); if(b>.45)m=max(m,sm(w+.02,w-.03,abs(length(f-vec2((c-.5)*.36,(b-.7)*.6))-.19))); if(c>.62)m=max(m,sm(.10,.06,length(f-vec2(.27,-.27)))); return m; }
float haz(vec2 p){ return sm(.46,.54,abs(fract((p.x+p.y)*1.55)-.5)*2.); }
/* a plate one may stand on when it is wet: lozenges, each second one the other way */
float tread(vec2 p){ vec2 q=p*5.6,i=floor(q),f=fract(q)-.5; float s=mod(i.x+i.y,2.)<.5?1.:-1.; f=mat2(.7071,.7071*s,-.7071*s,.7071)*f; return sm(1.,.60,length(f*vec2(5.6,2.05))); }
/* a grating: how much bar there is */
float grate(vec2 p){ vec2 a=abs(fract(p/vec2(.200,.60))-.5)*vec2(.200,.60); return max(sm(.040,.028,.100-a.x),sm(.036,.024,.30-a.y)); }
/* the nearest line of a slow field: how far (tiles, signed), which way it runs */
vec2 iso(vec2 q,float f,float s,float v){ const float e=.06; float a=vg(q*f+s)-v,x=vg((q+vec2(e,0.))*f+s)-v-a,y=vg((q+vec2(0.,e))*f+s)-v-a; vec2 g=vec2(x,y)/e; return vec2(a/max(length(g),.035),atan(g.y,g.x)); }
/* one cable of a bundle: round, ribbed, in some places a collar; lit: a line of light along its back */
void cable(inout G g,vec2 q,vec2 ln_,float off,float r,vec3 c,float lit,float hu){ float x=ln_.x-off,d=abs(x); if(d>r*2.1)return; g.c*=1.-.46*sm(r*2.1,r,d); g.g*=1.-.3*sm(r*2.1,r,d); if(d>r)return; float t=sqrt(max(0.,1.-d*d/(r*r))),al=dot(q,vec2(-sin(ln_.y),cos(ln_.y))),rb=abs(fract(al*8.5)-.5)*2.,co=sm(.80,.84,vn(vec2(al*1.3+off*31.,3.))); vec3 k=mix(c*(.70+.45*sm(.25,.65,rb)),mix(uP[0],uP[1],.8),co);
  g.c=k*(.60+.5*t); g.h=max(g.h,0.)+r*(.95+.25*co)*t-.006*sm(.45,.15,rb)*(1.-co); g.g=mix(.50,.72,co); g.k=mix(.06,.85,co); g.m=0.; g.i=0.; float li=lit*sm(r*.30,r*.12,d)*(1.-co); g.e=li; g.w=hu; }
/* o laid over g where it stands higher; soft: tiles over which its foot goes in */
void over(inout G g,G o,float soft){ float d=o.h-g.h,k=sm(-soft*.4,soft*.6,d); g.c*=1.-.34*sm(-.10,.0,d)*(1.-k); g.c=mix(g.c,o.c,k); g.h=max(g.h,o.h); g.g=mix(g.g,o.g,k); g.m=mix(g.m,o.m,k); g.e=mix(g.e*(1.-.6*sm(-.05,0.,d)),o.e,k); g.i=mix(g.i,o.i,step(.5,k)); g.k=mix(g.k,o.k,k); g.w=mix(g.w,o.w,step(.5,k)); }
void lay(inout G g,G o,float k){ g.c=mix(g.c,o.c,k); g.h=mix(g.h,o.h,k); g.g=mix(g.g,o.g,k); g.m=mix(g.m,o.m,k); g.e=mix(g.e,o.e,k); g.i=mix(g.i,o.i,step(.5,k)); g.k=mix(g.k,o.k,k); g.w=mix(g.w,o.w,step(.5,k)); }
/* copper let into a floor */
void copper(inout G g,float k,vec2 p,float old){ if(k<=.002)return; float w=fb(p*5.3+uK.x),e=vn(p*47.); vec3 c=mix(uP[11],uP[12],sat(.25+.8*w+.35*(e-.5)-.4*old*w)); c=mix(c,vec3(.05,.24,.20)*(.7+.6*e),sm(.56,.76,fb(p*2.6+31.)+.12*old)*.65); g.c=mix(g.c,c,k); g.k=mix(g.k,.92,k); g.g=mix(g.g,.66,k); g.h+=k*.004; g.m*=1.-k; g.i*=1.-step(.5,k); }
/* worn paint */
void paint(inout G g,vec3 c,float k,vec2 p,float old){ float w=sm(.30,.52,fb(p*3.7+uK.x+3.)+.25*(vn(p*23.)-.5)-old*.26+.10)*k; g.c=mix(g.c,c*(.80+.35*vn(p*41.)),w*.90); g.g=mix(g.g,.40,w); g.k*=1.-w*.85; g.h+=.0025*w; }
const vec3 AMB=vec3(.74,.36,.045),BLK=vec3(.012,.012,.015);
vec2 own(vec2 p,vec2 c){ vec2 d=p-c; return c+vec2(dot(d,vec2(-sin(gA),cos(gA))),dot(d,vec2(cos(gA),sin(gA)))); }
/* ONE PLATE with all that is on it. r where it is and which; plain: nothing but steel and rivets */
G panel(vec2 p,R r,float plain){ G o; vec2 lp=p-r.c; float k=r.k,h,gl,me,d=r.d,ty=h11(k*71.3),ms=min(r.s.x,r.s.y),px=uO.z; o.c=steel(p,k,h,gl,me); o.e=0.; o.i=0.; o.w=0.; o.m=0.;
  h-=.022*sm(.050,.0,d); o.c=mix(o.c,uP[2]*.8,sm(.046,.014,d)*sm(.0,.010,d)*(.18+.5*vn(p*7.)));
  if(ms>.36){ float rv=rivet(lp,r.s,.120,.29); h+=.017*sqrt(sat(1.-rv*rv/(.034*.034))); o.c*=1.-.50*sm(.062,.036,rv)*step(.034,rv); o.c=mix(o.c,uP[2],sm(.026,.0,rv)*.30); }
  vec2 a=r.s-abs(lp)-.25; float di=min(a.x,a.y),in_=sm(.0,.022,di); bool wide=r.s.x>r.s.y; vec2 u=wide?lp:lp.yx,s=wide?r.s:r.s.yx;
  if(ms>.60&&plain<.5){
    if(ty<.18){ /* a sunk field, and in it a smaller one */ h-=.030*in_; o.c*=1.-.16*in_; float d2=di-.12; h+=.018*sm(.0,.02,d2)*step(.2,ms-.45); o.c=mix(o.c,uP[2]*.7,sm(.018,.0,abs(di-.006))*.45); }
    else if(ty<.34){ /* slots that breathe: warm dark behind them */ float y=u.x*4.2,f=abs(fract(y)-.5)/4.2,sl=sm(.052,.040,f)*sm(.0,.03,di-.04); h-=.075*sl; h+=.012*sm(.090,.056,f)*(1.-sl)*in_; o.c=mix(o.c,uP[3]*.35,sl); gl=mix(gl,.15,sl); me*=1.-sl; o.e=sl*.10*step(.5,h11(k*5.)); }
    else if(ty<.50){ float t=tread(p)*in_; h+=.010*t; o.c=mix(o.c,uP[2]*.62,t*.34); gl=mix(gl,.60,t*.5); h-=.006*in_; }
    else if(ty<.61){ /* a hatch: a round lid, eight bolts, a wheel */ float R0=min(ms-.20,.66),l=length(lp),an=atan(lp.y,lp.x)/6.28318,lid=sm(R0,R0-.02,l); h+=.020*lid-.034*sm(.022,.006,abs(l-R0)); float f=(fract(an*8.+.5)-.5)/8.*6.28318*l; float b=length(vec2(f,l-R0+.10)); h+=.018*sqrt(sat(1.-b*b/(.036*.036))); o.c=mix(o.c,o.c*.6,sm(.020,.004,abs(l-R0))); float wh=max(sm(.030,.016,abs(l-R0*.40)),sm(.024,.012,abs((fract(an*3.)-.5)/3.*6.28318*l))*step(l,R0*.40)); h+=.030*wh; o.c=mix(o.c,mix(uP[1],uP[2],.35),wh*.8); o.c=mix(o.c,uP[0],.25*lid*(1.-wh)); }
    else if(ty<.74){ /* the makers' writing in a painted band */ float b=sm(.0,.012,min(s.x-abs(u.x)-.28,.23-abs(u.y+s.y*.25))); vec2 gu=vec2(u.x/.21,(u.y+s.y*.25)/.21+.5); float gy=glyph(gu,k*91.)*step(abs(u.y+s.y*.25),.105)*b; o.c=mix(o.c,uP[0]*.62,b*.60*sm(.25,.5,fb(p*3.+k))); o.c=mix(o.c,mix(uP[2],uP[10],.3),gy*.80*sm(.22,.45,fb(p*4.+k*3.))); me*=1.-.7*gy; h+=.002*gy; }
    else if(ty<.84){ /* two ribs pressed across it */ vec2 v=lp/r.s; float x=min(abs(v.x-v.y),abs(v.x+v.y))*ms*.7; float rb=sm(.075,.035,x)*in_; h+=.022*rb; o.c=mix(o.c,uP[2]*.6,sm(.03,.0,abs(x-.05))*.22*in_); }
  }
  o.h=h; o.g=gl; o.k=me; return o; }
`;
  /* the three lands' floors */
  const LANDS = [`
/* ---- what the crash left of the plain: ash burnt to a black crust, broken, the void's light in its cracks; pools of slag that ran and set like glass ---- */
G ash(vec2 q,float calm){ G g; float a=fs(q*.17+3.),b=fs(q*.60+7.),c=fb(q*2.7+1.),e=vn(q*51.),e2=vn(q*19.); vec2 v=q*.92+.42*(vec2(vg(q*1.2),vg(q*1.2+9.))-.5)+.10*(vec2(vn(q*4.7),vn(q*4.7+9.))-.5); vec3 k=cel(v); float ed=(k.y-k.x)/.92,ck=sm(.085,.016,ed+.03*(e2-.5)); vec3 k2=cel(q*2.9+.3*(c-.5)+41.); float c2=sm(.09,.02,k2.y-k2.x);
  float pw=sm(.44,.66,fs(q*.46+13.)+.22*(c-.5)+.10*calm); vec2 t=vec2(h11(k.z*31.)-.5,h11(k.z*57.)-.5);
  vec3 s=mix(uP[3],uP[4],sat(.12+.80*c+.34*(k.z-.5)+.20*(e-.5))); s=mix(s,uP[5]*.72,sm(.55,.95,c+.25*(e2-.5))*.48); s*=1.-.34*c2*(1.-pw); s=mix(s,mix(uP[4],uP[10],sat(.10+.65*b+.28*(e-.5))),pw*.72); s=mix(s,s*vec3(1.30,.82,.74),sm(.52,.78,fs(q*.31+81.))*.55);
  vec3 gr=cel(q*8.3+.4*vec2(e2,c)),g2=cel(q*19.); float peb=sm(.50*gr.z,.20*gr.z,gr.x+.12*(e2-.5))*step(.70,gr.z),pe2=sm(.40,.10,g2.x)*step(.45,g2.z); s=mix(s,mix(uP[3],uP[5]*.8,gr.z*gr.z),peb*.62*(1.-.4*calm)); s*=1.-.30*sm(.60,.42,gr.x)*(1.-peb)*step(.70,gr.z); s=mix(s,uP[5]*.7,pe2*.22); s*=.70+.60*sm(.22,.80,fs(q*1.7+61.));
  g.h=.030*peb*(1.-.3*calm)+.006*pe2+.055*(k.z-.5)*(1.-.6*pw)*(1.-.7*calm)+dot(fract(v)-.5,t)*.045*(1.-pw)+.060*(b-.5)+.026*(c-.5)+.006*(e2-.5)+.0024*(e-.5)-.070*ck*(1.-.75*pw)-.010*c2*(1.-pw)+.010*pw;
  float li=sm(.34,.60,vg(q*.27+33.)+.12*(b-.5))*(1.-.80*pw)*(1.-.4*calm); g.e=sm(.050,.004,ed+.02*(e2-.5))*li*(.45+.8*vn(q*1.9+4.)); g.c=mix(s*(1.-.55*ck),uP[7]*.6,g.e*.4); g.g=.16; g.m=1.; g.i=0.; g.k=0.; g.w=0.;
  /* slag */ float sl=fs(q*.36+51.)+.10*(b-.5)-.16*calm,on=sm(.655,.675,sl+.02*(c-.5)); if(sl>.60){ float fl=vn(vec2(dot(q,vec2(.8,.6))*1.4+2.*b,dot(q,vec2(-.6,.8))*7.)); G o; o.h=g.h*.2+.030+.045*sm(.655,.75,sl)+.010*fl; o.c=mix(vec3(.010,.007,.018),temper(fract(fl*.8+b))*.20,.55); o.g=.96; o.m=0.; o.e=sm(.85,.97,vn(q*2.3+9.))*.0; o.i=0.; o.k=.35; o.w=0.; g.c*=1.-.4*sm(.60,.655,sl); lay(g,o,on); }
  return g; }
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),pa=1.-sm(.25,1.25,l.pd+.8*(b-.5)); G g=ash(q,.75*pa);
  /* bundles of the ship's nerves, torn out, lying in the ash */ { vec2 n=iso(q,.150,71.,.50); float on=sm(.46,.60,vg(q*.21+15.)); if(on>.4&&abs(n.x)<.5){ cable(g,q,n,-.115,.070,vec3(.030,.028,.040),0.,0.); cable(g,q,n,.105,.052,uP[11]*.9,0.,0.); cable(g,q,n,.0,.058,vec3(.055,.050,.070),step(.5,vn(q*.7+3.)),0.); } }
#if ARENA==1
  R r=slab(p+17.3,3.4); r.c-=17.3;
#else
  R r=slab(p,4.4);
#endif
  L lc=land(r.c); float k2=h11(r.k*37.),k3=h11(r.k*83.); float waste=sm(.47,.72,fs(r.c*.19+uK.x+15.)+.10*(k2-.5));
#if ARENA==1
  waste=.10; bool gone=k2<.07&&length(r.c)>4.&&length(r.c)<11.;
#else
  bool gone=k2<.05+.66*waste||lc.E<.05+.25*k3;
#endif
  /* a torn plate: its border eaten in long rags, bent up and blued where it tore */ float tornK=step(.30,k3)*(.25+.75*max(waste,sm(2.2,.6,lc.E))); float rag=(.44*vg(p*1.35+r.k*9.)+.20*vg(p*3.4+r.k*5.)+.05*vn(p*17.))*tornK; float d=r.d-rag; 
  if(!gone){ G o=panel(p,r,0.); float on=sm(.0,.010,d); vec2 ti=(vec2(h11(r.k*31.),h11(r.k*57.))-.5)*(.030+.075*waste); float cu=sm(.36,.0,d)*tornK; o.h+=.050+.018*(k2-.5)+dot(p-r.c,ti)+.150*cu*cu*(.3+.9*vg(p*1.1+r.k*3.))+.020*sm(.30,.80,vg(p*.75+r.k*7.))*tornK;
    float ht=sat(1.-d/.62)*tornK+.20*(b-.5); vec3 tc=temper(1.05-1.05*ht); o.c=mix(o.c,o.c*.35+tc*.50,sm(.10,.55,ht)*.80); o.c=mix(o.c,uP[2]*.8,sm(.030,.004,d)*.55*tornK); rust(o.c,o.g,o.k,p,.10*tornK*sm(.8,.2,d)-.13); 
    /* ash blown over it */ float du=sm(.56,.80,fs(p*.62+uK.x+30.)+.30*sm(.22,.0,d)*(1.-tornK)); o.c=mix(o.c,mix(uP[4],uP[10],.5+.4*vn(p*21.)),du*.62*(1.-pa*.5)); o.g=mix(o.g,.18,du*.8); o.k*=1.-du*.7; 
    /* in a few joints the ship is still awake */ float jl=step(.80,h11(r.k*13.))*(1.-tornK*.8)*sm(.024,.010,abs(r.d-.030)); o.e=max(o.e,jl*.85); o.w=step(.5,h11(r.k*19.)); 
    g.c*=1.-.50*sm(-.16,.0,d)*(1.-on); g.e*=1.-sm(-.10,.0,d)*(1.-on); if(on>0.){ if(on>.5||o.h>g.h){ lay(g,o,on); } } }
  return g; }
`, `
/* ---- the deck of the vaults: plates, treads, gratings one looks through, trenches with pipes in them; water stands on it ---- */
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),c=fb(q*2.9+1.),e=vn(q*47.); G g;
#if ARENA==2
  R r; { float d=length(p),R0=2.35,W=1.62,ri=floor((d-R0)/W),f=fract((d-R0)/W)*W,n=max(6.,floor(6.2832*(R0+(ri+.5)*W)/(2.0+.5*h11(ri*3.7)))),a=atan(p.y,p.x)/6.2832+.5+h11(ri*5.1)*.1,u=fract(a)*n,i=floor(u); float ac=(.5-abs(fract(u)-.5))*6.2832*d/n; r.d=min(ac,min(f,W-f)); r.k=h21(vec2(i+ri*7.,ri*3.+1.)); r.s=vec2(.5*6.2832*(R0+(ri+.5)*W)/n,W*.5); float am=(i+.5)/n-.5-h11(ri*5.1)*.1; r.c=(R0+(ri+.5)*W)*vec2(cos(am*6.2832),sin(am*6.2832)); gA=am*6.2832; }
  const float plain=1.;
#else
  R r=slab(p,3.3); const float plain=0.;
#endif
  L lc=land(r.c); float k2=h11(r.k*37.),k3=h11(r.k*83.),ms=min(r.s.x,r.s.y); G o=panel(plain>.5?own(p,r.c):p,r,plain); vec2 ti=(vec2(h11(r.k*31.),h11(r.k*57.))-.5)*.014; o.h+=.012*(k2-.5)+dot(p-r.c,ti);
  float on=sm(.006,.018,r.d); g.c=uP[3]*.45; g.h=-.040; g.g=.3; g.m=0.; g.e=0.; g.i=0.; g.k=.2; g.w=0.; 
  /* light in some joints */ g.e=step(.84,h11(r.k*13.))*.75*sm(.010,.004,r.d); lay(g,o,on);
#if ARENA==2
  g.h+=.004*tread(p)*step(.55,k2)*sm(.10,.14,r.d); g.c=mix(g.c,uP[2]*.6,.22*tread(p)*step(.55,k2)*sm(.10,.14,r.d));
#else
  /* the gratings */ bool gr=k2<.26&&ms>.48&&lc.E>.9; if(gr){ float di=r.d-.17,wh=step(.5,k3); vec2 gp=wh>.5?p:p.yx; if(di>-.02){ float m=grate(gp),in_=sm(-.02,.0,di); m=max(m,sm(.030,.010,di)); float h,gl,me; vec3 sc=steel(p*1.3,r.k,h,gl,me); g.i=in_*(1.-step(.5,m)); g.c=mix(uP[6],sc*1.05,m); g.h=mix(-.12,-.012+.010*m,m); g.k=mix(0.,.85,m); g.g=mix(.95,.62,m); g.e=0.; } }
  /* a trench with pipes */ { vec2 tq=p/7.3+uK.x*.13; float ax=0.; for(int j=0;j<2;j++){ vec2 pp=j==0?p:p.yx,tt=j==0?tq:tq.yx; float cN=floor(tt.x),x=(fract(tt.x)-.5)*7.3+1.6*(h11(cN*3.7+float(j)*9.)-.5); float seg=step(.52,h21(vec2(cN+float(j)*31.,floor(pp.y/5.+cN*.37)))),yy=fract(pp.y/5.+cN*.37)*5.; float en=min(yy,5.-yy)-.35; if(seg>.5&&abs(x)<.52&&en>-.02&&ax<.5&&l.E>1.0&&l.lv<-.4){ ax=1.; float w=min(.40-abs(x),en); float fr=sm(.0,.012,w); g.e*=1.-sm(-.12,-.02,w); if(w>-.10){ float hh_,gl,me; vec3 sc=steel(p*1.2,cN+3.,hh_,gl,me); if(w<0.){ g.c=mix(g.c,sc*1.1,.9); g.h=max(g.h,.016); g.i=0.; g.k=.8; g.g=.6; g.c=mix(g.c,uP[2]*.8,sm(.02,.0,abs(w+.006))*.5); } else { g.c=uP[3]*.5; g.h=-.15; g.g=.3; g.k=.2; g.i=0.; g.m=0.; for(int t=0;t<3;t++){ float c0=t==0?-.225:t==1?.02:.255,rr=t==1?.115:t==0?.095:.080,z=1.-(x-c0)*(x-c0)/(rr*rr); if(z<=0.)continue; float cz=sqrt(z),fl=sm(.055,.040,abs(fract(yy*.62+float(t)*.37)-.5)); vec3 pc=t==1?mix(uP[11],uP[12],sat(.25+.8*fb(vec2(x*9.,yy*2.))))*.9:t==0?mix(uP[0],uP[1],.8):mix(uP[6]*2.,uP[7],.55); g.c=pc*(.55+.5*cz)*(.85+.3*vn(vec2(x*23.,yy*5.))); g.h=-.125+rr*(1.+.30*fl)*cz; g.k=t==2?.2:.85; g.g=t==2?.92:.70; g.e=t==2?.42*sm(.4,.95,cz)*(1.-fl):0.; g.c=mix(g.c,mix(uP[1],uP[2],.3),fl*.7); }
        /* bridges of bars over it */ float bb=sm(.075,.060,abs(fract(yy/1.25)-.5)*1.25); if(bb>0.&&w>.0){ G z; z.c=sc*1.1; z.h=.004; z.g=.6; z.k=.85; z.m=0.; z.e=0.; z.i=0.; z.w=0.; lay(g,z,bb); } } } } } }
#endif
  { float ru=0.; rust(g.c,g.g,g.k,p,.13*sm(.10,.0,r.d)-.17); ru=0.; }
  /* water: it stands in the low places, dark and still, and shows the lamps */ float wt=fs(q*.34+44.)+.12*(b-.5)+.05*(c-.5),lv=(wt-.560)*.42; if(g.i<.5){ float k=sm(.0,.010,lv+.010-max(g.h,-.03)*.8); g.c*=1.-.34*sm(-.05,.0,lv)*(1.-k*.2); g.c=mix(g.c,g.c*vec3(.62,.80,.82),k); g.h=mix(g.h,max(g.h,lv*.18+.002),k); g.g=mix(g.g,.985,max(k,.55*sm(-.05,.0,lv))); g.m*=1.-k; g.k=mix(g.k,.30,k*.6); }
  /* drops */ { vec2 dq=q*5.3,di=floor(dq),df=fract(dq)-.5; float hh_=h21(di+7.); if(hh_>.80&&g.i<.5){ vec2 o_=(h22(di)-.5)*.5; float rr=.05+.14*h11(hh_*77.),z=1.-dot(df-o_,df-o_)/(rr*rr); if(z>0.){ g.h+=.016*sqrt(z)*rr*6.; g.g=.98; g.c*=.80; } } }
  return g; }
`, `
/* ---- where the engine bored in: trodden dirt with rocks in it, scree, clods; its plates and pipes half buried; here and there the ground has split and its heat shows ---- */
/* stone: grey-brown, layered; k its number, v where on it */
vec3 stone(vec2 p,vec2 v,float k,float f){ float a=h11(k*91.)*3.14,e=vn(p*47.),b=fb(p*5.+k*9.),st=vn(vec2(dot(p,vec2(cos(a),sin(a)))*13.+b*2.,k*7.+dot(p,vec2(-sin(a),cos(a)))*1.6)); vec3 c=mix(vec3(.030,.012,.015),vec3(.190,.078,.092),sat(.16+.42*k+.42*(b-.35)+.26*(st-.5)+.20*(e-.5))); c=mix(c,c*vec3(.92,1.25,1.22),step(.66,h11(k*37.))*.8); c*=.80+.42*h11(f*13.7+k*51.); c=mix(c,vec3(.15,.040,.030),sm(.62,.80,fb(p*3.1+k*3.+20.))*.55); return c; }
/* a rock broken along planes: 0 at its foot .. 1; f which of its faces. o where from its middle, b how far to its neighbour */
float faces(vec2 o,float b,float k,out float f){ float h=.92+dot(o,vec2(h11(k*13.)-.5,h11(k*29.)-.5))*.9; f=0.; for(int i=0;i<7;i++){ float a=(float(i)+.8*h11(k*17.+float(i)*3.1))/7.*6.28318,z=(.60+.62*h11(k*31.+float(i)*5.3))-dot(o,vec2(cos(a),sin(a)))*(1.15+2.1*h11(k*47.+float(i)*7.9)); if(z<h){ h=z; f=float(i)+1.; } } return min(h,b*4.2); }
G soil(vec2 q,float calm){ G g; float a=fs(q*.19+5.),b=fs(q*.66+9.),c=fb(q*2.7+1.),e=vn(q*53.),e2=vn(q*21.); vec2 w=q+.30*vec2(vn(q*2.3),vn(q*2.3+9.));
  /* the dirt: clods, grit, a dry crust that has cracked, damp in the hollows */
  vec4 cl=lump(w*3.1); float cd=sm(.02,.26,cl.x)*step(.30,cl.y)*(1.-.7*calm),dry=sm(.52,.70,fs(q*.34+13.)+.16*(c-.5)+.10*calm),wet=sm(.60,.76,fs(q*.30+71.)+.18*(b-.5)); vec3 k=cel(w*1.35+41.); float ck=sm(.075,.012,(k.y-k.x)/1.35+.02*(e2-.5))*dry;
  vec3 s=mix(uP[3],uP[4],sat(.10+.85*c+.30*(a-.4)+.26*(e-.5))); s=mix(s,uP[4]*1.25,cd*.34*(.5+cl.y)); s=mix(s,mix(uP[4],uP[10],sat(.15+.7*c+.3*(e-.5))),dry*.62); s=mix(s,s*vec3(1.22,.86,.74),sm(.55,.80,fs(q*.27+31.))*.45); s=mix(s,s*vec3(.58,.62,.82),sm(.48,.72,fs(q*.23+101.))*.75); s*=.66+.60*sm(.22,.80,fs(q*1.1+61.)); s*=1.-.62*ck;
  g.h=.070*(b-.5)+.030*(c-.5)+.034*cd*sm(.0,.3,cl.x)+.007*(e2-.5)+.0032*(e-.5)-.040*ck+dry*.012*(k.z-.5); g.g=.13;
  /* gravel, in drifts */ vec3 gr=cel(q*7.7+.4*vec2(e2,c)),g2=cel(q*17.); float yd=sm(.50,.68,fs(q*.50+91.)+.2*(c-.5)),pb=sm(.46*gr.z,.18*gr.z,gr.x+.10*(e2-.5))*step(mix(.93,.40,yd),gr.z),p2=sm(.42,.12,g2.x)*step(mix(.86,.46,yd),g2.z); s*=1.-.42*sm(.62,.44,gr.x)*(1.-pb)*step(mix(.93,.40,yd),gr.z); s=mix(s,mix(vec3(.034,.014,.017),vec3(.150,.066,.076),fract(gr.z*7.3)),pb*.85); s=mix(s,mix(uP[3],uP[5]*.8,fract(g2.z*9.1)),p2*.55*(1.-pb)); g.h+=.036*pb*(1.-.4*calm)+.009*p2;
  g.c=mix(s,s*.55,wet*.8); g.g=mix(g.g,.80,wet*(1.-pb)); g.m=1.; g.e=0.; g.i=0.; g.k=0.; g.w=0.;
  /* rocks: fists, then heads, then what no one moves; each sits in the dirt it was pressed into */
  for(int i=0;i<3;i++){ float fq=i==0?1.95:i==1?1.05:.52,ms=float(i); vec4 r=lump(w*mix(vec2(1.),vec2(1.),1.)*fq+ms*17.3+7.); float n=fs(q*(i==2?.23:.41)+ms*23.+3.)+.35*(r.y-.5),want=i==0?.56:i==1?.53:.56; want+=calm*(i==2?.5:i==1?.16:.05); if(n<want)continue; float f,z=faces(r.zw/.52,r.x,r.y+ms*.13,f); z-=.10+.10*(c-.5); float R=(i==0?.060:i==1?.120:.215)*(.7+.6*h11(r.y*77.))*(1.-.35*calm),x=1./fq;
    g.c*=1.-.55*sm(-.16,.02,z)*(1.-step(.0,z)); if(z>0.){ float bev=sm(.0,.10,z); vec3 sc=stone(q,r.zw,r.y,f); float eg=vn(q*9.+f*5.); G o; o.h=g.h*.35+R*(1.-exp(-z*3.1))*1.05+.010*(fb(q*7.)-.5)+.004*(e-.5)-.012*sm(.60,.80,vn(q*vec2(5.,11.)+r.y*30.)); o.c=mix(sc,s*.9,sm(.16,.0,z+.10*(c-.5))*.75); o.c=mix(o.c,mix(uP[4],uP[10],.6),sm(.55,.85,c+.3*dry)*.32*bev); o.c*=.82+.36*eg; o.g=.24+.40*wet; o.m=0.; o.e=0.; o.i=0.; o.k=0.; o.w=0.; lay(g,o,sm(.0,.035,z)); } }
  return g; }
/* split ground: a jagged cleft with the engine's heat at its bottom, its lips lifted. wi: half its width */
void cleft(inout G g,vec2 q,float f,float s,float v,float wi,float lit){ vec2 j=q+.16*(vec2(vn(q*2.9+s),vn(q*2.9+s+9.))-.5)+.05*(vec2(vn(q*9.+s),vn(q*9.+s+9.))-.5); float d=abs(iso(j,f,s,v).x),on=sm(.50,.60,vg(q*.24+s*1.7)),W=wi*on*(.45+.9*vn(q*1.7+s)); if(on<.02||d>W*4.+.2)return; g.h+=.034*on*sm(W*4.+.12,W,d)*step(W,d); g.c*=1.-.45*sm(W*2.6+.05,W,d); if(d<W){ float t=1.-d/W; g.c=mix(uP[6]*1.5,uP[7]*.7,t*t); g.h=mix(g.h-.03,-.16,sm(.0,.45,t)); g.e=lit*sm(.25,.95,t)*(.35+.9*vn(q*3.1))*on; g.g=.2; g.k=0.; g.i=0.; g.w=step(.62,vn(q*.9+4.)); g.m=0.; } }
/* a pipe that lies half in the ground; flanges */
void pipe_(inout G g,vec2 q,vec2 n,float r,vec3 c,float k){ float al=dot(q,vec2(-sin(n.y),cos(n.y))),fl=sm(.055,.040,abs(fract(al*.55+k)-.5)/.55),R=r*(1.+.30*fl),d=abs(n.x),bu=.35+.75*vn(q*1.1+k); if(d>R*2.2)return; g.c*=1.-.42*sm(R*2.2,R,d)*bu; if(d>R)return; float t=sqrt(1.-d*d/(R*R)),h=R*(1.25*t-.62)+R*.55*(bu-.7)*1.6; if(h<g.h-.01)return; float br=vn(vec2(al*3.,n.x*61.)); G o; o.c=c*(.55+.55*t)*(.8+.4*br); o.c=mix(o.c,mix(uP[1],uP[2],.2),fl*.6); o.h=h; o.g=.60; o.m=0.; o.e=0.; o.i=0.; o.k=.80; o.w=0.; rust(o.c,o.g,o.k,q,.06); lay(g,o,sm(.0,.02,h-g.h+.01)); }
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),c=fb(q*2.9+1.),pa=1.-sm(.25,1.25,l.pd+.8*(b-.5)); G g=soil(q,.75*pa);
  if(l.lv<-.3){ cleft(g,q,.170,71.,.50,.105*(1.-.5*pa),.95); cleft(g,q,.30,23.,.46,.050*(1.-.5*pa),.70); }
  /* what the engine laid in the ground before it: pipes, bundles of cable */ { float on=vg(q*.20+15.); vec2 n=iso(q,.140,57.,.52); if(on>.44&&abs(n.x)<.8){ pipe_(g,q,n,.120,mix(uP[0],uP[1],.75),3.); pipe_(g,q,n+vec2(.27,0.),.070,mix(uP[11],uP[12],.6),9.); } n=iso(q,.19,91.,.47); if(vg(q*.23+41.)>.50&&abs(n.x)<.5){ cable(g,q,n,-.075,.048,vec3(.030,.028,.032),0.,0.); cable(g,q,n,.040,.040,vec3(.055,.050,.052),step(.62,vn(q*.6+3.)),0.); } }
#if ARENA==3
  R r; { vec2 o=p-vec2(0.,-13.2); float d=length(o),R0=1.2,W=2.3,ri=floor((d-R0)/W),f=fract((d-R0)/W)*W,n=max(6.,floor(3.14159*(2.*R0+(2.*ri+1.)*W)/2.6+.5)),a=atan(o.y,o.x)/6.2832+.5+h11(ri*5.1)*.1,u=fract(a)*n,i=floor(u); float ac=(.5-abs(fract(u)-.5))*6.2832*d/n; r.d=min(ac,min(f,W-f)); r.k=h21(vec2(i+ri*7.,ri*3.+1.)); r.s=vec2(.5*6.2832*(R0+(ri+.5)*W)/n,W*.5); float am=(i+.5)/n-.5-h11(ri*5.1)*.1; r.c=vec2(0.,-13.2)+(R0+(ri+.5)*W)*vec2(cos(am*6.2832),sin(am*6.2832)); gA=am*6.2832; } const float plain=1.; float keep=.66;
#else
  R r=slab(p,3.0); const float plain=0.; float keep=.56;
#endif
  float k2=h11(r.k*37.),k3=h11(r.k*83.); L lc=land(r.c); float ov=fs(r.c*.24+uK.x+15.)+.22*(k2-.5); bool pl=ov<keep&&lc.E>.2;
  if(pl){ G o=panel(plain>.5?own(p,r.c):p,r,plain); float tn=step(.42,k3)*(1.-plain*.6)*(.35+.9*sm(keep-.22,keep,ov)),rag=(.40*vg(p*1.35+r.k*9.)+.18*vg(p*3.4+r.k*5.)+.05*vn(p*17.))*tn,d=r.d-rag; vec2 ti=(vec2(h11(r.k*31.),h11(r.k*57.))-.5)*(plain>.5?.04:.13); float cu=sm(.34,.0,d)*tn; o.h+=.052+.030*(k2-.5)+dot(p-r.c,ti)+.10*cu*cu*(.3+.9*vg(p*1.1+r.k*3.)); { vec3 c0=o.c; rust(o.c,o.g,o.k,p,-.09+.13*sm(.45,.0,d)); float rk=sat((o.c.r-o.c.b)*7.); o.c=mix(c0*vec3(.94,.95,1.04),o.c*vec3(.72,.55,.95),rk); } o.c=mix(o.c,uP[2]*.75,sm(.028,.004,d)*.5*tn);
    float jl=step(.84,h11(r.k*13.))*(1.-tn)*sm(.024,.010,abs(r.d-.030)); o.e=max(o.e,jl*.8);
    /* dirt washed over it from its low side, and blown thin over the rest */ float dn=fs(p*.80+uK.x+30.)+.36*sm(.30,.0,d)+.34*(c-.5)+.16*(vn(p*9.)-.5)+.10*(vn(p*31.)-.5)-.10*pa-plain*.10,du=sm(.66,.80,dn),dt=sm(.46,.70,dn)*.30; vec3 dc=mix(uP[3],mix(uP[4],uP[10],.35),sat(.15+.9*c+.35*(vn(p*53.)-.5)))*(.70+.6*vn(p*21.)); o.c=mix(o.c,dc,max(du*.92,dt)); o.g=mix(o.g,.14,du*.9+dt*.5); o.k*=1.-du*.9; o.h+=du*(.010+.022*(c-.3)+.006*(vn(p*27.)-.5)); o.e*=1.-du;
    float on=sm(.0,.014,d); g.c*=1.-.52*sm(-.17,.0,d)*(1.-on); g.e*=1.-sm(-.10,.0,d)*(1.-on); if(on>0.){ /* rocks and drifts higher than the plate stay on top of it */ float up=sm(-.012,.020,o.h+.020-g.h); g.i*=1.-step(.5,on*up); if(up>.0){ if(up<.98)o.c*=.72; lay(g,o,on*up); } } }
  return g; }
` ];
  /* what is laid into a floor (uMk): kind 1 a fan under its grating, 2 a landing disc, 3 an iris; 10 a charging dock, 11 a node's seat, 12 a belt's bed (x, from y, length), 13 the rams' rail (x, y), 14 the coil's floor, 15 a door's sill (x, y) */
  const MARKS = `
void ringd(vec2 v,out float r,out float a){ r=length(v); a=atan(v.x,-v.y)/6.28318; }
float tick(float a,float r,float n,float w){ return sm(w+.012,w-.004,abs(fract(a*n+.5)-.5)/n*6.28318*r); }
G flat0(vec2 p,float k){ G o; float h,gl,me; o.c=steel(p,k,h,gl,me); o.h=h; o.g=gl; o.k=me; o.m=0.; o.e=0.; o.i=0.; o.w=0.; return o; }
float dome(float d,float r){ return sqrt(max(0.,1.-d*d/(r*r))); }
void marks(vec2 p,inout G g,L l){
#if ARENA==0
  float px=uO.z; for(int i=0;i<16;i++){ vec4 k=uMk[i]; if(k.w<.5)break; vec2 v=p-k.xy; float r,a,S=k.z; ringd(v,r,a); float id=h11(k.x*3.1+k.y*7.7);
    if(k.w<3.5&&r<S+.06){ G o=flat0(p,id*9.+2.); float rim=sm(S,S-.02,r); 
      if(k.w<1.5){ /* a great fan: its blades stand still over the light */ float R1=S-.34; if(r>R1){ o.h+=.045-.02*sm(.05,.0,min(S-r,r-R1)); float f=(fract(a*18.+.5)-.5)/18.*6.28318*r,b=length(vec2(f,r-S+.17)); o.h+=.018*dome(b,.040); o.c*=1.-.45*sm(.07,.04,b)*step(.04,b); } else { float tw=a*7.+r*.42*1.1,bl=abs(fract(tw)-.5)*2.,bk=sm(.42,.36,bl-.10*r); o.h=mix(-.20,-.085+.07*(fract(tw)-.5),bk); o.c*=mix(1.,.82,bk); o.i=1.-step(.5,bk); o.g=mix(.95,.66,bk); o.k*=bk; float hub=sm(.40,.38,r); if(hub>0.){ o=flat0(p,3.); o.h=-.02+.06*dome(r,.40); o.k=.9; o.g=.7; float s=sm(.05,.03,abs(r-.24)); o.e=s*.8; } float sp=sm(.050,.036,abs(fract(a*4.+.5)-.5)/4.*6.28318*r); sp=max(sp,sm(.03,.02,abs(r-R1*.62))); if(sp>.5&&hub<.5){ o=flat0(p,5.); o.h=.0; o.k=.85; o.c*=.9; } } lay(g,o,rim); }
      else if(k.w<2.5){ /* a landing disc: rings, the makers' writing round it, lamps let in */ o.h+=.020+.010*step(r,S*.62); o.h-=.030*sm(.018,.006,abs(r-S*.62)); o.h-=.016*sm(.05,.0,S-r); lay(g,o,rim); float gy=glyph(vec2(a*floor(6.28318*S*.80/.25),(r-S*.80)/.25+.5),id*50.)*step(abs(r-S*.80),.125); paint(g,mix(uP[2],uP[10],.3),gy,p,.25); paint(g,AMB,ln(r-S*.93,.035,px)*step(.5,fract(a*24.)),p,.5); paint(g,uP[2]*.7,ln(r-S*.67,.014,px),p,.3); float f=(fract(a*8.+.5)-.5)/8.*6.28318*r,b=length(vec2(f,r-S*.50)); g.h-=.02*sm(.07,.05,b); g.e=max(g.e,sm(.052,.030,b)*.95); g.c=mix(g.c,uP[8]*.5,sm(.052,.030,b)); float t=tread(p)*step(r,S*.40); g.h+=.008*t; g.c=mix(g.c,uP[2]*.6,t*.3); }
      else { /* an iris of eight leaves, a little light between them */ o.h+=.034; if(r<S-.26){ float n=8.,tw=a*n-.55*sqrt(max(0.,r/S))*2.2,f=fract(tw),ed=min(f,1.-f)/n*6.28318*r; o=flat0(p*mat2(cos(floor(tw)),sin(floor(tw)),-sin(floor(tw)),cos(floor(tw))),floor(mod(tw,n))+id); o.h+=-.030+.045*f; o.e=sm(.020,.006,ed)*.9*sm(.10,.3,r); o.c=mix(o.c,uP[2]*.7,sm(.05,.015,ed)*.4); if(r<.13){ o.e=.9; o.h=-.05; } } else { float f=(fract(a*24.+.5)-.5)/24.*6.28318*r,b=length(vec2(f,r-S+.13)); o.h+=.016*dome(b,.034)-.02*sm(.04,.0,min(S-r,r-S+.26)); } lay(g,o,rim); } }
    else if(k.w>9.5&&k.w<11.5&&r<S+.1){ G o=flat0(p,id*9.+4.); float rim=sm(S,S-.02,r); o.h+=.030-.02*sm(.05,.0,S-r); lay(g,o,rim); if(k.w<10.5){ paint(g,haz(p*1.4)>.5?AMB:BLK,sm(.13,.115,abs(r-S+.17)),p,.35); g.h-=.050*sm(S*.62,S*.60,r); float cr=max(ln(r-S*.46,.045,px),ln(r-S*.25,.035,px))+tick(a,r,6.,.035)*step(r,S*.46)*step(S*.25,r); copper(g,sat(cr),p,.2); g.e=max(g.e,ln(r-S*.61,.018,px)*.9); g.w=mix(g.w,1.,step(S*.5,r)); } else { copper(g,max(ln(r-S*.78,.05,px),tick(a,r,3.,.06)*step(S*.35,r)*step(r,S*.78)),p,.2); g.h-=.04*sm(S*.36,S*.34,r); g.e=max(g.e,ln(r-S*.88,.014,px)*.5); } }
    else if(k.w>11.5&&k.w<12.5){ /* the bed of a belt: rollers under worn rubber */ float y=v.y,x=abs(v.x); if(y>-.04&&y<k.z+.04&&x<4.62){ float d=min(min(y,k.z-y),4.5-x); float on=sm(-.04,-.02,d); G o=flat0(p,2.); if(d>.0){ float rx=abs(fract(y*3.2)-.5)/3.2,cz=dome(rx,.150),sx=step(x,4.16); o.c=mix(o.c,vec3(.020,.020,.024)*(.8+.5*vn(p*vec2(9.,31.))),sx*.92); o.h=-.065+.030*cz*sx; o.k=mix(.85,.05,sx); o.g=mix(.6,.34,sx); float cx=v.x-floor(v.x/1.5+.5)*1.5,ch=sm(.075,.055,abs(fract((y-abs(cx)*.7)*.8)-.5)*1.25)*step(abs(cx),.42)*sx; o.c=mix(o.c,AMB*.8,ch*.62*sm(.3,.6,fb(p*3.))); if(sx<.5){ float b=length(vec2((fract(y*2.+.5)-.5)*.5,x-4.33)); o.h=-.02+.020*dome(b,.05); } } else o.h=.012; lay(g,o,on); } }
    else if(k.w>12.5&&k.w<13.5){ /* the rams' rail: two grooves across, stripes along them */ float y=abs(v.y),x=abs(v.x); if(y<.56&&x<4.55){ G o=flat0(p*vec2(.4,1.),7.); o.h+=.006; float gvv=sm(.055,.040,abs(y-.24)); o.h-=.050*gvv; o.c*=1.-.65*gvv; lay(g,o,sm(.52,.50,y)); paint(g,haz(p)>.5?AMB:BLK,sm(.075,.060,abs(y-.42)),p,.30); g.e=max(g.e*step(.5,y),sm(.020,.010,abs(y-.24))*.30); g.w=1.; } }
    else if(k.w>13.5&&k.w<14.5&&r<10.4){ /* the coil's floor: three rings of copper on glass feet, spokes between; dark ceramic under them */ float on=sm(10.2,10.1,r); vec3 kk=cel(vec2(a*floor(6.28318*r/1.1),r/1.1)); G o=flat0(p,floor(r/1.55)+floor(a*max(6.,floor(r*1.9)))*.13); float n=max(6.,floor(r*1.9)),f=min((.5-abs(fract(a*n)-.5))/n*6.28318*r,min(fract(r/1.55),1.-fract(r/1.55))*1.55); o.c=mix(o.c*.62,uP[0],.3); o.h-=.030*sm(.020,.006,f); o.c*=1.-.55*sm(.018,.006,f); o.g+=.12; o.h+=.0; lay(g,o,on); float m=0.; for(int j=0;j<3;j++){ float R0=j==0?3.:j==1?6.:9.4; m=max(m,sm(.105,.090,abs(r-R0))); float b=length(vec2((fract(a*R0*3.)-.5)/3.*6.28318,r-R0)); g.h+=.0*b; g.e=max(g.e,ln(abs(r-R0)-.15,.012,px)*.32); } m=max(m,tick(a,r,4.,.055)*step(1.6,r)*step(r,9.4)); copper(g,m*on,p,.15); g.h+=.012*m; float gy=glyph(vec2(a*floor(6.28318*7.7/.34),(r-7.7)/.34+.5),5.)*step(abs(r-7.7),.17); paint(g,mix(uP[2],uP[10],.3),gy,p,.2); paint(g,haz(p)>.5?AMB:BLK,sm(.14,.12,abs(r-1.75)),p,.3); }
    else if(k.w>14.5){ float y=abs(v.y),x=abs(v.x); if(y<.60&&x<4.6){ G o=flat0(p*vec2(.4,1.),9.); o.h+=.014-.055*sm(.14,.12,y); o.c*=1.-.6*sm(.14,.12,y); lay(g,o,sm(.56,.54,y)); paint(g,haz(p)>.5?AMB:BLK,sm(.12,.105,abs(y-.36)),p,.22); g.e=sm(.030,.015,y)*.5; g.w=1.; } }
  }
  /* live plates: dark ceramic in a striped frame, a net of copper let in */ if(l.lv>-.30){ float in_=sm(-.06,-.03,l.lv); if(in_>0.){ G o=flat0(p,11.); vec2 f=abs(fract(p*2.)-.5)*.5; float gd=min(.25-f.x,.25-f.y); o.c=mix(uP[0]*.55,uP[0]*.8,vn(p*9.)); o.k=.2; o.g=.70; o.h=-.012-.010*sm(.018,.006,gd); lay(g,o,in_); copper(g,max(sm(.026,.014,gd),sm(.075,.060,length(.25-f)))*sm(.10,.14,l.lv),p,.15); paint(g,haz(p)>.5?AMB:BLK,sm(-.05,-.03,l.lv)*sm(.13,.10,l.lv),p,.25); } }
#endif
}
`;
  const GROUND = `
void arena(vec2 p,inout G g,L l);
G ground(vec2 p){ L l=land(p); vec2 q=p+uK.x; float n1=fs(q*.95+31.),n2=vn(q*3.3+5.),n3=vn(q*11.),px=uO.z; G g=loam(p,l); marks(p,g,l);
  /* dust gathers and oil runs at the foot of what stands */ { float t=sm(1.0,.25,l.tr+.4*(n1-.5)); g.c*=1.-.26*t; }
#if ARENA==0
  float w=l.wd+.24*(n1-.5)+.05*(n2-.5);
  if(w>-1.){
#if SEC==2
    /* a wall here is the rock it bored through: blocks on blocks, scree at the foot; its machines stand in it */ { G s=soil(q*1.02+9.,.0); float up=sm(-.60,.58,w),hi=.50*(.70+.6*vg(q*.55+80.)); vec4 r0=lump(q*.80+3.+.12*vec2(n2,n3)),r1=lump(q*1.75+31.); float f0,f1,z0=faces(r0.zw/.60,r0.x,r0.y,f0),z1=faces(r1.zw/.60,r1.x,r1.y,f1); float bz=.17*sat(z0)*(.7+.6*r0.y)+.060*sat(z1); vec3 sc=mix(stone(q,r0.zw,r0.y,f0),stone(q,r1.zw,r1.y,f1),.35)*(.55+.60*sat(z0*1.6))*(.75+.35*sat(z1*2.)); s.c=mix(s.c,sc,sm(-.35,.05,w)*sm(.02,.12,z0)); s.g=.26; s.m*=1.-sm(-.35,.05,w); s.h=s.h*.5+hi*up*up*(3.-2.*up)+bz*sm(-.5,.1,w)-.02; if(w>-.72){ cleft(s,q,.22,171.,.50,.075,.85); over(g,s,.05); } }
#endif
    /* housings: great boxes of machinery, each still as high as it is; on the torn plain they lean and are ripped */
#if SEC!=1
    R r=slab(p+31.,2.5); float lean=.16;
#else
    R r=slab(p+31.,2.3); float lean=.0;
#endif
    vec2 rc=r.c-31.; float wd=mix(land(rc).wd,l.wd,.22),k2=h11(r.k*37.); r.c=rc; float up=sm(-.36,.60,wd+.26*(k2-.5))*(.30+.40*k2); if(wd+.22*(k2-.5)>-.30&&(SEC!=2||h11(r.k*5.3)>.56)){ G o=panel(p,r,0.); float j=r.d-(SEC!=1?.10*vg(p*2.1+r.k*5.):.0); o.h+=up-.06*sm(.06,.0,j)+dot(p-rc,vec2(k2-.5,h11(r.k*9.)-.5))*lean; o.c*=.80+.35*k2; o.c=mix(o.c,uP[2],sm(.06,.015,j)*sm(.0,.01,j)*.42); rust(o.c,o.g,o.k,p,SEC==2?.03:-.05);
#if SEC==1
      /* a strip of lamp round some of them */ o.e=max(o.e,sm(.022,.010,abs(r.d-.19))*step(.62,h11(r.k*29.)));
#else
      o.e=max(o.e,sm(.022,.010,abs(r.d-.19))*step(.74,h11(r.k*29.))*step(.35,vn(p*1.3))); o.w=1.;
#endif
      o.h*=1.; if(j<.0)o.h-=.10; over(g,o,.012); }
  }
#endif
  arena(p,g,l);
  if(uK.y>.5){ /* the edge over the drop */
#if SEC==0
    /* torn: sheets ripped in long angles, bent up; ash between them that crumbles away */ vec4 k=lump(q*vec2(1.15,1.4)+.40*(vec2(vg(q*1.2+3.),vg(q*1.2+17.))-.5)); float st=step(.5,1.-g.m); float E=l.E+.30+.26*(vg(q*.58+vec2(9.,50.))-.5)+mix(.30*(n1-.5)+.10*(n2-.5),.46*(k.y-.5)+.05*(n3-.5),max(st,.55)); if(E<=0.){ g.h=-9.; g.c=uP[0]; g.g=.3; g.m=0.; g.e=0.; g.i=0.; g.k=.6; g.w=0.; return g; }
    float cu=sm(.55,.0,E)*step(.42,k.y)*st; g.h+=.16*cu*cu; g.c=mix(g.c,g.c*.35+temper(.95-.95*sm(.60,.0,E)+.2*(n2-.5))*.48,sm(.70,.05,E)*.72*st); g.c=mix(g.c,uP[2]*.85,sm(.035,.0,E)*.6*st); g.h-=.05*(1.-st)*sm(.30,.0,E); g.e*=sm(.05,.2,E);
#elif SEC==1
    /* cut clean: a kerb with a stripe on it, a lamp let in along its foot; here and there a bay of it has gone */ R r=slab(p*vec2(1.,1.)+5.,1.9); float bay=step(.80,h11(r.k*7.)); float E=l.E+.30+.10*(vg(q*.40+vec2(9.,50.))-.5)-bay*(.10+.16*vn(q*2.7)); if(E<=0.){ g.h=-9.; g.c=uP[0]; g.g=.3; g.m=0.; g.e=0.; g.i=0.; g.k=.6; g.w=0.; return g; }
    if(E<.62&&bay<.5&&l.wd<-.2){ float on=sm(.36,.345,E); G o; float h,gl,me; o.c=steel(p,3.,h,gl,me); o.h=h+.085-.03*sm(.05,.0,min(E,.36-E)); o.g=gl; o.k=me; o.m=0.; o.e=0.; o.i=0.; o.w=0.; if(E>.355){ g.e=max(g.e*.0,sm(.030,.012,abs(E-.47))*.95); g.i=0.; g.w=0.; g.h=min(g.h,.0)-.02*sm(.05,.03,abs(E-.47)); } lay(g,o,on); paint(g,haz(p*1.1)>.5?AMB:BLK,on*sm(.05,.07,E)*sm(.31,.29,E),p,.20); } else if(bay>.5){ g.c=mix(g.c,uP[2]*.8,sm(.04,.0,E)*.5); }
#else
    /* broken off: blocks of rock and clods along the brink, plates that jut over it */ vec4 k=lump(q*vec2(1.0,1.15)+.34*(vec2(vg(q*1.2+3.),vg(q*1.2+17.))-.5)); float st=step(.5,1.-g.m)*step(.4,g.k),E=l.E+.32+.30*(vg(q*.58+vec2(9.,50.))-.5)+mix(.50*(k.y-.5)+.12*(n2-.5)+.05*(n3-.5),.20*(n1-.5)+.06*(n2-.5),st); if(E<=0.){ g.h=-9.; g.c=uP[3]; g.g=.2; g.m=1.; g.e=0.; g.i=0.; g.k=0.; g.w=0.; return g; }
    float f,z=faces(k.zw/.60,k.x,k.y,f),cv=sm(.95,.45,E)*(1.-st)*step(.34,k.y)*sm(.02,.09,z); if(cv>0.){ G o=g; o.c=stone(q,k.zw,k.y,f)*(.65+.5*sat(z)); o.h=g.h*.4+.150*(1.-exp(-z*2.6)); o.g=.24; o.m=0.; o.k=0.; o.e=0.; o.i=0.; lay(g,o,cv); } g.h-=.09*sm(.26,.0,E)*(1.-st); g.c=mix(g.c,uP[2]*.7,sm(.03,.0,E)*.5*st); g.e*=sm(.05,.2,E);
#endif
  }
  return g; }
void main(){ vec2 p=uO.xy+gl_FragCoord.xy*uO.z; G g=ground(p); o0=vec4(sqrt(clamp(g.c,0.,1.)),sat(g.m)); o1=vec4(g.h,g.g,g.e,sat(g.m)); o2=vec4(sat(g.i),sat(g.k),sat(g.w),0.); gl_FragDepth=clamp(.5-g.h*.4,.0001,.9999); }`;
  const LAND = nx => [`
L land(vec2 p){ vec2 u=(p-uX.xy)*uX.zw+.5/${nx}.; vec4 f=textureLod(uF,u,0.),h=textureLod(uH,u,0.); return L(-f.y,f.x,f.z,h.x,h.y,h.z,h.w); }
`, `
/* the Breach: a round of deck, 26 across */
L land(vec2 p){ return L(13.45-length(p),-3.,-3.,9.,9.,0.,0.); }
`, `
/* the Capacitor Hall: a round of 28 */
L land(vec2 p){ return L(14.35-length(p),-3.,-3.,9.,9.,0.,0.); }
`, `
/* the Core Chamber: an oval, and the gantry north of it */
L land(vec2 p){ vec2 R=vec2(17.2,12.2); float k=length(p/R),E=k<.05?12.:(1.-k)*k/length(p/(R*R)); vec2 b=abs(p-vec2(0.,-13.4))-vec2(2.45,2.4); E=max(E,-(length(max(b,0.))+min(max(b.x,b.y),0.))); return L(E+.10,-3.,-3.,9.,9.,0.,0.); }
`];
  const ARENAS = ['\nvoid arena(vec2 p,inout G g,L l){}\n', `
/* the Breach: the deck of a hold; four sockets for the charge cells; in the middle the wound where it struck */
void arena(vec2 p,inout G g,L l){ float px=uO.z,n1=fs(p*.8+9.),n2=vn(p*3.1),r=length(p),a=atan(p.y,p.x);
  /* the wound: the deck burst from under: rags bent up round a hole one can walk on (glass has filled it) */ { float R0=1.55+.75*vg(vec2(cos(a),sin(a))*1.6+3.)+.30*vn(vec2(a*5.,3.)); float d=r-R0; if(d<.9){ float cu=sm(.75,.0,d)*step(0.,d); g.c=mix(g.c,g.c*.35+temper(1.-1.0*sm(.95,.0,d))*.50,sm(.9,.1,d)*.8); if(d<0.){ float fl=vn(vec2(a*3.,r*4.)+n1); g.c=mix(vec3(.010,.006,.020),temper(fract(fl+r*.3))*.16,.5); g.g=.97; g.k=.3; g.m=0.; g.h=-.05+.03*fl; g.i=step(.45,vg(p*1.1+7.)+.1*(n2-.5)); g.e=net(p,1.1,.030,5.)*.8*(1.-g.i); g.w=0.; } else { g.h+=.10*cu*cu; g.c=mix(g.c,uP[2]*.8,sm(.04,.0,d)*.6); } } }
  /* long scars: something has been dragged here, many times */ for(int i=0;i<4;i++){ float fi=float(i); vec2 o=vec2(cos(fi*1.9+.7),sin(fi*1.9+.7))*5.2; vec2 v=p-o; float an=fi*2.3+.4; v=mat2(cos(an),sin(an),-sin(an),cos(an))*v; v.y+=.10*v.x*v.x*.25; float s=0.; for(int j=0;j<3;j++)s=max(s,sm(.060,.015,abs(v.y-(float(j)-1.)*.30-.05*vn(vec2(v.x*3.,float(j)))))); s*=sm(2.4,1.7,abs(v.x)); g.h-=.022*s; g.c=mix(g.c,uP[2]*.75,s*.50); g.k=mix(g.k,.9,s*.6); }
  for(int i=0;i<4;i++){ vec2 o=i==0?vec2(-6.5,-1.4):i==1?vec2(6.5,-1.4):i==2?vec2(-4.7,5.1):vec2(4.7,5.1),v=p-o; float d,b; ringd(v,d,b); if(d<1.45){ G z=flat0(p,float(i)+3.); z.h=.035-.02*sm(.05,.0,1.35-d); if(d<.78){ z.h=-.045; z.c*=.6; } lay(g,z,sm(1.36,1.33,d)); paint(g,haz(v*1.3)>.5?AMB:BLK,sm(.13,.115,abs(d-.98)),p,.18); float f=(fract(b*12.+.5)-.5)/12.*6.28318*d,q=length(vec2(f,d-1.22)); g.h+=.02*dome(q,.045); copper(g,max(ln(d-.60,.05,px),tick(b,d,4.,.05)*step(d,.60)*step(.2,d)),p,.2); g.e=max(g.e,ln(d-.76,.020,px)*.95); g.w=0.; } }
  /* round the rim: a ring of the makers' writing, half gone */ float gy=glyph(vec2(a/6.28318*170.,(r-11.6)/.42+.5),5.)*step(abs(r-11.6),.21)*step(.5,g.k); paint(g,mix(uP[2],uP[10],.35),gy,p,.45); }
`, `
/* the Capacitor Hall: four channels of coolant like a hash sign, a bus rail of copper round it on glass feet, the pylons' seats */
void arena(vec2 p,inout G g,L l){ float px=uO.z,r=length(p),a=atan(p.y,p.x)/6.28318,n1=fs(p*.8+9.),n2=vn(p*3.1); vec2 ap=abs(p); float dx=abs(ap.x-4.5),dy=abs(ap.y-4.5),d=min(dx,dy)-1.0; /* under 0: coolant */
  /* the hall's middle */ if(r<2.4){ G o=flat0(p,2.); o.h+=.03-.02*sm(.05,.0,2.35-r); lay(g,o,sm(2.36,2.33,r)); float aa=atan(p.x,-p.y)/6.28318; copper(g,max(ln(r-2.05,.06,px),max(ln(r-1.0,.04,px),tick(aa,r,8.,.045)*step(1.,r)*step(r,2.05))),p,.15); float gy=glyph(vec2(aa*30.,(r-1.55)/.36+.5),9.)*step(abs(r-1.55),.18); g.e=max(g.e,gy*.55); g.w=0.; g.h-=.012*gy; }
  if(d<.55&&r<14.3){ if(d<0.){ float ed=sm(.0,-.05,d); g.i=1.; g.h=mix(.02,-.13,ed)+.004*vn(p*3.); g.c=uP[7]; g.g=.985; g.k=0.; g.m=0.; g.w=0.; g.e=.16+.22*sm(.0,-.9,d)+.25*pow(1.-abs(2.*vn(p*1.3+vec2(0.,3.))-1.),6.); if(d>-.07){ g.i=0.; g.e=.9; } } else { G o=flat0(p*vec2(.5,1.),4.); o.h+=.055-.03*sm(.05,.0,min(d,.44-d)); lay(g,o,sm(.45,.43,d)); paint(g,haz(p)>.5?AMB:BLK,sm(.10,.08,abs(d-.22)),p,.15); } }
  /* the bus rail */ { float dr=abs(r-9.5); if(dr<.46){ if(d<.45){ /* it goes over the coolant on a bridge */ G o=flat0(p,6.); o.h=.07; lay(g,o,sm(.46,.44,dr)); } g.c*=1.-.35*sm(.46,.25,dr); float cz=dome(dr,.19); if(cz>0.){ G o; float w=fb(p*5.); o.c=mix(uP[11],uP[12],sat(.35+.7*w)); o.h=.075+.13*cz; o.g=.80; o.k=.95; o.m=0.; o.e=0.; o.i=0.; o.w=0.; lay(g,o,1.); } float n=52.,u=abs(fract(a*n)-.5)/n*6.28318*r; if(u<.085&&dr<.34){ G o; o.c=vec3(.62,.70,.70)*(.7+.4*cz); o.h=.09+.16*dome(dr,.34); o.g=.93; o.k=0.; o.m=0.; o.e=0.; o.i=0.; o.w=0.; lay(g,o,sm(.085,.07,u)); } } }
  /* the pylons' seats */ for(int i=0;i<4;i++){ vec2 o=9.5*.70711*vec2(i==1||i==2?-1.:1.,i<2?1.:-1.),v=p-o; float dd,b; ringd(v,dd,b); if(dd<1.75){ G z=flat0(p,float(i)+3.); z.h=.10+.05*step(dd,1.15)-.03*sm(.05,.0,min(1.7-dd,abs(dd-1.15))); lay(g,z,sm(1.71,1.68,dd)); paint(g,haz(v*1.1)>.5?AMB:BLK,sm(.17,.155,abs(dd-1.42)),p,.12); g.e=max(g.e*.0,ln(dd-1.16,.020,px)*.95); g.w=0.; } }
  /* a kerb round it all */ { float k=l.E; if(k<.95){ G o=flat0(p,8.); o.h=.12-.05*sm(.06,.0,min(k,.95-k)); lay(g,o,sm(.95,.93,k)*sm(.0,.01,k)); float gy=glyph(vec2(a*250.,(k-.48)/.32+.5),3.)*step(abs(k-.48),.16); g.e=max(g.e*.0,gy*.35+sm(.020,.010,abs(k-.86))*.9); g.w=0.; } } }
`, `
/* the Core Chamber: plates in rings round the heart (loam), conduits over them from its foot, five gratings that stand a hand higher, the capacitors' seats, drains, three ports, the gantry */
float seg_(vec2 p,vec2 a,vec2 b,out float t){ vec2 d=b-a; t=clamp(dot(p-a,d)/dot(d,d),0.,1.); return length(p-a-d*t); }
void arena(vec2 p,inout G g,L l){ float px=uO.z,n1=fs(p*.8+9.),n2=vn(p*3.1),n3=vn(p*11.);
  /* the great conduits: from the heart's foot to the four capacitors, thick as a man, armoured, light in their backs */ for(int i=0;i<4;i++){ vec2 e=i==0?vec2(-14.9,-4.6):i==1?vec2(14.9,-4.6):i==2?vec2(-11.2,7.7):vec2(11.2,7.7); vec2 s=vec2(sign(e.x)*1.6,-11.2),m=(s+e)*.5+vec2(sign(e.x)*(i<2?1.2:2.6),i<2?1.8:-1.6); float bd=9.,bt=0.; for(int j=0;j<8;j++){ float u0=float(j)/8.,u1=float(j+1)/8.,t; vec2 A0=mix(mix(s,m,u0),mix(m,e,u0),u0),B0=mix(mix(s,m,u1),mix(m,e,u1),u1); float d=seg_(p,A0,B0,t); if(d<bd){ bd=d; bt=(float(j)+t)/8.; } } float al=bt*13.,R0=.30+.05*sin(al*3.)+.05*n1; if(bd<R0*2.4){ g.c*=1.-.5*sm(R0*2.4,R0,bd); g.e*=sm(R0*.9,R0*1.8,bd); if(bd<R0){ float z=dome(bd,R0),rb=abs(fract(al*2.1)-.5)*2.,co=sm(.88,.92,fract(al*.36)); G o; o.c=mix(vec3(.018,.017,.021),vec3(.085,.078,.088),z*(.6+.5*vn(vec2(al*3.,bd*20.)))); o.c=mix(o.c,mix(uP[0],uP[1],.7),co); o.h=g.h*.3+R0*1.05*z-.02*sm(.4,.1,rb)*(1.-co)+.03*co; o.g=.55; o.m=0.; o.k=mix(.25,.85,co); o.i=0.; o.e=(sm(.10,.03,bd)*(.35+.65*sm(.3,.7,vn(vec2(al*1.7,3.))))+0.)*(1.-co); o.w=0.; lay(g,o,1.); } } }
  /* the capacitors' seats */ for(int i=0;i<4;i++){ vec2 o=i==0?vec2(-14.9,-4.6):i==1?vec2(14.9,-4.6):i==2?vec2(-11.2,7.7):vec2(11.2,7.7),v=p-o; float d,b; ringd(v*vec2(1.,1.2),d,b); if(d<1.4){ G z=flat0(p,float(i)+3.); z.h=.11-.03*sm(.05,.0,1.32-d); lay(g,z,sm(1.33,1.30,d)); paint(g,haz(v*1.2)>.5?AMB:BLK,sm(.13,.115,abs(d-1.10)),p,.2); g.e=max(g.e*.0,ln(d-.88,.022,px)*.95); g.w=0.; } }
  /* the ports the swarm goes home to */ for(int i=0;i<3;i++){ vec2 o=i==0?vec2(-6.3,-11.):i==1?vec2(0.,-13.6):vec2(6.3,-11.),v=p-o; float d,b; ringd(v*vec2(1.,1.3),d,b); if(d<1.15){ G z=flat0(p,float(i)+9.); z.h=.06; if(d<.72){ float tw=fract(b*6.-d*.5); z.h=-.02+.03*tw; z.e=sm(.05,.02,min(tw,1.-tw)*d)*.8; } lay(g,z,sm(1.06,1.03,d)); g.w=1.; g.e=max(g.e,ln(d-.86,.02,px)*.8); } }
  /* the drains */ for(int i=0;i<10;i++){ float a=float(i)/10.*6.28318+.31; vec2 o=vec2(cos(a)*16.1,sin(a)*11.2); if(o.y<-9.&&abs(o.x)<9.)continue; vec2 v=p-o; float d=length(v*vec2(1.,1.7)); if(d<.95){ G z=flat0(p,float(i)+2.); z.h=.03; float in_=sm(.72,.70,d); float m=sm(.045,.030,abs(fract(v.x*4.5)-.5)/4.5); z.i=in_*(1.-step(.5,m)); if(in_>.5){ z.h=mix(-.12,.0,m); z.g=.9; z.k*=m; } lay(g,z,sm(.90,.87,d)); } }
  /* the five gratings */ for(int i=0;i<5;i++){ vec2 o=i==0?vec2(-8.8,-3.4):i==1?vec2(8.8,-3.4):i==2?vec2(-4.8,6.2):i==3?vec2(4.8,6.2):vec2(0.,.4),v=p-o,b=vec2(1.75,1.30)-abs(v); float d=min(b.x,b.y); if(d>-.35){ g.c*=1.-.5*sm(-.35,.0,d)*step(d,0.); if(d>0.){ G z=flat0(p,float(i)+3.); z.h=.26-.03*sm(.05,.0,d); if(d<.30){ float f=rivet(v,vec2(1.75,1.30),.07,.45); z.h+=.015*dome(f,.030); lay(g,z,1.); paint(g,haz(p*1.2)>.5?AMB:BLK,sm(.13,.15,d)*sm(.29,.27,d),p,.12); } else { float m=grate(v); m=max(m,sm(.36,.33,d)); z.c*=1.1; z.i=1.-step(.5,m); z.h=mix(.10,.245,m); z.k*=m; z.g=mix(.95,.64,m); z.c=mix(uP[6],z.c,m); lay(g,z,1.); } g.w=0.; } } }
  /* the gantry */ { vec2 b=vec2(2.4,2.25)-abs(p-vec2(0.,-13.35)); float d=min(b.x,b.y); if(d>0.&&length((p-vec2(0.,-13.6))*vec2(1.,1.3))>1.08){ G z=flat0(p*vec2(1.,.6),12.); float in_=step(.26,b.x); float m=grate(p.yx*vec2(1.,1.)); if(in_>.5){ z.h=mix(-.08,.05,m); z.i=1.-step(.5,m); z.k*=m; z.g=mix(.95,.64,m); z.c=mix(uP[6],z.c,m); } else z.h=.12-.03*sm(.05,.0,min(b.x,.26-b.x)); lay(g,z,1.); } }
  /* the rim: a hoop of steel, in places buried */ { float k=length(p/vec2(17.2,12.2)),E=(1.-k)*k/max(1e-3,length(p/(vec2(17.2,12.2)*vec2(17.2,12.2)))); if(E>.05&&E<.75&&(p.y>-10.9||abs(p.x)>2.6)){ float gone=sm(.52,.60,vg(p*.55+3.)); G z=flat0(p,9.); z.h=.13-.05*sm(.06,.0,min(E-.05,.70-E)); float f=length(vec2((fract(atan(p.y/12.2,p.x/17.2)*14.)-.5)*1.05,E-.38)); z.h+=.02*dome(f,.06); rust(z.c,z.g,z.k,p,-.02); lay(g,z,sm(.70,.68,E)*sm(.05,.07,E)*(1.-step(.5,gone))); } } }
`];

  /* ======================= 2. the small things in the relief ======================= */
  const IVS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in float aM; layout(location=5) in vec4 aX; layout(location=7) in vec4 i0; layout(location=8) in vec4 i1; layout(location=9) in vec4 i2;
uniform vec4 uO,uV; /* 1 / the relief's size, the layer */ out vec3 vP; out vec2 vU; out vec4 vC,vX; flat out vec4 vI; flat out float vM; out float vZ; out vec3 vN;
void main(){ vec3 P=aP*i0.w; vec2 q=vec2(P.x*i1.x-P.y*i1.y,P.x*i1.y+P.y*i1.x); bool lies=aM>6.5; float z=(P.z+dot(q,i1.zw))*(lies?1.:.695)+i0.z; if(!lies)q.y*=.72; vZ=z; vN=vec3(aN.x*i1.x-aN.y*i1.y,aN.x*i1.y+aN.y*i1.x,aN.z); vP=aP; vU=aU; vC=aC; vX=aX; vI=i2; vM=aM; vec2 w=(q+i0.xy-uO.xy)/uO.z; gl_Position=vec4(w*uV.xy*2.-1.,-z*.8,1.); }`;
  const IFS = `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; in vec3 vP; in vec2 vU; in vec4 vC,vX; flat in vec4 vI; flat in float vM; in float vZ; in vec3 vN; uniform vec3 uP[14]; uniform vec4 uV;
`, IMAIN = `
void main(){ int m=int(vM+.5); float s=vI.w*61.; vec3 c=pow(vC.rgb,vec3(2.2))*vI.rgb; float h=vZ,g=.2,mo=0.,e=0.,mt=0.,hu=0.; float a=fb(vP.xy*4.+s),b=vn(vP.xy*31.+s);
  if(uV.z>2.5){ if(vN.z<.0)discard; vec3 n=normalize(vN); float l=.30+.70*sat(dot(n,normalize(vec3(-.6,-.45,.66)))); l*=.62+.5*a; o0=vec4(0.); o1=vec4(0.); o2=vec4(0.,0.,0.,sat(.14+.86*l*vI.r)); return; }
  if(m==0){ /* scrap steel */ c=mix(uP[0],uP[1],sat(.25+.9*a+.25*(b-.5)))*vI.rgb; float ru=sm(.52,.70,a+.15*b); c=mix(c,vec3(.17,.055,.020),ru*.6); c=mix(c,uP[2]*.8,vX.x>.85?.4:0.); mt=.85*(1.-ru); g=mix(.62,.2,ru); }
  else if(m==1){ /* a splinter of slag */ c=vec3(.012,.008,.022)+uP[7]*.10*a; g=.96; mt=.3; }
  else if(m==2){ /* cinder */ c*=.55+.80*a+.25*(b-.5); g=.18; }
  else if(m==3){ /* copper */ c=mix(uP[11],uP[12],sat(.25+.9*a)); c=mix(c,vec3(.05,.24,.20),sm(.55,.75,a+.2*b)*.6); mt=.9; g=.66; }
  else if(m==4){ /* bone */ c=mix(vec3(.20,.13,.12),vec3(.62,.50,.44),sat(.2+.9*a)); g=.45; }
  else if(m==5){ /* flesh */ c=mix(uP[3],uP[5],sat(.1+.8*a+.3*vN.z)); g=.88; mo=.6; }
  else if(m==6){ /* what still glows */ c=uP[9]; e=.95; g=.5; }
  else if(m==10){ c=uP[13]; e=.9; hu=1.; g=.5; }
  else if(m==11){ /* rubber */ c=vec3(.022,.021,.027)*(.7+.7*a); g=.42; }
  if(uV.z>1.5){ /* a dent */ vec2 u=vU; float d=0.,ri=0.; if(m==7){ float w=mix(.44,.60,sm(-.5,.5,u.y))*(1.-.24*sm(.15,-.15,u.y)*sm(-.6,-.2,u.y)); float k=length(vec2(u.x/w,(u.y+.02)/.92)); d=sm(1.,.84,k)*(.8+.2*step(.5,fract(u.y*4.5))); ri=sm(1.38,1.05,k)*(1.-d); }
      else if(m==8){ /* the foot of a machine: two plates and a spur, square and deep */ vec2 q=abs(u); float k=max(q.x/.62,abs(u.y-.12)/.70); d=sm(1.,.94,k)*step(.05,q.x); d=max(d,sm(1.,.9,max(q.x/.22,abs(u.y+.86)/.16))); ri=sm(1.32,1.02,k)*(1.-d); d*=.75+.25*step(.3,fract(u.y*3.)); }
      else { for(int i=0;i<3;i++){ float t=(float(i)-1.)*.62; vec2 v=vec2(u.x*cos(t)-u.y*sin(t),u.x*sin(t)+u.y*cos(t)); d=max(d,sm(1.,.4,length((v-vec2(0.,.42))/vec2(.10,.44)))); } }
    float n=.82+.36*b; o0=vec4(0.); o1=vec4((-d*vX.y*.062+ri*.019)*n,0.,0.,0.); o2=vec4(0.,0.,0.,0.); return; }
  if(vN.z<.02||h<.004+.010*b)discard; o0=vec4(sqrt(clamp(c,0.,1.)),1.); o1=vec4(h,g,e,1.); o2=vec4(0.,mt,hu,1.); }`;

  /* ======================= 3. as the eye sees it ======================= */
  const VIEW = (sec, arena) => `#version 300 es
precision highp float; precision highp int;
#define SEC ${sec}
#define ARENA ${arena}
out vec4 oC; uniform sampler2D u0,u1,u2; uniform vec4 uO; /* corner (tiles), 1 / px, canvas height */ uniform vec4 uR; /* the relief's corner, 1 / its side in tiles */ uniform vec4 uZ; /* the highest point, a pixel of the relief (tiles), seed, void */
uniform vec3 uL,uKey,uSky,uGnd,uRim,uP[14]; uniform vec4 uGl[16]; uniform float uGn,uAm;
#define DEEP .74
`, VMAIN = `
vec2 UV(vec2 p){return (p-uR.xy)*uR.zw;}
float H(vec2 p){return textureLod(u1,UV(p),0.).x;}
vec3 hueOf(float w){ return mix(uP[9],uP[13],w); }
/* the light a point gives */ vec3 emi(vec2 p,out float ht){ vec2 u=UV(p); vec4 b=textureLod(u1,u,0.); ht=b.x; if(b.z<.02||b.x<-2.)return vec3(0.); return hueOf(textureLod(u2,u,0.).z)*b.z; }
float pool(vec2 p){ vec2 q=mat2(.80,.60,-.60,.80)*(p+uZ.z); q+=1.4*vec2(vg(q*.31),vg(q*.31+9.)); return mix(.66,1.20,sm(.30,.70,fs(q*vec2(.12,.22)+vec2(4.,11.)))); }
/* what hangs over the land, as polished things see it: long lamps in rows, cloud with light in it */
vec3 env(vec2 q){ vec2 w=q+.35*vec2(vg(q*.21+3.),vg(q*.21+17.));
#if SEC==0
  float c=sm(.40,.80,fs(q*.16+40.)); vec3 k=mix(vec3(.030,.034,.070),uP[7]*.9+vec3(.05,.02,.10),c)+uP[9]*.30*pow(sat(1.-abs(2.*vn(w*vec2(.42,.9))-1.)),7.); float s=sm(.10,.02,abs(fract((w.x*.45+w.y)*.21)-.5)); return k+vec3(.62,.72,1.)*.55*s*(.4+.6*vn(w*.8));
#elif SEC==1
  float a=abs(fract(w.y*.34+.06*w.x)-.5),s=sm(.085,.045,a)*sm(.05,.12,abs(fract(w.x*.16+floor(w.y*.34+.06*w.x)*.37)-.5)); return vec3(.022,.046,.054)+vec3(.70,1.,.96)*.46*s*(.55+.45*vn(w*vec2(3.,.7)))+uP[9]*.11*sm(.26,.06,a);
#else
  float c=sm(.45,.80,fs(q*.22+40.)); return vec3(.060,.034,.046)+mix(uP[13],uP[9],vn(w*.6))*.30*c*c+vec3(1.,.80,.72)*.42*sm(.09,.03,abs(fract((w.x*.6+w.y)*.26)-.5))*vn(w*.9+4.);
#endif
}
/* what one sees through a grating, or a skin, under p */
vec4 lump_(vec2 p){ vec2 i=floor(p),f=fract(p),lo=vec2(0.); float a=9.,b=9.,k=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.76+.12,r=g+o-f; float d=length(r); if(d<a){b=a;a=d;k=h21(i+g+.5);lo=-r;}else if(d<b)b=d; } return vec4((b-a)*.62,k,lo); }
vec3 under_(vec2 p){ 
#if SEC==0
  /* the void: the ship's own ribs, and past them a storm that has no sound */ vec2 a=p+vec2(0.,-.18)+uZ.z,b=p+vec2(0.,-.62)+uZ.z; float n=fs(b*.55),f=pow(1.-abs(2.*vn(b*1.5+.9*vec2(vn(b*2.3),vn(b*2.3+7.)))-1.),9.),f2=pow(1.-abs(2.*vn(b*3.4+vec2(9.,3.)+.8*n)-1.),10.); vec3 c=mix(uP[6],uP[7],sm(.25,.85,n))+uP[8]*(f*.85+f2*.30*n)+uP[9]*.20*n*n; vec2 g=abs(fract(a/vec2(.92,.74))-.5)*vec2(.92,.74); float r=max(sm(.39,.41,g.x),sm(.31,.33,g.y)); return mix(c,uP[0]*.18+uP[7]*.10,r*.92);
#elif SEC==1
  /* pipes side by side, lamps between; far below the coolant, moving light in it */ vec2 a=p+vec2(0.,-.24),b=p+vec2(0.,-.80)+uZ.z; vec2 w=b+.22*vec2(vn(b*2.1),vn(b*2.1+9.)); vec3 k=cel(w*1.9),k2=cel(w*3.7+7.); float ca=pow(1.-sm(.0,.16,k.y-k.x),2.)+.5*pow(1.-sm(.0,.14,k2.y-k2.x),2.),n=fs(b*.5); vec3 c=mix(uP[7]*.35,uP[7]*2.0,sm(.15,.80,n))+uP[8]*ca*.95*(.35+n)+uP[9]*.40*n;
  float y=a.y/.46,i=floor(y),h=h11(i*3.7+uZ.z); float R=.13+.07*h,x=(fract(y)-.5)*.46,z=1.-x*x/(R*R); if(h>.46&&z>0.){ float cz=sqrt(z),fl=sm(.05,.03,abs(fract(a.x*.7+h*5.)-.5)); vec3 pc=h>.8?mix(uP[11],uP[12],.55):mix(uP[0],uP[1],.55+.3*h); c=pc*(.16+.80*pow(cz,2.)*sat(.6-x*3.)+.18*fl)+uP[9]*.20*sm(.0,.5,x/R)*cz+uP[8]*.20*sm(.92,1.,cz)*sm(.2,-.4,x/R); } return c;
#else
  /* behind the skin: a net of vessels, dark against what glows there */ vec2 a=p+vec2(0.,-.10)+uZ.z,b=p+vec2(0.,-.42)+uZ.z; float n=fs(b*.9+3.); vec2 v=a*1.6+.5*vec2(vn(a*2.),vn(a*2.+9.)); vec3 k=cel(v),k2=cel(v*2.3+5.); float ve=sm(.12,.02,k.y-k.x)+.55*sm(.10,.02,k2.y-k2.x); vec3 c=mix(uP[7]*.55,mix(uP[9],uP[8],.4)*1.05,pow(sm(.30,.85,n),1.5)); return c*mix(1.,.26,sat(ve))+uP[4]*.10;
#endif
}
/* the ship cut through: from its deck down. al along the cut, y below the deck; em the light, mt metal */
vec3 cutc(float al,float y,out float em,out float mt,out float hu){ em=0.; mt=.7; hu=0.;
#if SEC==2
  /* the earth broken through: dirt with stones in it, then rock in beds, blocks; the ends of pipes and ribs of steel, a seam of heat */ float w=.05*(vn(vec2(al*2.1,y*2.))-.5),y1=y+w*2.4; vec4 k=lump_(vec2(al*2.3,y1*3.3)+7.); float b=vn(vec2(al*7.,y*9.)),e=vn(vec2(al*37.,y*41.)); mt=0.; vec3 d=mix(uP[3],uP[4],sat(.10+.8*b+.3*(e-.5))); vec3 pb=cel(vec2(al,y)*9.); d=mix(d,vec3(.19,.085,.090)*(.5+pb.z),sm(.34,.14,pb.x)*step(.55,pb.z)); float bd=vn(vec2(al*.8,y1*13.)); vec3 r=mix(vec3(.026,.010,.012),vec3(.160,.064,.072),sat(.12+.45*k.y+.35*(bd-.4)+.25*(b-.5)+.18*(e-.5)))*(.42+.62*sm(.0,.16,k.x))*(1.+.35*sm(.12,-.3,k.w)); vec3 c=mix(d,r,sm(.10,.16,y1)); em=sm(.045,.0,k.x)*sm(.50,.66,vn(vec2(al*.55,y*1.1)+31.))*sm(.12,.22,y)*.85; 
  float rx=abs(fract(al*.43+.2)-.5)/.43,ri=floor(al*.43+.7); if(rx<.07&&h11(ri*3.3)>.45){ float z=sqrt(1.-rx*rx/.0049); c=mix(uP[0],uP[1],.3+.5*z)*(.55+.5*vn(vec2(al*31.,y*7.))); c=mix(c,vec3(.17,.060,.026),sm(.5,.7,vn(vec2(al*9.,y*6.)))*.7); mt=.6; em=0.; } vec2 pi_=vec2((fract(al*.9)-.5)/.9,y-.17-.24*h11(floor(al*.9)*5.1)); float pr=.045+.035*h11(floor(al*.9)*7.7),pl=length(pi_); if(h11(floor(al*.9)*9.1)>.52&&pl<pr){ float in_=sm(pr*.66,pr*.56,pl); c=mix(mix(uP[1],uP[2],.2),vec3(.010,.007,.006),in_); mt=.7*(1.-in_); em=in_*step(.72,h11(floor(al*.9)*3.7))*.7; } return c;
#else
  float n=vn(vec2(al*3.1,y*17.)),wv=vn(vec2(al*23.,y*3.)); vec3 c;
  if(y<.066){ /* the plate itself, in two leaves */ c=mix(uP[0],uP[1],.75+.3*n)*(1.-.6*sm(.007,.002,abs(y-.030))); }
  else if(y<.215){ /* under it: bundles cut through, some of them alive */ vec2 q=vec2(al*6.4,(y-.066)/.149); float i=floor(q.x),h=h11(i*3.1+7.); vec2 d=vec2((fract(q.x)-.5)/6.4,(y-.140)-(h-.5)*.035); float R=.030+.032*h11(i*7.7),l=length(d); c=uP[3]*.35; mt=.1; if(l<R){ float co=sm(R*.62,R*.50,l); c=mix(h>.6?vec3(.06,.05,.075):uP[11]*.7,h>.35?uP[12]:uP[2]*.6,co); mt=.6*co; if(h>.72){ em=co*.95; hu=step(.93,h); } } c*=.55+.6*sm(.0,.1,y-.066); }
  else if(y<.285){ /* a girder's flange, bolted */ c=mix(uP[0],uP[1],.55+.4*n); float b=length(vec2((fract(al*3.)-.5)/3.,y-.250)); c=mix(c,uP[2]*.8,sm(.022,.012,b)*.7); c*=1.-.4*sm(.034,.022,b)*step(.022,b); c*=mix(1.15,.65,sm(.215,.285,y)); }
  else { /* its web: stiffeners, holes that lighten it, a pipe along it */ float st=abs(fract(al*1.15+.13)-.5)/1.15,i=floor(al*1.15+.63); c=mix(uP[0]*.55,uP[0]*1.15,.4+.5*wv); c=mix(c,uP[1]*.9,sm(.050,.030,st)); vec2 h=vec2((fract(al*1.15+.63)-.5)/1.15,y-.45); float o=length(h*vec2(1.,1.5)); if(h11(i*5.1)>.30){ c=mix(c,uP[1],sm(.155,.140,o)*.7); if(o<.135){ c=mix(uP[6],uP[7],.35+.6*sm(.4,.7,y)); em=.34*sm(.135,.02,o); mt=0.; } } float pz=y-.345; if(abs(pz)<.026){ c=mix(uP[11],uP[12],.55)*(.45+.7*sqrt(1.-pz*pz/(.026*.026))); mt=.8; em=0.; } }
#if SEC==0
  c=mix(c,vec3(.13,.045,.02),sm(.55,.75,fb(vec2(al*3.,y*4.)))*.55); c=mix(c,c*.4+temper(.6*y+.4*n)*.25,.35);
#endif
  return c;
#endif
}
void main(){ vec2 s=uO.xy+vec2(gl_FragCoord.x,uO.w-gl_FragCoord.y)*uO.z; float z=uZ.x,b=z; bool hit=false;
  for(int i=0;i<88;i++){ if(H(vec2(s.x,s.y+z))>=z){hit=true;break;} b=z; z-=z>.40?.040:.019; if(z<-DEEP)break; }
  if(!hit){ oC=vec4(0.); return; }
  { float a=z; for(int i=0;i<6;i++){ float m=(a+b)*.5; if(H(vec2(s.x,s.y+m))>=m)a=m; else b=m; } z=a; }
  vec2 p=vec2(s.x,s.y+z),u=UV(p); vec4 A=textureLod(u0,u,0.),B=textureLod(u1,u,0.),C=textureLod(u2,u,0.); vec2 ow=vec2(H(p-vec2(.07,0.))-H(p+vec2(.07,0.)),H(p-vec2(0.,.07))-H(p+vec2(0.,.07))); ow=dot(ow,ow)>1e-5?normalize(ow):vec2(0.,1.);
  { vec2 ui=UV(p-vec2(0.,uZ.y*2.2)); vec4 Bi=textureLod(u1,ui,0.); if(B.x<-2.){ A=textureLod(u0,ui,0.); B=Bi; C=textureLod(u2,ui,0.); } else if(Bi.x>B.x){ float w=sm(.012,.060,Bi.x-B.x); A=mix(A,textureLod(u0,ui,0.),w); B=mix(B,Bi,w); C=mix(C,textureLod(u2,ui,0.),w); } for(int i=2;i<5;i++){ vec2 uq=UV(p-ow*uZ.y*1.7*float(i)); vec4 Bq=textureLod(u1,uq,0.); if(Bq.x>B.x+.035&&Bq.x>z+.05){ B=Bq; A=textureLod(u0,uq,0.); C=textureLod(u2,uq,0.); } } }
  vec3 col=A.rgb*A.rgb; float gl=B.y,so=A.a,ic=C.x,me=C.y,top=B.x,em=B.z,hu=C.z; if(top<-2.){ top=z; gl=.1; }
  float e=uZ.y*1.10,e2=.045; vec2 g1=vec2(H(p+vec2(e,0.))-H(p-vec2(e,0.)),H(p+vec2(0.,e))-H(p-vec2(0.,e)))/(2.*e),g2=vec2(H(p+vec2(e2,0.))-H(p-vec2(e2,0.)),H(p+vec2(0.,e2))-H(p-vec2(0.,e2)))/(2.*e2); g1=clamp(g1,-2.6,2.6); g2=clamp(g2,-2.4,2.4); vec2 gr=mix(g1*.80+g2*.26,g1*.46+g2*.56,so); vec3 n=normalize(vec3(-gr,1.)),V=vec3(0.,.695,.719);
  float dp=top-z,un=sat((dp-.02)*5.),deep=sat((dp-.10)*6.),stand=sm(.0,.34,z-H(p+ow*.26));
  /* ---- a steep flank: over the drop the ship cut through; inside the land the side of the thing ---- */
  if(un>0.){ float al=s.x+.25*s.y+uZ.z,edge=step(H(p+ow*.45+vec2(0.,.10)),-2.),ce,cm,ch; vec3 k=cutc(al,max(dp,0.),ce,cm,ch); vec3 side=col*(.55+.4*vn(vec2(al*9.,z*5.)))*(.8+.35*vn(vec2(al*31.,z*3.))); vec3 fk=mix(side,k,edge); float ke=sat((dp-.015)*24.)*edge; float dk=max(deep*(1.-edge),ke); col=mix(col,fk,dk); em=mix(em,ce,dk*edge)*(1.-dk*(1.-edge)*.7); hu=mix(hu,ch,step(.5,dk*edge)); me=mix(me,cm,dk*edge); gl=mix(gl,SEC==2?.22:.55,dk*edge); so=mix(so,0.,dk*edge); ic*=1.-dk;
    vec2 fq=vec2(al*3.3,z*2.9); float f1=vn(fq),f2=vn(fq+17.); vec3 nw=normalize(vec3(ow+(vec2(f1,f2)-.5)*(SEC==2?1.1:.25),mix(.75,.05,sm(.0,.16,dp))+.25*(vn(fq*2.3+5.)-.5))); n=normalize(mix(n,nw,un)); }
  float nv=sat(dot(n,V));
  float oc=0.; for(int i=0;i<12;i++){ float a=2.39996*float(i)+.7,r=.024+.034*float(i); float d=H(p+r*vec2(cos(a),sin(a)))-z; oc+=sat(d/r*.85-.04)*(1.-.04*float(i)); } oc=1.-sat(oc/5.8); oc=mix(oc,mix(.40,.95,stand),un);
  float sh=1.; { vec2 d=normalize(uL.xy); float sl=uL.z/length(uL.xy); vec2 pf=p+ow*.10*un; for(int i=1;i<18;i++){ float t=.0045*float(i*i)+.005; float zr=z+.004+t*sl; if(zr>uZ.x+.02)break; sh=min(sh,1.-sat((H(pf+d*t)-zr)/(.006+.13*t))); } }
  if(ic>.02){ vec3 d=under_(p+n.xy*-.06); d*=mix(.50,1.,oc)*mix(.62,1.,sh); col=mix(col,vec3(0.),ic); /* (its own light) */ col+=d*0.; float gls=1.; 
#if SEC==1
    gls=.92;
#endif
    vec3 r=reflect(-V,normalize(mix(vec3(0.,0.,1.),n,.35))); float fr=.05+.95*pow(1.-nv,4.); vec3 res=d*gls+env(p+uZ.z+r.xy/max(r.z,.25)*2.6)*(fr*1.2+.05)*sm(.7,.95,gl)*(SEC==0?.4:1.)+(SEC==1?hueOf(0.)*em*.55:hueOf(hu)*em*.8); oC.rgb=res; }
  float pl=pool(p),ndl=dot(n,uL); float lt=min(1.9,sat(mix(ndl,(ndl+.22)/1.22,so))/uL.z)*mix(.05,1.,sh); vec3 amb=mix(uGnd,uSky,sat(n.z*.5+.5)); vec3 h=normalize(uL+V); float ro=mix(.88,.12,gl),r2=ro*ro; float sp=min(3.2,.25/(r2*r2)*pow(sat(dot(n,h)),2./(r2*r2)-1.9))*(1.-.55*ro);
  vec3 c=col*(uKey*lt*pl*.62+amb*uAm*mix(.22,1.,oc))*(1.-me*.62); c*=mix(.60,1.,oc);
  c+=mix(vec3(.045),col*1.7,me)*uKey*sp*sh*pl*(1.+.7*me);
  /* ---- the sky in what is polished ---- */ { vec3 r=reflect(-V,normalize(mix(vec3(0.,0.,1.),n,mix(.85,.40,gl)))); float f0=mix(.045,.60,me),fr=f0+(1.-f0)*pow(1.-nv,4.); float po=sm(.26,.90,gl)*(1.-un*.4); c+=env(p+uZ.z+r.xy/max(r.z,.25)*2.6)*po*fr*mix(vec3(1.35),col*2.6,me)*mix(.25,1.,oc)*mix(1.,1.25,sm(.90,.98,gl)); }
  c+=col*uRim*pow(1.-nv,2.6)*sm(-.1,.7,dot(n,normalize(vec3(.35,-.72,.62))))*.34*oc;
  c+=mix(col,uP[7],SEC==2?.06:.30)*(uRim*.50+uSky*.40)*(SEC==2?.62:1.)*sat(n.y*1.15-.10)*mix(.45,1.,oc)*sm(.05,-.30,z)*.60;
  /* ---- what glows lights what is near it ---- */ { vec3 gi=vec3(0.),st=vec3(0.); float jt=vn(p*61.)*.9; for(int i=0;i<24;i++){ float a=2.39996*float(i)+jt,r=.035+.0345*float(i)*(1.+.012*float(i)); vec2 d=r*vec2(cos(a),sin(a)); float ht; vec3 k=emi(p+d,ht); if(k.x+k.y+k.z<.01)continue; vec3 l=vec3(d,ht-z+.09); float L2=dot(l,l); l/=sqrt(L2); gi+=k*(.25+.75*sat(dot(n,l)))*(.10*r+.010)/(L2+.010); } gi*=.42;
    /* in a wet or polished floor it stands as a long streak toward the eye */ float w=sm(.62,.95,gl)*(1.-un)*sm(.75,.96,n.z)*(1.-so*.7); if(w>.01){ float wob=.05*(vn(p*vec2(5.,2.3))-.5); for(int i=1;i<19;i++){ float t=.010*float(i)+.0042*float(i*i),ht; st+=emi(p+vec2(wob*t*4.,-t),ht)*exp(-t*1.25)*(.010+.0085*float(i)); } st*=.95*w*mix(.55,1.1,me); }
    vec3 cg=mix(col,vec3(dot(col,vec3(.3,.5,.2))),.35); c+=(cg*1.9+.010)*gi*mix(.35,1.,oc)+mix(vec3(.55),col*2.+.12,me)*st; }
  c+=hueOf(hu)*em*1.35*(1.-ic)+vec3(1.,.96,1.)*sm(.75,1.,em)*em*.40*(1.-ic);
  { vec3 gs=vec3(0.); for(int i=0;i<16;i++){ if(float(i)>=uGn)break; vec4 q=uGl[i]; vec2 d=q.xy-p; float r=length(d); if(r>q.z)continue; float f=1.-r/q.z; vec3 l=normalize(vec3(d,.16)); gs+=(q.w<0.?uP[13]:uP[9])*f*f*abs(q.w)*(.30+.85*sat(dot(n,l))); } vec3 cg=mix(col,vec3(dot(col,vec3(.3,.5,.2))),.4); c+=(cg*1.4+.005)*gs*mix(.35,1.,oc); }
  if(ic>.02)c=mix(c,oC.rgb+c*.25,ic);
  c=c*(1.+c*.10)/(1.+c*.46); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.40);
  /* where the ship breaks off: rags of sheet, cut square and slant, and cables that hang out of them */
  float al=1.; if(uZ.w>.5&&z<.0&&min(min(H(p+vec2(0.,uZ.y*2.5)),H(p+vec2(0.,.12))),min(H(p+vec2(0.,.26)),H(p+vec2(0.,.44))))<-2.){ float x=s.x+.25*s.y+uZ.z,D=.24;
#if SEC==2
    for(int k=0;k<3;k++){ float fr=k==0?1.1:k==1?2.6:5.9,cx=x*fr+float(k)*3.7,i=floor(cx),f=fract(cx)-(.35+.3*h11(i*3.1+float(k))); D=max(D,.22+(.35+.65*h11(i*7.7+float(k)*3.))*min(1.,sat(1.-abs(f)*2.)*1.7)*(k==0?.42:k==1?.30:.12)); }
#else
    for(int k=0;k<2;k++){ float fr=k==0?1.15:2.7,cx=x*fr+float(k)*3.7,i=floor(cx),f=fract(cx),h=h11(i*7.7+float(k)*3.); D=max(D,.26+(k==0?.36:.26)*h*step(.22,h)*(1.-(h11(i*3.3)>.5?f:1.-f)*(SEC==0?.75:.30))*step(.03,f)*step(f,.97)); } if(SEC==0)D-=.10*vn(vec2(x*7.,3.));
#endif
    float hang=0.; for(int k=0;k<2;k++){ float cx=x*(k==0?1.7:3.1)+float(k)*5.3,i=floor(cx),h=h11(i*5.9+float(k)*7.); if(h<.45)continue; float f=(fract(cx)-.5-.22*sin(z*5.+h*20.)*sat(-z))/(k==0?1.7:3.1),w=.020-.006*float(k); float in_=sm(w,w-.008,abs(f))*step(-z,.40+.32*h); hang=max(hang,in_); if(-z>D-.02&&in_>.0)c=mix(vec3(.05,.045,.05)+.10*(1.-abs(f)/w),(SEC==1?vec3(.20,.85,.78):SEC==0?vec3(.72,.40,1.):vec3(1.,.55,.35)),(-z>.37+.32*h)?.9:0.); }
    al=max(sm(-D-.008,-D+.014,z),hang); c*=mix(.58,1.,sm(-D,-D*.30,z)); 
  }
  oC=vec4(c,1.)*al; }`;

  /* ======================= the meshes of the small things: x east, y south, z up, tiles; the material is the number INST knows ======================= */
  const cl = A.cl, LIB = (() => { let M = null; return () => { if (M) return M; M = {}; const one = (fn, q) => { const B = A.builder(q || 0.6); fn(B); return B.done(); }, R = A.rnd, W = [1, 1, 1], TAU = Math.PI * 2, T3 = (B, P, r, seg) => B.tube(P, r, { seg: seg || 8 });
    for (let i = 0; i < 4; i++) M['stone' + i] = one(B => { const rn = R(71 + i); B.m(2).c(W); for (let k = 0; k < [1, 3, 5, 8][i]; k++) { const s = k ? rn.r(0.018, 0.05) : [0.15, 0.09, 0.055, 0.025][i], a = rn() * TAU, d = k ? rn.r(0.07, [0, 0.19, 0.20, 0.26][i]) : 0; B.rock([Math.cos(a) * d, Math.sin(a) * d * 0.8, s * 0.12], [s * 1.3, s, s * 0.62], 80 + i * 7 + k, { sub: 1, cuts: 8, flat: 1 }); } });
    /* splinters of slag: black, sharp */ for (let i = 0; i < 3; i++) M['slag' + i] = one(B => { const rn = R(31 + i); B.m(1).c(W); for (let k = 0; k < [2, 4, 7][i]; k++) { const s = k ? rn.r(0.02, 0.06) : [0.12, 0.08, 0.04][i], a = rn() * TAU, d = k ? rn.r(0.08, 0.24) : 0; B.rock([Math.cos(a) * d, Math.sin(a) * d * 0.8, s * 0.20], [s * 1.5, s * 0.7, s * 0.8], 180 + i * 7 + k, { sub: 1, cuts: 11, flat: 1 }); } });
    /* rags of plate, bent */ for (let i = 0; i < 4; i++) M['rag' + i] = one(B => { const rn = R(131 + i), a = 0.14 + 0.10 * rn(), b = 0.09 + 0.07 * rn(), k1 = rn.s(0.9), k2 = rn.r(0.3, 1.0); B.m(0).c(W).grid((u, v) => { const x = (u * 2 - 1) * a * (1 - 0.35 * v * rn.r(0.98, 1.02)), y = (v * 2 - 1) * b + 0.03 * Math.sin(u * 9 + i); return [x, y, 0.012 + 0.10 * k2 * Math.pow(u, 2.2) + 0.03 * Math.sin(v * 5 + k1)]; }, 9, 6, { cv: true }); });
    /* bolts, a nut, washers */ M.bolt0 = one(B => { B.m(0).c(W); B.at(0, 0, 0.022, { rx: 1.45, rz: 0.4 }, () => { B.lathe([[0.016, -0.05], [0.016, 0.06], [0.034, 0.06], [0.034, 0.085], [0.001, 0.09]], { seg: 6 }); }); }); M.bolt1 = one(B => { B.m(0).c(W); for (const [x, y, r] of [[0, 0, 0.036], [0.11, 0.05, 0.026], [-0.08, 0.08, 0.030]]) B.at(x, y, 0, () => B.lathe([[r, 0], [r, 0.022], [r * 0.5, 0.024], [r * 0.5, 0]], { seg: 6 })); });
    M.gear0 = one(B => { const r = 0.14; B.m(0).c(W).lathe([[r, 0], [r, 0.030], [r * 0.80, 0.034], [r * 0.78, 0.012], [r * 0.35, 0.012], [r * 0.33, 0.040], [0.02, 0.040], [0.02, 0]], { seg: 24 }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; B.at(Math.cos(a) * r, Math.sin(a) * r, 0.015, { rz: a }, () => B.box([0, 0, 0], [r * 0.13, r * 0.10, 0.014], 0.004)); } });
    M.coil0 = one(B => { const P = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 7; P.push([-0.14 + 0.28 * i / 60, Math.cos(a) * 0.042, 0.045 + Math.sin(a) * 0.042]); } B.m(3).c(W); T3(B, P, 0.010, 4); });
    /* ends of cable: rubber, copper hairs out of it */ for (let i = 0; i < 3; i++) M['wire' + i] = one(B => { const rn = R(151 + i), l = [0.42, 0.30, 0.55][i], P = []; let x = -l / 2, y = 0, a = rn.s(0.5); for (let k = 0; k <= 10; k++) { P.push([x, y, 0.030]); a += rn.s(0.55); x += Math.cos(a) * l / 10; y += Math.sin(a) * l / 10; } B.m(11).c(W); T3(B, P, 0.026, 7); const E = P[10], F = P[9], an = Math.atan2(E[1] - F[1], E[0] - F[0]); B.m(3); for (let k = 0; k < 6; k++) { const q = an + rn.s(0.8), L = rn.r(0.05, 0.11); T3(B, [E, [E[0] + Math.cos(q) * L, E[1] + Math.sin(q) * L, 0.03 + rn.r(0, 0.05)]], [0.006, 0.002], 3); } if (i === 1) { B.m(6); B.ell([E[0], E[1], 0.032], 0.018, { seg: 6, rings: 4 }); } });
    M.hose0 = one(B => { const P = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 5.2; P.push([Math.cos(a) * (0.16 + 0.02 * a), Math.sin(a) * (0.13 + 0.02 * a), 0.035 + 0.018 * Math.sin(a * 2)]); } B.m(11).c(W); T3(B, P, 0.030, 8); B.m(0); B.ell([P[26][0], P[26][1], 0.04], [0.042, 0.042, 0.036], { seg: 9, rings: 5 }); });
    M.lamp0 = one(B => { B.m(0).c(W).lathe([[0.06, 0], [0.06, 0.03], [0.045, 0.035]], { seg: 12 }); B.m(6).lathe([[0.043, 0.030], [0.030, 0.052], [0.001, 0.058]], { seg: 12 }); }); M.lamp1 = one(B => { B.m(0).c(W).lathe([[0.06, 0], [0.06, 0.03], [0.045, 0.035]], { seg: 12 }); B.m(10).lathe([[0.043, 0.030], [0.030, 0.052], [0.001, 0.058]], { seg: 12 }); });
    /* splinters of bone */ M.bone0 = one(B => { B.m(4).c(W); T3(B, [[-0.15, 0, 0.030], [0, 0.02, 0.040], [0.15, -0.01, 0.026]], t => 0.022 + 0.022 * Math.pow(Math.abs(t * 2 - 1), 3), 7); }); M.bone1 = one(B => { const rn = R(191); B.m(4).c(W); for (let k = 0; k < 5; k++) { const x = -0.14 + k * 0.07; B.ell([x, 0.02 * Math.sin(k), 0.030], [0.030, 0.045, 0.034], { seg: 7, rings: 5 }); T3(B, [[x, 0, 0.05], [x - 0.02, 0, 0.095]], [0.014, 0.003], 4); } void rn; });
    /* what the fall left of its keepers: a hand as long as the pet, half in the ash; a helm; a piece of a back */
    M.mhand0 = one(B => { B.m(0).c(W); B.at(0, 0, 0.02, { rz: 0.2 }, () => { B.box([0, 0, 0.02], [0.30, 0.27, 0.075], 0.035); B.box([-0.05, 0, 0.09], [0.17, 0.18, 0.025], 0.015); for (let f = 0; f < 4; f++) { const y = -0.205 + f * 0.137, cu = [0.55, 0.35, 0.42, 0.7][f]; let x = 0.33, z = 0.035, an = 0.18; for (let j = 0; j < 3; j++) { const l = [0.19, 0.15, 0.12][j]; const X = x + Math.cos(an) * l, Z = z + Math.sin(an) * l * 0.6; B.tube([[x, y, z], [X, y + 0.012 * (f - 1.5), Z]], [0.055 - 0.007 * j, 0.047 - 0.007 * j], { seg: 7 }); B.ell([X, y + 0.012 * (f - 1.5), Z], 0.050 - 0.007 * j, { seg: 8, rings: 5 }); x = X; z = Math.max(0.0, Z); an -= cu; } } B.tube([[-0.02, 0.25, 0.03], [0.14, 0.42, 0.05], [0.29, 0.47, 0.01]], [0.065, 0.055, 0.035], { seg: 7 }); B.tube([[-0.30, 0, 0.0], [-0.52, 0.02, -0.02]], [0.17, 0.20], { seg: 12 }); }); B.m(3); for (let k = 0; k < 4; k++) B.tube([[-0.50, -0.10 + k * 0.07, 0.05], [-0.66, -0.14 + k * 0.09, 0.03], [-0.78, -0.10 + k * 0.05, 0.02]], [0.014, 0.010], { seg: 5 }); }, 0.8);
    M.mhelm0 = one(B => { B.m(0).c(W); B.ell([0, 0, 0.02], [0.33, 0.27, 0.19], { seg: 20, rings: 12 }); B.box([0.24, 0, 0.05], [0.13, 0.17, 0.07], 0.03); B.tube([[-0.28, 0, 0.12], [-0.02, 0, 0.225], [0.26, 0, 0.15]], [0.020, 0.030, 0.020], { seg: 6 }); for (const d of [-1, 1]) { B.tube([[-0.05, d * 0.24, 0.08], [-0.20, d * 0.40, 0.10], [-0.42, d * 0.44, 0.04]], [0.055, 0.040, 0.008], { seg: 7 }); B.ell([0.02, d * 0.255, 0.06], [0.07, 0.03, 0.06], { seg: 10, rings: 6 }); } B.m(6); B.box([0.355, 0, 0.075], [0.020, 0.105, 0.012], 0.005); }, 0.8);
    M.mspine0 = one(B => { for (let k = 0; k < 6; k++) { const x = -0.50 + k * 0.20, s = 1 - 0.07 * k; B.m(0).c(W).box([x, 0.03 * Math.sin(k * 1.3), 0.03], [0.075, 0.13 * s, 0.055 * s], 0.02); B.tube([[x - 0.01, 0, 0.08], [x - 0.07, 0, 0.17 * s]], [0.035 * s, 0.010], { seg: 5 }); for (const d of [-1, 1]) B.tube([[x, d * 0.12 * s, 0.04], [x - 0.03, d * 0.24 * s, 0.05], [x - 0.02, d * 0.33 * s, 0.0]], [0.030, 0.022, 0.008], { seg: 5 }); } B.m(11).tube([[-0.62, 0.05, 0.04], [0, -0.04, 0.05], [0.62, 0.03, 0.02]], 0.030, { seg: 6 }); }, 0.8);
    /* deep under the gratings: a valve wheel, a pump, an arm of a keeper who still holds on */ M.dvalve0 = one(B => { B.m(20).c(W); const P = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU; P.push([Math.cos(a) * 0.30, Math.sin(a) * 0.30, 0.1]); } T3(B, P, 0.045, 7); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; T3(B, [[0, 0, 0.12], [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.1]], 0.030, 5); } }); M.dpump0 = one(B => { B.m(20).c(W).ell([0, 0, 0.1], [0.36, 0.30, 0.2], { seg: 14, rings: 9 }); T3(B, [[0.30, 0, 0.1], [0.8, 0, 0.1]], 0.11, 8); T3(B, [[-0.2, 0.2, 0.1], [-0.3, 0.8, 0.1]], 0.08, 8); });
    /* dents */ const card = (m, a, b, dp) => one(B => { B.m(m).c(W).grid((u, v) => [(u * 2 - 1) * a, (v * 2 - 1) * b, 0], 1, 1, { flip: true, uv: (u, v) => [(u * 2 - 1) * 1.4, (v * 2 - 1) * 1.4], a: () => dp }); }); M.foot0 = card(7, 0.135, 0.195, 0.95); M.beast0 = card(8, 0.34, 0.44, 1.0); M.claw0 = card(9, 0.085, 0.085, 0.5);
    return M; }; })();
  const layer = n => (/^d(valve|pump)/.test(n) ? 3 : /^(foot|beast|claw)/.test(n) ? 2 : 1);
  const ground = (sec, ar, nx) => HEAD(sec, ar) + A.LIB + NOISE + STUFF + LAND(nx)[ar] + LANDS[sec] + MARKS + GROUND + ARENAS[ar];
  const TEMP = STUFF.slice(STUFF.indexOf('vec3 temper'), STUFF.indexOf('/* rolled steel'));
  return { SEC, ground, NOISE, IVS, inst: () => IFS + A.LIB + IMAIN, view: (sec, ar) => VIEW(sec, ar) + A.LIB + NOISE + TEMP + 'float dome_(float d,float r){ return sqrt(max(0.,1.-d*d/(r*r))); }\n' + VMAIN, LIB, layer };
})();
if (typeof window !== 'undefined') window.YUG_LAND = YUG_LAND;
