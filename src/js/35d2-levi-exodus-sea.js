/* ---------- vNEXT · EXODUS, the parting of the sea: what it is made of (35d is how he moves, 35d3 the stage that plays it) ----------
   LEVI_SEA: three small programs in the art kit's context and the frozen breakers as pictures. All of it is drawn BETWEEN the quads of LEVI_PEN (its call()), so a frame of
   Exodus is still two pictures, one under the monsters and one over them, on the kit's sheet, and one live body (30a2 `into`: it is painted once into a texture of this file's).
     sea(S)     the floor broken open: its own ground stays as floes with thick edges round an irregular rim, between them and in the middle clear black ice over a deep with stars in it;
                cracks with planes of light under them, water where he broke through, his shadow under all of it, the ice bulging over him
     body()     him, from the texture         walls(W)   two walls of living water (a surface through space: foot, belly, crest that curls over, the long back behind it), or the same in ice
     breaker(v) a frozen breaker as the cutter of 35c makes ice: a sheet of facets thrown up and over, icicles hanging off its lip (0..2; frame 1 cracked)
     step(wait) -> true when made    ready()    hold() / drop() the body's texture    bytes() ---------- */
var LEVI_SEA = (() => {
  if (typeof LEVI_PEN === 'undefined' || !LEVI_PEN || typeof LEVI_ICEHD === 'undefined' || !LEVI_ICEHD) return null;
  const { sin, cos, min, max, abs, PI } = Math, A = AF_ART, P = LEVI_PEN, FN = 512, SPAN = 12;
  const COM = `#version 300 es
precision highp float; uniform sampler2D N; vec4 tn(vec2 p){return texture(N,p);} float sm(float a,float b,float x){return smoothstep(a,b,x);} float sq(float x){return x*x;} float sat(float x){return clamp(x,0.,1.);} float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 cold(float h){return h<.34?mix(vec3(.004,.030,.15),vec3(.03,.23,.72),h/.34):h<.70?mix(vec3(.03,.23,.72),vec3(.30,.76,1.),(h-.34)/.36):mix(vec3(.30,.76,1.),vec3(.97,1.,1.),min(1.,(h-.70)/.30));}
`;
  /* how the floor breaks: plates of a hand-made kind of evenness, worked out once into a small texture. r: how far to the nearest crack (half a tile = 1), g: a number a plate, b: how far the plate is from
     where he strikes, a: how near the rim it lies (0 the middle, .5 the rim) */
  const VQ = `#version 300 es
precision highp float; out vec2 q; void main(){ vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1); q=a; gl_Position=vec4(a*2.-1.,0.,1.); }`;
  const FF = COM + `in vec2 q; out vec4 o; uniform vec4 uP; vec2 cen(vec2 i){return i+.5+(vec2(h2(i+3.1),h2(i+17.7))-.5)*.86;}
void main(){ vec2 p=(q-.5)*12.,w=p+(vec2(tn(p*.09).r,tn(p*.09+.5).r)-.5)*1.1+(vec2(tn(p*.31).b,tn(p*.31+.5).b)-.5)*.30; vec2 g=w/1.12,b=floor(g),c1=vec2(0.);float d1=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=cen(b+vec2(x,y));float d=length(c-g);if(d<d1){d1=d;c1=c;}} float e=9.; for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 c=cen(b+vec2(x,y));vec2 v=c-c1;float l=length(v);if(l<.01)continue;e=min(e,dot((c1+c)*.5-g,v/l));}
  vec2 m=c1*1.12; float h=h2(floor(c1*37.)); vec2 r=(m-uP.zw)/vec2(4.75,3.75); o=vec4(sat(e*1.12*2.),h,sat(length((m-uP.xy)*vec2(1.,1.2))/9.),sat((length(r)+(h-.5)*.46)*.5)); }`;
  const VS = `#version 300 es
precision highp float; uniform vec4 uV,uR; out vec2 q; void main(){ vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1); q=mix(uR.xy,uR.zw,a); gl_Position=vec4(q*uV.xy+uV.zw,0.,1.); }`;
  const FS = COM + `in vec2 q; out vec4 o; uniform vec4 uO,uA,uB,uC,uH[4],uW,uX; uniform sampler2D D,B; uniform float T;
vec4 fld(vec2 p){ vec2 u=clamp(p/12.+.5,.002,.998); vec4 a=texelFetch(D,ivec2(u*512.),0); a.r=texture(D,u).r*.5; return a; }
/* how open a plate's place is: 0 whole ground .. 1 nothing left of it. It breaks outwards from where he struck; what lies on the rim only drifts apart; it closes from the rim inwards */
float opn(vec4 f){ float s=sm(0.,1.5,uA.x*11.-f.b*9.-f.g*.9),r=f.a*2.,m=1.-.93*sm(.74,1.10,r),k=1.-r*.75-f.g*.15; return s*m*(1.-sm(k-.02,k+.24,uA.y*1.3)); }
float gap(float o){ return .70*o*o+.055*sm(0.,.10,o)-.012; }
float star(vec2 p,float K,float s){ vec2 g=p*K,i=floor(g),f=fract(g)-.5; float h=h2(i+s); vec2 c=(vec2(h2(i+s+1.7),h2(i+s+9.1))-.5)*.7; float r=dot(f-c,f-c); return step(.52,h)*(exp(-r*230.)*(.35+1.1*sq(fract(h*7.)))+exp(-r*36.)*.10)*(.62+.38*sin(T*(1.+2.*fract(h*3.))+h*40.)); }
void main(){ vec2 p=(q-uO.xy)*uO.z; p.x*=uO.w; if(max(abs(p.x),abs(p.y))>5.95){o=vec4(0.);return;}
  vec4 f=fld(p); float O=opn(f),g=gap(O),d=f.r,pw=1.4*fwidth(p.x)+.006,pl=sm(g-pw,g+pw,d); vec4 n=tn(p*.11),m=tn(p*.37+.3);
  /* the plate's thick edge, seen under its near side */
  float wl=0.,wt=0.; if(pl<.99){ for(int i=1;i<5;i++){ float h=float(i)*.052; vec4 f2=fld(p-vec2(0.,h)); float o2=opn(f2); if(o2>.0&&f2.r>gap(o2)&&h<.05+.19*sat(o2*2.4)){ wl=1.; wt=h/.21; break; } } }
  vec2 e0=(p-vec2(.1,-.45))/vec2(4.75,3.75); float dp=1.-sm(.25,1.05,length(e0)); vec2 pr=uC.xy;
  vec4 c=vec4(0.); if(pl<.999){
    /* ---- the deep ---- */
    float bk=uB.w*exp(-dot(p-uB.xy,(p-uB.xy)*vec2(1.,1.8))/(uB.z*uB.z)); vec2 bv=(p-uB.xy)/uB.z; vec2 pp=p-bv*bk*.22;
    vec3 w=mix(vec3(.014,.066,.120),vec3(.0025,.0085,.030),dp); vec4 v1=tn(pp*.052+pr*.020+.2),v2=tn(pp*.13+pr*.035+vec2(T*.004,0.)); w+=vec3(.020,.085,.22)*pow(v1.r,2.6)*1.5*(.35+dp)+vec3(.13,.05,.26)*pow(sat(v1.b*.6+v2.r*.6-.12),4.)*1.1*dp+vec3(.02,.12,.17)*sm(.52,.85,v2.r)*.30;
    w+=(vec3(.80,.93,1.)*star(pp+pr*.34,1.55,3.)*1.25+vec3(.55,.80,1.)*star(pp+pr*.20,2.9,21.)*.75+vec3(1.,.82,.62)*star(pp+pr*.27,1.05,57.)*.7)*(.35+.75*dp);
    /* his shadow, drawn wide by the water between */
    if(uX.z>.0){ vec2 bu=(q+(n.rb-.5)*vec2(9.,7.)*uX.w-uW.xy)*uW.zw; vec2 in1=step(vec2(0.),bu)*step(bu,vec2(1.)); if(in1.x*in1.y>.5){ vec4 b=texture(B,vec2(bu.x*uX.x,(1.-bu.y)*uX.y)); w=w*(1.-b.a*.93*uX.z)+b.rgb*uX.z*1.25; } }
    /* ---- the ice over it: every crack a white line with a plane of light standing under it ---- */
    float d2=fld(p+vec2(.05,-.11)).r,L=.55+uC.z+2.4*bk,cr=1.-sm(.004,.020+pw,d),pn=exp(-d*8.)*.34*(.25+m.b)+exp(-d2*11.)*.24*sm(.35,.7,n.b); vec4 wb=tn(p*.27+.13),wb2=tn(p*.155+pr*.012+.61); float hr=(1.-sm(.0,.055,wb.g))*sm(.42,.66,n.b),h3=(1.-sm(.0,.09,wb2.g))*sm(.5,.72,wb2.r)*.35;
    float ba=star(p+3.7,3.4,77.)*sm(.50,.66,n.r)*1.6; float sh=sm(.50,.86,tn(vec2(p.x*.055+p.y*.10,p.y*.26-p.x*.04)).r); vec3 ic=vec3(.52,.84,1.)*(cr*.80+pn*.62+hr*.42+h3+ba*.5)*L+vec3(.10,.26,.38)*sh*(.55+.6*uC.z);
    /* it bulges: lit on the side of the light, and cracks run out from its top */
    if(bk>.01){ float r=length(bv),an=atan(bv.y,bv.x),rc=abs(fract(an*1.75+(n.r-.5)*.9+(m.r-.5)*.25)-.5)*r; ic+=vec3(.75,.95,1.)*(1.-sm(.0,.030+.02*r,rc))*sm(1.5,.15,r+(m.b-.5)*.7)*sat(bk*1.7)*1.15+vec3(.30,.66,.90)*max(0.,dot(bv,vec2(-.45,-.85)))*bk*1.25; w*=1.-.55*max(0.,dot(bv,vec2(.45,.85)))*bk; }
    /* where he broke it: open water, a ragged white lip, rings running out */
    float hw=0.; vec3 hc=vec3(0.); for(int i=0;i<4;i++){ vec4 H=uH[i]; if(H.w<.01)continue; vec2 v=(p-H.xy)*vec2(1.,1.42); float r=length(v),e=r+(n.r-.5)*.50+(m.r-.5)*.34,a=H.w; float in1=sm(H.z,H.z-.10,e)*a; hw=max(hw,in1); float sw=tn(vec2(atan(v.y,v.x)*.48+r*.35-T*.10,r*.42-T*.24)).r; hc+=vec3(.86,.98,1.)*(exp(-sq((e-H.z)*6.5))*(.55+.75*m.b)*a+in1*sm(.52,.74,sw)*.55+sm(.985,1.,sin(r*7.5-T*8.5))*exp(-r*.9)*.35*a*(1.-in1)); }
    w=mix(w,vec3(.012,.085,.13)+w*.35,hw*.72); c.rgb=w+ic*(1.-hw)+hc;
    /* while it breaks the light of the deep comes up through the gaps; frozen over: rime */
    float fr=exp(-sq((uA.x*11.-f.b*9.-f.g*.9-.9)*.9))*(1.-uA.y); c.rgb+=vec3(.25,.72,1.)*fr*(.35+.7*exp(-d*5.)); float ri=uA.z*sm(.34,.70,m.r*.6+n.b*.5); c.rgb=mix(c.rgb,vec3(.46,.68,.88)*(.45+.75*m.b),ri*.62); c.a=1.;
    if(wl>.5){ vec3 k=mix(vec3(.60,.82,.96),vec3(.018,.085,.19),sm(.0,.75,wt+(m.b-.5)*.35)); k+=vec3(.5,.8,1.)*(1.-sm(.0,.07,tn(p*vec2(.9,.35)).g))*.25; c.rgb=k; } }
  /* the plate itself is the ground that was there: only its broken lip is white, frost creeps in over it */
  float lip=exp(-max(0.,d-g)*17.)*sm(.02,.22,O),fz=sm(1.25,.70,f.a*2.)*sm(.02,.3,uA.x*11.-f.b*9.)*(1.-uA.y),fa=sat(lip*(.45+.75*m.b)+fz*.34*sm(.40,.72,n.r*.5+m.r*.6)+.20*O*(f.g-.3)); vec4 k=vec4(mix(vec3(.50,.76,.98),vec3(.95,1.,1.),lip)*fa,fa); k.a=min(1.,k.a+.20*O*step(f.g,.42));
  o=mix(c,k,pl); }`;
  const FB = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform vec4 uW,uX; uniform sampler2D B; void main(){ vec2 u=(q-uW.xy)*uW.zw; o=texture(B,vec2(u.x*uX.x,(1.-u.y)*uX.y))*uX.z; }`;
  /* the walls: k.x along (far 0 .. near 1), k.y up the face (0 foot, 1 lip, 1..2 down its back), k.z 1 the right one */
  const VW = `#version 300 es
precision highp float; layout(location=0) in vec2 a; layout(location=1) in vec4 b; uniform vec4 uV; out vec4 k; out vec2 q; void main(){ k=b; q=a; gl_Position=vec4(a*uV.xy+uV.zw,0.,1.); }`;
  const FW = COM + `in vec4 k; in vec2 q; out vec4 o; uniform vec4 uA,uE; uniform float T; /* uA: how far risen, falling, frozen, strength; uE: the pet's place and how much room it is left */
vec3 fish(vec2 s,float r){ vec2 g=vec2(s.x*.42-T*(.32+.10*r)+r*3.1,s.y*.80+r*.37+.18*sin(s.x*1.1+T*1.3+r)),i=floor(g),f=(fract(g)-.5)*vec2(2.4,1.25); float h=h2(i+r*7.); if(h<.62)return vec3(0.); f.y+=.10*sin(f.x*6.-T*9.+h*30.)*sm(.2,-.5,f.x); float w=.17*sm(-.62,.05,f.x)*sm(.52,.10,f.x)+.13*sm(-.42,-.62,f.x)*sm(-.86,-.62,f.x); float b=sm(w,w*.35,abs(f.y))*step(.001,w),gl=exp(-dot(f,f)*7.); return (h<.80?vec3(1.,.78,.40):vec3(.72,.97,1.))*(b*1.25+gl*.24); }
void main(){ float back=step(1.0001,k.y),v=k.y; vec2 s=vec2(k.x*11.,v*8.); float sd=k.z*.47,tt=T*(1.-uA.z); float up=mix(.55,-1.9,uA.y);
  vec4 a=tn(vec2(s.x*.060+sd,s.y*.030-tt*.10*up)),a2=tn(vec2(s.x*.060+sd+.016,s.y*.030-tt*.10*up-.010)),b=tn(vec2(s.x*.21+sd*2.+a.r*.22,s.y*.060-tt*.30*up)),b2=tn(vec2(s.x*.21+sd*2.+a.r*.22+.022,s.y*.060-tt*.30*up-.014)),e=tn(vec2(s.x*.36-sd,s.y*.15-tt*.46*up+a.b*.2));
  float rl=(a.r-a2.r)*4.2+(b.r-b2.r)*2.6+(b.b-b2.b)*.5,cv=v<1.?v:1.,thin=pow(cv,2.6)*.62+.16*sm(.35,.75,a.r); float t=sat(.10+thin*.72+rl*.55+(b.r-.5)*.22+(k.z-.5)*.10-back*.16);
  vec3 c=t<.42?mix(vec3(.004,.040,.105),vec3(.012,.205,.375),t/.42):t<.74?mix(vec3(.012,.205,.375),vec3(.105,.58,.74),(t-.42)/.32):mix(vec3(.105,.58,.74),vec3(.62,.96,1.),(t-.74)/.26);
  c+=vec3(.75,.97,1.)*pow(sat(rl*1.15+.10),3.)*.85; if(back<.5&&uA.z<.5)c+=(fish(s,1.)*.95+fish(s*1.35+4.,2.)*.42)*sm(.06,.25,v)*sm(.97,.78,v);
  /* foam: lace drawn up the face, the lip, the foot, a mane down the back */
  float lace=sm(.030,.004,abs(b.r-.52)*.55+max(0.,.40-e.r)*.10)*sm(.22,.85,cv)*.55+sm(.60,.80,e.r*.6+b.b*.45)*sm(.45,1.,cv)*.75; float lip=sm(.80,.985,v+(b.r-.5)*.30+(e.b-.5)*.10)*(1.-back)+back*sm(1.34,1.02,v+(b.r-.5)*.35),ft=sm(.13,.01,v+(e.r-.5)*.14); float w=sat(lace+lip*(.55+.65*e.b)+ft*.95); vec3 fo=mix(vec3(.42,.66,.80),vec3(.96,1.,1.03),sat(e.b*.9+rl*.6+.22)); c=mix(c,fo,w);
  /* the same in ice */
  if(uA.z>.01){ vec4 z=tn(vec2(s.x*.090+sd,s.y*.055)),z2=tn(vec2(s.x*.20+sd,s.y*.11+.3)); float l1=1.-sm(.0,.05,z.g),l2=1.-sm(.0,.08,z2.g); vec3 ic=cold(sat(.10+z.a*.42+thin*.45+(z2.a-.5)*.24))+vec3(.75,.95,1.)*(l1*.85+l2*.28+lip*.55); c=mix(c,ic,uA.z); }
  float al=.95*sm(1.,.985,back>.5?0.:v+(b.r-.5)*.05)+back*.95; al*=back>.5?sm(2.,1.45,v+(a.r-.5)*.4):1.; al=mix(al,max(al*.82,w),.55)*sm(0.,.05,k.x)*sm(1.,.95,k.x)*uA.w*sm(-.01,.05,v+w*.05); float rp=length((q-uE.xy)*vec2(1.,.80))/max(1.,uE.z); al*=1.-uE.w*sm(1.,.45,rp); o=vec4(c,1.)*al; }`;

  /* ================= programs, textures ================= */
  let G = -1, PR = null, FT = null, VB = null, bad = 0, why = ''; const T = { t: null, fb: null, w: 0, h: 0, on: 0, sw: 0, sh: 0, bb: [0, 0, 1, 1] };
  const kit = () => { const gl = A.gl; return gl && !gl.isContextLost() ? gl : null; };
  function start() { G = A.gen; FT = VB = null; T.t = null; PR = { f: A._link(VQ, FF, 'levi floes'), s: A._link(VS, FS, 'levi sea'), b: A._link(VS, FB, 'levi body'), w: A._link(VW, FW, 'levi walls'), ok: false }; }
  function step(wait) { const gl = kit(); if (!gl || bad > 2) return true; if (!P.step(wait)) return false; if (!P.ready()) return true; if (!PR || G !== A.gen) { start(); if (!wait) { gl.flush(); return false; } } if (PR.ok) return true; if (PR.dead) return true; const L = [PR.f, PR.s, PR.b, PR.w], x = gl.getExtension('KHR_parallel_shader_compile');
    if (!wait && x && L.some(p => !gl.getProgramParameter(p.p, x.COMPLETION_STATUS_KHR))) { gl.flush(); return false; } for (const p of L) if (!A._fin(p)) { PR.dead = true; bad = 9; why = A.S.why; return true; }
    PR.L = new Map(L.map(p => [p, new Map()])); VB = { v: gl.createBuffer(), i: gl.createBuffer(), a: gl.createVertexArray(), e: gl.createVertexArray() }; gl.bindVertexArray(VB.a); gl.bindBuffer(gl.ARRAY_BUFFER, VB.v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, VB.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IX, gl.STATIC_DRAW); gl.bindVertexArray(null);
    FT = gl.createTexture(); const fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, FT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, FN, FN); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, FT, 0); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.viewport(0, 0, FN, FN); use(gl, PR.f); gl.uniform4f(at(PR.f, 'uP'), 2.35, -0.25, 0.1, -0.45); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindVertexArray(VB.e); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.activeTexture(gl.TEXTURE0); PR.ok = true; return true; }
  const ready = () => !!(PR && PR.ok && G === A.gen && kit());
  const at = (p, n) => { const m = PR.L.get(p); let u = m.get(n); if (u === undefined) m.set(n, u = kit().getUniformLocation(p.p, n)); return u; };
  function use(gl, p) { gl.useProgram(p.p); const tx = P.tex(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tx.n); if (at(p, 'N')) gl.uniform1i(at(p, 'N'), 5); if (FT && at(p, 'D')) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, FT); gl.uniform1i(at(p, 'D'), 7); } if (at(p, 'B')) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, T.t || tx.n); gl.uniform1i(at(p, 'B'), 6); } }
  /* the body's own texture, while Exodus lasts */
  function hold(n) { const gl = kit(); if (!gl || !ready()) return null; n = min(1536, max(512, Math.ceil(n / 64) * 64)); if (T.t && T.g === A.gen && T.w >= n) return T; letGo(); T.t = gl.createTexture(); T.fb = gl.createFramebuffer(); T.w = T.h = n; T.g = A.gen; T.on = 0; gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n, n); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, 0); gl.clearColor(0, 0, 0, 0); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); return T; }
  function letGo() { const gl = kit(); if (gl && T.t && T.g === A.gen) { gl.deleteTexture(T.t); gl.deleteFramebuffer(T.fb); } T.t = T.fb = null; T.on = T.w = T.h = 0; }
  function drop() { letGo(); const gl = kit(); if (gl && PR && G === A.gen) { for (const p of [PR.f, PR.s, PR.b, PR.w]) { gl.deleteProgram(p.p); gl.deleteShader(p.a); gl.deleteShader(p.b); } if (FT) gl.deleteTexture(FT); if (VB) { gl.deleteBuffer(VB.v); gl.deleteBuffer(VB.i); gl.deleteVertexArray(VB.a); gl.deleteVertexArray(VB.e); } } PR = FT = VB = null; G = -1; }
  const bytes = () => (FT && G === A.gen ? FN * FN * 4 : 0) + T.w * T.h * 4;
  const boxTex = (gl, p, a) => { const b = T.bb; gl.uniform4f(at(p, 'uW'), b[0], b[1], 1 / max(1, b[2] - b[0]), 1 / max(1, b[3] - b[1])); gl.uniform4f(at(p, 'uX'), T.sw / T.w, T.sh / T.h, T.on ? a : 0, 1); };

  /* ================= laid between the pen's quads ================= */
  /* S: { x, y the middle on the screen, T, f, open, close, ice, light, px, py (how far the camera is from the middle: the stars lie deeper), bulge [x, y, r, k], holes [[x, y, r, a] x 4], under 0..1, t } */
  function sea(S) { if (!ready() || !(S.open > 0)) return; const h = 5.0 * S.T, x0 = S.x - 5.9 * S.T, x1 = S.x + 5.9 * S.T, y0 = S.y - 4.9 * S.T, y1 = S.y + 4.3 * S.T; const f = (gl, V) => { const p = PR.s; use(gl, p); gl.uniform4f(at(p, 'uV'), V[0], V[1], V[2], V[3]); gl.uniform4f(at(p, 'uR'), x0, y0, x1, y1); gl.uniform4f(at(p, 'uO'), S.x, S.y, 1 / S.T, S.f); gl.uniform4f(at(p, 'uA'), S.open, S.close, S.ice, 0); gl.uniform4f(at(p, 'uB'), S.bulge[0] * S.f, S.bulge[1], S.bulge[2], S.bulge[3]); gl.uniform4f(at(p, 'uC'), S.px * S.f, S.py, S.light, 0); for (let i = 0; i < 4; i++) { const q = S.holes[i]; HO[i * 4] = q ? q[0] * S.f : 0; HO[i * 4 + 1] = q ? q[1] : 0; HO[i * 4 + 2] = q ? q[2] : 0; HO[i * 4 + 3] = q ? q[3] : 0; } gl.uniform4fv(at(p, 'uH[0]') || at(p, 'uH'), HO); boxTex(gl, p, S.under); gl.uniform1f(at(p, 'T'), S.t % 200); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(VB.e); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); }; f.area = (a, b, c, d) => max(0, min(x1, c) - max(x0, a)) * max(0, min(y1, d) - max(y0, b)); P.call(x0, y0, x1, y1, f); }
  const HO = new Float32Array(16);
  function body(a) { if (!ready() || !T.on || !(a > 0.01)) return; const b = T.bb, f = (gl, V) => { const p = PR.b; use(gl, p); gl.uniform4f(at(p, 'uV'), V[0], V[1], V[2], V[3]); gl.uniform4f(at(p, 'uR'), b[0], b[1], b[2], b[3]); boxTex(gl, p, a); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(VB.e); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); }; f.area = (x, y, c, d) => max(0, min(b[2], c) - max(b[0], x)) * max(0, min(b[3], d) - max(b[1], y)); P.call(b[0], b[1], b[2], b[3], f); }
  /* the walls' net: NU places along, the back's rows first (it is behind), then the face from its foot up; from far to near */
  const NU = 26, VF = 15, VK = 5, ROW = VF + VK, IX = (() => { const L = []; for (let s = 0; s < 2; s++) { const o = s * NU * ROW, q = (u, a) => { const i = o + u * ROW + a, j = i + ROW; L.push(i, j, j + 1, i, j + 1, i + 1); }; for (let u = 0; u < NU - 1; u++) { for (let r = VF; r < ROW - 1; r++) q(u, r); for (let r = 0; r < VF - 1; r++) q(u, r); } } return new Uint16Array(L); })(), VD = new Float32Array(2 * NU * ROW * 6), PW = [0, 0, 0];
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), ss = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  /* a place on a wall: s -1 left, 1 right; u far 0 .. near 1; v as above; W: { rise 0..1, fall -.2..1, h how high (tiles), t } -> [x, y on the map, z] */
  function wallAt(s, u, v, W, o) { const r = ss(u * 0.42, u * 0.42 + 0.58, W.rise), f = W.fall > 0 ? cl(W.fall * 1.25 - 0.25 * u) : W.fall, bx = (W.x0 || 2.55) + 1.25 * ss(0, 0.60, u) + 0.35 * u + 0.12 * sin(u * 8 + W.t * 1.5 + s), H = W.h * (1 - 0.16 * u) * r * (1 + 0.05 * sin(u * 9 + W.t * 2.2 + s * 2) + 0.03 * sin(u * 23 - W.t * 3)); let x, z;
    if (v <= 1) { x = 1.42 * sin(v * 2.15) - 1.40 * Math.pow(v, 4.5) * (0.6 + 0.4 * r); z = H * (v - 0.07 * Math.pow(v, 9)); } else { const w = v - 1; x = -0.21 + 1.0 * w + 2.6 * w * w; z = H * (0.93 + 0.16 * sin(PI * min(1, w * 1.7)) - 0.95 * w * w); }
    const k = Math.pow(min(1, v), 1.45) * f; o[0] = s * (bx + x * r - k * (bx + 0.35)); o[1] = -4.7 + 11.6 * u; o[2] = max(0, z * (1 - 0.30 * max(0, k))); return o; }
  /* W: also { x, y, T (the middle on the screen), ice 0..1, a, pet [x, y, r, k] } */
  function walls(W) { if (!ready() || !(W.rise > 0.01) || !(W.a > 0.01)) return; const T1 = W.T; let i = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let s = 0; s < 2; s++) for (let u = 0; u < NU; u++) for (let r = 0; r < ROW; r++) { const v = r < VF ? r / (VF - 1) : 1 + (r - VF + (r === VF ? 0.002 : 0)) / (VK - 1); wallAt(s ? 1 : -1, u / (NU - 1), v, W, PW); const X = W.x + PW[0] * T1, Y = W.y + PW[1] * T1 - PW[2] * 0.815 * T1; VD[i++] = X; VD[i++] = Y; VD[i++] = u / (NU - 1); VD[i++] = v; VD[i++] = s; VD[i++] = 0; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    const n = IX.length, f = (gl, V) => { const p = PR.w; use(gl, p); gl.uniform4f(at(p, 'uV'), V[0], V[1], V[2], V[3]); gl.uniform4f(at(p, 'uA'), W.rise, max(0, W.fall), W.ice || 0, W.a); const e = W.pet || [0, 0, 1, 0]; gl.uniform4f(at(p, 'uE'), e[0], e[1], e[2], e[3]); gl.uniform1f(at(p, 'T'), W.t % 200); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(VB.a); gl.bindBuffer(gl.ARRAY_BUFFER, VB.v); gl.bufferData(gl.ARRAY_BUFFER, VD, gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); };
    f.area = (a, b, c, d) => { let t = 0; for (let j = 0; j < n; j += 3) { const p = IX[j] * 6, q = IX[j + 1] * 6, r = IX[j + 2] * 6, mx = (VD[p] + VD[q] + VD[r]) / 3, my = (VD[p + 1] + VD[q + 1] + VD[r + 1]) / 3; if (mx < a || mx > c || my < b || my > d) continue; t += abs((VD[q] - VD[p]) * (VD[r + 1] - VD[p + 1]) - (VD[r] - VD[p]) * (VD[q + 1] - VD[p + 1])) / 2; } return t; }; P.call(x0, y0, x1, y1, f); }

  /* ================= the frozen breakers: a wave thrown up and over, cut in ice (its foot at 0, falling to the right) ================= */
  const I = LEVI_ICEHD, V3 = A.V3;
  function wave(B, v) { const R = A.rnd(300 + v * 17), H = [3.1, 2.7, 3.3][v], n = 11, m = 6, J = (s, k) => (R() - 0.5) * s * (k == null ? 1 : k), SP = [];
    /* the spine from the foot up the back, over the top and down the lip; thickness and half width along it */
    for (let i = 0; i <= n; i++) { const u = i / n, g = u < 0.55 ? u / 0.55 : 1, w = max(0, (u - 0.50) / 0.50), a = PI * (1.02 - 1.28 * w), r = [0.80, 0.70, 0.90][v]; const x = u < 0.5 ? -0.55 - 0.30 * sin(PI * g * 0.9) : 0.02 + cos(a) * r * (1 - 0.25 * w) - 0.0, z = u < 0.5 ? (H - r) * (u / 0.5) : H - r + sin(a) * r * (1 - 0.18 * w); SP.push({ p: [x, 0, z], th: 0.42 * Math.pow(1 - u, 0.9) + 0.085, w: 0.95 - 0.25 * u + 0.18 * sin(u * 9 + v) }); }
    const ring = i => { const a = SP[max(0, i - 1)].p, b = SP[min(n, i + 1)].p, d = V3.nrm([b[0] - a[0], 0, b[2] - a[2]]), o = [-d[2], 0, d[0]] /* (outwards: the back) */, q = SP[i], out = []; for (let j = 0; j <= m; j++) { const y = (j / m - 0.5) * 2 * q.w * (1 + J(0.10)), bow = 1 - 0.55 * Math.pow(abs(j / m - 0.5) * 2, 2); for (const s of [1, -1]) out.push([j, s, [q.p[0] + o[0] * q.th * bow * s * (1 + J(0.5)) + J(0.10), y + J(0.12), max(-0.08, q.p[2] + o[2] * q.th * bow * s + J(0.13))]]); } return j => s => out[j * 2 + (s > 0 ? 0 : 1)][2]; };
    const RG = SP.map((_, i) => ring(i)), mid = c => { let b = SP[0].p, e = 9; for (const q of SP) { const d = V3.len(V3.sub(c, q.p)); if (d < e) { e = d; b = q.p; } } return [b[0], c[1] * 0.7, b[2]]; }, F = (P0, r) => I.face(B, P0, mid, H, r);
    for (let i = 0; i < n; i++) for (const s of [1, -1]) for (let j = 0; j < m; j++) { const a = RG[i](j)(s), b = RG[i](j + 1)(s), c = RG[i + 1](j + 1)(s), d = RG[i + 1](j)(s), r = () => 0.10 + 0.50 * R() + 0.36 * (i / n) + (s < 0 ? 0.05 : 0); if (R() < 0.62) { if (R() < 0.5) { F([a, b, c], r()); F([a, c, d], r()); } else { F([a, b, d], r()); F([b, c, d], r()); } } else F([a, b, c, d], r()); }
    for (let i = 0; i < n; i++) for (const j of [0, m]) F([RG[i](j)(1), RG[i + 1](j)(1), RG[i + 1](j)(-1), RG[i](j)(-1)], 0.2 + 0.6 * R());
    /* the claws of the lip: icicles let down from it and thrown forward, spray frozen as it left the crest */
    for (let i = 0; i < 13; i++) { const u = 0.70 + 0.30 * R(), k = min(n, Math.round(u * n)), q = SP[k], y = (R() - 0.5) * 1.75 * q.w; I.gem(B, [q.p[0] + 0.02, y, q.p[2]], [0.35 + 0.5 * R(), 0.25 * J(1), -1.0 + 0.7 * (1 - u)], 0.34 + 0.52 * R(), 0.075 + 0.045 * R(), { n: 4 + (i & 1), seed: 400 + v * 31 + i, tip: 0.18, sharp: 1, H }); }
    for (let i = 0; i < 11; i++) { const k = 5 + ((i * 5) % 5), q = SP[k], y = (R() - 0.5) * 1.7 * q.w, a = PI * (0.95 - 0.16 * (k - 5)); I.gem(B, [q.p[0], y, q.p[2] + 0.02], [cos(a) * 0.8 + 0.25, 0.3 * J(1), sin(a) + 0.15], 0.30 + 0.42 * R(), 0.085 + 0.05 * R(), { n: 4, seed: 500 + v * 13 + i, tip: 0.22, sharp: 1, H }); }
    /* the foot: blocks and blades it was torn up with */
    for (let i = 0; i < 12; i++) { const x = -1.35 + 2.0 * R(), y = -0.75 + 1.7 * R(); I.gem(B, [x, y, -0.06], [x * 0.5 + 0.2, y * 0.3, 1], 0.40 + 0.50 * R(), 0.16 + 0.07 * R(), { n: 4 + (i & 1), seed: 600 + v * 7 + i, tip: 0.34, sharp: i & 1, H }); } }
  const MESH = [0, 1, 2].map(v => { let g = null; return q => g || (g = (() => { const B = A.builder(q); wave(B, v); return B.done(); })()); });
  const breaker = v => A.bake('levifx:breaker' + v, (q, ph) => [{ g: MESH[v](q), f: [0.7] }], { light: I.LIGHT, shadow: 0, ink: 0.40, inkFire: 1, pitch: I.PITCH, q: 1, pri: 2, stay: 1, h: 3, px: 104, frames: 2 });
  const list = () => [0, 1, 2].map(i => () => breaker(i));
  return { step, ready, drop, hold, letGo, bytes, sea, body, walls, wallAt, breaker, list, tex: T, get why() { return why; }, get bad() { return bad; } };
})();
if (typeof window !== 'undefined') window.LEVI_SEA = LEVI_SEA;
