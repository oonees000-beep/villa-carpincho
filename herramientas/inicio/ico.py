import sys;sys.path.insert(0,'/tmp/arte')
from base import *
with M() as m:
    m.g.evaluate("()=>{const {T,view:V}=prueba;const l=new T.DirectionalLight(0xfff1da,.9);l.position.set(-2,3,14);V.s.add(l)}")
    g=m.grupo(1400,1400,[0,2.0,9],[0,1.93,0],14.5,[dict(l=dict(cabeza='naranja',cuello='pteal'),p=[0,0,0],r=.22,te=.2,o=dict(fijo=dict(hz=.05)))])[0]
g.save('cara.png');F=Image.open('fondo.png').crop((300,150,1000,850)).resize((1024,1024)).convert('RGBA');q=g.resize((1024,1024),Image.LANCZOS);F.alpha_composite(q,(0,70));P='/home/claude/villa-carpincho/public/'
F.convert('RGB').resize((512,512),Image.LANCZOS).save(P+'icono.png');F.convert('RGB').resize((512,512)).save('vi.png')
