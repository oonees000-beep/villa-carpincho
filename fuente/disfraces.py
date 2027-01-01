# Disfraces de cuerpo entero: enterito con capucha, de una sola pieza suave, pintada, con vivos y costuras.
# Correr desde la raíz: python3 fuente/disfraces.py [nombres]  →  herramientas/modelos/disfraces/<nombre>.json
import sys,os
from bichos import *
AD=(AB-AA)/np.linalg.norm(AB-AA);LA=np.linalg.norm(AB-AA)
def cara(p):return bx(p,A(0,1.79,.80),A(.492,.322,.70),.26)
def vivo(p):return np.maximum(abs(cara(p)-.012)-.032,.0-p[...,2])
def puño(p):return abs(((p-AA)@AD)-LA*.80)-.042
def tobillo(p):return np.maximum(abs(p[...,1]-.315)-.04,abs(p[...,0])*0-1)
def panz(p):return (np.hypot(p[...,0]*1.05,(p[...,1]-.93)*.80)-.36)
class Traje(Bicho):
    def __init__(s,extra=None,frente=True,k=.055,puños=True,orejas=False,vivo_=True,gordo=.05,talon=True):
        s.extra=extra;s.puños=puños;s.o=dict(cab=([],[]),cue=([],[]));s.talon=talon;s.viv=vivo_
        def f(p):
            h=ab(p);d=torso(p)-gordo
            if not orejas:d=np.where(p[...,1]>2.1,smin(np.maximum(d,p[...,1]-2.30),bx(h,A(0,1.86,.0),A(.46,.41,.44),.33),.08),d)
            if frente:d=smin(d,ell(h,A(0,2.23,.19),A(.365,.205,.27)),.12)
            if extra is not None:d=smin(d,extra(p),k)
            if talon:d=np.minimum(d,smax(torso(p)-gordo-.022,abs(p[...,1]-.315)-.034,.025))
            d=smax(d,-cara(p),.035)
            if vivo_:d=np.minimum(d,smax(torso(p)-gordo-.026,vivo(p),.025))
            return d
        s.f=f;s.tinta,s.liso=s.o['cab']
        s.g=lambda p:np.minimum(brazo(p)-.045,smax(brazo(p)-.066,puño(p),.025)) if puños else brazo(p)-.045
    def en(s,q):s.tinta,s.liso=s.o[q];return s
def trajin(b,base,pinta,borde=None,st=.056,box=((-1.1,-.1,-1.35),(1.1,2.95,1.1)),sombra=.2):
    def P(v,n,br=False):
        m=M(v,n,base);m.br=br;pinta(m)
        if borde and not br:
            if b.viv:m.capa(borde,ss(.014,-.002,vivo(v))*ss(-.03,.01,v[:,2]))
            if b.talon:m.capa(borde,ss(.008,-.004,abs(v[:,1]-.315)-.036))
        if borde and br and b.puños:m.capa(borde,ss(.008,-.004,puño(ab(v))))
        m.sombra(sombra);k=1-.22*ss(.16,.02,np.linalg.norm((ab(v)-A(.46,1.16,.02))*A(1,.6,1),axis=1))*(0 if br else 1)-.14*ss(.12,.0,abs(v[:,1]-1.44))*ss(.0,.3,v[:,2])*(0 if br else 1);m.c=np.clip(m.c*k[:,None],0,1);return m.c
    v,n,t=mesh(b.f,*box,st);v[:,1]=np.maximum(v[:,1],-.02);v,n,t,c=refina(v,n,t,lambda v,n:P(v,n),b.f,2,.24)
    av,an,at=mesh(b.g,(.1,.45,-.35),(1.0,1.6,.55),.054);av,an,at,ac=refina(av,an,at,lambda v,n:P(v,n,True),b.g,2,.24);F=A(-1,1,1);k=len(v)
    V=np.vstack([v,av,av*F]);N=np.vstack([n,an,an*F]);T_=np.vstack([t,at+k,at[:,::-1]+k+len(av)]);CC=np.vstack([c,ac,P(av*F,an*F,True)]);return V,N,T_,CC,[k,k+len(av)],b
D_={}
def disfraz(f):D_['d'+f.__name__.lstrip('_')]=f;return f
def barriga(m,c,osc=None,r=0.):
    q=panz(m.v)-r;f=ss(.05,.14,m.v[:,2])*(0 if m.br else 1);m.capa(osc or c,ss(.022,.008,q)*f);m.capa(c,ss(.004,-.008,q)*f);return m
def garras(m,c,y=.17):m.capa(c,ss(.03,-.0,m.y-y+.05*0)*ss(-.02,.1,m.z)*(0 if m.br else 1));return m
# ---------- memes
OG=lambda h,tip=.05,r=.15,yy=2.62:oreja(h,(.27,2.30,-.03),(.375,yy,-.09),r,tip,.55)
def capucha_gato(b,iris,x=.185,r=.135,y=2.285,nar='#e07f8c'):
    b.en('cab');b.ojo(x,y,r,iris);b.nariz(2.17,.036,nar,(1.25,.85,.7))
