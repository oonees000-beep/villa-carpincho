# Carpincho y ropa. Correr desde la raíz: python3 fuente/malla.py
from formas import *
D={}
L=(-.85,-.05,-.7);H=(.85,2.45,.95)
v,n,t=mesh(torso,L,H,.061);v,n,t,w=junta((v,n,t,weights(v)),*brazos(brazo,.056));D['cuerpo']=pack(v,n,t,color(v),w)
AL=np.linalg.norm(AB-AA);AD=(AB-AA)/AL
def smax(a,b,k):return -smin(-a,-b,k)
def pliegue(p,y0,y1,q=1.):# ondas suaves de tela, más marcadas cerca del dobladillo y la axila
    x,y,z=p[...,0],p[...,1],p[...,2];a=np.arctan2(x,z);w=ss(y0+.32,y0+.06,y);return q*(.011*np.sin(a*9+1.3+y*5)*w+.006*np.sin(y*21+a*3)*ss(y0+.05,y0+.2,y)*ss(y1,y1-.2,y))
def tela(f,g,y0,y1,dob=.034,cue=.0,pl=1.,sub=0):# paño con dobladillo abajo y, si hace falta, elástico arriba
    def d(p):
        y=p[...,1];b=f(p)-g;c=smax(b-pliegue(p,y0,y1,pl),np.maximum(y-y1,y0-y),.03)
        if dob:c=np.minimum(c,smax(b-.017,abs(y-y0-dob)-dob,.022))
        if cue:c=np.minimum(c,smax(b-.017,abs(y-y1+cue)-cue,.022))
        return c
    return d
def manguita(g,sl,dob=.034):
    def d(p):t=(p-AA)@AD;b=brazo(p)-g;u=np.arctan2(p[...,2],p[...,1]);return np.minimum(smax(b-.007*np.sin(t*34+u*2)*ss(.05,.2,t),t-sl*AL,.03),smax(b-.016,abs(t-sl*AL+dob)-dob,.022))
    return d
def luz(v,n,y0,y1,dob,cue,br=None,sl=0,dm=.034):# sombras pintadas: costuras, axila, abajo
    h=ab(v);k=np.ones(len(v))
    if br is None:
        y=v[:,1];k-=.13*ss(.35,-.8,n[:,1]);k-=.20*ss(.20,.03,np.linalg.norm((h-A(.46,1.12,.02))*A(1,.55,1),axis=1))
        if dob:k-=.22*ss(.014,.002,abs(y-y0-dob*2-.004))
        if cue:k-=.22*ss(.014,.002,abs(y-y1+cue*2+.004))
        a=np.arctan2(v[:,0],v[:,2]);k-=.09*ss(.2,.9,-np.sin(a*9+1.3+y*5))*ss(y0+.34,y0+.1,y)*ss(y0+dob*2,y0+dob*2+.03,y)
    else:t=(h-AA)@AD;k-=.22*ss(.014,.002,abs(t-sl*AL+dm*2+.004));k-=.12*ss(.35,-.8,n[:,1]);k-=.12*ss(.10,.0,t)*ss(.1,-.3,n[:,0])
    return np.clip(np.stack([k,k*.985+.0,k*.97+.0],-1),0,1)
def prenda(n,piezas,mangas=None):
    V,N,Tt,Cc,Ww,k=[],[],[],[],[],0
    for f,g,y0,y1,st,dob,cue,pl in piezas:
        v,m,t=mesh(tela(f,g,y0,y1,dob,cue,pl),(-.95,max(-.1,y0-.12),-.8),(.95,min(2.5,y1+.12),1.0),st);V.append(v);N.append(m);Tt.append(t+k);Cc.append(luz(v,m,y0,y1,dob,cue));Ww.append(weights(v));k+=len(v)
    if mangas:
        g,sl,st=mangas;F=A(-1,1,1);v,m,t=mesh(manguita(g,sl),(.1,.5,-.35),(1.,1.6,.55),st);c=luz(v,m,0,0,0,0,1,sl)
        for q,a in((v,2),(v*F,3)):V.append(q);N.append(m if a==2 else m*F);Tt.append((t if a==2 else t[:,::-1])+k);Cc.append(c);Ww.append(weights(v,a));k+=len(v)
    D[n]=pack(np.vstack(V),np.vstack(N),np.vstack(Tt),np.vstack(Cc),np.vstack(Ww))
