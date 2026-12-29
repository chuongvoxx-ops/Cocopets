#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef float f;static int NX,NY,NZ;static long N;static inline f cl(f v,f a,f b){return v<a?a:v>b?b:v;}static f ss(f a,f b,f v){v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v);}
static f smp(const f*q,f x,f y,f z){if(x<0||y<0||z<0||x>=NX-1||y>=NY-1||z>=NZ-1)return 0;int i=x,j=y,k=z;x-=i;y-=j;z-=k;long o=((long)k*NY+j)*NX+i,Y=NX,Z=(long)NX*NY;return ((q[o]*(1-x)+q[o+1]*x)*(1-y)+(q[o+Y]*(1-x)+q[o+Y+1]*x)*y)*(1-z)+((q[o+Z]*(1-x)+q[o+Z+1]*x)*(1-y)+(q[o+Z+Y]*(1-x)+q[o+Z+Y+1]*x)*y)*z;}
static void heat(f T,f*c){/* what the eye sees of soot this hot: deep red, orange, gold, white */ static const f K[7][4]={{.0,0,0,0},{.12,.05,.003,.0},{.28,.62,.055,.002},{.46,1.7,.30,.012},{.66,3.2,.95,.06},{.92,5.0,2.5,.40},{1.4,8,6.2,2.9}};int i=0;while(i<5&&T>K[i+1][0])i++;f k=cl((T-K[i][0])/(K[i+1][0]-K[i][0]),0,1);for(int j=0;j<3;j++)c[j]=K[i][j+1]+(K[i+1][j+1]-K[i][j+1])*k;}
static void blur(f*a,f*t,int r){for(int ax=0;ax<3;ax++){long st=ax==0?1:ax==1?NX:(long)NX*NY;int n=ax==0?NX:ax==1?NY:NZ;
#pragma omp parallel for
 for(long L=0;L<N/n;L++){long o;if(ax==0)o=L*NX;else if(ax==1)o=(L/NX)*(long)NX*NY+L%NX;else o=L;f s=0;for(int i=-r;i<=r;i++)if(i>=0&&i<n)s+=a[o+i*st];for(int i=0;i<n;i++){t[o+i*st]=s/(2*r+1);if(i-r>=0)s-=a[o+(i-r)*st];if(i+r+1<n)s+=a[o+(i+r+1)*st];}}memcpy(a,t,N*sizeof(f));}}
int main(int c,char**v){f TOP=getenv("TOP")?atof(getenv("TOP")):.08f;FILE*i=fopen(v[1],"rb");int hd[4];fread(hd,4,4,i);NX=hd[0];NY=hd[1];NZ=hd[2];N=(long)NX*NY*NZ;int R=atoi(v[2]),RH=c>7?atoi(v[7]):R;f el=atof(v[3])*M_PI/180,W=atof(v[4])/* width shown, in L */,VC=atof(v[5]);unsigned char*b=malloc(N*3);f*T=malloc(N*4),*S=malloc(N*4),*G=malloc(N*4),*H=malloc(N*4),*t=malloc(N*4);FILE*o=fopen(v[6],"wb");f*im=malloc(R*RH*4*sizeof(f));
 f sg=90.f/1.f;/* extinction per L */
 for(int k=0;k<hd[3];k++){if(fread(b,3,N,i)!=N)break;
#pragma omp parallel for
  for(long q=0;q<N;q++){{f ex=(f)(q%NX)/NX,ey=(f)((q/NX)%NY)/NY,ez=(f)(q/((long)NX*NY))/NZ;f m=ss(.0f,.13f,ex)*ss(.0f,.13f,1-ex)*ss(0,.10f,ey)*ss(0,.10f,1-ey)*ss(0,TOP,1-ez);T[q]=b[q*3]/150.f*(.35f+.65f*m)*(m>0);S[q]=b[q*3+1]/100.f*m;}f e=cl(T[q]-.25f,0,2);G[q]=e*e;}
  blur(G,t,NX/22);blur(G,t,NX/14);
  /* light from above, a little from the left */
  memset(H,0,N*4);
#pragma omp parallel for
  for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){f a=0;for(int z=NZ-1;z>=0;z--){long q=((long)z*NY+y)*NX+x;a+=S[q]/NX*sg*.55f;H[q]=expf(-a);}}
  blur(H,t,1);
#pragma omp parallel for schedule(dynamic,4)
  for(int py=0;py<RH;py++)for(int px=0;px<R;px++){f u=((px+.5f)/R-.5f)*W*NX,w=(VC*NX-((py+.5f)-RH*.5f)/R*W*NX);/* screen up */
   f ce=cosf(el),se=sinf(el);f x=NX*.5f+u,by=NY*.5f+w*se,bz=w*ce;f dy=ce,dz=-se;/* start far toward the camera */f ds=.75f;f A=1,C[3]={0,0,0};
   for(f s=-NX*1.1f;s<NX*1.1f;s+=ds){f y=by+dy*s,z=bz+dz*s;if(z<0)break;if(z>=NZ-1||y<0||y>=NY-1)continue;f d=smp(S,x,y,z),h=smp(T,x,y,z);if(d<.004f&&h<.06f)continue;
    f ed=cl(d*1.0f,0,3);ed*=ss(.02f,.20f,d);f ex=(ed*sg+cl(h-.25f,0,1)*26.f)*ds/NX,a=1-expf(-ex);f e[3];heat(h,e);f gl=smp(G,x,y,z),sh=smp(H,x,y,z);f alb[3]={.30f,.265f,.245f};f L[3]={.055f+.40f*sh+gl*4.2f,.058f+.39f*sh+gl*.95f,.07f+.40f*sh+gl*.10f};
    f em=ds/NX*30.f*ss(.08f,.4f,h);for(int j=0;j<3;j++)C[j]+=A*(a*alb[j]*L[j]+e[j]*em*.62f);A*=1-a;if(A<.01f)break;}
   f*p=im+(py*R+px)*4;p[0]=C[0];p[1]=C[1];p[2]=C[2];p[3]=1-A;}
  fwrite(im,16,R*RH,o);}
 fclose(o);}
