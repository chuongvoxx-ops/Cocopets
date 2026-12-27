from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',34);S='/home/claude/work/forest-art/send/Pets/'
def col(items,out,w):
  ims=[]
  for t,p,c in items:
    i=Image.open('/tmp/p3/%s.png'%p).convert('RGB');W,H=i.size;i=i.crop((int(W*c[0]),int(H*c[1]),int(W*c[2]),int(H*c[3])));i=i.resize((w,round(i.size[1]*w/i.size[0])),Image.LANCZOS);ims.append((t,i))
  o=Image.new('RGB',(w,sum(i.size[1]+56 for _,i in ims)),(40,44,50));d=ImageDraw.Draw(o);y=0
  for t,i in ims: d.text((w/2,y+28),t,font=f,fill='white',anchor='mm');o.paste(i,(0,y+56));y+=i.size[1]+56
  o.save(S+out,quality=93);print(o.size)
F=(0,0,1,1)
col([('Today','old-cloveslime',F),('New: fur','new-cloveF',F),('New: fine feathers','new-cloveP',F)],'green-fur-or-feathers.jpg',1500)
def row(items,out):
  ims=[(t,Image.open('/tmp/p3/%s.png'%p).convert('RGB')) for t,p in items];W=sum(i.size[0] for _,i in ims)+12;H=ims[0][1].size[1];o=Image.new('RGB',(W,H+56),(40,44,50));d=ImageDraw.Draw(o);x=0
  for t,i in ims: d.text((x+i.size[0]/2,28),t,font=f,fill='white',anchor='mm');o.paste(i,(x,56));x+=i.size[0]+12
  o.save(S+out,quality=93);print(o.size)
row([('Today','old-blazeelet'),('New','new-blazeelet')],'red-octopus-legs.jpg')
row([('Cloverkin','new-cloverkin'),('Petallet','new-petallet')],'other-two-new-eyes.jpg')