prenda('remera',[(torso,.036,.60,1.475,.052,.034,.026,1.)],(.034,.50,.05))
prenda('campera',[(torso,.05,.55,1.50,.052,.045,.036,1.2)],(.042,.88,.05))
prenda('pantalon',[(torso,.042,.215,.78,.048,.034,.034,.5)]);prenda('short',[(torso,.046,.33,.78,.048,.028,.034,.5)]);prenda('medias',[(torso,.034,.10,.35,.044,0,.026,.0)])
def pie(p):
    h=ab(p);return smin(cap(h,A(.245,.125,-.02),A(.264,.115,.215),.165,.155),cap(h,A(.24,.17,0),A(.235,.27,0),.165,.18),.06)
def zapa(p):
    h=ab(p);d=smax(pie(p)+0,np.maximum(.012-p[...,1],p[...,1]-.315),.02);d=np.minimum(d,smax(pie(p)-.016,abs(p[...,1]-.30)-.028,.02));return np.minimum(d,smax(pie(p)-.012,np.maximum(p[...,1]-.075,.0-p[...,1]),.02))
v,n,t=mesh(zapa,(-.55,-.05,-.3),(.55,.42,.5),.044);k=1-.2*ss(.012,.002,abs(v[:,1]-.082))-.2*ss(.012,.002,abs(v[:,1]-.265))-.1*ss(.3,-.8,n[:,1]);D['zapas']=pack(v,n,t,np.clip(np.stack([k,k,k],-1),0,1),weights(v))
def bota(p):return np.minimum(zapa(p),np.minimum(smax(torso(p)-.052,np.maximum(p[...,1]-.36,.2-p[...,1]),.025),smax(torso(p)-.072,abs(p[...,1]-.335)-.028,.02)))
v,n,t=mesh(bota,(-.6,-.05,-.35),(.6,.55,.5),.044);k=1-.2*ss(.012,.002,abs(v[:,1]-.082))-.2*ss(.012,.002,abs(v[:,1]-.302))-.1*ss(.3,-.8,n[:,1])-.10*ss(.03,.0,abs(v[:,0]))*0;D['botas']=pack(v,n,t,np.clip(np.stack([k,k,k],-1),0,1),weights(v))
def emp(z):
    a,b=.05,.6
    for _ in range(30):
        m=(a+b)/2;a,b=(m,b) if zapa(A(.255,m,z))<0 else (a,m)
    return round(float(a),3)
D['empeine']=[emp(z) for z in np.linspace(.10,.36,14)]
def pon(p):
    h=ab(p);y=p[...,1];k=np.clip((1.5-y)/.72,0,1);r=.40+.40*k**.72;an=np.arctan2(p[...,0],p[...,2]);d=(np.hypot(p[...,0]/1.05,p[...,2]/.88)-r-.022*np.sin(an*8+.6)*k)*.7;return smax(np.minimum(d,np.where(y>.8,torso(p)-.03,9)),np.maximum(y-1.48,.80+.03*np.sin(an*14)-y),.02)
v,n,t=mesh(pon,(-1,.7,-.9),(1,1.6,.9),.058);w=weights(v);w[:,0]+=w[:,2:].sum(1);w[:,2:]=0;an=np.arctan2(v[:,0],v[:,2]);k=1-.14*ss(.1,.9,-np.sin(an*8+.6))*ss(1.4,1.0,v[:,1])-.12*ss(.3,-.8,n[:,1]);D['poncho']=pack(v,n,t,np.clip(np.stack([k,k,k],-1),0,1),w)
def zt(x,y):# hasta dónde llega el frente del cuerpo: sirve para apoyar botones, cierres y bolsillos
    a,b=.0,1.0
    if torso(A(x,y,0))>0:return 0
    for _ in range(30):
        m=(a+b)/2;a,b=(m,b) if torso(A(x,y,m))<0 else (a,m)
    return round(float(a),3)
D['frente']=[[zt(x,y) for x in np.linspace(0,.44,12)] for y in np.linspace(.2,1.5,27)];D['atras']=[[round(float(max([z for z in np.linspace(0,.9,181) if torso(A(x,y,-z))<0] or [0])),3) for x in np.linspace(0,.44,12)] for y in np.linspace(.2,1.5,27)]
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
ap=['remera','campera','poncho','pantalon','short','medias','zapas','botas','frente','atras','empeine'];json.dump({k:D.pop(k) for k in ap},open('public/ropa.json','w'),separators=(',',':'));json.dump(D,open('public/carpincho.json','w'),separators=(',',':'));import os;print(os.path.getsize('public/carpincho.json'),D['nariz'],D['boca'][8])