IN=lambda m,c='#f0a5ad',a=(.315,2.445,.02),r=(.062,.105,.07):m.capa(c,ss(1.15,.85,np.linalg.norm((m.h-A(*a))/A(*r),axis=1))*ss(.1,.35,m.n[:,2]))
@disfraz
def meimei():
    b=Traje(lambda p:np.minimum(OG(ab(p)),ell(p,A(0,.68,-.55),A(.17,.15,.14))))
    def pinta(m):
        r='#84531f';x,y,z=m.x,m.y,m.z
        if m.br:m.capa(r,ss(.45,.75,np.sin(y*27+x*6))*ss(.22,.10,z-.1*(1.2-y))*.95)
        else:
            m.capa(r,ss(.45,.75,np.sin(y*24+.6-abs(x)*4))*ss(.24,.36,np.where(z>.1,x*1.02+.06,.5))*ss(1.42,1.36,y));m.capa(r,ss(.45,.75,np.sin(y*24+x*5))*ss(1.5,1.6,y)*ss(2.16,2.1,y)*ss(.12,-.05,z))
            m.capa(r,ss(.5,.8,np.cos(x*30))*ss(2.33,2.37,y)*ss(.34,.26,z)*ss(-.25,-.12,z)*ss(.25,.22,x));m.bola('#84531f',(0,.68,-.62),(.19,.07,.1));m.bola('#f7e9d0',(0,2.13,.5),(.17,.075,.14));m.bola('#f7e9d0',(.185,2.285,.42),(.165,.165,.18),.03);IN(m)
        barriga(m,'#f7e9d0','#b98242');return garras(m,'#f7e9d0',.16)
    capucha_gato(b,'#c98a1f');return trajin(b,'#cf9450',pinta,'#8f5a26')
@disfraz
def leomei():
    q=curva([(0,.62,-.48),(.12,.52,-.72),(.34,.66,-.9),(.40,.98,-.92),(.28,1.22,-.86)]);b=Traje(lambda p:np.minimum(oreja(ab(p),(.28,2.34,-.03),(.33,2.44,-.06),.14,.11,.55),hilo(p,q,.125)));rn=np.random.default_rng(8);S=[]
    for i in range(6000):
        c=A(rn.uniform(-.75,.75),rn.uniform(.35,2.25),rn.uniform(-.75,.6))
        if abs(float((torso(c[None])-.05)[0]))<.03 and panz(c[None])[0]>.1 and all(np.linalg.norm(c-e)>.20 for e in S):S.append(c)
    for i in range(2500):
        c=A(rn.uniform(.3,.8),rn.uniform(.65,1.4),rn.uniform(-.2,.35))
        if abs(float((brazo(c[None])-.045)[0]))<.03 and all(np.linalg.norm(c-e)>.17 for e in S):S.append(c);S.append(c*A(-1,1,1))
    def pinta(m):
        d=np.full(len(m.v),9.)
        for c in S:
            e=m.v-c;d=np.minimum(d,np.linalg.norm(e,axis=1))
        m.capa('#5a5c69',ss(.074,.058,d));m.capa('#b3b5bf',ss(.043,.028,d))
        if not m.br:z=m.v[:,2];m.capa('#5a5c69',ss(.3,.6,np.sin(m.v[:,1]*17+z*4))*ss(-.62,-.72,z));m.capa('#4a4c58',ss(1.12,1.17,m.y)*ss(-.6,-.7,z));m.bola('#ffffff',(0,2.13,.5),(.17,.075,.14));m.bola('#ffffff',(.185,2.285,.42),(.165,.165,.18),.03);IN(m,a=(.31,2.40,.02),r=(.06,.065,.07))
        barriga(m,'#ffffff','#b3b5bf');return m
    capucha_gato(b,'#9fc7b4');return trajin(b,'#e6e8ed',pinta,'#6b6d7a')
@disfraz
def llora():
    q=curva([(0,.62,-.48),(.1,.6,-.68),(.24,.78,-.8),(.2,1.02,-.78)]);b=Traje(lambda p:np.minimum(OG(ab(p)),hilo(p,q,.075)))
    def pinta(m):
        if not m.br:m.bola('#cfe9f7',(.185,2.285,.42),(.17,.17,.18),.03);IN(m)
        return barriga(m,'#ffffff','#d5dde4')
    capucha_gato(b,'#64b7e6');b.f0=b.f
    for s in(-1,1):b.linea([(s*.175,2.18),(s*.20,2.12)],.038,'#6fcdf5');b.liso+=[['t','#6fcdf5',[[s*.21,2.13,.545],[s*.335,2.06,.505],[s*.435,1.92,.47],[s*.465,1.74,.42]],.036]];b.tinta+=[['s','#6fcdf5',[s*.47,1.66,.415],[0,0,0],[.058,.082,.05]]];b.liso+=[['s','#ffffff',[s*.45,1.685,.462],[0,0,0],[.014,.02,.008]]]
    b.en('cue')
    for x,y in((-.27,1.16),(.30,1.02),(.12,.62)):b.pega(b.tinta,'#6fcdf5',x,y,.045,esc=(.85,1.3,.5));b.pega(b.liso,'#ffffff',x,y,.012,o=(-.012,.018),sube=.024)
    return trajin(b,'#f3f1ef',pinta,'#a9cfe4')
