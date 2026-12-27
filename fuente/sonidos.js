// Sonidos hechos en el momento con Web Audio: no hay archivos para descargar.
let c = null, sal = null, on = true; const LS = 'villa-carpincho-sonido'; try { on = localStorage.getItem(LS) !== '0'; } catch (e) {}
const listo = () => { if (!on) return false; if (!c) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; c = new A(); sal = c.createDynamicsCompressor(); const g = c.createGain(); g.gain.value = .5; g.connect(sal); sal.connect(c.destination); sal = g; } if (c.state === 'suspended') c.resume().catch(() => {}); return c.state !== 'closed'; };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => listo(), {capture: true, once: true});
const tono = (a, b, d, v = .2, tipo = 'sine', en = 0) => { const t = c.currentTime + en, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, b), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(.012, d * .3)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(sal); o.start(t); o.stop(t + d + .02); };
let nb = null; const ruido = (d, f, f2, v = .15, q = 1, en = 0, tipo = 'bandpass') => { if (!nb) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const t = c.currentTime + en, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(sal); s.start(t, Math.random() * .6, d + .02); };
const r = (a, b) => a + Math.random() * (b - a);
const S = {
  pop() { const k = r(.94, 1.08); tono(380 * k, 820 * k, .075, .3); }, tic() { const k = r(.96, 1.06); tono(900 * k, 1250 * k, .04, .14, 'triangle'); },
  abrir() { tono(360, 640, .08, .26); tono(560, 980, .09, .22, 'sine', .06); }, cerrar() { tono(760, 340, .1, .24); },
  comprar() { [660, 880, 1175, 1568].forEach((f, i) => tono(f, f, .13, .16, 'triangle', i * .06)); }, error() { tono(230, 170, .13, .2, 'triangle'); tono(200, 130, .16, .2, 'triangle', .11); },
  moneda() { tono(988, 988, .07, .13, 'square'); tono(1319, 1319, .26, .12, 'square', .07); }, premio() { [523, 659, 784, 1047, 1319].forEach((f, i) => tono(f, f, .2, .15, 'triangle', i * .08)); },
  salto() { tono(250, 610, .17, .22); }, caer() { ruido(.09, 260, 110, .3, .8); }, chapuzon() { ruido(.34, 1500, 380, .3, .7); tono(300, 110, .2, .16); }, sacudir() { ruido(.3, 2400, 1300, .1, 2); },
  paso(q) { if (q === 'agua') ruido(.13, r(700, 950), 420, .09, 1.2); else if (q === 'madera') { tono(r(170, 205), 95, .06, .15, 'triangle'); ruido(.03, 900, 500, .05); } else if (q === 'nieve') ruido(.1, r(2300, 2900), 1500, .055, .8); else if (q === 'arena') ruido(.09, r(1300, 1600), 800, .05, .6); else ruido(.06, r(480, 640), 260, .1, .9); },
  enviar() { tono(520, 940, .08, .2); }, mensaje() { tono(740, 780, .06, .15, 'triangle'); tono(1040, 1080, .09, .15, 'triangle', .07); },
  puerta() { tono(180, 90, .07, .28, 'triangle'); tono(392, 392, .1, .13, 'triangle', .08); tono(587, 587, .16, .13, 'triangle', .16); }, viajar() { tono(300, 1200, .28, .14); ruido(.28, 600, 3200, .06, 1.2); },
  sentar() { tono(420, 230, .12, .18); }, parar() { tono(250, 470, .11, .18); }, gesto() { tono(520, 720, .07, .2, 'triangle'); tono(720, 960, .08, .18, 'triangle', .07); },
  punto() { const k = r(.98, 1.03); tono(880 * k, 1320 * k, .08, .16, 'triangle'); }, golpe() { ruido(.16, 420, 90, .34, .8); tono(200, 70, .18, .22, 'triangle'); }, fin() { [784, 659, 523, 784, 1047].forEach((f, i) => tono(f, f, .16, .14, 'triangle', i * .1)); }
};
export const suena = (n, x) => { try { if (listo()) S[n](x); } catch (e) {} };
export const conSonido = () => on;
export const ponerSonido = v => { on = v; try { localStorage.setItem(LS, v ? '1' : '0'); } catch (e) {} if (!v && c) c.suspend().catch(() => {}); else suena('pop'); };
