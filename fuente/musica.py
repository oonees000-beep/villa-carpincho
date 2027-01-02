# OJO: los minijuegos y la excavación ahora usan temas hechos con ElevenLabs Music; de acá solo quedan en uso los de las zonas del mundo.
# Música original de los minijuegos: se compone y se sintetiza acá una sola vez y queda en public/musica.
# Cada tema es una vuelta exacta: el eco del final cae sobre el principio, así se repite sin que se note.
import numpy as np, subprocess, sys, os
SR = 32000; R = np.random.default_rng(7)
N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def hz(n):
    a = N[n[0]]; i = 1
    while n[i] in '#b': a += 1 if n[i] == '#' else -1; i += 1
    return 440 * 2 ** ((a + 12 * (int(n[i:]) + 1) - 69) / 12)
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def suave(n, a, r): e = np.ones(n); k = int(a * SR); m = int(r * SR); e[:k] = np.linspace(0, 1, k); e[-m:] *= np.linspace(1, 0, m); return e
def pasabajo(x, f, q=1):
    X = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (w / f) ** (2 * q)), len(x))
def pasaalto(x, f): X = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * (w / f) ** 2 / (1 + (w / f) ** 2), len(x))
def marimba(f, d): n = int(1.1 * SR); t = np.arange(n) / SR; return .8 * np.sin(2 * np.pi * f * t) * env(n, .002, .28) + .22 * np.sin(2 * np.pi * f * 3.93 * t) * env(n, .001, .06) + .06 * np.sin(2 * np.pi * f * 9.2 * t) * env(n, .001, .025)
def kalimba(f, d): n = int(1.6 * SR); t = np.arange(n) / SR; return .7 * np.sin(2 * np.pi * f * t) * env(n, .002, .5) + .2 * np.sin(2 * np.pi * f * 2.01 * t) * env(n, .002, .22) + .12 * np.sin(2 * np.pi * f * 5.4 * t) * env(n, .001, .05)
def cajita(f, d): n = int(1.4 * SR); t = np.arange(n) / SR; return .55 * np.sin(2 * np.pi * f * t) * env(n, .001, .45) + .25 * np.sin(2 * np.pi * f * 3 * t) * env(n, .001, .16) + .12 * np.sin(2 * np.pi * f * 6.1 * t) * env(n, .001, .05)
def cuerda(f, d, br=.5, dur=1.5):
    n = int(dur * SR); p = SR / f; L = int(p); x = R.uniform(-1, 1, L); x = np.convolve(np.r_[x, x[:4]], [br / 2, 1 - br, br / 2], 'same')[:L]; o = np.empty(n); b = x.copy(); k = 0
    while k < n: m = min(L, n - k); o[k:k + m] = b[:m]; b = .996 * (.5 * b + .5 * np.roll(b, 1)); k += L
    t = np.arange(n) * (L + .5) / p; t = t[t < n - 1]; o2 = np.interp(t, np.arange(n), o); o2 = np.r_[o2, np.zeros(n - len(o2))]; return .7 * o2 * suave(n, .001, .12)
def bajo(f, d): n = int(max(.12, d) * SR) + int(.08 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t); return .8 * x * suave(n, .006, .08) * np.exp(-t * 1.3)
def flauta(f, d): n = int(d * SR) + int(.1 * SR); t = np.arange(n) / SR; v = 1 + .005 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / .3); p = 2 * np.pi * np.cumsum(f * v) / SR; return (.6 * np.sin(p) + .14 * np.sin(2 * p) + .05 * np.sin(3 * p) + .012 * R.normal(size=n)) * suave(n, .035, .1)
def pulso(f, d): n = int(d * SR) + int(.05 * SR); t = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * f * k * t) / k * (1 if k % 2 else .3) for k in range(1, 9) if f * k < 9000); return .32 * x * suave(n, .004, .05) * np.exp(-t * 3)
def colchon(f, d):
    n = int(d * SR) + int(.5 * SR); t = np.arange(n) / SR; x = 0
    for q in (.996, 1, 1.0045): x = x + sum(np.sin(2 * np.pi * f * q * k * t + k * q * 9) / k ** 1.6 for k in range(1, 7))
    return .13 * x * suave(n, .28, .5)
