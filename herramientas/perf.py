# perfil del procesador mientras corre por el mundo, con otros jugadores alrededor
from playwright.sync_api import sync_playwright as P
import collections,sys
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8200/#medir'
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True,device_scale_factor=2);g=c.new_page();g.on('pageerror',lambda e:print('ERR',e.stack[:600]));g.add_init_script("if(!localStorage.getItem('villa-carpincho'))localStorage.setItem('villa-carpincho','{\"v\":1,\"t\":5,\"name\":[6,8,9],\"coins\":100,\"own\":[],\"look\":{},\"pets\":[],\"furn\":[],\"inv\":{},\"in\":1,\"recl\":1}')");g.goto(URL);g.click('#i-go');g.wait_for_selector('#load',state='detached',timeout=60000);g.wait_for_timeout(300);g.evaluate("document.getElementById('pn').open&&document.getElementById('pn').close()");g.wait_for_timeout(1500)
    # sin dibujar en la placa: así se ve solo lo que hace el juego
    print(g.evaluate("""()=>{const gl=prueba.view.r.getContext();for(const k of['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])gl[k]=()=>{};prueba.goTo('mundo',[-9,1],1);const s=prueba.view.s;let n=0,m=0,sk=0,o=0;s&&s.traverse(e=>{n++;if(e.isMesh)m++;if(e.isSkinnedMesh)sk++;if(e.matrixAutoUpdate)o++});return{objetos:n,mallas:m,huesos:sk,auto:o}}"""));g.wait_for_timeout(2500)
    s=c.new_cdp_session(g);s.send('Profiler.enable');s.send('Profiler.setSamplingInterval',{'interval':200});g.evaluate("window.F=[];(()=>{const d=prueba.view.draw.bind(prueba.view);prueba.view.draw=q=>{F.push(performance.now());d(q)}})();prueba.me.tx=18;prueba.me.tz=1.2");s.send('Profiler.start');g.wait_for_timeout(6000);r=s.send('Profiler.stop')['profile'];n=g.evaluate("F.length");N={x['id']:x for x in r['nodes']};par={ch:x['id'] for x in r['nodes'] for ch in x.get('children',[])};T=collections.Counter();S=collections.Counter()
    for i,d in zip(r['samples'],r['timeDeltas']):
        f=N[i]['callFrame'];S[f['functionName']+':'+str(f['columnNumber'])]+=d;seen=set();k=i
        while k:
            f=N[k]['callFrame'];q=f['functionName']+':'+str(f['columnNumber'])
            if q not in seen:seen.add(q);T[q]+=d
            k=par.get(k)
    print('cuadros',n);print('PROPIO ms/cuadro');[print(round(v/1000/n,2),k) for k,v in S.most_common(16)];print('INCLUSIVO');[print(round(v/1000/n,2),k) for k,v in T.most_common(30)];b.close()
