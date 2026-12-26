/* ---------- HD, the Sepulchre of Borrowed Hours: WHAT the ground is (SEP_LAND; vNEXT HD, docs/HD-RIFTS.md). 371-sep-ground.js is the painter that uses it ----------
   A building, not a landscape: every edge is cut, square and stands on the map's own tiles. The four lands (SEC 0 the Clockless Halls, 1 the Drowsing Orrery, 2 the Hall in Two Ages, 3 the Borrowed Stairs):
   PLAN     (371) lays the stones on the map as masons would: every stone's own rectangle in half tiles, the lanes, the medallions, the terraces' steps, where stairs break off. Two small textures a picture:
            uT a tile: what it is (0 floor, 1 wall, 2 void, 3 black sand, 4 a bridge's void, 6 broken stairs) + 16 x flags (1 lane); uC a half tile: its stone's rectangle, step, seed
   GROUND   the floor from straight above: colour, height, gloss, metal, light; one program a land and kind (tiles, or one of the three arenas)
   INST     the small things that lie on it (stone chips, cogs, hands of clocks, glass, silver stars)
   VIEW     every pixel's ray walked through that relief as the game's eye sees it; what stands upright (walls, the drops' masonry) is built by face(): courses, pilasters, niches, dentils, gold bands;
            polished stone mirrors a dim vault of its land's own light, each slab at its own slight tilt ---------- */
