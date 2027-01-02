# the lids' mask of rank III, painted into the blue of her relief sheet (the face inside the edges of fringe, locks and brows, traced on a straight view: 5000 points a unit, from y -.14, z 1.402)
import numpy as np,cv2,json,base64,io,sys
sys.argv=[sys.argv[0]];exec(open('/tmp/w-raven5/py/a3face.py').read().split("if __name__")[0].replace('/home/claude/wt-relics/assets/hero/a3.js','/tmp/w-raven5/a3.before.js'))
from scipy.ndimage import distance_transform_edt as edt
from lid import A3,still
pos,lm=raster(2048,near);rl=tex[2].copy().astype(np.float32);tot=0
for g in(0,1):
    have=lm[g]>=0;m=np.where(have,A3(pos[g].astype(float),cv2.resize(tex[g],(2048,2048))/255.),0).astype(np.float32);ix=edt(~have,return_distances=True,return_indices=True);m2=still(m[ix[1][0],ix[1][1]])*(ix[0]<7);m2=m2.reshape(1024,2,512,4).mean((1,3));tot+=(m2>.5).sum();B=rl[:,g*512:g*512+512,2];B[:]=B*(1-np.minimum(1,m2*1.5))+m2*.34*255
print('lid texels',tot)
s=io.BytesIO();Image.fromarray(rl.round().clip(0,255).astype(np.uint8)).save(s,'WEBP',quality=90,method=6);d['tex'][2]='data:image/webp;base64,'+base64.b64encode(s.getvalue()).decode()
o='window.HERO_RAVEN='+json.dumps(d,separators=(',',':'))+';\n';open('/home/claude/wt-relics/assets/hero/a3.js','w').write(o);print('file',len(open('/tmp/w-raven5/a3.before.js').read()),'->',len(o))
b=np.array(Image.open(io.BytesIO(s.getvalue())).convert('RGB')).astype(float);print('relief changed by',np.abs(b[...,:2]-tex[2][...,:2]).mean(),'of 255')
# her skin round the eyes
pt=[];cc=[]
for g in(0,1):k=lm[g]>=0;pt.append(pos[g][k]);cc.append(cv2.resize(tex[g],(2048,2048))[k])
X=np.concatenate(pt);C=(np.concatenate(cc)/255.)**2.2;q=np.abs(X[:,1]-.003)-.0595;l=np.hypot(q/.055,(X[:,2]-1.330)/.038);r=C[:,1]/np.maximum(C[:,0],.01);k=(l>1)&(l<1.5)&(X[:,2]<1.335)&(X[:,0]>.05)&(C[:,0]>.55)&(r>.42)&(r<.75);A=np.stack([np.ones(k.sum()),q[k]/.05,(X[k,2]-1.330)/.04],1);print('fit',np.linalg.lstsq(A,C[k],rcond=None)[0].round(3).tolist(),k.sum())