def bombo(f, d): n = int(.3 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (48 * t + 9 * (1 - np.exp(-t * 34)) * .8)) * env(n, .002, .09)
def caja(f, d): n = int(.22 * SR); return .55 * pasaalto(R.normal(size=n), 1400) * env(n, .001, .055) + .4 * np.sin(2 * np.pi * 190 * np.arange(n) / SR) * env(n, .001, .04)
def escobilla(f, d): n = int(.2 * SR); return .42 * pasaalto(R.normal(size=n), 2600) * env(n, .012, .06)
def aro(f, d): n = int(.09 * SR); t = np.arange(n) / SR; return .55 * (np.sin(2 * np.pi * 1650 * t) + .6 * np.sin(2 * np.pi * 2480 * t)) * env(n, .0006, .014)
def platillo(f, d): n = int(.08 * SR); return .42 * pasaalto(R.normal(size=n), 6000) * env(n, .001, .018)
def maraca(f, d): n = int(.1 * SR); return .36 * pasaalto(R.normal(size=n), 4200) * env(n, .014, .022)
def gota(f, d): n = int(.4 * SR); t = np.arange(n) / SR; return .5 * np.sin(2 * np.pi * (f * t + 26 * (1 - np.exp(-t * 26)))) * env(n, .003, .07)
class Tema:
    def __init__(s, bpm, compases, tiempos=4, swing=0): s.b = 60 / bpm; s.t = tiempos; s.L = int(round(compases * tiempos * s.b * SR)); s.x = np.zeros((2, s.L)); s.r = np.zeros((2, s.L)); s.sw = swing
    def pon(s, ins, en, f, d=1, v=.5, pan=0, eco=.2):
        if s.sw and abs(en * 2 % 2 - 1) < .01: en += s.sw
        y = ins(f, d * s.b) * v; i = (int(en * s.b * SR) + R.integers(-60, 60)) % s.L; ix = (i + np.arange(len(y))) % s.L; g = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)])
        for c in (0, 1): np.add.at(s.x[c], ix, y * g[c]); np.add.at(s.r[c], ix, y * g[c] * eco)
    def linea(s, ins, compas, txt, v=.5, pan=0, eco=.25, oct=0):
        en = compas * s.t
        for w in txt.split():
            if w == '|': continue
            n, _, d = w.partition(':'); d = float(d or 1)
            if n != '-': s.pon(ins, en, hz(n) * 2 ** oct, d, v * R.uniform(.9, 1.05), pan, eco)
            en += d
    def acorde(s, ins, en, notas, d, v, abre=.5, eco=.3, rasgueo=.0):
        for i, n in enumerate(notas.split()): s.pon(ins, en + i * rasgueo, hz(n), d, v, (i / max(1, len(notas.split()) - 1) - .5) * abre, eco)
    def ritmo(s, ins, compases, pat, v, pan=0, eco=.1):
        for c in compases:
            for k, h in enumerate(pat):
                if h != '.': s.pon(ins, c * s.t + k * s.t / len(pat), 200, .2, v * (1 if h == 'X' else .55), pan, eco)
    def guarda(s, nombre):
        n = int(1.7 * SR); h = np.array([R.normal(size=n) * np.exp(-np.arange(n) / SR * 3.6) for _ in (0, 1)]); h = np.array([pasabajo(pasaalto(q, 260), 5200) for q in h]); y = s.x.copy()
        for c in (0, 1): k = np.zeros(s.L); k[:min(n, s.L)] = h[c][:s.L]; y[c] += np.fft.irfft(np.fft.rfft(s.r[c]) * np.fft.rfft(k), s.L) * .055
        y = np.array([pasabajo(pasaalto(q, 45), 14500) for q in y]); y /= np.sqrt((y ** 2).mean()); y = np.tanh(y * .19 * 1.5) / 1.5; y *= .82 / max(.82, np.abs(y).max())
        z = np.concatenate([y[:, -SR // 4:], y, y[:, :SR // 4]], 1); os.makedirs('public/musica', exist_ok=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', '-joint_stereo', '1', f'public/musica/{nombre}.mp3'], input=z.T.astype('<f4').tobytes(), check=True); print(nombre, round(s.L / SR, 4)); return s.L / SR
DUR = {}
T16 = range(16)
# ---- Carrera de nado: alegre y rápida
def nado():
    t = Tema(138, 16); P = ['C4 E4 G4', 'A3 C4 E4', 'F3 A3 C4', 'G3 B3 D4'] * 2 + ['F3 A3 C4', 'G3 B3 D4', 'E3 G3 B3', 'A3 C4 E4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4', 'G3 B3 D4']; B = ['C2', 'A1', 'F1', 'G1'] * 2 + ['F1', 'G1', 'E1', 'A1', 'F1', 'G1', 'C2', 'G1']
    for c in T16:
        for k in (.5, 1.5, 2.5, 3.5): t.acorde(cuerda, c * 4 + k, P[c], .4, .3, .9, .2, .02)
        f = hz(B[c]) * 2
        for k, m, d in ((0, 1, .9), (1.5, 1, .4), (2, 1.5, .9), (3.5, 2, .4)): t.pon(bajo, c * 4 + k, f * m, d, .6, 0, .04)
    M = ['E5 G5:.5 E5:.5 C5 D5:.5 E5:.5', 'A4 C5:.5 E5:.5 D5 C5', 'F5 A5:.5 F5:.5 C5 D5:.5 F5:.5', 'G5:1.5 F5:.5 E5 D5', 'E5 G5:.5 E5:.5 C5 D5:.5 E5:.5', 'A5 G5:.5 E5:.5 D5 E5', 'F5:.5 E5:.5 D5 A4 C5', 'D5:.5 E5:.5 D5:.5 B4:.5 G4:2']
    for i, m in enumerate(M): t.linea(marimba, i, m, .62, -.15)
    M = ['A5:1.5 G5:.5 F5 C5', 'B5:1.5 A5:.5 G5 D5', 'G5 E5:.5 G5:.5 B5 G5', 'A5:3 -:1', 'A5:.5 A5:.5 G5 F5 C5', 'B5:.5 B5:.5 A5 G5 D5', 'C6 G5:.5 E5:.5 G5 C6', 'B5:.5 A5:.5 G5:.5 F5:.5 D5:2']
    for i, m in enumerate(M): t.linea(flauta, 8 + i, m, .34, .15, .4); t.linea(marimba, 8 + i, m, .3, -.3, .2, -1)
    t.ritmo(bombo, T16, 'X.....X.X.....x.', .8); t.ritmo(caja, T16, '....X.......X...', .42, .1); t.ritmo(maraca, T16, 'xXxXxXxXxXxXxXxX', .7, .4); t.ritmo(aro, range(8, 16), 'X..X..X...X.X...', .3, -.4); return t
# ---- Lluvia de naranjas: valsecito de campo
def naranjas():
    t = Tema(168, 32, 3); C = ['G3 B3 D4', 'G3 B3 D4', 'C4 E4 G4', 'C4 E4 G4', 'D4 F#4 A4', 'D4 F#4 A4', 'G3 B3 D4', 'D4 F#4 A4'] * 2 + ['E3 G3 B3', 'E3 G3 B3', 'C4 E4 G4', 'G3 B3 D4', 'A3 C4 E4', 'D4 F#4 A4', 'G3 B3 D4', 'B3 D#4 F#4', 'E3 G3 B3', 'C4 E4 G4', 'G3 B3 D4', 'E3 G3 B3', 'A3 C4 E4', 'D4 F#4 A4', 'G3 B3 D4', 'D4 F#4 A4']
    for c, a in enumerate(C):
        r = a.split()[0]; f = hz(r); f = f / 2 if f > 150 else f; t.pon(bajo, c * 3, f if c % 2 == 0 else f * 1.5 / (2 if f * 1.5 > 200 else 1), .9, .55, 0, .04)
        for k in (1, 2): t.acorde(cuerda, c * 3 + k, a, .6, .28, .8, .25, .025)
    A = ['D5 B4 D5', 'G5:2 F#5', 'E5 G5 E5', 'C5:2 E5', 'D5 F#5 A5', 'C6:1.5 B5:.5 A5', 'B5 G5 D5', 'A5:3', 'D5 B4 D5', 'G5:2 A5', 'B5 G5 E5', 'C5 E5 G5', 'F#5 A5 F#5', 'D5 E5 F#5', 'G5:3', '-:3']
    for i, m in enumerate(A): t.linea(flauta, i, m, .4, .1, .4)
    A = ['B5:2 G5', 'E5 F#5 G5', 'C6:2 B5', 'A5 G5 D5', 'E5 A5 C6', 'B5 A5 F#5', 'G5:3', 'F#5:1.5 D#5:.5 B4', 'E5 G5 B5', 'E6:2 C6', 'D6 B5 G5', 'B5:2 G5', 'C6 A5 E5', 'D5 F#5 A5', 'G5 B5 G5', 'A5:1 F#5:1 D5:1']
    for i, m in enumerate(A): t.linea(kalimba, 16 + i, m, .55, -.15, .35); t.linea(flauta, 16 + i, m, .16, .3, .4, -1)
    t.ritmo(bombo, range(0, 32, 2), 'X.....', .55); t.ritmo(escobilla, range(32), '..x.X.', .7, .2); t.ritmo(maraca, range(16, 32), 'xxXxXx', .6, -.35); return t
# ---- Torre de pajaritos: cajita de música juguetona
def torre():
    t = Tema(112, 16, 4, .12); C = ['F3 A3 C4 E4', 'D3 F3 A3 C4', 'G3 Bb3 D4 F4', 'C3 E3 G3 Bb3'] * 2 + ['Bb3 D4 F4 A4', 'A3 C4 E4 G4', 'G3 Bb3 D4 F4', 'C3 E3 G3 Bb3', 'A3 C4 E4 G4', 'D3 F#3 A3 C4', 'G3 Bb3 D4 F4', 'C3 E3 G3 Bb3']
    for c, a in enumerate(C):
        n = a.split(); f = hz(n[0]); f = f / 2 if f > 125 else f
        for k, m in ((0, 1), (2, 1.5 if f < 100 else .75)): t.pon(bajo, c * 4 + k, f * m, .7, .55, 0, .05)
        for k in (1, 3): t.acorde(marimba, c * 4 + k, ' '.join(n[1:]), .3, .28, .7, .2)
    M = ['C5:.5 -:.5 A5:.5 C6:.5 A5 G5', 'F5:.5 -:.5 A5:.5 D6:.5 C6 A5', 'Bb5:.5 A5:.5 G5:.5 F5:.5 D5 G5', 'E5:.5 G5:.5 Bb5:.5 G5:.5 C5:2', 'C5:.5 -:.5 A5:.5 C6:.5 A5 G5', 'F5:.5 A5:.5 D6 C6:.5 A5:.5 F5', 'G5:.5 Bb5:.5 D6:.5 Bb5:.5 A5 G5', 'F5:.5 E5:.5 D5:.5 E5:.5 C5:2', 'D6 Bb5:.5 F5:.5 D5 F5', 'C6 A5:.5 E5:.5 C5 E5', 'Bb5 G5:.5 D5:.5 F5 G5', 'E5:.5 F5:.5 G5:.5 Bb5:.5 C6:2', 'E6 C6:.5 A5:.5 G5 A5', 'F#5 A5:.5 C6:.5 D6 C6', 'Bb5:.5 A5:.5 Bb5:.5 D6:.5 G5 Bb5', 'A5:.5 G5:.5 E5:.5 D5:.5 C5 -']
    for i, m in enumerate(M): t.linea(cajita, i, m, .55, -.1, .45); 
    for c in range(8, 16): t.linea(flauta, c, ['F4:4', 'E4:4', 'D4:4', 'E4:4', 'G4:4', 'F#4:4', 'F4:4', 'E4:4'][c - 8], .2, .3, .5)
    t.ritmo(bombo, T16, 'X.......x.X.....', .5); t.ritmo(aro, T16, '....X.......X..x', .42, .25); t.ritmo(platillo, T16, 'x.x.x.x.x.x.x.x.', .7, -.3); return t
# ---- Carpincho saltarín: liviano, con aire
def saltarin():
    t = Tema(126, 16); C = ['D4 F#4 A4', 'B3 D4 F#4', 'G3 B3 D4', 'A3 C#4 E4'] * 2 + ['G3 B3 D4', 'A3 C#4 E4', 'F#3 A3 C#4', 'B3 D4 F#4', 'G3 B3 D4', 'A3 C#4 E4', 'D4 F#4 A4', 'A3 C#4 E4']; B = ['D2', 'B1', 'G1', 'A1'] * 2 + ['G1', 'A1', 'F#1', 'B1', 'G1', 'A1', 'D2', 'A1']
    for c, a in enumerate(C):
        n = a.split(); n = n + [n[0][:-1] + str(int(n[0][-1]) + 1)]; t.acorde(colchon, c * 4, a, 4, .32, 1, .5)
        for k in range(8): t.pon(pulso, c * 4 + k * .5, hz(n[(0, 1, 2, 3, 2, 1, 2, 3)[k]]) * 2, .3, .26, np.sin(k * 1.3) * .6, .45)
        for k in (0, .75, 1.5, 2.5, 3): t.pon(bajo, c * 4 + k, hz(B[c]) * 2, .45, .5, 0, .03)
    M = ['F#5:1.5 A5:.5 D6 A5', 'F#5:1.5 E5:.5 D5:2', 'B5:1.5 A5:.5 G5 D5', 'E5:1.5 F#5:.5 E5:2', 'F#5:1.5 A5:.5 D6 E6', 'F#6:1.5 E6:.5 D6 B5', 'D6 B5 G5 B5', 'A5:3 -', 'B5:.75 D6:.75 G6:.5 F#6 D6', 'E6:.75 C#6:.75 A5:.5 E5:2', 'F#5:.75 A5:.75 C#6:.5 E6 C#6', 'D6:3 -', 'B5:.75 D6:.75 G6:.5 F#6 E6', 'C#6:.75 E6:.75 A6:.5 G6 E6', 'F#6:1.5 E6:.5 D6 A5', 'C#6:1 E6:1 A5:2']
    for i, m in enumerate(M): t.linea(kalimba if i < 8 else cajita, i, m, .5, .1, .5)
    t.ritmo(bombo, T16, 'X...X...X...X...', .6); t.ritmo(escobilla, T16, '....X.......X...', .9, .1); t.ritmo(platillo, T16, '..X...X...X...X.', .9, .3); return t
# ---- Sanguchería: bossa fresquita
def sanguches():
    t = Tema(132, 16); C = ['C4 E4 G4 B4', 'C4 E4 G4 A4', 'D4 F4 A4 C5', 'G3 B3 F4 A4'] * 2 + ['F3 A3 C4 E4', 'F3 Ab3 C4 D4', 'E3 G3 B3 D4', 'A3 C#4 E4 G4', 'D4 F4 A4 C5', 'G3 B3 F4 A4', 'C4 E4 G4 B4', 'G3 B3 F4 A4']; B = ['C2', 'A1', 'D2', 'G1'] * 2 + ['F1', 'F1', 'E1', 'A1', 'D2', 'G1', 'C2', 'G1']
    for c, a in enumerate(C):
        for k in ((0, 1.5, 3) if c % 2 == 0 else (.5, 2, 3.5)): t.acorde(cuerda, c * 4 + k, a, .5, .27, .7, .25, .008)
        f = hz(B[c]) * 2
        for k, m, d in ((0, 1, 1.3), (1.5, 1.5 if f < 120 else .75, .4), (2, 1.5 if f < 120 else .75, 1.3), (3.5, 1, .4)): t.pon(bajo, c * 4 + k, f * m, d, .52, 0, .04)
    M = ['E5:1.5 G5:.5 B5:.5 A5:.5 G5', 'E5:.5 D5:.5 E5:1 A4:2', 'F5:1.5 A5:.5 C6:.5 B5:.5 A5', 'F5:.5 E5:.5 D5:1 B4:2', 'E5:1.5 G5:.5 B5:.5 C6:.5 B5', 'A5:.5 G5:.5 E5:1 C5:2', 'D5:.5 F5:.5 A5:1 C6 A5', 'G5:1.5 F5:.5 D5:2', 'A5:1.5 C6:.5 E6 C6', 'Ab5:1.5 C6:.5 D6 C6', 'B5:1.5 G5:.5 E5 G5', 'A5:1 C#6:1 E6:2', 'F6:.5 E6:.5 D6:1 A5 F5', 'B5:.5 A5:.5 G5:1 F5 D5', 'E5:1.5 G5:.5 C6:2', 'B5:.5 A5:.5 F5:.5 D5:.5 B4:2']
    for i, m in enumerate(M): t.linea(flauta if i < 8 else marimba, i, m, .36 if i < 8 else .55, .12, .35)
    t.ritmo(aro, T16, 'X..X..X...X..X..', .38, .3); t.ritmo(maraca, T16, 'XxxXxxXxXxxXxxXx', .8, -.4); t.ritmo(bombo, T16, 'X..xX...X..xX...', .42); return t
# ---- Bichoblock: tranquilo, para pensar
def bloques():
    t = Tema(82, 16, 4, .16); C = ['F3 A3 C4 E4', 'E3 G3 B3 D4', 'D3 F3 A3 C4', 'C3 E3 G3 B3'] * 2 + ['Bb2 D3 F3 A3', 'A2 C3 E3 G3', 'G2 Bb2 D3 F3', 'C3 E3 G3 Bb3', 'F3 A3 C4 E4', 'D3 F#3 A3 C4', 'G2 Bb2 D3 F3', 'C3 E3 G3 Bb3']
    for c, a in enumerate(C):
        n = a.split(); t.acorde(colchon, c * 4, a, 3.6, .36, .9, .5); f = hz(n[0]); f = f / 2 if f > 100 else f
        for k, m, d in ((0, 1, 1.4), (1.75, 1, .3), (2.5, 1.5 if f < 80 else 1, 1.1)): t.pon(bajo, c * 4 + k, f * m, d, .62, 0, .05)
        for k, i in ((.5, 2), (1.5, 3), (2.5, 1), (3.5, 2)): t.pon(kalimba, c * 4 + k, hz(n[i]) * 2, .5, .24, .5 if k % 2 < 1 else -.5, .5)
    M = ['-:1 C5:.5 E5:.5 G5:1.5 E5:.5', 'D5:1.5 B4:.5 -:2', '-:1 A4:.5 C5:.5 F5:1.5 E5:.5', 'C5:1 G4:1 -:2', '-:1 C5:.5 E5:.5 A5:1.5 G5:.5', 'E5:1 D5:.5 B4:.5 G4:2', '-:1 F5:.5 E5:.5 D5 A4', 'C5:3 -', 'D5:.5 F5:.5 A5:1.5 G5:.5 F5', 'E5:1.5 C5:.5 G4:2', 'D5:.5 F5:.5 Bb5:1 A5 F5', 'G5:1.5 E5:.5 C5:2', '-:.5 A5:.5 C6:1 A5 E5', 'F#5:1.5 D5:.5 A4:2', 'Bb4:.5 D5:.5 F5:1 A5 G5', 'E5:1 D5:.5 C5:.5 -:2']
    for i, m in enumerate(M): t.linea(cajita if i >= 8 else marimba, i, m, .48, 0, .5)
    t.ritmo(bombo, T16, 'X.....x.x.X.....', .75); t.ritmo(caja, T16, '....X.......X...', .3, .05, .3); t.ritmo(platillo, T16, 'x.xxx.x.x.xxx.x.', .7, .3); return t
# ---- La Gran Excavación: misterio amable
def pozo():
    t = Tema(92, 16); C = ['A2 E3 A3 C4', 'F2 C3 F3 A3', 'D3 A3 D4 F4', 'E3 G#3 B3 D4'] * 2 + ['F2 C3 F3 A3', 'G2 D3 G3 B3', 'C3 G3 C4 E4', 'A2 E3 A3 C4', 'D3 A3 D4 F4', 'F2 C3 F3 A3', 'E3 G#3 B3 D4', 'E3 G#3 B3 D4']
    for c, a in enumerate(C):
        n = a.split(); t.acorde(colchon, c * 4, a, 4, .4, 1, .7); f = hz(n[0]); f = f / 2 if f > 90 else f
        for k in (0, 1.5, 3): t.pon(bajo, c * 4 + k, f, .7, .58, 0, .08)
        for k in range(8): t.pon(marimba, c * 4 + k * .5, hz(n[(1, 2, 3, 2, 1, 3, 2, 3)[k]]) * (2 if c % 4 == 3 and k > 4 else 1), .3, .27, .55 * (-1) ** k, .4)
    M = ['A5:1.5 E5:.5 C5 E5', 'F5:1 A5:1 C6:2', 'D6:1.5 A5:.5 F5 A5', 'G#5:1 B5:1 E5:2', 'A5:1.5 E5:.5 C5 E5', 'C6:1 A5:1 F5:2', 'D5:.5 F5:.5 A5:1 D6 C6', 'B5:1.5 G#5:.5 E5:2', 'C6:1.5 A5:.5 F5 C5', 'D6:1.5 B5:.5 G5 D5', 'E6:1 C6:1 G5:2', 'A5:3 -', 'F5:.5 A5:.5 D6:1 C6 A5', 'A5:.5 G5:.5 F5:1 C5 F5', 'E5:.5 G#5:.5 B5:1 D6 B5', 'G#5:1 B4:1 E5:2']
    for i, m in enumerate(M): t.linea(kalimba, i, m, .52, .1, .7)
    for c in T16: t.pon(gota, c * 4 + (2.75, 1.25, 3.5, .75)[c % 4], (900, 1200, 760, 1040)[c % 4], .2, .3, (-.7, .6, .2, -.4)[c % 4], 1.4)
    t.ritmo(bombo, T16, 'X.....x...X.....', .55); t.ritmo(aro, T16, '....x..x....X...', .3, .4, .5); t.ritmo(maraca, T16, 'x.X.x.X.x.X.x.X.', .55, -.4); return t
for n, f in list(globals().items()):
    if n in ('nado', 'naranjas', 'torre', 'saltarin', 'sanguches', 'bloques', 'pozo') and (len(sys.argv) < 2 or n in sys.argv[1:]): DUR[n] = f().guarda(n)
