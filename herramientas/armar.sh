# Arma public/juego.js y sus partes (public/j). Las partes llevan una huella en el nombre: si no cambian, nadie las vuelve a bajar.
R=/home/claude/villa-carpincho; W=/home/claude/juego/web; h() { cat "$@" | sha256sum | cut -c1-10; }
cd $R && rm -f $W/*.js && cp fuente/*.js $W/ && sed -i "s/v=VERSION/v=$(h public/bichos/*.bin public/disfraces/*.bin)/g; s/v=CLAROV/v=$(h public/claro.webp)/; s/v=BLOQUESV/v=$(h public/bloques.webp)/; s/v=PIOV/v=$(h public/pio.webp)/; s/v=PORTADASV/v=$(h public/portadas/*.webp)/g; s/v=FOTOSV/v=$(h public/fotos.webp)/; s/v=SONIDOSV/v=$(h public/sonidos/todos.bin)/" $W/*.js
# tres.js está solo para que el motor 3D quede en su propia parte: casi nunca cambia, así que con cada versión nueva no se vuelve a bajar
rm -rf /tmp/armado && cd $W && echo "export * from 'three';" > tres.js && npx esbuild juego.js tres.js --bundle --splitting --minify --format=esm --target=es2022 --alias:three/addons=../node_modules/three/examples/jsm --outdir=/tmp/armado --chunk-names=j/[name]-[hash] --metafile=/tmp/armado.json 2>&1 | grep -v '^$'
cd $R && mkdir -p public/j && python3 - <<'P'
import hashlib,re,os,shutil,json,subprocess
A='/tmp/armado/';shutil.copy(A+'juego.js','public/juego.js');nuevas=set(os.listdir(A+'j'))
for f in nuevas:shutil.copy(A+'j/'+f,'public/j/'+f)
# se guardan también las partes de la versión publicada, por si alguien la tiene abierta
viejas=set(x.split('/')[-1] for x in subprocess.run(['git','ls-tree','--name-only','HEAD','public/j/'],capture_output=True,text=True).stdout.split())
# y los minijuegos de las versiones del último mes: es lo único que se baja con el juego ya abierto, así nadie tiene que recargar por una actualización
git=lambda *a:subprocess.run(['git',*a],capture_output=True)
for f in sorted(set(x for x in git('log','--since=30.days','--diff-filter=A','--name-only','--format=','--','public/j/').stdout.decode().split() if '/minijuegos-' in x)):
    n=f.split('/')[-1];viejas.add(n)
    if not os.path.exists(f):
        c=git('log','-1','--diff-filter=A','--format=%H','--',f).stdout.decode().strip();open(f,'wb').write(git('show',c+':'+f).stdout)
for f in os.listdir('public/j'):
    if f not in nuevas|viejas:os.remove('public/j/'+f)
M=json.load(open('/tmp/armado.json'))['outputs'];e=next(v for k,v in M.items() if k.endswith('/juego.js'));L=[];P=[i['path'] for i in e['imports'] if i['kind']=='import-statement']
while P:
    p=P.pop()
    if p in L:continue
    L.append(p);P+=[i['path'] for i in M[p]['imports'] if i['kind']=='import-statement']
s=open('public/index.html').read()
s=re.sub(r'(<style id="ui">).*?(</style>)',lambda m:m.group(1)+open('fuente/estilo.css').read().strip()+m.group(2),s,flags=re.S)
s=re.sub(r'\n?<link rel="modulepreload" href="j/[^>]*>','',s);s=s.replace('<link rel="modulepreload" href="juego.js',''.join(f'<link rel="modulepreload" href="j/{p.split("/")[-1]}">\n' for p in L)+'<link rel="modulepreload" href="juego.js',1)
for f in('juego.js','carpincho.bin','ropa.bin','fondo.webp','grupo.webp','logo.webp'):
    h=hashlib.sha256(open('public/'+f,'rb').read()).hexdigest()[:10];s=re.sub(re.escape(f)+r'(\?v=\w+)?',f'{f}?v={h}',s)
open('public/index.html','w').write(s)
P
node herramientas/catalogo.mjs $W public/catalogo.json
