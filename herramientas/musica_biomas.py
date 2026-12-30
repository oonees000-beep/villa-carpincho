# Música de cada zona de CapiWorld: compuesta y sintetizada acá, da vueltas sin corte.
import numpy as np,subprocess,sys
from scipy.signal import lfilter,butter,sosfilt,fftconvolve
SR=44100;R=np.random.default_rng(7);O='/home/claude/villa-carpincho/public/musica'
hz=lambda m:440*2**((m-69)/12)
def T(d):return np.arange(int(d*SR))/SR
def lp(x,f,o=2):return sosfilt(butter(o,min(f,SR*.45),'lp',fs=SR,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'hp',fs=SR,output='sos'),x)
def bp(x,a,b):return sosfilt(butter(2,[a,b],'bp',fs=SR,output='sos'),x)
def env(n,a,r):
    e=np.ones(n);A=min(int(a*SR),n//2);Q=min(int(r*SR),n-A);e[:A]=np.linspace(0,1,A)**.7
    if Q>0:e[-Q:]*=np.cos(np.linspace(0,np.pi/2,Q))**2
    return e
def cuerda(m,d=1.6,br=3200,g=.996,duro=.5):
    f=hz(m);N=int(SR/f-.5);fr=SR/f-.5-N;x=np.zeros(int(d*SR));b=lp(R.uniform(-1,1,N+200),br)[200:];p=max(1,int(N*.18));b=b-duro*np.roll(b,p);x[:N]=b
    a=np.zeros(N+3);a[0]=1;c=(1-fr);a[N]=-g*.5*c;a[N+1]=-g*.5*(c+fr);a[N+2]=-g*.5*fr;y=lfilter([1],a,x);return y/np.abs(y).max()*env(len(y),.001,.12)
def marimba(m,d=.7):t=T(d);f=hz(m);return (np.sin(2*np.pi*f*t)*np.exp(-t*6)+.28*np.sin(2*np.pi*f*3.98*t)*np.exp(-t*19)+.08*np.sin(2*np.pi*f*9.6*t)*np.exp(-t*45))*env(len(t),.002,.05)
def kalimba(m,d=1.3):t=T(d);f=hz(m);return (np.sin(2*np.pi*f*t)*np.exp(-t*3.6)+.2*np.sin(2*np.pi*f*2.01*t)*np.exp(-t*7)+.16*np.sin(2*np.pi*f*5.43*t)*np.exp(-t*26))*env(len(t),.002,.08)
def celesta(m,d=2.):t=T(d);f=hz(m);return (np.sin(2*np.pi*f*t+.9*np.exp(-t*7)*np.sin(2*np.pi*f*4*t))*np.exp(-t*2.6)+.22*np.sin(2*np.pi*f*2.003*t)*np.exp(-t*4))*env(len(t),.002,.1)
def acero(m,d=.9):t=T(d);f=hz(m);v=1+.004*np.sin(2*np.pi*6*t);return (np.sin(2*np.pi*f*t*v)*np.exp(-t*4.2)+.55*np.sin(2*np.pi*f*2.0*t+.3)*np.exp(-t*5.2)+.25*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*9)+.12*np.sin(2*np.pi*f*4.1*t)*np.exp(-t*14))*env(len(t),.004,.06)
def flauta(m,d):t=T(d+.12);f=hz(m);v=.006*np.sin(2*np.pi*5.1*t)*np.clip(t/.35,0,1);p=2*np.pi*np.cumsum(f*(1+v))/SR;return (np.sin(p)+.24*np.sin(2*p)+.07*np.sin(3*p)+.05*bp(R.normal(0,1,len(t)),f*.9,f*2.2))*env(len(t),.06,.14)
def colchon(ms,d,br=1100):
    t=T(d);y=np.zeros((2,len(t)))
    for m in ms:
        for k,det in enumerate((-.09,-.03,.04,.1)):
            f=hz(m+det);s=2*((f*t+R.random())%1)-1;y[k%2]+=s
    return np.array([lp(q,br) for q in y])/len(ms)*env(len(t),min(.9,d*.3),min(1.1,d*.35))
