# Mascotas: cada una es una sola piel suave, pintada, más ojos, nariz y boca apoyados en la superficie.
# Correr desde la raíz: python3 fuente/bichos.py [nombres]  →  herramientas/modelos/bichos/<nombre>.json
import sys,os
from formas import *
C=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)])/255.
def U(k,*L):
    d=L[0]
    for q in L[1:]:d=smin(d,q,k)
    return d
def smax(a,b,k):return -smin(-a,-b,k)
def chato(p,c,q):# encoge un eje alrededor de c para hacer formas chatas
    r=p.copy()
    for i in range(3):r[...,i]=c[i]+(p[...,i]-c[i])/q[i]
    return r
def hilo(p,P,R,k=.03):# tubo por varios puntos
    P=[A(*q) for q in P];R=R if isinstance(R,(list,tuple)) else [R]*len(P)
    return U(k,*[cap(p,P[i],P[i+1],R[i],R[i+1]) for i in range(len(P)-1)])
def curva(P,n=5):
    P=np.array(P,'f8');Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(1,len(Q)-2):
        for t in np.linspace(0,1,n,endpoint=False):
            a,b,c,d=Q[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o.append(P[-1]);return o
def patas(h,x,zf,zb,r,y=.24,pie=1.12):
    d=9
    for z in(zf,zb):d=np.minimum(d,smin(cap(h,A(x,y,z),A(x*1.02,.075,z+.005),r,r*.95),ell(h,A(x*1.02,.058,z+.03),A(r*pie,.062,r*1.3)),.03))
    return d
def oreja(h,a,b,r0,r1,ch=.55):return cap(chato(h,A(*a),(1,1,ch)),A(*a),A(b[0],b[1],a[2]+(b[2]-a[2])/ch),r0,max(r1,.02))*ch
class M:# pinta por capas
    def __init__(s,v,n,base):s.v=v;s.n=n;s.h=ab(v);s.c=np.tile(C(base),(len(v),1));s.x,s.y,s.z=s.h.T;s.X=v[:,0]
    def capa(s,col,m):s.c=lerp(s.c,np.tile(C(col),(len(s.v),1)),np.clip(m,0,1));return s
    def bola(s,col,c,r,b=.012):
        q=np.linalg.norm((s.h-A(*c))/A(*r),axis=1);e=b/min(r);return s.capa(col,ss(1+e,1-e,q))
    def sombra(s,a=.16):# más oscuro abajo y en los pliegues, más claro arriba
        k=1-a*ss(.25,-.75,s.n[:,1]);s.c=np.clip(s.c*k[:,None]+.035*ss(.55,1,s.n[:,1])[:,None],0,1);return s
def refina(v,n,t,pinta,F,veces=2,tope=.13):
    c=pinta(v,n)
    for _ in range(veces):
        q=c[t];dif=np.max([abs(q[:,i]-q[:,(i+1)%3]).max(1) for i in range(3)],0);s=dif>tope
        if not s.any():break
        a,b,d=t[s].T;k=len(v);E=np.sort(np.concatenate([np.stack([a,b],1),np.stack([b,d],1),np.stack([d,a],1)]),1);u,inv=np.unique(E,axis=0,return_inverse=True);inv=inv.ravel()
        mv=(v[u[:,0]]+v[u[:,1]])/2;mn=n[u[:,0]]+n[u[:,1]];mn/=np.linalg.norm(mn,axis=1,keepdims=True)+1e-9;m=s.sum();ab_,bd,da=inv[:m]+k,inv[m:2*m]+k,inv[2*m:]+k
        v=np.vstack([v,mv]);n=np.vstack([n,mn]);t=np.vstack([t[~s],np.stack([a,ab_,da],1),np.stack([ab_,b,bd],1),np.stack([da,bd,d],1),np.stack([ab_,bd,da],1)]);c=pinta(v,n)
    return v,n,t,c
class Bicho:
    def __init__(s,f):s.f=f;s.tinta=[];s.liso=[]
    def piel(s,x,y,z0=1.2,dz=-1):
        z=z0
        for _ in range(90):
            q=float(s.f(A([x,y,z]))[0])
            if q<.0006:break
            z+=dz*max(q*.7,.001)
            if abs(z)>2.5:break
        p=A(x,y,z);e=1e-3;n=A(*[float(s.f((p+e*np.eye(3)[k])[None])[0]-s.f((p-e*np.eye(3)[k])[None])[0]) for k in range(3)]);return p,n/np.linalg.norm(n)
    def pega(s,L,col,x,y,r,o=(0,0),sube=0,esc=(1,1,.5),giro=0):# elipse apoyada en la piel
        p,n=s.piel(x,y);u=np.cross(A(0,1,0),n);u/=np.linalg.norm(u);w=np.cross(n,u);p=p+u*o[0]+w*o[1]+n*sube
        L.append(['s',col,p.round(4).tolist(),[round(float(np.arctan2(-n[1],n[2])),3),round(float(np.arcsin(np.clip(n[0],-1,1))),3),giro],[round(r*q,4) for q in esc]])
    def ojo(s,x,y,r,iris=None,blanco=None,mira=(0,0),alto=1.1,parpado=None):
        for q in(-1,1):
            g=0;T,Lz=s.tinta,s.liso
            if blanco:s.pega(T,blanco,q*x,y,r,esc=(1.12,alto,.34));k=.66
            elif iris:s.pega(T,iris,q*x,y,r,esc=(1,alto,.34));k=.86
            else:k=1
            s.pega(T if k==1 else Lz,'#190e0b',q*x,y,r*k,o=(mira[0]*r,mira[1]*r),sube=r*(.0 if k==1 else .1),esc=(1,alto,.36))
            s.pega(Lz,'#ffffff',q*x,y,r*k*.34,o=(mira[0]*r+r*k*.3,mira[1]*r+r*k*.42),sube=r*.36,esc=(1,1,.45));s.pega(Lz,'#ffffff',q*x,y,r*k*.16,o=(mira[0]*r-r*k*.34,mira[1]*r-r*k*.4),sube=r*.34,esc=(1,1,.45))
    def linea(s,P,r=.009,col='#3a1c14'):
        s.liso.append(['t',col,[(lambda q:(q[0]+q[1]*r*.35).round(4).tolist())(s.piel(x,y)) for x,y in P],r])
    def nariz(s,y,r,col='#22130f',esc=(1.35,.9,.7),brillo=1):
        s.pega(s.liso,col,0,y,r,sube=r*.12,esc=esc)
        if brillo:s.pega(s.liso,'#ffffff',0,y,r*.24,o=(-r*.35,r*.35),sube=r*.66,esc=(1.5,.8,.5))
    def boca(s,y,a=.07,b=.022,r=.009,tr=.03):# sonrisa de gato
        s.linea([(-a,y+b*.9),(-a*.75,y),(-a*.4,y-b*.35),(-.006,y+b*.6)],r);s.linea([(.006,y+b*.6),(a*.4,y-b*.35),(a*.75,y),(a,y+b*.9)],r)
        if tr:s.linea([(0,y+b*.6),(0,y+b*.6+tr)],r*.9)
Z={}
def bicho(f):Z[f.__name__]=f;return f
def cierra(b,base,pinta,st=.041,box=((-.75,-.05,-.95),(.75,1.45,.8))):
    v,n,t=mesh(b.f,*box,st);v,n,t,c=refina(v,n,t,lambda v,n:pinta(M(v,n,base)).sombra().c,b.f);return v,n,t,c,b
# ---------- gatos
def gato(h,p,ore=((.19,.96,.13),(.275,1.15,.08),.105,.022),cola=None,pata=None):
    d=U(.10,ell(h,A(0,.37,-.07),A(.235,.225,.33)),ell(h,A(0,.40,.13),A(.19,.2,.17)));d=smin(d,patas(h,.135,.17,-.25,.074),.05)
    c=U(.07,ell(h,A(0,.79,.2),A(.35,.305,.29)),ell(h,A(.15,.70,.27),A(.19,.16,.19)));c=smin(c,ell(h,A(.045,.675,.45),A(.072,.055,.06)),.05);c=smin(c,oreja(h,*ore),.045)
    d=smin(d,c,.05)
    if cola is not None:d=smin(d,cola,.05)
    return d if pata is None else smin(d,pata,.05)
def cara_gato(b,iris,r=.118,x=.158,y=.80,nar='#e07f8c'):
    b.ojo(x,y,r,iris);b.nariz(.703,.03,nar,(1.25,.85,.7));b.boca(.655,.062,.02,.0085,.02)
OR=lambda m,x=.232,y=1.045,z=.17,r=(.05,.085,.06):m.capa('#f0a5ad',ss(1.15,.8,np.linalg.norm((m.h-A(x,y,z))/A(*r),axis=1))*ss(.15,.4,m.n[:,2]))
@bicho
def meimei():
    b=Bicho(lambda p:gato(ab(p),p,cola=ell(p,A(0,.50,-.40),A(.095,.085,.085))))
    def pinta(m):
        x,y,z=m.x,m.y,m.z;r='#84531f'
        m.capa(r,ss(.35,.7,np.sin(z*25+1.2))*ss(.26,.40,y)*ss(.60,.52,y+z*.4)*ss(.03,-.03,z)) # lomo
        m.capa(r,ss(.45,.75,np.sin(y*44))*ss(.24,.2,y)*ss(.07,.10,y)*.9)
        m.capa(r,ss(.5,.8,np.sin((x+.02)*42+1.57))*ss(.93,1.0,y)*ss(.10,.2,z)*ss(.17,.14,x)*ss(.5,.42,z));m.capa(r,ss(.45,.8,np.sin((y-z*.35)*58))*ss(.27,.31,x)*ss(.60,.66,y)*ss(.86,.82,y))
        m.bola('#f7e9d0',(0,.655,.44),(.155,.095,.2));m.bola('#f7e9d0',(0,.36,.27),(.13,.2,.16));m.bola('#f7e9d0',(.138,.045,.2),(.1,.06,.12));m.bola('#f7e9d0',(.155,.80,.46),(.147,.155,.14),.02);m.bola('#84531f',(0,.5,-.45),(.12,.045,.12));return OR(m)
    cara_gato(b,'#c98a1f');return cierra(b,'#cf9450',pinta)
@bicho
def leomei():
    q=curva([(0,.42,-.33),(.07,.36,-.52),(.2,.5,-.68),(.2,.78,-.66),(.09,.95,-.58)]);cola=lambda p:hilo(p,q,.082)
    pata=lambda p:U(.04,cap(p,A(.15,.36,.22),A(.27,.52,.40),.078,.076),ell(p,A(.285,.565,.44),A(.098,.092,.082)))
    b=Bicho(lambda p:gato(ab(p),p,((.20,.98,.13),(.245,1.06,.1),.10,.075),cola(p),pata(p)));rn=np.random.default_rng(4);S=[]
    for i in range(900):
        u=rn.normal(size=3);u/=np.linalg.norm(u);c=u*A(.24,.23,.34)+A(0,.38,-.07) if i%2 else u*A(.35,.31,.29)+A(0,.79,.2)
        if i%2 and (c[2]>.16 or c[1]<.26 or c[1]>.62) or not i%2 and (c[2]>.30 or c[1]<.62):continue
        if all(np.linalg.norm(c-e)>.135 for e in S):S.append(c)
    def pinta(m):
        d=np.min([np.linalg.norm(m.v-c,axis=1) for c in S],0);m.capa('#5a5c69',ss(.052,.036,d));m.capa('#a9abb6',ss(.026,.012,d))
        m.capa('#5a5c69',ss(.3,.6,np.sin(m.v[:,1]*32+m.v[:,2]*8))*ss(-.42,-.5,m.v[:,2])*ss(.98,.9,m.v[:,1]));m.capa('#4a4c58',ss(.9,.93,m.v[:,1])*ss(-.44,-.5,m.v[:,2]))
        m.bola('#ffffff',(0,.655,.44),(.155,.095,.2));m.bola('#ffffff',(0,.36,.27),(.13,.2,.16));m.bola('#ffffff',(.155,.80,.46),(.147,.155,.14),.02);m.capa('#5a5c69',ss(.5,.8,np.sin((m.x+.02)*42+1.57))*ss(.97,1.02,m.y)*ss(.12,.2,m.z)*ss(.14,.11,m.x));return OR(m,.222,1.03,.17,(.045,.05,.06))
    cara_gato(b,'#9fc7b4')
    for x,y,r in[(.285,.545,.036),(.235,.60,.019),(.268,.625,.019),(.305,.625,.019),(.338,.60,.019)]:b.pega(b.liso,'#f0929f',x,y,r,sube=.002,esc=(1.15,.95,.4))
    return cierra(b,'#e6e8ed',pinta)
@bicho
def llora():
    q=curva([(0,.42,-.34),(.05,.46,-.5),(.12,.62,-.56),(.08,.78,-.52)]);b=Bicho(lambda p:gato(ab(p),p,cola=hilo(p,q,.05)))
    def pinta(m):
        m.bola('#ffffff',(0,.655,.44),(.155,.095,.2));m.bola('#f6b9b6',(.225,.70,.40),(.07,.045,.1),.03);m.bola('#cfe9f7',(.155,.80,.46),(.15,.16,.14),.02);return OR(m)
    b.ojo(.158,.80,.12,'#64b7e6');b.nariz(.703,.03,'#e07f8c',(1.25,.85,.7));b.linea([(-.05,.632),(-.025,.65),(0,.655),(.025,.65),(.05,.632)],.0095)
    for s in(-1,1):
        b.linea([(s*.13,.70),(s*.145,.655),(s*.16,.60),(s*.17,.555)],.026,'#6fcdf5');b.pega(b.tinta,'#6fcdf5',s*.172,.545,.04,esc=(1,1.25,.7));b.pega(b.liso,'#ffffff',s*.172,.545,.012,o=(-.012,.018),sube=.028);b.pega(b.liso,'#eafaff',s*.158,.80,.05,o=(0,-.088),sube=.02,esc=(1.5,.42,.5))
    return cierra(b,'#f5f2ef',pinta)
@bicho
def popcat():
    q=curva([(0,.42,-.34),(.06,.47,-.52),(.12,.66,-.58),(.1,.86,-.52)]);boca=lambda h:ell(h,A(0,.665,.52),A(.118,.135,.17))
    b=Bicho(lambda p:smax(smin(gato(ab(p),p,cola=hilo(p,q,.052)),ell(ab(p),A(0,.665,.43),A(.16,.175,.09)),.05),-boca(ab(p)),.025))
    def pinta(m):
        g='#8d857e';m.bola(g,(0,1.08,.12),(.13,.16,.22));m.bola(g,(.25,1.06,.08),(.13,.17,.14));m.capa(g,ss(-.38,-.44,m.z)*ss(.4,.44,m.y));m.bola(g,(0,.62,-.12),(.15,.14,.2))
        m.bola('#ffffff',(0,.655,.47),(.172,.185,.12));m.bola('#ffffff',(0,.36,.27),(.13,.17,.16));m.bola('#ffffff',(.138,.045,.2),(.1,.06,.12));m.capa('#8a2338',ss(.012,-.012,boca(m.h)-.012));m.capa('#4f1020',ss(.40,.36,m.z)*ss(.0,-.01,boca(m.h)-.012)*ss(.15,.2,m.z));return OR(m)
    b.f0=b.f;b.f=lambda p:smin(gato(ab(p),p),ell(ab(p),A(0,.665,.43),A(.16,.175,.09)),.05)
    b.ojo(.155,.885,.066,'#a8c04a');b.nariz(.832,.026,'#e07f8c',(1.25,.85,.7))
    for s in(-1,1):
        for k,(y,e) in enumerate([(.72,.05),(.675,0),(.63,-.05)]):p,n=b.piel(s*.2,y);b.liso.append(['t','#ffffff',[p.round(4).tolist(),(p+A(s*.11,e*.4,.02)).round(4).tolist(),(p+A(s*.21,e*.8-.012,-.01)).round(4).tolist()],.0055])
    b.f=b.f0;b.tinta.append(['s','#f57f92',[0,.575,.42],[.35,0,0],[.078,.05,.085]]);return cierra(b,'#ddd7d1',pinta)
@bicho
def banana():
    eje=curva([(0,.31,.03),(0,.45,.0),(0,.80,-.02),(0,1.06,-.06),(.03,1.20,-.10)],4);F=[(np.sin(a),np.cos(a)) for a in(.5,1.75,3.14,4.53,5.78)]
    cas=lambda p:U(.06,hilo(p,eje[:5],[.20,.235,.25,.262,.27],.08),hilo(p,eje[4:],list(np.linspace(.29,.085,len(eje)-4)),.08),cap(p,A(.03,1.18,-.1),A(.055,1.34,-.115),.062,.05))
    cat=lambda h:U(.05,ell(h,A(0,.80,.10),A(.235,.215,.215)),ell(h,A(.035,.735,.30),A(.055,.042,.045)))
    def hoja(p):
        d=9
        for sx,cz in F:c=A(sx*.215,.585,cz*.205);e=A(sx*.40,.47,cz*.38);d=np.minimum(d,cap(chato(p,c,(1,.42,1)),c,A(e[0],c[1]+(e[1]-c[1])/.42,e[2]),.115,.035)*.42)
        return d
    pie=lambda h:U(.03,cap(h,A(.1,.17,.03),A(.105,.07,.05),.068,.064),ell(h,A(.105,.05,.075),A(.075,.05,.095)));man=lambda h:cap(h,A(.21,.46,.09),A(.27,.36,.2),.06,.058)
    f=lambda p:smin(smin(np.minimum(smin(cas(p),hoja(p),.035),cat(ab(p))),pie(ab(p)),.02),man(ab(p)),.02);b=Bicho(f)
    def pinta(m):
        q=np.minimum(np.minimum(cat(m.h),pie(m.h)),man(m.h))-np.minimum(cas(m.v),hoja(m.v));o=ss(.004,-.004,q);m.capa('#eeb52c',ss(.55,.9,np.cos(np.arctan2(m.v[:,0],m.v[:,2])*5))*ss(.62,.7,m.y)*(1-o)*.7);m.capa('#fff3b0',ss(-.2,.3,-m.n[:,1])*ss(.012,-.004,hoja(m.v))*ss(.23,.28,np.hypot(m.X,m.z))*(1-o));m.capa('#7a5226',ss(1.27,1.30,m.y));m.capa('#b9a02c',ss(1.15,1.24,m.y)*ss(1.30,1.27,m.y)*.8)
        m.capa('#eba85c',o);k=m.c.copy();m.bola('#fff3df',(0,.735,.33),(.105,.075,.1));m.bola('#fff3df',(.105,.04,.1),(.09,.045,.1));m.capa('#c97f38',ss(.4,.75,np.sin((m.x+.02)*52+1.57))*ss(.90,.93,m.y)*o*ss(.1,.07,m.x));return m
    b.ojo(.098,.825,.064,'#8a5a1f');b.nariz(.762,.02,'#d8707c',(1.25,.85,.7),0);b.linea([(-.038,.716),(-.018,.732),(0,.736),(.018,.732),(.038,.716)],.0075)
    for s in(-1,1):b.pega(b.liso,'#7fd3f6',s*.135,.765,.022,sube=.004,esc=(.85,1.3,.6))
    return cierra(b,'#ffd83a',pinta,.042)
# ---------- shibas
def cabeza_shiba(h,y=.90,z=.2,g=1.):
    c=U(.08,ell(h,A(0,y,z),A(.275*g,.25,.25)),ell(h,A(.155*g,y-.075,z+.05),A(.17,.15,.17)));c=smin(c,U(.03,cap(h,A(0,y-.075,z+.17),A(0,y-.085,z+.315),.115,.082),ell(h,A(0,y-.065,z+.34),A(.07,.052,.055))),.06);return smin(c,oreja(h,(.165,y+.18,z-.05),(.215,y+.36,z-.08),.092,.018,.6),.04)
def pinta_shiba(m,y=.90,z=.2,cre='#fff4e0'):
    m.bola(cre,(0,y-.13,z+.28),(.125,.115,.24));m.bola(cre,(.18,y-.13,z+.17),(.135,.11,.16));m.bola(cre,(.095,y+.125,z+.21),(.045,.028,.08),.008);return m.capa('#f3c9b0',ss(1.1,.75,np.linalg.norm((m.h-A(.195,y+.255,z-.01))/A(.045,.085,.05),axis=1))*ss(.1,.35,m.n[:,2]))
@bicho
def doge():
    q=[(0,.74+np.sin(a)*(.115-.012*i),-.35+np.cos(a)*(.115-.012*i)) for i,a in enumerate(np.linspace(-1.9,3.3,11))]
    b=Bicho(lambda p:U(.05,U(.1,ell(ab(p),A(0,.45,-.06),A(.205,.205,.33)),ell(ab(p),A(0,.52,.13),A(.19,.24,.18))),patas(ab(p),.125,.16,-.26,.066,.34),cabeza_shiba(ab(p)),hilo(p,q,[.075]*7+[.07,.062,.052,.04],.03)))
    def pinta(m):
        cr='#fff4e0';m.bola(cr,(0,.42,.27),(.135,.27,.2));m.bola(cr,(0,.25,0),(.15,.07,.4));m.capa(cr,ss(.15,.12,m.y));m.capa(cr,ss(.115,.075,np.hypot(m.y-.74,m.z+.35))*ss(-.2,-.25,m.z)*ss(.6,.64,m.y));m.capa('#c9853a',ss(.62,.72,m.y)*ss(.0,-.12,m.z)*ss(-.2,-.1,m.z)*.35);return pinta_shiba(m)
    b.ojo(.112,.945,.05,None,'#ffffff',(.36,.02),.92);b.nariz(.853,.043);b.linea([(-.1,.795),(-.07,.775),(-.035,.782),(0,.80),(.035,.782),(.075,.778),(.115,.808)],.0095);b.linea([(0,.80),(0,.83)],.0085)
    b.tinta.append(['o','#d23a4a',[0,.665,.12],[1.25,0,0],[.195,.028]]);b.tinta.append(['s','#ffc93c',[0,.575,.315],[0,0,0],[.036,.036,.03]]);return cierra(b,'#e6a854',pinta)
@bicho
def cheems():
    b=Bicho(lambda p:U(.06,U(.12,ell(ab(p),A(0,.33,-.08),A(.31,.30,.29)),ell(ab(p),A(0,.55,.0),A(.235,.26,.21))),smin(cap(ab(p),A(.125,.42,.17),A(.13,.08,.24),.082,.072),ell(ab(p),A(.13,.055,.275),A(.08,.055,.105)),.03),U(.05,ell(ab(p),A(.255,.18,.03),A(.125,.17,.2)),ell(ab(p),A(.29,.06,.21),A(.08,.058,.13))),cabeza_shiba(ab(p),.94,.12,1.06),cap(p,A(0,.12,-.3),A(.16,.14,-.42),.08,.055)))
    def pinta(m):m.bola('#fff8e8',(0,.42,.25),(.175,.33,.22));m.capa('#fff8e8',ss(.11,.08,m.y)*ss(.1,.14,m.z));return pinta_shiba(m,.94,.12,'#fff8e8')
    b.ojo(.112,.975,.046,None,None,(0,0),1.05);b.nariz(.893,.043);b.linea([(-.08,.815),(-.05,.832),(0,.84),(.05,.832),(.08,.815)],.0095);b.linea([(0,.84),(0,.87)],.0085)
    for s in(-1,1):b.linea([(s*.075,1.045),(s*.11,1.04),(s*.145,1.02)],.008,'#b98a4a')
    return cierra(b,'#f1ca8c',pinta)
# ---------- otros famosos
@bicho
def punch():
    mono=lambda p:U(.05,ell(ab(p),A(0,.32,-.06),A(.19,.24,.175)),U(.06,ell(ab(p),A(0,.80,-.02),A(.27,.255,.24)),ell(ab(p),A(0,.70,.13),A(.17,.13,.12))),ell(ab(p),A(.285,.80,-.03),A(.055,.105,.09)),hilo(ab(p),[(.15,.46,.0),(.255,.36,.12),(.13,.315,.27)],[.062,.055,.052]),hilo(ab(p),[(.12,.16,-.02),(.205,.17,.14),(.17,.06,.23)],[.085,.07,.052]),ell(ab(p),A(.17,.045,.27),A(.055,.045,.09)),hilo(p,curva([(0,.14,-.2),(.1,.1,-.36),(.24,.16,-.42),(.27,.3,-.38)],4),.032),*[cap(p,A(x*.6,1.0,.02),A(x*1.5,1.12,.0),.04,.012) for x in(-.07,0,.07)])
    pel=lambda p:U(.03,ell(ab(p),A(0,.285,.24),A(.115,.125,.1)),ell(ab(p),A(0,.455,.27),A(.108,.098,.092)),cap(ab(p),A(.08,.34,.27),A(.155,.27,.36),.04,.036),cap(ab(p),A(.06,.2,.28),A(.12,.13,.38),.045,.04),ell(ab(p),A(.1,.475,.255),A(.03,.036,.025)))
    b=Bicho(lambda p:np.minimum(mono(p),pel(p)))
    def pinta(m):
        o=ss(.004,-.004,pel(m.v)-mono(m.v));fa=np.min([np.linalg.norm((m.h-A(.088,.835,.2))/A(.115,.105,.2),axis=1),np.linalg.norm((m.h-A(0,.71,.2))/A(.15,.12,.2),axis=1)],0);m.capa('#f3c5b0',ss(1.05,.96,fa)*ss(.05,.1,m.z)*(1-o));m.bola('#ee9f98',(.17,.735,.2),(.055,.04,.1),.03);m.bola('#f3c5b0',(.30,.80,.0),(.05,.075,.08));m.bola('#f3c5b0',(.17,.04,.29),(.07,.06,.1));m.bola('#d9bfa0',(0,.3,.1),(.13,.2,.1));m.capa('#dc7430',o);k=ss(1.05,.95,np.linalg.norm((m.h-A(0,.44,.36))/A(.07,.062,.06),axis=1));m.capa('#ffdcb8',k*o);m.capa('#ffdcb8',ss(1.05,.95,np.linalg.norm((m.h-A(0,.28,.34))/A(.07,.08,.06),axis=1))*o);return m
    g=b.f;b.f=mono;b.ojo(.088,.825,.062,'#6b3f22');b.pega(b.liso,'#a8685a',-.018,.745,.011);b.pega(b.liso,'#a8685a',.018,.745,.011);b.linea([(-.05,.672),(-.025,.685),(0,.688),(.025,.685),(.05,.672)],.0085,'#7a3a30')
    for s in(-1,1):b.linea([(s*.055,.925),(s*.09,.918),(s*.125,.895)],.008,'#8a5f48')
    b.f=pel;b.ojo(.035,.48,.0135);b.pega(b.liso,'#5a2a18',0,.452,.013,esc=(1.3,.8,.6));b.linea([(-.025,.425),(0,.417),(.025,.425)],.005);b.f=g;return cierra(b,'#a8835f',pinta,.041)
@bicho
def moodeng():
    b=Bicho(lambda p:U(.07,U(.12,ell(ab(p),A(0,.38,-.1),A(.30,.275,.37)),ell(ab(p),A(0,.36,.1),A(.26,.23,.2))),patas(ab(p),.17,.16,-.27,.092,.2,1.05),U(.1,ell(ab(p),A(0,.62,.27),A(.235,.215,.23)),ell(ab(p),A(0,.50,.43),A(.225,.155,.17))),ell(ab(p),A(.17,.82,.17),A(.05,.062,.034)),ell(ab(p),A(.075,.60,.555),A(.04,.03,.03)),cap(p,A(0,.42,-.44),A(0,.34,-.5),.035,.025)))
    def pinta(m):
        m.capa('#c79ba4',ss(.27,.12,m.y)*ss(.24,.16,m.x)*.9);m.bola('#a98d9a',(0,.47,.50),(.24,.13,.16),.05);m.bola('#ee9aa6',(.19,.475,.48),(.06,.045,.1),.03);m.capa('#d9a0a8',ss(1.1,.8,np.linalg.norm((m.h-A(.17,.825,.2))/A(.03,.04,.03),axis=1)))
        for c,r in[((-.09,.83,.25),(.05,.03,.045)),((-.1,.645,-.12),(.06,.05,.13)),((.12,.62,-.2),(.03,.05,.07)),((-.13,.565,.5),(.045,.03,.05))]:m.capa('#ffffff',ss(1.15,.9,np.linalg.norm((m.v-A(*c))/A(*r),axis=1))*.92)
        return m
    b.ojo(.158,.695,.048,'#5a3a30');b.linea([(-.17,.455),(-.13,.415),(-.06,.398),(0,.405),(.06,.398),(.13,.415),(.17,.455)],.0105)
    for s in(-1,1):b.pega(b.liso,'#4a3a46',s*.075,.612,.016,sube=.004,esc=(1,.8,.6))
    return cierra(b,'#857a88',pinta)
@bicho
def pinguito():
    pl=lambda p:.028*(noise(p*17+3)-.5)
    cu=lambda p:U(.08,ell(ab(p),A(0,.46,-.02),A(.36,.42,.33)),ell(ab(p),A(0,.80,-.01),A(.20,.2,.19)))-pl(p)
    al=lambda h:cap(chato(h,A(.33,.6,.02),(.5,1,1)),A(.33,.6,.02),A(.47,.3,.05),.12,.075)*.5
    b=Bicho(lambda p:U(.04,cu(p),al(ab(p)),ell(ab(p),A(0,1.07,.02),A(.175,.17,.17)),hilo(p,[(0,1.05,.16),(0,1.045,.27),(0,1.005,.36)],[.05,.032,.016]),ell(ab(p),A(.135,.04,.2),A(.09,.045,.14))))
    def pinta(m):
        q=noise(m.v*17+3);m.c=m.c*(.84+.34*q)[:,None];m.capa('#4b4149',ss(.93,.98,m.y));m.capa('#2f2930',ss(.175,.2,m.z)*ss(.93,.96,m.y));m.capa('#e08a5a',ss(.20,.23,m.z)*ss(1.03,1.01,m.y)*ss(.95,.97,m.y));m.capa('#3a343a',ss(.075,.055,m.y)*ss(.1,.14,m.z));m.bola('#6d5b56',(.1,1.02,.12),(.06,.05,.06),.03);return m
    b.ojo(.085,1.11,.033);return cierra(b,'#86634a',pinta,.048,((-.75,-.05,-.6),(.75,1.45,.6)))
# ---------- clásicas
@bicho
def minicapi():
    b=Bicho(lambda p:U(.07,U(.12,ell(ab(p),A(0,.42,-.1),A(.245,.235,.37)),ell(ab(p),A(0,.45,.1),A(.21,.21,.2))),patas(ab(p),.14,.16,-.28,.07,.26),U(.08,bx(ab(p),A(0,.74,.2),A(.185,.17,.2),.15),bx(ab(p),A(0,.69,.40),A(.145,.125,.15),.105)),ell(ab(p),A(.145,.915,.06),A(.048,.055,.034))))
    def pinta(m):m.capa('#7d5030',ss(.33,.5,m.z)*.85);m.capa('#7a4d2c',ss(.17,.06,m.y));m.bola('#e6bb80',(0,.36,.2),(.12,.17,.16),.05);m.bola('#ee9278',(.185,.68,.27),(.05,.04,.08),.03);m.bola('#6b4226',(.145,.92,.09),(.03,.035,.03));return m
    b.ojo(.165,.775,.045);[b.pega(b.liso,'#22120d',s*.05,.755,.017,sube=.002,esc=(.8,1.2,.5)) for s in(-1,1)];b.boca(.65,.06,.02,.009,.045)
    b.tinta+=[['s','#ff9422',[0,.985,.17],[0,0,0],[.092,.086,.092]],['s','#5fb845',[.045,1.075,.17],[0,0,.45],[.058,.014,.03]]];b.liso+=[['t','#6b4a24',[[0,1.06,.17],[.004,1.095,.17]],.009],['s','#ffd29a',[-.03,1.02,.245],[-.3,-.3,0],[.022,.03,.01]]];return cierra(b,'#b87a42',pinta)
@bicho
def dragon():
    q=curva([(0,.24,-.2),(.02,.12,-.38),(.12,.1,-.54),(.25,.22,-.6)],4);b=Bicho(lambda p:U(.05,U(.08,ell(ab(p),A(0,.33,-.02),A(.215,.245,.21)),ell(ab(p),A(0,.5,.02),A(.15,.16,.15))),U(.08,ell(ab(p),A(0,.80,.05),A(.265,.235,.235)),ell(ab(p),A(0,.735,.24),A(.165,.115,.13))),ell(ab(p),A(.06,.785,.345),A(.035,.03,.03)),smin(cap(ab(p),A(.13,.18,.03),A(.14,.08,.07),.095,.075),ell(ab(p),A(.14,.045,.12),A(.08,.048,.115)),.03),cap(ab(p),A(.16,.44,.08),A(.225,.34,.19),.055,.045),hilo(p,q,list(np.linspace(.11,.035,len(q)))),oreja(ab(p),(.225,.86,-.02),(.35,.95,-.08),.05,.012,.6)))
    def pinta(m):
        pz=ss(1.05,.95,np.linalg.norm((m.h-A(0,.33,.2))/A(.135,.24,.16),axis=1));m.capa('#ffe9a8',pz);m.capa('#eec46a',pz*ss(.62,.9,np.sin(m.y*62)));m.bola('#ff9fb8',(.215,.745,.2),(.05,.035,.08),.03);m.capa('#6a4cb8',ss(.03,.0,np.abs(m.X))*ss(-.02,-.12,m.z)*.6)
        for c in[(.12,1.0,.0),(.18,.93,-.13),(.17,.5,-.15),(.1,.38,-.2)]:m.bola('#7354c4',c,(.035,.035,.035))
        return m
    b.ojo(.13,.845,.068,'#ffc93c');[b.pega(b.liso,'#4a2f8a',s*.062,.795,.013,sube=.003) for s in(-1,1)];b.linea([(-.1,.705),(-.05,.688),(0,.692),(.05,.688),(.1,.705)],.009,'#3a2368');[b.pega(b.liso,'#ffffff',s*.075,.685,.016,sube=.0,esc=(.8,1.3,.5)) for s in(-1,1)]
    for s in(-1,1):b.tinta+=[['c','#fff0c0',[s*.115,1.075,-.01],[-.35,0,-s*.28],[.042,.2]],['w','#ff9fb8',[s*.13,.5,-.15],[0,s*-.35,0],[s]]]
    for y,z,r in[(1.04,-.04,.05),(.93,-.19,.055),(.62,-.17,.05),(.45,-.235,.055),(.29,-.24,.05)]:b.tinta.append(['c','#ff9fb8',[0,y,z],[-1.1 if y<.9 else -.7,0,0],[r,.11]])
    b.tinta.append(['c','#ff9fb8',[.285,.29,-.62],[-.2,0,-.75],[.07,.14]]);return cierra(b,'#8d6ddc',pinta)
@bicho
def unicornio():
    cu=lambda p:U(.06,U(.1,ell(ab(p),A(0,.47,-.08),A(.205,.195,.3)),cap(p,A(0,.55,.1),A(0,.80,.2),.15,.125)),patas(ab(p),.115,.13,-.24,.062,.34,1.0),U(.07,ell(ab(p),A(0,.90,.22),A(.215,.205,.21)),ell(ab(p),A(0,.80,.38),A(.135,.115,.12))),oreja(ab(p),(.125,1.05,.12),(.165,1.18,.09),.05,.014,.6))
    CR=['#ff9cc4','#cfa8f5','#92e2ff','#ffe58a'];S=[((0,1.09,.22),.075,0),((0,1.11,.09),.09,1),((.03,1.02,-.03),.1,2),((.04,.89,-.08),.1,3),((.04,.76,-.09),.092,0),((.04,.65,-.1),.075,1)];Q=[((0,.55,-.38),.07,0),((0,.5,-.47),.082,1),((0,.38,-.52),.08,2),((0,.26,-.52),.06,3),((0,.17,-.48),.035,0)]
    pelo=lambda p:np.minimum(U(.05,*[np.linalg.norm(p-A(*c),axis=-1)-r for c,r,_ in S]),U(.05,*[np.linalg.norm(p-A(*c),axis=-1)-r for c,r,_ in Q]))
    b=Bicho(lambda p:np.minimum(cu(p),pelo(p)))
    def pinta(m):
        o=ss(.004,-.004,pelo(m.v)-cu(m.v));T=S+Q;d=np.stack([np.linalg.norm(m.v-A(*c),axis=1)-r for c,r,_ in T],1);w=np.exp(-d*38);w/=w.sum(1,keepdims=True);m.bola('#ffd9e6',(0,.79,.42),(.14,.1,.12),.03);m.capa('#ffc2da',ss(.095,.075,m.y));m.bola('#ffb0c8',(.185,.845,.30),(.045,.035,.08),.03);m.capa('#ffc2da',ss(1.1,.8,np.linalg.norm((m.h-A(.15,1.1,.14))/A(.025,.06,.03),axis=1)));m.c=m.c*(1-o[:,None])+o[:,None]*(w@np.array([C(CR[k]) for _,_,k in T]));m.capa('#ffd257',ss(1.1,.85,np.linalg.norm((m.v-A(.17,.5,-.2))/A(.07,.045,.045),axis=1))*0);return m
    b.ojo(.13,.92,.062,'#8a62d8');[b.pega(b.liso,'#c9708c',s*.045,.82,.012,sube=.002) for s in(-1,1)];b.linea([(-.05,.755),(0,.742),(.05,.755)],.008,'#a8506c')
    for s in(-1,1):b.linea([(s*.165,.985),(s*.185,.99),(s*.197,.98)],.0065,'#2a1420')
    b.tinta.append(['h','#ffcb45',[0,1.16,.30],[.42,0,0],[.052,.27]]);return cierra(b,'#ffffff',pinta)
@bicho
def fenix():
    AL_=[(.13,.58,-.02,.46,.88,-.05,.09,.062),(.14,.55,-.03,.53,.74,-.06,.09,.062),(.15,.51,-.03,.53,.58,-.06,.085,.058),(.15,.47,-.03,.46,.44,-.05,.08,.052)];CO=[(0,-.05),(-.13,0),(.13,0),(-.24,.07),(.24,.07)]
    ala=lambda h:U(.035,*[cap(chato(h,A(*q[:3]),(1,1,.5)),A(*q[:3]),A(q[3],q[4],q[2]+(q[5]-q[2])/.5),q[6]*.8,q[7])*.6 for q in AL_]);cola=lambda p:U(.03,*[cap(chato(p,A(x*.25,.34,-.15),(1,.6,1)),A(x*.25,.34,-.15),A(x*1.25,(.20+y-.34)/.6+.34,-.60),.05,.062)*.6 for x,y in CO])
    b=Bicho(lambda p:U(.05,U(.08,ell(ab(p),A(0,.46,-.02),A(.195,.225,.2)),ell(ab(p),A(0,.79,.03),A(.185,.175,.175))),ala(ab(p)),cola(p),*[cap(p,A(x*.4,.94,.0),A(x,1.0+h_,-.07),.04,.014) for x,h_ in((0,.19),(-.09,.13),(.09,.13))],cap(ab(p),A(.075,.26,.0),A(.08,.06,.03),.03,.02),ell(ab(p),A(.08,.035,.06),A(.045,.03,.07))))
    def pinta(m):
        t=np.maximum(ss(.2,.62,m.x),ss(-.2,-.62,m.z));m.capa('#ff8a2a',ss(.0,.5,t));m.capa('#ffd447',ss(.55,.95,t));pl=ss(.55,.85,np.sin((m.y+m.x*.25)*46))*ss(.2,.26,m.x)*ss(.5,.4,m.x);m.capa('#e2431c',pl*.6);m.bola('#ffd863',(0,.43,.15),(.13,.19,.12),.03);m.capa('#ff9c2e',ss(.55,.85,np.sin(m.y*60)*np.cos(m.X*52))*ss(1.0,.85,np.linalg.norm((m.h-A(0,.43,.15))/A(.13,.19,.12),axis=1)));m.capa('#ffd447',ss(.99,1.1,m.y));m.capa('#f2a52a',ss(.22,.17,m.y)*ss(-.12,-.08,m.z));m.bola('#ffb35a',(.12,.745,.14),(.045,.03,.06),.03);return m
    b.ojo(.085,.82,.05,'#ffd447');b.tinta.append(['c','#ffc93c',[0,.765,.255],[1.75,0,0],[.05,.13]]);b.liso.append(['c','#d98a1f',[0,.735,.235],[1.9,0,0],[.036,.075]]);return cierra(b,'#f4552a',pinta,.036,((-.75,-.05,-.8),(.75,1.3,.45)))
@bicho
def ajolote():
    BR=[((.24,.70,.12),(.46,.92,.06)),((.27,.62,.12),(.54,.70,.05)),((.25,.54,.12),(.49,.48,.06))]
    br=lambda h:U(.02,*[U(.015,cap(h,A(*a),A(*c),.036,.022),*[ell(h,A(*a)+(A(*c)-A(*a))*t+A(0,.0,.02),A(.045,.045,.03)) for t in(.45,.72,1.)]) for a,c in BR]);ale=lambda p:U(.03,ell(p,A(0,.47,-.42),A(.03,.17,.24)),ell(p,A(0,.55,-.12),A(.026,.12,.22)))
    b=Bicho(lambda p:U(.05,U(.1,ell(ab(p),A(0,.41,-.1),A(.185,.16,.32)),cap(p,A(0,.42,-.3),A(0,.45,-.58),.1,.035)),ell(ab(p),A(0,.58,.18),A(.295,.215,.235)),br(ab(p)),ale(p),cap(ab(p),A(.15,.33,.05),A(.235,.24,.12),.042,.036),cap(ab(p),A(.14,.33,-.24),A(.23,.25,-.2),.042,.036)))
    def pinta(m):
        q=br(m.h);m.capa('#f2659f',ss(.02,-.005,q)*ss(.24,.3,m.x));m.capa('#c062ea',ss(.4,.5,m.x));m.capa('#ff9cc4',ss(.02,-.01,ale(m.v))*ss(.5,.56,m.y+ss(-.2,-.4,m.z)*.05)*ss(.08,.0,m.z)*ss(.05,.03,m.x));m.bola('#ffe3ec',(0,.37,.1),(.13,.1,.35),.03);m.bola('#ff8fb4',(.205,.535,.33),(.055,.035,.08),.02)
        for c in[(.1,.77,.13),(.05,.74,.02),(.13,.55,-.15),(.09,.54,-.28),(-.06,.76,.1)]:m.capa('#fff3a8',ss(.024,.014,np.linalg.norm(m.v-A(*c),axis=1)))
        return m
    b.ojo(.185,.625,.05);b.linea([(-.1,.545),(-.055,.525),(0,.53),(.055,.525),(.1,.545)],.009,'#7a2f4c');return cierra(b,'#ffbdd4',pinta)
# ---------- las que nacen de los huevos del pozo
@bicho
def topo():
    b=Bicho(lambda p:U(.05,U(.1,ell(ab(p),A(0,.36,-.03),A(.27,.31,.27)),ell(ab(p),A(0,.68,.06),A(.235,.215,.22))),U(.05,ell(ab(p),A(0,.63,.27),A(.12,.09,.11)),ell(ab(p),A(0,.64,.385),A(.06,.052,.05))),U(.03,cap(ab(p),A(.2,.44,.08),A(.3,.33,.2),.062,.07),ell(ab(p),A(.31,.31,.25),A(.085,.095,.05)),*[cap(ab(p),A(.31+d*.045,.26,.27),A(.31+d*.06,.185,.33),.022,.01) for d in(-1,0,1)]),ell(ab(p),A(.125,.045,.13),A(.095,.05,.14)),cap(p,A(0,.16,-.24),A(0,.14,-.4),.04,.02)))
    def pinta(m):
        m.bola('#a98aa0',(0,.33,.17),(.17,.21,.14),.05);m.capa('#ffb3b8',ss(.36,.385,m.z)*ss(.55,.58,m.y));m.capa('#ffb3b8',ss(.25,.275,m.x)*ss(.42,.36,m.y));m.capa('#fff0dc',ss(.27,.3,m.z)*ss(.225,.2,m.y)*ss(.2,.24,m.x));m.capa('#ffb3b8',ss(.085,.065,m.y)*ss(.02,.06,m.z));m.bola('#c98a9a',(.17,.62,.2),(.05,.035,.06),.03);return m
    b.ojo(.105,.735,.034);b.linea([(-.05,.555),(0,.54),(.05,.555)],.008,'#4a2f40')
    b.tinta+=[['s','#ffc93c',[0,.83,.035],[-.12,0,0],[.225,.12,.225]],['s','#e0a01f',[0,.79,.05],[-.12,0,0],[.262,.022,.275]],['s','#5b6476',[0,.875,.235],[0,0,0],[.062,.062,.045]]];b.liso+=[['s','#fff8c8',[0,.875,.268],[0,0,0],[.046,.046,.024]]];return cierra(b,'#6f5a74',pinta,.036)
@bicho
def dino():
    q=curva([(0,.3,-.18),(0,.2,-.38),(.05,.2,-.55),(.13,.3,-.64)],4)
    b=Bicho(lambda p:U(.06,U(.09,ell(ab(p),A(0,.36,-.04),A(.21,.23,.24)),cap(p,A(0,.45,.04),A(0,.66,.1),.13,.12)),U(.08,ell(ab(p),A(0,.82,.1),A(.225,.195,.21)),ell(ab(p),A(0,.755,.29),A(.165,.115,.14))),U(.03,cap(ab(p),A(.13,.2,.0),A(.145,.08,.05),.095,.075),ell(ab(p),A(.145,.045,.1),A(.08,.048,.115))),cap(ab(p),A(.17,.45,.1),A(.21,.38,.2),.045,.038),hilo(p,q,list(np.linspace(.13,.035,len(q))))))
    def pinta(m):
        m.bola('#d8f7c8',(0,.35,.16),(.14,.21,.14),.05);m.bola('#d8f7c8',(0,.69,.33),(.15,.05,.14),.04);m.bola('#ff9fa8',(.185,.76,.24),(.045,.03,.06),.03)
        for c,r in[((.13,.97,.0),.045),((.03,1.0,.1),.035),((.19,.45,-.12),.05),((.13,.52,-.15),.035),((.1,.26,-.32),.045),((.19,.86,-.02),.03)]:m.bola('#2f9c86',c,(r,r,r))
        return m
    b.ojo(.13,.865,.062,'#ff9a3c');[b.pega(b.liso,'#1f6f62',s*.05,.8,.012,sube=.002) for s in(-1,1)];b.linea([(-.1,.71),(-.05,.692),(0,.697),(.05,.692),(.1,.71)],.009,'#1f5f55');[b.pega(b.liso,'#ffffff',s*.07,.69,.015,esc=(.8,1.3,.5)) for s in(-1,1)]
    for y,z,r,a in[(1.05,.08,.055,-.1),(.99,-.06,.06,-.7),(.72,-.06,.05,-1.),(.55,-.2,.06,-1.),(.4,-.3,.055,-1.),(.31,-.42,.045,-.6)]:b.tinta.append(['c','#ffb03c',[0,y,z],[a,0,0],[r,.12]])
    b.tinta+=[['s','#fff4e0',[.09,1.03,.17],[0,0,-.35],[.085,.035,.085]],['s','#fff4e0',[.09,1.06,.17],[0,0,-.35],[.05,.03,.05]]];return cierra(b,'#4fc4a6',pinta,.038,((-.75,-.05,-.9),(.75,1.4,.75)))
@bicho
def cristalito():
    PU=[((0,.62,-.04),(0,1.16,-.06),.115,.03),((.16,.56,-.08),(.33,.98,-.14),.085,.024),((.1,.6,.0),(.17,.96,.04),.06,.018)]
    b=Bicho(lambda p:U(.03,U(.09,ell(ab(p),A(0,.42,.02),A(.31,.27,.27)),ell(ab(p),A(0,.3,.02),A(.33,.2,.28))),*[cap(ab(p),A(*a),A(*c),r,q) for a,c,r,q in PU],ell(ab(p),A(.14,.08,.12),A(.1,.085,.13)),cap(ab(p),A(.29,.4,.06),A(.38,.33,.12),.05,.045)))
    def pinta(m):
        t=ss(.15,.75,m.y);m.capa('#b47cf0',t*.8);m.capa('#ff9ce0',ss(.75,1.1,m.y));m.capa('#ffffff',ss(.985,1.0,np.sin(m.X*31+m.y*17)*.5+.5)*.55*ss(.5,.7,m.y));m.bola('#e6fbff',(0,.3,.24),(.16,.12,.12),.06);m.bola('#ff9fd0',(.21,.37,.22),(.05,.032,.06),.03)
        for c in[(.16,.6,.17),(-.1,.62,.2),(.25,.5,.05),(-.24,.48,.12)]:m.capa('#ffffff',ss(.026,.012,np.linalg.norm(m.v-A(*c),axis=1))*.9)
        return m
    b.ojo(.115,.455,.062,'#4a2f9a');b.linea([(-.045,.375),(-.02,.36),(.02,.36),(.045,.375)],.0085,'#3a2368');return cierra(b,'#74d4f7',pinta,.036)
if __name__=='__main__':
    os.makedirs('public/bichos',exist_ok=True);tot=0
    for k in sys.argv[1:] or Z:
        v,n,t,c,b=Z[k]();print(k,end=' ');o=pack(v,n,t,c);o['tinta']=b.tinta;o['liso']=b.liso;f=f'herramientas/modelos/bichos/{k}.json';json.dump(o,open(f,'w'),separators=(',',':'));tot+=os.path.getsize(f)
    print(tot)
