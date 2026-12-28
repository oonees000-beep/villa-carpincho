from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from playwright.sync_api import sync_playwright
from PIL import Image
F=TTFont('/home/claude/villa-carpincho/public/letras/lilita-one-latin-400-normal.woff2');GS=F.getGlyphSet();CM=F.getBestCmap();HM=F['hmtx']
def gl(ch):
    n=CM[ord(ch)];p=SVGPathPen(GS);GS[n].draw(p);return p.getCommands(),HM[n][0]
def fila(t,esc,y0,arco,giro,sep):
    G=[gl(c) for c in t];tot=sum(a for _,a in G)*esc+sep*(len(t)-1);x=-tot/2;o=[]
    for (d,a),c in zip(G,t):
        w=a*esc;cx=x+w/2;u=cx/(tot/2);o.append((c,d,cx,y0-arco*(1-u*u),u*giro,esc,a));x+=w+sep
    return o
A=fila('Capı',.66,0,26,5,6);B=fila('World',.76,478,34,6,3)
def tr(l,extra=''):
    c,d,cx,y,r,e,a=l;return f'<g transform="translate({cx:.1f} {y:.1f}) rotate({r:.2f}) scale({e} {-e}) translate({-a/2} 0)">{extra or f"<path d=\'{d}\'/>"}</g>'
T=''.join(tr(l) for l in A+B)
i=A[3];ox,oy=i[2]+4,i[3]-545*.66-52
NAR=f'''<g transform="translate({ox} {oy})">'''
naranja=lambda:f'''<g transform="translate({ox} {oy})"><circle r="70" fill="url(#na)"/><path d="M-52 38a66 66 0 0 0 106-4 70 70 0 0 1-106 4z" fill="#d9590c" opacity=".55"/><ellipse cx="-24" cy="-30" rx="20" ry="13" transform="rotate(-35 -24 -30)" fill="#fff" opacity=".75"/><g fill="#d9590c" opacity=".45"><circle cx="18" cy="6" r="3.500"/><circle cx="38" cy="-10" r="3"/><circle cx="4" cy="30" r="3.500"/><circle cx="34" cy="24" r="3"/><circle cx="-26" cy="12" r="3"/></g><path d="M0-62q-2-14 6-24" stroke="#6b3a1c" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M4-72C14-112 58-118 86-100 74-66 34-54 4-72z" fill="url(#ho)" stroke="#3a2219" stroke-width="9" stroke-linejoin="round"/><path d="M16-76Q44-94 70-94" stroke="#2c7d2a" stroke-width="5" fill="none" stroke-linecap="round"/></g>'''
hoja=f'<g transform="translate({ox} {oy})"><circle r="70"/><path d="M4-72C14-112 58-118 86-100 74-66 34-54 4-72z"/><path d="M0-62q-2-14 6-24"/></g>'
def capas(ls,grad,brillo,sombra):
    t=''.join(tr(l) for l in ls);cid='c'+grad
    clip=''.join(f'<path transform="translate({l[2]:.1f} {l[3]:.1f}) rotate({l[4]:.2f}) scale({l[5]} {-l[5]}) translate({-l[6]/2} 0)" d="{l[1]}"/>' for l in ls)
    luz=''.join(f'<g transform="translate({l[2]:.1f} {l[3]:.1f}) rotate({l[4]:.2f})"><rect x="-300" y="{-l[5]*330:.0f}" width="600" height="700" rx="0" fill="{sombra}" opacity=".0"/></g>' for l in ls)
    return f'''<clipPath id="{cid}">{clip}</clipPath><g fill="url(#{grad})">{t}</g>
<g clip-path="url(#{cid})"><g fill="none" stroke="{sombra}" stroke-width="26" stroke-linejoin="round" transform="translate(0 -9)" opacity=".9"><g stroke-width="{26/ls[0][5]:.0f}">{t}</g></g><g fill="url(#{grad})" transform="translate(0 -17)">{t}</g><g fill="none" stroke="{brillo}" opacity=".95"><g stroke-width="{13/ls[0][5]:.0f}">{t}</g></g><g fill="url(#{grad})" transform="translate(0 8)"><g>{t}</g></g></g>'''
ex=''.join(f'<g transform="translate(0 {k})">{T}{hoja}</g>' for k in range(0,35,3))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1150 -620 2300 1260" width="2300" height="1260"><defs>
<linearGradient id="g1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fff6df"/><stop offset="1" stop-color="#ffe3ab"/></linearGradient>
<linearGradient id="g2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe45c"/><stop offset=".5" stop-color="#ffc22e"/><stop offset="1" stop-color="#ff9417"/></linearGradient>
<radialGradient id="na" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#ffc04a"/><stop offset=".55" stop-color="#ff8f1f"/><stop offset="1" stop-color="#ee6a0c"/></radialGradient>
<linearGradient id="ho" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9be24a"/><stop offset="1" stop-color="#3f9a34"/></linearGradient>
<style>.f path,.f circle{{vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}}</style></defs>
<g class="f" fill="#2a1610" stroke="#2a1610" stroke-width="62">{ex}</g>
<g class="f" fill="#4a2a1c" stroke="#4a2a1c" stroke-width="46">{T}{hoja}</g>
{capas(A,'g1','#ffffff','#eba94f')}{capas(B,'g2','#fff7b8','#e8650a')}{naranja()}</svg>'''
open('logo.svg','w').write(svg)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':2300,'height':1260},device_scale_factor=1.2);g.set_content(f'<body style="margin:0;background:transparent">{svg}');g.screenshot(path='logo_g.png',omit_background=True);b.close()
i=Image.open('logo_g.png');bb=i.getbbox();print(i.size,bb);i=i.crop(bb);m=24;W=Image.new('RGBA',(i.width+2*m,i.height+2*m));W.paste(i,(m,m));W.save('logo.png');print(W.size)
v=Image.open('fondo.png').convert('RGBA').crop((200,0,1800,1050));q=W.resize((1100,round(1100*W.height/W.width)),Image.LANCZOS);v.alpha_composite(q,(250,60));v.convert('RGB').save('vl.png')
