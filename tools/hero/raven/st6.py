import numpy as np
from PIL import Image
L=[]
for p in(0,1):
    d=np.load('/tmp/w-tripo/bake%d.npz'%p);a=np.full((2048,2048,3),30,np.uint8);a[d['yy'],d['xx']]=d['c'];b=np.full((2048,2048,3),0,np.uint8);b[d['yy'],d['xx']]=d['n'].astype(int)+128;L+=[a,b]
o=np.concatenate([np.concatenate(L[::2],1),np.concatenate(L[1::2],1)],0);Image.fromarray(o).resize((1800,1800),Image.LANCZOS).save('/tmp/w-tripo/sheets.jpg',quality=88)
