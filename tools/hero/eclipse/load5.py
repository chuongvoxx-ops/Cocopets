import numpy as np
V=[];T=[];FV=[];FT=[]
for l in open('/mnt/user-data/uploads/tripo_convert_617b135c-5e28-4c19-b34e-4aaad46b9ec9.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('vt '): T.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('f '):
        q=[p.split('/') for p in l.split()[1:]]
        for i in range(1,len(q)-1): FV.append([int(q[k][0])-1 for k in (0,i,i+1)]);FT.append([int(q[k][1])-1 for k in (0,i,i+1)])
V=np.array(V,np.float32);T=np.array(T,np.float32);FV=np.array(FV,np.int32);FT=np.array(FT,np.int32)
print(V.shape,T.shape,FV.shape,V.min(0),V.max(0));np.savez('/tmp/w-raven5/m.npz',V=V,T=T,FV=FV,FT=FT)