def bajo(m,d,br=500):t=T(d);f=hz(m);return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)*np.exp(-t*5)+.25*lp(2*((f*t)%1)-1,br))*env(len(t),.006,.07)*np.exp(-t*.8)
def acorde(m,d):t=T(d);f=hz(m);v=1+.005*np.sin(2*np.pi*5.4*t);p=np.cumsum(f*v)/SR;return lp(sum(np.sign(np.sin(2*np.pi*p*(1+q)))*.4 for q in(-.0025,0,.003)),2300)*env(len(t),.03,.08)
def bombo(f0=52,d=.32,k=95):t=T(d);return np.sin(2*np.pi*(f0*t+k/24*(1-np.exp(-t*24))/2/np.pi*2))*np.exp(-t*11)*env(len(t),.001,.05)
def caja(d=.17):t=T(d);return (bp(R.normal(0,1,len(t)),900,7000)*.6+np.sin(2*np.pi*190*t)*.4)*np.exp(-t*24)
def palma(d=.2):t=T(d);e=sum(np.where(t>q,np.exp(-(t-q)*60),0) for q in(0,.011,.022))+.4*np.exp(-t*20);return bp(R.normal(0,1,len(t)),900,3600)*e*.5
def hat(d=.05,k=80):t=T(d);return hp(R.normal(0,1,len(t)),7500)*np.exp(-t*k)
def maraca(d=.09):t=T(d);return bp(R.normal(0,1,len(t)),4500,10000)*np.sin(np.pi*np.clip(t/d,0,1))**1.5
def parche(f=95,d=.5):t=T(d);return (np.sin(2*np.pi*(f*t+4*(1-np.exp(-t*30))/6.28))*np.exp(-t*7)+.18*lp(R.normal(0,1,len(t)),900)*np.exp(-t*50))
def tek(d=.12):t=T(d);return (bp(R.normal(0,1,len(t)),1500,5200)*.7+np.sin(2*np.pi*430*t)*.3)*np.exp(-t*42)
def cascabel(d=.22):t=T(d);return sum(np.sin(2*np.pi*f*t+f) for f in(5230,6120,7050,8190,9400))*.2*np.exp(-t*16)
class Pista:
    def __init__(s,bpm,comp,pulso=4):s.b=60/bpm;s.n=comp*pulso;s.p=pulso;s.L=int(round(s.n*s.b*SR));s.seco=np.zeros((2,s.L+SR*5));s.eco=np.zeros((2,s.L+SR*5))
    def pon(s,b,x,g=1,pan=0,e=.2,suelto=0):
        i=int((b*s.b+(R.uniform(-1,1)*.006 if suelto else 0))*SR)%s.L;x=x if x.ndim==2 else np.array([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)])*1.2;n=min(x.shape[1],s.seco.shape[1]-i);g=g*(1+R.uniform(-.09,.09) if suelto else 1);s.seco[:,i:i+n]+=x[:,:n]*g;s.eco[:,i:i+n]+=x[:,:n]*g*e
    def sale(s,nom,rms=-20,cola=1.5,rever=1.):
        t=T(cola*1.3);ir=np.array([hp(lp(R.normal(0,1,len(t)),5200),260)*np.exp(-t*6.9/cola) for _ in(0,1)]);ir/=np.sqrt((ir**2).sum(1)).mean();y=s.seco.copy()
        for q in(0,1):y[q]+=rever*fftconvolve(s.eco[q],ir[q])[:y.shape[1]]
        z=y[:,:s.L].copy();r=y[:,s.L:];
        for i in range(0,r.shape[1],s.L):
            k=r[:,i:i+s.L];z[:,:k.shape[1]]+=k
        w=np.concatenate([z[:,-SR:],z],1);z=np.array([hp(q,34) for q in w])[:,SR:];z*=10**(rms/20)/np.sqrt((z**2).mean());pk=np.abs(z).max();z=np.tanh(z*1.05)/1.05 if pk<1.3 else np.tanh(z*.9)/.9
        q=int(.25*SR);f=np.concatenate([z[:,-q:],z,z[:,:q]],1).T.astype(np.float32);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a','80k',f'{O}/{nom}.mp3'],input=f.tobytes(),check=True);print(nom,round(s.L/SR,4),'s pico',round(pk,2));return z
