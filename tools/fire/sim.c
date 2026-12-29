// 3D fire: semi-lagrangian (MacCormack for T,S) + vorticity confinement + burning fuel that expands; red-black SOR pressure. z up.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
static int NX,NY,NZ; static long N;
#define I(x,y,z) ((long)(z)*NY*NX+(long)(y)*NX+(x))
typedef float f; static inline f cl(f v,f a,f b){return v<a?a:v>b?b:v;}
static f h1(int n){unsigned x=(unsigned)n*374761393u+668265263u;x=(x^(x>>13))*1274126177u;return ((x^(x>>16))&0xffffff)/16777216.f;}
static f vn(f x,f y,f z){int i=floorf(x),j=floorf(y),k=floorf(z);x-=i;y-=j;z-=k;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);f r=0;for(int a=0;a<8;a++){f w=((a&1)?x:1-x)*((a&2)?y:1-y)*((a&4)?z:1-z);r+=w*h1((i+(a&1))*73856093^(j+((a>>1)&1))*19349663^(k+(a>>2))*83492791);}return r;}
static f fbm(f x,f y,f z,int o){f a=.5,r=0,s=0;for(int i=0;i<o;i++){r+=a*vn(x,y,z);s+=a;a*=.5;x=x*2.03f+7;y=y*2.03f+3;z=z*2.03f+11;}return r/s;}
static f smp(const f*q,f x,f y,f z){x=cl(x,0.f,NX-1.001f);y=cl(y,0.f,NY-1.001f);z=cl(z,0.f,NZ-1.001f);int i=x,j=y,k=z;x-=i;y-=j;z-=k;long o=I(i,j,k);long X=1,Y=NX,Z=(long)NX*NY;return ((q[o]*(1-x)+q[o+X]*x)*(1-y)+(q[o+Y]*(1-x)+q[o+Y+X]*x)*y)*(1-z)+((q[o+Z]*(1-x)+q[o+Z+X]*x)*(1-y)+(q[o+Z+Y]*(1-x)+q[o+Z+Y+X]*x)*y)*z;}
static f *U,*V,*W,*T,*S,*F,*P,*D,*t1,*t2,*t3,*A1,*A2,*A3;
#define Q 64
static f CN[3][Q*Q*Q],SN[Q*Q*Q];static f tn(const f*q,f x,f y,f z){x-=floorf(x);y-=floorf(y);z-=floorf(z);x*=Q;y*=Q;z*=Q;int i=x,j=y,k=z;x-=i;y-=j;z-=k;i&=63;j&=63;k&=63;int a=(i+1)&63,b=(j+1)&63,c=(k+1)&63;
#define G(X,Y,Z) q[((Z)*Q+(Y))*Q+(X)]
 return ((G(i,j,k)*(1-x)+G(a,j,k)*x)*(1-y)+(G(i,b,k)*(1-x)+G(a,b,k)*x)*y)*(1-z)+((G(i,j,c)*(1-x)+G(a,j,c)*x)*(1-y)+(G(i,b,c)*(1-x)+G(a,b,c)*x)*y)*z;}
