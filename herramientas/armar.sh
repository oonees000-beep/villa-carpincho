cd /home/claude/juego && cp /home/claude/villa-carpincho/fuente/*.js /home/claude/juego/web/ && cd web && npx esbuild juego.js --bundle --minify --format=esm --alias:three/addons=../node_modules/three/examples/jsm --outfile=/home/claude/villa-carpincho/public/juego.js 2>&1 | grep -v '^$'
cd /home/claude/villa-carpincho && node herramientas/catalogo.mjs /home/claude/juego/web public/catalogo.json
cd /home/claude/villa-carpincho && sed -i "s/v=VERSION/v=$(cat public/bichos/*.json public/disfraces/*.json | sha256sum | cut -c1-10)/g; s/v=CLAROV/v=$(sha256sum public/claro.webp | cut -c1-10)/; s/v=BLOQUESV/v=$(sha256sum public/bloques.webp | cut -c1-10)/; s/v=PIOV/v=$(sha256sum public/pio.webp | cut -c1-10)/; s/v=PORTADASV/v=$(cat public/portadas/*.webp | sha256sum | cut -c1-10)/g; s/v=FOTOSV/v=$(sha256sum public/fotos.webp | cut -c1-10)/" public/juego.js && python3 - <<'P'
# versión en el nombre: el navegador guarda el archivo y no lo vuelve a bajar hasta que cambia
import hashlib,re
s=open('public/index.html').read()
import re as _r
s=_r.sub(r'(<style id="ui">).*?(</style>)',lambda m:m.group(1)+open('fuente/estilo.css').read().strip()+m.group(2),s,flags=_r.S)
for f in('juego.js','carpincho.json','ropa.json','fondo.webp','grupo.webp','logo.webp'):
    h=hashlib.sha256(open('public/'+f,'rb').read()).hexdigest()[:10];s=re.sub(re.escape(f)+r'(\?v=\w+)?',f'{f}?v={h}',s)
open('public/index.html','w').write(s)
P