def mel(p,ins,notas,g,pan=0,e=.35,largo=0,oct=0):
    for b,m,d in notas:p.pon(b,ins(m+oct,d*p.b) if largo else ins(m+oct),g,pan,e,1)
def frase(t,b0=0,paso=1):# 'C5:1 E5:.5 -:1'
    N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11};L=[];b=b0
    for q in t.split():
        n,d=q.split(':');d=float(d)
        if n!='-':
            a=1 if '#' in n else -1 if 'b' in n else 0;L.append((b,N[n[0]]+a+12*(int(n[-1])+1),d))
        b+=d
    return L
V={}
def plaza():# ukelele, marimba y maracas
    p=Pista(102,16);A=[[60,64,67,72],[57,64,69,72],[65,69,72,77],[67,71,74,79]];B=[[65,69,72,77],[64,67,71,76],[62,65,69,74],[67,71,74,79]];C=(A+A+B+A);bj=[48,45,53,55]*2+[53,52,50,55]+[48,45,53,55]
    for i,c in enumerate(C):
        for b,g,up in((0,1,0),(1,.6,0),(1.5,.7,1),(2.5,.8,1),(3,.6,0),(3.5,.7,1)):
            for j,m in enumerate(c[::-1] if up else c):p.pon(i*4+b+j*.022,cuerda(m,.75,4200,.988),.15*g,-.35,.18,1)
        p.pon(i*4,bajo(bj[i]-12,.55),.36,0,.04);p.pon(i*4+2,bajo(bj[i]-5 if i%4!=3 else bj[i]-12,.5),.28,0,.04)
        for b in range(8):p.pon(i*4+b/2,maraca(),.055 if b%2 else .09,.5,.1,1)
        p.pon(i*4,bombo(),.32,0,.03);p.pon(i*4+2.5,bombo(),.2,0,.03)
        for b in(1,3):p.pon(i*4+b,tek(),.12,.2,.2,1)
    a='E5:1 G5:.5 E5:.5 D5:.5 C5:1.5 - :0'.replace('- :0','').strip();m1=frase('E5:1 G5:.5 E5:.5 D5:.5 C5:1.5 A4:1 C5:.5 E5:.5 D5:.5 C5:1.5 F5:1 A5:.5 F5:.5 E5:.5 D5:1.5 G5:.5 F5:.5 E5:.5 D5:.5 B4:2');m2=frase('E5:1 G5:.5 E5:.5 D5:.5 C5:1.5 A4:1 C5:.5 E5:.5 G5:1 E5:1 F5:1 A5:.5 C6:.5 A5:1 F5:1 G5:.5 B5:.5 G5:1 C5:2',16)
    m3=frase('A5:1.5 G5:.5 F5:1 C5:1 G5:1.5 F5:.5 E5:2 F5:1.5 E5:.5 D5:1 A4:1 G5:1 F5:.5 E5:.5 D5:2',32);m4=frase('E5:1 G5:.5 E5:.5 D5:.5 C5:1.5 A4:1 C5:.5 E5:.5 D5:.5 C5:1.5 F5:1 E5:.5 D5:.5 C5:1 A4:1 B4:.5 D5:.5 G5:1 C5:2',48)
    mel(p,marimba,m1+m2+m4,.34,.25,.3);mel(p,lambda m,d:flauta(m,d),m3,.13,.2,.5,1);mel(p,marimba,m3,.16,.3,.3,oct=-12);return p.sale('plaza')