static f tv(int s,f x,f y,f z,int p){int i=floorf(x),j=floorf(y),k=floorf(z);x-=i;y-=j;z-=k;x=x*x*x*(x*(x*6-15)+10);y=y*y*y*(y*(y*6-15)+10);z=z*z*z*(z*(z*6-15)+10);f r=0;for(int a=0;a<8;a++){f w=((a&1)?x:1-x)*((a&2)?y:1-y)*((a&4)?z:1-z);int X=(i+(a&1))%p,Y=(j+((a>>1)&1))%p,Z=(k+(a>>2))%p;r+=w*h1(X*73856093^Y*19349663^Z*83492791^s*2654435);}return r;}
static void mk(int seed){static f A[3][Q*Q*Q];for(int e=0;e<3;e++)for(int z=0;z<Q;z++)for(int y=0;y<Q;y++)for(int x=0;x<Q;x++){f v=0,am=1;for(int p=4;p<=16;p*=2){v+=am*tv(seed*7+e*31+p,(f)x*p/Q,(f)y*p/Q,(f)z*p/Q,p);am*=.42f;}A[e][(z*Q+y)*Q+x]=v;}
 for(int z=0;z<Q;z++)for(int y=0;y<Q;y++)for(int x=0;x<Q;x++){
#define B(e,X,Y,Z) A[e][((((Z)+Q)&63)*Q+(((Y)+Q)&63))*Q+(((X)+Q)&63)]
 int o=(z*Q+y)*Q+x;CN[0][o]=(B(2,x,y+1,z)-B(2,x,y-1,z)-B(1,x,y,z+1)+B(1,x,y,z-1))*5;CN[1][o]=(B(0,x,y,z+1)-B(0,x,y,z-1)-B(2,x+1,y,z)+B(2,x-1,y,z))*5;CN[2][o]=(B(1,x+1,y,z)-B(1,x-1,y,z)-B(0,x,y+1,z)+B(0,x,y-1,z))*5;f v=0,am=.5,S2=0;for(int p=4;p<=32;p*=2){v+=am*tv(seed*13+p,(f)x*p/Q,(f)y*p/Q,(f)z*p/Q,p);S2+=am;am*=.55f;}SN[o]=v/S2;}}
static f ss2(f t){t=cl((t-.35f)/.7f,0,1);return t*t*(3-2*t);}static f*al(){return calloc(N,sizeof(f));}
static void adv(const f*q,f*o,f dt,int mac){
#pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){long i=I(x,y,z);f mx=x-.5f*dt*U[i],my=y-.5f*dt*V[i],mz=z-.5f*dt*W[i];f u=smp(U,mx,my,mz),v=smp(V,mx,my,mz),w=smp(W,mx,my,mz);f px=x-dt*u,py=y-dt*v,pz=z-dt*w;o[i]=smp(q,px,py,pz);
  if(mac){f b=smp(q,cl(px+dt*u,0,NX-1),cl(py+dt*v,0,NY-1),cl(pz+dt*w,0,NZ-1));/* bfecc-ish: correct by the round trip on q at the foot */f r=o[i]+.0f*(q[i]-b);
   /* sharpen: monotone cubic would be dear; limited anti-diffusion */px=cl(px,1,NX-2.01f);py=cl(py,1,NY-2.01f);pz=cl(pz,1,NZ-2.01f);int a=px,bb=py,c=pz;long k=I(a,bb,c);f lo=1e9,hi=-1e9;for(int e=0;e<8;e++){f g=q[k+(e&1)+((e>>1)&1)*(long)NX+(e>>2)*(long)NX*NY];if(g<lo)lo=g;if(g>hi)hi=g;}
   f lap=smp(q,px+1,py,pz)+smp(q,px-1,py,pz)+smp(q,px,py+1,pz)+smp(q,px,py-1,pz)+smp(q,px,py,pz+1)+smp(q,px,py,pz-1)-6*r;r-=.035f*lap;o[i]=cl(r,lo,hi);}}
}
static void project(const f*div,int it){
#pragma omp parallel for
 for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){long i=I(x,y,z);D[i]=.5f*(U[i+1]-U[i-1]+V[i+NX]-V[i-NX]+W[i+(long)NX*NY]-W[i-(long)NX*NY])-div[i];}
 long Z=(long)NX*NY;f om=1.85f;
 for(int k=0;k<it;k++)for(int c=0;c<2;c++){
#pragma omp parallel for
  for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++)for(int x=1+((y+z+c)&1);x<NX-1;x+=2){long i=I(x,y,z);f dn=z==1?P[i]:P[i-Z];f g=(P[i-1]+P[i+1]+P[i-NX]+P[i+NX]+dn+P[i+Z]-D[i])/6;P[i]+=om*(g-P[i]);}}