@disfraz
def popcat():
    q=curva([(0,.62,-.48),(.1,.6,-.68),(.24,.8,-.8),(.22,1.08,-.78)]);b=Traje(lambda p:np.minimum(OG(ab(p)),hilo(p,q,.075)))
    def pinta(m):
        g='#8d857e'
        if not m.br:m.bola(g,(0,2.42,.05),(.17,.12,.26));m.bola(g,(.35,2.45,-.05),(.16,.25,.17));m.capa(g,ss(-.56,-.62,m.z)*ss(.5,.6,m.y));m.bola(g,(0,1.05,-.5),(.24,.3,.2));IN(m)
        else:m.bola(g,(.5,1.2,-.02),(.2,.16,.2))
        return barriga(m,'#ffffff','#c9c1b9')
    b.en('cab');b.ojo(.19,2.29,.088,'#a8c04a');b.nariz(2.185,.036,'#e07f8c',(1.25,.85,.7))
    for s in(-1,1):
        for y,e in((2.21,.05),(2.165,-.02)):p,n=b.piel(s*.27,y);b.liso.append(['t','#ffffff',[p.round(4).tolist(),(p+A(s*.14,e*.6,.02)).round(4).tolist(),(p+A(s*.27,e-.015,-.02)).round(4).tolist()],.008])
    return trajin(b,'#ddd7d1',pinta,'#a3203c')
def _shiba(cre,base,osc,mira,cola,vivo_c):
    b=Traje(lambda p:np.minimum(np.minimum(OG(ab(p),.045,.155,2.68),smin(ell(ab(p),A(0,2.165,.44),A(.165,.095,.13)),ell(ab(p),A(0,2.185,.54),A(.09,.06,.06)),.04)),cola(p)))
    def pinta(m):
        if not m.br:
            m.bola(cre,(0,2.13,.5),(.2,.10,.2));m.bola(cre,(.15,2.40,.32),(.062,.034,.1));IN(m,'#f3c9b0',a=(.32,2.47,.02),r=(.055,.12,.07));m.capa(cre,ss(.09,.05,np.hypot(m.y-.93,m.z+.62))*ss(-.52,-.58,m.z))
        barriga(m,cre,osc,.02);return garras(m,cre,.17)
    b.en('cab');b.ojo(.17,2.29,.076,None,'#ffffff' if mira else None,(.36,.02) if mira else (0,0),.95 if mira else 1.05);b.nariz(2.225,.056);b.linea([(-.1,2.125),(-.05,2.112),(0,2.128),(.05,2.112),(.11,2.135)],.0105);return b,pinta
@disfraz
def doge():
    q=[(0,.93+np.sin(a)*(.17-.017*i),-.60+np.cos(a)*(.17-.017*i)) for i,a in enumerate(np.linspace(-1.7,3.4,11))]
    b,pinta=_shiba('#fff4e0','#e6a854','#c98a3c',1,lambda p:hilo(p,q,[.115]*7+[.105,.095,.08,.06],.04),None);b.en('cue');b.tinta+=[['o','#d23a4a',[0,1.455,.05],[1.62,0,0],[.45,.052]],['s','#ffc93c',[0,1.36,.515],[0,0,0],[.062,.062,.05]]];b.liso+=[['s','#fff2b8',[-.018,1.38,.56],[0,0,0],[.014,.018,.006]],['s','#a86e10',[0,1.342,.56],[0,0,0],[.012,.012,.006]]];return trajin(b,'#e6a854',pinta,'#fff4e0')
@disfraz
def cheems():
    q=[(0,.86+np.sin(a)*(.15-.015*i),-.58+np.cos(a)*(.15-.015*i)) for i,a in enumerate(np.linspace(-1.7,3.4,11))]
    b,pinta=_shiba('#fff8e8','#f1ca8c','#d9aa62',0,lambda p:hilo(p,q,[.105]*7+[.1,.09,.075,.055],.04),None);b.en('cue');Y,ZZ=1.0,.60
    b.tinta+=[['s','#e39a45',[0,Y+.055,ZZ],[0,0,0],[.20,.105,.15]],['s','#7a4226',[0,Y+.005,ZZ],[0,0,0],[.205,.045,.155]],['s','#d98f3f',[0,Y-.05,ZZ],[0,0,0],[.19,.06,.145]],['s','#6cc455',[0,Y+.03,ZZ],[0,0,0],[.212,.022,.162]]];b.liso+=[['s','#fff3d6',[x,Y+.135-abs(x)*.35,ZZ+.055+abs(x)*.1],[.5,0,.4],[.014,.008,.009]] for x in(-.09,-.03,.04,.1)]
    return trajin(b,'#f1ca8c',pinta,'#fff8e8')
