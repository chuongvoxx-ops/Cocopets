"""her menu pictures out of our own studio (tests/_raven-sheet.js, bg none): the whole figure 560 wide with a soft light round the aura, the face 192 x 192 -> HERO_PIC.a3 in 31y0c"""
import numpy as np, io, base64, json, sys
from PIL import Image, ImageFilter
D='/tmp/w-nova/'
im=Image.open(D+'pic-full.png').convert('RGBA');a=np.asarray(im).astype(np.float32)/255;rgb=a[...,:3];al=a[...,3:]
gl=rgb*0;ga=al*0
# a pool of shade and light under her feet
H,W=al.shape[:2];yy,xx=np.mgrid[0:H,0:W];fy=H*.948;d=np.hypot((xx-W*.5)/(W*.42),(yy-fy)/(H*.050));pool=(np.clip(1-d,0,1)**1.3*.50)[...,None];pc=np.array([.12,.05,.18])
ba=ga+pool*(1-ga);bc=(gl/np.maximum(ga,1e-3)*ga+pc*pool*(1-ga))/np.maximum(ba,1e-4);oa=al+ba*(1-al);oc=(rgb*al+bc*ba*(1-al))/np.maximum(oa,1e-4)
o=Image.fromarray((np.concatenate([oc.clip(0,1),oa],-1)*255).round().astype(np.uint8),'RGBA');bb=Image.fromarray(((oa[...,0]>.02)*255).astype(np.uint8)).getbbox();print('box',bb);o=o.crop(bb);h=880;w_=round(o.width*880/o.height);o=o.resize((w_,h),Image.LANCZOS);o=Image.merge('RGBA',(*o.convert('RGB').filter(ImageFilter.UnsharpMask(1.1,55,2)).split(),o.getchannel('A')))
s=io.BytesIO();o.save(s,'WEBP',quality=88,alpha_quality=90,method=6);full=s.getvalue();o.save(D+'full.png')
f=Image.open(D+'pic-face.png').convert('RGBA');n=f.width;yy,xx=np.mgrid[0:n,0:n]/(n-1.);d=np.clip(np.hypot(xx-.46,yy-.40)/.80,0,1)[...,None];c=np.array([150,128,172])*(1-d)+np.array([62,46,84])*d;bg=Image.fromarray(np.dstack([c,np.full((n,n),255)]).astype(np.uint8),'RGBA');bg.alpha_composite(f);b=bg.convert('RGB').resize((192,192),Image.LANCZOS).filter(ImageFilter.UnsharpMask(.8,60,2));s=io.BytesIO();b.save(s,'WEBP',quality=90,method=6);face=s.getvalue();b.save(D+'face.png')
print('full',o.size,len(full),'face',len(face))
p='/home/claude/wt-hero/src/js/31y0c-hero-portraits.js';t=open(p).read();i=t.index('{"a1"');j=t.rindex('}')+1;q=json.loads(t[i:j]);old=q['a1'];q['a1']={'full':'data:image/webp;base64,'+base64.b64encode(full).decode(),'face':'data:image/webp;base64,'+base64.b64encode(face).decode()}
if '--write' in sys.argv:
    hd=t[:i];open(p,'w').write(hd+json.dumps(q,separators=(',',':'))+t[j:])
A=Image.new('RGBA',(1500,980),(40,36,66,255));import io as _i;oi=Image.open(_i.BytesIO(base64.b64decode(old['full'].split(',')[1]))).convert('RGBA');A.alpha_composite(oi,(0,20));A.alpha_composite(o,(560,20));A.paste(b,(1290,20));A.convert('RGB').save(D+'pics2.jpg',quality=93)
