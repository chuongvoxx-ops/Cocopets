// Ink smoke for the Assassin (31y9): millions of motes carried through a turbulent, divergence-free wind (curl noise, four sizes), thrown out low over the floor and slowed by the air; the moon's light is marched through them.
// gcc -O3 -march=native -ffast-math -fopenmp smoke.c -o smoke -lm;  ./smoke burst|plume seed out.f R RH frames
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
typedef float f; static inline f cl(f v,f a,f b){return v<a?a:v>b?b:v;}
#define Q 64
static f CN[4][3][Q*Q*Q], SN[Q*Q*Q];
static unsigned rs(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return *s;} static f rf(unsigned*s){return (rs(s)&0xffffff)/16777216.f;}
static f h1(int n){unsigned x=(unsigned)n*374761393u+668265263u;x=(x^(x>>13))*1274126177u;return ((x^(x>>16))&0xffffff)/16777216.f;}
static f tv(int s,f x,f y,f z,int p){int i=floorf(x),j=floorf(y),k=floorf(z);x-=i;y-=j;z-=k;x=x*x*x*(x*(x*6-15)+10);y=y*y*y*(y*(y*6-15)+10);z=z*z*z*(z*(z*6-15)+10);f r=0;for(int a=0;a<8;a++){f w=((a&1)?x:1-x)*((a&2)?y:1-y)*((a&4)?z:1-z);int X=(i+(a&1))%p,Y=(j+((a>>1)&1))%p,Z=(k+(a>>2))%p;r+=w*h1(X*73856093^Y*19349663^Z*83492791^s*2654435);}return r;}
static f tn(const f*q,f x,f y,f z){x-=floorf(x);y-=floorf(y);z-=floorf(z);x*=Q;y*=Q;z*=Q;int i=x,j=y,k=z;x-=i;y-=j;z-=k;i&=63;j&=63;k&=63;int a=(i+1)&63,b=(j+1)&63,c=(k+1)&63;
#define G(X,Y,Z) q[((Z)*Q+(Y))*Q+(X)]
 return ((G(i,j,k)*(1-x)+G(a,j,k)*x)*(1-y)+(G(i,b,k)*(1-x)+G(a,b,k)*x)*y)*(1-z)+((G(i,j,c)*(1-x)+G(a,j,c)*x)*(1-y)+(G(i,b,c)*(1-x)+G(a,b,c)*x)*y)*z;}
static void mk(int seed){static f A[3][Q*Q*Q];for(int o=0;o<4;o++){for(int e=0;e<3;e++)for(int z=0;z<Q;z++)for(int y=0;y<Q;y++)for(int x=0;x<Q;x++){f v=0,am=1;for(int p=4;p<=16;p*=2){v+=am*tv(seed*7+e*31+p+o*577,(f)x*p/Q,(f)y*p/Q,(f)z*p/Q,p);am*=.45f;}A[e][(z*Q+y)*Q+x]=v;}
 double m=0;for(int z=0;z<Q;z++)for(int y=0;y<Q;y++)for(int x=0;x<Q;x++){
#define B(e,X,Y,Z) A[e][((((Z)+Q)&63)*Q+(((Y)+Q)&63))*Q+(((X)+Q)&63)]
 int q=(z*Q+y)*Q+x;f a=B(2,x,y+1,z)-B(2,x,y-1,z)-B(1,x,y,z+1)+B(1,x,y,z-1),b=B(0,x,y,z+1)-B(0,x,y,z-1)-B(2,x+1,y,z)+B(2,x-1,y,z),c=B(1,x+1,y,z)-B(1,x-1,y,z)-B(0,x,y+1,z)+B(0,x,y-1,z);CN[o][0][q]=a;CN[o][1][q]=b;CN[o][2][q]=c;m+=a*a+b*b+c*c;}
 f k=1/sqrt(m/(Q*Q*Q));for(int e=0;e<3;e++)for(int q=0;q<Q*Q*Q;q++)CN[o][e][q]*=k;}
 for(int z=0;z<Q;z++)for(int y=0;y<Q;y++)for(int x=0;x<Q;x++){f v=0,am=.5,S=0;for(int p=4;p<=16;p*=2){v+=am*tv(seed*13+p,(f)x*p/Q,(f)y*p/Q,(f)z*p/Q,p);S+=am;am*=.5f;}SN[(z*Q+y)*Q+x]=v/S;}}