@disfraz
def punch():
    q=curva([(0,.6,-.46),(.12,.44,-.72),(.36,.42,-.88),(.5,.66,-.86),(.42,.82,-.8)]);oj=lambda h:ell(h,A(.50,2.0,-.06),A(.10,.19,.16))
    b=Traje(lambda p:U(.03,oj(ab(p)),hilo(p,q,.06),*[cap(p,A(x*.6,2.36,.12),A(x*1.5,2.60,.06),.085,.04) for x in(-.13,0,.13)]))
    def pinta(m):
        if m.br:return m.capa('#f3c5b0',ss(.0,.05,((m.h-AA)@AD)-LA*.84))
        m.bola('#f3c5b0',(.53,2.0,.02),(.09,.135,.12));fa=np.min([np.linalg.norm((m.h-A(.105,2.27,.4))/A(.13,.115,.24),axis=1),np.linalg.norm((m.h-A(0,2.17,.4))/A(.18,.08,.24),axis=1)],0);m.capa('#f3c5b0',ss(1.05,.95,fa));m.bola('#ee9f98',(.21,2.19,.4),(.05,.035,.1),.03);barriga(m,'#dcc3a4','#8f6c4c');return garras(m,'#f3c5b0',.16)
    b.en('cab');b.ojo(.112,2.285,.072,'#6b3f22')
    for s in(-1,1):b.pega(b.liso,'#a8685a',s*.022,2.185,.013);b.linea([(s*.06,2.385),(s*.11,2.385),(s*.155,2.365)],.010,'#8a5f48')
    b.linea([(-.05,2.135),(0,2.148),(.05,2.135)],.009,'#7a3a30');b.en('cue');O='#dc7430';K_='#ffdcb8'
    b.tinta+=[['s',O,[.05,.90,.585],[0,0,0],[.135,.15,.10]],['s',O,[.05,1.105,.585],[0,0,0],[.125,.115,.10]],['s',O,[-.09,.98,.60],[0,0,.8],[.05,.10,.05]],['s',O,[.19,.98,.60],[0,0,-.8],[.05,.10,.05]],['s',O,[-.03,.765,.63],[0,0,.3],[.055,.08,.065]],['s',O,[.13,.765,.63],[0,0,-.3],[.055,.08,.065]]]
    b.liso+=[['s',K_,[.05,1.09,.655],[0,0,0],[.088,.075,.04]],['s',K_,[.05,.90,.655],[0,0,0],[.078,.09,.036]]]+[['s','#1c0f0b',[.05+s*.036,1.115,.692],[0,0,0],[.015,.018,.01]] for s in(-1,1)]+[['s','#5a2a18',[.05,1.085,.697],[0,0,0],[.018,.012,.01]],['t','#5a2a18',[[.022,1.06,.69],[.05,1.05,.695],[.078,1.06,.69]],.006]]
    return trajin(b,'#a8835f',pinta,'#7c5c3f')
@disfraz
def moodeng():
    b=Traje(lambda p:U(.05,ell(ab(p),A(.31,2.44,-.04),A(.085,.105,.055)),ell(ab(p),A(0,2.20,.42),A(.29,.125,.20)),ell(ab(p),A(.10,2.275,.55),A(.052,.036,.04)),cap(p,A(0,.66,-.5),A(0,.52,-.62),.055,.035)))
    def pinta(m):
        if not m.br:
            m.bola('#a98d9a',(0,2.17,.46),(.3,.115,.24),.05);m.bola('#ee9aa6',(.26,2.19,.42),(.06,.045,.12),.03);m.bola('#d9a0a8',(.31,2.445,.0),(.05,.068,.04))
            for c,r in[((-.14,2.40,.2),(.07,.035,.055)),((-.16,2.235,.55),(.055,.025,.05)),((.2,1.25,-.36),(.05,.09,.07)),((-.3,1.0,-.38),(.05,.10,.08))]:m.capa('#ffffff',ss(1.15,.9,np.linalg.norm((m.v-A(*c))/A(*r),axis=1))*.9)
        barriga(m,'#dcb4bb','#6a6070');return garras(m,'#c79ba4',.15)
    b.en('cab');b.ojo(.215,2.345,.066,'#5a3a30')
    for s in(-1,1):b.pega(b.liso,'#4a3a46',s*.10,2.29,.02,sube=.004,esc=(1,.8,.6))
    return trajin(b,'#857a88',pinta,'#6a6070')
@disfraz
def banana():
    HJ=[(np.sin(a),np.cos(a)) for a in(.55,1.75,3.14,4.53,5.73)]
    def hoja(p):
        d=9
        for sx,cz in HJ:c=A(sx*.42,1.40,.02+cz*.40);e=A(sx*.72,1.12,.02+cz*.70);d=np.minimum(d,cap(chato(p,c,(1,.3,1)),c,A(e[0],c[1]+(e[1]-c[1])/.3,e[2]),.24,.06)*.3)
        return d
    b=Traje(lambda p:U(.05,cap(p,A(0,2.24,-.02),A(.05,2.70,-.08),.36,.12),cap(p,A(.05,2.70,-.08),A(.09,2.92,-.10),.095,.075),hoja(p)),frente=False,k=.05)
    def pinta(m):
        if m.br:return m.capa('#eba85c',ss(.0,.05,((m.h-AA)@AD)-LA*.84))
        m.capa('#eeb52c',ss(.6,.92,np.cos(np.arctan2(m.v[:,0]-.03,m.v[:,2]+.03)*5))*ss(2.15,2.25,m.y)*.8);m.capa('#eeb52c',ss(.6,.92,np.cos(np.arctan2(m.X,m.z)*6))*ss(1.1,1.0,m.y)*.45);m.capa('#fff3b0',ss(.02,-.01,hoja(m.v))*ss(-.1,.3,-m.n[:,1]));m.capa('#7a5226',ss(2.83,2.86,m.y));m.capa('#b9a02c',ss(2.68,2.78,m.y)*ss(2.86,2.83,m.y)*.8)
        for c in[(.16,.86,.45),(-.2,.72,.42),(.05,.62,.5),(-.12,1.02,.46),(.3,.98,-.3),(-.2,.9,-.42)]:m.capa('#a8741c',ss(1.2,.8,np.linalg.norm((m.v-A(*c))/A(.022,.045,.09),axis=1)))
        return garras(m,'#eba85c',.16)
    return trajin(b,'#ffd83a',pinta,'#e2ad20')
