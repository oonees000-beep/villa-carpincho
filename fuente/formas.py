# Formas suaves (campos de distancia) y herramientas para volverlas mallas. Lo usan malla.py y bichos.py
import numpy as np,base64,json
from skimage.measure import marching_cubes
A=lambda *a:np.array(a,'f8')
def smin(a,b,k):
    h=np.maximum(k-abs(a-b),0)/k;return np.minimum(a,b)-h**3*k/6
def bx(p,c,h,r):
    q=abs(p-c)-h+r;return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def ell(p,c,r):
    q=p-c;k=np.linalg.norm(q/r,axis=-1);m=np.linalg.norm(q/(r*r),axis=-1)+1e-9;return k*(k-1)/m
def capT(p,a,b):
    d=b-a;return np.clip(((p-a)@d)/(d@d),0,1)
def cap(p,a,b,r0,r1):
    t=capT(p,a,b);return np.linalg.norm(p-a-t[...,None]*(b-a),axis=-1)-(r0+(r1-r0)*t)
AA,AB=A(.40,1.23,.02),A(.62,.80,.13)
def ab(p):return np.stack([abs(p[...,0]),p[...,1],p[...,2]],-1)
def torso(p):
    # cuerpo sin brazos: van aparte, en el hombro, para que al levantarlos no estiren la piel
    h=ab(p)
    d=cap(p,A(0,.74,.01),A(0,1.33,.02),.475,.40)
    d=smin(d,bx(h,A(0,1.83,.02),A(.42,.37,.42),.31),.32)
    d=smin(d,bx(h,A(0,1.725,.44),A(.30,.265,.33),.2),.24)
    d=smin(d,ell(h,A(.30,2.215,-.09),A(.115,.125,.075)),.07)
    d=smin(d,cap(h,A(.22,.55,0),A(.245,.17,0),.19,.155),.10)
    d=smin(d,cap(h,A(.245,.115,.0),A(.262,.108,.20),.138,.13),.09)
    d=smin(d,ell(p,A(0,.62,-.46),A(.08,.08,.08)),.10)
    return np.maximum(d,-p[...,1])
def brazo(p):
    d=cap(p,AA,AB,.168,.118);d=smin(d,ell(p,A(.635,.77,.14),A(.128,.125,.135)),.08)
    return smin(d,cap(p,A(.555,.80,.20),A(.535,.755,.255),.045,.04),.05) # pulgar
def body(p):return np.minimum(torso(p),brazo(ab(p)))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rng=np.random.default_rng(5);G=rng.random((32,32,32))
def noise(p):
    i=np.floor(p).astype(int);f=p-i;f=f*f*(3-2*f);o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                o=o+G[(i[...,0]+a)%32,(i[...,1]+b)%32,(i[...,2]+c)%32]*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return o
def mesh(f,lo,hi,st):
    ax=[np.arange(l,h+st,st) for l,h in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1)
    v,t,_,_=marching_cubes(f(P),0,spacing=(st,)*3);v=v+np.array(lo)
    for _ in range(3): # ajusta al borde exacto
        e=1e-3;n=np.stack([f(v+e*np.eye(3)[k])-f(v-e*np.eye(3)[k]) for k in range(3)],-1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;v=v-np.clip(f(v),-st,st)[:,None]*n*.8
    a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]
    if (np.einsum('ij,ij->i',np.cross(b-a,c-a),n[t[:,0]])).mean()<0:t=t[:,::-1]
    return v,n,t
def weights(v,arm=None):
    # huesos: 0 cuerpo 1 cabeza 2 brazoI 3 brazoD 4 pataI 5 pataD
    W=np.zeros((len(v),6))
    if arm is not None:W[:,arm]=1;return W
    x,y=v[:,0],v[:,1];head=ss(1.36,1.62,y);leg=ss(.62,.34,y);R=ss(-.07,.07,x)
    W[:,1]=head;W[:,4]=leg*R;W[:,5]=leg*(1-R);W[:,0]=np.clip(1-W.sum(1),0,1);return W/W.sum(1,keepdims=True)
def junta(*L):
    V,N,Tt,Ww,k=[],[],[],[],0
    for v,n,t,w in L:V.append(v);N.append(n);Tt.append(t+k);Ww.append(w);k+=len(v)
    return np.vstack(V),np.vstack(N),np.vstack(Tt),np.vstack(Ww)
def brazos(f,st,lo=(.1,.5,-.3),hi=(.95,1.55,.5)):
    v,n,t=mesh(f,lo,hi,st);m=A(-1,1,1);return (v,n,t,weights(v,2)),(v*m,n*m,t[:,::-1],weights(v,3))
def hexc(c):return np.array([(c>>16&255),(c>>8&255),(c&255)])/255.
def lerp(a,b,t):return a+(b-a)*np.asarray(t)[...,None]
def color(v):
    h=ab(v);x,y,z=h.T;b=np.tile(hexc(0xb87a42),(len(v),1))
    c=lerp(b,b*.80,ss(.1,-.35,z)*.8)
    c=lerp(c,np.tile(hexc(0xe9bf86),(len(v),1)),.85*ss(.42,.16,np.hypot(x*1.05,(y-.93)*.78))*ss(.18,.36,z)*ss(1.42,1.25,y))
    sn=bx(h,A(0,1.72,.62),A(.24,.20,.2),.17);c=lerp(b*.60,c,ss(-.02,.17,sn)*.9+.1)
    c=lerp(c,b*.55,.85*ss(.30,.08,y));c=lerp(c,b*.6,.8*ss(.95,.76,y)*ss(.46,.54,x));c=lerp(c,b*.62,.85*ss(.10,.05,np.linalg.norm((h-A(.30,2.225,-.02))/A(1,1,1.6),axis=1)))
    c=lerp(c,np.tile(hexc(0xf08a72),(len(v),1)),.7*ss(.12,.03,np.hypot(y-1.775,(z-.37)*.9))*ss(.27,.33,x));return np.clip(c,0,1)
def pack(v,n,t,c=None,w=None):
    lo,hi=v.min(0),v.max(0);q=lambda a:base64.b64encode(a.tobytes()).decode()
    o=dict(n=len(v),lo=lo.round(5).tolist(),hi=hi.round(5).tolist(),p=q(((v-lo)/(hi-lo)*65535).round().astype('<u2')),m=q((n*127).round().astype('i1')),i=q(t.astype('<u2')))
    if c is not None:o['c']=q((c*255).round().astype('u1'))
    if w is not None:
        k=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,k,1);ww=(ww/ww.sum(1,keepdims=True)*255).round().astype('u1');o['si']=q(k.astype('u1'));o['sw']=q(ww)
    print(len(v),len(t));return o
