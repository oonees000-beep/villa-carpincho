# fondo de CapiBlast: el claro del bosque del propio mundo, fotografiado en 3D, con el cielo de la pantalla de inicio y un desenfoque suave
import sys;sys.path.insert(0,'/tmp')
import cv2,numpy as np
from PIL import Image
from fb1 import M
W,H=1700,1700
with M() as m:f=m.fondo(W,H,[-20.5,4.7,-5.6],[-20.6,1.9,-24],70)
f.save('/tmp/claro.png');a=np.asarray(f.convert('RGBA')).astype(np.float32)/255;al=a[...,3:]
al=al*(1-0)  ;yy=np.where(al[...,0].min(1)<.5)[0].max();print('horizonte',yy/H)
s=Image.open('public/fondo.webp').convert('RGB');s=s.crop((0,60,1500,60+int(1500*.36))).resize((W,int(W*.36)),Image.LANCZOS);sk=np.zeros((H,W,3),np.float32);q=np.asarray(s).astype(np.float32)/255;sk[:q.shape[0]]=q
b=np.array([.80,.93,.99],np.float32);h=q.shape[0];r=np.clip((np.arange(H)-h*.45)/(h*.55),0,1)[:,None,None];sk=sk*(1-r)+b*r
v=sk*(1-al)+a[...,:3]*al
# aire: lo lejano se aclara apenas; adelante, más foco de luz al centro
g=cv2.GaussianBlur(v,(0,0),3.2);l=cv2.GaussianBlur(np.clip(v-.72,0,1),(0,0),38);v=g+l*.55
X,Y=np.meshgrid(np.linspace(-1,1,W),np.linspace(-1,1,H));vi=np.clip(np.hypot(X*.9,Y)-.55,0,1)[...,None];v=v*(1-vi*.30)
v=np.clip((v-.5)*1.03+.505,0,1);Image.fromarray((v*255+.5).astype(np.uint8)).save('/tmp/blast.png');o=Image.open('/tmp/blast.png').resize((1300,1300),Image.LANCZOS);o.save('public/claro.webp',quality=80,method=6);o.resize((900,900)).save('/tmp/blast-v.png')
