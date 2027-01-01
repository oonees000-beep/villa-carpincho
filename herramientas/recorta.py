from PIL import Image
import glob
C={'nado':('nado0',130,378,630),'naranjas':('naranjas3',90,410,600),'saltarin':('saltarin1',170,130,583),'sanguches':('sanguches1',70,150,600),'bloques':('bloques0',170,100,430),'pozo':('pozo0',90,170,640),'torre':('torre0',70,478,640)}
A=Image.new('RGB',(3*830,3*390))
for i,(n,(f,x,y,w)) in enumerate(C.items()):
    q=1.3;im=Image.open(f'/tmp/po-{f}.png').convert('RGB').crop([int(v*q) for v in(x,y,x+w,y+w/2.16)]).resize((820,380),Image.LANCZOS);im.save(f'/home/claude/villa-carpincho/public/portadas/{n}.webp',quality=80,method=6);A.paste(im,(i%3*830,i//3*390))
A.paste(Image.open('/tmp/po-torre0.png').convert('RGB').resize((365,384)),(840,784));A.paste(Image.open('/tmp/po-torre1.png').convert('RGB').resize((365,384)),(1240,784));A.save('/tmp/PO.png')
