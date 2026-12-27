from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',36)
def pair(names,out):
  rows=[]
  for n in names:
    a=[]
    for m in('old','new'):
      i=Image.open('/tmp/p3/%s-%s.png'%(m,n)).convert('RGB'); w,h=i.size
      a.append(i)
    rows.append(a)
  W=max(r[0].size[0] for r in rows);H=sum(r[0].size[1] for r in rows);o=Image.new('RGB',(W*2+12,H+64+12*(len(rows)-1)),(40,44,50));d=ImageDraw.Draw(o)
  for j,t in enumerate(('Today','New')): d.text((j*(W+12)+W/2,32),t,font=f,fill='white',anchor='mm')
  y=64
  for r in rows:
    for j in(0,1):
      bg=r[j].crop((0,0,1,r[j].size[1])).resize((W,r[j].size[1])); o.paste(bg,(j*(W+12),y)); o.paste(r[j],(j*(W+12)+(W-r[j].size[0])//2,y))
    y+=r[0].size[1]+12
  o.save(out,quality=93)
S='/home/claude/work/forest-art/send/Pets/'
pair(['cloverkin','petallet'],S+'pets-new-look-1.jpg'); pair(['cloveslime','blazeelet'],S+'pets-new-look-2.jpg')
