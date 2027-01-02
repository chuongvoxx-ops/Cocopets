"""rank V, the boy: his halo, modelled new (in his model it is half a ring, cut off below, with a torn skin grown into his hair): a whole even ring of gold lips round a mauve band, twelve needle stars, gems at the quarters, thorns between, the same from the front and from behind.
points each have their own normal; `k` which swatch of the second sheet's corner (st7 paints them: SW)"""
import numpy as np
C0=np.array([-.345,0,1.475]);RR=.435
#     gold deep         gold              gold pale         mauve             groove            gem               gem pale          rose gold
SW=[([.56,.35,.17],1),([.85,.62,.32],1),([1.,.88,.62],1),([.60,.34,.56],0),([.20,.07,.22],0),([.88,.38,.80],2),([1.,.82,.98],2),([.78,.46,.36],1)]
def make():
    P=[];N=[];K=[];F=[];n=0
    def add(p,nn,k,f):
        nonlocal n
        P.append(np.array(p,float));N.append(np.array(nn,float));K.append(np.full(len(p),k) if np.isscalar(k) else np.array(k));F.append(np.array(f)+n);n+=len(p)
    rad=lambda a:np.stack([0*a,np.sin(a),np.cos(a)],-1)
    # the ring: its front's outline from the outer edge in (out from the circle, ahead), then the same behind; each face of the outline flat across, round along
    pr=[(.030,.000),(.0262,.0070),(.0185,.0085),(.0165,.0045),(.0050,.0045),(.0030,.0110),(-.0035,.0135),(-.0095,.0110),(-.0118,.0042),(-.0160,.0042),(-.0176,.0088),(-.0222,.0088),(-.0250,.0000)];kc=[0,1,7,3,7,2,1,0,4,0,2,1];M=80;a=np.arange(M+1)/M*2*np.pi;e=rad(a)
    for s in(1,-1):
        for (r0,x0),(r1,x1),k in zip(pr[:-1],pr[1:],kc):
            d=np.array([r1-r0,x1-x0]);nr_=np.array([d[1],-d[0]]);nr_/=np.linalg.norm(nr_)+1e-12
            if nr_[1]<0 or (abs(nr_[1])<1e-6 and nr_[0]<0):nr_=-nr_
            p=np.concatenate([C0+e*(RR+r0)+[s*x0,0,0],C0+e*(RR+r1)+[s*x1,0,0]]);nn=np.tile(e*nr_[0]+[s*nr_[1],0,0],(2,1));i=np.arange(M);f=np.concatenate([np.c_[i,i+1,i+M+1],np.c_[i+1,i+M+2,i+M+1]]);add(p,nn,k,f if s<0 else f[:,::-1])
    def facets(Q,T,ks):   # flat facets, each with its own points
        for t,k in zip(T,ks):
            q=np.array([Q[j] for j in t]);m=np.cross(q[1]-q[0],q[2]-q[0]);m/=np.linalg.norm(m)+1e-12;o=q.mean(0)-c
            if m@o<0:q=q[::-1];m=-m
            add(q,np.tile(m,(3,1)),k,[[0,1,2]])
    def star(deg,Lo,Li,w,th,gem=0,off=0.):
        nonlocal c
        a_=np.radians(deg);e=rad(np.array(a_));t=np.array([0,np.cos(a_),-np.sin(a_)]);c=C0+e*(RR+off);q=.16;w=w*1.25;ow=w*.20+.0042
        Q=[c+e*Lo,c+e*ow+t*ow,c+t*w,c-e*ow+t*ow,c-e*Li,c-e*ow-t*ow,c-t*w,c+e*ow-t*ow];X=np.array([1.,0,0])
        # a ridge along each arm: the arms lie low at their tips, high in the middle
        for s in(1,-1):Q2=Q+[c+X*s*th];facets(Q2,[(j,(j+1)%8,8) for j in range(8)],[2,0,1,0,2,0,1,0] if s>0 else [2,1,0,1,2,1,0,1])
        if gem:
            g=gem;G_=[c+e*g*1.45,c+t*g,c-e*g*1.45,c-t*g]
            for s in(1,-1):
                B=[q_+X*s*th*.42 for q_ in G_];facets(B+[c+X*s*(th+.0085)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],[6,5,5,6])
                O=[c+(q_-c)*1.38+X*s*th*.30 for q_ in G_];I=[q_+X*s*(th*.42+.004) for q_ in G_];facets(O+I,[x for j in range(4) for x in((j,(j+1)%4,4+j),((j+1)%4,4+(j+1)%4,4+j))],[2,2,1,1,0,0,1,1])
    c=C0
    star(0,.175,.215,.074,.0220,.0240)
    for s in(1,-1):
        star(30*s,.090,.105,.030,.0150);star(60*s,.100,.110,.031,.0150);star(90*s,.125,.095,.042,.0185,.0175);star(120*s,.082,.085,.028,.0145);star(150*s,.082,.085,.028,.0145)
    star(180,.130,.110,.044,.0185,.0180)
    for j in range(12):star(15+30*j,.040,.012,.0085,.0075,0,.022)
    return np.concatenate(P),np.concatenate(N),np.concatenate(K),np.concatenate(F)
if __name__=='__main__':
    from lib import *
    P,N,K,F=make();print('points',len(P),'triangles',len(F),P.min(0).round(3),P.max(0).round(3));m=rmi(P,F);cc=np.array([s[0] for s in SW]);col=lambda it,b:cc[K[F[it,0]]]
    L=[shot(m,None,col,np.radians(y),np.radians(p),c=tuple(c),h=h,W=700,H=700) for y,p,c,h in((0,0,C0,1.3),(180,0,C0,1.3),(35,15,C0,1.3),(0,0,C0+[0,0,.45],.42))];o=Image.new('RGB',(2800,700));[o.paste(i,(j*700,0)) for j,i in enumerate(L)];o.save('/tmp/w-boy5/halo.png')