#pragma omp parallel for
 for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){long i=I(x,y,z);f dn=z==1?P[i]:P[i-Z];U[i]-=.5f*(P[i+1]-P[i-1]);V[i]-=.5f*(P[i+NX]-P[i-NX]);W[i]-=.5f*(P[i+Z]-dn);if(z==1&&W[i]<0)W[i]=0;}
}
int main(int c,char**v){int n=atoi(v[1]),fr=atoi(v[2]);int seed=atoi(v[3]);const char*out=v[4];f POW=c>5?atof(v[5]):1;int JET=getenv("JET")!=0,SK=getenv("SKIP")?atoi(getenv("SKIP")):0;NX=NY=n;NZ=JET?n*5/2:n*9/8;N=(long)NX*NY*NZ;
 U=al();V=al();W=al();T=al();S=al();F=al();P=al();D=al();t1=al();t2=al();t3=al();A1=al();A2=al();A3=al();f L=n; // lengths in cells; tuned in units of L
 mk(seed);f time=0,FD=1.f/30;int sub=3;f dt=FD/sub;FILE*o=fopen(out,"wb");int hd[4]={NX,NY,NZ,fr};fwrite(hd,4,4,o);unsigned char*b=malloc(N*3);
 for(int k=-SK;k<fr;k++){for(int s=0;s<sub;s++){time+=dt;
   f on=!JET&&time<.10f?1:0;
#pragma omp parallel for
   for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){long i=I(x,y,z);f X=(x-L*.5f)/L,Y=(y-L*.5f)/L,Zz=(z)/L;
     if(JET){f r=sqrtf(X*X+Y*Y),nn=tn(SN,X*3.5f,Y*3.5f,Zz*2.f-time*3.1f),R=.135f*(.72f+.65f*nn);if(Zz<.12f&&r<R){f q=cl((1-r/R)*2.5f,0,1);nn=cl((nn-.34f)*3.6f,0,1);T[i]=fmaxf(T[i],q*(.45f+.95f*nn));F[i]=fmaxf(F[i],q*(.30f+1.0f*nn));f k2=.5f*q;W[i]+=k2*(POW*L*(4.2f+3.4f*nn)-W[i]);}}
     if(on){f r=sqrtf(X*X+Y*Y+(Zz-.03f)*(Zz-.03f))+1e-5f,nx=X/r,ny=Y/r,nz=(Zz-.03f)/r;f lob=fbm(nx*3.0f+seed*3.1f+9,ny*3.0f+5,nz*3.0f+seed,3);f R=.125f+.13f*lob*(time/.10f+.4f);if(r<R){f q=1-r/R;q=cl(q*3,0,1);f nn=tn(SN,X*4.2f+time*2,Y*4.2f,Zz*4.2f);nn=cl((nn-.36f)*4.2f,0,1);T[i]=fmaxf(T[i],q*(.35f+1.0f*nn));F[i]=fmaxf(F[i],q*(.15f+1.35f*nn));S[i]=fmaxf(S[i],q*.55f*(1-nn));f sp=POW*(6.2f+5.2f*cl((lob-.30f)*2.4f,0,1))*L;f k2=q*.55f;U[i]+=k2*(nx*sp-U[i]);V[i]+=k2*(ny*sp-V[i]);W[i]+=k2*((fabsf(nz)*.80f+.16f)*sp*.74f-W[i]);}}
   }
   /* burn, cool, buoyancy, gas that swells */
#pragma omp parallel for
   for(long i=0;i<N;i++){if(T[i]<.004f&&S[i]<.004f&&F[i]<.004f&&fabsf(U[i])+fabsf(V[i])+fabsf(W[i])<.2f){t1[i]=0;continue;}f tq=JET?.55f:time;f fx=(f)(i%NX)/L-.5f,fy=(f)((i/NX)%NY)/L-.5f,fz=(f)(i/((long)NX*NY))/L,gr=.30f+1.1f*powf(tq,.55f);f cn=tn(SN,fx/gr*1.7f+.3f,fy/gr*1.7f,fz/gr*1.7f-time*.5f);cn=cl((cn-.36f)*4.f,0,1);{f am=cl((T[i]+S[i]*.8f)*2,0,1)*dt*L*(11.f*expf(-tq*1.8f)+2.2f);for(int o2=0;o2<2;o2++){f fr2=o2?4.6f:1.9f,a2=o2?.8f:1.f;f qx=fx*fr2+.17f*o2,qy=fy*fr2+time*.6f,qz=fz*fr2-time*1.1f;U[i]+=am*a2*tn(CN[0],qx,qy,qz);V[i]+=am*a2*tn(CN[1],qx,qy,qz);W[i]+=am*a2*tn(CN[2],qx,qy,qz);}}f burn=T[i]>.12f?fminf(F[i],dt*2.6f*(F[i]*.6f+.4f)):0;F[i]-=burn;T[i]+=burn*1.9f;S[i]+=burn*(JET?.62f:1.0f);t1[i]=burn/dt*.42f*1.0f;/*div*/f tt=T[i];T[i]=fmaxf(0,tt-dt*(.25f+2.5f*cn)*(1.0f*tt+.9f*tt*tt*tt+.14f));S[i]*=1-dt*(.35f+1.5f*ss2(JET?1.2f:time));W[i]+=dt*L*(3.6f*T[i]-.15f*S[i]);f dr=1-dt*(.7f+3.4f*expf(-time*3.5f));U[i]*=dr;V[i]*=dr;W[i]*=dr;if(T[i]>1.7f)T[i]=1.7f;}
   memcpy(A1,t1,N*sizeof(f));
   /* vorticity confinement + a little turbulence in what is hot */
#pragma omp parallel for
   for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){long i=I(x,y,z),Z=(long)NX*NY;f a=.5f*(W[i+NX]-W[i-NX]-V[i+Z]+V[i-Z]),bq=.5f*(U[i+Z]-U[i-Z]-W[i+1]+W[i-1]),g=.5f*(V[i+1]-V[i-1]-U[i+NX]+U[i-NX]);t1[i]=a;t2[i]=bq;t3[i]=g;D[i]=sqrtf(a*a+bq*bq+g*g);}
#pragma omp parallel for
   for(int z=2;z<NZ-2;z++)for(int y=2;y<NY-2;y++)for(int x=2;x<NX-2;x++){long i=I(x,y,z),Z=(long)NX*NY;f a=D[i+1]-D[i-1],bq=D[i+NX]-D[i-NX],g=D[i+Z]-D[i-Z],m=sqrtf(a*a+bq*bq+g*g)+1e-4f;a/=m;bq/=m;g/=m;f e=dt*9.5f*fminf(1,(S[i]+T[i])*2);U[i]+=e*(bq*t3[i]-g*t2[i]);V[i]+=e*(g*t1[i]-a*t3[i]);W[i]+=e*(a*t2[i]-bq*t1[i]);}
   memset(P,0,0);project(A1,70);
   adv(U,t1,dt,0);adv(V,t2,dt,0);adv(W,t3,dt,0);adv(T,D,dt,1);adv(S,A2,dt,1);adv(F,A3,dt,1);
   f*q;q=U;U=t1;t1=q;q=V;V=t2;t2=q;q=W;W=t3;t3=q;q=T;T=D;D=q;q=S;S=A2;A2=q;q=F;F=A3;A3=q;{long Z=(long)NX*NY;memset(T,0,Z*4);memset(F,0,Z*4);memset(S,0,Z*4);}
  }
  { long Z=(long)NX*NY; memset(T,0,Z*4);memset(F,0,Z*4);memset(S,0,Z*4);}
  if(k<0)continue;
  double mt=0,ms=0;
  for(long i=0;i<N;i++){b[i*3]=cl(T[i]*150,0,255);b[i*3+1]=cl(S[i]*100,0,255);b[i*3+2]=cl(F[i]*180,0,255);if(T[i]>mt)mt=T[i];if(S[i]>ms)ms=S[i];}
  fwrite(b,3,N,o);fflush(o);fprintf(stderr,"%d T%.2f S%.2f\n",k,mt,ms);}
 fclose(o);return 0;}
