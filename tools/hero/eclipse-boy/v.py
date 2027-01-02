from lib import *
V,T,FV,FT=tripo();G=game(V);m=rmi(G,FV);tc=texcol(T,FT);c=(G.max(0)+G.min(0))/2;h=(G[:,2].max()-G[:,2].min())*1.06;print(G.min(0).round(3),G.max(0).round(3))
L=[grid(shot(m,None,tc,np.radians(y),0,c=c,h=h,W=900,H=950),np.radians(y),c,h,.1) for y in(0,90,180,270)]
o=Image.new('RGB',(1800,1900));[o.paste(i,(k%2*900,k//2*950)) for k,i in enumerate(L)];o.save('/tmp/w-boy5/v0.png')