@disfraz
def pinguito():
    pl=lambda p:.05*(noise(p*8.5+3)-.5);cu=lambda p:U(.12,cap(p,A(0,.62,-.01),A(0,1.16,.0),.56,.50))-pl(p)
    b=Traje(lambda p:np.minimum(np.maximum(cu(p),p[...,1]-1.44),hilo(p,[(0,2.23,.42),(0,2.22,.58),(0,2.14,.72)],[.10,.06,.028])),k=.06,talon=False)
    def pinta(m):
        q=noise(m.v*8.5+3);l=(1 if m.br else ss(1.46,1.38,m.y));m.c=m.c*(1-l*(1-(.82+.38*q)))[:,None] if m.br else m.c*(1+l*((.82+.38*q)-1))[:,None]
        if not m.br:m.capa('#4b4149',ss(1.42,1.50,m.y));m.capa('#2f2930',ss(.46,.52,m.z)*ss(2.0,2.1,m.y));m.capa('#e08a5a',ss(.46,.52,m.z)*ss(2.215,2.18,m.y)*ss(2.08,2.12,m.y));m.capa('#3a343a',ss(.17,.13,m.y))
        return m
    b.en('cab');b.ojo(.17,2.31,.052);return trajin(b,'#86634a',pinta,'#33292f',.058)
# ---------- los de siempre
@disfraz
def dino():
    PU=[(2.50,.0,.10),(2.36,-.28,.11),(2.08,-.43,.11),(1.72,-.43,.11),(1.36,-.47,.12),(1.02,-.53,.13),(.68,-.68,.11),(.42,-.92,.085)]
    q=curva([(0,.60,-.38),(0,.44,-.68),(.03,.26,-.94),(.08,.16,-1.16)]);pu=lambda p:np.minimum.reduce([cap(chato(p,A(0,y,z),(.45,1,1)),A(0,y-.02*0,z+.0),A(0,y+(.13 if y>2.3 else .06),z-(.03 if y>2.4 else .13)),r,.02)*.45*1.6 for y,z,r in PU])
    b=Traje(lambda p:U(.03,hilo(p,q,list(np.linspace(.25,.05,len(q)))),pu(p),ell(ab(p),A(.19,2.42,.16),A(.13,.13,.13))))
    def pinta(m):
        if not m.br:
            cb=panz(m.v);f=ss(.05,.14,m.v[:,2]);barriga(m,'#e2f3a4','#4a9a3a',.01);m.capa('#c3dd7c',ss(.55,.85,np.sin(m.y*40))*ss(.0,-.02,cb)*f);m.capa('#ff9a3c',ss(.012,-.004,pu(m.v)))
            for c in[(.36,1.2,-.28),(.42,.82,-.25),(.28,1.5,-.36),(.35,2.0,-.3),(.3,.62,-.4),(.44,1.75,-.05)]:m.bola('#4fa03e',c,(.075,.075,.12))
        else:m.bola('#4fa03e',(.56,1.08,-.08),(.07,.07,.1))
        return garras(m,'#4fa03e',.13)
    b.en('cab')
    for s in(-1,1):b.pega(b.tinta,'#ffffff',s*.205,2.43,.098,esc=(1,1.05,.5));b.pega(b.liso,'#190e0b',s*.205,2.43,.058,sube=.034,esc=(1,1.1,.5));b.pega(b.liso,'#ffffff',s*.205,2.43,.02,o=(.018,.022),sube=.06);b.pega(b.liso,'#3a7a2c',s*.055,2.245,.016)
    for x in(-.27,-.18,-.09,0,.09,.18,.27):b.tinta.append(['c','#ffffff',[x,2.055-abs(x)*.10,.555-abs(x)*.34],[3.14,0,0],[.036,.09]])
    b.en('cue')
    for s in(-1,1):
        for i in(-1,0,1):b.tinta.append(['s','#fff6dc',[s*.262+i*.075,.07,.36-abs(i)*.03],[0,0,0],[.028,.03,.04]])
    return trajin(b,'#66bd4e',pinta,'#4fa03e',.054)
@disfraz
def tibu():
    q=curva([(0,.62,-.40),(0,.56,-.68),(0,.6,-.92)]);al=lambda p:np.minimum.reduce([cap(chato(p,A(0,1.2,-.5),(.4,1,1)),A(0,1.18,-.42),A(0,1.52,-.80),.21,.035)*.4*1.7,cap(chato(p,A(0,.8,-.95),(.4,1,1)),A(0,.6,-.9),A(0,.98,-1.12),.10,.03)*.4*1.7,cap(chato(p,A(0,.8,-.95),(.4,1,1)),A(0,.58,-.9),A(0,.34,-1.06),.085,.03)*.4*1.7])
    b=Traje(lambda p:U(.05,hilo(p,q,list(np.linspace(.22,.085,len(q)))),al(p),ell(ab(p),A(0,2.27,.36),A(.27,.14,.24))))
    def pinta(m):
        w='#f4f8fb'
        if m.br:return m.capa(w,ss(.02,-.06,m.n[:,1]*.4+.0)*ss(.0,.3,m.z)*0)
        lin=.335+.05*np.sin(m.y*3);m.capa(w,ss(.016,-.010,m.x-lin)*ss(.1,.16,m.v[:,2])*ss(1.52,1.48,m.y)*ss(.30,.34,m.y));
        for i,y in enumerate((1.62,1.70,1.78)):m.capa('#4b6d90',ss(.016,.006,abs(m.y-y-.02))*ss(.40,.44,m.x)*ss(.06,.02,m.z)*ss(-.16,-.12,m.z))
        return m
    b.en('cab');b.ojo(.265,2.33,.062)
    for i in range(9):x=(i-4)*.072;b.tinta.append(['c','#ffffff',[x,2.07-abs(x)*.10,.575-abs(x)*.38],[3.14,0,0],[.036,.105]])
    for i in range(7):x=(i-3)*.078;b.tinta.append(['c','#ffffff',[x,1.525+abs(x)*.12,.60-abs(x)*.40],[0,0,0],[.034,.085]])
    b.linea([(-.05,2.30),(-.075,2.29)],.008,'#4b6d90');b.linea([(.05,2.30),(.075,2.29)],.008,'#4b6d90');return trajin(b,'#6b91b8',pinta,'#4b6d90',.054)
