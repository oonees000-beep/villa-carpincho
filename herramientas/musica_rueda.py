# Música de Villa Rueda y sus minijuegos: compuesta y sintetizada acá, da vueltas sin corte. Usa los instrumentos de fuente/musica.py
exec(open('fuente/musica.py').read().split('\nDUR = {}')[0])
D={}
def base(t,B,pat,n,ins=bajo,v=.6):
    for c in range(n):
        f=hz(B[c%len(B)])*2
        for k,m,d in pat: t.pon(ins,c*t.t+k,f*m,d,v,0,.04)
def golpes(t,n,P):
    for ins,p,v in P: t.ritmo(ins,range(n),p,v)
def fin(t,n): t.guarda(n); D[n]=round(t.L/SR,4)
# el pueblo: guitarra saltarina, silbido de flauta y escobillas
def pueblo():
    t=Tema(112,16,4,.08); A=['F3 A3 C4 E4','D3 F3 A3 C4','G3 A#3 D4 F4','C3 E3 G3 A#3']*2+['A#3 D4 F4 A4','C4 E4 G4 A#4','A3 C4 E4 G4','D3 F#3 A3 C4','G3 A#3 D4 F4','C3 E3 G3 A#3','F3 A3 C4 E4','C3 E3 G3 A#3']; B=['F1','D1','G1','C1']*2+['A#0','C1','A0','D1','G1','C1','F1','C1']
    for c in range(16):
        for k in(0,1.5,2.5,3.5): t.acorde(cuerda,c*4+k,A[c],.4,.24,.9,.2,.025)
    base(t,B,((0,1,.9),(1,1.5,.5),(2,2,.9),(3,1.5,.5)),16)
    M=['C5:1.5 D5:.5 F5 A5','G5:.5 F5:.5 D5:3','A#4:1.5 C5:.5 D5 F5','E5:.5 D5:.5 C5:3','C5:1.5 D5:.5 F5 A5','C6:.5 A5:.5 F5:3','D5:.5 F5:.5 G5 A#5:.5 A5:.5 G5','E5 C5 E5:2','F5:1.5 G5:.5 A5 D6','C6:.5 A#5:.5 G5:3','C6:1.5 A5:.5 G5 E5','F#5:.5 A5:.5 C6:3','A#5:1.5 A5:.5 G5 F5','E5:.5 F5:.5 G5 E5 C5','F5:3 C5','F5:.5 G5:.5 A5:.5 G5:.5 E5:2']
    for c,m in enumerate(M): t.linea(flauta,c,m,.42,.15,.35); (t.linea(marimba,c,m,.2,-.4,.3) if c>7 else 0)
    golpes(t,16,((bombo,'X...x...X...x...',.55),(escobilla,'..x...X...x...X.',.5),(maraca,'x.x.x.x.x.x.x.x.',.35),(aro,'....X.......X..x',.3))); fin(t,'pueblo')
# carreras: rápida, con bajo galopante y plomo en la melodía
def autos():
    t=Tema(158,16); B=['E1','E1','G1','A1']*2+['C2','D2','E1','E1','C2','D2','B1','B1']; A=['E3 B3 E4','E3 B3 E4','G3 D4 G4','A3 E4 A4']*2+['C3 G3 C4','D3 A3 D4','E3 B3 E4','E3 B3 E4','C3 G3 C4','D3 A3 D4','B2 F#3 B3','B2 F#3 B3']
    base(t,B,[(k*.5,1 if k%4!=3 else 2,.42) for k in range(8)],16,bajo,.62); base(t,B,[(k*.5,1,.3) for k in range(8)],16,pulso,.3)
    for c in range(16):
        for k in(0,1.5,3): t.acorde(pulso,c*4+k,A[c],.7,.34,.8,.2)
        t.acorde(colchon,c*4,A[c],4,.3,.7,.3)
    M=['E5:.5 G5:.5 B5 A5:.5 G5:.5 E5','E5:.5 G5:.5 B5 D6:.5 B5:.5 A5','B5:1.5 A5:.5 G5 D5','A5:.5 G5:.5 E5 A5:2','E5:.5 G5:.5 B5 A5:.5 G5:.5 E5','B5:.5 D6:.5 E6 D6:.5 B5:.5 A5','B5:1.5 D6:.5 B5 G5','A5:.5 B5:.5 D6 E6:2','E6:1.5 D6:.5 C6 G5','F#5:.5 A5:.5 D6 C6:.5 A5:.5 F#5','G5:1.5 A5:.5 B5 E5','B5:.5 A5:.5 G5:.5 A5:.5 B5:2','E6:1.5 G6:.5 E6 C6','D6:.5 C6:.5 A5 F#5:.5 A5:.5 D6','D#6:1.5 B5:.5 F#5 B5','B5:.5 C#6:.5 D#6:.5 F#6:.5 B5:2']
    for c,m in enumerate(M): t.linea(pulso,c,m,.62,.12,.35)
    golpes(t,16,((bombo,'X...X...X...X.x.',.75),(caja,'....X.......X...',.6),(platillo,'x.X.x.X.x.X.x.X.',.42))); t.ritmo(caja,(7,15),'....X...X.X.XXXX',.45); fin(t,'autos')
