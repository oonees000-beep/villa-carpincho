from playwright.sync_api import sync_playwright as P
import json,sys
exec(open('/tmp/todo.py').read().split("W,H,M")[0].split('import json,sys')[1])
V['look']={"cabeza":"paja","cuello":"pteal"}
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':760,'height':800},device_scale_factor=1.3);c.add_init_script("localStorage.setItem('villa-carpincho',%s)"%json.dumps(json.dumps(V)))
    g=c.new_page();g.set_default_timeout(90000);g.on('pageerror',lambda e:print('ERR',e.stack[:400]));g.goto('http://127.0.0.1:8200/#medir');g.click('#i-go');g.wait_for_selector('#load',state='detached')
    g.add_style_tag(content='#jh,#jb,#jn,#jc,#pzt,#pzh1,#pzen,#pzf,#pza{visibility:hidden!important}')
    g.evaluate("prueba.loadRopa()");g.wait_for_timeout(1500)
    for j,T in(('nado',(5.5,7,8.5,10,11.5,13)),('naranjas',(6,8,10,12)),('torre',(1,1.6)),('saltarin',(4.5,6,7.5)),('sanguches',(5,6,8)),('bloques',(4,))):
        g.evaluate(f"prueba.jugar('{j}')");g.wait_for_timeout(500);g.evaluate("[...document.querySelectorAll('#jc button.go')].at(-1).click()");t0=0
        if j=='torre':
            g.wait_for_timeout(3500)
            g.evaluate("window.iv=setInterval(()=>{const J=prueba.MJ.robot().J,v=J.ver();if(v.libre&&v.n<5&&Math.abs(v.g.x-v.tope)<6)J.toque()},5)");g.wait_for_timeout(26000);g.evaluate("clearInterval(iv)")
        if j=='bloques':
            g.wait_for_timeout(3500)
            for i in range(9):
                for k in(str(1+i%3),*['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'][i%4:i%4+1]*(i%3+1),' '):g.keyboard.press(k);g.wait_for_timeout(120)
        for i,t in enumerate(T):
            g.wait_for_timeout(int((t-t0)*1000));t0=t
            if j=='saltarin':g.mouse.move(380,400)
            g.screenshot(path=f'/tmp/po-{j}{i}.png')
        g.evaluate("prueba.MJ.cerrar()");g.wait_for_timeout(300)
    g.evaluate("prueba.alPozo()");g.wait_for_timeout(2500);g.screenshot(path='/tmp/po-pozo0.png');b.close()