#define M 112
static f D[M*M*M],TL[M*M*M],TV[M*M*M],tt[M*M*M];
int main(int c,char**v){int plume=!strcmp(v[1],"plume"),seed=atoi(v[2]),R=atoi(v[4]),RH=atoi(v[5]),FR=atoi(v[6]);long N=getenv("N")?atol(getenv("N")):5000000;f AMP=getenv("AMP")?atof(getenv("AMP")):1;mk(seed);f*P=malloc(N*3*4),*V=malloc(N*3*4),*B0=malloc(N*4),*W=malloc(N*4);
 f LIFE=.62f; /* a plume mote's life; its film loops over it */
#pragma omp parallel for
 for(long i=0;i<N;i++){unsigned s=(unsigned)i*2654435761u+seed*977+1;for(int k=0;k<4;k++)rs(&s);
  if(plume){f a=rf(&s)*6.2832f,r=.060f*sqrtf(rf(&s));P[i*3]=cosf(a)*r;P[i*3+1]=sinf(a)*r;P[i*3+2]=rf(&s)*.02f;f k=.75f+.5f*rf(&s);V[i*3]=0;V[i*3+1]=0;V[i*3+2]=1.9f*k*(1.15f-5.f*r);B0[i]=(rf(&s)-1.f)*1.1f;{f n=tn(SN,cosf(a)*.35f+.5f,sinf(a)*.35f+.5f,B0[i]/1.1f*1.0f),n2=tn(SN,cosf(a)*.9f+.5f,sinf(a)*.9f+.5f,B0[i]/1.1f*3.0f);W[i]=powf(cl((n*.55f+n2*.45f-.36f)*4.f,.02f,1.6f),1.6f);}V[i*3+2]*=.62f+.5f*cl(W[i],0,1);}
  else{f z=powf(rf(&s),2.1f)*.80f,a=rf(&s)*6.2832f,q=sqrtf(1-z*z),x=cosf(a)*q,y=sinf(a)*q;f lb=tn(SN,x*.55f+.3f,y*.55f+.1f,z*.55f+seed*.17f),l2=tn(SN,x*1.7f,y*1.7f+.4f,z*1.7f);f j=cl((lb*.65f+l2*.35f-.30f)*3.2f,.12f,1.5f);f sh=.22f+.78f*powf(rf(&s),.38f);f sp=3.05f*(.25f+.75f*j)*(.30f+.70f*sh);P[i*3]=x*.035f;P[i*3+1]=y*.035f;P[i*3+2]=.02f+z*.035f;V[i*3]=x*sp;V[i*3+1]=y*sp;V[i*3+2]=z*sp*.72f+.10f;B0[i]=rf(&s)*rf(&s)*.10f;W[i]=.5f+rf(&s);}}
 FILE*o=fopen(v[3],"wb");f*im=malloc(R*RH*3*4),*im2=malloc(R*RH*3*4);f dt=1.f/90,time=0;f el=40*M_PI/180,ce=cosf(el),se=sinf(el);f WD=plume?.42f:1.42f /* the width shown */,VC=plume?0:0;
 f*P0=0,*V0=0;if(plume){P0=malloc(N*3*4);memcpy(P0,P,N*3*4);V0=malloc(N*3*4);memcpy(V0,V,N*3*4);}
 int pre=plume?100:0;for(int k=-pre;k<FR*3+3;k++){time+=dt;
#pragma omp parallel for schedule(static)
  for(long i=0;i<N;i++){f age=time-B0[i];if(plume){f T=age+0.f;f ph=T/1.1f;if(T<0)continue;if(T-dt<0||(age>1.1f)){if(age>1.1f){B0[i]+=1.1f;P[i*3]=P0[i*3];P[i*3+1]=P0[i*3+1];P[i*3+2]=P0[i*3+2];V[i*3]=V0[i*3];V[i*3+1]=V0[i*3+1];V[i*3+2]=V0[i*3+2];age=time-B0[i];}}}else if(age<0)continue;
   f*p=P+i*3,*u=V+i*3;f x=p[0],y=p[1],z=p[2];f gr=plume?1.2f:1;f a1=plume?cl(age*5.f,0,1):cl(age*4.f,0,1)*(.55f+.45f*expf(-time*1.2f));f X[3]={0,0,0};static const f fr[4]={.42f,.95f,2.1f,4.4f},am[4]={.27f,.30f,.24f,.15f};for(int q=0;q<4;q++){f F=fr[q]*(plume?2.0f:1.f),A=am[q]*AMP*(plume?1.15f:1.f)*(q==0?cl(age*2.4f,0,1):1);f dx=x*F+.13f*q,dy=y*F+time*.10f*(q+1),dz=z*F-time*(plume?.55f:.16f)*(q+1)*.6f;for(int e=0;e<3;e++)X[e]+=A*tn(CN[q][e],dx,dy,dz);}
   f dr=expf(-dt*(plume?1.0f:6.4f));u[0]*=dr;u[1]*=dr;u[2]*=dr;if(!plume)u[2]+=dt*.22f*expf(-time*1.5f);p[0]+=dt*(u[0]+a1*X[0]);p[1]+=dt*(u[1]+a1*X[1]);p[2]+=dt*(u[2]+a1*X[2]*(plume?1:.75f));if(p[2]<.004f)p[2]=.004f+(.004f-p[2])*.2f;}
  if(k<0||k%3)continue;int fn=k/3;if(fn>=FR)break;
  /* the light */ memset(D,0,sizeof D);f ox=-WD*.5f,oz=0,cs=WD/M;if(plume){cs=1.35f/M;ox=-1.35f*.5f;}
#pragma omp parallel
  {f*d=calloc(M*M*M,4);
#pragma omp for
   for(long i=0;i<N;i++){if(time<B0[i])continue;f x=(P[i*3]-ox)/cs,y=(P[i*3+1]-ox)/cs,z=P[i*3+2]/cs;int a=x,b=y,e=z;if(a<0||b<0||e<0||a>=M||b>=M||e>=M)continue;d[((long)e*M+b)*M+a]+=W[i];}
#pragma omp critical
   for(int q=0;q<M*M*M;q++)D[q]+=d[q];free(d);}
  /* thin it a touch, so a mote does not shade itself */ for(int ax=0;ax<3;ax++){int st=ax==0?1:ax==1?M:M*M;for(int z=0;z<M;z++)for(int y=0;y<M;y++)for(int x=0;x<M;x++){int q=(z*M+y)*M+x,co=ax==0?x:ax==1?y:z;tt[q]=(D[q]*2+(co>0?D[q-st]:0)+(co<M-1?D[q+st]:0))*.25f;}memcpy(D,tt,sizeof D);}
  f un=5.2e6f/N*(plume?.42f:1.f)*(1/(cs*cs))*1.25e-6f*.62f; /* optical depth of a cell's motes across it */
  f lx=-.50f,ly=.42f,lz=.76f; /* the moon: from the left, above, a little before them */
#pragma omp parallel for
  for(int z=0;z<M;z++)for(int y=0;y<M;y++)for(int x=0;x<M;x++){int q=(z*M+y)*M+x;if(D[q]<=0){TL[q]=TV[q]=1;continue;}f a=0,b=0;for(int s=1;s<34;s++){f st=1.3f*s;int X=x+lx*st,Y=y+ly*st,Z=z+lz*st;if(X<0||Y<0||Z<0||X>=M||Y>=M||Z>=M)break;a+=D[(Z*M+Y)*M+X]*1.3f;}for(int s=1;s<40;s++){int X=x,Y=y+ce*s*1.2f,Z=z+se*s*1.2f;if(Y>=M||Z>=M)break;b+=D[(Z*M+Y)*M+X]*1.2f;}TL[q]=expf(-a*un*1.0f);TV[q]=expf(-b*un*.9f);}
  memset(im,0,R*RH*12);
#pragma omp parallel
  {f*m=calloc(R*RH*3,4);
#pragma omp for
   for(long i=0;i<N;i++){if(time<B0[i])continue;f*p=P+i*3;f x=(p[0]-ox)/cs,y=(p[1]-ox)/cs,z=p[2]/cs;int a=x,b=y,e=z;if(a<0||b<0||e<0||a>=M||b>=M||e>=M)continue;int q=((long)e*M+b)*M+a;f sx=(p[0]/WD+.5f)*R-.5f,sy=plume?RH-(p[2]*1.0f/(WD))*R*1.0f-6:RH*.60f-((p[2]*ce-p[1]*se)/WD)*R;int X=floorf(sx),Y=floorf(sy);if(X<0||Y<0||X>=R-1||Y>=RH-1)continue;sx-=X;sy-=Y;f w=W[i];if(plume){f age=time-B0[i];w*=cl(age*8,0,1)*cl((1.1f-age)*1.9f,0,1);}f vw=w*(.12f+.88f*TV[q]),l=vw*TL[q];for(int k2=0;k2<4;k2++){f g=((k2&1)?sx:1-sx)*((k2>>1)?sy:1-sy);long t=((Y+(k2>>1))*(long)R+X+(k2&1))*3;m[t]+=w*g;m[t+1]+=vw*g;m[t+2]+=l*g;}}
#pragma omp critical
   for(long q=0;q<(long)R*RH*3;q++)im[q]+=m[q];free(m);}
  f px=(WD/R)*(WD/R);f uk=un*cs*cs/px*.9f*(plume?1:.75f*expf(-time*1.5f)+.10f);for(long q=0;q<(long)R*RH;q++){f d=im[q*3],w=im[q*3+1],l=im[q*3+2];im2[q*3]=1-expf(-d*uk);im2[q*3+1]=w>0?l/w:0;im2[q*3+2]=d*uk;}fwrite(im2,4,R*RH*3,o);fflush(o);f mx=0,s=0;for(long q=0;q<(long)R*RH;q++){s+=im2[q*3];if(im2[q*3+2]>mx)mx=im2[q*3+2];}fprintf(stderr,"%d a%.3f d%.1f\n",fn,s/(R*RH),mx);}
 fclose(o);return 0;}
