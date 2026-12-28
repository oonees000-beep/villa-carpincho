# arma public/bloques.webp con los ocho animales y sus seis caras.  uso: bloques.py SALIDA [solo la cara 0 y 4: rapido]
import subprocess,sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S=224;Q=3;A=Image.new('RGBA',(S*6,S*8));subprocess.run('gcc -O3 -march=native -ffast-math -fopenmp -o /tmp/bloques herramientas/bloques.c -lm',shell=True,check=True)
def f(q):
    i,m=q;d=subprocess.run(['/tmp/bloques',str(i),str(m),str(S*Q)],capture_output=True).stdout;im=Image.frombytes('RGBA',(S*Q,S*Q),d);r=im.convert('RGBa').resize((S,S),Image.LANCZOS).convert('RGBA');return i,m,r
for i,m,r in map(f,[(i,m) for i in range(8) for m in((0,4) if len(sys.argv)>2 else range(6))]):A.paste(r,(m*S,i*S))
A.save(sys.argv[1],quality=92,method=6) if sys.argv[1].endswith('webp') else A.save(sys.argv[1])