def bosque():# kalimba y flauta entre los árboles
    p=Pista(80,12);C=[[50,57,62,65],[48,55,60,64],[53,57,60,65],[55,59,62,67]]*2+[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]]
    for i,c in enumerate(C):
        p.pon(i*4,colchon(c[1:],4*p.b+1.2,850),.12,0,.5);p.pon(i*4,bajo(c[0]-12 if c[0]>50 else c[0],1.6),.22,0,.08)
        for b,j in((0,0),(.5,2),(1,3),(1.5,1),(2,2),(2.5,3),(3,1),(3.5,2)):p.pon(i*4+b,kalimba(c[j]+12),.15,-.4+.2*(j%3),.4,1)
        p.pon(i*4,parche(78,.5),.16,0,.3);p.pon(i*4+2.5,tek(),.05,.4,.5,1)
    mel(p,lambda m,d:flauta(m,d),frase('-:1 A5:1 G5:.5 F5:.5 D5:1 E5:3 -:1 F5:1 A5:1 C6:1.5 A5:.5 G5:3 -:1 A5:1.5 G5:.5 F5:1 D5:1 E5:1 G5:1 E5:2 F5:1 E5:.5 D5:.5 C5:1 A4:1 B4:1 D5:1 G5:2 C6:2 B5:1 A5:1 A5:2 F5:2 G5:1.5 E5:.5 C5:2 D5:1 E5:1 D5:2'),.17,.25,.7,1);return p.sale('bosque',-21,2.4)
def nieve():# cajita de música y cascabeles
    p=Pista(76,12);C=[[53,60,64,69],[52,59,62,67],[50,57,60,65],[48,55,59,64]]*2+[[46,53,57,62],[48,55,58,64],[53,60,64,69],[48,55,60,64]]
    for i,c in enumerate(C):
        p.pon(i*4,colchon(c[1:]+[c[3]+12],4*p.b+1.3,1500),.11,0,.7);p.pon(i*4,bajo(c[0]-12,2.2,300),.2,0,.1)
        for b,j in((0,1),(.75,3),(1.5,2),(2.25,3),(3,1),(3.5,2)):p.pon(i*4+b,celesta(c[j]+24,1.6),.055,.5-.35*(j%3),.7,1)
        for b in range(4):p.pon(i*4+b,cascabel(),.035 if b%2 else .055,.35,.4,1)
        p.pon(i*4+2,cascabel(.12),.02,-.3,.4,1)
    mel(p,celesta,frase('C6:1.5 A5:.5 F5:2 B5:1.5 G5:.5 E5:2 A5:1.5 F5:.5 D5:1 F5:1 G5:3 -:1 C6:1.5 A5:.5 F5:1 A5:1 D6:1.5 B5:.5 G5:2 F5:1 A5:1 C6:1 A5:1 G5:3 -:1 D6:1.5 C6:.5 A5:2 C6:1.5 Bb5:.5 G5:2 A5:1 C6:1 F6:2 E6:1 C6:1 G5:2'),.2,-.1,.75);return p.sale('nieve',-21,2.8)
def desierto():# laúd, pandero y aire de caravana (modo frigio mayor de Mi)
    p=Pista(94,16)
    for i in range(16):
        r=[40,40,41,40,40,45,41,40,45,45,41,40,40,41,38,40][i];p.pon(i*4,colchon([r+12,r+19],4*p.b+1,650),.13,0,.4)
        for b,m in((0,0),(1.5,0),(2,7),(3,0),(3.5,12)):p.pon(i*4+b,cuerda(r+m,.7,1500,.99,.2),.24,-.15,.12,1)
        for b,x,g in((0,parche(82),.42),(1,tek(),.16),(1.5,tek(),.1),(2,parche(82),.26),(2.5,parche(96),.2),(3,tek(),.18),(3.5,tek(),.07),(3.75,tek(),.09)):p.pon(i*4+b,x,g,.15,.25,1)
        for b in(.5,1.5,2.5,3.5):p.pon(i*4+b,cascabel(.1),.022,.5,.3,1)
    f='E4:.5 F4:.5 G#4:1 A4:.5 G#4:.5 F4:1 E4:1.5 F4:.25 E4:.25 D4:1 E4:1 A4:.5 B4:.5 C5:1 B4:.5 A4:.5 G#4:1 F4:.5 G#4:.5 F4:.5 E4:2.5'
    g='B4:1 C5:.5 B4:.5 A4:.5 G#4:.5 A4:1 C5:1 B4:.5 A4:.5 G#4:1 E4:1 F4:.5 A4:.5 C5:1 B4:.5 A4:.5 G#4:.5 F4:.5 G#4:.5 A4:.5 G#4:.5 F4:.5 E4:2'
    mel(p,lambda m:cuerda(m,1.2,5200,.994,.7),frase(f)+frase(f,16)+frase(f,48),.42,.2,.3);mel(p,lambda m,d:flauta(m,d),frase(g,32),.2,.1,.6,1);mel(p,lambda m,d:flauta(m,d),frase(f,48),.08,-.3,.6,1);return p.sale('desierto',-20,1.9)
