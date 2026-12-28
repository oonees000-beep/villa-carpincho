import re
s=open('comp.py').read();s=s.replace("(0,0),2.6)","(0,0),1.7)").replace("im,(0,0),6)","im,(0,0),4)").replace("bl*.55","bl*.3")
s=s[:s.index("g=Image.open('g2.png')")];exec(s)
import math
# agujeritos de las letras: se cierran con el color del contorno
L=np.array(Image.open('logo.png'));A=(L[...,3]<128).astype(np.uint8);n,lab,st,_=cv2.connectedComponentsWithStats(A)
for i in range(1,n):
    if st[i,4]<9000:L[cv2.dilate((lab==i).astype(np.uint8),np.ones((5,5)))>0]=(42,22,16,255)
logo=Image.fromarray(L);logo.save('/home/claude/logo-capiworld.png');P='/home/claude/villa-carpincho/public/'
logo.resize((1040,round(1040*logo.height/logo.width)),Image.LANCZOS).save(P+'logo.webp',quality=92,method=6,alpha_quality=95)
# sombras en el piso, debajo de cada uno
g=Image.open('g2.png').convert('RGBA');w,h=g.size;C=(0,1.75,13.5);f=(h/2)/math.tan(math.radians(12.5));pitch=math.atan2(1.72-1.75,13.5)
def pr(x,y,z):
    d=C[2]-z;yy=y-C[1];Y=yy*math.cos(pitch)+d*math.sin(-pitch);D=d*math.cos(pitch)-yy*math.sin(-pitch)*-1*-1;return w/2+x/d*f,h/2-Y/d*f,f/d
S=np.zeros((h,w),np.float32)
for x,z,r,o in((0,1.35,.72,.5),(-1.75,.15,.72,.48),(1.8,.1,.68,.48),(-3.05,-1.5,.55,.32),(3.2,-1.45,.66,.45),(1.2,2.5,.42,.45),(-1.2,2.45,.46,.45)):
    a,b,k=pr(x,0,z);q=np.zeros((h,w),np.float32);cv2.ellipse(q,(int(a+.1*k),int(b-2)),(int(r*k),int(r*k*.2)),0,0,360,o,-1,cv2.LINE_AA);S=np.maximum(S,cv2.GaussianBlur(q,(0,0),k*.045))
sh=np.zeros((h,w,4),np.uint8);sh[...,:3]=(74,40,30);sh[...,3]=S*255;G=Image.fromarray(sh);G.alpha_composite(g);bb=G.getbbox();G=G.crop(bb);G.save('grupo.png');print('grupo',G.size)
G.convert('RGBa').resize((1400,round(1400*G.height/G.width)),Image.LANCZOS).convert('RGBA').save(P+'grupo.webp',quality=86,method=6,alpha_quality=92)
F=Image.open('fondo.png');F.resize((1500,1500),Image.LANCZOS).save(P+'fondo.webp',quality=80,method=6)
# portada para compartir
W=F.crop((0,560,2000,1610)).resize((1200,630),Image.LANCZOS).convert('RGBA');q=G.resize((900,round(900*G.height/G.width)),Image.LANCZOS)
W=F.crop((100,500,1900,1445)).resize((1200,630),Image.LANCZOS).convert('RGBA');W.alpha_composite(q,(290,630-q.height+6));l=logo.resize((520,round(520*logo.height/logo.width)),Image.LANCZOS);W.alpha_composite(l,(24,22));W.convert('RGB').save(P+'portada.jpg',quality=88)
W.convert('RGB').save('vp.png')
