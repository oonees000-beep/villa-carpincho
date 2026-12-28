import numpy as np, cv2, random
from PIL import Image
N=2000
def hx(h):return np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)
y=np.linspace(0,1,N,dtype=np.float32)[:,None,None];stops=[(0,'#1f86dd'),(.22,'#46aef0'),(.36,'#86d2f8'),(.46,'#cdeefb'),(1,'#e9f8fc')]
sky=np.zeros((N,1,3),np.float32)
for c in range(3):sky[:,0,c]=np.interp(y[:,0,0],[s[0] for s in stops],[hx(s[1])[c] for s in stops])
sky=np.repeat(sky,N,1)
X,Y=np.meshgrid(np.arange(N,dtype=np.float32),np.arange(N,dtype=np.float32))
# resplandor y rayos suaves
sx,sy=1380,120;dx,dy=X-sx,Y-sy;d=np.hypot(dx,dy);gl=np.exp(-(d/620)**2)[...,None];sky=sky*(1-gl*.55)+np.array([255,246,214],np.float32)*gl*.55
a=np.arctan2(dy,dx);ray=np.clip(np.sin(a*9+.6)*.5+.5,0,1)**2*np.exp(-d/900)*np.clip(d/300,0,1);sky+=(np.array([255,250,225],np.float32)-sky)*(cv2.GaussianBlur(ray.astype(np.float32),(0,0),12)*.30)[...,None]
def nube(cx,cy,s,seed,al=1.):
    global sky
    r=random.Random(seed);C=[];n=7
    for i in range(n):
        u=i/(n-1)*2-1;C.append((u*1.0+r.uniform(-.06,.06),-(.10+.42*(1-u*u))*r.uniform(.8,1.1)+.12,.26+.20*(1-abs(u))+r.uniform(-.03,.05)))
    C+=[(-.38,-.40,.34),(.12,-.58,.42),(.52,-.34,.32)]
    x0,x1,y0,y1=int(max(0,cx-1.6*s)),int(min(N,cx+1.6*s)),int(max(0,cy-1.3*s)),int(min(N,cy+.7*s))
    x=(X[y0:y1,x0:x1]-cx)/s;yy=(Y[y0:y1,x0:x1]-cy)/s;k=9.;A=np.zeros_like(x);H=np.full_like(x,-9)
    for a_,b_,q in C:
        t=1-((x-a_)**2+(yy-b_)**2)/q**2;h=np.where(t>0,np.sqrt(np.maximum(t,0))*q,t*q*2.);H=np.logaddexp(H*k,h*k)/k
    base=np.clip((.20-yy)/.06,0,1);H=H-.02;m=np.clip(H/(2.2/s*2.2),0,1)*np.clip((.235-yy)/(3./s)/3,0,1)
    gy,gx=np.gradient(cv2.GaussianBlur(H,(0,0),max(1,s*.012)),1/s);nz=1/np.sqrt(1+gx*gx+gy*gy);l=np.clip((-gx*.0*nz+gx*nz*-.35+ gy*nz*.80*1. )*.6+nz*.45+.15,0,1)
    l=np.clip(((gy*nz)*.62+(-gx*nz)*-.30+nz*.42)+.12-np.clip(yy+.05,0,1)*.9,0,1);l=l*l*(3-2*l)
    c=np.array([176,214,240],np.float32)*(1-l[...,None])+np.array([255,255,255],np.float32)*l[...,None]
    q=sky[y0:y1,x0:x1];mm=(m*al)[...,None];sky[y0:y1,x0:x1]=q*(1-mm)+c*mm
nube(330,430,300,3);nube(1640,520,340,8);nube(1010,640,210,5,.9);nube(90,760,230,11,.85);nube(1930,770,220,4,.85);nube(1180,250,170,9,.8);nube(640,170,150,2,.75)
f=np.array(Image.open('f2.png').convert('RGBA')).astype(np.float32);al=f[...,3:]/255;im=sky*(1-al)+f[...,:3]*al
# aire: lo lejano se aclara apenas; luz cálida arriba a la derecha; todo un poco fuera de foco, para que resalten los personajes
hz=np.exp(-((Y-1180)/330)**2)[...,None]*al*.14;im=im*(1-hz)+np.array([214,240,250],np.float32)*hz
b=cv2.GaussianBlur(im,(0,0),2.6);w=np.clip(np.abs(Y-1300)/700,0,1)[...,None];b2=cv2.GaussianBlur(im,(0,0),6);im=b*(1-w*.6)+b2*w*.6
bl=cv2.GaussianBlur(np.maximum(im-205,0),(0,0),28);im=im+bl*.55
im=255*np.clip(im/255,0,1)**.98
Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save('fondo.png')
g=Image.open('g2.png').convert('RGBa').resize((1200,900),Image.LANCZOS).convert('RGBA')
W=Image.open('fondo.png').resize((1000,1000),Image.LANCZOS).convert('RGBA');q=g.resize((1000,750),Image.LANCZOS);W.alpha_composite(q,(0,170));W.convert('RGB').save('v.png')