def playa():# tambores de acero y guitarra a contratiempo
    p=Pista(96,16);A=[[55,62,67,71],[60,64,67,72],[62,66,69,74],[60,64,67,72]];C=A*2+[[64,67,71,76],[60,64,67,72],[55,62,67,71],[62,66,69,74]]+A;bj=[43,48,50,48]*2+[40,48,43,50]+[43,48,50,48]
    for i,c in enumerate(C):
        for b in(1,3):
            for j,m in enumerate(c):p.pon(i*4+b+j*.012,cuerda(m,.2,3600,.97),.17,-.4,.25,1);p.pon(i*4+b+.5+j*.01,cuerda(m,.13,4200,.96),.08,-.4,.25,1)
        for b,m,d in((0,0,.6),(1.5,0,.25),(2,7,.4),(3,4 if i%4 else 0,.3),(3.5,7,.22)):p.pon(i*4+b,bajo(bj[i]+m-(12 if bj[i]+m>50 else 0),d),.4,0,.03)
        p.pon(i*4+2,bombo(),.42,0,.03);p.pon(i*4+2,caja(),.11,0,.2);p.pon(i*4,bombo(),.2,0,.03)
        for b in range(8):p.pon(i*4+b/2,hat(.04),.05 if b%2 else .028,.45,.1,1)
        p.pon(i*4+3.75,maraca(),.05,-.5,.2,1)
    m1='B4:.5 D5:.5 G5:1 -:.5 B5:.5 A5:.5 G5:.5 E5:1 G5:.5 E5:1 C5:.5 D5:.5 E5:.5 F#5:1 A5:1 -:.5 F#5:.5 E5:.5 D5:.5 E5:1.5 D5:.5 C5:1 A4:1'
    m2='B4:.5 D5:.5 G5:1 -:.5 B5:.5 A5:.5 G5:.5 E5:1 G5:.5 C6:1 B5:.5 A5:1 F#5:.5 A5:.5 D6:1 C6:.5 A5:.5 F#5:1 G5:3 -:1';m3='E5:1 G5:1 B5:1.5 A5:.5 G5:1 E5:1 C5:2 D5:1 G5:1 B5:1.5 A5:.5 A5:1 F#5:1 D5:2'
    mel(p,acero,frase(m1)+frase(m2,16)+frase(m3,32)+frase(m2,48),.24,.25,.4);mel(p,acero,frase(m3,32),.1,-.3,.4,oct=-12);return p.sale('playa',-20,1.6)