# heladería: cajita de música en tres tiempos
def helados():
    t=Tema(132,24,3); A=['C4 E4 G4','A3 C4 E4','F3 A3 C4','G3 B3 D4']*2+['F3 A3 C4','G3 B3 D4','E3 G3 B3','A3 C4 E4','D3 F3 A3','G3 B3 D4','C4 E4 G4','C4 E4 G4']+['A3 C4 E4','E3 G3 B3','F3 A3 C4','G3 B3 D4','C4 E4 G4','D3 F3 A3','G3 B3 D4','C4 E4 G4']; B=['C2','A1','F1','G1']*2+['F1','G1','E1','A1','D1','G1','C2','C2','A1','E1','F1','G1','C2','D1','G1','C2']
    for c in range(24):
        for k in(1,2): t.acorde(cuerda,c*3+k,A[c],.5,.24,.8,.2,.015)
    base(t,B,((0,1,.9),),24,bajo,.5)
    M=['G5 E5 G5','C6:2 A5','F5 A5 C6','B5:2 G5','E5 G5 C6','E6:2 C6','A5:.5 B5:.5 C6 A5','G5:3','A5 C6 F6','D6:2 B5','G5 B5 E6','C6:2 A5','F5 A5 D6','B5 G5 B5','C6 G5 E5','C5:3','A5 E5 C6','B5:2 G5','A5 F5 A5','G5 B5 D6','E6 C6 G5','A5:2 C6','D6 B5 G5','C6:3']
    for c,m in enumerate(M): t.linea(cajita,c,m,.6,.15,.45); t.linea(kalimba,c,m,.22,-.35,.4)
    golpes(t,24,((bombo,'X.....',.4),(platillo,'..x.x.',.3),(maraca,'x.x.x.',.25))); fin(t,'helados')
# skate: funk con bajo que salta
def skate():
    t=Tema(104,16,4,.1); B=['A1','A1','D2','E2']*4; A=['G3 C4 E4','G3 C4 E4','F#3 A3 C4','G#3 B3 D4']*4
    base(t,B,((0,1,.35),(.75,1,.2),(1.5,1.5,.3),(2.25,2,.2),(2.75,1.782,.25),(3.5,1.5,.3)),16,bajo,.72)
    for c in range(16):
        for k in(.5,1.25,2.5,3.25,3.75): t.acorde(cuerda,c*4+k,A[c],.18,.22,.8,.12,.008)
    M=['A4:.75 C5:.75 D5:.5 E5:2','-:.5 G5:.5 E5:.5 D5:.5 C5 A4','A4:.75 C5:.75 D5:.5 F#5:2','E5:.5 D5:.5 B4 G#4:2','A4:.75 C5:.75 D5:.5 E5:2','A5:.5 G5:.5 E5:.5 D5:.5 E5:2','F#5:.75 E5:.75 D5:.5 C5 D5','B4:.5 D5:.5 E5 G#5:2','A5:1.5 G5:.5 E5 D5','E5:.5 G5:.5 A5 C6:.5 A5:.5 G5','F#5:1.5 A5:.5 F#5 D5','E5:.5 G#5:.5 B5:3','A5:.75 C6:.75 A5:.5 G5:2','E5:.5 D5:.5 C5:.5 D5:.5 E5:2','D5:.75 F#5:.75 A5:.5 C6 A5','B5:.5 G#5:.5 E5:3']
    for c,m in enumerate(M): t.linea(pulso if c<8 else flauta,c,m,.5,.15,.3); (t.linea(kalimba,c,m,.2,-.4,.3) if c>7 else 0)
    golpes(t,16,((bombo,'X..x..X...X..x..',.75),(caja,'....X..x.x..X...',.55),(platillo,'x.xXx.x.x.xXx.xX',.4),(palma if 'palma' in globals() else aro,'....X.......X...',.35))); fin(t,'skate')
# arcade: chiptune
def arcade():
    t=Tema(146,16); A=['C4 E4 G4','G3 B3 D4','A3 C4 E4','F3 A3 C4']*2+['D4 F4 A4','G3 B3 D4','C4 E4 G4','A3 C#4 E4','D4 F4 A4','G3 B3 D4','C4 E4 G4','G3 B3 D4']; B=['C2','G1','A1','F1']*2+['D2','G1','C2','A1','D2','G1','C2','G1']
    for c in range(16):
        n=A[c].split()
        for k in range(16): t.pon(pulso,c*4+k*.25,hz(n[k%3])*(2 if k%6>2 else 1),.22,.22,(-.5 if k%2 else .5),.15)
    base(t,B,((0,1,.45),(.5,2,.3),(1,1,.45),(1.5,2,.3),(2,1,.45),(2.5,2,.3),(3,1.5,.45),(3.5,2,.3)),16,pulso,.55)
    M=['E5:.5 G5:.5 C6 B5:.5 C6:.5 G5','D5:.5 G5:.5 B5 A5:.5 B5:.5 G5','C5:.5 E5:.5 A5 G5:.5 A5:.5 E5','F5:.5 A5:.5 C6 D6:.5 C6:.5 A5','G5:.5 C6:.5 E6 D6:.5 C6:.5 G5','B5:.5 D6:.5 G6 F6:.5 D6:.5 B5','C6:.5 E6:.5 A6 G6:.5 E6:.5 C6','A5:.5 C6:.5 F6 E6:.5 D6:.5 C6','D6:1.5 A5:.5 F5 A5','B5:1.5 G5:.5 D5 G5','E6:1.5 C6:.5 G5 C6','C#6:1.5 A5:.5 E5 A5','F6:.5 E6:.5 D6 A5:.5 D6:.5 F6','D6:.5 B5:.5 G5 B5:.5 D6:.5 G6','E6:.5 D6:.5 C6:.5 G5:.5 C6:2','G5:.5 A5:.5 B5:.5 D6:.5 G6:2']
    for c,m in enumerate(M): t.linea(pulso,c,m,.62,0,.3)
    golpes(t,16,((bombo,'X...X...X...X...',.6),(platillo,'..x...x...x...xx',.4),(caja,'....X.......X...',.4))); fin(t,'arcade')
for f in(pueblo,autos,helados,skate,arcade): f()
print(D)