@disfraz
def abeja():
    b=Traje(lambda p:cap(p,A(0,.66,-.5),A(0,.60,-.74),.11,.02),frente=False,puños=False)
    def pinta(m):
        N_='#33302c'
        if m.br:return m.capa(N_,ss(.10,.14,((m.h-AA)@AD)))
        m.capa(N_,ss(-.12,.12,np.sin(m.y*15.2+.9))*ss(1.36,1.33,m.y)*ss(.36,.39,m.y));m.capa(N_,ss(.30,.27,m.y));m.capa(N_,ss(-.62,-.66,m.z));return m
    b.en('cab')
    for s in(-1,1):b.tinta+=[['t','#33302c',[[s*.14,2.22,.1],[s*.17,2.46,.14],[s*.25,2.60,.2],[s*.33,2.63,.26]],.026],['s','#ffd23c',[s*.355,2.635,.275],[0,0,0],[.078,.078,.078]]];b.liso.append(['s','#fff3b0',[s*.355-.022,2.665,.34],[0,0,0],[.018,.02,.01]])
    b.en('cue')
    for i in range(14):a=i*.4488;b.tinta.append(['s','#fff6d6',[np.sin(a)*.44,1.44+.012*(i%2),.045+np.cos(a)*.47],[0,0,0],[.12,.095,.12]])
    for s in(-1,1):b.tinta+=[['a','#e4f6fd',[s*.12,1.20,-.52],[0,s*-.35,s*.35],[s,.62]],['a','#d3eef9',[s*.12,1.05,-.52],[0,s*-.35,s*-.35],[s,.42]]]
    return trajin(b,'#ffd23c',pinta,'#33302c',.054)
@disfraz
def unicor():
    CR=['#ff9cc4','#cfa8f5','#92e2ff','#ffe58a'];S=[((.0,2.45,.30),.12,0),((.02,2.52,.14),.135,1),((.02,2.50,-.06),.15,2),((.02,2.36,-.26),.16,3),((.02,2.14,-.41),.155,0),((.02,1.90,-.46),.14,1),((.02,1.68,-.46),.115,2)];Q=[((0,.72,-.55),.12,0),((0,.62,-.70),.15,1),((.02,.44,-.80),.15,2),((.04,.26,-.82),.12,3),((.05,.12,-.78),.07,0)]
    pelo=lambda p:np.minimum(U(.07,*[np.linalg.norm(p-A(*c),axis=-1)-r for c,r,_ in S]),U(.07,*[np.linalg.norm(p-A(*c),axis=-1)-r for c,r,_ in Q]));b=Traje(lambda p:np.minimum(oreja(ab(p),(.27,2.34,-.02),(.33,2.60,-.07),.10,.03,.6),pelo(p)),k=.02)
    def pinta(m):
        if m.br:return m.capa('#ffc2da',ss(.0,.05,((m.h-AA)@AD)-LA*.84))
        o=ss(.006,-.006,pelo(m.v));T_=S+Q;d=np.stack([np.linalg.norm(m.v-A(*c),axis=1)-r for c,r,_ in T_],1);w=np.exp(-d*24);w/=w.sum(1,keepdims=True);IN(m,'#ffc2da',a=(.305,2.45,.02),r=(.045,.10,.06));barriga(m,'#ffe6f0','#f5b9d2');m.bola('#ffb0c8',(.26,2.19,.40),(.055,.035,.1),.03);garras(m,'#ffc2da',.17);m.c=m.c*(1-o[:,None])+o[:,None]*(w@np.array([C(CR[k]) for _,_,k in T_]));return m
    b.en('cab');b.ojo(.205,2.27,.085,'#8a62d8');b.tinta.append(['h','#ffcb45',[0,2.68,.40],[.38,0,0],[.078,.44]]);return trajin(b,'#ffffff',pinta,'#ffb7d2')