def campo():# vals de guitarra y acordeón
    p=Pista(118,24,3);C=[[50,57,62,66],[50,57,62,66],[55,59,62,67],[50,57,62,66],[52,59,64,67],[45,57,61,64],[50,57,62,66],[45,57,61,64]];C=C*2+[[47,54,59,62],[55,59,62,67],[50,57,62,66],[45,57,61,64],[55,59,62,67],[50,57,62,66],[45,57,61,64],[50,57,62,66]]
    for i,c in enumerate(C):
        p.pon(i*3,cuerda(c[0]-(12 if c[0]>50 else 0),1.3,1500,.996,.2),.42,0,.12,1)
        for b in(1,2):
            for j,m in enumerate(c[1:]):p.pon(i*3+b+j*.02,cuerda(m,.6,3400,.99),.17,-.3,.2,1)
        p.pon(i*3+1,maraca(),.045,.5,.15,1);p.pon(i*3+2,maraca(),.035,.5,.15,1);p.pon(i*3,bombo(58,.25,60),.18,0,.05)
    a='F#5:2 A5:1 D5:2 F#5:1 G5:1 F#5:1 E5:1 D5:3 E5:2 G5:1 C#5:2 E5:1 F#5:1 E5:1 D5:1 E5:3';b='F#5:2 A5:1 D6:2 A5:1 B5:1 A5:1 G5:1 F#5:3 G5:2 B5:1 A5:2 G5:1 F#5:1 E5:1 C#5:1 D5:3'.replace('G5:1 F#5:1 E5:1 C#5:1','E5:1 F#5:1 D5:1 F#5:1');c='D5:1 F#5:1 B5:1 B5:2 A5:1 A5:1 F#5:1 D5:1 E5:3 B5:2 G5:1 A5:2 F#5:1 E5:1 G5:1 C#5:1 D5:3'
    mel(p,lambda m,d:acorde(m,d),frase(a)+frase(b,24),.1,.25,.3,1);mel(p,lambda m:cuerda(m,1.1,5000,.995,.6),frase(c,48),.36,.25,.3);mel(p,lambda m,d:acorde(m,d),frase(c,48),.05,.3,.3,1);return p.sale('campo',-20,1.4)
def esteros():# marimba grave, ranitas y agua mansa
    p=Pista(88,12);C=[[57,60,64,67],[53,57,60,64],[48,55,60,64],[55,59,62,65]]*2+[[50,57,60,65],[57,60,64,67],[53,57,60,64],[52,56,59,64]]
    for i,c in enumerate(C):
        p.pon(i*4,colchon(c,4*p.b+1,800),.1,0,.5);p.pon(i*4,bajo(c[0]-12,.8),.3,0,.05);p.pon(i*4+2.5,bajo(c[0]-12 if i%2 else c[0]-5,.5),.2,0,.05)
        for b,j in((0,0),(.75,2),(1.5,1),(2,3),(2.75,2),(3.5,1)):p.pon(i*4+b,marimba(c[j]),.2,-.35,.3,1)
        for b in(1,3):p.pon(i*4+b,tek(),.06,.3,.4,1)
        if i%2:
            for q in(3,3.25):t=T(.12);p.pon(i*4+q,np.sin(2*np.pi*(330*t+900*t*t))*np.sin(np.pi*t/.12)*(.6+.4*np.sin(2*np.pi*55*t)),.045,.6,.5,1)
        for b in range(8):p.pon(i*4+b/2,maraca(),.02 if b%2 else .035,.5,.2,1)
    mel(p,kalimba,frase('E5:1 G5:.5 A5:1.5 G5:1 F5:1 E5:.5 C5:1.5 A4:1 G4:.5 C5:.5 E5:1 G5:2 F5:1 D5:.5 B4:1.5 -:1 E5:1 G5:.5 A5:1.5 C6:1 A5:1 G5:.5 F5:1.5 C5:1 E5:1 D5:.5 C5:1.5 G4:1 B4:1 D5:1 G5:2 F5:1 A5:.5 F5:.5 D5:2 E5:1 G5:.5 E5:.5 C5:2 A4:1 C5:1 F5:1 A5:1 G#5:1 E5:1 B4:2'),.3,.2,.45);return p.sale('esteros',-21,1.9)
