from look import *
P,F,C,l,uv,nm=load();col=mkcol(F,C,uv);M=rmi(P,F);c=(0,0,.9)
V=[(0,0,c,1.84),(90,0,c,1.84),(180,0,c,1.84),(-45,0,c,1.84),(0,0,(0,.2,1.0),.45),(60,10,(0,.2,1.0),.45),(180,0,(0,.1,1.05),.45),(0,35,(0,0,1.15),.55)]
ims=[]
for y,p,c,h in V:i=shot(M,None,col,np.radians(y),np.radians(p),c=c,h=h,W=480,H=560);ims.append(grid(i,np.radians(y),c,h,.1 if h>1 else .05) if p==0 else i)
o=Image.new('RGB',(1920,1120));[o.paste(i,(k%4*480,k//4*560)) for k,i in enumerate(ims)];o.save('/tmp/w-raven5/look.jpg',quality=90)