@disfraz
def astro():
    b=Traje(None,frente=False,gordo=.062,orejas=False)
    def pinta(m):
        g='#8d95a5'
        if m.br:m.capa('#ff8a3c',ss(.008,-.004,abs(((m.h-AA)@AD)-LA*.45)-.03));m.capa(g,ss(.0,.04,((m.h-AA)@AD)-LA*.86));return m
        m.capa(g,ss(.19,.17,m.y));m.capa('#dfe4ec',ss(.010,.0,abs(m.X))*ss(.1,.2,m.z)*ss(1.44,1.4,m.y));m.capa('#c9d0db',ss(.012,.003,abs(m.y-.62))*ss(.3,.34,m.y));m.capa('#c9d0db',ss(.012,.003,abs(m.x-.33))*ss(.45,.5,m.y)*ss(1.4,1.35,m.y)*ss(.0,.1,m.z));return m
    b.en('cab');b.tinta+=[['o','#c9d1da',[0,1.80,.47],[.06,0,0],[.43,.062,1.06,.88]]]
    for s in(-1,1):b.tinta+=[['y','#ff8a3c',[s*.505,1.86,-.02],[0,0,1.5708],[.135,.125,.11]],['y','#ffffff',[s*.565,1.86,-.02],[0,0,1.5708],[.075,.075,.04]]]
    b.tinta+=[['y','#8d95a5',[.565,2.12,-.02],[0,0,0],[.014,.018,.42]],['s','#ff5d73',[.565,2.36,-.02],[0,0,0],[.055,.055,.055]]];b.liso+=[['s','#ffffff',[.545,2.385,.03],[0,0,0],[.014,.014,.008]]]
    b.en('cue');b.tinta+=[['o','#c9d1da',[0,1.455,.05],[1.6,0,0],[.455,.065]],['b','#dfe5ee',[0,1.05,.545],[-.03,0,0],[.50,.35,.13,.05]],['b','#eef2f7',[0,1.08,-.66],[0,0,0],[.76,.92,.36,.13]],['b','#ff8a3c',[0,1.38,-.68],[0,0,0],[.5,.10,.38,.04]]]+[['y','#8d95a5',[s*.2,.60,-.66],[0,0,0],[.08,.12,.12]] for s in(-1,1)]+[['t','#8d95a5',[[s*.34,1.25,-.5],[s*.5,1.3,-.2],[s*.4,1.2,.3],[s*.25,1.1,.5]],.032] for s in(-1,1)]
    b.liso+=[['s',c,[x,1.125,.615],[0,0,0],[.036,.036,.02]] for x,c in((-.14,'#ff5d73'),(-.045,'#ffd23c'),(.05,'#5fbf4a'))]+[['b','#3fa9e0',[-.045,1.0,.615],[0,0,0],[.29,.09,.02,.01]],['b','#bfeaff',[-.12,1.015,.627],[0,0,0],[.09,.03,.006,.003]],['y','#c9d1da',[.17,1.06,.625],[1.5708,0,0],[.045,.045,.03]]]
    return trajin(b,'#f4f6fa',pinta,'#ff8a3c')
@disfraz
def esque():
    b=Traje(None,frente=False)
    seg=lambda p,a,c,r:cap(p,A(*a),A(*c),r,r)
    def hu(p,br):
        h=ab(p);Zz=lambda q:np.stack([q[...,0],q[...,1],q[...,2]*0],-1);q=Zz(h);d=9
        if br:
            t=((h-AA)@AD);u=h-AA-t[...,None]*AD;ang=np.abs(u[:,0]*AD[1]-u[:,1]*AD[0]);d=smax(ang-.032-.022*ss(.10,.0,np.minimum(abs(t-.10),abs(t-LA*.72))),np.maximum(.08-t,t-LA*.74),.02);return np.where(h[:,2]>.0,d,9)
        d=seg(q,(0,.70,0),(0,1.36,0),.038)
        for y,a in((1.27,.27),(1.14,.30),(1.01,.26)):
            for i in range(5):t0,t1=i/5,(i+1)/5;d=np.minimum(d,seg(q,(a*t0,y-.02*np.sin(t0*3)+.0-.07*t0*t0,0),(a*t1,y-.02*np.sin(t1*3)-.07*t1*t1,0),.030))
        d=np.minimum(d,ell(q,A(.09,.66,0),A(.13,.075,1)));d=np.minimum(d,seg(q,(.245,.52,0),(.25,.26,0),.030))
        for y in(.52,.25):d=np.minimum(d,np.minimum(np.linalg.norm(q-A(.222,y,0),axis=-1),np.linalg.norm(q-A(.272,y,0),axis=-1))-.042)
        return d
    def pinta(m):
        q=hu(m.v,m.br);f=ss(-.02,.06,m.v[:,2]) if not m.br else 1;m.capa('#8f8fa8',ss(.020,.010,q)*f*.6);m.capa('#f8f5ec',ss(.007,-.005,q)*f)
        if not m.br:
            z=m.v[:,2]<0;q2=seg(np.stack([m.x*1,m.y,m.x*0],-1),(0,.6,0),(0,1.4,0),.04);q3=np.stack([m.x,m.y*0,m.x*0],-1);d=np.minimum(q2,np.maximum(abs(((m.y-.62)%.13)-.065)-.028,np.maximum(m.x-.10,np.maximum(.6-m.y,m.y-1.38))));m.capa('#f8f5ec',ss(.007,-.005,d)*z)
        return m
    b.en('cab')
    for s in(-1,1):b.pega(b.liso,'#f8f5ec',s*.17,2.19,.07,esc=(1,.7,.25));b.pega(b.liso,'#262633',s*.17,2.19,.042,sube=.012,esc=(1,.75,.25))
    return trajin(b,'#2b2b3a',pinta,'#4a4a60')
