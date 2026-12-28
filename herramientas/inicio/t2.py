import sys;sys.path.insert(0,'/tmp/arte')
from base import *
L=[dict(l=dict(cabeza='paja',cuello='pteal'),p=[0,0,1.35],r=.1,te=.5,s=1.08,o=dict(emo=2)),
dict(l=dict(disfraz='ddino'),p=[-1.75,0,.15],r=.38,te=.3,o=dict(fijo=dict(alz=1.75,arz=-.3,hz=.08,bz=.03))),
dict(l=dict(cara='sol',cuerpo='campera',cuello='pamar'),p=[1.8,0,.1],r=-.34,te=.3,o=dict(fijo=dict(arz=-.3,alx=-1.2,alz=-.35,hz=-.08,bz=-.03))),
dict(l=dict(disfraz='dabeja'),p=[-3.05,.62,-1.5],r=.4,te=.3,rz=.08,o=dict(fijo=dict(alz=2,arz=-2,llx=-.4,lrx=.4))),
dict(l=dict(cabeza='corona',cuerpo='poncho'),p=[3.2,0,-1.45],r=-.45,te=.3,o=dict(fijo=dict(arz=-1.95,alz=.3,hz=-.1))),
dict(m='dragon',p=[1.2,0,2.5],r=-.25,s=1),dict(m='minicapi',p=[-1.2,0,2.45],r=.35,s=1.05)]
with M() as m:
    m.g.evaluate("()=>{const {T,view:V}=prueba;const l=new T.DirectionalLight(0xfff1da,.75);l.position.set(-2,3,14);window.RELL=l}")
    f=m.fondo(2000,2000,[-2.4,2.3,9.2],[-2.4,4.1,-12],60);f.save('f2.png')
    m.g.evaluate("()=>{prueba.view.s.add(RELL)}")
    g=m.grupo(2400,1800,[0,1.75,13.5],[0,1.72,0],25,L)[0];g.save('g2.png');print(f.getbbox(),g.getbbox())
W=Image.new('RGB',(2200,1000),'#7cc8f2');q=f.resize((1000,1000));W.paste(q,(0,0),q);q=g.resize((1200,900));W.paste(q,(1000,50),q);W.save('v.png')
