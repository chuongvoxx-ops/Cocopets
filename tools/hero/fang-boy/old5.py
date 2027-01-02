"""the present rank-5 body out of its packed file: points, colours, joints (2 a point), materials"""
import numpy as np, json, base64
H='/home/claude/wt-hero/assets/hero/'
def clips():
    s=open(H+'dragoon-clips.js').read();return json.loads(s[s.index('.clips=')+7:s.rindex('}')+1])
def body(k='g5',part='body'):
    s=open(H+'dragoon-%s.js'%k).read();G=json.loads(s[s.index('.%s='%k)+4:s.rindex('}')+1]);D=G[part];b=base64.b64decode(D['d']);n=D['n'];O=np.r_[0,np.cumsum(D['at'])]
    f=lambda a,l,h:np.array(l)+(np.array(h)-np.array(l))*a/65535
    P=f(np.frombuffer(b,'<u2',n*3,O[0]).reshape(-1,3),D['lo'],D['hi']);o=np.frombuffer(b,'i1',n*2,O[2]).reshape(-1,2)/127.;z=1-np.abs(o).sum(1);N=np.c_[o,z];k_=z<0;N[k_,:2]=((1-np.abs(o[:,::-1]))*np.where(o>=0,1,-1))[k_];N/=np.linalg.norm(N,axis=1)[:,None]
    C=np.frombuffer(b,'u1',n*3,O[3]).reshape(-1,3)/255.;ao=np.frombuffer(b,'u1',n,O[4])/255.
    I=[];hw=0;i=O[5];d=sh=0
    while i<O[6]:
        v=b[i];i+=1;d|=(v&127)<<sh;sh+=7
        if not v&128:I.append(hw-d);hw+=d==0;d=sh=0
    def run(j):
        a=np.frombuffer(b[O[j]:O[j+1]],'u1').reshape(-1,2);return np.repeat(a[:,1],a[:,0])
    q=np.stack([run(6),run(7)],1);return dict(P=P,N=N,C=C,ao=ao,F=np.array(I).reshape(-1,3),q=q,w=run(8)/255.,fr=run(9)/255.,m=run(10),bones=G['bones'],meta=G)