var SEP_LAND = (() => {
  if (typeof AF_ART === 'undefined') return null;
  const A = AF_ART;
  /* pal: 0 stone dark, 1 stone, 2 worn edge, 3 the second stone, 4 metal dark, 5 metal, 6 dust, 7 joint, 8 its light, 9 coping, 10 stain, 11 mirrored light, 12 face stone, 13 second metal */
  const SEC = [
    { key: 'halls', light: 'sephalls', pal: ['#131A2D', '#263452', '#6A80AC', '#1C2641', '#5E431C', '#E3BC70', '#4C5264', '#070A12', '#FFD98A', '#475880', '#12141F', '#F2C878', '#465883', '#A9B5C5'], l: [-0.78, -0.30, 0.55], amb: 0.74, ex: 1.35, mir: 2.0, flat: ['#1B1F2E', '#2A2F40'], chips: ['#38445E', '#2B354B', '#4A5876'] },
    { key: 'orrery', light: 'seporrery', pal: ['#0D1E25', '#1C363F', '#5F8791', '#142830', '#51707A', '#D6ECF2', '#6E8C90', '#06141B', '#9FF2EE', '#28454F', '#0A1C26', '#A8E8EA', '#253E47', '#D8A05E'], l: [-0.78, -0.30, 0.55], amb: 0.78, ex: 1.16, mir: 1.25, flat: ['#15303A', '#224C56'], chips: ['#2A5362', '#1F4452', '#3E6C7A'] },
    { key: 'ages', light: 'sepages', pal: ['#A8A094', '#DCD6CA', '#F8F5EE', '#C0BEBC', '#7C612E', '#E9C878', '#B7A184', '#6A5C4A', '#FFE9B4', '#E6E1D7', '#7E6C52', '#FFFFFF', '#CFC8BA', '#C3CEDC'], l: [-0.66, -0.30, 0.69], amb: 0.60, ex: 0.86, mir: 0.9, flat: ['#CFC8BC', '#EAE3D4'], chips: ['#DDD3C0', '#C6BAA4', '#EDE6D8'] },
    { key: 'stairs', light: 'sepstairs', pal: ['#1A1724', '#383349', '#8A82A6', '#262233', '#0B0911', '#C9B0FF', '#6A5C94', '#0A0616', '#A888FF', '#433D55', '#100D17', '#9A8CC8', '#3A3449', '#8C7AC8'], l: [-0.78, -0.30, 0.55], amb: 0.78, ex: 1.22, mir: 1.35, flat: ['#1B1730', '#2D2550'], chips: ['#2E2A3C', '#24202F', '#3A3548'] } ];

  /* ======================= 1. the floor from above ======================= */
  const HEAD = (sec, arena) => `#version 300 es
precision highp float; precision highp int; precision highp usampler2D; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
#define SEC ${sec}
#define ARENA ${arena}
uniform usampler2D uT,uC; uniform vec4 uO; /* the picture's corner (tiles), 1 / pixels a tile */ uniform vec4 uW; /* the textures' corner tile, how high a wall stands, - */ uniform vec4 uK; /* seed */ uniform vec3 uP[14]; uniform vec4 uMk[16]; /* medallions: x, y, radius, kind */
struct G{vec3 c;float h,g,m,e,s;}; /* colour, height, gloss, metal, light, which stone (0..1: how it leans) */
`;
  const COMMON = `
float gn(vec2 p){ vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(h22(i)*2.-1.,f),dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),u.x),mix(dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1)),u.x),u.y); }
float vg(vec2 p){ return clamp(.5+1.25*gn(p),0.,1.); }
float fs(vec2 p){ float r=.5*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; r+=.25*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; return clamp(.5+1.34*(r+.125*gn(p)),0.,1.); }
/* the hall's two ages: 0 whole and gleaming, 1 cracked and stained; a slow field across the world */
float ageOf(vec2 p){
#if defined(ARENA)
#if ARENA==2
  { float x=p.x+.4+.5*(vg(p*.7+3.)-.5)*step(.6,abs(p.x+.4)); return sm(.25,-.25,x)*(.55+.45*sm(-1.,-9.,x)); }
#endif
#endif
  float a=vg(p*.095+vec2(3.,41.)),b=vg(p*.31+vec2(17.,5.)); return sm(.44,.60,a+.16*(b-.5)); }
float ln(float d,float w,float px){ return 1.-sm(w-px*.5,w+px*.7,abs(d)); }
`;
  const GROUND = `
uvec4 tl(ivec2 t){ return texelFetch(uT,clamp(t-ivec2(uW.xy),ivec2(0),ivec2(15)),0); }
int cd(ivec2 t){ return int(tl(t).x&15u); }
/* square distances to what lies round a point: h: across an edge that runs east-west, v: north-south */
struct N{ float vh,vv,ch,cv,cc,ca,w,f,lh,lv,wl; };
N near(vec2 p,int c0){ N n=N(9.,9.,9.,9.,9.,0.,9.,9.,9.,9.,9.); ivec2 t=ivec2(floor(p)); bool l0=(tl(t).x&16u)!=0u;
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ ivec2 q=t+ivec2(i,j); uint k=tl(q).x; int c=int(k&15u); vec2 b=max(abs(p-(vec2(q)+.5))-.5,0.); float d=max(b.x,b.y); bool hz=b.y>=b.x,v=c==2||c==4||c==6;
    if(v){ if(hz)n.vh=min(n.vh,d); else n.vv=min(n.vv,d); if(c!=4){ if(b.x<=0.)n.ch=min(n.ch,b.y); else if(b.y<=0.)n.cv=min(n.cv,b.x); else if(d<n.cc){ n.cc=d; n.ca=b.x-b.y; } } }
    if(c==1)n.w=min(n.w,d); if(!v&&c!=1)n.f=min(n.f,d); if(!v)n.wl=min(n.wl,d);
    if(l0&&(k&16u)==0u&&c!=4){ if(hz)n.lh=min(n.lh,d); else n.lv=min(n.lv,d); } }
  return n; }
/* the stone a point lies on */
struct St{ vec2 u,s,o; float d,k,lv,sd,par; }; /* from its corner, its size, the corner; how far inside its edge; seeds; its step */
St stone(vec2 p){ ivec2 c=ivec2(floor(p*2.)); uvec4 k=texelFetch(uC,clamp(c-ivec2(uW.xy)*2,ivec2(0),ivec2(31)),0); St t; t.o=(vec2(c)-vec2(k.x&15u,k.y&15u))*.5; t.s=max(vec2(k.x>>4,k.y>>4),1.)*.5; t.u=p-t.o; t.sd=float(k.w)/255.; t.k=h21(t.o*3.1+7.); t.lv=float(k.z&15u); t.par=float(k.z>>4);
  vec2 q=abs(t.u-t.s*.5)-t.s*.5; float r=.05; vec2 qq=q+r; t.d=-(length(max(qq,0.))+min(max(qq.x,qq.y),0.)-r); return t; }
float stepOf(vec2 p){ ivec2 c=ivec2(floor(p*2.)); return float(texelFetch(uC,clamp(c-ivec2(uW.xy)*2,ivec2(0),ivec2(31)),0).z&15u); }
/* metal let into the stone: k how much of it is there, w its wear 0..1 */
void inlay(inout G g,float k,vec3 dk,vec3 lt,vec2 p,float old){ if(k<=0.)return; float w=fb(p*5.3+uK.x),e=vn(p*47.); float gone=sm(.60,.74,w+old*.32)*sm(.35,.6,vn(p*13.)+.3*old); vec3 c=mix(dk,lt,sat(.30+.55*w+.35*(e-.5)-.55*old*w)); g.c=mix(g.c,mix(c,uP[7],gone*.85),k); g.m=mix(g.m,.92*(1.-gone),k); g.g=mix(g.g,.60-.25*old,k); g.h-=k*(.006+.014*gone); }
/* polished stone with depth in it: clouds, a drift of grain, sparks of mica */
vec3 rockc(vec2 q,vec3 a,vec3 b,vec3 c,float s){ float n1=fs(q*.9+s*31.),n2=fb(q*3.7+s*17.),n3=vn(q*39.); vec3 r=mix(a,b,sat(.18+.80*n1+.5*(n2-.5))); r=mix(r,c,sm(.60,.95,n2+.35*(n1-.5))*.30); return r*(.90+.20*n3); }
/* a hairline that wanders over a stone and dies out */
float hair(vec2 p,float s){ vec2 q=p*.72+s*23.+.11*(vec2(vn(p*5.),vn(p*5.+9.))-.5)+.03*(vec2(vn(p*19.),vn(p*19.+9.))-.5); vec3 k=cel(q); return sm(.022,.004,k.y-k.x)*sm(.42,.56,vg(p*.8+s*5.)); }
/* a star of n points at the origin: 1 inside */
float star(vec2 q,float r,float n,float in_){ float a=atan(q.y,q.x),l=length(q),k=3.14159/n; a=mod(a,2.*k)-k; float e=r*cos(k*0.)*mix(1.,in_,abs(1.-abs(a)/k)); e=r*in_/(in_*abs(1.-abs(a)/k)*0.+ (in_+(1.-in_)*(1.-pow(abs(a)/k,.6)))); e=mix(r*in_,r,pow(abs(a)/k,3.)); return 1.-sm(e*.82,e,l); }
`;
  /* the four lands' floors: g is filled for a floor tile. t its stone, n what is near, ln_ on a lane */
  const LANDS = [`
/* ---- the Clockless Halls: great flagstones of blue-black, no two of a size, polished by nobody's feet; dust in the joints; lanes inlaid in old gold ---- */
void flagged(vec2 p,inout G g,St t,N n,bool lane,float px){ float j=t.d+.010*(vn(p*17.)-.5)+.006*(vn(p*53.)-.5),chip=sm(.60,.80,vn(p*5.1+t.k*9.))*.045*step(.35,t.k); j-=chip*sm(.12,.0,t.d); float on=sm(.009,.020,j),bev=sm(.009,.050,j); g.s=t.k;
  vec3 a=uP[0],b=uP[1]; if(lane){a=uP[0]*.80;b=mix(uP[3],uP[1],.35);} float tone=.74+.52*t.sd; vec3 c=rockc(p,a,b,uP[2]*.62,t.k)*tone; c=mix(c,c*vec3(1.16,.98,.82),step(.78,t.k)*.6); float big=fs(p*.33+4.);
  float hc=hair(p,t.k)*step(.42,t.k)*on; c*=1.-.62*hc; c=mix(c,uP[2]*.75,(1.-sm(.018,.046,j))*on*(.25+.45*sm(.4,.7,vn(p*3.1)))); /* the worn bevel */
  float du=sm(.42,.72,fs(p*.62+70.)+.22*(1.-bev)); vec3 dc=mix(uP[6]*.40,uP[6]*.72,vn(p*31.)); c=mix(c,dc,du*(.10+.30*(1.-bev))); vec3 jc=mix(uP[7],dc*.34,sm(.40,.72,fb(p*2.3+9.)));
  g.c=mix(jc,c,on); g.h=mix(-.052+.016*vn(p*23.),.030*bev-.018+.020*(t.sd-.5)-.012*hc+.003*(vn(p*29.)-.5),on); g.g=mix(.10,mix(.86,.42,sat(du*.6+.35*sm(.55,.8,big)))-.3*hc,on); g.m=0.; g.e=0.; }
void lanes(vec2 p,inout G g,N n,float px){ float d=min(n.lh,n.lv); if(d>.9)return; float al=n.lh<n.lv?p.x:p.y; inlay(g,ln(d-.115,.030,px),uP[4],uP[5],p,.45); inlay(g,ln(d-.185,.0085,px),uP[4],uP[5],p,.6); /* the minutes, and every fifth */ float q=al*4.,f=abs(fract(q)-.5)/4.,big=step(mod(floor(q),4.),.5); f=(.5-abs(fract(q)-.5))/4.; float md=mod(floor(q+.5),4.)<.5?1.:0.; inlay(g,sm(.013+px*.6,.013-px*.4,f)*step(.185,d)*step(d,mix(.235,.315,md)),uP[4],uP[5],p,.55); g.c*=1.-.22*sm(.115,.0,d); }
`, `
/* ---- the Drowsing Orrery: rings of midnight teal laid round the house's middle, and over all of them, never the same twice, a chart of the sky in silver ---- */
void flagged(vec2 p,inout G g,St t,N n,bool lane,float px){ /* the paving: rings about the nearest hub */ vec2 hb=vec2(0.); float hd=99.; for(int i=0;i<16;i++){ if(uMk[i].w<.5)break; float d=length(p-uMk[i].xy)-uMk[i].z; if(d<hd){hd=d;hb=uMk[i].xy;} } vec2 q=p-hb; float r=length(q),R=r/1.18,ri=floor(R),fr_=fract(R),nn=floor(3.+ri*4.7),an=atan(q.y,q.x)/6.28318+.5,u=an*nn+h11(ri*7.3+hb.x)*1.,i=mod(floor(u),nn),f=fract(u); float dj=min(min(f,1.-f)*6.28318*max(r,.05)/nn,min(fr_,1.-fr_)*1.18); if(ri<.5)dj=min(fr_,1.-fr_)*1.18+step(fr_,.5); float k=h21(vec2(i+ri*3.,ri+hb.y)),k2=h21(vec2(i*7.+1.,ri+hb.x*3.));
  float j=dj+.008*(vn(p*17.)-.5)-.035*step(.4,k)*sm(.62,.8,vn(p*5.1)); float on=sm(.008,.019,j),bev=sm(.008,.050,j); g.s=k; vec3 c=rockc(p,uP[0],uP[1],uP[2]*.55,k)*(.76+.46*k2); c=mix(c,uP[3]*1.25*(.8+.4*vn(p*7.)),step(.80,k)*.55); /* the deep milk in the stone */ float ml=sm(.55,.85,fb(p*.8+vec2(vg(p*.7)*2.,30.))); c=mix(c,uP[2]*.40,ml*.42); float hc=hair(p,k)*step(.55,k)*on; c*=1.-.55*hc; c=mix(c,uP[2]*.62,(1.-sm(.04,.09,j))*on*.34);
  g.c=mix(uP[7]*1.2,c,on); g.h=mix(-.045,.026*bev-.016+.014*(k2-.5)-.01*hc,on); g.g=mix(.12,.74-.25*sm(.5,.8,fs(p*.5+8.))-.2*hc,on); g.m=0.; g.e=0.; }
/* the chart: stars on a loose net, joined into figures; great circles with their degrees; it takes no notice of the joints */
vec2 starAt(vec2 c){ return c+.5+(h22(c+uK.x)-.5)*.74; }
void lanes(vec2 p,inout G g,N n,float px){ float edge=min(min(min(n.ch,n.cv),n.cc),n.w); float al=sm(.42,.50,edge); if(al<=0.)return; float S=1.42; vec2 q=p/S,c=floor(q); float line=0.,st=0.,glow=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 a=c+vec2(x,y); float ha=h21(a+uK.x+3.); if(ha<.30)continue; vec2 A=starAt(a); for(int k=0;k<3;k++){ vec2 b=a+(k==0?vec2(1.,0.):k==1?vec2(0.,1.):vec2(1.,1.)); if(h21(b+uK.x+3.)<.30)continue; float hk=h21(a*3.+float(k)*5.+uK.x); if(hk<(k==2?.72:.50))continue; vec2 B=starAt(b),d=B-A; float len=length(d); vec2 e=d/len; float s=dot(q-A,e); float w=abs(dot(q-A,vec2(-e.y,e.x)))*S; line=max(line,(1.-sm(.006,.006+px*1.1,w))*step(.17,s)*step(s,len-.17)); }
    float mag=h21(a*7.+uK.x),r=mix(.045,.150,mag*mag); vec2 v=(q-A)*S; float ro=h21(a+9.)*.5; v=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*v; float s1=star(v,r,mag>.72?8.:4.,.30); s1=max(s1,mag>.72?ln(length(v)-r*1.45,.007,px):0.); st=max(st,s1); glow=max(glow,sm(r*.55,0.,length(v))*step(.55,mag)); }
  /* the great circles: each house of the sky has its own pole */
  float circ=0.; vec2 Q=p/11.,C=floor(Q); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 a=C+vec2(x,y),o=(a+.5+(h22(a+uK.x+1.)-.5)*.8)*11.,v=p-o; float r=length(v),R0=3.2+4.2*h21(a+uK.x+2.); float d=r-R0; circ=max(circ,ln(d,.013,px)); circ=max(circ,ln(d-.17,.005,px)); float an=atan(v.y,v.x)/6.28318,nd=floor(R0*6.28318*3.2),f=(.5-abs(fract(an*nd)-.5))*6.28318*r/nd; float five=mod(floor(an*nd+.5),5.)==0.?1.:0.; circ=max(circ,sm(.007+px*.6,.007-px*.3,f)*step(0.,d)*step(d,mix(.085,.17,five))); /* a planet on its ring */ float pa=h21(a+uK.x+4.)*6.28318; vec2 pp=v-R0*vec2(cos(pa),sin(pa)); float pr=length(pp); circ*=sm(.20,.24,pr); circ=max(circ,ln(pr-.20,.016,px)); float ph=1.-sm(.150,.150+px,pr); ph*=sm(-.02,.02,length(pp-vec2(.09,-.03))-.13); circ=max(circ,ph); }
  inlay(g,line*.8*al,uP[4],uP[5]*.85,p,.30); inlay(g,circ*al,uP[4],uP[5],p,.10); inlay(g,st*al,uP[4],uP[5],p,.0); g.e=max(g.e,glow*al*.55); }
`, `
/* ---- the Hall in Two Ages: ivory marble in great squares, cloud-grey ones between, silver lines and gold studs; where its second age has come: cracked, sunk, stained, the gold gone brown ---- */
float vein(vec2 q,float s,out float soft){ float a=s*6.283; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; vec2 w=q+.55*vec2(fs(q*.8+s*9.),fs(q*.8+s*9.+20.))-.27; float r1=abs(gn(w*vec2(.85,1.9)+s*31.)),r2=abs(gn(w*vec2(1.9,3.6)+s*53.)),k=vg(w*1.3+s*5.); soft=sm(.20,.0,r1)*.8; return max(sm(.030,.002,r1)*(.45+.55*k),sm(.020,.002,r2)*sm(.45,.75,k)*.75); }
void flagged(vec2 p,inout G g,St t,N n,bool lane,float px){ float ag=ageOf(t.o+t.s*.5+.35*(vec2(vn(p*1.7),vn(p*1.7+9.))-.5)),ag2=ageOf(p); bool dk=t.par>.5||lane; float j=t.d-ag*(.012*vn(p*21.)+.09*sm(.66,.84,vn(p*3.3+t.k*7.))*step(.3,t.k)); float on=sm(.006,.018,j),bev=sm(.006,mix(.045,.09,ag),j);
  g.s=t.k; float so; float v=vein(p*1.05+t.k*13.,t.k,so); vec3 a=mix(uP[1],uP[2],.35+.3*t.sd),b=uP[0]; if(dk){ a=mix(uP[3],uP[1],.45*t.sd); b=uP[3]*.55; } vec3 c=a*(.92+.13*fs(p*1.3+t.k*9.)); c=mix(c,mix(b,a,.45),so*.55); c=mix(c,b*.80,v*(dk?.60:.50)); c=mix(c,uP[5]*.62,v*sm(.62,.80,t.k)*.45); /* a thread of gold in some */ c*=.97+.06*vn(p*41.);
  /* the second age: cracks that run through a slab, plates that have dropped, brown water-marks, dust */
  vec2 w=p*.95+.30*vec2(vg(p*1.6),vg(p*1.6+9.)); vec3 k3=cel(w+t.k*17.); float br=step(.38,t.k)*ag,ck=sm(.050,.012,k3.y-k3.x)*br,sink=(k3.z-.5)*.050*br; float hc=hair(p,t.k)*on*(.35+.65*ag); float stn=sm(.40,.74,fs(p*.55+30.)+.10*(vn(p*3.)-.5))*ag2; float ring=sm(.03,.0,abs(fs(p*.55+30.)-.50))*ag2; c=mix(c,c*mix(vec3(1.),uP[10]/uP[1]*1.5,.85),stn*.62); c*=1.-.26*ring*sm(.3,.6,vn(p*2.1)); float du=ag2*sm(.36,.68,fs(p*.8+77.)+.30*(1.-bev)); c=mix(c,uP[6]*(.62+.35*vn(p*31.)),du*.44); c*=1.-.66*ck; c*=1.-.40*hc; c*=mix(1.,.84,ag2);
  vec3 jc=mix(mix(uP[4],uP[5],.45),uP[7]*.8,sat(ag2*1.3)); g.c=mix(jc,c,on); g.h=mix(mix(-.006,-.050,ag2),.018*bev-.010+.012*(t.sd-.5)*(1.+2.*ag)+sink*on-.055*ck-.01*hc,on); g.g=mix(mix(.55,.1,ag2),mix(.84,.30,sat(ag2*.8+du*.5))-.3*hc,on); g.m=mix((1.-ag2)*.85,0.,on); g.e=0.;
  /* a gold stud where four squares meet */ if(!lane){ vec2 s=min(t.u,t.s-t.u); float d=s.x+s.y; float sq=1.-sm(.150,.150+px*1.4,d); inlay(g,sq*step(min(t.s.x,t.s.y),2.1),mix(uP[4],uP[4]*.6,ag2),mix(uP[5],uP[4],ag2*.8),p,ag2*.8); g.h+=sq*.012; } }
void lanes(vec2 p,inout G g,N n,float px){ float d=min(n.lh,n.lv); if(d>.9)return; float ag=ageOf(p),al=n.lh<n.lv?p.x:p.y; vec3 gd=mix(uP[4],uP[4]*.6,ag),gl=mix(uP[5],uP[4],ag*.75); inlay(g,ln(d-.10,.034,px),uP[3]*.5,mix(uP[13],uP[3],ag*.6),p,ag*.7); inlay(g,ln(d-.30,.012,px),gd,gl,p,ag*.8);
  /* a key pattern between them */ float u=fract(al*2.5)*2.,v=(d-.15)/.030; float m=0.; if(d>.15&&d<.285){ float x=u,y=(d-.15)/.135; float a=ln(y-.08,.09,px*7.),b=step(abs(x-.25),.10)*step(y,.98),c=ln(y-.90,.09,px*7.)*step(.15,x)*step(x,1.25),e=step(abs(x-1.15),.10)*step(.36,y),f=ln(y-.42,.09,px*7.)*step(.62,x)*step(x,1.25); m=max(max(b,c),max(e,f)); m=max(m,a*step(1.35,x)); } inlay(g,m,gd,gl,p,ag*.8); }
`, `
/* ---- the Borrowed Stairs: violet stone in terraces, each step nosed in black glass with a thread of light under it ---- */
void flagged(vec2 p,inout G g,St t,N n,bool lane,float px){ float j=t.d+.007*(vn(p*19.)-.5)-.05*step(.55,t.k)*sm(.68,.82,vn(p*4.7+t.k*5.)); float on=sm(.007,.018,j),bev=sm(.007,.050,j); g.s=t.k; vec3 c=rockc(p,uP[0],uP[1],uP[2]*.55,t.k)*(.52+.72*t.sd+.10*t.lv); c=mix(c,uP[3]*1.2,step(.80,t.k)*.45); /* the grain of slate */ float gr=vn(vec2(p.x*3.+t.k*9.,p.y*31.)); c*=.90+.18*gr; float hc=hair(p,t.k)*step(.45,t.k)*on; c*=1.-.6*hc; c=mix(c,uP[2]*.60,(1.-sm(.03,.07,j))*on*.42);
  g.c=mix(uP[7],c,on); g.h=mix(-.048,.022*bev-.014+.010*(t.sd-.5)-.01*hc,on); g.g=mix(.12,.62-.22*sm(.5,.8,fs(p*.6+8.))-.2*hc,on); g.m=0.; g.e=hc*sm(.70,.80,t.sd)*.9; g.c=mix(g.c,uP[8]*.4,g.e*.6);
  /* a square turned in a square, cut in some of the great slabs */ if(min(t.s.x,t.s.y)>1.4&&t.sd>.84){ vec2 q=t.u-t.s*.5; float l=0.; for(int i=0;i<4;i++){ float r=.62*pow(.74,float(i)),a=.24*float(i); vec2 v=mat2(cos(a),sin(a),-sin(a),cos(a))*q; l=max(l,ln(max(abs(v.x),abs(v.y))-r,.013,px)); } g.h-=l*.018; g.c*=1.-.60*l; } }
void lanes(vec2 p,inout G g,N n,float px){}
` ];
  const MAIN = `
/* a medallion let into the floor where ways meet: q from its middle, r its radius, kind 1 a clock without hands (Halls), 2 the Hour Court's great dial, 3 the sun of the two ages, 4 the square stair that has no end, 5 the orrery's own rings, 6 a statue's round, 7 the Rolling Hour's ring */
void medal(vec2 p,inout G g,vec4 m,float px){ vec2 q=p-m.xy; float r=length(q),R=m.z; int k=int(m.w+.5); if(r>R*1.45+.4||k==9)return; G g0=g; bool brk=k==8; if(brk)k=1; float a=atan(q.x,-q.y)/6.28318; vec3 gd=uP[4],gl=uP[5]; float old=SEC==0?.42:.12;
#if SEC==2
  float ag=ageOf(p); gd=mix(gd,gd*.6,ag); gl=mix(gl,uP[4],ag*.75); old=ag*.8;
#endif
  if(k==4){ /* steps that go down and down round a square, and come out where they began */ float d=max(abs(q.x),abs(q.y)); if(d>R)return; float an=atan(q.y,q.x)/6.28318+.5,x=(R-d)/.27+an,i=floor(x),f=fract(x); float sd=h21(vec2(i,floor(an*4.))); vec3 c=mix(uP[0],uP[1],.35+.4*sd)*(1.10-.10*min(i,6.))*(.85+.3*vn(p*27.)); float h=-.035*i,ed=sm(.0,.14,f)*1.; c=mix(uP[2]*.55,c,ed); float mi=sm(.030,.012,abs(abs(q.x)-abs(q.y))); c*=1.-.35*mi; g.c=c; g.h=h; g.g=.60; g.m=0.; g.e=sm(.07,.02,f)*step(.5,mod(i,2.))*.40; if(d<.30){ g.c=uP[7]*.6; g.h=-.22; g.g=.9; g.e=sm(.30,.27,d)*sm(.20,.29,d)*.8; } float rim=ln(d-R+.03,.045,px); g.c=mix(g.c,uP[4],rim); g.g=mix(g.g,.92,rim); g.h=mix(g.h,.016,rim); return; }
  if(r>R+.02)return; float ringd=0.;
  if(k==1||k==2||k==3||k==5||k==6||k==7){ /* the round itself: another stone, cut in wedges */ float n=k==2||k==7?24.:12.,u=(a+.5)*n,f=(.5-abs(fract(u)-.5))*6.28318*r/n,i=floor(u); float R1=R*(k==2?.80:k==7?.72:.62); bool in_=r<R1; float nn=in_?(k==2||k==7?12.:6.):n; if(in_){ u=(a+.5)*nn+.5; f=(.5-abs(fract(u)-.5))*6.28318*r/nn; i=floor(u)+40.; } float s=h21(vec2(i,R)),d=min(f,min(abs(r-R1),R-r)); g.s=s; if(in_&&r<R*.30){ d=abs(r-R*.30); s=.6; } float on=sm(.006,.020,d),bev=sm(.006,.06,d); vec3 a0=in_?uP[3]*.8:uP[0],b0=in_?uP[3]*1.25:uP[1];
#if SEC==2
    a0=in_?uP[1]*.9:uP[3]*.9; b0=in_?uP[2]:mix(uP[3],uP[1],.4); float so,v=vein(p*1.1+s*13.,s,so); vec3 c=mix(a0,b0,.3+.5*fs(p*1.2+s*9.)); c=mix(c,uP[0]*.8,v*.55+so*.15); c*=mix(1.,.80,ag); c=mix(c,uP[10],sm(.45,.7,fs(p*.6+5.))*ag*.4);
#else
    vec3 c=rockc(p,a0,b0,uP[2]*.55,s)*(.80+.35*s);
#endif
    c=mix(c,uP[2]*.6,(1.-sm(.03,.07,d))*on*.25); g.c=mix(uP[7],c,on); g.h=mix(-.03,.018*bev-.006,on); g.g=mix(.15,.80,on); g.m=0.; g.e=0.; }
  float A=abs(a),h12=(.5-abs(fract(a*12.)-.5))/12.*6.28318*r,h60=(.5-abs(fract(a*60.)-.5))/60.*6.28318*r; bool q3=mod(floor(a*12.+.5),3.)==0.;
  if(k==1||k==2||k==3||k==7){ float w=k==2||k==7?1.7:1.; ringd=max(ln(r-R+.045*w,.030*w,px),ln(r-R+.13*w,.010*w,px)); ringd=max(ringd,sm(.008*w+px*.6,.008*w-px*.3,h60)*step(R-.13*w,r)*step(r,R-.05*w)); float l0=R*(q3?.66:.76); ringd=max(ringd,sm((q3?.034:.018)*w+px*.5,(q3?.034:.018)*w-px*.5,h12)*step(l0,r)*step(r,R-.17*w)); ringd=max(ringd,ln(r-R*(k==2?.80:k==7?.72:.62),.012*w,px)); }
  if(k==1||k==2){ /* an hourglass in the middle */ float s=R*(k==2?.17:.30); vec2 v=q/s; float y=abs(v.y),hw=.10+.62*pow(sat(y/1.25),1.4); float out_=max(abs(v.x)-hw,y-1.25); float hg=ln(out_,.055,px/s); hg=max(hg,sm(.08,.0,abs(y-1.32))*step(abs(v.x),.88)); hg=max(hg,step(out_,0.)*step(0.,v.y)*step(1.25-v.y,.62+.18*sin(v.x*5.))*.8); hg=max(hg,(1.-sm(.10,.14,length(v-vec2(0.,-.62))))); ringd=max(ringd,hg); if(k==1)ringd=max(ringd,ln(r-R*.52,.010,px)); if(k==2){ ringd=max(ringd,ln(r-R*.36,.028,px)); ringd=max(ringd,ln(r-R*.39,.008,px)); } }
  if(k==3||k==7){ /* a sun with long and short rays */ float s=R*(k==7?.34:.40); ringd=max(ringd,star(q,s,k==7?16.:12.,.52)*step(s*.36,r)); ringd=max(ringd,ln(r-s*.28,.03,px)); ringd=max(ringd,1.-sm(s*.10,s*.10+px,r)); if(k==7){ ringd=max(ringd,ln(r-R*.46,.03,px)); ringd=max(ringd,ln(r-R*.86,.012,px)); } }
  if(k==5){ /* the orrery's rings, each with its body */ for(int i=0;i<4;i++){ float f=float(i),rr=R*(.22+.235*f); float an=h11(f*3.7+m.x+m.y)*6.28318; ringd=max(ringd,ln(r-rr,.011+.007*step(2.5,f),px)); vec2 pp=q-rr*vec2(cos(an),sin(an)); float pr=length(pp),s=.07+.025*f; ringd*=sm(s*1.25,s*1.25+px,pr); ringd=max(ringd,1.-sm(s,s+px,pr)); } ringd=max(ringd,star(q,R*.15,8.,.35)); ringd=max(ringd,sm(.008+px*.6,.008-px*.3,h60)*step(R*.925,r)*step(r,R*.98)); g.e+=star(q,R*.10,8.,.35)*.5; }
  if(k==6){ ringd=max(ln(r-R+.06,.035,px),ln(r-R*.62,.022,px)); ringd=max(ringd,sm(.02+px*.5,.02-px*.5,h12)*step(R*.68,r)*step(r,R-.13)); }
  if(brk){ /* some of its wedges are gone, the floor under them shows; what is left has cracked through */ float u=(a+.5)*12.+.20*(vn(p*2.3)-.5),w=floor(u),ho=h21(vec2(mod(w,12.),floor(m.x))); vec3 k3=cel(p*1.05+.2*vec2(vn(p*3.),vn(p*3.+7.))); float gone=max(step(ho,.42)*step(R*.60,r+.10*(vn(p*3.1)-.5)),step(k3.z,.16)); float ck=sm(.045,.012,k3.y-k3.x); g.c*=1.-.7*ck; g.h-=.03*ck; g.h+=(k3.z-.5)*.03; ringd*=(1.-gone)*(1.-ck); if(gone>.5){ g=g0; g.h-=.02; g.c*=.80; } old=.5; }
  inlay(g,ringd,gd,gl,p,old); }
/*ARENA*/
#if ARENA==0
void arena(vec2 p,inout G g,float px){}
#endif
/* the coping that finishes an edge: d in from the drop, al along it, mi 0 at a mitre */
void coping(vec2 p,inout G g,float d,float al,float mi,float px,bool drop){ const float W=.40; if(d>W)return; float i=floor(al*.8),f=(.5-abs(fract(al*.8)-.5))/.8,k=h21(vec2(i,floor(p.x*.33+p.y*.33)*.0+7.)+uK.x),k2=h21(vec2(floor(al*.8),3.)); f=min(f,mi); float j=min(f,min(d+.05,W-d)); float old=.15;
#if SEC==2
  float ag=ageOf(p); old=ag; j-=ag*.10*sm(.62,.8,vn(p*3.9));
#else
  j-=.06*sm(.66,.82,vn(p*3.9+uK.x));
#endif
  float on=sm(.010,.028,j),bev=sm(.010,.07,j); vec3 c;
#if SEC==2
  { float so,v=vein(p*1.2+k*9.,k,so); c=mix(uP[9],uP[2],.3+.4*k2)*(.93+.12*fs(p*1.5)); c=mix(c,uP[0]*.7,v*.5+so*.2); c*=mix(1.,.80,ag); c=mix(c,uP[10]*1.2,sm(.44,.72,fs(p*.7+3.))*ag*.45); }
#else
  c=rockc(p+k*5.,mix(uP[0],uP[9],.5),uP[9],uP[2]*.75,k)*(.80+.34*k2);
#endif
  c=mix(c,uP[2]*.80,(1.-sm(.03,.08,j))*on*.40); G s; s.s=k2; s.c=mix(uP[7],c,on); s.h=mix(-.02,.050+.022*bev+.012*(k2-.5),on); s.g=mix(.12,.62,on); s.m=0.; s.e=0.; s.h-=.030*sm(.055,.0,d)*sm(.055,.0,d); /* the nosing's round */
  /* a stone of it is gone here and there: its rough bed */ float gone=drop?step(k,SEC==2?.16*step(.5,ageOf(vec2(i/.8,p.y)))+.03:.085)*step(.12,mi):0.; if(gone>.5){ float e=sm(.0,.06,min(f,W-d)+.03*(vn(p*9.)-.5)); vec3 rc=mix(uP[1],uP[9],vn(p*11.))*(.70+.7*vn(p*29.)); s.c=mix(s.c,rc,e); s.h=mix(s.h,-.02-.07*fb(p*4.)-.12*sm(.20,.0,d+.08*vn(p*5.)),e); s.g=mix(s.g,.12,e); }
  else {
#if SEC==0
    inlay(s,ln(d-.24,.020,px),uP[4],uP[5],p,.25);
#elif SEC==1
    inlay(s,ln(d-.27,.011,px),uP[4],uP[5],p,.25); { float q=al*2.,fx=fract(q)-.5; float mo=length(vec2(fx/2.,d-.15)); float ph=h11(floor(q)*3.1); float dsk=1.-sm(.050,.050+px,mo); dsk*=sm(-px,px,length(vec2(fx/2.-(ph-.5)*.12,d-.15))-.046); inlay(s,dsk*step(.2,mi),uP[4],uP[5],p,.2); }
#elif SEC==2
    inlay(s,ln(d-.13,.030,px),uP[4],mix(uP[5],uP[4],ag*.7),p,ag*.8); inlay(s,ln(d-.30,.010,px),uP[3]*.5,uP[13],p,ag*.8);
#else
    { float gl=sm(.150,.138,d)*on; s.c=mix(s.c,uP[4]*1.0,gl); s.g=mix(s.g,.95,gl); s.h=mix(s.h,.058+.012*sm(.0,.05,d),gl); float th=ln(d-.170,.011,px); s.e=max(s.e,th*.55*sm(.42,.62,vg(p*.45+7.))); s.c=mix(s.c,uP[8]*.35,th*.5); }
#endif
  }
  float w=sm(W,W-.012,d); g.c=mix(g.c*(1.-.35*sm(W+.0,W-.01,d)),s.c,w); g.h=mix(g.h,s.h,w); g.g=mix(g.g,s.g,w); g.m=mix(g.m,s.m,w); g.e=mix(g.e,s.e,w); g.s=mix(g.s,s.s,w); }
G ground(vec2 p){ float px=uO.z; G g; g.s=.5; g.c=uP[1]; g.h=0.; g.g=.4; g.m=0.; g.e=0.; ivec2 ti=ivec2(floor(p)); int c=cd(ti); N n=near(p,c); float vo=min(n.vh,n.vv),co=min(min(n.ch,n.cv),n.cc); float al=n.cc<min(n.ch,n.cv)?(n.ca<0.?p.x:p.y):n.ch<n.cv?p.x:p.y,mi=1.; if(max(n.ch,n.cv)<.42)mi=abs(n.ch-n.cv); else if(n.cc<min(n.ch,n.cv))mi=abs(n.ca);
#if ARENA>0
  if(c==2){ g.h=-9.; g.c=uP[12]; return g; }
#endif
  if(c==4){ g.h=-9.; g.c=uP[12]; return g; }
  if(c==2){ /* the void, and over it the nosing that juts out */ float ov=n.wl; float jut=.055; if(ov<jut&&n.vv+n.vh>-1.){ float w=n.w; g.c=mix(uP[9],uP[2],.35); g.h=(w<=ov+.0001?uW.z:.040)-.04*sm(.0,jut,ov); g.g=.5; g.m=0.;
#if SEC==3
      if(w>ov+.0001){ g.c=uP[4]; g.g=.95; }
#endif
      return g; } g.h=-9.; g.c=uP[12]; return g; }
  if(c==6){ /* a flight of stairs that went on once */ float d=fract(p.y),x=fract(p.x); float st=floor(d*5.+.02),f=fract(d*5.+.02); vec2 bl=vec2(floor(p.x*3.+st*.5),st); float b=h21(bl+uK.x); float end=.52+.42*h21(vec2(floor(p.x*3.+st*.5),uK.x+float(ti.y))); bool gone=d>end; if(gone){ g.h=-9.; g.c=uP[12]; return g; } bool sl=cd(ti+ivec2(-1,0))!=6&&x<.13,sr=cd(ti+ivec2(1,0))!=6&&x>.87; float jx=abs(fract(p.x*3.+st*.5)-.5); vec3 k=rockc(p,uP[0],uP[1],uP[2]*.5,b)*(.95+.25*b)*(1.-.07*st);
#if SEC==2
    k=mix(uP[1],uP[2],.4*b)*(.80+.2*fs(p*2.))*(1.-.05*st);
#endif
    k*=1.-.5*sm(.485,.495,jx); k=mix(k,uP[2]*.7,sm(.75,.95,f)*.55); g.c=k; g.h=-.085-.128*st-.012*sm(.0,.1,1.-f)*0.; g.g=.45;
#if SEC==0
    if(f>.80&&f<.90){ g.c=mix(uP[4],uP[5],.5); g.m=.9; g.g=.55; }
#elif SEC==3
    if(f>.72){ g.c=uP[4]; g.g=.95; } if(f>.62&&f<.70){ g.e=.55; g.c=uP[8]*.5; }
#endif
    if(sl||sr){ g.c=mix(uP[9],uP[2],.2)*(.8+.3*vn(p*9.)); g.h=.02-.60*d; g.e=0.; g.m=0.; g.g=.5; } return g; }
  if(c==1){ /* a wall: its top, a terrace's worth lower where it turns its back to us */ float up=0.; { float nd=9.; for(int k=1;k<=2;k++){ int q=cd(ti-ivec2(0,k)); if(q!=1){ if(q!=2&&q!=4&&q!=6)nd=fract(p.y)+float(k-1); break; } } up=min(uW.z,.16+nd); if(cd(ti+ivec2(0,1))==2&&cd(ti-ivec2(0,1))!=1&&nd<8.)up=min(up,.46); }
    float d=min(vo,n.f); { float i=floor(p.x*.8+.3),j=floor(p.y*.8+.3); vec2 f2=min(fract(p*.8+.3),1.-fract(p*.8+.3))/.8; float jj=min(min(f2.x,f2.y),d+.02); float k=h21(vec2(i,j)); vec3 cc=rockc(p,uP[0],uP[9],uP[2]*.6,k)*(.80+.3*k);
#if SEC==2
      { float so,v=vein(p*1.1+k*9.,k,so),ag=ageOf(p); cc=mix(uP[9],uP[2],.4*k)*(.92+.1*fs(p)); cc=mix(cc,uP[0]*.7,v*.5+so*.2)*mix(1.,.8,ag); }
#endif
      float on=sm(.008,.03,jj); g.c=mix(uP[7],cc,on); g.h=up+.02*sm(.0,.07,jj)-.02; g.g=.45; inlay(g,ln(d-.16,.022,px),uP[4],uP[5],p,.3); } return g; }
  if(c==3){ /* where time has stopped: two steps down to a pane of dark glass that mirrors nothing near */ float dm=9.; for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ ivec2 q=ti+ivec2(i,j); if(cd(q)==3)continue; vec2 b=max(abs(p-(vec2(q)+.5))-.5,0.); dm=min(dm,max(b.x,b.y)); } float st=dm<.14?0.:dm<.30?1.:dm<.46?2.:3.; vec3 k=rockc(p,uP[0],uP[9],uP[2]*.6,h21(floor(p*1.3)+st))*(.95-.10*st);
#if SEC==2
    k=mix(uP[9],uP[2],.3)*(.9+.12*fs(p*1.7))*(1.-.10*st);
#endif
    float ed=dm-(st==0.?0.:st==1.?.14:st==2.?.30:.46); g.c=mix(uP[2]*.7,k,sm(.0,.03,ed)); g.h=.045-.055*st; g.g=.55; g.s=.2+.2*st; if(st<1.)inlay(g,ln(dm-.07,.018,px),uP[4],uP[5],p,.15); if(st>2.5){ float n1=fs(p*.45),n2=fs(p*1.3+9.); vec3 k3=cel(p*.42+3.); float ck=sm(.014,.003,k3.y-k3.x)*sm(.4,.6,n1); g.c=mix(uP[7]*.55,uP[4]*.35,.6*n2*step(1.,float(SEC==3)))+uP[1]*.10*n1; g.h=-.125; g.g=.97; g.m=0.; g.s=.5;
#if SEC==2
    g.c=mix(uP[13]*.35,uP[13]*.75,n2); g.m=.75; g.g=.9;
#endif
    g.e=ck*.5+.05*sm(.55,.85,n1); g.c=mix(g.c,uP[2]*.5,ck); } return g; }
  /* a floor */
  St t=stone(p); bool lane=(tl(ti).x&16u)!=0u; flagged(p,g,t,n,lane,px);
#if SEC==3
  { /* the terraces: how far to a lower step, to a higher one */ float lo=9.,hi=9.,L=t.lv; ivec2 hc=ivec2(floor(p*2.)); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ if(i==0&&j==0)continue; ivec2 q=hc+ivec2(i,j); vec2 m=(vec2(q)+.5)*.5; int k=cd(ivec2(floor(m))); if(k==2||k==4||k==6||k==1)continue; float o=stepOf(m); vec2 b=max(abs(p-m)-.25,0.); float d=max(b.x,b.y); if(o<L)lo=min(lo,d); else if(o>L)hi=min(hi,d); }
    g.h+=.095*L; float gl=sm(.105,.092,lo); g.c=mix(g.c,uP[4],gl); g.g=mix(g.g,.95,gl); g.h=mix(g.h,.095*L+.014*sm(.0,.04,lo),gl); g.e*=1.-gl; g.c*=1.-.45*sm(.16,.0,hi); float th=ln(hi-.018,.016,px); g.e=max(g.e,th*.55*sm(.42,.62,vg(p*.45+uK.x))); g.c=mix(g.c,uP[8]*.3,th*.5); }
#endif
  if(lane||SEC==1)lanes(p,g,n,px);
  for(int i=0;i<16;i++){ if(uMk[i].w<.5)break; medal(p,g,uMk[i],px); }
#if SEC==3
  coping(p,g,co,al,mi,px,true); if(co<.40)g.h+=.095*t.lv;
#else
  coping(p,g,co,al,mi,px,true);
#endif
  /* a wall's foot: a plinth, and the dust that gathers there */ { float w=n.w; if(w<.10){ float k=sm(.10,.088,w); vec3 bc=mix(uP[9],uP[2],.15)*(.75+.3*vn(p*8.)); g.c=mix(g.c,bc,k); g.h=mix(g.h,.075,k); g.g=mix(g.g,.5,k); g.m*=1.-k; g.e*=1.-k; } else { float du=sm(.55,.10,w)*sm(.35,.65,fb(p*2.1+3.)); g.c=mix(g.c,uP[6]*(.45+.4*vn(p*37.)),du*.42); g.g*=1.-.6*du; } }
  arena(p,g,px); return g; }
void main(){ vec2 p=uO.xy+gl_FragCoord.xy*uO.z; G g=ground(p); o0=vec4(sqrt(clamp(g.c,0.,1.)),sat(g.m)); o1=vec4(g.h,g.g,g.e,g.s); gl_FragDepth=clamp(.5-g.h*.25,.0001,.9999); }`;
  /* the three arenas: what stands on the tiles of 371's plans */
  const ARENAS = ['', `
/* the Tomb Court: the old clock's dial round the walkable ground, four lanes across it, a boss of gold where two cross; beyond the dial the corners lie in shade */
void arena(vec2 p,inout G g,float px){ float r=length(p),a=atan(p.x,-p.y)/6.28318; if(max(abs(p.x),abs(p.y))>12.995)return; vec2 q=abs(abs(p)-4.5); bool vl=q.x<1.5,hl=q.y<1.5;
  if(vl||hl){ g.h-=.022; float al=vl?p.y:p.x,ac=vl?abs(p.x)-4.5:abs(p.y)-4.5; if(!(vl&&hl)){ float f=(.5-abs(fract(al)-.5)); f=abs(fract(al+.5)-.5); float md=mod(floor(al+.5),3.)<.5?1.:0.; inlay(g,sm(.028+px*.5,.028-px*.5,f)*step(abs(ac),mix(.09,.20,md)),uP[4],uP[5]*.8,p,.6); } }
  if(vl&&hl){ vec2 v=abs(p)-4.5; float d=(abs(v.x)+abs(v.y))*.7071; float on=sm(.93,.90,d); vec3 c=rockc(p,uP[3]*.7,uP[3]*1.2,uP[2]*.5,.3); g.c=mix(g.c,c,on); g.h=mix(g.h,.004,on); g.g=mix(g.g,.86,on); g.s=mix(g.s,.5,on); g.m*=1.-on; inlay(g,ln(d-.84,.026,px),uP[4]*.8,uP[5]*.55,p,.7); float s=star(v,.50,8.,.36); inlay(g,s,uP[4]*.8,uP[5]*.55,p,.75); }
  { float R=13.; float dk=sm(12.98,13.1,r); g.c*=1.-.50*dk; g.g*=1.-.4*dk; float band=sm(12.05,12.09,r)*(1.-sm(12.90,12.94,r)); if(band>0.){ float n=60.,u=(a+.5)*n,f=(.5-abs(fract(u)-.5))*6.28318*r/n,s=h21(vec2(floor(u),9.)); float on=sm(.006,.02,min(f,min(r-12.07,12.92-r))); vec3 c=rockc(p,uP[3]*.65,uP[3]*1.2,uP[2]*.5,s)*(.85+.3*s); g.c=mix(g.c,mix(uP[7],c,on),band); g.h=mix(g.h,mix(-.03,.014,on),band); g.g=mix(g.g,.82,band); g.m*=1.-band; }
    float h60=(.5-abs(fract(a*60.+.5)-.5)); h60=abs(fract(a*60.+.5)-.5)/60.*6.28318*r; float k5=mod(floor(a*60.+.5),5.)==0.?1.:0.,k15=mod(floor(a*60.+.5),15.)==0.?1.:0.; inlay(g,ln(r-12.94,.050,px),uP[4],uP[5],p,.45); inlay(g,ln(r-12.05,.022,px),uP[4],uP[5],p,.55); float w=mix(.022,mix(.075,.125,k15),k5); inlay(g,sm(w+px*.5,w-px*.5,h60)*step(mix(12.66,12.14,k5),r)*step(r,12.86),uP[4],uP[5],p,.5); }
}
`, `
/* the Raised Gallery: half dawn, half ruin (ageOf); a rosette, squares, two rings of wedges; the snare plates' silver seats; the Loom's dais; a low wall of square recesses round the whole */
void arena(vec2 p,inout G g,float px){ float r=length(p),a=atan(p.x,-p.y)/6.28318; const float R=15.; float ag=ageOf(p); vec3 gd=mix(uP[4],uP[4]*.6,ag),gl=mix(uP[5],uP[4],ag*.7);
  if(r>R+1.02){ g.h=-9.; g.c=uP[12]; return; }
  if(r>10.9&&r<R+.05){ float R1=12.95; bool o=r>R1; float n=o?48.:36.,u=(a+.5)*n,f=(.5-abs(fract(u)-.5))*6.28318*r/n,s=h21(vec2(floor(u),n)); float j=min(f,min(abs(r-R1),r-10.9))-ag*.05*sm(.62,.8,vn(p*3.7)); float on=sm(.006,.02,j),bev=sm(.006,.05,j); bool dk=mod(floor(u)+(o?1.:0.),2.)>.5; float so,v=vein(p*1.05+s*13.,s,so); vec3 c=dk?mix(uP[3],uP[1],.45*s):mix(uP[1],uP[2],.35+.4*s); c=mix(c,uP[0]*.75,v*.6+so*.18); float ck=hair(p,s)*ag+sm(.05,.012,cel(p*.9+s*9.).y-cel(p*.9+s*9.).x)*ag*step(.5,s); c*=1.-.6*sat(ck); c=mix(c,uP[10]*1.2,sm(.42,.72,fs(p*.55+30.))*ag*.42); c*=mix(1.,.86,ag); g.c=mix(mix(mix(gd,gl,.4),uP[7],ag),c,on); g.h=mix(-.02-.03*ag,.018*bev-.008+.03*(s-.5)*ag-.04*sat(ck),on); g.g=mix(.4,mix(.84,.4,ag),on); g.m=(1.-on)*(1.-ag)*.8; g.e=0.; }
  if(r<4.2){ float n=r<1.9?12.:24.,u=(a+.5)*n+step(r,1.9)*.5,f=(.5-abs(fract(u)-.5))*6.28318*r/n,s=h21(vec2(floor(u),n+1.)); float j=min(f,abs(r-1.9)); float on=sm(.006,.02,j); bool dk=mod(floor(u)+step(r,1.9),2.)>.5; float so,v=vein(p*1.1+s*13.,s,so); vec3 c=dk?mix(uP[3],uP[1],.45*s):mix(uP[1],uP[2],.45+.4*s); c=mix(c,uP[0]*.75,v*.6+so*.18); float hc=hair(p,s)*ag; c*=1.-.5*hc; c=mix(c,uP[10]*1.2,sm(.42,.72,fs(p*.55+30.))*ag*.42); c*=mix(1.,.86,ag); g.c=mix(mix(gd,gl,.4),c,on); g.h=mix(-.02,.010*sm(.006,.05,j)-.02*hc,on); g.g=mix(.84,.4,ag); g.m=(1.-on)*.8; g.e=0.; }
  if(r<R){ float h12=abs(fract(a*12.+.5)-.5)/12.*6.28318*r; float q3=mod(floor(a*12.+.5),3.)==0.?1.:0.; inlay(g,ln(r-4.2,.060,px),gd,gl,p,ag*.8); inlay(g,ln(r-4.42,.018,px),uP[3]*.5,uP[13],p,ag*.8); inlay(g,ln(r-10.4,.060,px),gd,gl,p,ag*.8); inlay(g,ln(r-10.9,.018,px),uP[3]*.5,uP[13],p,ag*.8); float w=mix(.030,.070,q3); inlay(g,sm(w+px*.5,w-px*.5,h12)*step(9.55,r)*step(r,10.30),gd,gl,p,ag*.8); if(r>10.4&&r<10.9){ g.c=mix(g.c,uP[9]*.95*mix(1.,.8,ag),.5); }
    inlay(g,star(p,1.55,12.,.50)*step(.42,r),gd,gl,p,ag*.8); inlay(g,ln(r-.52,.04,px),uP[3]*.5,uP[13],p,.2); float eye=sm(.40,.37,r); g.c=mix(g.c,vec3(.10,.05,.22)*(.6+.8*vn(p*9.)),eye); g.g=mix(g.g,.95,eye); g.m*=1.-eye; g.e=mix(g.e,sm(.26,.0,r)*.0,eye);
    /* the seam between the ages: silver, let into the floor from rim to rim */ float sd=abs(p.x+.4+.0*p.y); if(r>4.45||r<0.)inlay(g,max(ln(sd-.075,.020,px),sm(.012+px,.0,sd)),uP[3]*.5,uP[13],p,.1); }
  /* the seats of the three snare plates */ for(int i=0;i<3;i++){ float b=i==0?.370796:i==1?2.770796:-1.570796; vec2 v=p-7.4*vec2(cos(b),sin(b)); float d=length(v); if(d<2.05){ float an=atan(v.y,v.x)/6.28318,n=16.,u=(an+.5)*n,f=(.5-abs(fract(u)-.5))*6.28318*d/n; if(d>1.44){ float on=sm(.006,.02,min(f,min(2.03-d,d-1.46))); float s=h21(vec2(floor(u),float(i))); vec3 c=mix(uP[3]*.8,uP[13],.3+.4*s)*(.9+.15*vn(p*5.)); g.c=mix(uP[7],c,on); g.h=mix(-.03,.032,on); g.g=.8; g.m=0.; inlay(g,ln(d-1.74,.028,px),gd,gl,p,ag*.6); } else { vec3 c=mix(uP[13]*.8,vec3(.92,.95,1.),sat(.35+.6*fs(v*1.4)+.10*sin(d*46.))); float ri=max(ln(d-.45,.018,px),max(ln(d-.80,.018,px),ln(d-1.10,.018,px))); float sp=sm(.016+px,.016-px,abs(fract(an*8.)-.5)/8.*6.28318*d)*step(.45,d)*step(d,1.10); c*=1.-.45*max(ri,sp); g.c=c; g.h=.030*sm(1.44,1.38,d)+.018*sm(.45,.40,d)-.010*max(ri,sp); g.m=.88; g.g=.72; g.e=0.; } float cl=0.; for(int j=0;j<4;j++){ float ba=.7854+1.5708*float(j); vec2 w=v-1.45*vec2(cos(ba),sin(ba)); cl=max(cl,sm(.22,.20,max(abs(dot(w,vec2(cos(ba),sin(ba)))),abs(dot(w,vec2(-sin(ba),cos(ba))))*1.5))); } if(cl>0.){ g.c=mix(g.c,mix(gd,gl,.4+.5*vn(p*9.)),cl); g.m=mix(g.m,.92,cl); g.g=mix(g.g,.62,cl); g.h=mix(g.h,.065,cl); } } }
  /* the Loom's dais at the southern edge: two low steps */ { vec2 v=(p-vec2(0.,12.1))/vec2(2.9,2.25); float d=length(v); if(d<1.06&&r<R){ float k1=sm(1.0,.99,d),k2=sm(.80,.79,d); float an=atan(v.y,v.x)/6.28318,n=20.,u=(an+.5)*n,f=min((.5-abs(fract(u)-.5))*6.28318*d*2.4/n,abs(d-.36)*2.4),s=h21(vec2(floor(u),step(.8,d)+7.)); if(d<.36){ f=(.36-d)*2.4; s=.7; } float so,vv=vein(p*1.2+s*7.,s,so); vec3 c=mix(uP[9],uP[2],.4+.4*s); c=mix(c,uP[0]*.8,vv*.5+so*.2); c=mix(uP[7],c,sm(.004,.02,f)); g.c=mix(g.c,c,k1); g.h=mix(g.h,.045+.045*k2,k1); g.g=mix(g.g,.75,k1); g.m*=1.-k1; inlay(g,ln(d-.95,.012,px*.4),gd,gl,p,.1); inlay(g,ln(d-.74,.012,px*.4),gd,gl,p,.1); g.c*=1.-.35*sm(1.06,1.0,d)*(1.-k1); } }
  if(r>R+.05){ /* the low wall: blocks to the arc, a square recess in each third, silver round it */ float n=36.,u=(a+.5)*n,fx=(fract(u)-.5)*6.28318*r/n,s=h21(vec2(floor(u),3.)),d=min(r-R-.05,R+1.02-r); float f=(.5-abs(fract(u)-.5))*6.28318*r/n; float so,v=vein(p*1.2+s*9.,s,so); vec3 c=mix(uP[9],uP[2],.2+.5*s); c=mix(c,uP[0]*.75,v*.5+so*.2)*mix(1.,.84,ag); c=mix(c,uP[10]*1.2,sm(.44,.72,fs(p*.7+3.))*ag*.5); float on=sm(.008,.028,min(f,d+.02)); float hw=.40+.018*sm(.01,.06,d); g.c=mix(uP[7],c,on); g.h=mix(hw-.03,hw,on); g.g=.55; g.m=0.; g.e=0.; vec2 b=abs(vec2(fx,r-R-.55))-vec2(.50,.27); float re=max(b.x,b.y); if(re<.07){ float in_=sm(.0,-.01,re); g.h=mix(g.h,mix(.43,.06,in_),1.); g.c=mix(mix(uP[13]*.6,uP[13],.4+.5*vn(p*9.)),uP[7]*.8,in_); g.m=.9*(1.-in_); g.g=.65; float lit=step(mod(floor(u),5.),.5)*in_; g.e=lit*sm(.02,-.24,re)*.0; } float gone=step(.80,s)*ag; if(gone>.5&&re>.07){ g.h-=.16*sm(.3,.7,vn(p*2.7)); g.c*=.8; } inlay(g,ln(d-.10,.022,px),gd,gl,p,ag); }
}
`, `
/* the Final Sanctuary: a slab of violet stone, cut by grooves from each corner's alcove to the one round place without a corner, ringed in silver */
void arena(vec2 p,inout G g,float px){ float r=length(p),a=atan(p.x,-p.y)/6.28318; const float S=5.5; vec2 ap=abs(p); 
  /* the square inlay */ { float d=max(ap.x,ap.y); float l=max(ln(d-8.75,.060,px),max(ln(d-8.52,.014,px),ln(d-8.98,.014,px))); if(r>S+1.)inlay(g,l,uP[4]*1.2,uP[13],p,.25); }
  /* the angles: a groove from each corner, chevrons along it */ { vec2 q=(ap-0.)*1.; float u=(q.x+q.y)*.7071,w=abs(q.x-q.y)*.7071; if(u>S+.72&&u<13.9){ float gr=sm(.20,.17,w); g.c=mix(g.c,uP[7]*.9,gr); g.h-=gr*.045; g.g=mix(g.g,.9,gr); float th=sm(.030+px,.030-px*.5,w)*(.55+.45*sm(.3,.7,vn(p*2.3))); g.e=max(g.e,th*.55); g.c=mix(g.c,uP[8]*.5,th*.7); inlay(g,ln(w-.235,.018,px)*step(u,12.6),uP[4],uP[13],p,.2); float cv=abs(fract((u-w*.9)*.62)-.5); float c2=sm(.055+px,.055-px,abs(cv-.0)/.62)*step(.30,w)*step(w,.78)*step(u,11.9)*step(S+1.3,u); g.h-=.02*c2; g.c=mix(g.c,uP[8]*.35,c2*.75); g.e=max(g.e,c2*.22); } }
  /* the round place: rings of paler stone, no corner in it */ if(r<S+.75){ float k=sm(S+.75,S+.72,r); vec3 pc0=mix(uP[1],uP[9],.5),pc1=mix(uP[9],uP[2],.22); float ri=floor(r/.92),fr_=fract(r/.92)*.92,n=floor(4.+ri*6.),u=(a+.5)*n+.37*ri,f=(.5-abs(fract(u)-.5))*6.28318*r/n,s=h21(vec2(floor(u),ri)); float d=min(ri<.5?9.:f,min(fr_,.92-fr_)); if(r<1.36){ d=abs(r-1.36); s=.5; } float on=sm(.006,.02,d),bev=sm(.006,.055,d); vec3 c=rockc(p,pc0,pc1,uP[2],s)*(.80+.34*s); float hc=hair(p,s)*step(.6,s)*on; c*=1.-.5*hc; if(r>S-.02){ float n2=40.,u2=(a+.5)*n2,f2=(.5-abs(fract(u2)-.5))*6.28318*r/n2; on=sm(.006,.02,min(f2,S+.74-r)); c=mix(uP[4]*1.4,uP[0],.4+.3*vn(p*7.)); } g.c=mix(g.c,mix(uP[7],c,on),k); g.h=mix(g.h,mix(-.03,.028+.016*bev,on),k); g.g=mix(g.g,.80,k); g.m*=1.-k; g.e*=1.-k;
    float bd=sm(.155+px*.5,.155-px*.5,abs(r-S)); if(bd>0.){ vec3 sc=mix(vec3(.45,.47,.55),vec3(.95,.97,1.),sat(.35+.6*fs(p*1.7))); float en=sm(.012+px,.012-px,abs(abs(r-S)-.105)); float tick=sm(.010+px*.5,.010-px*.5,abs(fract(a*96.+.5)-.5)/96.*6.28318*r)*step(abs(r-S),.075); sc*=1.-.5*max(en,tick); g.c=mix(g.c,sc,bd); g.m=mix(g.m,.9,bd); g.g=mix(g.g,.78,bd); g.h=mix(g.h,.070-.10*pow(abs(r-S)/.155,2.)*.25,bd); }
    float dots=0.; { float u3=a*16.+.5,f3=(fract(u3)-.5)/16.*6.28318*r; dots=1.-sm(.085,.085+px,length(vec2(f3,r-S+.58))); } inlay(g,dots,uP[13]*.5,uP[13],p,0.);
    inlay(g,ln(r-1.16,.040,px),vec3(.10,.065,.02),vec3(.76,.52,.18),p,.05); inlay(g,ln(r-1.02,.010,px),vec3(.10,.065,.02),vec3(.76,.52,.18),p,.05); { vec2 v=p/.62; float y=abs(v.y),hw=.10+.62*pow(sat(y/1.25),1.4),out_=max(abs(v.x)-hw,y-1.25); float hg=max(ln(out_,.06,px/.62),sm(.09,.0,abs(y-1.32))*step(abs(v.x),.88)); hg=max(hg,1.-sm(.13,.18,length(v-vec2(0.,-.60)))); inlay(g,hg,vec3(.12,.08,.03),vec3(.86,.62,.26),p,.0); } }
  /* the alcoves' floors, where the pit goes back beyond the corner */ if(max(ap.x,ap.y)>12.){ float u=(ap.x+ap.y)*.7071,w=abs(ap.x-ap.y)*.7071; if(w>1.54||u>18.9||min(ap.x,ap.y)<9.){ g.h=-9.; g.c=uP[12]; return; } }
  { float u=(ap.x+ap.y)*.7071,w=abs(ap.x-ap.y)*.7071; float C=16.9706; if(u>C-1.5&&w<1.55&&u<C+1.95){ float t=(u-C+1.5)/3.45; float k=sm(1.55,1.50,w)*sm(0.,.02,t); vec3 c=mix(uP[0]*.7,uP[7]*.6,t); float st=floor(t*5.); g.c=mix(g.c,c*(.8+.4*vn(p*6.)),k); g.h=mix(g.h,-.03-.06*st,k); g.g=mix(g.g,.9,k); g.m=0.; float ed=ln(fract(t*5.)-.06,.05,px*2.); g.e=mix(g.e,ed*.55+sm(.55,1.,t)*.42,k); g.c=mix(g.c,uP[8]*.35,k*ed*.6); } }
}
`];

  /* ======================= 2. the small things in the relief ======================= */
  const IVS = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in float aM; layout(location=5) in vec4 aX; layout(location=7) in vec4 i0; layout(location=8) in vec4 i1; layout(location=9) in vec4 i2;
uniform vec4 uO,uV; out vec3 vP; out vec2 vU; out vec4 vC,vX; flat out vec4 vI; flat out float vM; out float vZ,vNz;
void main(){ vec3 P=aP*i0.w; vec2 q=vec2(P.x*i1.x-P.y*i1.y,P.x*i1.y+P.y*i1.x); float z=(P.z+dot(q,i1.zw))*.80+i0.z; vZ=z; vNz=aN.z; vP=aP; vU=aU; vC=aC; vX=aX; vI=i2; vM=aM; vec2 w=(q+i0.xy-uO.xy)/uO.z; gl_Position=vec4(w*uV.xy*2.-1.,-z*.5,1.); }`;
  const IFS = `#version 300 es
precision highp float; precision highp int; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; in vec3 vP; in vec2 vU; in vec4 vC,vX; flat in vec4 vI; flat in float vM; in float vZ,vNz; uniform vec3 uP[14]; uniform vec4 uV;
`, IMAIN = `
void main(){ if(vNz<.02||vZ<.004)discard; int m=int(vM+.5); float s=vI.w*61.; vec3 c=pow(vC.rgb,vec3(2.2))*vI.rgb; float h=vZ,g=.2,mo=0.,e=0.; float a=fb(vP.xy*6.+s),b=vn(vP.xy*37.+s);
  if(m==0){ c*=.55+.80*a+.25*(b-.5); c=mix(c,uP[2]*.6,sm(.55,.75,a)*.35); h+=.010*(a-.5); g=.30; }
  else if(m==1){ float w=sm(.55,.75,a+.2*b); c=mix(mix(uP[4],uP[5],sat(.35+.6*a)),uP[4]*.6,w*.7); mo=.92; g=.55; }
  else if(m==2){ c=mix(uP[4]*.6,uP[4],a); g=.95; e=sm(.90,1.,vX.x)*.45; c=mix(c,uP[8]*.7,e*.8); }
  else if(m==3){ c=mix(c*.7,c,a)*(.9+.2*b); g=.35; }
  else { c=mix(uP[13]*.5,uP[13],sat(.3+.8*a)); mo=.92; g=.62; }
  o0=vec4(sqrt(clamp(c,0.,1.)),mo); o1=vec4(h,g,e,1.); }`;

  /* ======================= 3. as the eye sees it ======================= */
  const VIEW = (sec, arena) => `#version 300 es
precision highp float; precision highp int;
#define SEC ${sec}
#define ARENA ${arena}
out vec4 oC; uniform sampler2D u0,u1; uniform vec4 uO; /* corner (tiles), 1 / px, canvas height */ uniform vec4 uR; /* the relief's corner, 1 / its side in tiles */ uniform vec4 uZ; /* the highest point, a pixel of the relief (tiles), seed, how high a wall stands */
uniform vec4 uK; uniform vec3 uL,uKey,uSky,uGnd,uRim,uP[14]; uniform vec4 uGl[16]; uniform float uGn,uAm,uMi;
`, VMAIN = `
float H(vec2 p){return textureLod(u1,(p-uR.xy)*uR.zw,0.).x;}
/* light falls through the vault in long soft bars: the land is never evenly lit */
float pool(vec2 p){ vec2 q=mat2(.80,.60,-.60,.80)*(p+uZ.z); q+=1.1*vec2(vg(q*.31),vg(q*.31+9.)); float k=sm(.33,.67,fs(q*vec2(.12,.26)+vec2(4.,11.)));
#if SEC==2
  return mix(.86,1.10,k);
#else
  return mix(.66,1.26,k);
#endif
}
/* what the polish mirrors: a vault far up with its own lights, seen by a ray that leaves the floor */
float lamp(vec2 q,vec2 g,vec2 h,float s,float n){ float r=0.; vec2 c=floor(q/g); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 a=c+vec2(x,y),o=(a+.5+(h22(a+n)-.5)*.7)*g,d=abs(q-o)-h*(.7+.6*h21(a+n+3.)); float b=h21(a+n+7.); if(b<.30)continue; float e=length(max(d,0.))+min(max(d.x,d.y),0.); r=max(r,sm(s,-s,e)*(.35+.65*b)); } return r; }
#if SEC==0
#define FLOORGOLD (wall?.62:.46)
#elif SEC==1
#define FLOORGOLD (wall?.70:.62)
#else
#define FLOORGOLD .80
#endif
vec3 mirror(vec2 p,vec3 r,float ro){ vec2 q=p+uZ.z+r.xy/max(r.z,.2)*3.4; float s=.25+.75*ro;
#if SEC==0
  float k=lamp(q,vec2(2.9,5.6),vec2(.26,1.15),s,3.)*1.15+lamp(q+7.,vec2(6.1,3.7),vec2(1.7,.10),s*.8,9.)*.45; return uP[11]*(k*.80+.35*k*k*k+.08)+uSky*.20;
#elif SEC==1
  vec2 a=mod(q+vec2(3.),vec2(8.3,7.1))-vec2(4.1,3.5); float m=sm(1.3+s,1.25-s,length(a*vec2(1.,.62)))*sm(-.2-s,.5+s,length(a*vec2(1.,.62)-vec2(.7,-.2))-.75); float k=lamp(q,vec2(3.7,4.9),vec2(.10,.9),s,3.)*.55; return uP[11]*(m*.95+k+.06)+uRim*.22*sm(.5,.8,fs(q*.2+90.))+uSky*.18;
#elif SEC==2
  float k=lamp(q,vec2(3.4,5.0),vec2(.75,1.5),s,3.); return mix(uSky*.62,uP[11]*1.15,k);
#else
  float k=lamp(q,vec2(3.1,1.7),vec2(1.1,.05),s*.8,5.)*.55+lamp(q,vec2(3.6,5.6),vec2(.20,1.4),s,3.)*.85; return uP[11]*k+uSky*.16;
#endif
}
/* ---- what stands upright and looks at us: x along it, z up from the floor; yl which wall. rl: how far a part stands out (tiles); c its colour, gl gloss, me metal, em light ---- */
struct F{ float r; vec3 c; float g,m,e; };
float bx(vec2 q,vec2 c,vec2 h){ vec2 d=abs(q-c)-h; return max(d.x,d.y); }
F face(float x,float z,float yl,float top){ F f; f.g=.35; f.m=0.; f.e=0.; float k0=h21(vec2(floor(yl),7.)); float n=vn(vec2(x*9.,z*9.)),n2=vn(vec2(x*31.,z*31.)),n3=fb(vec2(x*2.1,z*2.6+yl)); vec3 st=mix(uP[0]*1.3,uP[12],sat(.30+.9*n3))*(.84+.30*n2);
#if SEC==2
  float ag=ageOf(vec2(x,yl)); { float r1=abs(gn(vec2(x*1.1+z*.7,z*1.9+yl)+.4*n3)); st=mix(uP[12],uP[2],.25+.5*n3)*(.93+.1*n2); st=mix(st,uP[0]*.8,sm(.05,.0,r1)*.55); st=mix(st,uP[10]*1.2,ag*sm(.35,.75,fb(vec2(x*2.7,z*.8+yl)))*.55); st*=mix(1.,.86,ag); }
#else
  float ag=.25;
#endif
  vec3 gd=mix(uP[4],uP[5],sat(.45+.5*n-.4*ag)); vec3 ed=mix(st,uP[2],.35); float r=0.; f.c=st;
#define BLOCK(H0,BW) { float cr=floor((z+9.)/H0),fz=fract((z+9.)/H0)*H0,bxx=x/BW+.5*mod(cr,2.)+.13*cr,fx=(.5-abs(fract(bxx)-.5))*BW,id=h21(vec2(floor(bxx),cr+yl*3.)); float d=min(fx,min(fz,H0-fz)); float cp=sm(.70,.85,vn(vec2(x*5.,z*5.+yl)))*.03; r+=.028*sm(.004,.030,d-cp)+.016*(id-.5)*step(.012,d); f.c=st*(.74+.52*id); f.c=mix(uP[7],f.c,sm(.002,.012,d-cp*.6)); f.c=mix(f.c,uP[2]*.8,sm(.045,.014,H0-fz)*step(.006,H0-fz)*.45); }
  if(z<0.){ /* ---- the drop: a cornice, a frieze, then courses down to where they break off ---- */ float d=-z;
    if(d<.075){ r=.115*sqrt(max(0.,1.-pow(d/.085-.35,2.)))+.02; f.c=ed*(.9+.3*n); f.g=.6;
#if SEC==3
      f.c=uP[4]; f.g=.95;
#endif
    }
    else if(d<.118){ r=.075;
#if SEC==0||SEC==2
      f.c=gd; f.m=.9; f.g=.6;
#elif SEC==1
      f.c=gd; f.m=.85; f.g=.6; { float q=abs(fract(x*8.)-.5); r+=.012*sm(.30,.1,q); }
#else
      f.c=uP[8]*.8; f.e=.75*(.45+.55*sm(.35,.65,vg(vec2(x*.7,yl)))); r=.03;
#endif
    }
    else if(d<.215){ /* dentils */ float q=abs(fract(x*5.)-.5); float t=sm(.31,.28,q); r=.01+.055*t; f.c=mix(st*.55,ed*(.8+.3*n),t); f.c=mix(f.c,ed*1.2,t*sm(.135,.12,d)*.6);
#if SEC==3
      /* a stair's profile in place of them */ float u=fract(x*2.5),s=floor(u*5.)/5.; t=step(d,.125+.085*s); r=.01+.045*t; f.c=mix(st*.5,ed,t);
#endif
    }
    else if(d<.255){ r=.045*sin((d-.215)/.04*3.14); f.c=ed; f.g=.5; }
    
#if ARENA==3
    else if(d>.66){ /* the slab's own depth: great courses, buttresses that run down, blind arches between them with the void's light in some */ BLOCK(.30,.95); float q=x/3.+.5,cx=floor(q),fx=(fract(q)-.5)*3.,id=h21(vec2(cx,31.)); if(abs(abs(fx)-1.5)<.24){ float b=.24-abs(abs(fx)-1.5); r+=.14*sm(.0,.03,b); f.c=mix(f.c,ed*(.7+.4*n),.5); if(b>.09&&b<.115){ f.c=uP[8]*.6; f.e=.45*sm(.35,.65,vg(vec2(x*.7,z*.8))); } } else { float w=.78,y=d-1.45; float a=y>0.?abs(fx)-w:length(vec2(fx,y*1.2))-w; if(a<.10){ float in_=sm(.01,-.01,a); r=mix(.07,-.16,in_); f.c=mix(ed,uP[7]*1.2+uP[8]*.03,in_); if(id>.55&&in_>.5){ /* stairs that go up inside it */ float s2=floor((fx+w)/.17),h2=1.45+.55-(s2+1.)*.125*(id>.78?1.:-1.)-(id>.78?0.:1.2); if(d>h2&&d<h2+.21){ f.c=mix(uP[1],uP[9],.4)*(.7+.4*n2); r=-.04; if(d<h2+.03){ f.c=uP[8]*.5; f.e=.35; } } } } } }
#endif
    else { BLOCK(.185,.62); r-=.01; /* every so often a buttress, and between two of them a niche or an hour cut in the stone */ float cx=floor(x/2.+.25),fx=fract(x/2.+.25)*2.-1.,id=h21(vec2(cx,floor(yl)+3.)); if(abs(abs(fx)-.96)<.13){ float b=.13-abs(abs(fx)-.96); r+=.085*sm(.0,.02,b); f.c=mix(f.c,ed*(.75+.35*n),.55); }
      else if(id<.42){ vec2 q=vec2(fx,d-.47); float w=.17,arch=q.y>0.?abs(q.x)-w:length(q*vec2(1.,1.15))-w; float hh=max(arch,q.y-.20); if(hh<.045){ float in_=sm(.006,-.006,hh); r=mix(.050,-.10,in_); f.c=mix(ed,uP[7]*.9+uP[8]*.02,in_); f.g=.4;
#if SEC==0||SEC==2
          if(in_<.5){f.c=gd*.85;f.m=.85;f.g=.5;}
#endif
          /* what waits in it: a small light */ float l=length(q-vec2(0.,.10)); f.e=in_*(sm(.075,.02,l)*1.1+sm(.22,.0,l)*.22)*step(.12,h11(cx*3.+yl)); f.c=mix(f.c,uP[8]*.8,sat(f.e)); } } }
    f.c*=mix(1.,.80,sm(.30,.66,d)); }
  else { /* ---- a wall inside the house, z / top: plinth, courses, pilasters and niches, cornice ---- */ float v=z/top,cx=floor(x/2.+.25),fx=fract(x/2.+.25)*2.-1.,id=h21(vec2(cx,floor(yl)+13.)); float hi=step(.70,top);
    if(z<.13){ r=.075-.04*sm(.10,.13,z); f.c=ed*(.72+.35*n3); f.g=.5; if(z>.095&&z<.115){ f.c=mix(st*.5,gd,.0); } }
    else if(z>top-.26*hi-.10*(1.-hi)){ float t=(top-z)/(hi>.5?.26:.10); if(t<.34){ r=.13*sm(.0,.10,t)*.6+.05; f.c=ed*(.95+.3*n); f.g=.55;
#if SEC==3
        f.c=uP[4]; f.g=.95;
#endif
      } else if(t<.52){ r=.085; f.c=gd; f.m=.9; f.g=.6;
#if SEC==3
        f.c=uP[8]*.8; f.m=0.; f.e=.7; r=.03;
#endif
      } else { float q=abs(fract(x*4.)-.5),d=sm(.31,.28,q); r=.01+.055*d; f.c=mix(st*.5,ed*.95,d); } }
    else { BLOCK(.215,.86); if(hi>.5){ float pl=.17-abs(abs(fx)-1.); if(pl>0.){ r=.075*sm(.0,.018,pl); f.c=ed*(.78+.40*n3)*(.9+.2*n2); f.g=.6; float fl=abs(fract(x*13.+.5)-.5); r-=.018*sm(.18,.05,fl)*step(.035,pl); float cap=top-.26-z; if(cap<.075){ r=.10*sm(.0,.01,pl); f.c=gd; f.m=.9; f.g=.6; } 
#if SEC==3
          if(cap<.075){ f.c=uP[4]; f.m=0.; f.g=.95; }
#endif
        } else { float w=.30,h0=.20,h1=top-.52; vec2 q=vec2(fx,z); float a=q.y<h1?abs(q.x)-w:length(vec2(q.x,(q.y-h1)*1.25))-w; a=max(a,h0-q.y); if(id<.62){ if(a<.055){ float in_=sm(.006,-.006,a); r=mix(.055,-.16,in_); f.c=mix(gd,uP[7],in_); f.m=.9*(1.-in_); f.g=.5; if(in_>.5){ /* an urn, a lamp or a stopped dial stands in it */ f.g=.3; f.c=mix(uP[7]*.8,st*.42,sm(-.02,-.20,a)*.6+.2); vec2 u=vec2(q.x,q.y-h0); float kd=h21(vec2(cx+5.,yl)); if(kd<.45){ float ur=abs(u.x)-(.055+.085*sin(sat((u.y-.02)/.30)*2.7)); ur=max(ur,max(-u.y,u.y-.34)); if(ur<0.){ r=-.05+.10*sqrt(sat(-ur/.12)); f.c=mix(uP[13]*.5,uP[13],sat(.7-u.x*4.)); f.m=.85; f.g=.6; } } else if(kd<.80){ float l=length((u-vec2(0.,.16))*vec2(1.,.8)); f.e=sm(.050,.018,l)*1.3+sm(.30,.0,l)*.26; f.c=mix(f.c,uP[8]*.8,sat(f.e)); } else { float l=length(u-vec2(0.,.25)); if(l<.19){ r=-.03; f.c=uP[13]*.8; f.g=.5; float t12=abs(fract(atan(u.x,u.y-.25)/6.283*12.+.5)-.5)/12.*6.283*l; if(l>.165||(l>.125&&t12<.010)||(abs(u.x)<.010&&u.y>.25&&l<.13)){ f.c=uP[7]; } } } } } }
          else if(id<.86){ /* a sunk panel with an hour in it */ float b=max(abs(fx)-.40,max(.22-z,z-(top-.36))); if(b<.03){ float in_=sm(.004,-.004,b); r=mix(.045,-.01,in_); f.c=mix(mix(gd,ed,.25),st*.86,in_); f.m=(1.-in_)*.8; vec2 q2=vec2(fx,z-(top*.5-.07)); float nh=1.+floor(id*50.); nh=1.+mod(nh,3.); float bar=9.; for(float i=0.;i<nh;i++)bar=min(bar,bx(q2,vec2((i-(nh-1.)*.5)*.11,0.),vec2(.018,.12))); bar=min(bar,bx(vec2(q2.x,abs(q2.y)),vec2(0.,.135),vec2(nh*.055+.02,.012))); if(bar<0.&&in_>.5){ f.c=gd; f.m=.9; f.g=.6; r=-.028; } } } } } }
    f.c*=mix(1.,.80,sm(.30,.0,z)); }
  f.r=r; return f; }
#if ARENA==3
/* how the sanctuary's slab ends below: how much is there at x, d under the edge. The arches stand open on the void (their dark thins out downward, a flight of steps hangs in some); every pier goes down to a depth of its own,
   then loses block after block, the last ones chipped and alone; all of it goes faint in the dark */
float ruin3(float x,float d){ float q=x/3.+.5,cx=floor(q),fx=(fract(q)-.5)*3.,w=.78,y=d-1.45,a=y>0.?abs(fx)-w:length(vec2(fx,y*1.2))-w,id=h21(vec2(cx,31.)),haze=1.-sm(1.9,3.3,d);
  if(a<0.){ float in_=(1.-sm(.95,1.75,d))*.92; if(id>.55){ float s2=floor((fx+w)/.17),h2=1.45+.55-(s2+1.)*.125*(id>.78?1.:-1.)-(id>.78?0.:1.2),gone=step(h21(vec2(s2,cx+5.)),.5*sm(1.35,1.9,h2)); if(d>h2&&d<h2+.21-.10*vn(vec2(x*9.,cx))&&gone<.5)in_=max(in_,1.-sm(1.5,2.1,d)); } return in_*haze; }
  float cr=floor((9.-d)/.30),bxx=x/.95+.5*mod(cr,2.)+.13*cr,sb=bxx*2.,b=h21(vec2(floor(sb)*1.3+2.,cr*1.7)),dc=9.-(cr+.5)*.30,L=1.22+1.05*h11(floor(x/3.)*1.7+2.)+.42*(h11(floor(sb)*2.3+5.)-.5); float t=(dc-L)/1.45; if(t<0.)return haze; if(b<t*.95+.12)return 0.;
  /* what is left there is chipped: its corners first */ float ex=(.5-abs(fract(sb)-.5))*.475,ez=min(9.-d-cr*.30,(cr+1.)*.30-9.+d); float e=min(ex,ez)+.6*max(0.,min(ex+ez-.10,0.)); return sm(.0,.012,e-.07*sat(.3+t)*vn(vec2(x*8.,d*8.+cr)))*haze*mix(1.,.72,sat(t)); }
#endif
void main(){ vec2 s=uO.xy+vec2(gl_FragCoord.x,uO.w-gl_FragCoord.y)*uO.z; float z=uZ.x,b=z; bool hit=false;
  
#if ARENA==3
#define DEEP 3.4
  for(int i=0;i<200;i++){ if(H(vec2(s.x,s.y+z))>=z){hit=true;break;} b=z; z-=z<-.30?.022:.013; if(z<-DEEP)break; }
#else
#define DEEP .74
  for(int i=0;i<126;i++){ if(H(vec2(s.x,s.y+z))>=z){hit=true;break;} b=z; z-=z>.30?.022:.013; if(z<-DEEP)break; }
#endif
 
  if(!hit){ oC=vec4(0.); return; }
  { float a=z; for(int i=0;i<6;i++){ float m=(a+b)*.5; if(H(vec2(s.x,s.y+m))>=m)a=m; else b=m; } z=a; }
  vec2 p=vec2(s.x,s.y+z),u=(p-uR.xy)*uR.zw; float e=uZ.y*1.15; vec4 A=textureLod(u0,u,0.),B=textureLod(u1,u,0.); float top=B.x; { /* on a flank: what stands a little behind its edge */ float t1=H(p-vec2(0.,e*2.)),t2=H(p-vec2(0.,e*4.)); top=max(top,max(t1,t2)); }
  float dp=top-z; bool wall=dp>.030; vec3 n,col; float gl,me,em,oc=1.,air=1.; vec3 V=vec3(0.,.695,.719); float al=1.;
  if(wall){ float base=H(p+vec2(0.,.09)); if(base<-2.)base=-9.; float hh=top,yl=floor(p.y+.5);
    if(top>-.06&&(top>.30||base<-2.)){ /* true masonry */ float tp=top>.30?uZ.w:0.; if(top>.30)tp=min(uZ.w,top); float zz=z; const float d1=.012; float tq=max(tp,.2),rx=0.,rz=0.,sh=0.; F f; /* itself, its two neighbours (how it leans), and five steps toward the key, up and to the left: ledges and jambs shade what lies behind them */
      for(int i=0;i<8;i++){ float t=i<3?0.:.022*float(i-2); vec2 o=i==1?vec2(d1,0.):i==2?vec2(0.,d1):vec2(-t*.95,t); if(i>2&&zz+t>max(tp,0.)+.01)break; F q=face(s.x+o.x,zz+o.y,yl,tq); if(i==0)f=q; else if(i==1)rx=q.r; else if(i==2)rz=q.r; else sh=max(sh,sat((q.r-f.r-t*.42)*16.)); }
      vec2 gr=clamp(vec2(rx-f.r,rz-f.r)/d1,-1.6,1.6); n=normalize(vec3(-gr.x,1.,-gr.y)); /* (it looks south) */
      float ao=1.-sat((max(max(rx,rz),0.)-f.r)*3.); col=f.c; gl=f.g; me=f.m; em=f.e; air=1.-.80*sh; oc=mix(.62,1.,ao)*mix(.55,1.,z<0.?1.:sm(-.02,.30,z)); if(z<0.)oc*=mix(1.,.72,sm(-.12,-.62,z)); }
    else { /* a step, a kerb: its riser */ col=A.rgb*A.rgb; vec4 A2=textureLod(u0,(p-vec2(0.,.065)-uR.xy)*uR.zw,0.); col=A2.rgb*A2.rgb; me=A2.a; gl=textureLod(u1,(p-vec2(0.,.065)-uR.xy)*uR.zw,0.).y; n=normalize(vec3(0.,1.,.25)); em=0.; oc=.62+.3*sat(1.-dp*4.); col*=.80;
#if SEC==3
      if(dp>.02&&dp<.062&&top>.02&&top<.30)em=.30*sm(.02,.03,dp);
#endif
    } }
  else { col=A.rgb*A.rgb; me=A.a; gl=B.y; em=B.z; float e2=.035; vec2 g1=vec2(H(p+vec2(e,0.))-H(p-vec2(e,0.)),H(p+vec2(0.,e))-H(p-vec2(0.,e)))/(2.*e),g2=vec2(H(p+vec2(e2,0.))-H(p-vec2(e2,0.)),H(p+vec2(0.,e2))-H(p-vec2(0.,e2)))/(2.*e2); g1=clamp(g1,-1.3,1.3); g2=clamp(g2,-.9,.9); n=normalize(vec3(-(g1*.72+g2*.30),1.));
    for(int i=0;i<12;i++){ float a=2.39996*float(i)+.7,r=.022+.040*float(i); float d=H(p+r*vec2(cos(a),sin(a)))-z; oc-=sat(d/r*.80-.03)*(1.-.05*float(i))*.155; } oc=max(oc,.12);
    vec2 d=normalize(uL.xy); float sl=uL.z/length(uL.xy); for(int i=1;i<24;i++){ float t=(.0036*float(i*i)+.006)*(1.+.12*(h21(gl_FragCoord.xy)-.5)); float zr=z+.004+t*sl; if(zr>uZ.x+.02)break; air=min(air,1.-sat((H(p+d*t)-zr)/(.008+.16*t))*(1.-.30*sm(.3,1.8,t))); } }
  float pl=pool(p),ndl=dot(n,uL),lt=min(1.8,sat(ndl)/max(uL.z,.4))*mix(.06,1.,air); if(wall)lt=sat(dot(n,normalize(vec3(-.62,.42,.66))))*1.15*mix(.08,1.,air); vec3 amb=mix(uGnd,uSky,sat(n.z*.5+.5+.15*float(wall)));
  vec3 dif=col*(1.-me*.86); vec3 c=dif*(uKey*lt*pl*.70+amb*uAm*mix(.25,1.,oc)); c*=mix(.70,1.,oc);
  /* the polish: each slab leans its own way, so that the vault's lights break at the joints */ vec3 nr=n; if(!wall){ vec2 ti=vec2(h11(B.w*91.),h11(B.w*47.+3.))-.5; nr=normalize(vec3(ti*.22,1.)); if(n.z<.90)nr=n; } vec3 R=reflect(-V,nr); float ro=mix(.75,.05,gl),fr=mix(.085+.26*pow(1.-sat(dot(nr,V)),3.),1.,me); if(R.z>0.||wall){ vec3 mc=mirror(p,vec3(R.xy,max(R.z,.25)),ro); vec3 sp=mix(vec3(1.),col*1.25,me); if(me>.5){ /* metal: it is all mirror; long glints run over it */ vec2 g=p+R.xy*1.6; float k=fs(g*vec2(.62,.95)+31.),w=sm(.34,.66,k); mc=mix(uSky*.35+uGnd*.25,uKey*.95,w)+uKey*1.6*sm(.66,.78,k)+mc*.7; } c+=mc*sp*fr*uMi*sm(.12,.70,gl)*mix(.35,1.,oc)*mix(1.,.55,ro)*(me>.5?FLOORGOLD:1.55*(wall?1.:sm(.88,.985,n.z))); }
  { vec3 h=normalize(uL+V); if(wall)h=normalize(normalize(vec3(-.62,.42,.66))+V); float r2=max(.05,ro*ro*1.4); float sp=min(3.,.25/(r2*r2)*pow(sat(dot(n,h)),2./(r2*r2)-1.9))*(1.-.5*ro); c+=mix(vec3(.05),col,me)*uKey*sp*air*pl*(me>.5?FLOORGOLD*.6:SEC==0?.45*sm(.80,.97,n.z)+.10:1.); }
  c+=col*uRim*pow(1.-sat(dot(n,V)),2.4)*sm(-.1,.7,dot(n,normalize(vec3(.35,-.72,.62))))*.25*oc;

#if SEC==3
  c=mix(vec3(dot(c,vec3(.34,.50,.16))),c,.70); /* a grey stone in a violet light: only what shines is violet through and through */
#endif
#if ARENA==3
  if(!wall){ /* the sanctuary's flags lie back, dark and cool, so that the hound, the reds and the pet stand out; the silver ring keeps its light */ float r=length(p),si=sm(.21,.16,abs(r-5.5)); c*=mix(mix(vec3(.57,.61,.72),vec3(.50,.54,.64),sm(5.3,5.7,r)),vec3(1.),si); }
#endif
  c+=uP[8]*em*1.35+col*em*.8; { vec3 gs=vec3(0.); for(int i=0;i<16;i++){ if(float(i)>=uGn)break; vec4 q=uGl[i]; vec2 d=q.xy-p; float r=length(d); if(r>q.z)continue; float f=1.-r/q.z; vec3 l=normalize(vec3(d,.22)); gs+=uP[11]*f*f*q.w*(.35+.85*sat(dot(n,l))); } c+=(col*1.5+.006)*gs*mix(.4,1.,oc); }
  c=c*(1.+c*.10)/(1.+c*.42); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.40);
  /* where the masonry breaks off below: whole blocks are missing, in steps, and what is left goes dark */ 
#if ARENA==3
  if(z<-.37){ al=ruin3(s.x,-z); c*=mix(1.,.34,sm(.8,3.0,-z)); }
  else
#endif
  if(z<-.49){ float cr=floor((z+9.)/.185),bxx=s.x/.62+.5*mod(cr,2.)+.13*cr,id=h21(vec2(floor(bxx),cr*1.7)),k=vg(vec2(floor(bxx)*.41+floor(p.y+.5)*3.7,5.))+.30*(id-.5); al=z>-.675&&k>.46?1.:0.; }
  oC=vec4(c,1.)*al; }`;

  /* ======================= the meshes of the small things: x east, y south, z up, tiles; the material is the number INST knows: 0 stone, 1 metal, 2 black glass, 3 wax / ivory, 4 the second metal ======================= */
  const LIB = (() => { let M = null; return () => { if (M) return M; M = {}; const W = [1, 1, 1], TAU = Math.PI * 2, one = (fn, q) => { const B = A.builder(q || 0.6); fn(B); return B.done(); }, R = A.rnd;
    for (let i = 0; i < 4; i++) M['chip' + i] = one(B => { const rn = R(71 + i); B.m(0).c(W); for (let k = 0; k < [1, 3, 5, 8][i]; k++) { const s = k ? rn.r(0.018, 0.05) : [0.13, 0.085, 0.055, 0.026][i], a = rn() * TAU, d = k ? rn.r(0.07, [0, 0.20, 0.22, 0.28][i]) : 0; B.rock([Math.cos(a) * d, Math.sin(a) * d * 0.8, s * 0.10], [s * rn.r(0.9, 1.4), s * rn.r(0.7, 1.0), s * rn.r(0.5, 0.8)], 80 + i * 7 + k, { sub: 1, cuts: 6, rough: 0.10 }); } });
    /* a cog, whole or half; the hand of a clock; a ring of brass; a silver star */
    const cog = (n, r, a0, a1, m) => one(B => { B.m(m || 1).c(W); const N = n * 8, f = u => { const a = a0 + (a1 - a0) * u, t = (a / TAU * n) % 1, k = t < 0 ? t + 1 : t; return [a, r * (k < 0.5 ? 1 : 0.80)]; }; for (const q of [[0.42, 1, 0.045, 1], [0.0, 0.16, 0.05, 0]]) B.grid((u, v) => { const [a, R0] = f(u), i = q[3] ? r * q[0] : r * q[0], o = q[3] ? R0 : r * q[1], x = i + (o - i) * v, dn = v < 0.04 || v > 0.96 ? 0 : q[2]; return [Math.cos(a) * x, Math.sin(a) * x, dn]; }, N, 6, { flip: false }); for (let k = 0; k < 5; k++) { const a = a0 + (a1 - a0) * (k + 0.5) / 5; B.tube([[Math.cos(a) * r * 0.08, Math.sin(a) * r * 0.08, 0.028], [Math.cos(a) * r * 0.50, Math.sin(a) * r * 0.50, 0.028]], [0.016, 0.022], { seg: 6 }); } });
    M.cog0 = cog(12, 0.17, 0, TAU); M.cog1 = cog(16, 0.26, 0.4, 0.4 + TAU * 0.62); M.cog2 = cog(9, 0.095, 0, TAU, 4);
    M.hand0 = one(B => { B.m(1).c(W).tube([[-0.10, 0, 0.02], [0.26, 0, 0.02]], [0.016, 0.010], { seg: 6 }); B.tube([[0.26, 0, 0.02], [0.33, 0, 0.022], [0.44, 0, 0.018]], [0.045, 0.040, 0.002], { seg: 6 }); B.tube([[-0.10, 0, 0.02], [-0.16, 0, 0.02]], [0.034, 0.030], { seg: 8 }); });
    M.ring0 = one(B => { B.m(1).c(W); const P = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; P.push([Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.022 + 0.02 * Math.sin(a)]); } B.tube(P, 0.018, { seg: 6 }); });
    M.star0 = one(B => { B.m(4).c(W); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i & 1 ? 0.055 : 0.15; B.tube([[0, 0, 0.03], [Math.cos(a) * r, Math.sin(a) * r, 0.008]], [0.026, 0.002], { seg: 5 }); } });
    for (let i = 0; i < 3; i++) M['glass' + i] = one(B => { const rn = R(191 + i), n = [2, 5, 9][i]; B.m(2).c(W); for (let k = 0; k < n; k++) { const a = rn() * TAU, d = k ? rn.r(0.04, 0.22) : 0, r = rn.r(0.05, 0.13) * (k ? 0.7 : 1.2), m = 3 + Math.floor(rn() * 2), x = Math.cos(a) * d, y = Math.sin(a) * d, t0 = rn() * 6, tl = rn.s(0.35); const P = []; for (let j = 0; j < m; j++) { const b = t0 + (j + rn.s(0.25)) / m * TAU, q = r * rn.r(0.6, 1.2); P.push([x + Math.cos(b) * q, y + Math.sin(b) * q * 0.8, Math.max(0.006, 0.03 + tl * Math.cos(b) * q)]); } for (let j = 0; j < m; j++) { const p = P[j], q = P[(j + 1) % m]; B.quad([x, y, 0.036], p, q, q, [0, 0, 1]); } } });
    return M; }; })();
  return { SEC, HEAD, COMMON, GROUND, LANDS, ARENAS, MAIN, IVS, IFS, IMAIN, VIEW, VMAIN, LIB };
})();
if (typeof window !== 'undefined') window.SEP_LAND = SEP_LAND;
