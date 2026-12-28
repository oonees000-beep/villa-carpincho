from playwright.sync_api import sync_playwright
import base64,io,json
from PIL import Image
class M:
    def __enter__(s):
        s.p=sync_playwright().start();s.b=s.p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=s.g=s.b.new_context(viewport={'width':500,'height':320}).new_page();g.set_default_timeout(280000);g.on('pageerror',lambda e:print('ERR',e.stack[:600]));g.on('console',lambda m:m.type=='error' and print(m.text[:200]))
        g.goto('http://127.0.0.1:8200/#medir');g.click('#in-sin');g.click('#i-go');g.wait_for_selector('#load',state='detached');g.evaluate("prueba.loadRopa()");g.wait_for_timeout(2500);g.evaluate("window.requestAnimationFrame=()=>0");g.add_script_tag(path='/tmp/arte/r.js');return s
    def __exit__(s,*a):s.b.close();s.p.stop()
    im=staticmethod(lambda d:Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))))
    def fondo(s,*a):return s.im(s.g.evaluate("a=>AR.fondo(...a)",list(a)))
    def grupo(s,w,h,p,t,f,L,solo=False):return[s.im(d)for d in s.g.evaluate("a=>AR.grupo(...a)",[w,h,p,t,f,L,solo])]
