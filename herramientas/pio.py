import subprocess,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
S=1152;n=288
F=[(0,0,0),(0,0,1),(1.0,1,0),(.45,1,0),(-.15,1,0),(-.6,1,0)]
def f(q):
    d=subprocess.run(['./ave',str(S),str(q[0]),str(q[1]),str(q[2]),'-.40'],capture_output=True).stdout;im=Image.frombytes('RGBA',(S,S),d).convert('RGBa').resize((n,n),Image.LANCZOS);return im.convert('RGBA')
with ThreadPoolExecutor(2) as e:I=list(e.map(f,F))
W=Image.new('RGBA',(n*len(I),n))
for i,m in enumerate(I):W.paste(m,(i*n,0))
W.save('pio.png');B=Image.new('RGB',W.size,'#f3d093');B.paste(W,(0,0),W);B.save('ver.png')
