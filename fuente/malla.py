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
def body(p):
    h=ab(p)
    d=cap(p,A(0,.76,0),A(0,1.33,.02),.475,.40)
    d=smin(d,bx(h,A(0,1.83,.02),A(.42,.37,.42),.30),.34)
    d=smin(d,bx(h,A(0,1.725,.44),A(.30,.265,.33),.2),.24)
    d=smin(d,ell(h,A(.315,2.2,-.1),A(.085,.095,.06)),.09)
    d=smin(d,cap(h,AA,AB,.135,.11),.16)
    d=smin(d,cap(h,A(.22,.55,0),A(.245,.17,0),.185,.15),.10)
    d=smin(d,cap(h,A(.245,.115,.0),A(.265,.105,.20),.135,.125),.09)
    d=smin(d,ell(p,A(0,.62,-.46),A(.07,.07,.07)),.10)
    return np.maximum(d,-p[...,1])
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
def weights(v):
    # huesos: 0 cuerpo 1 cabeza 2 brazoI 3 brazoD 4 pataI 5 pataD
    x,y=v[:,0],v[:,1];h=ab(v);W=np.zeros((len(v),6))
    head=ss(1.36,1.62,y);da=np.linalg.norm(h-AA-capT(h,AA,AB)[:,None]*(AB-AA),axis=1);t=capT(h,AA,AB)
    arm=ss(.02,.42,t)*ss(.24,.15,da)*(1-head);leg=ss(.66,.36,y)*(1-arm);R=ss(-.07,.07,x)
    W[:,1]=head;W[:,2]=arm*(x>0);W[:,3]=arm*(x<=0);W[:,4]=leg*R;W[:,5]=leg*(1-R);W[:,0]=np.clip(1-W.sum(1),0,1);return W/W.sum(1,keepdims=True)
def hexc(c):return np.array([(c>>16&255),(c>>8&255),(c&255)])/255.
def lerp(a,b,t):return a+(b-a)*np.asarray(t)[...,None]
def color(v):
    h=ab(v);x,y,z=h.T;b=np.tile(hexc(0xb87a42),(len(v),1))
    c=lerp(b,b*.80,ss(.1,-.35,z)*.8)
    c=lerp(c,np.tile(hexc(0xe9bf86),(len(v),1)),.85*ss(.42,.16,np.hypot(x*1.05,(y-.93)*.78))*ss(.18,.36,z)*ss(1.42,1.25,y))
    sn=bx(h,A(0,1.72,.62),A(.24,.20,.2),.17);c=lerp(b*.60,c,ss(-.02,.17,sn)*.9+.1)
    c=lerp(c,b*.55,.85*ss(.30,.08,y));c=lerp(c,b*.6,.75*ss(.17,.07,np.linalg.norm(h-AB,axis=1)));c=lerp(c,b*.6,.8*ss(.10,.04,np.linalg.norm(h-A(.31,2.2,-.03),axis=1)))
    c=lerp(c,np.tile(hexc(0xf08a72),(len(v),1)),.7*ss(.12,.03,np.hypot(y-1.775,(z-.37)*.9))*ss(.27,.33,x));return np.clip(c,0,1)
def pack(v,n,t,c=None,w=None):
    lo,hi=v.min(0),v.max(0);q=lambda a:base64.b64encode(a.tobytes()).decode()
    o=dict(n=len(v),lo=lo.round(5).tolist(),hi=hi.round(5).tolist(),p=q(((v-lo)/(hi-lo)*65535).round().astype('<u2')),m=q((n*127).round().astype('i1')),i=q(t.astype('<u2')))
    if c is not None:o['c']=q((c*255).round().astype('u1'))
    if w is not None:
        k=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,k,1);ww=(ww/ww.sum(1,keepdims=True)*255).round().astype('u1');o['si']=q(k.astype('u1'));o['sw']=q(ww)
    print(len(v),len(t));return o
