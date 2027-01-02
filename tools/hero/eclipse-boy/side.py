import numpy as np,cv2,sys
import lid
lo=np.load('/tmp/w-boy5/low.npz');b=np.load('/tmp/w-boy5/bake0.npz');nm=[str(x) for x in lo['names']];k=(b['lab']==nm.index('head'));p=np.nan_to_num(b['p'][k].astype(float));c=b['c'][k]/255.;q=(np.abs(p[:,1])<.2)&(p[:,2]>1.2)&(p[:,2]<1.45);p,c=p[q],c[q]
m=getattr(lid,sys.argv[1])(p,c);A=[]
for s in(1,-1):
    q=(p[:,1]*s>.085)&(p[:,2]>1.25)&(p[:,2]<1.41)&(p[:,0]>-.02)&(p[:,0]<.13);P,Cc,M=p[q],c[q],m[q];o=np.argsort(P[:,1]*s);im=np.zeros((800,750,3),np.uint8);im2=im.copy();U=((P[:,0]+.02)*5000).astype(int);V=((1.41-P[:,2])*5000).astype(int)
    for dx in(0,1,2):
        for dy in(0,1,2):im[(V[o]+dy).clip(0,799),(U[o]+dx).clip(0,749)]=(Cc[o]*255).astype(np.uint8);im2[(V[o]+dy).clip(0,799),(U[o]+dx).clip(0,749)]=((Cc*(1-.65*M[:,None])+np.array([0,.65,0])*M[:,None])[o]*255).clip(0,255).astype(np.uint8)
    for a in(im,im2):
        for g in range(0,750,50):cv2.putText(a,'%.2f'%(g/5000-.02),(g,12),0,.35,(0,255,255),1);cv2.line(a,(g,14),(g,20),(0,255,255),1)
        for g in range(0,800,50):cv2.putText(a,'%.2f'%(1.41-g/5000),(0,g+4),0,.35,(0,255,255),1)
    A.append(np.hstack([im,im2])[...,::-1])
cv2.imwrite('/tmp/w-boy5/side.png',np.hstack(A))