def parkour():# rápida y saltarina
    p=Pista(132,16);C=[[57,60,64],[53,57,60],[60,64,67],[55,59,62]]*4;C[8:12]=[[62,65,69],[57,60,64],[53,57,60],[55,59,62]];bj=[45,41,48,43]*2+[50,45,41,43]+[45,41,48,43]
    for i,c in enumerate(C):
        for b in range(8):p.pon(i*4+b/2,bajo(bj[i]+(12 if b%2 else 0)-(12 if bj[i]>47 else 0),.17,900),.34,0,.02)
        for b in(0,1.5,2,3.5):p.pon(i*4+b,bombo(),.44 if b in(0,2) else .24,0,.02)
        for b in(1,3):p.pon(i*4+b,palma(),.3,.05,.2)
        for b in range(8):p.pon(i*4+b/2,hat(.05 if b%2==0 else .09,60),.05 if b%2 else .03,.4,.05,1)
        for b in range(16):p.pon(i*4+b/4,marimba(c[(b*2)%3]+12*(1+(b//3)%2),.25),.075,-.5+(b%4)*.3,.25,1)
        p.pon(i*4,colchon(c,4*p.b+.3,1500),.07,0,.3)
    m='E5:.5 A5:.5 -:.5 A5:.5 G5:.5 E5:1.5 F5:.5 A5:.5 -:.5 C6:.5 A5:2 G5:.5 E5:.5 -:.5 G5:.5 C6:1 G5:1 D5:.5 G5:.5 B5:1 A5:1 G5:1';n='F5:1 A5:1 D6:1.5 C6:.5 C6:1 A5:1 E5:2 F5:1 A5:1 C6:1.5 A5:.5 B5:.5 A5:.5 G5:1 B5:2'
    mel(p,lambda m:marimba(m,.5),frase(m)+frase(m,16)+frase(n,32)+frase(m,48),.34,.15,.3);mel(p,lambda m,d:acorde(m,d),frase(n,32),.06,.2,.3,1);return p.sale('parkour',-19,1.2)
def disco():# la pista de baile
    p=Pista(120,20);A=[[57,60,64,67],[53,57,60,64],[48,55,60,64],[55,59,62,67]];C=A*2+[[50,57,60,65],[57,60,64,67],[53,57,60,64],[52,56,59,64]]+A*2;bj=[33,41,36,43]*2+[38,33,41,40]+[33,41,36,43]*2
    for i,c in enumerate(C):
        lleno=i>=4;esp=8<=i<10
        for b in range(4):
            if not esp or b==0:p.pon(i*4+b,bombo(50,.34,110),.62,0,.01)
            p.pon(i*4+b+.5,hat(.13,26),.1,.3,.08)
            if b%2 and not esp:p.pon(i*4+b,palma(),.4,0,.25);p.pon(i*4+b,caja(),.14,0,.15)
        for b in range(16):p.pon(i*4+b/4,hat(.03,120),.028 if b%2 else .045,-.35,.05,1)
        for b in range(8):
            if not esp or b<2:p.pon(i*4+b/2,bajo(bj[i]+(12 if b%2 else 0),.2,1100),.42,0,.01)
        for b in(.5,1.25,2,2.75,3.5):
            for m in c[1:]:p.pon(i*4+b,lp((2*((hz(m)*T(.2))%1)-1)*np.exp(-T(.2)*11),3800),.07 if lleno else .045,-.3,.3)
        if lleno:p.pon(i*4,colchon([m+12 for m in c[1:]],4*p.b+.3,3000),.07,0,.35)
        for b in range(8):
            if i>=12 or i<4:p.pon(i*4+b/2+.25,celesta(c[(b*3)%4]+12,.35),.07,.5 if b%2 else -.5,.35)
    m='E5:1.5 C5:.5 A4:1 C5:1 F5:1.5 E5:.5 C5:2 G5:1.5 E5:.5 C5:1 E5:1 D5:1.5 B4:.5 G4:2';n='E5:.75 E5:.75 G5:.5 A5:2 C6:.75 A5:.75 G5:.5 F5:2 G5:.75 G5:.75 E5:.5 C5:1 E5:1 D5:1 E5:.5 G5:.5 B4:2';q='A5:2 F5:1 D5:1 E5:2 C5:1 A4:1 C5:1 F5:1 A5:2 G#5:2 B5:2'
    s=lambda m,d:lp(sum(2*(((hz(m)*(1+k))*T(d+.05))%1)-1 for k in(-.004,.004)),2700)*env(int((d+.05)*SR),.01,.08)
    mel(p,s,frase(m,16)+frase(q,32)+frase(n,48)+frase(n,64),.1,.1,.4,1);return p.sale('disco',-17,1.1)
if __name__=='__main__':
    for n in(sys.argv[1:] or 'plaza bosque nieve desierto playa campo esteros parkour disco'.split()):globals()[n]()
