/* ---------- HD, the Library of Unwritten Lives: WHAT the ground is (LIB_LAND; v721 HD, docs/HD-RIFTS.md, docs/RIFT7.md). 401-lib-ground.js is the painter that uses it ----------
   The shaders of the three lands and the three halls, and the small things that lie about in them. SEC 0 the Catalogue (coffers of parchment marble in bands of dark walnut, gold let in, a burgundy runner along the
   ways, spilled ink), 1 the Silver Bindery (white marble with circles and moons in silver, the presses' iron beds with the type still in them, quicksilver), 2 the Ascent (cloud marble laid in scales like a wing, rose
   gold round each, light in the joints, cloud creeping over it; its edges go down in steps).
   GROUND   the land from straight above, three pictures: o0 colour + how soft it is; o1 height, gloss, light, soft; o2 how far one sees INTO it, metal, which light (0 the land's own, 1 the other), 1: a great book (its
            sides are leaves of paper). marble(), wood(), parquet(), inlay() (gold, silver, rose gold: pal 11, 12), book() (a great book lying shut), ink(), merc() (quicksilver), script() and glyph(), eyeOf(), starOf()
   INST     the small things in the relief
   VIEW     every pixel's ray walked through that relief as the game's eye sees it; what glows lights what is near; polished stone mirrors a sky of candles, windows or cloud; through a window in the floor the library
            goes on below. Every island lies on a book as large as itself: cutc() is its cut face. All painted ONCE, behind the loading screen ---------- */
