/* ---------- HD, the Hollow Moon: WHAT the ground is (MOON_LAND; docs/RIFT8.md, docs/HD-RIFTS.md). 411b-moon-ground.js is the painter that uses it ----------
   SEC 0 the Mare of Ash      ash that drifted over plates of old lava ; craters of five sizes, the great ones with black glass in them ; a road of basalt slabs, pale gold let in, half buried ; ridges, opaque, broken
   SEC 1 the Moonstone Deep   wet teal-black rock in steps ; fields of moonstone in facets ; the old engine's rings and rails of brass ; pools of silver tide ; pearl grit
   SEC 2 the Moon Castle      courts five tiles wide (JS deals them: uCt): 0 star and cross, 1 a great flower of stone, 2 a night garden, 3 slabs in vines, 4 raked sand ; between them walks of white marble with vines let in ;
                              light that falls through pierced windows (gobo)
   GROUND   the land from straight above: o0 colour, how soft ; o1 height, gloss, light, soft ; o2 how far one sees INTO it, metal, which light (0 the land's, 1 the other), -
   INST     the small things in the relief        VIEW  every pixel's ray through that relief, as the game's eye sees it: the sun of the mare is low, its shadows run two tiles
   All painted ONCE, behind the loading screen ---------- */
var MOON_LAND = (() => {
  if (typeof AF_ART === 'undefined' || typeof MOON8 === 'undefined' || !MOON8) return null;
  const A = AF_ART;
  /* pal: 0 rock dark, 1 rock, 2 its worn edge | 3 ground dark, 4 its middle, 5 its light | 6 the void, 7 what the sky throws into the shade, 8 what shines | 9 the land's light | 10 dust | 11 metal dark, 12 metal | 13 the other light */
  const SEC = [
    { key: 'mare', light: 'moonmare', pal: ['#1B1D25', '#444856', '#B4B7C0', '#2A2C33', '#51545F', '#94969E', '#05060C', '#22345E', '#FFF0C8', '#FFD48A', '#9A9CA6', '#57431F', '#DCBE80', '#7FB0FF'], l: [-0.88, -0.30, 0.44], amb: 0.50, ex: 1.12, flat: ['#4A4E5A', '#2D3039'] },
    { key: 'shaft', light: 'moondeep', pal: ['#07141B', '#1B434D', '#86BFC0', '#0D262F', '#215059', '#5C9C9E', '#030A10', '#114456', '#D8FFFA', '#7FF0DC', '#6E9C9C', '#4A3114', '#D6A450', '#6C9CFF'], l: [-0.66, -0.36, 0.66], amb: 0.46, ex: 1.42, flat: ['#1B434D', '#0D262F'] },
    { key: 'castle', light: 'mooncastle', pal: ['#1C1526', '#5A4A66', '#F6EEE8', '#7A7288', '#A69DB0', '#D6CED4', '#0A0714', '#3A2250', '#FFE8B8', '#FFC870', '#C8BCCA', '#6E4418', '#F0BE5C', '#E8609A'], l: [-0.72, -0.34, 0.60], amb: 0.70, ex: 0.80, flat: ['#857C98', '#5A4A66'] } ];

  /* ======================= 1. the land from above ======================= */
  const HEAD = (sec, arena) => `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
#define SEC ${sec}
#define ARENA ${arena}
uniform sampler2D uF,uH; uniform vec4 uO; /* the picture's corner (tiles), 1 / pixels a tile, - */ uniform vec4 uX; /* the fields' corner, 1 / side */ uniform vec4 uK; /* seed, void outside, -, - */ uniform vec3 uP[14]; uniform vec4 uMk[16]; uniform vec4 uCo; uniform float uCt[16]; /* what is laid into the floor: x, y, size, kind */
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
/* ---- metal let into a floor: pal 11, 12; old: how much of it is gone */
void inlay(inout G g,float k,vec2 p,float old){ if(k<=.002)return; float w=fb(p*5.3+uK.x),e=vn(p*61.),lost=sm(.63,.80,fs(p*1.7+uK.x+31.)+.34*old-.16); k*=1.-.85*lost; vec3 c=mix(uP[11],uP[12],sat(.36+.85*w+.30*(e-.5)-.40*old*w)); g.c=mix(g.c,c,k); g.k=mix(g.k,.93,k); g.g=mix(g.g,.78,k); g.h+=k*.0055; g.m*=1.-k; g.i*=1.-step(.5,k); g.e*=1.-k; }
/* signs of a lost alphabet: strokes, rings, points */
float glyph(vec2 u,float k){ vec2 i=floor(u),f=fract(u)-.5; float a=h21(i+k),b=h21(i*1.7+k+5.),c=h21(i*2.3+k+9.),m=0.; if(a<.10)return 0.; const float w=.060; m=max(m,sm(w+.03,w-.02,abs(f.x+(a-.55)*.42))*step(abs(f.y),.36)); m=max(m,sm(w+.03,w-.02,abs(f.y-(b-.5)*.52))*step(abs(f.x),.30)); if(b>.45)m=max(m,sm(w+.02,w-.03,abs(length(f-vec2((c-.5)*.36,(b-.7)*.6))-.19))); if(c>.62)m=max(m,sm(.10,.06,length(f-vec2(.27,-.27)))); return m; }
/* a star of n points; -> under 0 inside; fa which half of the point */
float starOf(vec2 v,float n,float R1,float R0,out float fa){ float a=atan(v.x,-v.y)/6.28318*n,f=fract(a+.5)-.5,an=f/n*6.28318; fa=step(0.,f); vec2 q=length(v)*vec2(abs(sin(an)),cos(an)); float ha=3.14159/n; vec2 T=vec2(0.,R1),B=R0*vec2(sin(ha),cos(ha)); vec2 d=normalize(B-T),nn=vec2(-d.y,d.x); return dot(q-T,nn)*(nn.x>0.?1.:-1.); }
/* o laid over g where it stands higher; soft: tiles over which its foot goes in */
void over(inout G g,G o,float soft){ float d=o.h-g.h,k=sm(-soft*.4,soft*.6,d); g.c*=1.-.30*sm(-.10,.0,d)*(1.-k); g.c=mix(g.c,o.c,k); g.h=max(g.h,o.h); g.g=mix(g.g,o.g,k); g.m=mix(g.m,o.m,k); g.e=mix(g.e*(1.-.6*sm(-.05,0.,d)),o.e,k); g.i=mix(g.i,o.i,step(.5,k)); g.k=mix(g.k,o.k,k); g.w=mix(g.w,o.w,step(.5,k)); g.b=mix(g.b,o.b,step(.5,k)); }
void lay(inout G g,G o,float k){ g.c=mix(g.c,o.c,k); g.h=mix(g.h,o.h,k); g.g=mix(g.g,o.g,k); g.m=mix(g.m,o.m,k); g.e=mix(g.e,o.e,k); g.i=mix(g.i,o.i,step(.5,k)); g.k=mix(g.k,o.k,k); g.w=mix(g.w,o.w,step(.5,k)); g.b=mix(g.b,o.b,step(.5,k)); }
G nil(){ G o; o.c=vec3(0.); o.h=0.; o.g=.3; o.m=0.; o.e=0.; o.i=0.; o.k=0.; o.w=0.; o.b=0.; return o; }

/* ---- CRATERS of one size (cells of f tiles): x their relief (tiles), y floor of a bowl, z fresh stone thrown out in rays, w inside */
vec4 crat(vec2 p,float f,float dens,float s){ vec2 q=p/f,i=floor(q),w=fract(q); float h=0.,fl=0.,ry=0.,in_=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float r=h21(i+g+s); if(r>dens)continue; r/=dens; vec2 o=w-(g+.22+.56*h22(i+g+s+3.7)); float R=.12+.24*fract(r*7.31),an=atan(o.y,o.x),d=length(o)/(R*(1.+.06*sin(an*5.+r*40.)+.045*sin(an*11.+r*90.))); if(d>3.4)continue; float age=fract(r*3.7),z=d<1.?max(-.60,-.70+1.08*d*d*d):.38*exp(-(d-1.)*3.6); h+=R*f*z*mix(.60,.24,age); in_=max(in_,sm(1.02,.90,d)); fl=max(fl,sm(.66,.44,d)); ry=max(ry,(1.-age)*sm(3.4,1.,d)*step(.96,d)*(.35+.65*pow(.5+.5*sin(an*13.+r*70.+3.*sin(an*5.+r*9.)),2.))); } return vec4(h,fl,ry,in_); }
/* a flower laid in stone (n petals, R tiles): -> x inside a petal, y the line round it, z along the petal, w its heart */
vec4 bloom(vec2 v,float n,float R,float fat){ float r=length(v)/R,a=atan(v.x,-v.y)/6.28318*n,f=abs(fract(a+.5)-.5)*2.; float pe=pow(sin(sat(r)*3.1416*.94+.10),.75)*fat; float d=pe-f; float in_=step(.0,d)*step(r,1.)*step(.16,r); return vec4(in_,sm(.10,.03,abs(d)*r*2.2/n*3.)*step(r,1.02)*step(.14,r),r,sm(.17,.14,r)); }
/* a vine that curls along x: y across; -> x the stem, y leaves, z their number */
vec3 vine(vec2 v,float L){ float x=v.x/L,i=floor(x),f=fract(x)-.5,sg=mod(i,2.)<.5?1.:-1.; float cy=.30*L*sin((x)*3.14159); float st=abs(v.y-cy)/sqrt(1.+pow(.30*3.14159*cos(x*3.14159),2.)); vec2 c=vec2(f*L,v.y-sg*.02*L); float r=length(c),a=atan(c.y,c.x)*sg; float sp=abs(r-L*(.06+.030*(a+3.1416))); st=min(st,sp+step(L*.27,r)*9.); float le=0.; for(int k=0;k<3;k++){ float kk=float(k),t=(kk-1.)*.30; vec2 q=vec2(f*L-t*L,v.y-.30*L*sin((i+.5+t)*3.14159)); float an=(kk-1.)*.9+sg*.8; q=mat2(cos(an),-sin(an),sin(an),cos(an))*q; q.y-=L*.10; le=max(le,sm(.012,-.004,length(q*vec2(2.1,1.))-L*.085)); } return vec3(st,le,h11(i*3.1)); }
`;
  /* the three lands' floors */
  const LANDS = [`
/* ---- THE MARE ---- */
vec3 ashC(vec2 q,float t,float e){ vec3 c=mix(uP[3],uP[4],sm(.10,.62,t)); c=mix(c,uP[5],sm(.60,1.05,t)*.75); return c*(.84+.32*e); }
/* the plates of cold lava under the ash */
G lava(vec2 q){ G g=nil(); vec2 w=q+.55*(vec2(vg(q*.7+3.),vg(q*.7+19.))-.5); vec4 k=lump(w*.62); float jd=k.x/.62,n=fs(q*1.7+k.y*9.),b=fb(q*5.3),pit=cel(q*8.5).x; g.c=mix(uP[0],uP[1],sat(.16+.62*n+.30*(k.y-.5)+.22*(b-.5))); g.h=(k.y-.5)*.085+dot(k.zw,vec2(h11(k.y*7.)-.5,h11(k.y*13.)-.5))*.13+.012*(b-.5)-.020*sm(.17,.05,pit)*step(.45,vn(q*1.9)); g.c*=1.-.45*sm(.20,.06,pit)*step(.45,vn(q*1.9)); g.g=.36+.14*n; float cr=sm(.055,.010,jd); g.h-=.11*cr; g.c*=1.-.85*cr; g.c=mix(g.c,uP[2]*.62,sm(.11,.07,jd)*sm(.055,.075,jd)*.55*(.4+.6*b)); /* long rope-like folds where it flowed */ float rp=sin((q.x*.8+q.y*2.3+3.*vg(q*.5))*7.); g.h+=.008*rp*sm(.45,.7,k.y); return g; }
/* the road of those who set the obelisks: basalt squared, gold let in, some slabs sunk, some gone */
void road(inout G g,vec2 p,float pd,float n){ const float W=.98; float d=W-pd+.05*(n-.5); if(d<-.05)return; R r=slab(p*1.02+3.,1.15); vec2 lp=p*1.02+3.-r.c; if(h11(r.k*31.)<.13)return; float on=sm(-.02,.03,d); G o=nil(); float v,b=fb(p*6.+r.k*9.),e=vn(p*43.); o.c=mix(uP[0]*1.05,uP[1]*.95,sat(.30+.6*fs(p*1.1+r.k*17.)+.20*(e-.5)+.30*(r.k-.5))); o.h=.050+(h11(r.k*7.)-.5)*.050+dot(lp,vec2(h11(r.k*3.)-.5,h11(r.k*9.)-.5))*.055+.005*(b-.5); float jt=sm(.030,.006,r.d); o.h-=.075*jt; o.c*=1.-.80*jt; o.c=mix(o.c,uP[2]*.55,sm(.075,.045,r.d)*sm(.020,.040,r.d)*(.3+.7*b)*.6); o.g=.50+.10*b; float chip=sm(.62,.74,vg(p*2.3+r.k*5.))*sm(.20,.03,r.d); o.h-=.05*chip; o.c=mix(o.c,uP[1]*1.25,chip*.5);
  float px=uO.z,k2=h11(r.k*47.),M=min(r.s.x,r.s.y); if(r.d>.03){ inlay(o,ln(r.d-.105,.013,px),p,.45); if(M>.40){ if(k2<.30){ float c=max(length(lp)-M*.44,M*.36-length(lp-vec2(M*.20,-M*.05))); inlay(o,sm(.012,-.012,c),p,.30); } else if(k2<.52){ float fa,s=starOf(lp,8.,M*.50,M*.17,fa); inlay(o,sm(.010,-.006,s)*(.55+.45*fa),p,.30); } else if(k2<.80)inlay(o,glyph(lp/(M*.95)+.5+floor(k2*90.),7.),p,.35); } }
  lay(g,o,on); }
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),c=fb(q*2.9+1.),e=vn(q*47.),e2=vn(q*113.),far=fs(q*.17+40.); G g=lava(q); g.h-=.05; road(g,p,l.pd,b);
  vec4 c1=crat(q,5.2,.62,1.),c2=crat(q+7.3,2.3,.58,21.),c3=crat(q+3.1,.95,.60,43.),c4=crat(q,.36,.52,67.); float keep=sm(.55,1.5,l.pd);
  /* ash, blown: thick in the lee, thin on the ways */ float th=.13+.34*(far-.5)+.20*(b-.5)+.06*(c-.5)+.05*sm(1.6,.4,l.tr)+.05*sm(1.4,.2,l.E); th-=.15*(1.-sm(.5,1.35,l.pd+.5*(b-.5)))*sm(.35,.6,vg(q*.5+3.)+.15); th=th<0.?th:.28*(1.-exp(-th*3.6));
  G o=nil(); float t=.42+.62*(far-.5)+.40*(b-.5)+.20*(c-.5); float ry=max(c1.z*.9,max(c2.z,c3.z*.8)); t+=ry*.55-.16*(c1.y+c2.y); o.c=ashC(q,t,e); o.c=mix(o.c,o.c*vec3(.84,.91,1.10),sm(.40,.75,fs(q*.29+81.))*.45); o.c=mix(o.c,o.c*vec3(1.16,1.02,.84),sm(.50,.80,fs(q*.23+131.))*.55);
  /* wind there is none: ripples of what fell, prints of what passed */ float rp=sin((q.y*1.7+q.x*.55+1.7*vg(q*.45))*15.)*.5+.5; float rk=sm(.50,.72,vg(q*.33+61.)); o.h=th+.009*(c-.5)*2.+.0035*(e-.5)+.0025*(e2-.5)+.010*rp*rk; o.g=.10; o.m=.18;
  /* grains of glass that fell burning: they glitter */ vec2 gq=q*34.,gi=floor(gq); float gs=step(.986,h21(gi+3.))*sm(.42,.15,length(fract(gq)-.5)); o.c=mix(o.c,vec3(.80,.78,.70),gs*.85); o.g=mix(o.g,.96,gs);
  float A1=c1.x*.30+c2.x*.42*mix(.4,1.,keep),A2=c3.x*.62*mix(.35,1.,keep)+c4.x*.55; g.h+=A1+A2*.25; o.h+=A1+A2; o.c*=1.-.20*c3.w*(1.-ry)-.16*c4.w; o.c=mix(o.c,o.c*1.45+.012,ry*.55);
  over(g,o,.020); g.c*=1.-.10*sm(.3,.0,abs(g.h-o.h))*0.;
  /* the floors of the greater bowls hold a skin of glass, broken */ { float m=c1.y*sm(.52,.66,h11(floor((q.x)/5.2)*3.1+floor(q.y/5.2)*7.7))+c2.y*.0; if(m>.02){ vec4 k=lump(q*2.1+9.); G z=nil(); z.c=vec3(.0065,.0075,.013)*(1.+.8*b); z.g=.985; z.h=g.h*.2+A1-.004+(k.y-.5)*.018+dot(k.zw,vec2(k.y-.5,h11(k.y*5.)-.5))*.030-.05*sm(.030,.004,k.x/2.1); z.c=mix(z.c,uP[4]*.6,sm(.030,.008,k.x/2.1)); float on=sm(.30,.70,m+.35*(c-.5)); lay(g,z,on); } }
  return g; }
`, `
/* ---- THE MOONSTONE DEEP ---- */
vec3 deepC(float t){ vec3 c=mix(uP[0]*.7,uP[3],sm(.0,.42,t)); c=mix(c,uP[4],sm(.38,.90,t)); return mix(c,uP[5],sm(.85,1.2,t)*.45); }
/* rock in steps, wet: strata of it, each with its pale lip */
G strata(vec2 q,float amp){ G g=nil(); float f=(fs(q*.24+3.)*.72+.28*vg(q*.62+11.))*9.+.55*(fb(q*2.1)-.5),i=floor(f),u=f-i; float n=fs(q*vec2(1.5,2.6)+i*7.),b=fb(q*6.1+i*3.),e=vn(q*53.); float st=sm(.0,.13,u); g.h=(i+st-4.5)*.046*amp+.012*(b-.5)-.020*sm(.28,.10,u)*(1.-sm(.0,.06,u))*0.; g.c=deepC(.24+.40*n+.22*(h11(i*3.7)-.5)+.18*(b-.5)); g.c=mix(g.c,g.c*vec3(1.18,.88,.86),h11(i*9.1)*.45); g.c=mix(g.c,uP[2]*.34,sm(.10,.15,u)*sm(.27,.17,u)*(.15+.85*n*n)); g.c*=1.-.55*sm(.10,.0,u); g.c*=.88+.24*e; g.g=.56+.26*sm(.35,.65,n); float ck=net(q,.95,.020,5.)*sm(.48,.66,fs(q*.33+15.)); g.h-=.035*ck; g.c*=1.-.75*ck; return g; }
/* moonstone in facets: light stands in it, blue-white, under a skin */
G stone_(vec2 q,float F){ G g=nil(); vec2 w=q+.10*(vec2(vn(q*3.),vn(q*3.+9.))-.5); vec4 k=lump(w*F); vec4 k2=lump(w*F*2.6+31.); float jd=k.x/F; vec2 tl=vec2(h11(k.y*7.1)-.5,h11(k.y*13.7)-.5); g.h=(k.y-.3)*.085+dot(k.zw,tl)*.30/F*1.1+dot(k2.zw,vec2(h11(k2.y*7.)-.5,h11(k2.y*5.)-.5))*.045/F; g.h-=.050*sm(.040,.004,jd); float ph=k.y*6.28+dot(k.zw,tl)*4.6+.8*fs(q*.8),sch=pow(.5+.5*cos(ph),3.),sc2=pow(.5+.5*cos(ph*1.7+2.+k2.y*3.),6.); vec3 lo=vec3(.012,.030,.044),bl=vec3(.040,.125,.235),wh=vec3(.36,.58,.66); g.c=mix(lo,bl,.10+.70*sch); g.c=mix(g.c,wh,sc2*.42+.14*sm(.80,1.,k2.y)); g.c=mix(g.c,vec3(.045,.130,.130),h11(k.y*29.)*.45); g.c*=.75+.45*fb(q*5.); g.c=mix(g.c,wh*.8,sm(.045,.018,jd)*sm(.004,.016,jd)*.75); g.c*=1.-.65*sm(.014,.003,jd); g.g=.90; g.e=.035*sch+.085*sc2; g.w=step(.45,h11(k.y*17.)); g.m=.15; return g; }
/* water that comes up from the tide: silver and black */
void tide(inout G g,vec2 q,float lv){ float k=sm(-.004,.012,lv); g.c*=1.-.45*sm(-.10,.0,lv); g.g=mix(g.g,.90,sm(-.05,.0,lv)); if(k<=0.)return; G o=nil(); o.c=mix(uP[6]*1.4,uP[7]*.30,sm(.10,.0,lv)); o.g=.988; o.h=g.h*.12-.045+.0045*sin(length(q*vec2(1.,1.4)+3.*vg(q*.4))*9.); float fo=sm(.010,.002,abs(lv-.010-.008*(vn(q*9.)-.5))); o.c=mix(o.c,uP[2]*.6,fo*.6); lay(g,o,k); }
/* the engine that turned under the moon: rails along the ways, great rings that cross islands; engraved, dark in their cuts */
void brass(inout G g,vec2 p,float d,float al,float W,float old){ float k=sm(.012,-.012,abs(d)-W); if(k<=0.){ g.c*=1.-.45*sm(W+.12,W,abs(d)); return; } vec2 q=p+uK.x; float lost=sm(.56,.68,fs(q*.36+old*31.)+.20*(fb(q*2.3)-.5)); if(lost>.6)return; float b=fb(q*4.1),x=d/W,px=uO.z; G o=nil(); o.c=mix(uP[11],uP[12],sat(.18+.80*b)); o.c=mix(o.c,vec3(.035,.115,.095),sm(.55,.75,fs(q*1.3+71.))*.60); o.k=.92; o.g=.80-.22*b; o.h=.030-.014*x*x; float tk=abs(fract(al*6.)-.5)/6.,t2=abs(fract(al*1.2)-.5)/1.2; float en=max(sm(.012,.004,tk)*step(.35,x)*step(x,.82),sm(.018,.008,t2)*step(-.1,x)*step(x,.82)); en=max(en,sm(.014,.006,abs(abs(x)-.90)*W)); en=max(en,sm(.012,.005,abs(x+.22)*W)); float gy=glyph(vec2(al/(W*.62),(x+.60)/.62+.5),5.)*step(abs(x+.60),.30); en=max(en,gy); o.h-=.012*en; o.c*=1.-.78*en; o.g-=.3*en; lay(g,o,k*(1.-lost)); g.c*=1.-.4*lost; }
G loam(vec2 p,L l){ vec2 q=p+uK.x; float b=fs(q*.83+7.),c=fb(q*2.9+1.),far=fs(q*.19+40.); G g=strata(q,1.); float way=sm(.6,1.5,l.pd);
  /* pearl grit in the hollows */ { float gr=sm(.62,.74,fs(q*.52+91.)+.20*(c-.5)); if(gr>.0){ vec3 k=cel(q*13.),k2=cel(q*31.+5.); float z=sm(.46,.10,k.x)*step(.35,k.z); G o=nil(); o.c=mix(uP[3]*1.3,uP[5]*.8,k2.z*.6)*(.7+.5*sm(.5,.1,k2.x)); o.c=mix(o.c,mix(vec3(.13,.20,.22),vec3(.34,.35,.34),k.z*k.z),z); o.h=g.h*.6+.020+.026*z; o.g=mix(.25,.88,z); over(g,o,.03*gr); } }
  /* fields of moonstone, where the rock has opened */ { float m=fs(q*.27+31.)+.16*(c-.5)+.10*sm(1.5,.2,l.tr); float k=sm(.625,.648,m); if(m>.57){ g.c=mix(g.c,uP[2]*.5,sm(.605,.623,m)*(1.-k)*.6); g.h+=.05*sm(.58,.625,m)*(1.-k); if(k>0.){ G o=stone_(q,mix(1.15,1.9,step(.5,h11(floor(q.x/9.)+floor(q.y/9.)*3.)))); o.h=o.h*mix(.45,1.,way)-.030; lay(g,o,k); } } }
  /* rings of the great orrery */ { vec2 P=vec2(17.,15.),ci=floor(q/P); for(int i=0;i<2;i++){ vec2 cc=(ci+(i==0?vec2(.5):vec2(floor(fract(q.x/P.x)+.5),floor(fract(q.y/P.y)+.5)))+.0)*P; vec2 v=q-cc; float r=length(v),a=atan(v.y,v.x); float R1=i==0?6.1:3.7; if(i==1&&h21(cc+3.)<.55)continue; brass(g,p,r-R1,a*R1,.17,float(i)+.3); if(i==0)brass(g,p,r-R1+.62,a*R1,.055,.7); } }
  /* rails along the ways */ brass(g,p,l.pd-.84,p.x*.7+p.y*.7,.075,.1);
  { float lv=(fs(q*.36+61.)+.05*(b-.5)-.655)*.75-.10*(1.-way); if(lv>-.11)tide(g,q,lv); }
  g.c*=.86+.26*sm(.25,.75,far); return g; }
`, `
/* ---- THE MOON CASTLE ---- */
const vec3 LAPIS=vec3(.010,.023,.095),JADE=vec3(.018,.092,.060),CARN=vec3(.235,.040,.020),ONYX=vec3(.009,.006,.014),ROSEQ=vec3(.270,.075,.130);
/* how loud the inlay speaks: a fifth quieter where one fights (red warnings, foes and the hero stand off it), whole on parapets and edges */ float CAL=.78;
G wmar(vec2 p,float k,float tone){ G g=nil(); float v; g.c=marble(p,k,uP[3],uP[4],uP[5],vec3(.19,.16,.27),.70,v)*tone; g.g=.80-.10*fs(p*1.3+9.)-.08*v; g.h=-.0020*v; return g; }
void gem(inout G g,vec3 c,float k,vec2 p){ k*=CAL; if(k<=.004)return; float n=fb(p*7.3),e=pow(1.-abs(2.*vn(p*5.)-1.),6.),fl=step(.93,vn(p*83.)); g.c=mix(g.c,c*(.45+1.15*n)+.022*e+uP[12]*.16*fl,k); g.g=mix(g.g,.90,k); g.h+=.004*k; g.k*=1.-k; g.e*=1.-k; g.m*=1.-k; }
void gold(inout G g,float k,vec2 p){ inlay(g,k*CAL,p,.06); }
/* a flower of the inlayers: two rings of petals, a heart of gold; hue which stones */
void flower(inout G g,vec2 v,float R,float hue,vec2 p){ float px=uO.z; vec3 a=hue<.34?LAPIS:hue<.67?CARN:ROSEQ,b=hue<.34?ROSEQ:hue<.67?LAPIS:JADE; vec4 f=bloom(v,8.,R,1.05),f2=bloom(rot(.3927)*v,8.,R*.62,1.0); gem(g,mix(a*1.9,a,sm(.2,.9,f.z)),f.x,p); gold(g,f.y,p); gem(g,mix(b*1.9,b,sm(.2,.9,f2.z)),f2.x,p); gold(g,max(f2.y,f2.w),p); }
/* 0 stars and crosses */
G starx(vec2 p,vec2 q,float k){ float S=1.06; vec2 u=q/S,i=floor(u+.5),v=u-i; vec2 a=abs(v); float s=min(max(a.x,a.y),(a.x+a.y)*.7071)-.335; float px=uO.z,id=h21(i+k*7.); G g; if(s<0.){ g=wmar(p,id,.98); g.c=mix(g.c,g.c*vec3(.80,.84,1.08),step(.62,id)); if(id<.40){ flower(g,v*S,.27,id/.40,p); } else gem(g,ONYX,sm(.012,-.004,abs(min(max(a.x,a.y),(a.x+a.y)*.7071)-.20)-.012),p); } else { g=wmar(p,id+3.,.52); g.c*=vec3(.74,.72,1.0); vec2 w=abs(fract(u)-.5); gem(g,id<.5?LAPIS:JADE*.8,sm(.010,-.006,max(w.x,w.y)-.085),p); } float jt=abs(s)*S; g.h-=.007*sm(.020,.006,jt); gold(g,ln(jt,.017,px),p); g.h+=(id-.5)*.006; return g; }
/* 1 the great flower */
G great(vec2 p,vec2 c,float k,float H){ float px=uO.z,r=length(c),a=atan(c.x,-c.y); G g=wmar(p,k,.96); float an=a/6.28318; float hue=h11(k*5.);
  gem(g,ONYX,ln(r-H*.93,.055,px),p); gold(g,ln(r-H*.93,.075,px)-ln(r-H*.93,.055,px),p); { vec4 f=bloom(rot(.1963)*c,16.,H*.86,.98); gem(g,mix(LAPIS*2.2,LAPIS,f.z),f.x*step(.60,f.z),p); gold(g,f.y*step(.60,f.z),p); } gold(g,ln(r-H*.52,.020,px),p); { vec4 f=bloom(c,8.,H*.50,1.0); vec3 pc=hue<.5?CARN:ROSEQ; gem(g,mix(pc*1.7,pc*.8,f.z),f.x,p); gold(g,f.y,p); vec4 f2=bloom(rot(.3927)*c,8.,H*.30,1.0); gem(g,mix(JADE*2.,JADE,f2.z),f2.x,p); gold(g,max(f2.y,f2.w),p); }
  /* sprigs in the corners */ { vec2 s=sign(c),w=c-s*H*.86; w*=s; float d=length(w); vec2 rr=rot(.7854)*w; if(max(abs(w.x),abs(w.y))<H*.30){ vec4 f=bloom(w,6.,H*.17,1.); gem(g,hue<.5?ROSEQ:CARN,f.x,p); gold(g,max(f.y,f.w),p); gem(g,JADE,sm(.010,-.006,length(vec2(abs(rr.x)-H*.05,rr.y+H*.19)*vec2(1.5,1.))-H*.055),p); } } return g; }
/* 2 a garden by night: turf, gravel, a kerb; flowers are strewn on it by 411b */
G garden(vec2 p,vec2 q,vec2 c,float H){ G g=nil(); float n=fs(q*.9+3.),b=fb(q*4.3),e=vn(q*vec2(61.,37.)),bl=vn(q*vec2(97.,23.)+3.*n); float d=H-max(abs(c.x),abs(c.y)); g.c=mix(vec3(.0060,.0175,.0165),vec3(.026,.066,.040),sat(.15+.65*n+.45*(bl-.5))); g.c=mix(g.c,vec3(.050,.082,.060),sm(.72,.95,bl)*.5); g.c=mix(g.c,vec3(.018,.026,.050),sm(.5,.8,fs(q*.6+71.))*.5); g.h=.030+.045*(b-.5)+.040*bl+.018*e; g.g=.16+.20*step(.93,h21(floor(q*27.))); g.m=.55; float ds=sm(.60,.66,h21(floor(q*7.3)))*sm(.17,.06,length(fract(q*7.3)-.5)); g.c=mix(g.c,vec3(.52,.50,.60),ds*.6); g.h+=.03*ds;
  /* a round bed in it, and paths of gravel in a cross */ float gr=min(abs(c.x),abs(c.y))-.24+.03*(b-.5),rd=length(c); gr=max(gr,-(rd-.62)); gr=min(gr,abs(rd-.80)-.17); if(gr<.0){ vec3 k=cel(q*15.); G o=nil(); o.c=mix(uP[3]*.55,uP[4]*.9,k.z)*(.6+.6*sm(.5,.1,k.x)); o.h=.006+.016*sm(.5,.1,k.x); o.g=.3; lay(g,o,sm(.0,-.03,gr)); } g.c*=1.-.35*sm(.05,.0,abs(gr));
  if(d<.13){ G o=wmar(p,.3,.90); o.h=.085-.05*sm(.035,.0,min(d,.13-d)); lay(g,o,1.); } else g.c*=1.-.40*sm(.30,.13,d); return g; }
/* 4 silver sand, raked round its stones */
G raked(vec2 p,vec2 q,vec2 c,float k,float H){ G g=nil(); float e=vn(q*71.),b=fs(q*.9),d=9.; vec2 o1=(vec2(h11(k*3.),h11(k*5.))-.5)*H,o2=-o1*.8+.3; d=min(length((c-o1)*vec2(1.,1.25))-.42,length((c-o2)*vec2(1.2,1.))-.28); float ln_=d<1.05?d:(c.y+.35*sin(c.x*1.3+k*9.)); float w=.5+.5*sin(ln_*44.); w=mix(w,.5+.5*sin((c.y+.35*sin(c.x*1.3+k*9.))*44.),sm(.85,1.15,d)); g.c=mix(uP[3]*.80,uP[4]*1.02,.30+.5*w)*(.82+.36*e)*(.86+.25*b); g.h=-.012+.030*w; g.g=.14+.3*step(.985,h21(floor(q*40.))); g.m=.20; if(d<.0){ float z=sqrt(sat(-d/.42)); G o=nil(); float n=fs(q*2.1+k*9.); o.c=mix(uP[0],uP[1],n)*(.8+.4*fb(q*6.)); o.c=mix(o.c,vec3(.03,.06,.03),sm(.5,.7,vg(q*2.7))*.5); o.h=.02+.26*z*(.8+.4*n); o.g=.42; over(g,o,.02); } else g.c*=1.-.45*sm(.16,.0,d); float bd=H-max(abs(c.x),abs(c.y)); if(bd<.10){ G o=wmar(p,.7,.80); o.h=.030; lay(g,o,1.); } return g; }
G loam(vec2 p,L l){ const float P=5.; vec2 q=p+uK.x,ci=floor(p/P),cf=(fract(p/P)-.5)*P,ac=abs(cf); float px=uO.z,k=h21(ci*1.7+3.),b=fs(q*.83+7.),c=fb(q*2.9+1.); vec2 u=ci-uCo.xy; int ix=int(clamp(u.x,0.,3.)),iy=int(clamp(u.y,0.,3.)); float ty=uCt[iy*4+ix]; const float B=.52; float H=P*.5-B,bx=max(ac.x,ac.y)-H; G g;
  if(bx>0.){ /* the walk */ bool hz=ac.y>ac.x; vec2 v=hz?vec2(p.x,(ac.y-P*.5)*sign(cf.y)):vec2(p.y,(ac.x-P*.5)*sign(cf.x)); bool cross_=min(ac.x,ac.y)>H; g=wmar(p,h21(floor(p/P+.5)*3.+(hz?0.:9.)),1.04); float e=B-abs(v.y);
    if(cross_){ vec2 w=p-floor(p/P+.5)*P; g.c*=.55; g.c*=vec3(.80,.78,1.05); float fa,s=starOf(w,8.,B*.86,B*.40,fa); gem(g,mix(LAPIS,LAPIS*2.4,fa),sm(.006,-.006,s),p); gold(g,ln(s,.016,px)+sm(.10,.085,length(w))+ln(B-max(abs(w.x),abs(w.y))-.045,.020,px),p); }
    else { vec3 vi=vine(v,.86); gem(g,JADE*1.25,sm(.018,.008,vi.x),p); gem(g,vi.z<.5?JADE*1.6:LAPIS*2.,vi.y,p); vec2 fw=vec2((fract(v.x/.86)-.5)*.86,v.y-(mod(floor(v.x/.86),2.)<.5?1.:-1.)*.017); vec4 f=bloom(fw,6.,.155,1.05); gem(g,vi.z<.33?CARN:vi.z<.66?ROSEQ*1.2:LAPIS*2.2,f.x,p); gold(g,max(f.w,f.y*.8),p); gold(g,ln(e-.055,.018,px)+ln(e-.105,.007,px),p); float sj=abs(fract(v.x/2.5)-.5)*2.5; g.h-=.012*sm(.010,.003,1.25-sj); g.c*=1.-.45*sm(.012,.003,1.25-sj); }
    g.h+=.014; }
  else { float in_=-bx; if(ty<.5)g=starx(p,p,k); else if(ty<1.5)g=great(p,cf,k,H); else if(ty<2.5)g=garden(p,q,cf,H); else if(ty<3.5)g=wmar(p,k,.86); else g=raked(p,q,cf,k,H); if(ty>2.5&&ty<3.5){ R r=slab(p+9.,1.6); g=wmar(p,r.k,.74+.24*h11(r.k*5.)); g.c*=mix(vec3(1.),vec3(.80,.80,1.10),step(.6,h11(r.k*11.))); g.h=(r.k-.5)*.012-.018*sm(.014,.003,r.d); g.c*=1.-.55*sm(.014,.004,r.d); float M=min(r.s.x,r.s.y); vec2 lp=p+9.-r.c; if(r.d>0.)gold(g,ln(r.d-.085,.012,px),p); if(M>.55)flower(g,lp,M*.52,h11(r.k*17.),p); }
    if(ty<1.5||ty>2.5&&ty<3.5){ g.c*=1.-.25*sm(.10,.0,in_); } g.h-=.010*sm(.020,.0,in_); }
  /* age: cracks, a dullness where many went, blown petals of dust */ { float ga=ty>1.5&&ty<2.5||ty>3.5?step(0.,bx):1.; float ar=sm(.60,.74,fs(q*.21+15.)),ck=net(q,.60,.018,5.)*ar*(1.-g.k)*ga; g.h-=.014*ck; g.c*=1.-.55*ck; g.g-=.16*sm(.5,.8,fs(q*.37+91.))*ga; g.c*=.86+.26*sm(.25,.75,fs(q*.33+61.)); g.c=mix(g.c,g.c*vec3(1.08,.88,.94),sm(.5,.8,fs(q*.27+81.))*.5); }
  return g; }
`];
  /* what is let into a floor (uMk: x, y, size, kind) */
  const MARKS = `
/* mare: 1 a bowl of black glass, 2 a dial of the moon's phases, 3 where something struck ; shafts: 1 a window over the tide, 2 an orrery's dial, 3 a geode laid open ; castle: 1 a lotus pool, 2 a star of sixteen, 3 the black sun */
void marks(vec2 p,inout G g,L l){
#if ARENA==0
  float px=uO.z; for(int i=0;i<16;i++){ vec4 k=uMk[i]; if(k.z<=0.)continue; float S=k.z; vec2 v=p-k.xy; float r,a; ringd(v,r,a); if(r>S*1.5+.3)continue; vec2 q=p+uK.x; float n=fb(q*3.1),w1=fs(q*.9+3.);
#if SEC==0
    if(k.w<1.5){ float wo=1.+.05*sin(a*31.4+k.x)+.035*sin(a*69.+k.y),d=r/(S*wo); if(d>1.5)continue; float tr=0.; G o=nil(); float z; if(d>.66){ float u=(d-.66)/.34; z=d<1.?mix(-.085,.17,u*u*(3.-2.*u))+.030*(floor(u*3.)-u*3.)*step(u,1.):.17*exp(-(d-1.)*5.5); o.c=ashC(q,.42+.5*n+.25*step(.96,d),vn(q*47.)); o.c*=1.-.30*sm(1.,.7,d); float ry=pow(.5+.5*sin(a*81.6+3.*w1),3.)*sm(1.5,1.,d)*step(.98,d); o.c=mix(o.c,uP[5]*.9,ry*.6); o.h=z+.03*(n-.5); o.g=.14; o.m=.12; vec4 b=lump(q*2.7); if(d>.70&&d<1.12&&b.y>.62){ o.h+=.10*sm(.0,.28,b.x)*(b.y-.4); o.c=mix(uP[0],uP[1],b.y)*(.7+.6*n); o.g=.35; } float on=d<1.?1.:sm(1.5,1.02,d); g.h=mix(g.h,g.h*.4+o.h,on); g.c=mix(g.c,o.c,on*sm(1.45,1.1,d)); g.g=mix(g.g,o.g,on); g.k*=1.-on; g.e*=1.-on; }
      else { vec4 b=lump(q*.95+3.); vec4 b2=lump(q*3.1); g=nil(); g.c=vec3(.0050,.0060,.0115)*(1.+.7*n); g.g=.988; float cr=sm(.030,.004,b.x/.95),e=.66-d; g.h=-.095+.006*sin(r*11.-2.*w1)*sm(.6,.2,d)+dot(b.zw,vec2(b.y-.5,h11(b.y*5.)-.5))*.022-.040*cr; float hot=cr*sm(.50,.10,d); g.c=mix(g.c,uP[8]*.4,hot*.5); g.e=hot*.70; g.c=mix(g.c,uP[4]*.7,sm(.05,.0,e+.03*(n-.5))*.9); g.g=mix(g.g,.3,sm(.04,.0,e)); if(b2.y>.86&&d>.30){ g.h+=.07*sm(.02,.22,b2.x); g.c=mix(uP[0],uP[1],n); g.g=.4; } } }
    else if(k.w<2.5){ if(r>S)continue; G o=nil(); float v1; float seg_=S*.36; float n8=8.,f=fract(a*n8+.5)-.5,id=mod(floor(a*n8+.5),n8); float ja=(.5-abs(f))/n8*6.28318*r,jd=min(ja,min(abs(r-S*.52),S-r)); o.c=mix(uP[0],uP[1],sat(.25+.6*w1+.25*(h11(id*3.)-.5)+.2*(n-.5))); o.h=.045+(h11(id*7.)-.5)*.045-.06*sm(.028,.006,jd); o.c*=1.-.8*sm(.026,.006,jd); o.g=.52; vec2 m=vec2(f/n8*6.28318*S*.76,r-S*.76); float R1=S*.15,ph=(id-4.)*.25*R1*1.02; float m1=R1-length(m),m2=R1-length(m-vec2(ph,0.)),mm=id==0.?m1:id==4.?-1.:min(m1,-m2); inlay(o,max(sm(-.004,.010,mm),ln(m1,.012,px)),p,.18); inlay(o,ln(r-S*.955,.022,px)+ln(r-S*.565,.018,px)+tick(a,r,64.,.010)*step(S*.90,r)*step(r,S*.94),p,.25); if(r<S*.50){ o.h=.030-.05*sm(.03,.0,S*.50-r); o.c=mix(uP[0],uP[1]*.8,w1); float fa,s=starOf(v,12.,S*.42,S*.16,fa); inlay(o,sm(.008,-.006,s)*(.45+.55*fa),p,.2); float c=max(length(v)-S*.115,S*.10-length(v-vec2(S*.055,0.))); if(length(v)<S*.15){ o.c=vec3(.006,.007,.012); o.k=0.; o.g=.96; } inlay(o,sm(.008,-.008,c),p,.0); }
      /* ash has come over it */ float cv=sm(.50,.66,fs(q*.62+k.x)+.18*(n-.5)+.10*sm(S*.8,S,r)); G as=nil(); as.c=ashC(q,.45+.4*n,vn(q*47.)); as.h=.02+.09*cv; as.g=.1; as.m=.15; over(o,as,.03); if(cv<.05)o=o; lay(g,o,1.); }
    else { float d=r/S; if(d>1.4)continue; float an=a*17.+1.3*(vn(vec2(a*23.,r*1.1))-.5),f=abs(fract(an)-.5)/17.*6.28318*r,cr=sm(.050*(1.2-d),.004,f)*sm(1.25,.5,d)*step(.10,d); float rg=min(abs(d-.34-.05*sin(a*31.)),abs(d-.70-.05*sin(a*44.+2.)))*S; cr=max(cr,sm(.040,.006,rg)*step(d,.9)); g.h+=.10*sm(1.2,.2,d)*(h11(floor(an)*3.+step(.34,d)*7.+step(.70,d)*13.)-.5)*step(d,1.)-.10*cr+.04*sm(1.,.0,d); g.c=mix(g.c,mix(uP[0],uP[1],.3+.6*n)*1.05,sm(1.05,.55,d+.3*(n-.5))*.85); g.c*=1.-.8*cr; g.g=mix(g.g,.45,sm(1.,.6,d)); float hot=cr*sm(.75,.05,d); g.e=max(g.e,hot*.85); g.c=mix(g.c,uP[9]*.7,hot*.8); }
#elif SEC==1
    if(k.w<1.5){ if(r<S){ G o=nil(); o.c=vec3(.01); o.g=.95; o.i=1.; o.h=.010; lay(g,o,1.); float bar=1e3; for(int j=0;j<4;j++){ vec2 u=rot(float(j)*.7854+.3927)*v; bar=min(bar,abs(u.x)); } float rr=min(abs(r-S*.36),abs(r-S*.70)); float t=max(ln(bar,.030,px)*step(S*.34,r),ln(rr,.032,px)); if(t>.01){ G m=nil(); m.c=mix(uP[11],uP[12],sat(.2+.8*n)); m.k=.92; m.g=.78; m.h=.045; lay(g,m,t); g.i*=1.-t; } } brass(g,p,r-S-.02,a*6.28318*S,.19,9.); g.i*=step(r,S-.15); }
    else if(k.w<2.5){ if(r>S+.1)continue; G o=strata(q,.0); o.c*=.62; o.g=.86; o.h=-.010; lay(g,o,sm(S+.04,S,r)); brass(g,p,r-S*.95,a*6.28318*S,.13,9.); brass(g,p,r-S*.60,a*6.28318*S*.6,.055,9.); brass(g,p,r-S*.34,a*6.28318*S*.34,.045,9.); float fa,s=starOf(v,16.,S*.245,S*.12,fa); { float kk=sm(.008,-.006,s); inlay(g,kk*(.5+.5*fa),p,.0); } for(int j=0;j<5;j++){ float fj=float(j),R1=S*(j<2?.60:j<4?.34:.95),an=fj*2.1+k.x; vec2 w=v-R1*vec2(sin(an),-cos(an)); float rr=S*(j<2?.085:j<4?.060:.10),d=length(w); if(d<rr){ G z=nil(); z.c=mix(vec3(.03,.10,.18),vec3(.42,.62,.68),sm(.2,-.6,dot(w,vec2(.8,.6))/rr)); z.g=.95; z.h=.03+rr*.55*sqrt(1.-d*d/(rr*rr)); z.e=.05; z.w=1.; lay(g,z,1.); } else g.c*=1.-.45*sm(rr+.08,rr,d); } }
    else { float d=r/(S*(1.+.05*sin(a*37.7)+.04*sin(a*63.))); if(d>1.18)continue; if(d>.86){ float z=sm(1.18,1.,d)*sm(.84,.95,d); g.h+=.13*z*(.7+.6*n); g.c=mix(g.c,mix(uP[3],uP[2]*.5,n),z*.7); } else { float an=a*18.,rn=d*3.2+.35*(h11(floor(an)*3.7)-.5),ri=floor(rn); an+=.5*mod(ri,2.); float f=fract(an)-.5,id=h21(vec2(floor(an)+ri*31.,ri)); float w=.86*(1.-pow(fract(rn),3.)),e=(w*.5-abs(f)); G o=nil(); o.c=mix(vec3(.030,.085,.130),mix(vec3(.07,.21,.36),vec3(.46,.68,.75),pow(fract(rn),2.)),.25+.75*id); o.c*=f>0.?.62:1.12; o.h=-.10+.20*(1.-d)*0.+.17*fract(rn)*(.5+.7*id)-.15*abs(f); o.g=.93; o.e=.04+.20*pow(fract(rn),3.)*id; o.w=step(.5,id); o.c*=1.-.7*sm(.06,.0,e); if(d<.16){ o.c=vec3(.004,.012,.020); o.g=.98; o.h=-.13; o.e=0.; } lay(g,o,1.); } }
#else
    if(k.w<1.5){ /* the pool: eight lobes */ float lb=S*(.90+.10*abs(cos(a*6.28318*4.))),d=lb-r; if(d<-.30)continue; if(d<.0||d<.20){ G o=wmar(p,.4,1.05); o.h=.075-.035*sm(.05,.0,min(d+.30,.20-d)); float e=d+.05; lay(g,o,1.); gold(g,ln(d+.225,.018,px)+ln(d-.135,.022,px),p); float dm=abs(fract(a*32.)-.5)*2.; gem(g,LAPIS*1.4,sm(.10,-.10,dm+abs(d+.04)/.10-1.),p); } else { g=nil(); float wv=sin(length(v-vec2(.3,.2)*S)*13.)*.5+sin(length(v+vec2(.4,.1)*S)*17.)*.5; g.c=mix(vec3(.0045,.0040,.0100),vec3(.010,.012,.026),n); g.g=.988; g.h=-.060+.0016*wv; g.c*=1.-.6*sm(.34,.20,d); g.c=mix(g.c,vec3(.02,.05,.045),sm(.60,.8,fs(q*1.1))*.35);
        /* leaves on it */ vec2 lq=v/.52,li=floor(lq); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 gi=li+vec2(x,y); float hk=h21(gi+k.xy); if(hk<.52)continue; vec2 o=(gi+.5+(h22(gi+k.yx)-.5)*.7)*.52; if(length(o)>S*.70)continue; vec2 w=v-o; float R1=.13+.13*fract(hk*9.),d1=length(w),an=atan(w.y,w.x)+hk*40.; float ntch=abs(mod(an+3.1416,6.28318)-3.1416); if(d1<R1&&ntch>.22*(1.-d1/R1)+.10){ G z=nil(); float vv=abs(fract(an*1.7507)-.5); z.c=mix(vec3(.014,.060,.042),vec3(.045,.125,.070),d1/R1)*(.75+.5*n); z.c=mix(z.c,vec3(.16,.05,.07),sm(R1*.80,R1,d1)*.6); z.c*=.8+.35*sm(.02,.12,vv); z.g=.62; z.h=-.040+.018*sm(R1*.6,R1,d1); z.m=.25; g=z; } else g.c*=1.-.5*sm(R1+.05,R1,d1); } } }
    else if(k.w<2.5){ if(r>S)continue; G o=wmar(p,.8,1.02); lay(g,o,1.); gem(g,ONYX,sm(.0,.03,r-S*.88)*sm(S,S-.02,r),p); gold(g,ln(r-S*.985,.022,px)+ln(r-S*.88,.022,px)+glyph(vec2(a*52.,(r-S*.934)/(S*.085)+.5),8.)*step(abs(r-S*.934),S*.040),p); float fa,s1=starOf(v,16.,S*.84,S*.56,fa); gem(g,mix(LAPIS,LAPIS*2.6,fa),sm(.006,-.006,s1),p); gold(g,ln(s1,.018,px),p); float s2=starOf(rot(.19635)*v,8.,S*.60,S*.33,fa); gem(g,mix(CARN*.55,CARN,fa),sm(.006,-.006,s2),p); gold(g,ln(s2,.018,px),p); if(r<S*.32){ G z=wmar(p,.2,1.05); z.h=.008; lay(g,z,1.); gold(g,ln(r-S*.31,.022,px),p); flower(g,v,S*.28,.8,p); } }
    else { if(r>S)continue; G o=wmar(p,.9,.95); lay(g,o,1.); float R0=S*.50; /* flames of gold round a disc of onyx */ float fl=.5+.5*sin(a*6.28318*24.+3.*sin(a*6.28318*3.)),R2=R0*(1.10+.42*pow(fl,2.)+.18*pow(.5+.5*sin(a*6.28318*8.),3.)); float t=sm(.01,-.01,r-R2)*step(R0,r); gold(g,t,p); g.e=max(g.e,ln(r-R0,.030,px)*.55); if(r<R0-.02){ G z=nil(); z.c=vec3(.0032,.0022,.0065); z.g=.985; z.h=-.006; lay(g,z,1.); } gem(g,ROSEQ,sm(.012,-.004,abs(r-S*.90)-.045),p); gold(g,ln(r-S*.90,.062,px)-ln(r-S*.90,.045,px)+ln(r-S*.985,.020,px),p); float m8=fract(a*16.)-.5; vec2 w=vec2(m8/16.*6.28318*S*.90,r-S*.90); gold(g,sm(.034,.024,length(w)),p); }
#endif
  }
#endif
}
`;
  const GROUND = `
#if SEC==1
/* crystals standing: the highest of the prisms about; f how many a tile, up how tall they may be here, den how many are left out */
G spires(vec2 q,float f,float sd,float up,float den){ G g=nil(); g.h=-9.; vec2 u=q*f,i=floor(u); float bz=-9.,bh=0.,bid=0.,brg=0.,bfc=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); float id=h21(c+sd); if(id<den||up<=.02)continue; vec2 h=h22(c*1.7+sd),o=c+.5+(h-.5)*.62,v=u-o; float an=h21(c+sd+7.)*1.0472,R=.26+.24*h.x; vec2 a1=vec2(cos(an),sin(an)),a2=vec2(cos(an+1.0472),sin(an+1.0472)),a3=vec2(cos(an+2.0944),sin(an+2.0944)); vec3 d=vec3(dot(v,a1),dot(v,a2),dot(v,a3)),m=abs(d); float dh=max(m.x,max(m.y,m.z)); if(dh>R)continue; float md=m.x+m.y+m.z-dh-min(m.x,min(m.y,m.z)); /* (the second nearest side: where two meet there is a ridge) */ float H=up*(.34+.86*h.y*h.y+.20*id),z=H-dh/f*(1.15+.7*h.x)+dot(v,h22(c+sd+3.)-.5)*.35/f; if(z>bz){ bz=z; bh=sat(z/max(H,.05)); bid=h21(c+sd+11.); brg=sm(.045,.008,dh-md); float s1=dh==m.x?0.:dh==m.y?1.:2.; float sg=dh==m.x?d.x:dh==m.y?d.y:d.z; bfc=h11(bid*31.+s1*3.7+step(0.,sg)*11.); brg=max(brg,sm(.05,.0,R-dh)*.6); } }
  if(bz<-5.)return g; g.h=bz; float n=fb(q*4.1+bid*9.),sh=pow(.5+.5*cos(bfc*6.28+n*3.+bh*4.),3.); vec3 lo=vec3(.0055,.0230,.0330),mi=mix(vec3(.022,.090,.125),vec3(.018,.055,.140),step(.6,bid)),hi=vec3(.30,.56,.62); g.c=mix(lo,mi,sat(.15+.75*bfc))*(.55+.75*bh); g.c=mix(g.c,hi,sh*.34*bh+.40*pow(bh,5.)); g.c=mix(g.c,hi*1.1,brg*(.25+.45*bh)); g.g=.92; g.e=.030*sh*bh+.10*pow(bh,7.); g.w=step(.45,bid); g.m=.05; return g; }
#endif
void arena(vec2 p,inout G g,L l);
G ground(vec2 p){ L l=land(p); vec2 q=p+uK.x; float n1=fs(q*.95+31.),n2=vn(q*3.3+5.),n3=vn(q*11.),px=uO.z; G g=loam(p,l); marks(p,g,l);
  /* the foot of what stands is darker */ { float t=sm(.95,.25,l.tr+.3*(n1-.5)); g.c*=1.-.30*t; g.g-=.12*t; }
#if ARENA==0
  float w=l.wd+.16*(n1-.5);
  if(w>-1.3){
#if SEC==0
    /* a ridge: blocks of old lava heaved up, broken, opaque; scree at its foot */ { vec4 s=lump(q*3.3+7.); float sc=sm(-1.25,-.25,w)*step(1.05-sm(-1.2,-.2,w),s.y); if(sc>0.){ G o=nil(); o.c=mix(uP[0],uP[4],s.y*.8)*(.7+.6*n3); o.h=g.h+.13*sm(.0,.30,s.x)*(s.y+.2)+dot(s.zw,vec2(.05,-.06)); o.g=.3; lay(g,o,sm(.0,.05,s.x)); }
      vec2 e=q+.5*(vec2(vg(q*.8),vg(q*.8+9.))-.5); vec4 k=lump(e*.98); vec4 k2=lump(e*2.6+3.); float rise=sm(-.30,.55,w+.35*(k.y-.5)); if(rise>.0){ G o=nil(); float str=fract((q.y*.35+q.x*.12+k.y*3.+.3*n1)*6.); o.h=-.12+rise*(.34+.52*k.y)+dot(k.zw,vec2(h11(k.y*7.)-.6,h11(k.y*11.)-.5))*.42*rise+.09*(k2.y-.5)*rise+dot(k2.zw,vec2(.07,-.05))-.20*sm(.10,.0,k.x)*rise-.04*sm(.05,.0,k2.x); o.c=mix(uP[0],uP[1],sat(.25+.55*k.y+.35*(n1-.5)+.25*(k2.y-.5)))*(.80+.4*n3); o.c=mix(o.c,uP[2]*.55,sm(.12,.05,k2.x)*sm(.0,.05,k2.x)*.4*n2); o.g=.34; /* ash lies on what is flat on top */ float as=sm(.40,.62,n1+.25*(k2.y-.5))*sm(.10,.28,k.x)*rise; o.c=mix(o.c,uP[5]*.62*(.8+.4*n3),as*.75); o.m=.1*as; over(g,o,.02); } }
#elif SEC==1
    /* rock of the deep, and out of it six-sided crystals, pointed, each leaning its own way; further in only the dark rock */ { vec4 k=lump(q*1.02+5.); vec4 k2=lump(q*2.9+3.); float rise=sm(-.35,.50,w+.40*(k.y-.5)),far_=sm(1.7,3.1,l.wd); if(rise>0.){ G o=strata(q,.4); o.h=-.10+rise*(.20+.40*k.y)+dot(k.zw,vec2(h11(k.y*7.)-.5,h11(k.y*11.)-.6))*.40+.08*(k2.y-.5)-.03*sm(.05,.0,k2.x); o.h-=.22*sm(.09,.0,k.x)*rise; o.c*=(1.-.6*sm(.06,.0,k.x))*(1.-.50*far_); over(g,o,.02); }
      if(w>-.55){ G c1=spires(q,.86,3.,sm(-.45,.45,w)*(1.-.65*far_),.44),c2=spires(q+4.7,2.05,9.,sm(-.60,-.1,w)*(1.-.5*far_),.52); c2.h*=.62; if(c2.h>c1.h)c1=c2; if(c1.h>g.h){ c1.c*=1.-.45*far_; c1.e*=1.-far_; g=c1; } } }
#else
    CAL=1.; /* a parapet of white marble: plinth, wall, coping of gold; little domes on it */ { float z=l.wd; g.c*=1.-.45*sm(-.45,-.05,z); if(z>-.10){ G o=wmar(p,.55,.98); float h_=.24*sm(-.10,-.06,z)+.38*sm(.06,.10,z)+.12*sm(.16,.20,z); o.h=h_-.05*sm(.03,.0,abs(z-.20)); gold(o,ln(z-.27,.030,px)+ln(z+.02,.018,px),p); if(z>.33){ vec2 u=p/.98,i=floor(u),f=(u-i-.5)*.98; float d=length(f); gem(o,LAPIS*1.2,sm(.02,.0,abs(max(abs(f.x),abs(f.y))-.40)-.022),p); if(d<.27){ float zz=sqrt(1.-d*d/.0729); o.h+=.20*zz+.10*sm(.06,.0,d); float rb=abs(sin(atan(f.y,f.x)*6.)); o.c=mix(uP[11],uP[12],.35+.6*rb*zz); o.k=.94; o.g=.86; } else o.c*=1.-.4*sm(.36,.27,d); } over(g,o,.004); } }
#endif
  }
#endif
  arena(p,g,l);
  if(uK.y>.5){ /* the edge over the drop */
#if SEC==0
    float E=l.E+.24+.44*(vg(q*.52+9.)-.5)+.20*(vg(q*1.7+40.)-.5)+.07*(n3-.5); if(E<=0.){ g=nil(); g.h=-9.; return g; } vec4 k=lump(q*1.55+11.); if(E<.75&&l.wd<-.3){ float z=sm(.75,.05,E); g.h+=z*((k.y-.42)*.26+dot(k.zw,vec2(.10,-.12)))-.12*sm(.06,.0,k.x)*z; vec3 rk=mix(uP[0],uP[1],.2+.6*k.y)*(.8+.4*n3); g.c=mix(g.c,rk,sm(.40,.75,z+.5*(k.y-.5))*.85); g.c*=1.-.6*sm(.05,.0,k.x)*z; g.g=mix(g.g,.34,z*.6); g.c=mix(g.c,uP[2]*.5,sm(.05,.0,E)*.45); }
#elif SEC==1
    /* down in broken steps, the tide's damp on them */ float E=l.E+.52+.36*(vg(q*.55+9.)-.5)+.14*(vg(q*1.9+40.)-.5); if(E<=0.){ g=nil(); g.h=-9.; return g; } if(E<.92&&l.wd<-.3){ float TR=.30,ee=E+.10*(n2-.5),s=min(2.,floor(ee/TR)),f=ee-s*TR,dn=(3.-s)*.135; G o=strata(q*1.3+s*9.,.35); o.h=o.h*.5-dn-.03*sm(.06,.0,f); o.c=mix(o.c,uP[2]*.45,sm(.06,.02,f)*(.3+.7*n2)); o.c*=1.-.45*sm(TR*.45,.0,TR-f); vec4 k=lump(q*2.2+s*5.); if(k.y>.90){ G m=stone_(q,3.1); m.h=o.h+.06*sm(.0,.2,k.x); m.e+=.10; o=m; } o.g=max(o.g,.74); lay(g,o,1.); }
#else
    CAL=1.; /* cut clean: a lip of marble, gold, lozenges of lapis; a few bays have fallen */ R r=slab(p+5.,2.1); float bay=step(.86,h11(r.k*7.)),E=l.E+.30-bay*(.16+.22*vn(q*2.7)); if(E<=0.){ g=nil(); g.h=-9.; return g; } if(E<.52&&bay<.5&&l.wd<-.3){ G o=wmar(p,.7,1.06); o.h=.105-.075*sm(.10,.0,E)-.045*sm(.04,.0,.52-E); lay(g,o,1.); float al=p.x+p.y*.93; gold(g,ln(E-.455,.022,px)+ln(E-.105,.045,px),p); float dm=abs(fract(al/.42)-.5)*2.; float dz=dm+abs(E-.28)/.105; gem(g,mod(floor(al/.42),2.)<.5?LAPIS*1.4:CARN,sm(1.02,.86,dz),p); gold(g,sm(.10,.03,abs(dz-1.08)),p); } else if(bay>.5){ g.c=mix(g.c,uP[5],sm(.03,.0,E)*.4); g.h-=.03*sm(.12,.0,E); }
#endif
  }
  return g; }
void main(){ vec2 p=uO.xy+gl_FragCoord.xy*uO.z; G g=ground(p); o0=vec4(sqrt(clamp(g.c,0.,1.)),sat(g.m)); o1=vec4(g.h,g.g,g.e,sat(g.m)); o2=vec4(sat(g.i),sat(g.k),sat(g.w),sat(g.b)); gl_FragDepth=clamp(.5-g.h*.4,.0001,.9999); }
`;
  const LAND = nx => [`
L land(vec2 p){ vec2 u=(p-uX.xy)*uX.zw+.5/${nx}.; vec4 f=textureLod(uF,u,0.),h=textureLod(uH,u,0.); return L(-f.y,f.x,f.z,h.x,h.y,h.z,h.w); }
`, `
/* the Great Crater: r 14.5 */
L land(vec2 p){ return L(14.75-length(p),-3.,-3.,9.,9.,0.,0.); }
`, `
/* the Balance Hall: r 14.5, its north cut off at -7.2 */
L land(vec2 p){ return L(min(14.75-length(p),p.y+7.45),-3.,-3.,9.,9.,0.,0.); }
`, `
/* the Heart of the Moon: an island of 15.6 */
L land(vec2 p){ return L(17.75-length(p),-3.,-3.,9.,9.,0.,0.); }
`
];
  const ARENAS = ['\nvoid arena(vec2 p,inout G g,L l){}\n', `
/* the Great Crater: beaten ash over old lava, broken from the middle out by what fell here; what lies below still glows in the cracks; three steps of the bowl; an old dial of the moon, half gone */
void arena(vec2 p,inout G g,L l){ float px=uO.z,r,a; ringd(p,r,a); vec2 q=p+uK.x; float n=fb(q*3.1),w1=fs(q*.9+3.),n3=vn(q*13.),far=fs(q*.23+40.);
  vec2 w=p+.55*(vec2(vg(q*.55+3.),vg(q*.55+19.))-.5)+.12*(vec2(vn(q*2.7),vn(q*2.7+9.))-.5); float wr=length(w),wa=atan(w.x,-w.y)/6.28318;
  /* the dial: a broad ring of basalt with the moon's nights in gold, broken by the cracks, ash over most of it */
  { float d=r-8.15; if(abs(d)<1.15){ G o=nil(); float N=16.,f=fract(a*N+.5)-.5,id=mod(floor(a*N+.5),N),ja=(.5-abs(f))/N*6.28318*r,jd=min(ja,1.15-abs(d)); o.c=mix(uP[0],uP[1],sat(.22+.6*w1+.3*(h11(id*3.)-.5)+.2*(n-.5)))*.92; o.h=.050+(h11(id*7.)-.5)*.060-.07*sm(.030,.006,jd); o.c*=1.-.8*sm(.028,.006,jd); o.g=.55; vec2 m=vec2(f/N*6.28318*8.15,d); float R1=.52,ph=(id-8.)*.125*R1*1.04,m1=R1-length(m),m2=R1-length(m-vec2(ph,0.)),mm=id==0.?m1:id==8.?-1.:min(m1,-m2); inlay(o,max(sm(-.004,.012,mm),ln(m1,.014,px)),p,.22); inlay(o,ln(abs(d)-.93,.024,px)+ln(abs(d)-.80,.010,px)+tick(a,r,128.,.012)*step(.80,abs(d))*step(abs(d),.92),p,.30); float cv=fs(q*.42+71.)+.16*(n-.5)-.10*sm(.4,1.1,abs(d)); G as=nil(); as.c=ashC(q,.42+.4*n,vn(q*47.)); as.h=-.03+.30*sm(.44,.62,cv); as.g=.1; as.m=.15; over(o,as,.03); lay(g,o,1.); } }
  /* blocks between the cracks lie a little askew */
  float NR=17.,an=wa*NR+.35*(vg(q*.8+61.)-.5),ai=floor(an),rk=wr<2.6?0.:wr<5.2?1.:wr<9.2?2.:3.; float kb=h21(vec2(mod(ai+NR,NR),rk*7.+1.)); float inn=sm(13.2,4.,wr); g.h+=inn*((kb-.5)*.085+dot(w-normalize(w+1e-4)*(rk*3.4+1.5),vec2(h11(kb*7.)-.5,h11(kb*13.)-.5))*.022);
  /* the cracks */ float id2=h11(mod(floor(an+.5),NR)*3.7+1.),f=abs(fract(an+.5)-.5)/NR*6.28318*wr,lim=5.5+8.5*id2,wd=(.030+.105*sm(lim,1.5,wr))*(.55+.9*vn(q*1.9)); float cr=sm(wd,wd*.25,f)*sm(lim,lim-1.4,wr)*sm(1.0,1.7,wr); float deep=cr; float r1=min(abs(wr-2.6-.35*(vg(q*.9)-.5)),min(abs(wr-5.2-.6*(vg(q*.6+9.)-.5)),abs(wr-9.2-.8*(vg(q*.5+5.)-.5)))); float cg=sm(.35,.55,vn(vec2(wa*9.+wr*.2,rk*3.))); deep=max(deep,sm(.055,.012,r1)*cg*sm(12.,8.,wr)); { float hair=net(q,1.15,.020,5.)*sm(.45,.62,fs(q*.4+15.))*inn; deep=max(deep,hair*.55); }
  g.c=mix(g.c,mix(uP[0],uP[1],.35+.6*n),sm(.34,.04,min(f+.12*step(lim,wr),r1+.2*(1.-cg)))*inn*.75); g.h-=.13*deep; g.c*=1.-.88*deep; g.g=mix(g.g,.5,deep); g.k*=1.-deep; float hot=deep*sm(10.5,1.5,wr+2.4*(far-.5)); g.e=max(g.e,hot*.72); g.c=mix(g.c,mix(uP[9],vec3(.95,.30,.08),sm(2.,9.,wr))*.55,hot*.7);
  /* what melted: black glass, in sheets round the middle and in tongues */ { float m=fs(q*.38+21.)+.12*(n-.5)-.022*wr+.13*sm(3.6,1.6,wr); float k=sm(.60,.625,m)*sm(12.5,11.,r); if(m>.57&&k>=0.){ g.c*=1.-.35*sm(.57,.60,m)*(1.-k); if(k>0.){ vec4 b=lump(q*1.05+3.); vec4 b2=lump(q*3.3+5.); G o=nil(); o.c=vec3(.0055,.0065,.0120)*(1.+.8*n); o.g=.985; float c2=sm(.030,.005,b.x/1.05); o.h=-.012+(b.y-.5)*.030+dot(b.zw,vec2(h11(b.y*7.)-.5,h11(b.y*5.)-.5))*.045-.045*c2+.004*sin(length(q-b.zw)*9.); float hh_=c2*sm(9.,2.,wr); o.e=hh_*.6; o.c=mix(o.c,uP[9]*.4,hh_*.5); o.c=mix(o.c,uP[4]*.6,sm(.10,.02,b2.x)*step(.80,b2.y)*.5); lay(g,o,k*(1.-deep*.8)); } } }
  /* the middle: where it struck; a floor of glass with light under it */ if(wr<1.75){ float d=wr/1.62; vec4 b=lump(q*1.7+9.); G o=nil(); o.c=vec3(.006,.007,.012); o.g=.988; float c2=sm(.045,.008,b.x/1.7); o.h=-.070+(b.y-.5)*.05-.05*c2; o.e=c2*.80; o.c=mix(o.c,uP[9]*.6,c2*.7); lay(g,o,sm(1.02,.95,d)); } { float rm=exp(-pow((wr-1.85)*3.4,2.)); g.h+=.10*rm*(.6+.8*n); g.c=mix(g.c,uP[5]*.62*(.7+.6*n3),rm*.55*(1.-deep)); }
  /* pale dust thrown out in rays */ { float ry=pow(.5+.5*sin(wa*6.28318*23.+4.*w1),5.)*sm(13.,3.,wr)*sm(1.6,2.6,wr)*(.5+.8*n)*(1.-deep)*step(g.g,.9); g.c=mix(g.c,uP[5]*.78,ry*.30); }
  /* the steps of the bowl, going up to the rim: scarps with rubble at their feet, the light's side pale */ { float ew=r+.55*(vg(q*.45+91.)-.5)+.12*(n-.5); for(int i=0;i<3;i++){ float R1=i==0?11.35:i==1?12.75:13.95,d=ew-R1; g.h+=.105*sm(-.10,.05,d); g.c*=1.-.35*sm(-.40,-.02,d)*sm(.05,-.02,d); vec4 b=lump(q*4.1+float(i)*7.); float z=sm(-.42,-.08,d)*sm(.08,-.05,d); if(b.y>.45&&z>0.){ G o=nil(); o.c=mix(uP[0],uP[4],b.y*.9)*(.7+.6*n3); o.h=g.h+.10*sm(.02,.26,b.x)*b.y; o.g=.3; lay(g,o,z*sm(.02,.07,b.x)); } g.c=mix(g.c,uP[5]*.66,sm(.10,.02,abs(d-.05))*.45); } }
  g.c*=vec3(1.05,1.01,.94)*(.62+.24*sm(.25,.75,far)); }
`, `
/* the Balance Hall: rings of dark stone, polished, brass between them, moonstone in some; where the two pans' plates lie, two rounds of moonstone in brass: she in the west, the sun in the east; stars laid in silver; a kerb of brass where it falls away */
const vec2 PLT=vec2(6.3,-1.4);
void star2(inout G g,vec2 p,vec2 c,float R,float px){ float fa,s=starOf(p-c,4.,R,R*.22,fa); inlay(g,sm(.010,-.006,s)*(.6+.4*fa),p,.0); }
void arena(vec2 p,inout G g,L l){ float px=uO.z,r,a; ringd(p,r,a); vec2 q=p+uK.x; float n=fb(q*3.1),n1=fs(q*.31+5.),n3=vn(q*13.),v;
  float rs[8]; rs[0]=0.;rs[1]=2.3;rs[2]=4.5;rs[3]=6.8;rs[4]=9.1;rs[5]=11.4;rs[6]=13.7;rs[7]=16.; int ri=0; for(int i=0;i<7;i++)if(r>=rs[i])ri=i; float r0=rs[ri],r1=rs[ri+1],fr_=float(ri); float N=ri==0?1.:floor(max(6.,3.14159*(r0+r1)/2.7)+.5),aa=a*N+h11(fr_*3.3)*3.,ui=mod(floor(aa),N),uf=fract(aa); float jr=min(r-r0,r1-r),ju=ri==0?9.:min(uf,1.-uf)/N*6.28318*r,jd=min(jr,ju),k=h21(vec2(ui,fr_*7.+3.)); vec2 lp=vec2((uf-.5)/N*6.28318*r,r-(r0+r1)*.5);
  /* the plates */ { G o=nil(); vec3 lo=vec3(.0040,.0135,.0180),mi=vec3(.0125,.0370,.0455),hi=vec3(.036,.088,.098),ve=vec3(.060,.130,.140); if(k>.80){ lo=vec3(.007,.011,.022); mi=vec3(.018,.028,.052); hi=vec3(.045,.068,.112); } else if(k<.18){ lo=vec3(.003,.008,.012); mi=vec3(.0075,.0200,.0260); hi=vec3(.022,.050,.060); } o.c=marble(p,k,lo,mi,hi,ve,.75,v)*(.82+.40*h11(k*7.7)); o.g=.88-.18*n1-.08*v; o.h=(h11(k*5.1)-.5)*.034+dot(lp,vec2(h11(k*3.)-.5,h11(k*9.)-.5))*.020-.0025*v;
    bool ms=ri>1&&h11(k*23.)>.70; if(ms){ G z=stone_(p*1.0+k*31.,1.15); float in_=sm(.20,.24,jd); z.h=z.h*.35-.012; z.c*=.80; z.e*=.8; lay(o,z,in_); o.c*=1.-.5*sm(.05,.0,abs(jd-.22)); inlay(o,ln(jd-.215,.022,px),p,.0); }
    else if(h11(k*41.)>.58)inlay(o,ln(jd-.20,.013,px),p,.2);
    o.h-=.050*sm(.040,.004,ju); o.c*=1.-.80*sm(.036,.010,ju); o.c+=hi*.5*sm(.028,.0,abs(ju-.065))*(.4+.6*n3); float ck=net(q,.62,.026,5.)*sm(.56,.70,fs(q*.21+15.)); o.h-=.030*ck; o.c*=1.-.7*ck; o.e+=ck*.10*sm(.6,.75,fs(q*.21+15.));
    /* stars on some of them, joined by a thread */ if(!ms&&ri>2&&h11(k*61.)>.45){ vec2 P0=(h22(vec2(k*9.,1.))-.5)*vec2(1.7,1.4),P1=(h22(vec2(k*9.,2.))-.5)*vec2(1.7,1.4),P2=(h22(vec2(k*9.,3.))-.5)*vec2(1.7,1.4); float t=min(seg(lp,P0,P1),seg(lp,P1,P2)); inlay(o,ln(t,.007,px)*.9,p,.0); float fa; for(int i=0;i<3;i++){ vec2 c=i==0?P0:i==1?P1:P2; float s=starOf(lp-c,4.,i==1?.17:.11,i==1?.040:.028,fa); inlay(o,sm(.008,-.004,s),p,.0); } }
    lay(g,o,1.); }
  /* rings of brass between them, graven; degrees on the widest */ for(int i=1;i<7;i++){ float W=i==6?.20:i==3?.115:.060; brass(g,p,r-rs[i],a*6.28318*rs[i],W,3.+float(i)); } { float d=r-13.05; inlay(g,ln(d,.012,px)+tick(a,r,360.,.008)*step(.0,d)*step(d,.16)+tick(a,r,72.,.013)*step(.0,d)*step(d,.30)+tick(a,r,24.,.020)*step(.0,d)*step(d,.42),p,.0); float gy=glyph(vec2(a*24.*6.,(d+.22)/.26+.5),4.)*step(abs(d+.22),.13)*step(abs(fract(a*24.+.5)-.5),.17); inlay(g,gy,p,.0); }
  /* the middle: the beam's own sign, a star of sixteen in a round of moonstone */ if(r<2.2){ G o=stone_(p*1.0+7.,1.6); o.c*=.62; o.h=o.h*.25; o.e*=.7; lay(g,o,sm(2.02,1.98,r)); float fa,s=starOf(p,16.,1.72,.92,fa); if(s<0.){ g.c=mix(g.c,vec3(.006,.018,.026)*(1.+n),.88); g.e*=.2; } inlay(g,ln(s,.020,px)+sm(.008,-.006,s)*fa*.72,p,.0); inlay(g,ln(r-1.90,.030,px)+ln(r-.52,.026,px)+tick(a,r,48.,.012)*step(1.78,r)*step(r,1.88),p,.0); if(r<.50){ G z=nil(); z.c=vec3(.35,.55,.62)*(.5+.6*n); z.g=.95; z.h=.05*sqrt(1.-r*r/.25); z.e=.30; z.w=1.; lay(g,z,1.); } }
  /* a long rod from plate to plate, under the floor's glass: the balance's line */ { float d=abs(p.y-PLT.y+.0); float x=abs(p.x); if(x<4.0&&x>2.35)brass(g,p,p.y-PLT.y,p.x,.10,8.); }
  /* the two plates */ for(int i=0;i<2;i++){ vec2 c=vec2(i==0?-PLT.x:PLT.x,PLT.y),w=p-c; float d,b; ringd(w,d,b); if(d>2.95)continue; g.c*=1.-.55*sm(2.95,2.45,d); if(d<2.52){ G o=stone_(w*1.0+float(i)*17.+3.,1.35); o.h=.055+o.h*.30; o.c=mix(o.c,i==0?vec3(.10,.17,.21):vec3(.17,.12,.06),.40)*.86; o.e*=.7; lay(g,o,1.); brass(g,p,d-2.36,b*6.28318*2.36,.155,9.); g.h+=.05*sm(2.2,2.25,d)*sm(2.52,2.47,d); brass(g,p,d-1.72,b*6.28318*1.72,.045,9.); inlay(g,glyph(vec2(b*36.,(d-1.98)/.30+.5),float(i)*5.+3.)*step(abs(d-1.98),.15),p,.0); float t; if(i==0){ float R1=1.02; t=sm(-.006,.012,min(R1-length(w),length(w-vec2(.44,-.08))-R1*.86)); t=max(t,ln(d-1.22,.012,px)); } else { float fl=.5+.5*sin(b*6.28318*16.),R2=.62*(1.18+.62*pow(fl,1.7)); t=sm(.012,-.010,d-R2)*step(.60,d); t=max(t,ln(d-.60,.03,px)); t=max(t,ln(d-.40,.012,px)); } g.c*=1.-.35*sm(1.6,1.3,d); inlay(g,t,p,.0); } }
  /* the kerb in the north */ { float d=p.y+7.45; if(d<.62){ G o=nil(); float v2; o.c=marble(p,.3,vec3(.004,.010,.014),vec3(.012,.030,.038),vec3(.034,.080,.090),vec3(.13,.26,.27),.7,v2); o.g=.88; o.h=.070; lay(g,o,1.); brass(g,p,d-.50,p.x,.075,9.); float dm=abs(fract(p.x/.52)-.5)*2.; float dz=dm+abs(d-.24)/.15; G z=stone_(p*2.+3.,2.); z.h=.085; z.e+=.05; lay(g,z,sm(1.,.88,dz)); inlay(g,sm(.10,.03,abs(dz-1.05)),p,.0); } }
  g.g-=.16*sm(.52,.80,fs(q*.44+91.))*step(g.g,.97); g.b=0.; }
`, `
/* the Heart of the Moon: an island of pearl sand, combed by the pull; under it the floor of a drowned court; pools the tide left; foam, and the black water */
const vec2 BELL=vec2(0.,-18.2);
void sea_(inout G g,vec2 q,float dp){ float n=vg(q*.6),w=sin(length(q*vec2(1.,1.3)+2.*vg(q*.35))*7.)*.5+.5; g=nil(); g.c=mix(vec3(.030,.046,.075),vec3(.0065,.0085,.0210),sm(.0,1.1,dp))*(.8+.5*n); g.g=.985; g.h=-.115+.010*w*sm(.05,.6,dp); }
void arena(vec2 p,inout G g,L l){ float px=uO.z,r,a; ringd(p,r,a); vec2 q=p+uK.x; float n=fb(q*3.1),w1=fs(q*.9+3.),n3=vn(q*43.),far=fs(q*.20+40.);
  float shore=15.55+.32*(vg(q*.42+3.)-.5)+.20*(vg(q*1.3+9.)-.5)-r;
  /* the drowned court: white marble, a great flower of lapis and rose, a border of writing */
  { G o=wmar(p,.37,.62); R s=slab(p+37.,2.6); o.c*=.70+.35*s.k; o.h=(s.k-.5)*.030-.030*sm(.022,.004,s.d); o.c*=1.-.65*sm(.022,.005,s.d); vec2 c=p-vec2(0.,1.); float d,b; ringd(c,d,b); if(d<7.4){ o.c=wmar(p,.8,.70).c; o.h=.0; gem(o,ONYX,sm(7.05,7.02,d)*sm(6.10,6.13,d),p); gold(o,ln(d-7.08,.035,px)+ln(d-6.06,.035,px)+glyph(vec2(b*66.,(d-6.58)/.56+.5),5.)*step(abs(d-6.58),.28),p); vec4 f=bloom(rot(.19635)*c,16.,5.85,.98); gem(o,mix(LAPIS*2.4,LAPIS,f.z),f.x*step(.52,f.z),p); gold(o,f.y*step(.52,f.z),p); vec4 f2=bloom(c,16.,4.2,1.02); gem(o,mix(ROSEQ*1.7,ROSEQ*.7,f2.z),f2.x*step(.45,f2.z),p); gold(o,f2.y*step(.45,f2.z),p); if(d<2.15){ G z=wmar(p,.2,.75); lay(o,z,1.); gold(o,ln(d-2.10,.040,px),p); float cr=max(d-1.55,1.28-length(c-vec2(.55,-.12))); gold(o,sm(.014,-.012,cr),p); { float m8=fract(b*32.)-.5; gold(o,sm(.030,.018,length(vec2(m8/32.*6.28318*1.83,d-1.83))),p); } } }
    g=o; g.g=min(g.g,.86); }
  /* sand over it: drifts, combed toward the bell in the north */
  { float th=.085+.40*(far-.5)+.10*(w1-.5)+.022*(n-.5)+.12*sm(8.5,12.5,r)-.17*sm(6.6,3.4,length(p-vec2(0.,1.))+2.6*(far-.5)); th=th>.12?.12+(th-.12)*.45:th; vec2 b=p-BELL; float bd=length(b),ba=atan(b.x,b.y); float rk=sin(bd*11.+2.6*vg(q*.35)+.8*vg(q*1.2)); float ln_=pow(.5+.5*rk,1.4); float on=sm(.18,.50,vg(q*.26+31.)); G o=nil(); o.c=mix(uP[3]*vec3(.86,.90,1.06),uP[4]*vec3(.98,.97,1.02),sat(.20+.36*w1+.40*(far-.5)+.18*(n-.5)))*(.80+.36*n3)*vec3(.66,.61,.50); o.c=mix(o.c,o.c*vec3(1.18,.90,1.0),sm(.50,.78,fs(q*.33+81.))*.55); o.c=mix(o.c,o.c*vec3(.84,.98,1.16),sm(.50,.78,fs(q*.29+131.))*.60); o.c*=.80+.34*ln_*on; o.h=th*1.1+.026*ln_*on+.004*(n-.5)+.003*(n3-.5); o.g=.16+.5*step(.990,h21(floor(q*37.))); o.m=.22;
    /* wet toward the water */ float wet=sm(2.1,.35,shore+.6*(n-.5)); o.c*=mix(vec3(1.),vec3(.50,.56,.70),wet); o.g=mix(o.g,.80,wet*.9); o.h*=1.-.45*wet; o.m*=1.-wet;
    over(g,o,.035); }
  /* pools the tide left */ { vec4 T[6]; T[0]=vec4(-10.2,3.6,1.6,.9);T[1]=vec4(8.8,2.4,1.3,.75);T[2]=vec4(-3.4,11.4,1.5,.8);T[3]=vec4(11.,8.8,1.,.6);T[4]=vec4(-11.6,-6.8,1.1,.6);T[5]=vec4(3.8,-6.6,.9,.5); for(int i=0;i<6;i++){ vec2 w=(p-T[i].xy)/(T[i].zw*vec2(1.12,1.25)); float d=length(w)+.22*(vg(q*1.5+float(i)*9.)-.5); if(d>1.7)continue; float M=T[i].w; g.h-=.10*sm(1.55,.95,d); g.c*=mix(vec3(1.),vec3(.50,.56,.70),sm(1.6,1.05,d)); g.g=mix(g.g,.8,sm(1.5,1.05,d)); float e=(1.-d)*M; if(e>0.){ G o=nil(); vec4 k=lump(q*3.4); o.c=mix(vec3(.020,.085,.105),vec3(.006,.022,.042),sm(.0,.50,e))*(.8+.5*n); o.c=mix(o.c,mix(vec3(.05,.07,.08),vec3(.10,.11,.13),k.y),sm(.62,.80,k.y)*sm(.02,.12,k.x)*.55*sm(.5,.1,e)); o.g=.985; o.h=g.h*.2-.085+.003*sin(d*17.);  lay(g,o,sm(.0,.02,e)); g.c=mix(g.c,vec3(.50,.52,.60),sm(.028,.004,abs(e-.018-.012*vn(q*9.)))*.55); } } }
  /* the lanterns' seats */ for(int i=0;i<4;i++){ vec2 c=vec2((i%2==0?-1.:1.)*(i<2?9.2:6.6),i<2?-3.2:7.6),w=p-c; float d,b; ringd(w,d,b); if(d>1.7)continue; g.c*=1.-.40*sm(1.65,1.18,d); if(d<1.22){ float cov=sm(.56,.66,fs(q*.9+float(i)*7.)+.25*(d-.9)); G o=wmar(p,float(i)*.2+.1,.86); o.h=.115-.050*step(1.03,d)-.02*sm(.04,.0,1.21-d); gem(o,LAPIS*1.3,sm(.012,-.004,abs(d-.80)-.10),p); gold(o,ln(d-.91,.016,px)+ln(d-.69,.016,px)+ln(d-1.10,.020,px),p); float m8=fract(b*12.)-.5; gold(o,sm(.045,.030,length(vec2(m8/12.*6.28318*.80,d-.80))),p); if(cov<.7)lay(g,o,1.); } }
  /* the shore: lace on lace, and then the sea */ { float e=shore; for(int i=0;i<3;i++){ float o_=.16+.42*float(i)+.24*(vg(q*(.55+.1*float(i))+float(i)*13.)-.5),d=e-o_; float lace=sm(.085,.0,abs(d))*(.45+.55*sm(.35,.6,vn(q*7.+float(i)*5.)))+.45*sm(.0,.30,-d+.30)*step(d,0.)*sm(.25,.05,abs(cel(q*5.5).x-.30))*step(-.34,d); float k=sat(lace)*(i==0?1.:i==1?.62:.35); g.c=mix(g.c,vec3(.52,.52,.60),k*.72); g.g=mix(g.g,.35,k); g.h+=.012*k; g.m=mix(g.m,.4,k); }
    if(e<.10){ G o; sea_(o,q,-e); lay(g,o,sm(.10,-.02,e)); float wv=0.; for(int i=0;i<3;i++){ float d=-e-.35-.62*float(i)-.30*(vg(q*.5+float(i)*21.)-.5); wv+=sm(.050,.0,abs(d))*sm(.38,.62,vn(q*2.3+float(i)*9.))*(.6-.15*float(i)); } g.c=mix(g.c,vec3(.45,.46,.56),wv*.60); g.g=mix(g.g,.4,wv); float glnt=vn(q*vec2(3.,9.)); g.c+=vec3(.16,.10,.045)*sm(.72,.86,glnt)*sm(.45,.0,abs(p.x+.6)/6.)*step(p.y,0.); } }
  g.b=0.; }
`
];

  /* ======================= 2. the small things in the relief ======================= */
  const IVS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in float aM; layout(location=5) in vec4 aX; layout(location=7) in vec4 i0; layout(location=8) in vec4 i1; layout(location=9) in vec4 i2;
uniform vec4 uO,uV; /* 1 / the relief's size, the layer */ out vec3 vP; out vec2 vU; out vec4 vC,vX; flat out vec4 vI; flat out float vM; out float vZ; out vec3 vN;
void main(){ vec3 P=aP*i0.w; vec2 q=vec2(P.x*i1.x-P.y*i1.y,P.x*i1.y+P.y*i1.x); bool lies=aM>6.5; float z=(P.z+dot(q,i1.zw))*(lies?1.:.695)+i0.z; if(!lies)q.y*=.72; vZ=z; vN=vec3(aN.x*i1.x-aN.y*i1.y,aN.x*i1.y+aN.y*i1.x,aN.z); vP=aP; vU=aU; vC=aC; vX=aX; vI=i2; vM=aM; vec2 w=(q+i0.xy-uO.xy)/uO.z; gl_Position=vec4(w*uV.xy*2.-1.,-z*.8,1.); }`;
  const IFS = `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; in vec3 vP; in vec2 vU; in vec4 vC,vX; flat in vec4 vI; flat in float vM; in float vZ; in vec3 vN; uniform vec3 uP[14]; uniform vec4 uV;
`, IMAIN = `
void main(){ int m=int(vM+.5); float s=vI.w*61.; vec3 tint=pow(vC.rgb,vec3(2.2)),c=tint*vI.rgb; float h=vZ,g=.2,mt=0.,e=0.,hu=0.; float a=fb(vP.xy*4.+s),b=vn(vP.xy*31.+s),d=fb(vec2(vP.x*9.+vP.z*7.,vP.y*9.-vP.z*5.)+s);
  if(m==0){ /* metal */ c=mix(uP[11],uP[12],sat(.15+1.0*a)); mt=.92; g=.78; }
  else if(m==1){ /* rock, broken */ c=mix(uP[0],uP[4],sat(.10+.9*a+.35*(d-.5)))*(.72+.55*b)*vI.rgb*2.; g=.30; }
  else if(m==2){ /* glass, black */ c=vec3(.008,.009,.016); g=.985; }
  else if(m==3){ /* moonstone */ float k=pow(.5+.5*cos(vP.z*19.+a*5.+s),3.); c=mix(vec3(.040,.120,.190),vec3(.60,.86,.94),k*.8+.2*b); g=.94; e=.12+.26*k*vX.z; hu=.6; }
  else if(m==4){ /* leaf, blade */ c*=.55+.9*sat(vP.z*4.)+.3*(a-.5); g=.34; }
  else if(m==5){ /* marble, wax */ c=mix(uP[3],uP[5],sat(.2+.9*a)); g=.62; }
  else if(m==6){ /* what burns */ c=uP[9]; e=.98; g=.4; }
  else if(m==7){ /* a petal */ c*=.72+.45*a+.25*vU.y; g=.24; }
  else if(m==8){ /* a pearl */ c=mix(vec3(.46,.52,.56),vec3(.80,.76,.74),a); g=.93; }
  else if(m==9){ /* a leaf that lies: its veins */ float v=abs(vU.x-.5)*2.; c*=.70+.5*a-.35*sm(.12,.0,v)-.18*step(.8,fract(vU.y*7.-v*2.)); g=.52; }
  else if(m==10){ c=uP[13]; e=.92; hu=1.; g=.5; }
  else if(m==11){ /* basalt, a sign in gold on it */ c=mix(uP[0],uP[1],sat(.2+.9*a))*(.8+.4*b); g=.5; float q=max(abs(vU.x-.5),abs(vU.y-.5)); float t=sm(.03,.012,abs(q-.40))*step(.01,vX.z); vec2 u=vU-.5; t=max(t,vX.z>.4?sm(.02,.0,max(length(u)-.24,.20-length(u-vec2(.10,0.)))):0.); c=mix(c,mix(uP[11],uP[12],.6),t*.9); mt=t*.9; }
  if(vN.z<.02||h<.002+.006*b)discard; o0=vec4(sqrt(clamp(c,0.,1.)),1.); o1=vec4(h,g,e,1.); o2=vec4(0.,mt,hu,1.); }
`;

  /* ======================= 3. as the eye sees it ======================= */
  const VIEW = (sec, arena) => `#version 300 es
precision highp float; precision highp int;
#define SEC ${sec}
#define ARENA ${arena}
out vec4 oC; uniform sampler2D u0,u1,u2; uniform vec4 uO; /* corner (tiles), 1 / px, canvas height */ uniform vec4 uR; /* the relief's corner, 1 / its side in tiles */ uniform vec4 uZ; /* the highest point, a pixel of the relief (tiles), seed, void */
uniform vec3 uL,uKey,uSky,uGnd,uRim,uP[14]; uniform vec4 uGl[16]; uniform float uGn,uAm;
#define DEEP (SEC==0?1.10:.95)
`, VMAIN = `
vec2 UV(vec2 p){return (p-uR.xy)*uR.zw;}
float H(vec2 p){return textureLod(u1,UV(p),0.).x;}
vec3 hueOf(float w){ return mix(uP[9],uP[13],w); }
/* the light a point gives */ vec3 emi(vec2 p,out float ht){ vec2 u=UV(p); vec4 b=textureLod(u1,u,0.); ht=b.x; if(b.z<.02||b.x<-2.)return vec3(0.); return hueOf(textureLod(u2,u,0.).z)*b.z; }
float pool(vec2 p){ vec2 q=mat2(.80,.60,-.60,.80)*(p+uZ.z); q+=1.4*vec2(vg(q*.31),vg(q*.31+9.)); return mix(.66,1.20,sm(.30,.70,fs(q*vec2(.12,.22)+vec2(4.,11.)))); }
/* how much of the light comes through: the castle's pierced windows, the tide's net in the deep */
float gobo(vec2 p){
#if ARENA>0&&SEC==2
  return .80+.42*sm(.35,.70,vg(p*.17+5.));
#elif SEC==2
  float r=.74; for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec2 P=vec2(8.3,7.1),g=floor(p/P-.5+vec2(x,y)); float k=h21(g+5.); if(k<.36)continue; vec2 c=(g+.5+(h22(g+9.)-.5)*.35)*P,v=p-c; float a=.42; v=mat2(cos(a),sin(a),-sin(a),cos(a))*v; v.y*=.72; vec2 w=abs(v); float top=v.y<0.?1.:0.; float d=v.y<-.55?length(vec2(w.x+.42,v.y+.55))-1.55:max(w.x-1.13,v.y-1.65); d=max(d,max(w.x-1.13,-v.y-2.2)); if(d>.10)continue; float in_=sm(.05,-.03,d),fr=sm(-.10,-.13,d); vec2 u=v/.47,i=floor(u+.5),f=u-i; w=abs(f); float st=min(max(w.x,w.y),(w.x+w.y)*.7071)-.27; vec2 f2=fract(u)-.5; float cr=length(f2)-.15; float hole=max(sm(.035,-.035,st),sm(.035,-.035,cr))*fr; hole*=step(.055,abs(v.x-0.)); r=mix(r,mix(.46,2.15,hole),in_); } return r;
#elif SEC==1
  vec2 q=p*.62+.6*vec2(vg(p*.4),vg(p*.4+7.)); vec3 a=cel(q),b=cel(q*1.7+5.); float l=sm(.16,.0,a.y-a.x)+.7*sm(.14,.0,b.y-b.x); return .58+.95*l*sm(.36,.70,vg(p*.22+3.));
#else
  return 1.;
#endif
}
/* what hangs over the land, as polished things see it */
vec3 env(vec2 q){ vec2 w=q+.10*vec2(vg(q*.21+3.),vg(q*.21+17.));
#if SEC==0
  /* stars, Gaia's blue on one side, the sun a point */ vec3 c=mix(vec3(.0025,.0035,.0080),vec3(.014,.036,.095),sm(.45,.85,fs(q*.16+40.))); vec2 g=w*3.1,i=floor(g); float h=h21(i),d=length(fract(g)-.5-(h22(i)-.5)*.6); c+=vec3(1.,.95,.85)*sm(.10,.0,d)*step(.70,h)*(h-.6)*4.; c+=vec3(.7,.8,1.)*.22*sm(.50,.90,fs(w*vec2(.5,.13)+70.)); return c;
#elif SEC==1
  /* the vault far above: seams of moonstone */ vec3 k=cel(w*.55); float v=sm(.09,.0,k.y-k.x); vec3 c=mix(vec3(.010,.035,.050),vec3(.030,.120,.150),fs(w*.21)); return c+vec3(.55,.92,.95)*v*(.25+.75*k.z)*.75+vec3(.85,1.,1.)*.8*sm(.08,.0,k.x)*step(.6,k.z);
#else
  /* the dusk and a warm gleam of the ring, no second sky (v143); a few stars */ vec3 c=mix(vec3(.016,.012,.040),vec3(.075,.045,.105),fs(w*.17+40.)); c+=vec3(1.,.70,.36)*.10*sm(.62,.86,vg(w*vec2(.23,.55)+9.)); vec2 g=w*2.6,i=floor(g); float h=h21(i),d=length(fract(g)-.5-(h22(i)-.5)*.6); c+=vec3(.95,.85,1.)*sm(.09,.0,d)*step(.78,h)*.55; return c;
#endif
}
/* what one sees through a window in the floor: the silver tide, far down, wheels of the engine turning in it */
vec3 under_(vec2 p){
#if SEC==1
  vec2 a=p+vec2(0.,-.55)+uZ.z,b=p+vec2(0.,-1.2)+uZ.z; float n=fs(b*vec2(.7,1.6)+3.),w=pow(.5+.5*sin((b.y*2.2+b.x*.5+2.6*vg(b*.8))*6.),5.); vec3 c=mix(vec3(.004,.020,.030),vec3(.030,.130,.150),n)+vec3(.55,.86,.88)*w*.42*sm(.35,.75,n); vec2 gi=floor(a/1.7+.5),gf=a-gi*1.7; float R=.62,r=length(gf),an=atan(gf.y,gf.x),te=R+.045*sm(-.2,.2,sin(an*20.)); if(h21(gi+3.)>.30&&r<te){ float sp=abs(fract(an/6.28318*6.)-.5)/6.*6.28318*r; if(r>R*.78||r<R*.26||sp<.045){ c=mix(uP[11]*.5,uP[12]*.6,.3+.6*vn(gf*7.))*(.55+.55*sat(-gf.y/R+.4)); } else c*=.6; } return c*1.25;
#else
  return vec3(.004,.005,.010);
#endif
}
vec4 lump_(vec2 p){ vec2 i=floor(p),f=fract(p),lo=vec2(0.); float a=9.,b=9.,k=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.76+.12,r=g+o-f; float d=length(r); if(d<a){b=a;a=d;k=h21(i+g+.5);lo=-r;}else if(d<b)b=d; } return vec4((b-a)*.62,k,lo); }
/* the land cut through. al along the cut, y below the deck; em the light, mt metal, hu which light */
vec3 cutc(float al,float y,out float em,out float mt,out float hu){ em=0.; mt=0.; hu=0.; vec3 c; float n=vn(vec2(al*3.1,y*17.)),n2=fb(vec2(al*2.3,y*3.1)); vec3 mk=mix(uP[11],uP[12],.6+.4*n);
#if SEC==0
  /* ash, a crust, then lava in columns, beds of it one on another */ float yy=y+.10*(vg(vec2(al*.7,3.))-.5); if(yy<.13){ c=mix(uP[4],uP[5],.3+.6*n)*(.8+.3*vn(vec2(al*31.,y*40.))); } else { float bd=floor((yy-.13)/.34),by=fract((yy-.13)/.34); float u=al*(2.6+1.3*h11(bd*3.))+h11(bd)*9.+.25*(n2-.5),f=fract(u),i=floor(u); float hh=h11(i*3.7+bd*7.); c=mix(uP[0],uP[1],.15+.55*hh+.30*(n2-.5)); c*=mix(1.25,.45,f)*(1.-.75*sm(.10,.0,min(f,1.-f))); c*=1.-.65*sm(.08,.0,by); c=mix(c,uP[2]*.45,sm(.05,.09,by)*sm(.16,.10,by)*.5); }
#elif SEC==1
  float yy=y+.12*(vg(vec2(al*.8,3.))-.5); float bd=floor(yy/.15),by=fract(yy/.15),hh=h11(bd*3.7+floor(al*.35+bd*.3)*7.); c=mix(uP[0],uP[4],.12+.45*hh+.45*(n2-.5))*(1.-.6*sm(.20,.0,by)); c=mix(c,uP[2]*.6,sm(.88,.98,by)*.5*n); if(hh>.74){ vec4 k=lump_(vec2(al*3.1,yy*5.)); float s=pow(.5+.5*cos(k.y*20.+k.z*5.),3.); c=mix(vec3(.03,.10,.15),vec3(.50,.80,.92),s*.8)*(1.-.6*sm(.08,.0,k.x)); em=.10+.26*s; hu=.6; }
#else
  if(y<.10)c=mix(uP[4],uP[5],.45+.5*n); else if(y<.145){ float z=sqrt(max(0.,1.-pow((y-.1225)/.0225,2.))); c=mix(uP[11],uP[12],.25+.75*z); mt=.94; } else if(y<.62){ /* blind arches, pointed, lapis in their depth, a lamp in some */ float u=al*2.1,f=(fract(u)-.5)/2.1,i=floor(u),t=(y-.145)/.475; float w=.155,ar=t<.42?length(vec2(abs(f)+.075,(t-.42)*.40))-.23:abs(f)-w; ar=t<.08?.1:ar; c=mix(uP[3],uP[5],.35+.45*n)*(1.-.35*t); if(ar<0.){ c=mix(vec3(.010,.022,.090),vec3(.035,.020,.070),t)*(.7+.6*n); float s=sm(.02,-.02,abs(max(abs(fract(f*22.)-.5),abs(fract(t*9.)-.5))-.32)-.06); c=mix(c,mk*.6,s*.35); if(h11(i*3.3)>.55){ float d=length(vec2(f,(t-.66)*.42)); em=.95*sm(.10,.0,d)+.30*sm(.24,.0,d); } } c=mix(c,mk,sm(.016,.008,abs(ar))); mt=max(mt,sm(.016,.008,abs(ar))*.9); } else if(y<.68){ c=mk; mt=.94; } else { vec4 k=lump_(vec2(al*1.3,y*1.9)); c=mix(uP[0],uP[1],.2+.6*k.y)*(1.-.7*sm(.09,.0,k.x))*(.7+.5*n2); }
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
  if(un>0.){ float al=s.x+.25*s.y+uZ.z,edge=step(H(p+ow*.45+vec2(0.,.10)),-2.),ce,cm,ch; vec3 k=cutc(al,max(dp,0.),ce,cm,ch); vec3 side=col*(.55+.4*vn(vec2(al*9.,z*5.)))*(.8+.35*vn(vec2(al*31.,z*3.))); vec3 fk=mix(side,k,edge); float ke=sat((dp-.015)*24.)*edge; float dk=max(deep*(1.-edge),ke); col=mix(col,fk,dk); em=mix(em,ce,dk*edge)*(1.-dk*(1.-edge)*.7); hu=mix(hu,ch,step(.5,dk*edge)); me=mix(me,cm,dk*edge); gl=mix(gl,mix(.16,.80,cm),dk*edge); so=mix(so,0.,dk*edge); ic*=1.-dk;
    vec2 fq=vec2(al*3.3,z*2.9); float f1=vn(fq),f2=vn(fq+17.); vec3 nw=normalize(vec3(ow+(vec2(f1,f2)-.5)*(SEC==2?.5*step(.36,dp):.06),mix(.75,.05,sm(.0,.16,dp))+.25*(vn(fq*2.3+5.)-.5))); n=normalize(mix(n,nw,un)); }
  float nv=sat(dot(n,V));
  float oc=0.; for(int i=0;i<12;i++){ float a=2.39996*float(i)+.7,r=.024+.034*float(i); float d=H(p+r*vec2(cos(a),sin(a)))-z; oc+=sat(d/r*.85-.04)*(1.-.04*float(i)); } oc=1.-sat(oc/5.8); oc=mix(oc,mix(.40,.95,stand),un);
  float sh=1.; { vec2 d=normalize(uL.xy); float sl=uL.z/length(uL.xy); vec2 pf=p+ow*.10*un; for(int i=1;i<26;i++){ float t=.0036*float(i*i)+.005; float zr=z+.004+t*sl; if(zr>uZ.x+.02)break; sh=min(sh,1.-sat((H(pf+d*t)-zr)/(.004+(SEC==0?.045:.10)*t))); } }
  if(ic>.02){ vec3 d=under_(p+n.xy*-.06); d*=mix(.50,1.,oc)*mix(.62,1.,sh); col=mix(col,vec3(0.),ic); /* (its own light) */ col+=d*0.; float gls=1.; 
    vec3 r=reflect(-V,normalize(mix(vec3(0.,0.,1.),n,.35))); float fr=.05+.95*pow(1.-nv,4.); vec3 res=d*gls+env(p+uZ.z+r.xy/max(r.z,.25)*2.6)*(fr*1.2+.05)*sm(.7,.95,gl)*.55; oC.rgb=res; }
  float pl=pool(p)*mix(1.,gobo(p+uL.xy/uL.z*-z),1.-un*.6),ndl=dot(n,uL); float lt=min(1.9,sat(mix(ndl,(ndl+.22)/1.22,so))/uL.z)*mix(SEC==0?.012:.05,1.,sh); vec3 amb=mix(uGnd,uSky,sat(n.z*.5+.5)); vec3 h=normalize(uL+V); float ro=mix(.88,.12,gl),r2=ro*ro; float sp=min(3.2,.25/(r2*r2)*pow(sat(dot(n,h)),2./(r2*r2)-1.9))*(1.-.55*ro);
  vec3 c=col*(uKey*lt*pl*.62+amb*uAm*mix(.22,1.,oc))*(1.-me*.62); c*=mix(.60,1.,oc);
  c+=mix(vec3(.045),col*1.7,me)*uKey*sp*sh*pl*(1.+.7*me);
  /* ---- the sky in what is polished ---- */ { vec3 r=reflect(-V,normalize(mix(vec3(0.,0.,1.),n,mix(.85,.40,gl)))); float f0=mix(mix(.045,.20,sm(.955,.98,gl)),.60,me),fr=f0+(1.-f0)*pow(1.-nv,4.); float po=sm(.26,.90,gl)*(1.-un*.4); c+=env(p+uZ.z+r.xy/max(r.z,.25)*2.6)*po*fr*mix(vec3(1.35),col*2.6,me)*mix(.25,1.,oc)*mix(1.,1.25,sm(.90,.98,gl)); }
  if(gl>.985&&me>.95){ /* quicksilver: the whole room in it, dark below and bright above */ vec3 r=reflect(-V,n); float hz=(r.y+.695)*2.4+r.x*1.5+1.15*(fs((p+r.xy*1.4)*vec2(.8,1.5)+3.)-.5)+.06; vec3 m=mix(vec3(.050,.075,.150),vec3(.26,.33,.52),sm(-.30,.10,hz)); m=mix(m,vec3(.62,.72,.95),sm(.12,.26,hz)*sm(.62,.40,hz)); m=mix(m,vec3(.36,.42,.64),sm(.45,.80,hz)); m+=vec3(.8,.9,1.)*pow(sat(dot(n,h)),160.); c=m*mix(.45,1.,oc)*mix(.55,1.,sh); }
  c+=col*uRim*pow(1.-nv,2.6)*sm(-.1,.7,dot(n,normalize(vec3(.35,-.72,.62))))*.34*oc;
  c+=mix(col,uP[7],SEC==2?.05:.16)*(uRim*.50+uSky*.40)*(SEC==0?.55:.70)*sat(n.y*1.15-.10)*mix(.45,1.,oc)*sm(.05,-.30,z)*.60;
  /* ---- what glows lights what is near it ---- */ { vec3 gi=vec3(0.),st=vec3(0.); float jt=vn(p*61.)*.9; for(int i=0;i<24;i++){ float a=2.39996*float(i)+jt,r=.035+.0345*float(i)*(1.+.012*float(i)); vec2 d=r*vec2(cos(a),sin(a)); float ht; vec3 k=emi(p+d,ht); if(k.x+k.y+k.z<.01)continue; vec3 l=vec3(d,ht-z+.09); float L2=dot(l,l); l/=sqrt(L2); gi+=k*(.25+.75*sat(dot(n,l)))*(.10*r+.010)/(L2+.010); } gi*=.42;
    /* in a wet or polished floor it stands as a long streak toward the eye */ float w=sm(.62,.95,gl)*(1.-un)*sm(.75,.96,n.z)*(1.-so*.7); if(w>.01){ float wob=.05*(vn(p*vec2(5.,2.3))-.5); for(int i=1;i<19;i++){ float t=.010*float(i)+.0042*float(i*i),ht; st+=emi(p+vec2(wob*t*4.,-t),ht)*exp(-t*1.25)*(.010+.0085*float(i)); } st*=.95*w*mix(.55,1.1,me); }
    vec3 cg=mix(col,vec3(dot(col,vec3(.3,.5,.2))),.35); c+=(cg*1.9+.010)*gi*mix(.35,1.,oc)+mix(vec3(.55),col*2.+.12,me)*st; }
  c+=hueOf(hu)*em*1.35*(1.-ic)+vec3(1.,.97,.94)*sm(.75,1.,em)*em*.35*(1.-ic);
  { vec3 gs=vec3(0.); for(int i=0;i<16;i++){ if(float(i)>=uGn)break; vec4 q=uGl[i]; vec2 d=q.xy-p; float r=length(d); if(r>q.z)continue; float f=1.-r/q.z; vec3 l=normalize(vec3(d,.16)); gs+=(q.w<0.?uP[13]:uP[9])*f*f*abs(q.w)*(.30+.85*sat(dot(n,l))); } vec3 cg=mix(col,vec3(dot(col,vec3(.3,.5,.2))),.4); c+=(cg*1.4+.005)*gs*mix(.35,1.,oc); }
  if(ic>.02)c=mix(c,oC.rgb+c*.25,ic);
  
  c=c*(1.+c*.10)/(1.+c*.46); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.40);
  /* where it breaks off: rock in teeth */
  float al=1.; if(uZ.w>.5&&z<.0&&min(min(H(p+vec2(0.,uZ.y*2.5)),H(p+vec2(0.,.12))),min(H(p+vec2(0.,.26)),H(p+vec2(0.,.44))))<-2.){ float x=s.x+.25*s.y+uZ.z,D=.30;
#if SEC==2
    D=.70+.14*vg(vec2(x*.9,3.))+.10*vn(vec2(x*3.1,7.));
#else
    D=.46+.42*vg(vec2(x*.8,3.))+.20*vn(vec2(x*(SEC==0?2.9:2.1),7.))+.08*vn(vec2(x*9.,1.));
#endif
    al=sm(-D-.012,-D+.012,z); c*=mix(SEC==2?.62:.40,1.,sm(-D,-D*.15,z)); }
  oC=vec4(c,1.)*al; }`;

  /* ======================= the meshes of the small things: x east, y south, z up, tiles; the material is the number INST knows ======================= */
const LIB = (() => { let M = null; return () => { if (M) return M; M = {}; const one = (fn, q) => { const B = A.builder(q || 0.6); fn(B); return B.done(); }, R = A.rnd, W = [1, 1, 1], TAU = Math.PI * 2, T3 = (B, P, r, seg) => B.tube(P, r, { seg: seg || 8 });
    /* stones, by ones and in handfuls */ for (let i = 0; i < 5; i++) M['rock' + i] = one(B => { const s = [0.17, 0.12, 0.23, 0.09, 0.14][i]; B.m(1).c('#BCBCBC').fr(0).rock([0, 0, s * 0.30], [s, s * [0.8, 0.9, 0.7, 1, 0.62][i], s * [0.78, 0.7, 0.62, 0.8, 1.05][i]], 11 + i * 7, { sub: 1, cuts: 9 }); if (i === 2) B.rock([0.22, 0.09, 0.03], [0.07, 0.06, 0.05], 5, { sub: 1, cuts: 7 }); });
    for (let i = 0; i < 4; i++) M['grit' + i] = one(B => { const rn = R(71 + i); B.m(1).c('#BCBCBC').fr(0); for (let k = 0; k < [5, 9, 7, 12][i]; k++) { const a = rn() * TAU, d = 0.05 + 0.24 * rn(), s = rn.r(0.014, 0.045); B.rock([Math.cos(a) * d, Math.sin(a) * d, s * 0.3], [s, s * 0.85, s * 0.8], k + i * 20, { sub: 0, cuts: 5 }); } });
    /* drops of glass that fell when the bowls were made */ for (let i = 0; i < 3; i++) M['bead' + i] = one(B => { const rn = R(211 + i); B.m(2).c(W).fr(0); for (let k = 0; k < [1, 4, 6][i]; k++) { const r = k ? rn.r(0.014, 0.034) : [0.066, 0.044, 0.030][i], a = rn() * TAU, d = k ? rn.r(0.06, 0.20) : 0; B.ell([Math.cos(a) * d, Math.sin(a) * d, r * 0.5], [r, r * 0.8, r * 0.8], { seg: 12, rings: 8 }); } });
    /* a piece of an obelisk */ for (let i = 0; i < 2; i++) M['shard' + i] = one(B => { const w = [0.20, 0.14][i], h = [0.13, 0.17][i]; B.at(0, 0, 0.035, { rz: 0.2, ry: 0.16, rx: -0.10 }, () => { B.m(11).c(W).fr(0); B.box([0, 0, 0], [w, h, 0.045], 0.008); B.fr(1).grid((u, v) => [(u * 2 - 1) * w * 0.98, (v * 2 - 1) * h * 0.98, 0.048], 1, 1, { uv: (u, v) => [u, v] }); }); });
    /* moonstone, grown */ const prism = (B, x, y, h, r, rx, ry) => B.at(x, y, -0.02, { rx, ry }, () => { B.m(3).c(W).fr(0.4); B.lathe([[r, 0], [r * 1.05, h * 0.62], [r * 0.52, h * 0.88], [0.002, h]], { seg: 6 }); }); for (let i = 0; i < 4; i++) M['crys' + i] = one(B => { const rn = R(131 + i), n = [3, 5, 7, 2][i]; for (let k = 0; k < n; k++) { const a = k * 2.4 + rn(), d = k ? rn.r(0.05, 0.15) : 0; prism(B, Math.cos(a) * d, Math.sin(a) * d, rn.r(0.12, 0.30) * (k ? 0.75 : 1.25), rn.r(0.026, 0.050), -Math.sin(a) * d * 3.2, Math.cos(a) * d * 3.2); } });
    for (let i = 0; i < 2; i++) M['pearl' + i] = one(B => { const rn = R(191 + i); B.m(8).c(W).fr(0); for (let k = 0; k < [3, 7][i]; k++) { const r = rn.r(0.018, 0.046); B.ell([rn.s(0.14), rn.s(0.12), r * 0.9], [r, r, r], { seg: 12, rings: 8 }); } });
    M.gear0 = one(B => { const r = 0.16; B.m(0).c(W).fr(0); B.at(0, 0, 0.012, { rx: 0.10, ry: -0.12 }, () => { B.lathe([[r, 0], [r, 0.026], [r * 0.80, 0.030], [r * 0.78, 0.012], [r * 0.35, 0.012], [r * 0.33, 0.040], [0.03, 0.040], [0.03, 0]], { seg: 28 }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; B.at(Math.cos(a) * r, Math.sin(a) * r, 0.013, { rz: a }, () => B.box([0, 0, 0], [r * 0.13, r * 0.09, 0.013], 0.003)); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.at(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0.016, { rz: a }, () => B.box([0, 0, 0], [r * 0.26, r * 0.06, 0.008], 0.003)); } }); });
    /* a plumb weight, its ring; links of its chain */ M.weight0 = one(B => { B.m(0).c(W).fr(0); B.at(0, 0, 0.07, { ry: 1.35 }, () => { B.lathe([[0.004, -0.17], [0.055, -0.06], [0.085, 0.05], [0.080, 0.09], [0.035, 0.115], [0.030, 0.14]], { seg: 16 }); B.tube(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU; return [Math.cos(a) * 0.036, 0, 0.170 + Math.sin(a) * 0.036]; }), 0.010, { seg: 5, cap: 0 }); }); });
    M.link0 = one(B => { B.m(0).c(W).fr(0); for (let k = 0; k < 6; k++) B.at(-0.22 + k * 0.088, 0.05 * Math.sin(k * 1.3), 0.024, { rz: 0.3 * Math.cos(k * 1.3), rx: k & 1 ? 1.1 : 0.12 }, () => B.tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [Math.cos(a) * 0.060, Math.sin(a) * 0.034, 0]; }), 0.011, { seg: 5, cap: 0 })); });
    /* the lotus: its flower open on the water */ for (let i = 0; i < 2; i++) M['lotus' + i] = one(B => { for (let r = 0; r < 3; r++) { const n = [9, 8, 6][r], l = [0.17, 0.135, 0.095][r] * (i ? 0.8 : 1), up = [0.45, 0.85, 1.25][r] * (i ? 1.25 : 1); for (let k = 0; k < n; k++) B.at(0, 0, 0.012 + 0.012 * r, { rz: (k + r * 0.5) / n * TAU }, () => { B.m(7).c(['#F0A8C4', '#F8C8DA', '#FFF0F2'][r]).fr(0); B.grid((u, v) => { const w = l * 0.36 * Math.sin(Math.min(1, v * 0.90 + 0.10) * Math.PI * 0.94), q = (u * 2 - 1) * w, z = l * 0.34 * Math.sin(v * up) + 0.010 * r; return [l * v * Math.cos(up * 0.30 * v) + 0.006, q, z + Math.abs(q) * 0.25]; }, 5, 7, { cv: true, uv: (u, v) => [u, v] }); }); } B.m(6).c(W).ell([0, 0, 0.055], [0.020, 0.020, 0.022], { seg: 8, rings: 6 }); });
    for (let i = 0; i < 3; i++) M['petal' + i] = one(B => { const rn = R(231 + i); for (let k = 0; k < [1, 4, 8][i]; k++) { const a = rn() * TAU, d = k ? rn.r(0.05, 0.24) : 0, s = rn.r(0.030, 0.050), t = rn() * TAU; B.at(Math.cos(a) * d, Math.sin(a) * d, 0.006, { rz: t }, () => { B.m(7).c(W).fr(0).grid((u, v) => { const w = Math.sqrt(Math.max(0, 1 - Math.pow(v * 2 - 1, 2))); return [(u * 2 - 1) * s * w, (v * 2 - 1) * s * 1.35, 0.004 + 0.022 * Math.pow(Math.abs(u * 2 - 1), 2)]; }, 4, 6, { uv: (u, v) => [u, v * 0.3] }); }); } });
    /* tufts, and the flowers that open at night */ const blade = (B, x, y, h, w, bx, by, col) => { B.m(4).c(col).fr(0); B.grid((u, v) => [x + bx * v * v + (u * 2 - 1) * w * (1 - v * 0.9) * (Math.abs(by) > Math.abs(bx) ? 1 : 0.35), y + by * v * v + (u * 2 - 1) * w * (1 - v * 0.9) * (Math.abs(by) > Math.abs(bx) ? 0.35 : 1), h * v * (1 - 0.25 * v)], 1, 5, { cv: true, uv: (u, v) => [u, v] }); B.grid((u, v) => [x + bx * v * v - (u * 2 - 1) * w * (1 - v * 0.9) * (Math.abs(by) > Math.abs(bx) ? 1 : 0.35), y + by * v * v - (u * 2 - 1) * w * (1 - v * 0.9) * (Math.abs(by) > Math.abs(bx) ? 0.35 : 1), h * v * (1 - 0.25 * v)], 1, 5, { cv: true, uv: (u, v) => [u, v] }); };
    for (let i = 0; i < 3; i++) M['tuft' + i] = one(B => { const rn = R(301 + i); for (let k = 0; k < [16, 24, 20][i]; k++) { const a = rn() * TAU, d = 0.10 * rn(); blade(B, Math.cos(a) * d, Math.sin(a) * d, rn.r(0.10, 0.24), 0.011, Math.cos(a) * rn.r(0.04, 0.14), Math.sin(a) * rn.r(0.04, 0.14), ['#2E5A48', '#3F6E50', '#244A44', '#58805E'][k % 4]); } });
    for (let i = 0; i < 3; i++) M['moonf' + i] = one(B => { const rn = R(331 + i), n = [3, 5, 4][i]; for (let k = 0; k < 9; k++) { const a = rn() * TAU; blade(B, 0, 0, rn.r(0.08, 0.15), 0.018, Math.cos(a) * 0.12, Math.sin(a) * 0.12, '#2E5A48'); } for (let k = 0; k < n; k++) { const a = k * 2.4 + rn(), d = rn.r(0.03, 0.13), h = rn.r(0.12, 0.26), x = Math.cos(a) * d, y = Math.sin(a) * d; B.m(4).c('#3F6E50').fr(0); T3(B, [[x * 0.3, y * 0.3, 0], [x * 0.8, y * 0.8, h * 0.6], [x, y, h]], 0.006, 4); B.at(x, y, h, { rx: -0.3 }, () => { for (let j = 0; j < 6; j++) B.at(0, 0, 0, { rz: j / 6 * TAU }, () => { B.m(4).c(i === 1 ? '#F6B0CC' : i === 2 ? '#C8D4FF' : '#FFFFFF'); B.grid((u, v) => [0.052 * v, (u * 2 - 1) * 0.021 * Math.sin(Math.min(1, v + 0.12) * Math.PI * 0.9), 0.22 + 0.016 * v], 2, 3, { cv: true, uv: (u, v) => [u, v] }); }); B.m(6).c(W).ell([0, 0, 0.010], [0.011, 0.011, 0.011], { seg: 6, rings: 5 }); }); } });
    /* a small lamp of pierced brass */ M.lamp0 = one(B => { B.m(0).c(W).fr(0).lathe([[0.075, 0], [0.080, 0.016], [0.050, 0.026], [0.046, 0.040]], { seg: 14 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; T3(B, [[Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0.03], [Math.cos(a) * 0.066, Math.sin(a) * 0.066, 0.09], [Math.cos(a) * 0.040, Math.sin(a) * 0.040, 0.15]], 0.007, 4); } B.lathe([[0.048, 0.145], [0.044, 0.165], [0.020, 0.200], [0.006, 0.235]], { seg: 14 }); B.m(6).c(W).ell([0, 0, 0.085], [0.036, 0.036, 0.046], { seg: 10, rings: 8 }); });
    return M; }; })();
  const layer = () => 1;
  const ground = (sec, ar, nx) => HEAD(sec, ar) + A.LIB + NOISE + STUFF + LAND(nx)[ar] + LANDS[sec] + MARKS + GROUND + ARENAS[ar];
  return { SEC, ground, NOISE, IVS, inst: () => IFS + A.LIB + IMAIN, view: (sec, ar) => VIEW(sec, ar) + A.LIB + NOISE + VMAIN, LIB, layer };
})();
if (typeof window !== 'undefined') window.MOON_LAND = MOON_LAND;