D={}
v,n,t=mesh(body,(-.85,-.05,-.7),(.85,2.4,.95),.068);D['cuerpo']=pack(v,n,t,color(v),weights(v))
def sh(p,sl=.50):
    h=ab(p);d=body(p)-.035;arm=np.linalg.norm(h-AA-capT(h,AA,AB)[...,None]*(AB-AA),axis=-1)<.24
    tt=((h-AA)@(AB-AA))/((AB-AA)@(AB-AA));L=np.linalg.norm(AB-AA)
    c=np.where(arm&(h[...,0]>.42),(tt-sl)*L,-1);y=p[...,1];return np.maximum(np.maximum(d,c),np.maximum(y-1.47,.60-y))
v,n,t=mesh(sh,(-.9,.5,-.7),(.9,1.6,.8),.066);D['remera']=pack(v,n,t,None,weights(v))
v,n,t=mesh(lambda p:sh(p,.86),(-.9,.5,-.7),(.9,1.6,.8),.066);D['campera']=pack(v,n,t,None,weights(v))
def pon(p):
    h=ab(p);y=p[...,1];k=np.clip((1.5-y)/.72,0,1);r=.36+.42*k**.8;d=(np.hypot(p[...,0]/1.05,p[...,2]/.88)-r)*.7;return np.maximum(np.minimum(d,np.where(y>.8,body(p)-.03,9)),np.maximum(y-1.48,.80+.03*np.sin(np.arctan2(p[...,0],p[...,2])*14)-y))
v,n,t=mesh(pon,(-1,.7,-.9),(1,1.6,.9),.068);w=weights(v);w[:,0]+=w[:,2:].sum(1);w[:,2:]=0;D['poncho']=pack(v,n,t,None,w)
def tree(p):
    s=lambda c,r:np.linalg.norm(p-A(*c),axis=-1)-r
    d=s((0,2.25,0),.92)
    for c,r in[((.72,1.95,.15),.62),((-.72,2,.1),.64),((.1,2,.65),.6),((-.2,2.85,-.05),.62),((.1,2.1,-.6),.6)]:d=smin(d,s(c,r),.25)
    return d-.16*(noise(p*2.6+9)-.4)
v,n,t=mesh(tree,(-1.7,1,-1.6),(1.7,3.8,1.6),.13);D['copa']=pack(v,n,t)
v,n,t=mesh(tree,(-1.8,1,-1.7),(1.8,3.9,1.7),.27);D['hoja']=pack(v,n,t)
def cloud(p):
    d=ell(p,A(0,0,0),A(2.6,1.35,1.5))
    for c,r in[((2.3,-.35,0),(1.9,.95,1.3)),((-2.4,-.4,0),(2,.9,1.3)),((.9,.8,0),(1.4,1.1,1.2))]:d=smin(d,ell(p,A(*c),A(*r)),.6)
    return d-.15*noise(p*1.4)
v,n,t=mesh(cloud,(-5,-1.8,-2),(5,2.5,2),.28);D['nube']=pack(v,n,t)
def zf(x,y):
    a,b=.35,1.0
    for _ in range(40):
        m=(a+b)/2;a,b=(m,b) if body(A(x,y,m))<0 else (a,m)
    return a
D['boca']=[[round(x,3),round(1.64-.05*np.sin(abs(x)*20.9),4),round(zf(x,1.64-.05*np.sin(abs(x)*20.9)),4)] for x in np.linspace(-.15,.15,17)]
D['linea']=[[0,y,round(zf(0,y),4)] for y in(1.64,1.68,1.73)];D['nariz']=[.12,1.855,round(zf(.12,1.855),4)]
D['cuerpoZ']=[round(zf(0,1.0),3)]
json.dump(D,open('public/carpincho.json','w'),separators=(',',':'));import os;print(os.path.getsize('public/carpincho.json'),D['nariz'],D['boca'][8])
