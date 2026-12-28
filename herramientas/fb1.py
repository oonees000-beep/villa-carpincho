import base64,io,json,sys
from PIL import Image
from playwright.sync_api import sync_playwright
exec(open('/tmp/todo.py').read().split("W,H,M")[0].split('import json,sys')[1])
class M:
    def __enter__(s):
        s.p=sync_playwright().start();s.b=s.p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=s.b.new_context(viewport={'width':500,'height':320});c.add_init_script("localStorage.setItem('villa-carpincho',%s)"%json.dumps(json.dumps(V)));g=s.g=c.new_page();g.set_default_timeout(100000);g.on('pageerror',lambda e:print('ERR',e.stack[:400]))
        g.goto('http://127.0.0.1:8200/#medir');g.click('#i-go');g.wait_for_selector('#load',state='detached');g.wait_for_timeout(1500);g.evaluate("window.requestAnimationFrame=()=>0");g.add_script_tag(path='/home/claude/villa-carpincho/herramientas/inicio/r.js');return s
    def __exit__(s,*a):s.b.close();s.p.stop()
    def fondo(s,*a):return Image.open(io.BytesIO(base64.b64decode(s.g.evaluate("a=>AR.fondo(...a)",list(a)).split(',')[1])))
if __name__=='__main__':
    L=[([-19.5,3.4,-8.5],[-20.5,3.6,-24],62),([-17.5,3.2,-9.5],[-21,3.5,-24],62),([-22,3.8,-7],[-20,3.4,-24],62),([-20.5,4.4,-6.5],[-20.5,3,-24],66),([26,3.6,22],[8,3.4,-14],60),([-13,3,-14],[-24,3.4,-20],62),([18.5,3.6,20],[14,3.4,-14],60),([-20,3,-10.5],[-21,3.6,-24],66)]
    A=Image.new('RGB',(4*460,2*460),'#8fd6f5')
    with M() as m:
        for i,(p,t,f) in enumerate(L):
            q=m.fondo(450,450,p,t,f);A.paste(q,(i%4*460,i//4*460),q)
    A.save('/tmp/fb1.png')
