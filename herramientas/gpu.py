# cuánto cuesta dibujar cada cuadro a calidad máxima (placa simulada): sirve para comparar
from playwright.sync_api import sync_playwright as P
import json,sys
exec(open('/tmp/todo.py').read().split("W,H,M")[0].split('import json,sys')[1])
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=3);c.add_init_script("localStorage.setItem('villa-carpincho',%s);localStorage.setItem('villa-carpincho-ajustes','{\"res\":\"max\",\"fps\":1}')"%json.dumps(json.dumps(V)))
    g=c.new_page();g.set_default_timeout(120000);g.on('pageerror',lambda e:print('ERR',e.stack[:500]));g.on('console',lambda m:m.type in('error','warning') and 'accounts' not in m.text and 'ERR_' not in m.text and print('CON',m.text[:300]));g.goto('http://127.0.0.1:8200/#medir');g.click('#i-go');g.wait_for_selector('#load',state='detached')
    for n,(x,z) in(('plaza',(-2,3)),('lago',(27,5)),('bosque',(-24,-14))):
        g.evaluate(f"prueba.goTo('mundo',[{x},{z}],1)");g.wait_for_timeout(5000)
        print(n,g.evaluate("""()=>{const v=prueba.view,gl=v.r.getContext(),px=new Uint8Array(4),f=()=>{v.r.render(v.s,v.cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};f();const L=[];for(let i=0;i<9;i++){const t=performance.now();f();L.push(performance.now()-t)}L.sort((a,b)=>a-b);return[+L[4].toFixed(0)+' ms',v.r.info.render.calls,v.r.info.render.triangles,v.r.getPixelRatio(),gl.getError()]}"""))
        g.screenshot(path=f'/tmp/gpu-{n}-{sys.argv[1]}.png')
    b.close()