var LIB_LAND = (() => {
  if (typeof AF_ART === 'undefined') return null;
  const A = AF_ART;
  /* pal: 0 wood / iron dark, 1 wood / iron, 2 its worn edge | 3 marble dark, 4 its middle, 5 its light | 6 the deep dark, 7 the deep, 8 what shines in it | 9 the land's light | 10 dust | 11 the inlay's dark, 12 the inlay | 13 the other light */
  const SEC = [
    { key: 'cat', light: 'libcat', pal: ['#22100B', '#6E3F22', '#F0D28A', '#735739', '#A5875B', '#C8AD80', '#0B0714', '#3A2466', '#FFE2A8', '#FFAE4A', '#B59C74', '#6E4618', '#E8B458', '#8E5CFF'], l: [-0.78, -0.34, 0.56], amb: 0.70, ex: 0.98, flat: ['#8A6E4C', '#4A2A1C'] },
    { key: 'bind', light: 'libbind', pal: ['#14171F', '#454C5A', '#C6CEDA', '#9A9DA6', '#BDC0C8', '#D8DADF', '#10141E', '#5C6C90', '#E8F2FF', '#BFD8FF', '#A8B0C0', '#78839A', '#EAF0F8', '#FFD59A'], l: [-0.74, -0.32, 0.60], amb: 0.74, ex: 0.88, flat: ['#A4ABB8', '#7C8698'] },
    { key: 'heav', light: 'libheav', pal: ['#7A4A50', '#C08A86', '#FFF0E4', '#AE969C', '#CDB9BA', '#E8DAD4', '#7A4A66', '#D99AA8', '#FFE6C4', '#FFC48A', '#E6CCD0', '#93473A', '#F0A886', '#FF92C4'], l: [-0.70, -0.36, 0.62], amb: 0.78, ex: 0.86, flat: ['#C2A6AC', '#D8C0C0'] } ];

  /* ======================= 1. the land from above ======================= */
const HEAD = (sec, arena) => `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
#define SEC ${sec}
#define ARENA ${arena}
uniform sampler2D uF,uH; uniform vec4 uO; /* the picture's corner (tiles), 1 / pixels a tile, - */ uniform vec4 uX; /* the fields' corner, 1 / side */ uniform vec4 uK; /* seed, void outside, -, - */ uniform vec3 uP[14]; uniform vec4 uMk[16]; /* what is laid into the floor: x, y, size, kind */
struct G{vec3 c;float h,g,m,e,i,k,w,b;}; /* colour, height, gloss, soft, light, how far one sees in, metal, which light, a book (its sides are leaves) */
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
float net(vec2 q,float f,float w,float s){ vec2 v=q*f+.34*(vec2(vg(q*f*1.3+s),vg(q*f*1.3+s+9.))-.5); vec3 k=cel(v+s); return sm(w,w*.18,(k.y-k.x)/f); }
vec4 lump(vec2 p){ vec2 i=floor(p),f=fract(p),lo=vec2(0.); float a=9.,b=9.,k=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.76+.12,r=g+o-f; float d=length(r)-.18*h21(i+g+2.7); if(d<a){b=a;a=d;k=h21(i+g+.5);lo=-r;}else if(d<b)b=d; } return vec4((b-a)*.62,k,lo); }
struct R{vec2 c,s;float d,k;};
R slab(vec2 p,float B){ float row=floor(p.y/B),sh=h11(row*3.17+uK.x)*B; vec2 q=vec2(p.x+sh,p.y),bi=floor(q/B),lo=bi*B,hi=lo+B; float s=h21(bi*1.37+uK.x+3.); for(int i=0;i<3;i++){ vec2 z=hi-lo; float r=h11(s*91.7+float(i)*7.3),t=mix(.36,.64,floor(h11(s*53.1+float(i)*3.)*3.+.5)/3.); if(max(z.x,z.y)<B*.55+B*.36*r)break; if(z.x*(.75+.5*r)>z.y){ float m=lo.x+z.x*t; if(q.x<m){hi.x=m;s=h11(s*77.7+1.3);}else{lo.x=m;s=h11(s*53.3+2.1);} }else{ float m=lo.y+z.y*t; if(q.y<m){hi.y=m;s=h11(s*61.7+3.7);}else{lo.y=m;s=h11(s*43.9+5.3);} } }
  R o; o.s=(hi-lo)*.5; o.c=(hi+lo)*.5-vec2(sh,0.); o.k=s; vec2 d=abs(p-o.c)-o.s; float r=.03; vec2 qq=d+r; o.d=-(length(max(qq,0.))+min(max(qq.x,qq.y),0.)-r); return o; }
float dome(float d,float r){ return sqrt(max(0.,1.-d*d/(r*r))); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
void ringd(vec2 v,out float r,out float a){ r=length(v); a=atan(v.x,-v.y)/6.28318; }
float tick(float a,float r,float n,float w){ return sm(w+.012,w-.004,abs(fract(a*n+.5)-.5)/n*6.28318*r); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
/* the nearest line of a slow field: how far (tiles, signed), which way it runs */
vec2 iso(vec2 q,float f,float s,float v){ const float e=.06; float a=vg(q*f+s)-v,x=vg((q+vec2(e,0.))*f+s)-v-a,y=vg((q+vec2(0.,e))*f+s)-v-a; vec2 g=vec2(x,y)/e; return vec2(a/max(length(g),.035),atan(g.y,g.x)); }
/* ---- MARBLE: cloud in it, veins that branch, thin threads between. k its number; lo mi hi its tones, ve its vein; g1 how grand the veins are */
vec3 marble(vec2 p,float k,vec3 lo,vec3 mi,vec3 hi,vec3 ve,float g1,out float vn_){ vec2 q=rot(k*17.3)*p+vec2(k*61.,k*37.); vec2 w=q+.85*(vec2(fs(q*.55+3.),fs(q*.55+17.))-.5)+.20*(vec2(vn(q*2.6),vn(q*2.6+9.))-.5); float cl=fs(w*vec2(.62,1.15)),c2=fb(w*2.3);
  float a=abs(vg(w*vec2(.55,1.3)+5.)-.5),b=abs(vg(w*vec2(1.5,3.1)+31.)-.5),c=abs(vg(w*vec2(4.1,7.)+57.)-.5); float wi=.22+1.1*vn(q*1.1); float v1=sm(.052*wi,.0,a)*sm(.30,.62,fs(q*.7+41.)),v2=sm(.034*wi,.0,b)*sm(.42,.70,vn(q*1.3+7.)),v3=sm(.030,.0,c)*sm(.5,.8,vn(q*2.1+3.));
  vec3 m=mix(mix(lo,mi,.45),mi,sm(.18,.55,cl+.30*(c2-.5))); m=mix(m,hi,sm(.45,.95,cl+.44*(c2-.5))*.80); m*=.95+.10*vn(p*43.); float hz=sm(.16,.0,a)*sm(.30,.62,fs(q*.7+41.)); m=mix(m,mix(lo,ve,.35),hz*.26*g1); vn_=sat(v1*g1+v2*.55*g1+v3*.28); return mix(m,ve,vn_*.80); }
/* ---- WOOD in a herringbone of staves: 4 to 1. o: colour; id, how far to the joint; the grain runs along each stave */
vec3 wood(vec2 p,float al,float k){ vec2 g=vec2(al,p.y); float ring=vn(vec2(al*1.3+k*31.,p.y*19.+2.2*vn(vec2(al*1.7+k*9.,p.y*4.)))),fi=vn(vec2(al*5.,p.y*140.+k*77.)),kn=vn(vec2(al*.9+k*13.,p.y*5.+k*7.)); vec3 c=mix(uP[0],uP[1],sat(.10+.78*ring+.22*(fi-.5)+.50*(h11(k*7.7)-.5))); c=mix(c,c*vec3(1.30,.92,.74),h11(k*3.3)*.55); c*=1.-.38*sm(.70,.90,kn)*vn(p*vec2(9.,60.)); return c*(.90+.2*fi); }
vec3 parquet(vec2 p,float S,out float jd,out float id){ vec2 q=rot(.7854)*p/S,i=floor(q),f=q-i; float m=mod(i.x-i.y,8.),al,v; if(m<4.){ al=m+f.x; v=f.y; id=h21(vec2(i.x-m,i.y)*1.31+3.); jd=min(min(al,4.-al),min(v,1.-v)); } else { al=(7.-m)+f.y; v=f.x; id=h21(vec2(i.x,i.y-(7.-m))*1.31+71.); jd=min(min(al,4.-al),min(v,1.-v)); } jd*=S; return wood(vec2(0.,(v-.5)*S),al*S,id); }
/* ---- gold, silver, rose gold let into a floor: pal 11, 12 */
void inlay(inout G g,float k,vec2 p,float old){ if(k<=.002)return; float w=fb(p*5.3+uK.x),e=vn(p*61.),lost=sm(.63,.80,fs(p*1.7+uK.x+31.)+.34*old-.16); k*=1.-.85*lost; vec3 c=mix(uP[11],uP[12],sat(.42+.75*w+.30*(e-.5)-.30*old*w)); g.c=mix(g.c,c,k); g.k=mix(g.k,.93,k); g.g=mix(g.g,.76,k); g.h+=k*.0045; g.m*=1.-k; g.i*=1.-step(.5,k); g.e*=1.-k; }
/* ---- a hand that writes: strokes that loop, in words, in lines; u in letters (x) and lines (y) */
float script(vec2 u,float k){ float ln_=floor(u.y),x=u.x+h11(ln_*3.7+k)*40.,wd=floor(x/5.5),wf=fract(x/5.5); float L=.45+.50*h21(vec2(wd,ln_+k*7.)); if(wf>L)return 0.; float i=floor(x),f=fract(x),a=h11(i*1.37+ln_*9.+k),b=h11(i*2.11+ln_*5.+k),v=fract(u.y)-.5,m=9.; vec2 q=vec2(f-.5,v); m=min(m,abs(length(q*vec2(1.,1.25)-vec2(0.,-.02)*b)-.20-.06*b)+.20*step(.55,a)*step(0.,q.x)); m=min(m,abs(q.x-.16+.35*v)+.5*step(.20+.24*step(.62,a),abs(v+.10*step(.62,a)))); m=min(m,length(vec2(q.x,(v-.16+.06*sin(x*6.283))*1.6))*.0+abs(v-.17+.05*cos(x*6.283))*1.5+.3*step(.5,b)*0.); return sm(.095,.035,m*(.85+.3*vn(vec2(x*2.,ln_)))); }
/* signs of a lost alphabet: strokes, rings, points */
float glyph(vec2 u,float k){ vec2 i=floor(u),f=fract(u)-.5; float a=h21(i+k),b=h21(i*1.7+k+5.),c=h21(i*2.3+k+9.),m=0.; if(a<.10)return 0.; const float w=.060; m=max(m,sm(w+.03,w-.02,abs(f.x+(a-.55)*.42))*step(abs(f.y),.36)); m=max(m,sm(w+.03,w-.02,abs(f.y-(b-.5)*.52))*step(abs(f.x),.30)); if(b>.45)m=max(m,sm(w+.02,w-.03,abs(length(f-vec2((c-.5)*.36,(b-.7)*.6))-.19))); if(c>.62)m=max(m,sm(.10,.06,length(f-vec2(.27,-.27)))); return m; }
/* the eye that is the rift's own sign: an almond, an iris, rays. r: half its width; -> x the line, y the iris */
vec2 eyeOf(vec2 v,float r,float w){ vec2 q=abs(v)/r; float up=length(vec2(q.x,q.y+.62))-1.177; float al=sm(w/r,w/r*.3,abs(up)); float ir=length(v)/r; al=max(al,sm(w/r,w/r*.3,abs(ir-.30))*step(up,.0)); return vec2(al,sm(.17,.13,ir)); }
/* a star of n points; -> under 0 inside; fa which half of the point */
float starOf(vec2 v,float n,float R1,float R0,out float fa){ float a=atan(v.x,-v.y)/6.28318*n,f=fract(a+.5)-.5,an=f/n*6.28318; fa=step(0.,f); vec2 q=length(v)*vec2(abs(sin(an)),cos(an)); float ha=3.14159/n; vec2 T=vec2(0.,R1),B=R0*vec2(sin(ha),cos(ha)); vec2 d=normalize(B-T),nn=vec2(-d.y,d.x); return dot(q-T,nn)*(nn.x>0.?1.:-1.); }
/* o laid over g where it stands higher; soft: tiles over which its foot goes in */
void over(inout G g,G o,float soft){ float d=o.h-g.h,k=sm(-soft*.4,soft*.6,d); g.c*=1.-.30*sm(-.10,.0,d)*(1.-k); g.c=mix(g.c,o.c,k); g.h=max(g.h,o.h); g.g=mix(g.g,o.g,k); g.m=mix(g.m,o.m,k); g.e=mix(g.e*(1.-.6*sm(-.05,0.,d)),o.e,k); g.i=mix(g.i,o.i,step(.5,k)); g.k=mix(g.k,o.k,k); g.w=mix(g.w,o.w,step(.5,k)); g.b=mix(g.b,o.b,step(.5,k)); }
void lay(inout G g,G o,float k){ g.c=mix(g.c,o.c,k); g.h=mix(g.h,o.h,k); g.g=mix(g.g,o.g,k); g.m=mix(g.m,o.m,k); g.e=mix(g.e,o.e,k); g.i=mix(g.i,o.i,step(.5,k)); g.k=mix(g.k,o.k,k); g.w=mix(g.w,o.w,step(.5,k)); g.b=mix(g.b,o.b,step(.5,k)); }
G nil(){ G o; o.c=vec3(0.); o.h=0.; o.g=.3; o.m=0.; o.e=0.; o.i=0.; o.k=0.; o.w=0.; o.b=0.; return o; }
/* ---- A GREAT BOOK lying shut, seen from above: leather over board, tooled in metal, a hollow at the hinge, a stone in its middle. lp from its middle, s half its size; k its number; lc the leather */
G book(vec2 lp,vec2 s,float k,vec3 lc){ G o=nil(); bool wide=s.x>s.y; vec2 u=wide?lp:lp.yx,z=wide?s:s.yx; if(h11(k*3.)<.5)u.x=-u.x; vec2 a=z-abs(u); float d=min(a.x,a.y),px=uO.z; float gr=fb(lp*23.+k*9.),cr=cel(lp*27.+k*5.).x,n=fs(lp*1.6+k*31.),wr=sm(.16,.0,d)*sm(.35,.75,vn(lp*7.+k)); o.c=lc*(.62+.55*n+.30*(gr-.5)); o.c=mix(o.c,lc*1.9+.03,wr*.45); o.c*=.80+.35*sm(.1,.5,cr); o.g=.46+.12*n; o.h=.010*(gr-.5)-.006*sm(.35,.1,cr)-.05*sm(.055,.0,d); o.b=1.;
  /* the hinge, the raised bands of the back */ float hx=u.x+z.x-.30; o.h-=.030*sm(.060,.0,abs(hx)); o.c*=1.-.40*sm(.050,.0,abs(hx)); if(hx<-.02){ float bn=abs(fract(u.y/(z.y*2.)*4.+.5)-.5)*z.y*.5; o.h+=.030*dome(bn,.075); }
  float f1=min(min(a.y,z.x-u.x),hx)-.13; float t=max(ln(f1,.020,px),ln(f1-.075,.009,px)); vec2 cn=vec2(min(z.x-u.x,hx),a.y)-.30; float cr2=length(cn); t=max(t,sm(.060,.045,cr2)); t=max(t,ln(cr2-.095,.007,px));
  vec2 m=u-vec2(.14,0.); float M=min(z.y*.50,.62),kind=h11(k*11.); if(z.y>.42){ if(kind<.34){ vec2 e=eyeOf(m,M,.024); t=max(t,max(e.x,e.y)); } else if(kind<.67){ float fa,st=starOf(m,8.,M,M*.42,fa); t=max(t,sm(.012,-.004,abs(st)-.014)); t=max(t,ln(length(m)-M*1.06,.016,px)); } else { float dm=abs(m.x)/1.5+abs(m.y)-M*.72; t=max(t,max(ln(dm,.018,px),ln(dm+.09,.010,px))); t=max(t,sm(.09,.07,length(m))); } }
  float keep=1.-.80*sm(.55,.75,vn(lp*3.1+k*7.)+.3*(gr-.5)); vec3 gc=mix(uP[11],uP[12],sat(.35+.8*n)); t*=keep; o.c=mix(o.c,gc,t); o.k=.92*t; o.g=mix(o.g,.76,t); o.h-=.006*t; return o; }
/* ink that was spilled: black and wet in the middle, dry and feathered at its rim, a tide line; lv: how full */
void ink(inout G g,vec2 q,float lv,float wet){ float e=vn(q*31.),fe=lv+.055*(fb(q*7.)-.5)+.030*(e-.5); float k=sm(-.012,.018,fe),rim=sm(.050,.0,abs(fe-.004)),d=sm(.03,.10,fe)*wet; vec3 c=mix(vec3(.013,.009,.024),vec3(.004,.003,.010),d); g.c=mix(g.c,g.c*vec3(.42,.36,.56),sm(-.075,.0,fe)*.55); g.c=mix(g.c,c,k*.95); g.c=mix(g.c,vec3(.010,.006,.028),rim*k*.6); g.g=mix(g.g,mix(.10,.985,d),k); g.k*=1.-k; g.h=mix(g.h,g.h*.35+.004+.010*d,k*(.35+.65*d)); g.m*=1.-k; g.e*=1.-k; g.i*=1.-step(.5,k); }
`;
  /* the three lands' floors */
  const LANDS = [`
/* ---- THE CATALOGUE: coffers of parchment marble in bands of dark walnut, lines of gold between; a burgundy runner laid along every way; ink that was spilled; writing no one wrote ---- */
const vec3 BUR=vec3(.120,.016,.036),BU2=vec3(.270,.044,.078);
G floor0(vec2 p,vec2 pc,float k,float calm){ G g=nil(); float v,px=uO.z; g.c=marble(p,k,uP[3],uP[4],uP[5],vec3(.135,.075,.040),.85,v); g.h=-.0022*v+.0016*(vn(p*61.)-.5); g.g=.74-.20*fs(p*1.3+9.)-.10*v; return g; }
/* the runner: pd how far from its middle; woven: vines in two reds, a border with a line of gold, tassels nowhere: it goes on into the books that are bridges */
void runner(inout G g,vec2 p,float pd,float E,float wd){ const float W=.66; if(pd>W+.14||wd>-.35)return; float n=fs(p*1.1+7.),d=W-pd+.012*(vn(p*9.)-.5),on=sm(-.006,.006,d); g.c*=1.-.40*sm(-.14,.0,d)*(1.-on); if(on<=0.)return; float th=sm(.55,.95,abs(fract(p.x*36.)*2.-1.)*.5+abs(fract(p.y*36.)*2.-1.)*.5); G o=nil(); vec2 q=p*1.55; vec2 w=q+.10*vec2(sin(q.y*6.283),cos(q.x*6.283)); vec2 f=fract(w+vec2(.5*mod(floor(w.y),2.),0.))-.5; float r=length(f),a=atan(f.y,f.x); float pe=r-(.26+.13*cos(a*4.)*cos(a*4.)),st=min(abs(pe),abs(r-.11)); float orn=max(sm(.050,.022,st),sm(.07,.04,r)); vec2 s2=abs(fract(w+vec2(.5*mod(floor(w.y),2.)+.5,.5))-.5); orn=max(orn,sm(.07,.04,abs(s2.x+s2.y-.12)));
  vec3 c=mix(BUR,BU2,orn*.75); float inb=d-.17; c=mix(BUR*.62,c,sm(-.004,.006,inb)); float gl=max(sm(.018,.010,abs(d-.055)),sm(.012,.006,abs(d-.165))); float zg=sm(.020,.010,abs(d-.110-.026*(abs(fract((p.x+p.y)*4.6)-.5)*4.-1.))); gl=max(gl,zg); c=mix(c,vec3(.52,.33,.10),gl*.88); c*=.74+.50*th; float wear=sm(.52,.78,fs(p*.8+uK.x+21.)+.24*(vn(p*6.)-.5))*sm(W,.1,pd); c=mix(c,c*.62+vec3(.105,.062,.040),wear*.7); c*=.80+.40*n;
  o.c=c; o.g=.10+.18*gl; o.k=.35*gl; o.m=.92; float fo=sm(.60,.80,fs(vec2(p.x*1.1+p.y*.5,p.y*.5)*1.2+uK.x+51.)); o.h=g.h*.25+.030-.018*sm(.05,.0,d)+.0035*th+.034*fo*sm(.0,.3,d); lay(g,o,on); }
G loam(vec2 p,L l){ vec2 q=p+uK.x; float px=uO.z,b=fs(q*.83+7.),c=fb(q*2.9+1.),e=vn(q*47.); G g;
#if ARENA>0
  return nil(); /* (an arena lays its own floor: arena()) */
#else
  const float P=4.; vec2 ci=floor(p/P),cf=fract(p/P)*P-P*.5,ac=abs(cf); float k=h21(ci*1.7+uK.x+3.),B=.44,bx=P*.5-max(ac.x,ac.y),wn=P*.5-min(ac.x,ac.y); /* bx: into the band from the middle of it */
  if(bx<B){ /* the walnut band; where two cross, a square with a star */ bool cross_=wn<B; float jd,id; if(cross_){ vec2 v=vec2(P*.5-ac.x,P*.5-ac.y)*sign(cf); vec2 vv=(p-(floor(p/P+.5)*P)); g=nil(); float vv1; g.c=marble(p,k+.37,vec3(.050,.011,.018),vec3(.115,.022,.038),vec3(.200,.050,.070),vec3(.42,.27,.16),.7,vv1); g.g=.80; float fa,s8=starOf(vv,8.,B*.90,B*.36,fa); float in_=sm(.004,-.006,s8); vec3 gm=mix(uP[12],uP[11],fa*.85); g.c=mix(g.c,gm*(.75+.4*c),in_); g.k=in_*.92; g.g=mix(g.g,.74,in_); g.h+=.010*in_*(1.-sm(.0,.06,-s8))*0.+.006*in_; float ed=B-max(abs(vv.x),abs(vv.y)); inlay(g,ln(ed-.045,.018,px),p,.1); }
    else { bool hz=ac.x<ac.y; vec2 u=hz?p:p.yx; float vv=(hz?ac.y:ac.x)-(P*.5-B); /* three staves along it */ float y=(P*.5-max(ac.x,ac.y))*(sign(hz?cf.y:cf.x)); float st=floor((y+B)/(B*.6667)),fy=fract((y+B)/(B*.6667)),L=1.7,sl=u.x/L+.37*st+h11(ci.x*3.+ci.y*7.+st)*.0,il=floor(sl); id=h21(vec2(il+st*13.,floor((hz?p.y:p.x)/P+.5)*3.1+(hz?0.:50.))); jd=min(min(fy,1.-fy)*B*.6667,min(fract(sl),1.-fract(sl))*L); g=nil(); g.c=wood(vec2(0.,(fy-.5)*B*.6667),u.x,id); g.g=.60-.25*b; g.h=.004*(id-.5)-.010*sm(.012,.003,jd); g.c*=1.-.60*sm(.012,.003,jd); }
    /* its two lines of gold */ if(!cross_){ inlay(g,ln(B-bx-.050,.020,px)+ln(B-bx-.105,.007,px),p,.25); } }
  else { /* the coffer: marble in four slabs round a small one, or a field of staves, or a page that has been written on */ float ty=h11(k*13.7),in_=bx-B; float jd=9.,id=k;
    if(ty<.26){ g=nil(); g.c=parquet(p,.235,jd,id); g.g=.62-.24*b; g.h=.005*(id-.5)-.009*sm(.010,.002,jd); g.c*=1.-.58*sm(.011,.003,jd); }
    else { vec2 v=rot(.7854)*cf; float S=.62,dq=max(abs(cf.x)+abs(cf.y),0.)-S*1.4142*.5*1.4142; bool mid=dq<0.; vec2 sg=vec2(cf.x>0.?1.:0.,cf.y>0.?1.:0.); id=mid?k*3.1:h21(ci*3.1+sg+uK.x); float dj=mid?-dq*.7071:min(dq*.7071,min(ac.x,ac.y)); jd=dj; g=floor0(p,ci,id,0.); if(mid){ float vv1; g.c=marble(p,k+.7,vec3(.040,.018,.016),vec3(.085,.040,.030),vec3(.160,.090,.060),vec3(.45,.30,.16),.8,vv1); vec2 e=eyeOf(cf,.44,.026); inlay(g,max(e.x,e.y),p,.12); } else g.c*=.86+.28*h11(id*7.7); g.h+=(h11(id*5.1)-.5)*.010+dot(cf-vec2(sg*2.-1.),vec2(h11(id*3.)-.5,h11(id*9.)-.5))*.008; g.h-=.018*sm(.012,.003,jd); g.c*=1.-.62*sm(.013,.004,jd); inlay(g,mid?ln(jd-.040,.013,px):0.,p,.1);
      /* a hand has written on it: brown ink, in some places it still runs */ if(!mid&&ty>.70){ vec2 u=rot(-.10+.2*h11(k*3.))*cf; u=vec2(u.x*8.2,u.y*4.4); float s=script(u,k*50.)*sm(.10,.30,in_)*sm(.30,.52,fs(p*.9+k*9.)); g.c=mix(g.c,vec3(.040,.018,.030),s*.62); g.g=mix(g.g,.5,s); float al=s*step(.90,ty)*sm(.52,.66,fs(p*.6+44.)); g.e=max(g.e,al*.62); g.w=max(g.w,step(.01,al)); } }
    g.c*=1.-.22*sm(.10,.0,in_); g.h-=.006*sm(.03,.0,in_); }
  /* age: slabs that have cracked, corners gone, worn dull where feet go */ { float ar=sm(.56,.72,fs(q*.23+15.)+.12*(c-.5)); float ck=net(q,.85,.020,5.)*ar*(1.-g.k); g.h-=.020*ck; g.c*=1.-.55*ck; g.c*=.86+.24*sm(.25,.75,fs(q*.47+61.)); g.c=mix(g.c,g.c*vec3(1.10,.96,.80),sm(.5,.8,fs(q*.31+81.))*.5); }
  runner(g,p,l.pd,l.E,l.wd);
#endif
  /* ink */ { float iv=fs(q*.36+51.)+.10*(b-.5),lv=(iv-.700)*.42; vec2 dq=q*1.15,di=floor(dq),df=fract(dq)-.5-(h22(di+3.)-.5)*.5; float dr=h21(di+17.); if(dr>.935){ float a=atan(df.y,df.x),rr=.05+.16*fract(dr*37.); lv=max(lv,(rr*(1.+.07*sin(a*3.+dr*90.)+.05*sin(a*7.+dr*50.))-length(df))/1.15*.8); }
#if ARENA==1
    lv-=.030;
#endif
    if(lv>-.09)ink(g,q,lv,sm(.70,.74,iv)*.9+.1); }
  /* dust */ g.c=mix(g.c,uP[10]*.45,sm(.62,.85,fs(q*.9+71.)+.2*(c-.5))*.16*(1.-g.m)); g.g-=.14*sm(.55,.80,fs(q*.7+91.)); return g; }
`, `
/* ---- THE SILVER BINDERY: white marble veined with grey, silver let in in circles that touch; beds of the presses in black iron, type still set in them; quicksilver spilled, standing in beads and pools ---- */
vec3 iron(vec2 p,float k,out float h,out float gl){ float n=fs(p*.9+k*31.),br=vn(p*vec2(2.,53.)+k*9.),e=vn(p*57.); vec3 c=mix(uP[0],uP[1],sat(.20+.70*(n-.2)+.22*(br-.5))); h=.0016*(br-.5)-.008*sm(.66,.86,vg(p*1.7+k*5.)); gl=.62-.20*n; return c*(.88+.24*e); }
G plate(vec2 p,vec2 lp,vec2 s,float k){ G o=nil(); float h,gl; o.c=iron(p,k,h,gl); o.h=h+.030; o.g=gl; o.k=.80; vec2 a=s-abs(lp); float d=min(a.x,a.y); o.h-=.020*sm(.030,.0,d); o.c=mix(o.c,uP[2]*.75,sm(.030,.010,d)*.35); vec2 bq=vec2(a.x,a.y)-.13; float b=length(bq); o.h+=.018*dome(b,.050); o.c*=1.-.4*sm(.075,.050,b)*step(.05,b);
  float in_=d-.26; if(in_>.0){ o.h-=.026*sm(.0,.02,in_); o.c*=.80; /* the forme: rows of type, standing, mirrored; some sorts fell out */ vec2 u=vec2(-lp.x,lp.y)/vec2(.135,.185); vec2 i=floor(u),f=fract(u)-.5; float hh_=h21(i+k*9.),row=h11(i.y*3.3+k); bool on=hh_>.12&&row>.16; if(on){ float bd=min(.5-abs(f.x),.5-abs(f.y)); float bo=sm(.03,.09,bd); o.h+=.030*bo; vec3 lead=mix(vec3(.10,.11,.13),vec3(.33,.36,.41),.35+.5*h21(i*1.7+k)); o.c=mix(o.c,lead*(.55+.5*bo),bo); float gy=glyph(vec2(u.x,u.y),k*31.); o.h+=.016*gy; o.c=mix(o.c,uP[2]*.92,gy*.65); o.c=mix(o.c,vec3(.012,.012,.022),gy*step(.52,vn(lp*1.7+k))*.92); o.g=mix(o.g,.72,bo); } }
  return o; }
void merc(inout G g,vec2 q,float lv){ float k=sm(-.004,.004,lv); g.c*=1.-.42*sm(-.07,.0,lv)*(1.-k); if(k<=0.)return; float z=sqrt(sat(1.-pow(1.-sat(lv/.085),2.))); G o=nil(); o.c=vec3(.42,.46,.53); o.h=max(g.h,.0)*.4+.004+.055*z+.010*(fs(q*1.7+3.)-.5)*z; o.g=.995; o.k=1.; lay(g,o,k); }
#if ARENA==2
G loam(vec2 p,L l){ return nil(); }
#else
G loam(vec2 p,L l){ vec2 q=p+uK.x; float px=uO.z,b=fs(q*.83+7.),c=fb(q*2.9+1.),v; G g=nil(); const float P=3.; vec2 ci=floor(p/P),cf=(fract(p/P)-.5)*P,nd=floor(p/P+.5),nf=p-nd*P; float k=h21(ci*1.7+uK.x+3.),kn=h21(nd*2.3+uK.x+7.),r=length(nf); const float Rr=1.30;
  bool disc=r<Rr; float id=disc?kn*5.+2.:k*9.; vec3 lo=uP[3],mi=uP[4],hi=uP[5]; if(disc&&kn>.45){ lo=vec3(.085,.105,.155); mi=vec3(.150,.180,.250); hi=vec3(.235,.275,.360); } g.c=marble(p,id,lo,mi,hi,vec3(.115,.130,.170),1.,v); g.c*=.90+.18*h11(id*7.3); g.g=.80-.16*b-.08*v; g.h=-.0022*v+(h11(id*3.1)-.5)*.007;
  float jd; if(disc){ jd=Rr-r; } else { jd=min(r-Rr,min(P*.5-abs(abs(cf.x)-P*.5)>0.?9.:9.,9.)); vec2 ax=abs(cf); float gj=min(ax.x,ax.y); jd=min(jd,gj); }
  g.h-=.016*sm(.010,.003,jd); g.c*=1.-.45*sm(.012,.003,jd);
#if ARENA!=2
  /* the bed of a press lies where a coffer should */ { vec2 pc=floor(p/6.+.5); float kp=h21(pc*3.3+uK.x+11.); vec2 c0=pc*6.+vec2(h11(kp*7.)-.5,h11(kp*9.)-.5)*1.4,lp=p-c0,s=kp<.5?vec2(1.55,1.10):vec2(1.10,1.45); L lc=land(c0); if(kp<.44&&lc.E>1.5){ vec2 a=s-abs(lp); float d=min(a.x,a.y); if(d>-.16){ g.c*=1.-.45*sm(-.16,.0,d); if(d>0.){ g=plate(p,lp,s,kp*40.); } } disc=false; jd=9.; r=9.; } }
#endif
  if(g.k<.5){ inlay(g,ln(r-Rr,.022,px)+ln(r-Rr+.10,.008,px),p,.05); if(kn>.45){ float fa,st=starOf(nf,kn>.75?6.:12.,.92,kn>.75?.30:.62,fa); inlay(g,ln(st,.012,px),p,.1); inlay(g,ln(r-.30,.012,px)+sm(.075,.060,r),p,.1); } else if(r<Rr-.12){ /* moons: a phase in every pale disc */ float ph=floor(kn/.45*5.)-2.; float m1=.40-r,m2=.40-length(nf-vec2(ph*.17,0.)); float m=ph==0.?m1:min(m1,-m2); inlay(g,sm(.0,.010,m),p,.05); inlay(g,ln(r-.52,.008,px),p,.1); } vec2 ax=abs(cf); inlay(g,(ln(min(ax.x,ax.y),.009,px))*step(Rr,r),p,.05); }
  /* cracks with silver run into them: here what broke is mended so */ { float ar=sm(.58,.70,fs(q*.21+15.)+.10*(c-.5))*(1.-g.k); float ck=net(q,.62,.026,5.)*ar; g.h-=.010*ck; g.c=mix(g.c,uP[12]*.9,ck*.85); g.k=max(g.k,.9*ck); g.g=mix(g.g,.8,ck); }
  g.c*=.88+.20*sm(.25,.75,fs(q*.43+61.));
  /* thin ink, blue-grey, from the presses: smears of a roller */ { float a=sm(.62,.74,fs(q*vec2(.35,.9)+31.)+.10*(vn(q*vec2(2.,17.))-.5)); g.c=mix(g.c,g.c*vec3(.52,.56,.70),a*.55*(1.-g.k)); }
  /* quicksilver */ { float iv=fs(q*.33+44.)+.08*(b-.5),lv=(iv-.712)*.60; for(int s=0;s<2;s++){ float f=s==0?1.3:3.1; vec2 dq=q*f+float(s)*9.,di=floor(dq); float dr=h21(di+7.); if(dr>(s==0?.955:.965)-.20*sm(.58,.70,iv)){ vec2 df=fract(dq)-.5-(h22(di+3.)-.5)*.45; float rr=(.10+.17*fract(dr*37.)); lv=max(lv,(rr-length(df*vec2(1.,1.+.3*h11(dr*9.))))/f*(s==0?1.:1.6)); } }
#if ARENA==2
    lv-=.05;
#endif
    merc(g,q,lv); }
  return g; }
#endif
`, `
/* ---- THE ASCENT: marble that was cloud, laid in scales like a wing, a line of rose gold round each and light in the joint behind it; petals of a rose in every seventh ---- */
float ball(vec2 q){ vec2 i=floor(q),f=fract(q); float s=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.7+.15; float R=.62+.34*h21(i+g+5.),d=length(g+o-f)/R; float z=1.-d*d; if(z>0.)s=max(s,sqrt(z)*R)+.18*z*z*R; } return s; }
G puff(vec2 q,float hi){ /* cloud lying on the floor: soft heads on heads */ G o=nil(); vec2 w=q+.18*(vec2(vg(q*1.6),vg(q*1.6+9.))-.5); float a=ball(w*.92),b=ball(w*2.1+7.),z=1.-exp(-1.25*max(0.,a*.80+b*.42*sm(.0,.4,a)+.10*(fb(q*4.)-.5))); o.h=hi*z; o.c=mix(vec3(.50,.34,.40),vec3(.84,.75,.73),sm(.10,.78,z)); o.g=.04; o.m=1.; return o; }
G loam(vec2 p,L l){ vec2 q=p+uK.x; float px=uO.z,b=fs(q*.83+7.),c=fb(q*2.9+1.),v; G g=nil();
#if ARENA==3
  float r0=length(p),a0=atan(p.x,-p.y)/6.28318,W=2.05,ri=floor(r0/W),nn=max(6.,ri*8.+4.); const float S=1.30; vec2 cc=vec2(0.); float jr=-1.,id=0.; for(int j=0;j<5;j++){ float rr=(floor(r0/1.0)+2.-float(j))*1.0; if(rr<1.5)break; float n=floor(6.28318*rr/(2.*S*.86)),of=.5*mod(floor(r0/1.0)+2.-float(j),2.); float i=floor(a0*n-of+.5)+of,an=i/n*6.28318; vec2 o=rr*vec2(sin(an),-cos(an)); float d=length(p-o); if(d<S){ cc=p-o; jr=d; id=h21(vec2(i,rr)*1.7+3.); break; } }
  if(jr<0.){ jr=S*.5; id=.3; }
#else
  const float S=1.42; vec2 cc=vec2(0.); float jr=S*.5,id=.3; float dy=S*.62,j0=floor(p.y/dy)+2.; for(int j=0;j<5;j++){ float J=j0-float(j),of=mod(J,2.)*S; float i=floor((p.x-of)/(2.*S)+.5); vec2 o=vec2(i*2.*S+of,J*dy); float d=length(p-o); if(d<S){ cc=p-o; jr=d; id=h21(vec2(i,J)*1.7+uK.x+3.); break; } }
#endif
  float u=jr/S,ro=step(ARENA==3?.90:.82,h11(id*7.)); vec3 lo=uP[3],mi=uP[4],hi=uP[5]; if(ro>.5){ lo=vec3(.36,.17,.22); mi=vec3(.50,.26,.31); hi=vec3(.62,.38,.42); } g.c=marble(p,id*9.,lo,mi,hi,vec3(.44,.25,.25),.55,v); g.c*=.88+.20*h11(id*3.7); g.g=.70-.18*b; g.h=.020*(1.-u)*0.+(h11(id*5.)-.5)*.006+.012*sm(.55,1.,u)-.002*v;
  float jt=S-jr; /* light behind each scale's rim */ g.h-=.030*sm(.022,.004,jt); g.e=sm(.024,.010,jt)*(.30+.55*sm(.35,.65,fs(q*.33+9.))); g.w=step(.62,h11(id*21.)); g.c=mix(g.c,uP[8]*.7,sm(.024,.010,jt)*.6);
  inlay(g,ln(jt-.075,.021,px)+ln(jt-.135,.007,px),p,.04); { float an=atan(cc.x,-cc.y),r2=jr; if(ro>.5){ /* a rose of light lines */ float pe=r2-(.74+.10*cos(an*8.)); inlay(g,ln(pe,.012,px),p,.05); float p2=r2-(.42+.07*cos(an*8.+3.1416)); inlay(g,ln(p2,.011,px)+sm(.085,.07,length(cc-vec2(0.,-.95))),p,.05); } else { /* the quills of a feather */ float ry=abs(fract(an/6.28318*22.+.5)-.5)/22.*6.28318*r2; g.h-=.005*sm(.020,.004,ry)*sm(.60,.80,r2)*step(r2,S-.17); g.c*=1.-.13*sm(.022,.004,ry)*sm(.60,.80,r2)*step(r2,S-.17); } }
  { float ar=sm(.60,.72,fs(q*.21+15.)); float ck=net(q,.60,.020,5.)*ar*(1.-g.k); g.h-=.012*ck; g.c*=1.-.28*ck; g.e=max(g.e,ck*.30); } g.c*=.90+.17*sm(.25,.75,fs(q*.41+61.)); g.c=mix(g.c,g.c*vec3(1.06,.90,.92),sm(.45,.75,fs(q*.27+81.))*.6);
  /* thin cloud creeping over it from the edges */ { float w=sm(1.7,.3,l.E)*.55+sm(-1.1,.0,l.wd)*.6+fs(q*.42+31.)*.95-.60+.14*(c-.5);
#if ARENA==3
    w=sm(2.6,.8,l.E)*.5+fs(q*.42+31.)*.9-.72;
#endif
    if(w>.0){ G o=puff(q*1.05,.13*sm(.0,.5,w)); float k=sm(.02,.42,w)*.88; o.h+=g.h*.3; o.c=mix(o.c,g.c*1.08,.18); g.e*=1.-.6*k; lay(g,o,k); } }
  return g; }
` ];
  /* what is laid into a floor (uMk: x, y, size, kind): 1 a rose of the winds / a moon in type / a halo, 2 a window one looks down through, 3 the eye / a basin of quicksilver */
  const MARKS = `
G flat0(vec2 p,float k){ G o=nil(); float v;
#if SEC==0
  o.c=marble(p,k*3.7+.3,vec3(.050,.011,.018),vec3(.115,.022,.038),vec3(.190,.046,.066),vec3(.42,.27,.16),.7,v);
#elif SEC==1
  o.c=marble(p,k*3.7+.3,vec3(.120,.140,.190),vec3(.200,.230,.300),vec3(.31,.35,.43),vec3(.50,.54,.60),.8,v);
#else
  o.c=marble(p,k*3.7+.3,vec3(.36,.17,.22),vec3(.50,.26,.31),vec3(.62,.38,.42),vec3(.62,.40,.34),.6,v);
#endif
  o.g=.80; return o; }
void marks(vec2 p,inout G g,L l){
#if ARENA==0
  float px=uO.z; for(int i=0;i<16;i++){ vec4 k=uMk[i]; if(k.w<.5)break; vec2 v=p-k.xy; float r,a,S=k.z; ringd(v,r,a); float id=h11(k.x*3.1+k.y*7.7); if(r>S+.10)continue; g.c*=1.-.35*sm(S+.10,S,r)*step(S,r); if(r>S)continue; G o=flat0(p,id*9.+2.); o.h+=.016-.016*sm(.03,.0,S-r);
    if(k.w<1.5){
#if SEC==0
      /* a rose of the winds */ lay(g,o,1.); inlay(g,ln(r-S+.07,.026,px)+ln(r-S+.16,.009,px),p,.1); float R1=S-.34,fa,s2=starOf(rot(.3927)*v,8.,R1*.80,R1*.30,fa); if(s2<0.){ g.c=mix(uP[3],uP[5],fa)*.85; g.g=.7; g.k=0.; } inlay(g,ln(s2,.010,px),p,.1); float s1=starOf(v,8.,R1,R1*.26,fa); float four=step(.5,fract(a*4.+.25)); if(s1<0.){ g.c=mix(uP[11],uP[12]*1.1,fa); g.k=.92; g.g=.76; g.h+=.006; } inlay(g,ln(r-R1*.18,.03,px),p,.0); float gy=glyph(vec2(a*floor(6.28318*(S-.25)/.17),(r-S+.25)/.15+.5),id*40.)*step(abs(r-S+.25),.075); inlay(g,gy,p,.1);
#elif SEC==1
      /* two rings of type, a moon between */ lay(g,o,1.); inlay(g,ln(r-S+.06,.030,px)+ln(r-S*.62,.020,px)+ln(r-S*.66,.007,px),p,.05); float gy=glyph(vec2(a*floor(6.28318*S*.80/.26),(r-S*.80)/.24+.5),id*40.)*step(abs(r-S*.80),.12); inlay(g,gy,p,.05); float m=min(S*.44-r,length(v-vec2(S*.16,-S*.04))-S*.36); inlay(g,sm(.0,.012,m),p,.0); float fa,st=starOf(v-vec2(S*.20,-S*.02),6.,S*.17,S*.06,fa); inlay(g,sm(.004,-.004,st),p,.0);
#else
      /* a halo: rings, rays between, feathers */ lay(g,o,1.); inlay(g,ln(r-S+.06,.030,px)+ln(r-S*.70,.022,px)+ln(r-S*.36,.020,px),p,.0); float ra=tick(a,r,32.,.010)*step(S*.72,r)*step(r,S-.10)*(mod(floor(a*32.+.5),2.)<.5?1.:step(r,S*.86)); inlay(g,ra,p,.0); float fe=abs(fract(a*12.)-.5)*2.,fl=r-S*(.40+.26*sqrt(max(0.,1.-fe*fe))); if(r>S*.37&&fl<0.){ g.c=mix(uP[4],uP[5],.5+.5*fe)*.98; g.h+=.010*(1.-fe); } inlay(g,ln(fl,.009,px)*step(S*.37,r),p,.0); if(r<S*.33){ g.e=.55*sm(.0,.05,S*.33-r); g.c=uP[8]; g.w=0.; g.h-=.02; float fa,st=starOf(v,8.,S*.31,S*.12,fa); if(st<0.){ g.c=uP[12]; g.k=.92; g.e=0.; g.h+=.035; g.g=.78; } }
#endif
    } else if(k.w<2.5){
      /* a round window in the floor, ribs of metal, and under it the library goes on */ o.h+=.018; float in_=S-.20-r; if(in_>0.){ o=nil(); o.i=1.; o.g=.97; o.h=-.004+.010*sm(.0,.5,in_); float rb=max(sm(.030,.022,abs(r-S*.42)),tick(a,r,8.,.022)*step(S*.42,r)); rb=max(rb,sm(.045,.036,r)); rb=max(rb,ln(starOf(v,8.,S*.42,S*.18,o.b),.016,px)*step(r,S*.42)); o.b=0.; if(rb>.5){ o.i=0.; o.c=mix(uP[11],uP[12],.7)*(.7+.4*vn(p*9.)); o.k=.92; o.g=.76; o.h=.026; } } lay(g,o,1.); inlay(g,ln(r-S+.17,.030,px)+ln(r-S+.045,.015,px),p,.05); }
    else {
#if SEC==1
      /* a basin of quicksilver in a kerb */ o.h+=.045-.03*sm(.04,.0,min(S-r,r-S+.30)); lay(g,o,1.); inlay(g,ln(r-S+.15,.020,px),p,.0); if(r<S-.30){ g=nil(); g.c=vec3(.42,.46,.53); g.k=1.; g.g=.998; g.h=.004+.012*sin(r*13.-1.5*vn(p*2.))*sm(S-.3,S*.2,r)*.45; }
#else
      /* the eye, in rays */ lay(g,o,1.); inlay(g,ln(r-S+.06,.026,px),p,.1); vec2 e=eyeOf(v,S*.60,.040); float ra=tick(a,r,24.,.012)*step(r,S-.14)*(mod(floor(a*24.+.5),2.)<.5?1.:step(r,S*.80)),al=length(vec2(abs(v.x),abs(v.y)+.62*S*.60))/(S*.60)-1.177; inlay(g,ra*step(.10,al),p,.1); if(al<0.){ g.c=mix(uP[4],uP[5],.6); g.k=0.; g.g=.8; } inlay(g,e.x,p,.0); if(e.y>.0){ g.c=mix(g.c,vec3(.010,.007,.020),e.y); g.g=.97; } float ir=r/(S*.60); if(ir<.29&&ir>.17){ g.c=mix(uP[11],uP[12],.4+.6*vn(vec2(a*40.,r*9.))); g.k=.9; g.g=.8; }
#endif
    }
  }
#endif
}
`;
  const GROUND = `
void arena(vec2 p,inout G g,L l);
vec3 leather(float k){ float a=h11(k*23.7)*7.;
#if SEC==0
  return a<2.?vec3(.140,.020,.048):a<3.?vec3(.028,.042,.095):a<4.?vec3(.036,.075,.048):a<5.?vec3(.160,.082,.026):a<6.?vec3(.062,.034,.110):vec3(.110,.028,.020);
#elif SEC==1
  return a<2.2?vec3(.050,.075,.150):a<4.?vec3(.50,.54,.62):a<5.2?vec3(.200,.250,.360):a<6.?vec3(.110,.100,.190):vec3(.340,.300,.420);
#else
  return a<3.?vec3(.62,.50,.53):a<4.6?vec3(.58,.29,.38):a<5.6?vec3(.42,.32,.52):vec3(.66,.42,.34);
#endif
}
G ground(vec2 p){ L l=land(p); vec2 q=p+uK.x; float n1=fs(q*.95+31.),n2=vn(q*3.3+5.),n3=vn(q*11.),px=uO.z; G g=loam(p,l); marks(p,g,l);
  /* the foot of what stands is darker */ { float t=sm(1.0,.25,l.tr+.3*(n1-.5)); g.c*=1.-.26*t; g.g-=.12*t; }
#if ARENA==0
  float w=l.wd+.10*(n1-.5);
  if(w>-1.){ g.c*=1.-.28*sm(-.75,-.1,w);
    /* a wall here is made of great books, lying shut on one another */ for(int i=0;i<1;i++){ float B=2.35,o0=31.; R r=slab(p+o0,B); vec2 rc=r.c-o0; float k2=h11(r.k*37.),wd=mix(land(rc).wd,l.wd,.18); float need=i==0?-.16:.20; if(wd+.16*(k2-.5)<need)continue; float n=1.+floor(k2*2.6),lift=i==0?0.:.30*n; vec2 lp=rot((h11(r.k*9.)-.5)*.16)*(p-rc),s=r.s-(.06+.05*k2); vec2 d2=s-abs(lp); float d=min(d2.x,d2.y); g.c*=1.-.45*sm(-.22,.0,d)*step(d,0.); if(d<0.)continue; G o=book(lp,s,r.k,leather(r.k)); o.h+=.015+(.30*n)+dot(lp,vec2(k2-.5,h11(r.k*5.)-.5))*.05; over(g,o,.010); }
#if SEC==2
    /* cloud has settled between them */ { G o=puff(q*1.0+3.,.34); float k=sm(-.9,.1,w)*sm(.34,.66,fs(q*.6+7.)+.2*(n2-.5)); o.h=o.h*(.5+.9*sm(-.7,.6,w))+.24*sm(-.3,.8,w)-.42*(1.-k); over(g,o,.12); }
#endif
  }
#endif
  arena(p,g,l);
  if(uK.y>.5){ /* the edge over the drop */
#if SEC==0
    /* the floor ends as an old floor does: whole slabs gone, staves sticking out; a curb of gold and walnut where it still holds */ R r=slab(p*vec2(1.,1.)+5.,1.5); float bay=step(ARENA==0?.60:.93,h11(r.k*7.)),E=l.E+.28+.05*(vg(q*.40+vec2(9.,50.))-.5)-bay*(.16+.30*h11(r.k*3.)+.10*vn(q*2.7)*step(.5,h11(r.k*13.))); if(E<=0.){ g=nil(); g.h=-9.; return g; }
    if(bay<.5&&E<.36&&l.wd<-.2){ float on=1.; G o=nil(); float y=E/.36; o.c=wood(vec2(0.,(fract(y*2.)-.5)*.18),(abs(p.x)+p.y)*1.0+p.x*.3,floor(y*2.)+h11(r.k)); o.h=.060-.035*sm(.06,.0,min(E,.36-E)); o.g=.60; o.c*=1.-.5*sm(.014,.0,abs(E-.18)); lay(g,o,on); inlay(g,ln(E-.30,.022,px)+ln(E-.055,.014,px),p,.15); } else if(bay>.5){ g.c=mix(g.c,g.c*1.5+.02,sm(.03,.0,E)*.5); g.h-=.03*sm(.14,.0,E); }
#elif SEC==1
    /* cut clean, a silver lip; a few bays broken */ R r=slab(p+5.,1.9); float bay=step(ARENA==0?.80:.96,h11(r.k*7.)),E=l.E+.30-bay*(.12+.20*vn(q*2.7)); if(E<=0.){ g=nil(); g.h=-9.; return g; }
    if(E<.46&&bay<.5&&l.wd<-.2){ G o=nil(); float v; o.c=marble(p,.7,vec3(.150,.175,.235),vec3(.235,.270,.345),vec3(.34,.38,.46),vec3(.60,.64,.70),.8,v); o.g=.82; o.h=.075-.05*sm(.10,.0,E)-.03*sm(.03,.0,.46-E); lay(g,o,1.); inlay(g,ln(E-.40,.020,px)+ln(E-.10,.045,px),p,.0); float gy=glyph(vec2((p.x+p.y*.93)/.20,(E-.25)/.17+.5),9.)*step(abs(E-.25),.085); inlay(g,gy,p,.25); } else if(bay>.5)g.c=mix(g.c,vec3(.7),sm(.03,.0,E)*.4);
#else
    /* it goes down in steps, each with a nosing of rose gold and light in its riser; cloud leans on them */ float E=l.E+.42+.10*(vg(q*.40+vec2(9.,50.))-.5); if(E<=0.){ g=nil(); g.h=-9.; return g; } const float TR=.30; if(E<TR*3.&&l.wd<-.2){ float s=floor(E/TR),f=E-s*TR,dn=(3.-s)*.115; G o=nil(); float v; o.c=marble(p,s*.31+.2,uP[3],uP[4],uP[5],vec3(.44,.25,.25),.5,v); o.g=.72; o.h=-dn-.018*sm(.03,.0,f); o.e=sm(.050,.0,TR-f)*.55; o.c=mix(o.c,uP[8]*.6,sm(.050,.0,TR-f)*.5); o.c*=1.-.20*sm(TR*.5,.0,TR-f)*(1.-o.e); lay(g,o,1.); inlay(g,ln(f-.050,.018,px),p,.0); float cl_=sm(.44,.62,fs(q*.62+90.)+.10*(n2-.5))*sm(1.2,.3,E); if(cl_>.0){ G c_=puff(q*1.7+40.,.24); c_.h+=-dn-.12+.10*cl_; c_.h-=.30*sm(.55,.0,cl_); over(g,c_,.10); } }
#endif
  }
  return g; }
void main(){ vec2 p=uO.xy+gl_FragCoord.xy*uO.z; G g=ground(p); o0=vec4(sqrt(clamp(g.c,0.,1.)),sat(g.m)); o1=vec4(g.h,g.g,g.e,sat(g.m)); o2=vec4(sat(g.i),sat(g.k),sat(g.w),sat(g.b)); gl_FragDepth=clamp(.5-g.h*.4,.0001,.9999); }
`;
  const LAND = nx => [`
L land(vec2 p){ vec2 u=(p-uX.xy)*uX.zw+.5/${nx}.; vec4 f=textureLod(uF,u,0.),h=textureLod(uH,u,0.); return L(-f.y,f.x,f.z,h.x,h.y,h.z,h.w); }
`, `
/* the Reading Circle: a round of 28 */
L land(vec2 p){ return L(14.05-length(p),-3.,-3.,9.,9.,0.,0.); }
`, `
/* the Spilled-Ink Chamber: a square of 26, its corners cut */
L land(vec2 p){ vec2 a=abs(p); return L(min(13.-max(a.x,a.y),(24.2-a.x-a.y)*.7071)+.0,-3.,-3.,9.,9.,0.,0.); }
`, `
/* the Final Archive: an octagon of 34 */
L land(vec2 p){ vec2 a=abs(p); return L(17.-max(max(a.x,a.y),(a.x+a.y)*.7071),-3.,-3.,9.,9.,0.,0.); }
`];
  const ARCOM = `
/* old gold (or silver: pal 11, 12), gone dark in places, let into a floor */
vec3 tarn(vec2 p){ float b=fb(p*3.1+3.),e=vn(p*27.); return mix(uP[11],uP[12],sat(.05+.95*b+.25*(e-.5)))*(1.-.55*sm(.60,.80,fs(p*1.1+77.))); }
void gild(inout G g,float k,vec2 p){ if(k<=.004)return; k*=1.-.75*sm(.66,.84,fs(p*1.9+13.)); g.c=mix(g.c,tarn(p),k); g.k=mix(g.k,.94,k); g.g=mix(g.g,.78,k); g.h+=.007*k; g.w*=1.-k; g.e*=1.-k; }
/* a slab: k its number, jd to its joint, uv its middle -.5 .. .5 ; joints that are really cut, an edge ground round, cracks, corners gone */
G slabG(vec2 p,float k,float jd,vec2 uv,vec3 lo,vec3 mi,vec3 hi,vec3 ve){ vec2 q=p+uK.x; float v,n1=fs(q*.31+5.),n3=vn(q*13.); G g=nil(); g.c=marble(p,k,lo,mi,hi,ve,.75,v); g.c*=.80+.42*h11(k*7.7); g.g=.86-.22*n1-.10*v; g.h=(h11(k*5.1)-.5)*.030+dot(uv,vec2(h11(k*3.)-.5,h11(k*9.)-.5))*.045-.0025*v+.0018*(n3-.5);
  g.h-=.055*sm(.045,.004,jd)+.016*sm(.16,.03,jd); g.c*=1.-.80*sm(.042,.012,jd); g.c+=hi*.55*sm(.030,.0,abs(jd-.075))*(.4+.6*n3); g.g=mix(g.g,.30,sm(.045,.015,jd));
  float ar=sm(.54,.68,fs(q*.21+15.)+.10*(n3-.5)),ck=net(q,.62,.030,5.)*ar; g.h-=.034*ck; g.c*=1.-.75*ck; float chp=ar*sm(.30,.05,jd)*sm(.60,.74,vg(q*1.9+7.)); g.h-=.030*chp; g.c=mix(g.c,hi*.9*(.7+.6*n3),chp*.55); g.g=mix(g.g,.22,chp); return g; }
void worn(inout G g,vec2 p,vec3 du){ vec2 q=p+uK.x; g.g-=.20*sm(.52,.80,fs(q*.44+91.))*step(g.g,.97); g.c=mix(g.c,du,sm(.62,.88,fs(q*.8+71.)+.2*(vn(q*13.)-.5))*.22*step(g.g,.97)*(1.-g.k)); g.b=0.; }
`;
  const ARENAS = ['\nvoid arena(vec2 p,inout G g,L l){}\n', ARCOM + `
/* the Reading Circle: rings of stone as green as a reading lamp's shade, nearly black, old gold between; a rose of the winds in walnut, oxblood and gold; a sentence round it; a carpet at the rim */
void arena(vec2 p,inout G g,L l){ float px=uO.z,r,a; ringd(p,r,a); float c=fb(p*3.+9.);
  { float W=1.55,rr=max(r-5.4,0.),ri=floor(rr/W),rf=rr-ri*W,n=16.+8.*floor(ri*.5),af=a*n+.5*mod(ri,2.),i=floor(af),uf=fract(af),jd=min(min(rf,W-rf),min(uf,1.-uf)*6.28318*r/n),k=h21(vec2(mod(i+n,n)+ri*7.,ri*3.+1.)); vec3 lo=vec3(.0050,.0105,.0085),mi=vec3(.0140,.0295,.0235),hi=vec3(.036,.066,.050),ve=vec3(.105,.090,.045); if(k>.82){ lo=vec3(.013,.004,.007); mi=vec3(.043,.010,.016); hi=vec3(.090,.024,.032); }
    g=slabG(p,k,jd,vec2(uf-.5,rf/W-.5),lo,mi,hi,ve); if(mod(ri,2.)<.5)gild(g,ln(jd-.22,.016,px)*step(.30,k),p); else if(k>.90||k<.10){ vec2 e=eyeOf(vec2((uf-.5)*6.28318*r/n,rf-W*.5),.50,.026); gild(g,max(e.x,e.y),p); } }
  /* the round in the middle */ if(r<5.95){ G o=nil(); float v; o.c=marble(p*.9,.41,vec3(.0045,.0080,.0070),vec3(.0110,.0210,.0175),vec3(.027,.048,.038),vec3(.115,.095,.045),.9,v); o.g=.90; o.h=.004-.002*v; lay(g,o,1.); if(r>5.05){ g.c=vec3(.0060,.0045,.0060)*(1.+c); g.g=.92; } gild(g,ln(r-5.86,.040,px)+ln(r-5.08,.034,px)+ln(r-5.20,.010,px)+ln(r-5.73,.010,px),p); gild(g,glyph(vec2(a*60.,(r-5.465)/.42+.5),5.)*step(abs(r-5.465),.21),p); }
  /* the rose: its four long points reach over the rings */ float fa,jd,id; float s2=starOf(rot(.7854)*p,4.,6.9,1.5,fa); if(s2<0.&&r>.9){ float v; vec3 k2=marble(p*1.3,.4,vec3(.020,.004,.007),vec3(.058,.011,.018),vec3(.110,.028,.034),vec3(.20,.10,.05),.7,v); g.c=k2*(.62+.60*fa); g.k=0.; g.g=.84; g.h=.014; g.e=0.; } gild(g,ln(s2,.030,px)*step(.9,r),p); gild(g,ln(s2+.16,.010,px)*step(s2,0.)*step(.9,r),p);
  float s1=starOf(p,4.,9.6,1.85,fa); if(s1<0.){ vec3 w=parquet(p,.22,jd,id); g.c=w*(.38+.34*fa)*(1.-.5*sm(.012,.003,jd)); g.k=0.; g.g=.72; g.h=.018-.010*sm(.011,.002,jd); g.w=0.; } gild(g,ln(s1,.036,px),p); { float z=sm(.010,-.010,s1+.30)*fa; gild(g,z*.80,p); }
  if(r<1.62){ G f=nil(); f.c=vec3(.0060,.0045,.0060)*(1.+c); f.g=.93; f.h=.022; lay(g,f,1.); gild(g,ln(r-1.54,.050,px)+ln(r-1.34,.012,px)+tick(a,r,32.,.014)*step(1.38,r)*step(r,1.50),p); vec2 e=eyeOf(p,1.08,.055); gild(g,e.x,p); if(e.y>0.){ g.c=mix(g.c,vec3(.004,.003,.009),e.y); g.g=.985; g.k*=1.-e.y; } }
  /* the carpet at the rim */ { float d=min(r-11.55,13.45-r); g.c*=1.-.45*sm(-.22,.0,d); if(d>0.){ float th=vn(p*38.),n=fs(p*1.1+7.); G o=nil(); float u=a*46.,f=abs(fract(u)-.5)*2.,y=(r-12.5)/.62; float dm=f+abs(y)*.9; vec3 k1=mix(vec3(.030,.004,.009),vec3(.082,.013,.024),n); o.c=k1; o.c=mix(o.c,vec3(.010,.024,.020),sm(.62,.56,dm)*step(abs(y),1.)); float ln1=sm(.060,.03,abs(dm-.62))+sm(.05,.025,abs(dm-.30)); float bd=sm(.020,.012,min(abs(d-.10),abs(d-.24)))+sm(.016,.009,abs(d-.17-.035*sin(a*360.))); float gt=sat(max(ln1*step(abs(y),1.05),bd)); o.c=mix(o.c,vec3(.27,.165,.058),gt*.85); o.c*=.70+.55*th; o.c*=1.-.35*sm(.5,.8,fs(p*.7+21.)); o.g=.10+.12*gt; o.k=.25*gt; o.m=.85; o.h=.032-.030*sm(.05,.0,d)+.006*th; lay(g,o,1.); } }
  /* ink */ { float iv=fs(p*.42+51.+uK.x)+.10*(c-.5),lv=(iv-.735)*.42; if(lv>-.09&&r<11.3)ink(g,p,lv,.8); }
  worn(g,p,vec3(.050,.046,.034)); }
`, ARCOM + `
/* the Spilled-Ink Chamber: slate by moonlight, silver let in; a wheel of moons where the great press stood, four seats for the lecterns, a gutter of quicksilver round it all. Darker than the beast, lighter than its ink */
void arena(vec2 p,inout G g,L l){ float px=uO.z,r,a; ringd(p,r,a); vec2 ap=abs(p); float n3=vn(p*13.);
  { const float B=4.2; R s=slab(p+71.3,B); vec2 lp=p+71.3-s.c; float k=s.k; vec3 lo=vec3(.022,.028,.046),mi=vec3(.050,.063,.098),hi=vec3(.100,.122,.176),ve=vec3(.215,.245,.310); if(k>.86){ lo=vec3(.028,.031,.055); mi=vec3(.063,.070,.115); hi=vec3(.120,.132,.195); } else if(k<.22){ lo=vec3(.013,.018,.034); mi=vec3(.028,.038,.066); hi=vec3(.060,.077,.120); }
    g=slabG(p,k,s.d,lp/(s.s*2.),lo,mi,hi,ve); float M=min(s.s.x,s.s.y); if(h11(k*17.)>.60)gild(g,ln(s.d-.20,.014,px),p); if(M>.62){ float w=h11(k*29.); if(w>.84){ float d=length(lp),R1=min(M*.62,.95); float cr=max(d-R1,R1*.80-length(lp-vec2(R1*.36,-R1*.10))); gild(g,max(ln(d-R1*1.12,.014,px),sm(.010,-.010,cr)),p); } else if(w>.70){ float fa,st=starOf(lp,8.,min(M*.70,1.05),min(M*.25,.38),fa); gild(g,max(ln(st,.014,px),sm(.006,-.006,st)*fa*.85),p); } } }
  /* the gutter */ { float d=abs(l.E-1.15); if(d<.52){ G o=nil(); float v; o.c=marble(p,.3,vec3(.016,.021,.036),vec3(.034,.044,.072),vec3(.070,.088,.132),vec3(.20,.23,.29),.7,v); o.g=.88; o.h=.040-.03*sm(.06,.0,.52-d); lay(g,o,1.); gild(g,ln(d-.40,.022,px)+ln(d-.30,.030,px),p); if(d<.26){ g=nil(); float al=ap.x>ap.y?p.y:p.x; g.c=vec3(.42,.46,.53); g.k=1.; g.g=.997; g.h=-.055+.010*sin(al*6.+3.*vn(p*2.))*vn(p*1.3); } } }
  /* the wheel of moons */ if(r<3.75){ G o=nil(); float v; o.c=marble(p,.6,vec3(.010,.014,.027),vec3(.022,.030,.053),vec3(.048,.062,.100),vec3(.19,.22,.28),.8,v); o.g=.92; o.h=.008; lay(g,o,1.); gild(g,ln(r-3.64,.050,px)+ln(r-3.42,.012,px)+ln(r-2.02,.030,px)+tick(a,r,64.,.012)*step(3.46,r)*step(r,3.58),p); float f=(fract(a*8.+.5)-.5)/8.*6.28318*2.72; float i=mod(floor(a*8.+.5),8.),ph=(i-4.)*.15; vec2 v2=vec2(f,r-2.72); float m1=.48-length(v2),m2=.48-length(v2-vec2(ph,0.)); float m=i==0.?m1:i==4.?-abs(m1)+.02:min(m1,-m2); gild(g,max(sm(.0,.012,m),ln(m1,.012,px)),p); float fa,s=starOf(p,12.,1.88,1.02,fa); if(s<0.)g.c*=1.+.9*fa; gild(g,ln(s,.020,px),p); float s3=starOf(p,6.,1.15,.42,fa); if(s3<0.){ gild(g,1.,p); g.c*=.60+.45*fa; g.h+=.010; } }
  /* the lecterns' seats */ for(int i=0;i<4;i++){ vec2 o=6.5*vec2(i==0||i==3?-1.:1.,i<2?-1.:1.),v=p-o; float d,b; ringd(v,d,b); if(d<2.32){ G z=nil(); float vv; z.c=marble(p,float(i)*.27+.1,vec3(.060,.072,.105),vec3(.120,.140,.192),vec3(.205,.235,.300),vec3(.045,.055,.090),.7,vv); z.g=.86; z.h=.150-.065*step(2.10,d)-.03*sm(.05,.0,min(2.31-d,abs(d-2.10))); lay(g,z,1.); gild(g,ln(d-1.98,.032,px)+ln(d-1.42,.018,px)+glyph(vec2(b*44.,(d-1.70)/.34+.5),float(i)*3.+4.)*step(abs(d-1.70),.17),p); g.e=max(g.e,ln(d-2.215,.022,px)*.75); g.w=0.; } else g.c*=1.-.50*sm(2.75,2.30,d); }
  /* what was spilled when it all began: dry, a shade, no more (his own pools are black and wet) */ { float s=fs(p*.55+3.+uK.x),lv=(s-.66)*.35; for(int i=0;i<4;i++){ vec2 o=6.5*vec2(i==0||i==3?-1.:1.,i<2?-1.:1.); lv-=.3*sm(3.0,2.3,length(p-o)); } lv-=.3*sm(4.2,3.7,r)+.3*sm(2.1,1.7,l.E); if(lv>-.09){ g.c*=mix(1.,.52,sm(-.02,.03,lv+.03*(n3-.5))); g.c=mix(g.c,g.c*vec3(.86,.80,1.12),.6); g.g-=.25*sm(-.02,.03,lv); } }
  worn(g,p,vec3(.105,.115,.150)); }
`, ARCOM + `
/* the Final Archive: polished stone the colour of ink and aubergine, laid in rings of eight sides; tarnished gold let into it; from the feet of the eight books channels of wet ink run to his well (0, -9.95); a dead sun and a crescent at its middle */
const vec2 WELL=vec2(0.,-9.95);
float chan(vec2 p){ float d=abs(length(p-WELL)-4.35),r=length(p); d=min(d,abs(r-5.75)); /* the way between the two rings: they all but touch */ d=min(d,seg(p,vec2(0.,-5.75),vec2(0.,-5.60)));
  for(int i=0;i<8;i++){ float b=.3927+.7854*float(i)-1.5708; vec2 o=14.0*vec2(cos(b),sin(b)); bool up_=o.y<-2.; vec2 c=up_?WELL:vec2(0.); float R=up_?4.35:5.75; vec2 v=normalize(o-c),e=c+v*R,m=mix(o,e,.5)+vec2(-v.y,v.x)*(i%2==0?.55:-.55); d=min(d,min(seg(p,o,m),seg(p,m,e))); } return d; }
void arena(vec2 p,inout G g,L l){ float px=uO.z,r,a; ringd(p,r,a); vec2 q=p+uK.x,ap=abs(p); float n1=fs(q*.31+5.),n3=vn(q*13.),v;
  /* the slabs: rings of eight sides, each side cut in pieces that keep their size */ float oc_=max(max(ap.x,ap.y),(ap.x+ap.y)*.7071),W=2.125,ri=floor(oc_/W),rf=oc_-ri*W; float sd=floor(a*8.+.5),sa=sd*.7854; vec2 t=vec2(cos(sa),sin(sa)); float al=dot(p,t),hw=oc_*.4142; float n=max(1.,floor(ri*.85+.6)),u=(al/hw*.5+.5)*n,ui=min(floor(u),n-1.),uf=u-ui; float jd=min(min(rf,W-rf),min(uf,1.-uf)*hw*2./n),k=h21(vec2(ui+mod(sd+8.,8.)*13.,ri*7.+3.));
  g=nil(); vec3 lo=vec3(.0075,.0050,.0125),mi=vec3(.0230,.0125,.0310),hi=vec3(.0560,.0290,.0660),ve=vec3(.105,.060,.090); if(k>.84){ lo=vec3(.010,.004,.009); mi=vec3(.034,.010,.022); hi=vec3(.074,.022,.042); } else if(k<.20){ lo=vec3(.005,.005,.012); mi=vec3(.0145,.0125,.0315); hi=vec3(.036,.030,.066); }
  g.c=marble(p,k,lo,mi,hi,ve,.75,v); g.c*=.80+.42*h11(k*7.7); g.g=.86-.22*n1-.10*v; g.h=(h11(k*5.1)-.5)*.030+dot(vec2(uf-.5,rf/W-.5),vec2(h11(k*3.)-.5,h11(k*9.)-.5))*.045-.0025*v+.0018*(n3-.5);
  /* joints that are really cut, an edge ground round, dirt and a little old ink in them; slabs that cracked and sank */ g.h-=.055*sm(.045,.004,jd)+.016*sm(.16,.03,jd); g.c*=1.-.80*sm(.042,.012,jd); g.c+=hi*.55*sm(.030,.0,abs(jd-.075))*(.4+.6*n3); g.g=mix(g.g,.30,sm(.045,.015,jd)); { float ar=sm(.54,.68,fs(q*.21+15.)+.10*(n3-.5)),ck=net(q,.62,.030,5.)*ar; g.h-=.034*ck; g.c*=1.-.75*ck; float chp=ar*sm(.30,.05,jd)*sm(.60,.74,vg(q*1.9+7.)); g.h-=.030*chp; g.c=mix(g.c,hi*.9*(.7+.6*n3),chp*.55); g.g=mix(g.g,.22,chp); }
  /* a thin line of gold within every second ring */ if(mod(ri,2.)<.5&&ri>2.)gild(g,ln(jd-.26,.017,px)*step(.25,k),p); else if(k>.62&&ri>2.){ /* some slabs carry a sign */ vec2 cp=vec2((uf-.5)*hw*2./n,rf-W*.5); float s=k>.86?max(eyeOf(cp,.62,.030).x,eyeOf(cp,.62,.030).y):k>.74?glyph(cp/1.1+.5+floor(k*90.),7.):0.; gild(g,s*.9,p); }
  /* a border of writing: black, gold in it */ { float d=l.E-1.30; if(abs(d)<.62){ G o=nil(); float v2; o.c=marble(p*1.2,.3,vec3(.004,.003,.007),vec3(.010,.007,.014),vec3(.024,.017,.030),vec3(.10,.06,.08),.6,v2); o.g=.92; o.h=-.012; lay(g,o,1.); float gy=glyph(vec2(al/.62+sd*3.,d/.62+.5),3.)*step(abs(d),.31); gild(g,max(gy,ln(abs(d)-.52,.030,px)+ln(abs(d)-.41,.010,px)),p); } }
  /* the middle: a sun that went out, in onyx; its rays in old gold, a crescent */ if(r<5.30){ G o=nil(); float v2; o.c=marble(p*.9,.71,vec3(.0045,.0030,.0085),vec3(.0125,.0075,.0190),vec3(.031,.018,.040),vec3(.16,.09,.10),.9,v2); o.g=.93; o.h=.006-.002*v2; lay(g,o,1.); float fa,s1=starOf(p,16.,4.15,2.35,fa); if(s1<0.){ g.c=mix(g.c,mix(vec3(.030,.010,.022),vec3(.078,.022,.042),fa),.85); g.h+=.010; } gild(g,ln(s1,.022,px),p); float s2=starOf(rot(.19635)*p,8.,3.55,1.45,fa); if(s2<0.){ gild(g,.95*(.55+.45*fa),p); g.c*=.62+.38*fa; g.h+=.012; } gild(g,ln(r-5.12,.045,px)+ln(r-4.90,.014,px)+ln(r-4.26,.022,px)+tick(a,r,64.,.012)*step(4.96,r)*step(r,5.08),p); gild(g,glyph(vec2(a*44.,(r-4.58)/.42+.5),8.)*step(abs(r-4.58),.21),p); if(r<1.42){ G z=nil(); z.c=vec3(.003,.002,.006); z.g=.96; z.h=-.006; lay(g,z,1.); float cr=max(r-1.05,.86-length(p-vec2(.38,-.10))); gild(g,sm(.012,-.012,cr),p); } gild(g,ln(r-1.42,.045,px),p); }
  /* the seats of the books */ for(int i=0;i<8;i++){ float b=.3927+.7854*float(i)-1.5708; vec2 o=15.3*vec2(cos(b),sin(b)); vec2 e=vec2(1.75,1.05)-abs(p-o-vec2(0.,.12)); float d=min(e.x,e.y); if(d>-.35){ g.c*=1.-.55*sm(-.35,.0,d); if(d>0.){ G z=nil(); float v2; z.c=marble(p,float(i)*.13,mi*.6,hi*.55,hi*.95,ve,.7,v2); z.g=.82; z.h=.115-.05*sm(.07,.0,d); lay(g,z,1.); gild(g,ln(d-.13,.026,px)+ln(d-.20,.009,px),p); } } }
  /* his well: a kerb of gold and signs, the ink standing in it */ { float w=length(p-WELL),wa=atan(p.x-WELL.x,-(p.y-WELL.y))/6.28318; if(w<4.10){ G o=nil(); float v2; o.c=marble(p,.17,vec3(.004,.003,.008),vec3(.012,.007,.018),vec3(.030,.016,.036),ve*.8,.7,v2); o.g=.90; o.h=.014*sm(3.0,3.2,w); lay(g,o,1.); gild(g,ln(w-3.98,.038,px)+ln(w-3.10,.050,px)+tick(wa,w,48.,.012)*step(3.78,w)*step(w,3.93),p); gild(g,glyph(vec2(wa*34.,(w-3.48)/.44+.5),5.)*step(abs(w-3.48),.22),p); if(w<3.0){ g=nil(); g.c=vec3(.0040,.0026,.0085); g.g=.985; g.h=-.085+.009*sin(w*9.-1.4*vn(p*1.7))*sm(3.,1.,w); } } }
  /* the channels: cut deep, a thread of gold on either lip, ink that still runs in them and has come over in places */ { float c=chan(p)+.012*(vn(p*5.)-.5); if(length(p-WELL)>4.05){ gild(g,ln(c-.285,.020,px),p); float lip=sm(.235,.200,c); g.h=mix(g.h,-.075,lip); g.c=mix(g.c,vec3(.0040,.0026,.0085),lip); g.k*=1.-lip; if(c<.200){ g=nil(); g.c=vec3(.0044,.0028,.0100); g.g=.985; g.h=-.052+.006*(vg(p*2.3)-.5)+.010*sm(.10,.19,c); } float ov=(fs(q*.55+61.)-.655)*.9-max(c-.22,0.)*.62; if(ov>-.09&&c>.19)ink(g,q,ov,1.); } }
  /* dust, and the wear of long pacing */ g.g-=.20*sm(.52,.80,fs(q*.44+91.))*step(g.g,.97); g.c=mix(g.c,vec3(.060,.040,.052),sm(.62,.88,fs(q*.8+71.)+.2*(n3-.5))*.22*step(g.g,.97)*(1.-g.k)); g.b=0.; }
`];

  /* ======================= 2. the small things in the relief ======================= */
  const IVS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in float aM; layout(location=5) in vec4 aX; layout(location=7) in vec4 i0; layout(location=8) in vec4 i1; layout(location=9) in vec4 i2;
uniform vec4 uO,uV; /* 1 / the relief's size, the layer */ out vec3 vP; out vec2 vU; out vec4 vC,vX; flat out vec4 vI; flat out float vM; out float vZ; out vec3 vN;
void main(){ vec3 P=aP*i0.w; vec2 q=vec2(P.x*i1.x-P.y*i1.y,P.x*i1.y+P.y*i1.x); bool lies=aM>6.5; float z=(P.z+dot(q,i1.zw))*(lies?1.:.695)+i0.z; if(!lies)q.y*=.72; vZ=z; vN=vec3(aN.x*i1.x-aN.y*i1.y,aN.x*i1.y+aN.y*i1.x,aN.z); vP=aP; vU=aU; vC=aC; vX=aX; vI=i2; vM=aM; vec2 w=(q+i0.xy-uO.xy)/uO.z; gl_Position=vec4(w*uV.xy*2.-1.,-z*.8,1.); }`;
  const IFS = `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; in vec3 vP; in vec2 vU; in vec4 vC,vX; flat in vec4 vI; flat in float vM; in float vZ; in vec3 vN; uniform vec3 uP[14]; uniform vec4 uV;
`, IMAIN = `
void main(){ int m=int(vM+.5); float s=vI.w*61.; vec3 c=pow(vC.rgb,vec3(2.2))*vI.rgb; float h=vZ,g=.2,mt=0.,e=0.,hu=0.; float a=fb(vP.xy*4.+s),b=vn(vP.xy*31.+s);
  if(m==0){ /* gold, silver */ c=mix(uP[11],uP[12],sat(.25+.9*a)); mt=.92; g=.76; }
  else if(m==1){ /* glass, black with ink */ c=vec3(.016,.012,.030); g=.97; }
  else if(m==2){ /* a leaf of paper, written on */ c=mix(uP[10]*.75,uP[5]*1.05,sat(.35+.8*a)); float ln_=step(.42,fract(vU.y*8.))*step(.12,vU.x)*step(vU.x,.62+.34*h11(floor(vU.y*8.)+s))*step(.10,vU.y)*step(vU.y,.90)*step(.30,vn(vec2(vU.x*26.,floor(vU.y*8.)+s))); c=mix(c,vec3(.055,.030,.045),ln_*.72*step(.5,vX.z)); g=.16; }
  else if(m==3){ /* leather, tooled */ c*=.42+.62*a+.20*(b-.5); vec2 q=abs(vU-.5)*2.; float d=min(1.-q.x,(1.-q.y)*1.3),fr=sm(.045,.02,abs(d-.17)); fr=max(fr,sm(.16,.13,length((vU-.5)*vec2(1.,1.3)))*step(.4,vX.z)); fr*=step(.01,vX.z); c=mix(c,mix(uP[11],uP[12],.6),fr*.9); mt=fr*.9; g=mix(.42,.76,fr); }
  else if(m==4){ /* wood */ c*=.6+.7*vn(vec2(vP.x*7.+s,vP.y*60.)); g=.5; }
  else if(m==5){ /* wax */ c*=.85+.25*a; g=.55; }
  else if(m==6){ /* what burns */ c=uP[9]; e=.98; g=.4; }
  else if(m==7){ /* a quill, a feather, a petal */ c*=.75+.35*a+.20*sm(.3,.7,abs(fract(vU.y*13.+abs(vU.x-.5)*6.)-.5)*2.); g=.22; }
  else if(m==8){ /* quicksilver */ c=vec3(.70,.74,.80); mt=1.; g=.99; }
  else if(m==10){ c=uP[13]; e=.9; hu=1.; g=.5; }
  else if(m==11){ /* lead, iron */ c=mix(vec3(.10,.11,.13),vec3(.36,.39,.44),sat(.2+.9*a)); mt=.7; g=.6; }
  if(vN.z<.02||h<.002+.006*b)discard; o0=vec4(sqrt(clamp(c,0.,1.)),1.); o1=vec4(h,g,e,1.); o2=vec4(0.,mt,hu,1.); }`;

  /* ======================= 3. as the eye sees it ======================= */
  const VIEW = (sec, arena) => `#version 300 es
precision highp float; precision highp int;
#define SEC ${sec}
#define ARENA ${arena}
out vec4 oC; uniform sampler2D u0,u1,u2; uniform vec4 uO; /* corner (tiles), 1 / px, canvas height */ uniform vec4 uR; /* the relief's corner, 1 / its side in tiles */ uniform vec4 uZ; /* the highest point, a pixel of the relief (tiles), seed, void */
uniform vec3 uL,uKey,uSky,uGnd,uRim,uP[14]; uniform vec4 uGl[16]; uniform float uGn,uAm;
#define DEEP (SEC==2?.90:.80)
`, VMAIN = `
vec2 UV(vec2 p){return (p-uR.xy)*uR.zw;}
float H(vec2 p){return textureLod(u1,UV(p),0.).x;}
vec3 hueOf(float w){ return mix(uP[9],uP[13],w); }
/* the light a point gives */ vec3 emi(vec2 p,out float ht){ vec2 u=UV(p); vec4 b=textureLod(u1,u,0.); ht=b.x; if(b.z<.02||b.x<-2.)return vec3(0.); return hueOf(textureLod(u2,u,0.).z)*b.z; }
float pool(vec2 p){ vec2 q=mat2(.80,.60,-.60,.80)*(p+uZ.z); q+=1.4*vec2(vg(q*.31),vg(q*.31+9.)); return mix(.66,1.20,sm(.30,.70,fs(q*vec2(.12,.22)+vec2(4.,11.)))); }
/* what hangs over the land, as polished things see it */
vec3 env(vec2 q){ vec2 w=q+.35*vec2(vg(q*.21+3.),vg(q*.21+17.));
#if SEC==0
  /* candles in rings far above, shelves between */ float c=sm(.40,.80,fs(q*.16+40.)); vec2 f=fract(w*.42)-.5; float a=atan(f.y,f.x),r=length(f); float cd=sm(.05,.0,abs(r-.27))*pow(.5+.5*cos(a*8.),3.); return mix(vec3(.034,.026,.040),vec3(.105,.058,.034),c)+vec3(1.,.72,.38)*.95*cd*step(.35,h21(floor(w*.42)));
#elif SEC==1
  /* tall windows, silver bars */ vec2 f=vec2(w.x*.34+.05*w.y,w.y*.17); float wy=fract(f.y),wx=abs(fract(f.x)-.5); float s=sm(.30,.24,wx)*sm(.06,.14,wy)*sm(.94,.84,wy)*sm(.012,.030,abs(wx-.09)); return vec3(.080,.095,.130)+vec3(.86,.93,1.)*.62*s*(.6+.4*vn(w*.7));
#else
  /* cloud with the sun in it */ float c=sm(.30,.80,fs(w*.24+40.)); return mix(vec3(.30,.17,.24),vec3(1.,.80,.70),c)*.62+vec3(1.,.86,.62)*.25*sm(.75,.95,fs(w*.41+9.));
#endif
}
vec4 lump_(vec2 p){ vec2 i=floor(p),f=fract(p),lo=vec2(0.); float a=9.,b=9.,k=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.76+.12,r=g+o-f; float d=length(r); if(d<a){b=a;a=d;k=h21(i+g+.5);lo=-r;}else if(d<b)b=d; } return vec4((b-a)*.62,k,lo); }
vec3 hideC(float k){ float a=h11(k*23.7)*7.;
#if SEC==0
  return a<2.?vec3(.200,.030,.066):a<3.?vec3(.040,.060,.140):a<4.?vec3(.050,.105,.066):a<5.?vec3(.220,.115,.036):a<6.?vec3(.086,.050,.150):vec3(.150,.040,.028);
#elif SEC==1
  return a<2.2?vec3(.060,.090,.180):a<4.?vec3(.52,.56,.64):a<5.2?vec3(.230,.290,.410):a<6.?vec3(.130,.120,.220):vec3(.38,.34,.47);
#else
  return a<3.?vec3(.70,.57,.60):a<4.6?vec3(.64,.33,.42):a<5.6?vec3(.47,.36,.58):vec3(.72,.46,.37);
#endif
}
/* backs of books in a row: u along, v 0 (foot) .. 1 (head) */
vec3 backs(vec2 u,float sd,out float gold){ float i=floor(u.x),f=fract(u.x); float k=h11(i*3.7+sd),h=.72+.26*h11(i*7.1+sd); if(u.y>h||k<.05){ gold=0.; return vec3(.006,.004,.006); } float cz=sqrt(max(0.,1.-pow(abs(f*2.-1.),2.6))); vec3 c=hideC(k*9.+sd)*(.28+.95*cz); float y=u.y/h; float b=max(sm(.030,.012,abs(y-.14)),max(sm(.030,.012,abs(y-.80)),sm(.022,.008,abs(y-.70)))); b=max(b,step(.55,k)*sm(.10,.06,abs(y-.47))*sm(.75,.5,abs(f*2.-1.))*.8); gold=b*cz; return mix(c,mix(uP[11],uP[12],.75)*cz,b*.85); }
/* what one sees through a window in the floor */
vec3 under_(vec2 p){
#if SEC==0
  /* the library goes on below: shelf under shelf, a lamp far down */ vec3 c=vec3(0.); float s=0.; for(int i=0;i<4;i++){ float d=.30+.42*float(i); vec2 a=(p+vec2(0.,-d))*(1.+.34*float(i))+uZ.z*float(i+1); float y=a.y/.62,r=floor(y),v=1.-fract(y); float gl=0.; float ledge=step(.88,v); vec3 k=backs(vec2(a.x/.105+r*7.3,v/.88),r+float(i)*17.,gl); if(ledge>.5)k=mix(uP[0],uP[1],.7)*(.7+.5*vn(a*vec2(3.,40.))); float gap=step(.46,fract(a.x*.21+h11(r*3.1+float(i))*.9)); float open_=gap*step(.35,h11(r*5.7+float(i)*3.)); if(open_<.5||i==3){ c=k*mix(1.05,.20,float(i)/3.5)+vec3(1.,.55,.22)*.030*float(i); s=float(i); break; } } vec2 b=p+vec2(0.,-1.2)+uZ.z; vec3 l=cel(b*.9); c+=vec3(1.,.62,.26)*(.55*sm(.13,.0,l.x)+.10*sm(.7,.0,l.x)); return c;
#elif SEC==1
  /* quicksilver running through the works of the press */ vec2 a=p+vec2(0.,-.24)+uZ.z,b=p+vec2(0.,-.70)+uZ.z; float n=vn(vec2(b.x*1.2+1.4*vn(b*1.7),b.y*4.)); vec3 c=mix(vec3(.09,.14,.25),vec3(.56,.64,.86),pow(n,1.8)); vec2 aa=a+.35*vec2(sin(a.y*1.3),0.); vec2 gi=floor(aa/1.15+.5),gf=aa-gi*1.15-(h22(gi)-.5)*.34; float R=.24+.26*h21(gi),r=length(gf),an=atan(gf.y,gf.x),te=R+.030*sm(-.2,.2,sin(an*18.)); if(h21(gi+3.)>.35&&r<te){ float sp=step(.09,abs(fract(an/6.28318*5.)-.5)/5.*6.28318*r-.02); if(r>R*.74||r<R*.30||sp<.5){ c=mix(uP[0],uP[1],.6+.5*vn(gf*9.))*(.75+.5*sat(-gf.y/R)); c=mix(c,uP[12],sm(.02,.0,abs(r-R*.86))*.6); if(r<.05)c=vec3(.02); } } return c;
#else
  /* light, and cloud below it */ vec2 a=p+vec2(0.,-.30)+uZ.z,b=p+vec2(0.,-1.)+uZ.z; float n=fs(b*.9),m=fs(a*1.3+7.),m2=fs(a*2.9+17.); vec3 c=mix(vec3(.70,.42,.60),vec3(.95,.66,.62),sm(.25,.8,n)); float k=m*.65+m2*.35,kl=fs(a*1.3+7.+vec2(-.12,-.16))*.65+fs(a*2.9+17.+vec2(-.12,-.16))*.35; c=mix(c,mix(vec3(.60,.34,.52),vec3(.92,.77,.84),sat(.5+(k-kl)*6.)),sm(.44,.60,k)); return c*.92;
#endif
}
/* leaves of paper seen from their edge: al along, y down through th of them */
vec3 pages(float al,float y){ float l=vn(vec2(al*3.,y*190.)),w=vn(vec2(al*.9,y*47.)),s=vn(vec2(al*2.1+3.,y*7.)),t=vn(vec2(al*60.,y*160.)); vec3 c;
#if SEC==0
  c=mix(vec3(.180,.110,.050),vec3(.560,.405,.215),sat(.10+.55*l+.40*w)); c*=.72+.45*s; c=mix(c,vec3(.050,.028,.030),sm(.70,.85,vn(vec2(al*1.3+9.,y*3.)))*.7);
#elif SEC==1
  c=mix(vec3(.24,.27,.34),vec3(.62,.65,.70),sat(.10+.55*l+.40*w)); c*=.76+.38*s;
#else
  c=mix(vec3(.50,.31,.32),vec3(.90,.72,.66),sat(.10+.55*l+.40*w)); c*=.80+.32*s;
#endif
  return c*(.90+.2*t); }
/* the land cut through: floor on beams; and all of it lies on a book as large as an island. al along the cut, y below the deck; em the light, mt metal */
vec3 cutc(float al,float y,out float em,out float mt,out float hu){ em=0.; mt=0.; hu=0.; vec3 c; float n=vn(vec2(al*3.1,y*17.)); vec3 mk=mix(uP[11],uP[12],.6+.4*n);
#if SEC==0
  if(y<.070)c=mix(uP[3],uP[5],.35+.5*n)*(1.-.5*sm(.010,.0,y)); else if(y<.092){ c=mk; mt=.92; } else if(y<.245){ /* the ends of the beams */ float u=al*2.7,f=fract(u)-.5,i=floor(u); if(abs(f)<.30&&y<.225){ float r=length(vec2(f*.9,(y-.155)*2.4)); c=mix(uP[0],uP[1],.35+.6*vn(vec2(r*44.,i*7.)))*(1.05-.9*r); } else c=vec3(.012,.007,.008); } else if(y<.275){ c=mix(uP[0],uP[1],.8)*1.1; } else { c=pages(al,y); c*=mix(.40,1.05,sm(.275,.36,y)); float gd=sm(.018,.008,abs(y-.62)); }
#elif SEC==1
  if(y<.105)c=mix(uP[3],uP[5],.45+.5*n); else if(y<.150){ float z=sqrt(max(0.,1.-pow((y-.1275)/.0225,2.))); c=mix(uP[11],uP[12],.25+.75*z); mt=.95; } else if(y<.30){ /* a frieze: an egg and a dart */ float u=al*5.,f=abs(fract(u)-.5)*2.; float e=length(vec2(f*.85,(y-.215)/.085)); c=mix(uP[3]*.6,uP[5],sm(1.,.75,e)*(.55+.45*sm(.8,.0,length(vec2(f*.85-.1,(y-.195)/.085))))); c=mix(c,uP[3]*.45,sm(.06,.0,abs(e-1.02))*.8); } else if(y<.330){ c=mk; mt=.95; } else { c=pages(al,y); c*=mix(.45,1.,sm(.33,.42,y)); }
#else
  if(y<.085)c=mix(uP[3],uP[5],.45+.5*n); else if(y<.120){ float z=sqrt(max(0.,1.-pow((y-.1025)/.0175,2.))); c=mix(uP[11],uP[12],.25+.75*z); mt=.92; } else if(y<.36){ /* fluted, light standing in the flutes */ float f=abs(fract(al*4.6)-.5)*2.; float a=sm(.155,.175,y)*sm(.345,.325,y); c=mix(uP[4],uP[5],.6)*(.62+.45*f); em=a*sm(.45,.05,f)*.34; c=mix(uP[4],c,.4+.6*a); } else { vec4 k=lump_(vec2(al*1.7,y*2.4)); float z=sat(k.x*2.4); c=mix(uP[4]*1.25,vec3(1.1,1.02,.98),z); em=.10; }
#endif
  return c; }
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
  if(un>0.){ float al=s.x+.25*s.y+uZ.z,edge=step(H(p+ow*.45+vec2(0.,.10)),-2.),ce,cm,ch; vec3 k=cutc(al,max(dp,0.),ce,cm,ch); vec3 side=col*(.55+.4*vn(vec2(al*9.,z*5.)))*(.8+.35*vn(vec2(al*31.,z*3.))); { float bk=step(.5,C.w)*(1.-edge); if(bk>.5){ float T=.30,y=fract(max(dp,0.)/T)*T; vec3 lc=hideC(floor(al*.35)+floor(dp/T)*3.)*1.2; vec3 pg=pages(al,s.y*.0+dp)*(.75+1.15*sm(.040,.12,y)); side=mix(pg,mix(lc,mix(uP[11],uP[12],.5),sm(.010,.004,abs(y-.022))*.6),max(sm(.050,.040,y),sm(T-.045,T-.035,y))); } } vec3 fk=mix(side,k,edge); float ke=sat((dp-.015)*24.)*edge; float dk=max(deep*(1.-edge),ke); col=mix(col,fk,dk); em=mix(em,ce,dk*edge)*(1.-dk*(1.-edge)*.7); hu=mix(hu,ch,step(.5,dk*edge)); me=mix(me,cm,dk*edge); gl=mix(gl,mix(.16,.80,cm),dk*edge); so=mix(so,0.,dk*edge); ic*=1.-dk;
    vec2 fq=vec2(al*3.3,z*2.9); float f1=vn(fq),f2=vn(fq+17.); vec3 nw=normalize(vec3(ow+(vec2(f1,f2)-.5)*(SEC==2?.5*step(.36,dp):.06),mix(.75,.05,sm(.0,.16,dp))+.25*(vn(fq*2.3+5.)-.5))); n=normalize(mix(n,nw,un)); }
  float nv=sat(dot(n,V));
  float oc=0.; for(int i=0;i<12;i++){ float a=2.39996*float(i)+.7,r=.024+.034*float(i); float d=H(p+r*vec2(cos(a),sin(a)))-z; oc+=sat(d/r*.85-.04)*(1.-.04*float(i)); } oc=1.-sat(oc/5.8); oc=mix(oc,mix(.40,.95,stand),un);
  float sh=1.; { vec2 d=normalize(uL.xy); float sl=uL.z/length(uL.xy); vec2 pf=p+ow*.10*un; for(int i=1;i<18;i++){ float t=.0045*float(i*i)+.005; float zr=z+.004+t*sl; if(zr>uZ.x+.02)break; sh=min(sh,1.-sat((H(pf+d*t)-zr)/(.006+.13*t))); } }
  if(ic>.02){ vec3 d=under_(p+n.xy*-.06); d*=mix(.50,1.,oc)*mix(.62,1.,sh); col=mix(col,vec3(0.),ic); /* (its own light) */ col+=d*0.; float gls=1.; 
    vec3 r=reflect(-V,normalize(mix(vec3(0.,0.,1.),n,.35))); float fr=.05+.95*pow(1.-nv,4.); vec3 res=d*gls+env(p+uZ.z+r.xy/max(r.z,.25)*2.6)*(fr*1.2+.05)*sm(.7,.95,gl)*.55; oC.rgb=res; }
  float pl=pool(p),ndl=dot(n,uL); float lt=min(1.9,sat(mix(ndl,(ndl+.22)/1.22,so))/uL.z)*mix(.05,1.,sh); vec3 amb=mix(uGnd,uSky,sat(n.z*.5+.5)); vec3 h=normalize(uL+V); float ro=mix(.88,.12,gl),r2=ro*ro; float sp=min(3.2,.25/(r2*r2)*pow(sat(dot(n,h)),2./(r2*r2)-1.9))*(1.-.55*ro);
  vec3 c=col*(uKey*lt*pl*.62+amb*uAm*mix(.22,1.,oc))*(1.-me*.62); c*=mix(.60,1.,oc);
  c+=mix(vec3(.045),col*1.7,me)*uKey*sp*sh*pl*(1.+.7*me);
  /* ---- the sky in what is polished ---- */ { vec3 r=reflect(-V,normalize(mix(vec3(0.,0.,1.),n,mix(.85,.40,gl)))); float f0=mix(mix(.045,.20,sm(.955,.98,gl)),.60,me),fr=f0+(1.-f0)*pow(1.-nv,4.); float po=sm(.26,.90,gl)*(1.-un*.4); c+=env(p+uZ.z+r.xy/max(r.z,.25)*2.6)*po*fr*mix(vec3(1.35),col*2.6,me)*mix(.25,1.,oc)*mix(1.,1.25,sm(.90,.98,gl)); }
  if(gl>.985&&me>.95){ /* quicksilver: the whole room in it, dark below and bright above */ vec3 r=reflect(-V,n); float hz=(r.y+.695)*2.4+r.x*1.5+1.15*(fs((p+r.xy*1.4)*vec2(.8,1.5)+3.)-.5)+.06; vec3 m=mix(vec3(.050,.075,.150),vec3(.26,.33,.52),sm(-.30,.10,hz)); m=mix(m,vec3(.62,.72,.95),sm(.12,.26,hz)*sm(.62,.40,hz)); m=mix(m,vec3(.36,.42,.64),sm(.45,.80,hz)); m+=vec3(.8,.9,1.)*pow(sat(dot(n,h)),160.); c=m*mix(.45,1.,oc)*mix(.55,1.,sh); }
  c+=col*uRim*pow(1.-nv,2.6)*sm(-.1,.7,dot(n,normalize(vec3(.35,-.72,.62))))*.34*oc;
  c+=mix(col,uP[7],SEC==2?.0:.12)*(uRim*.50+uSky*.40)*(SEC==2?.62:.70)*sat(n.y*1.15-.10)*mix(.45,1.,oc)*sm(.05,-.30,z)*.60;
  /* ---- what glows lights what is near it ---- */ { vec3 gi=vec3(0.),st=vec3(0.); float jt=vn(p*61.)*.9; for(int i=0;i<24;i++){ float a=2.39996*float(i)+jt,r=.035+.0345*float(i)*(1.+.012*float(i)); vec2 d=r*vec2(cos(a),sin(a)); float ht; vec3 k=emi(p+d,ht); if(k.x+k.y+k.z<.01)continue; vec3 l=vec3(d,ht-z+.09); float L2=dot(l,l); l/=sqrt(L2); gi+=k*(.25+.75*sat(dot(n,l)))*(.10*r+.010)/(L2+.010); } gi*=.42;
    /* in a wet or polished floor it stands as a long streak toward the eye */ float w=sm(.62,.95,gl)*(1.-un)*sm(.75,.96,n.z)*(1.-so*.7); if(w>.01){ float wob=.05*(vn(p*vec2(5.,2.3))-.5); for(int i=1;i<19;i++){ float t=.010*float(i)+.0042*float(i*i),ht; st+=emi(p+vec2(wob*t*4.,-t),ht)*exp(-t*1.25)*(.010+.0085*float(i)); } st*=.95*w*mix(.55,1.1,me); }
    vec3 cg=mix(col,vec3(dot(col,vec3(.3,.5,.2))),.35); c+=(cg*1.9+.010)*gi*mix(.35,1.,oc)+mix(vec3(.55),col*2.+.12,me)*st; }
  c+=hueOf(hu)*em*1.35*(1.-ic)+vec3(1.,.96,1.)*sm(.75,1.,em)*em*.40*(1.-ic);
  { vec3 gs=vec3(0.); for(int i=0;i<16;i++){ if(float(i)>=uGn)break; vec4 q=uGl[i]; vec2 d=q.xy-p; float r=length(d); if(r>q.z)continue; float f=1.-r/q.z; vec3 l=normalize(vec3(d,.16)); gs+=(q.w<0.?uP[13]:uP[9])*f*f*abs(q.w)*(.30+.85*sat(dot(n,l))); } vec3 cg=mix(col,vec3(dot(col,vec3(.3,.5,.2))),.4); c+=(cg*1.4+.005)*gs*mix(.35,1.,oc); }
  if(ic>.02)c=mix(c,oC.rgb+c*.25,ic);
  
#if SEC==2
  /* cloud: light goes through it */ c+=A.rgb*A.rgb*so*(uSky*.20+uKey*.05)*(1.-un)*step(gl,.12);
#endif
  c=c*(1.+c*.10)/(1.+c*.46); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.40);
  /* where it breaks off: leaves that hang loose out of the block, some long, their corners curled; in the bindery quicksilver runs down and drips; in the ascent cloud */
  float al=1.; if(uZ.w>.5&&z<.0&&min(min(H(p+vec2(0.,uZ.y*2.5)),H(p+vec2(0.,.12))),min(H(p+vec2(0.,.26)),H(p+vec2(0.,.44))))<-2.){ float x=s.x+.25*s.y+uZ.z,D=.30;
#if SEC==2
    for(int k=0;k<3;k++){ float fr=k==0?1.1:k==1?2.3:4.9,cx=x*fr+float(k)*3.7,i=floor(cx),f=fract(cx)-.5; D=max(D,.46+(.30+.70*h11(i*7.7+float(k)*3.))*sqrt(max(0.,1.-4.*f*f))*(k==0?.34:k==1?.24:.12)); } al=sm(-D-.05,-D+.05,z);
#else
    for(int k=0;k<3;k++){ float fr=k==0?1.3:k==1?2.9:6.1,cx=x*fr+float(k)*3.7,i=floor(cx),f=fract(cx),h=h11(i*7.7+float(k)*3.),w=.42+.5*h11(i*3.9+float(k)); if(h<.35||f>w)continue; float len=.30+(k==0?.40:k==1?.30:.18)*h; len-=(h11(i*3.3)>.5?f:w-f)*.16/fr; if(len>D){ D=len; if(-z>.36){ float ed=min(f,w-f)/fr; vec3 pg=(SEC==0?vec3(.52,.385,.215):vec3(.60,.63,.69))*(.62+.45*h11(i*5.1))*(1.-.35*sm(.05,.0,ed)); pg*=1.-.30*step(.5,fract(z*17.))*step(.03,ed)*step(.3,vn(vec2(cx*9.,floor(z*17.)))); c=pg*(.35+.75*sm(-.80,-.25,z)); } } }
#if SEC==1
    { float cx=x*2.2,i=floor(cx),h=h11(i*5.9); if(h>.62){ float f=(fract(cx)-.5)/2.2,l=.34+.42*h,w=.016+.020*sm(-l+.10,-l,z); if(abs(f)<w&&-z<l){ float t=f/w; c=mix(vec3(.20,.24,.32),vec3(.92,.95,1.),pow(.5+.5*cos(t*3.+.9),3.)); D=max(D,l); al=1.; } } }
#endif
    al=sm(-D-.008,-D+.010,z);
#endif
    c*=mix(SEC==2?.86:.52,1.,sm(-D,-D*.30,z));
  }
  oC=vec4(c,1.)*al; }`;

  /* ======================= the meshes of the small things: x east, y south, z up, tiles; the material is the number INST knows ======================= */
  const LIB = (() => { let M = null; return () => { if (M) return M; M = {}; const one = (fn, q) => { const B = A.builder(q || 0.6); fn(B); return B.done(); }, R = A.rnd, W = [1, 1, 1], TAU = Math.PI * 2, T3 = (B, P, r, seg) => B.tube(P, r, { seg: seg || 8 });
    const slab = (B, m, x, y, z, w, h, t, rz, tool) => B.at(x, y, z, { rz: rz || 0 }, () => { B.m(m).c(W).fr(tool == null ? 1 : tool); B.box([0, 0, t * 0.40], [w * 0.97, h * 0.97, t * 0.40], 0.004); B.grid((u, v) => [(u * 2 - 1) * w, (v * 2 - 1) * h, t], 1, 1, { uv: (u, v) => [u, v] }); });
    /* books shut, one, two, three on one another */ for (let i = 0; i < 4; i++) M['book' + i] = one(B => { const rn = R(71 + i), w = [0.15, 0.13, 0.17, 0.11][i], h = [0.20, 0.17, 0.22, 0.15][i]; slab(B, 3, 0, 0, 0, w, h, 0.055, 0, 0.9); if (i === 2) slab(B, 3, 0.02, -0.02, 0.055, w * 0.8, h * 0.8, 0.045, 0.5, 0.2); });
    /* a book that lies open: two leaves that rise from the fold */ for (let i = 0; i < 2; i++) M['open' + i] = one(B => { const w = [0.21, 0.27][i], h = [0.155, 0.19][i]; B.m(3).c(W).fr(0.005); B.box([0, 0, 0.012], [w + 0.015, h + 0.015, 0.012], 0.004); B.m(2).c(W).fr(1); for (const d of [-1, 1]) B.grid((u, v) => [d * u * w, (v * 2 - 1) * h, 0.030 + 0.045 * Math.sin(Math.min(1, u * 1.25) * Math.PI) * (1 - 0.35 * u) - 0.022 * (u < 0.05 ? 1 : 0)], 10, 2, { flip: d < 0, uv: (u, v) => [u, v] }); });
    /* leaves of paper, curled */ for (let i = 0; i < 4; i++) M['leaf' + i] = one(B => { const rn = R(131 + i), a = 0.105, b = 0.14, k = [0.3, 0.9, 0.05, 0.6][i], n = i === 3 ? 3 : 1; for (let q = 0; q < n; q++) B.at(q * 0.07 - (n - 1) * 0.03, q * 0.05 * (q & 1 ? -1 : 1), 0.004 + q * 0.006, { rz: q * 0.9 }, () => { B.m(2).c(W).fr(i === 2 ? 0 : 1).grid((u, v) => [(u * 2 - 1) * a, (v * 2 - 1) * b, 0.006 + 0.055 * k * Math.pow(u, 2.4) + 0.03 * k * Math.pow(1 - v, 3)], 7, 7, { uv: (u, v) => [u, v] }); }); });
    /* a scroll half unrolled */ M.scroll0 = one(B => { B.m(2).c(W).fr(1).grid((u, v) => [(u * 2 - 1) * 0.13, v * 0.30 - 0.12, 0.008 + 0.004 * Math.sin(u * 7)], 5, 6, { uv: (u, v) => [u, v] }); T3(B, [[-0.135, -0.14, 0.034], [0.135, -0.14, 0.034]], 0.034, 10); T3(B, [[-0.135, 0.19, 0.018], [0.135, 0.19, 0.018]], 0.018, 8); B.m(4).c(W); T3(B, [[-0.18, -0.14, 0.034], [0.18, -0.14, 0.034]], 0.013, 7); });
    /* a quill */ const quill = (B, L, w) => { B.m(7).c(W).grid((u, v) => [(v - 0.5) * L, 0.10 * Math.sin(v * 1.9) + (u * 2 - 1) * w * Math.pow(Math.sin(Math.min(1, Math.max(0, v - 0.20) / 0.80) * Math.PI * 0.93), 0.6), 0.016 + 0.03 * v * v + 0.014 * (1 - Math.abs(u * 2 - 1))], 6, 12, { flip: false, uv: (u, v) => [u, v] }); T3(B, [0, 0.3, 0.6, 1].map(v => [(v - 0.5) * L, 0.10 * Math.sin(v * 1.9), 0.030 + 0.03 * v * v]), [0.008, 0.007, 0.006, 0.002], 5); }; M.quill0 = one(B => quill(B, 0.46, 0.045)); M.quill1 = one(B => quill(B, 0.34, 0.036));
    /* candles, burnt low, in the wax they lost */ for (let i = 0; i < 3; i++) M['wax' + i] = one(B => { const rn = R(31 + i), n = [1, 3, 4][i]; for (let k = 0; k < n; k++) { const a = k * 2.3, d = k ? 0.075 + 0.02 * k : 0, x = Math.cos(a) * d, y = Math.sin(a) * d, h = rn.r(0.05, 0.13); B.m(5).c(W).ell([x, y, 0], [0.075, 0.062, 0.012], { seg: 10, rings: 5 }); T3(B, [[x, y, 0], [x, y, h]], 0.027, 9); if (k !== 1) { B.m(6); B.ell([x, y, h + 0.022], [0.011, 0.011, 0.026], { seg: 6, rings: 5 }); } } });
    M.well0 = one(B => { B.m(1).c(W).lathe([[0.075, 0], [0.085, 0.04], [0.045, 0.085], [0.040, 0.105]], { seg: 14 }); B.m(0).c(W).lathe([[0.046, 0.098], [0.050, 0.118], [0.030, 0.120], [0.028, 0.10]], { seg: 14 }); });
    M.key0 = one(B => { B.m(0).c(W); const P = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU; P.push([-0.13 + Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.016]); } T3(B, P, 0.012, 6); T3(B, [[-0.085, 0, 0.016], [0.13, 0, 0.016]], 0.011, 6); B.box([0.095, 0.030, 0.016], [0.010, 0.026, 0.010], 0.003); B.box([0.125, 0.024, 0.016], [0.010, 0.020, 0.010], 0.003); });
    /* sorts of type that fell from the forme */ for (let i = 0; i < 2; i++) M['sort' + i] = one(B => { const rn = R(191 + i); for (let k = 0; k < [3, 7][i]; k++) B.at(rn.s(0.12), rn.s(0.10), 0.016, { rz: rn() * 6 }, () => { B.m(11).c(W); B.box([0, 0, 0], [0.034, 0.017, 0.016], 0.004); }); });
    /* beads of quicksilver */ for (let i = 0; i < 3; i++) M['bead' + i] = one(B => { const rn = R(211 + i); B.m(8).c(W); for (let k = 0; k < [1, 4, 7][i]; k++) { const r = k ? rn.r(0.012, 0.030) : [0.060, 0.040, 0.026][i], a = rn() * TAU, d = k ? rn.r(0.06, 0.18) : 0; B.ell([Math.cos(a) * d, Math.sin(a) * d, r * 0.45], [r, r * 0.95, r * 0.75], { seg: 12, rings: 8 }); } });
    M.gear0 = one(B => { const r = 0.10; B.m(0).c(W).lathe([[r, 0], [r, 0.022], [r * 0.80, 0.026], [r * 0.78, 0.010], [r * 0.35, 0.010], [r * 0.33, 0.030], [0.02, 0.030], [0.02, 0]], { seg: 20 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.at(Math.cos(a) * r, Math.sin(a) * r, 0.011, { rz: a }, () => B.box([0, 0, 0], [r * 0.13, r * 0.10, 0.011], 0.003)); } });
    /* petals, by ones and in drifts */ for (let i = 0; i < 3; i++) M['petal' + i] = one(B => { const rn = R(231 + i); for (let k = 0; k < [1, 4, 8][i]; k++) { const a = rn() * TAU, d = k ? rn.r(0.05, 0.24) : 0, s = rn.r(0.032, 0.055), t = rn() * TAU; B.at(Math.cos(a) * d, Math.sin(a) * d, 0.006, { rz: t }, () => { B.m(7).c(W).grid((u, v) => { const w = Math.sqrt(Math.max(0, 1 - Math.pow(v * 2 - 1, 2))); return [(u * 2 - 1) * s * w, (v * 2 - 1) * s * 1.35, 0.004 + 0.022 * Math.pow(Math.abs(u * 2 - 1), 2)]; }, 4, 6, { uv: (u, v) => [u, v * 0.3] }); }); } });
    return M; }; })();
  const layer = () => 1;
  const ground = (sec, ar, nx) => HEAD(sec, ar) + A.LIB + NOISE + STUFF + LAND(nx)[ar] + LANDS[sec] + MARKS + GROUND + ARENAS[ar];
  return { SEC, ground, NOISE, IVS, inst: () => IFS + A.LIB + IMAIN, view: (sec, ar) => VIEW(sec, ar) + A.LIB + NOISE + VMAIN, LIB, layer };
})();
if (typeof window !== 'undefined') window.LIB_LAND = LIB_LAND;