@disfraz
def ninja():
    b=Traje(lambda p:np.maximum(torso(p)-.085,np.maximum(abs(p[...,1]-2.135-.02)-.045,-9)),frente=False,k=.01,vivo_=False)
    def pinta(m):
        r='#e23f4f'
        if m.br:return m.capa('#1f202c',ss(.4,.7,np.sin(((m.h-AA)@AD)*60))*ss(LA*.38,LA*.42,((m.h-AA)@AD))*ss(LA*.76,LA*.72,((m.h-AA)@AD)))
        m.capa(r,ss(.012,-.006,abs(m.y-2.155)-.046));m.capa('#1f202c',ss(.016,.006,abs(m.X-.16+(1.40-m.y)*.42))*ss(.1,.2,m.z)*ss(.86,.9,m.y)*ss(1.44,1.4,m.y));m.capa('#1f202c',ss(.4,.7,np.sin(m.y*52))*ss(.30,.28,m.y)*ss(.1,.14,m.y));return m
    b.en('cab');b.tinta+=[['b','#cfd6df',[0,2.155,.50],[-.1,0,0],[.25,.105,.05,.025]],['s','#2f3040',[0,1.62,.56],[0,0,0],[.36,.17,.33]]]+[['r','#e23f4f',[s*.09,1.98,-.53],[.18,0,s*.25],[.13,.5]] for s in(-1,1)]+[['s','#e23f4f',[0,2.155,-.52],[0,0,0],[.09,.065,.06]]];b.liso+=[['s','#7b8494',[x,2.155,.53],[0,0,0],[.012,.012,.008]] for x in(-.1,.1)]+[['s','#7b8494',[0,2.155,.53],[0,0,0],[.03,.03,.006]]]
    b.en('cue');b.tinta+=[['o','#e23f4f',[0,.76,.01],[1.5708,0,0],[.515,.052]],['s','#e23f4f',[.12,.76,.52],[0,0,0],[.075,.06,.05]],['r','#e23f4f',[.09,.60,.53],[-.08,0,-.15],[.10,.30]],['r','#c8303f',[.19,.61,.51],[-.08,0,.2],[.10,.28]],['y','#1c1d28',[.06,1.15,-.58],[0,0,.7],[.042,.036,1.15]],['y','#ffc93c',[-.26,1.53,-.58],[0,0,.7],[.10,.10,.035]],['y','#e23f4f',[-.34,1.63,-.58],[0,0,.7],[.036,.04,.24]],['s','#ffc93c',[-.42,1.72,-.58],[0,0,0],[.045,.045,.045]]];return trajin(b,'#333548',pinta,'#e23f4f')
@disfraz
def robot():
    b=Traje(None,frente=False,gordo=.06)
    def pinta(m):
        g='#5b6476'
        if m.br:t=((m.h-AA)@AD);m.capa(g,ss(.01,-.004,abs(t-LA*.42)-.045));m.capa('#8d99ab',ss(.01,.0,abs(t-LA*.42)-.012));m.capa(g,ss(.0,.04,t-LA*.86));return m
        m.capa(g,ss(.19,.17,m.y));m.capa('#93a2b6',ss(.012,.002,abs(m.y-.66)));m.capa('#93a2b6',ss(.012,.002,abs(m.x-.36))*ss(.66,.7,m.y)*ss(1.42,1.38,m.y));m.capa('#93a2b6',ss(.012,.002,abs(m.y-2.14))*ss(.35,.2,m.z));return m
    b.en('cab')
    for s in(-1,1):b.tinta+=[['y','#ffc93c',[s*.50,1.92,-.04],[0,0,1.5708],[.14,.12,.12]],['y','#5b6476',[s*.57,1.92,-.04],[0,0,1.5708],[.06,.06,.08]]]
    b.tinta+=[['y','#5b6476',[0,2.31,0],[0,0,0],[.10,.13,.07]],['y','#8d99ab',[0,2.46,0],[0,0,0],[.02,.024,.26]],['s','#ff5d73',[0,2.64,0],[0,0,0],[.085,.085,.085]]];b.liso+=[['s','#ffd0d6',[-.028,2.672,.062],[0,0,0],[.02,.022,.012]]]
    for x,y,z in((.33,2.22,.16),(-.33,2.22,.16),(.36,2.18,-.2),(-.36,2.18,-.2)):b.tinta.append(['s','#8d99ab',[x,y,z],[0,0,0],[.032,.032,.032]])
    b.en('cue');b.tinta+=[['b','#e6edf5',[0,1.02,.50],[-.02,0,0],[.64,.54,.16,.07]],['o','#5b6476',[0,1.455,.05],[1.6,0,0],[.44,.055]]]
    b.liso+=[['b','#1d2b3f',[0,1.13,.587],[-.02,0,0],[.50,.21,.02,.01]],['t','#4ff0dc',[[-.21,1.12,.602],[-.12,1.12,.602],[-.08,1.19,.602],[-.03,1.06,.602],[.02,1.16,.602],[.05,1.12,.602],[.21,1.12,.602]],.009]]+[['s',c,[x,.90,.592],[0,0,0],[.045,.045,.03]] for x,c in((-.17,'#ff5d73'),(-.05,'#ffc93c'),(.07,'#5fbf4a'))]+[['b','#8d99ab',[.2,.90,.588],[0,0,0],[.10,.02,.02,.005]],['b','#8d99ab',[.2,.865,.588],[0,0,0],[.10,.02,.02,.005]],['b','#8d99ab',[.2,.935,.588],[0,0,0],[.10,.02,.02,.005]]]
    for s in(-1,1):b.tinta.append(['s','#8d99ab',[s*.265,1.24,.57],[0,0,0],[.022,.022,.016]])
    return trajin(b,'#c3cfde',pinta,'#5b6476')
if __name__=='__main__':
    os.makedirs('public/disfraces',exist_ok=True);tot=0
    for k in sys.argv[1:] or D_:
        v,n,t,c,w,b=D_[k]();print(k,end=' ');o=pack(v,n,t,c);o['br']=w;o['cab']=b.o['cab'];o['cue']=b.o['cue'];f=f'herramientas/modelos/disfraces/{k}.json';json.dump(o,open(f,'w'),separators=(',',':'));tot+=os.path.getsize(f)
    print(tot)
