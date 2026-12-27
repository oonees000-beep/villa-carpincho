// El carpincho minero: sus animaciones se posan con el modelo 3D, con la herramienta en las manos, y se guardan como cuadros.
// Cada tipo tiene un ciclo: cava, abajo, arriba (el golpe), anda, trepa y quieto.
import {T, Avatar, filmar, kit, INK1, piel, extru} from './escena.js';
const sin = Math.sin, PI2 = Math.PI * 2, ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const CICLO = {cava: 14, abajo: 14, arriba: 14, anda: 14, trepa: 12, quieto: 16}, GOLPE = .56;
/* la herramienta nace en la mano y apunta hacia adelante (+z) */
const pico = (m, f, L = .5) => k => { k.cyl(.05, .058, 1.25, m, [0, 0, .42], [Math.PI / 2, 0, 0], 10); k.box(.15, .2, .17, '#5b4650', [0, 0, .98], undefined, .03); const s = q => { q.moveTo(-L, -.14); q.quadraticCurveTo(-L * .5, .1, 0, .12); q.quadraticCurveTo(L * .5, .1, L, -.14); q.quadraticCurveTo(L * .45, -.03, 0, -.07); q.quadraticCurveTo(-L * .45, -.03, -L, -.14); q.closePath(); }; k.add(extru(s, 1, .1, .025), f, [-.05, 0, 1], [Math.PI / 2, Math.PI / 2, 0]); };
const HERR = [
  k => { k.cyl(.05, .055, 1.1, '#c98d50', [0, 0, .32], [Math.PI / 2, 0, 0], 10); k.box(.34, .08, .09, '#a4683a', [0, 0, -.24], undefined, .03); k.add(extru(q => { q.moveTo(-.19, 0); q.lineTo(.19, 0); q.lineTo(.18, .3); q.quadraticCurveTo(.12, .47, 0, .54); q.quadraticCurveTo(-.12, .47, -.18, .3); q.closePath(); }, 1, .04, .02), '#c9d1da', [0, .02, .84], [Math.PI / 2, 0, 0]); k.cyl(.065, .065, .14, '#8d9aa8', [0, 0, .82], [Math.PI / 2, 0, 0], 10); },
  pico('#a4683a', '#9b98aa'), pico('#8a5230', '#dfe7ee', .56),
  ...[['#ffc93c', '#c9d1da', '#e0a01f'], ['#b47cf0', '#8bf0ff', '#8a5fc4']].map(([m, p, d]) => k => { k.box(.36, .42, .62, m, [0, .04, .16], undefined, .1); k.box(.4, .12, .3, d, [0, .04, .12], undefined, .04); k.cyl(.16, .19, .14, '#5b4650', [0, .04, .52], [Math.PI / 2, 0, 0], 16); k.cyl(.012, .16, .62, p, [0, .04, .88], [Math.PI / 2, 0, 0], 14); for (let i = 0; i < 4; i++) k.tor(.145 - i * .034, .024, '#ffffff', [0, .04, .64 + i * .13], [.25, 0, 0]); k.tor(.13, .035, '#5b4650', [0, .34, .1], [0, Math.PI / 2, 0]); })];
/* w: cuánto está levantada. Sube despacio, cae de golpe y rebota apenas */
const alza = u => u < .42 ? ss(0, .42, u) : u < GOLPE ? 1 - Math.pow((u - .42) / (GOLPE - .42), 2.2) : .13 * sin((u - GOLPE) / (1 - GOLPE) * Math.PI);
const POSE = {
  cava: (w, v, t) => { const a = t ? -1.15 + v * .05 : -.4 - 2.05 * w; return {a, h: (t ? .02 : .12 - 2.2 * w) * 1 - a, D: {bx: t ? .2 + v * .02 : .3 - .5 * w, by: t ? -.06 : -.12 + .13 * w, hx: t ? -.12 : -.14 + .2 * w, llx: .42, lrx: -.42, bg: t ? 0 : -.22 * w}}; },
  abajo: (w, v, t) => { const a = t ? -1.05 + v * .05 : -1 - .95 * w; return {a, h: 1.42 - a, D: {bx: .36 - .3 * w, by: -.14 + .2 * w + v * .015, hx: .22 - .2 * w, llx: .3, lrx: -.3, llz: .14, lrz: -.14}}; },
  arriba: (w, v, t) => { const a = t ? -2.5 + v * .05 : -2.75 + .75 * w; return {a, h: -1.45 - a, D: {bx: -.14, by: .05 - .16 * w + v * .015, hx: -.42, llx: .12, lrx: -.12, llz: .12, lrz: -.12}}; }
};
const GIRO = {cava: 1.32, abajo: 1.0, arriba: 1.05, anda: 1.22, trepa: Math.PI, quieto: .72};
export const minero = (look, n, tipo) => { const l = {...look}; delete l.mano; if (!l.cabeza && !l.disfraz) l.cabeza = 'casco'; return filmar('min' + tipo + n + JSON.stringify(l), l, CICLO[tipo], foto => {
  const a = new Avatar(); a.set(l); const h = kit(HERR[n], INK1, piel), g = new T.Group(); g.add(h); const mano = a.hang(3, g); g.position.set(-.6, .8, .2); a.o.rotation.y = GIRO[tipo]; const N = CICLO[tipo], taladro = n > 2, dt = 1 / 60;
  if (tipo === 'trepa') { mano.removeFromParent(); const e = new T.Group(); e.add(h); e.position.set(-.38, .62, -.62); e.rotation.set(-1.25, .5, 0); a.hang(0, e); }
  const pon = u => { if (POSE[tipo]) { const w = taladro ? 0 : alza(u), q = POSE[tipo](w, taladro ? sin(u * PI2 * 3) : 0, taladro); g.rotation.x = q.h; g.position.x = -.5; a.pose(9.3, {dt, fijo: {...q.D, alx: q.a, arx: q.a, alz: -.42, arz: .42}}); } else if (tipo === 'trepa') { const s = sin(u * PI2); a.pose(9.3, {dt, fijo: {alx: -2.55 - s * .6, arx: -2.55 + s * .6, alz: -.12, arz: .12, llx: -.45 + s * .5, lrx: -.45 - s * .5, bz: s * .07, by: Math.abs(s) * .05, hx: -.18, hz: -s * .05}}); } else if (tipo === 'anda') { a.fase = u * PI2; a.k = 1; a.kr = .55; g.rotation.x = -1.15; a.pose(9.3, {dt: 1e-5, walk: 1, run: 1, fijo: {arx: -.95, arz: .12}}); a.B[3].rotation.x = -.95 + .1 * sin(u * PI2 * 2); g.rotation.x = -1.4; } else { const s = sin(u * PI2); g.rotation.x = -1.4 + s * .02; a.pose(9.3, {dt, fijo: {arx: -.95, arz: .12, alz: .1 + s * .03, by: -.012 + s * .012, bx: s * .012, hx: -.02 - s * .025, hy: sin(u * PI2) * .12}}); } };
  pon(0); for (let i = 0; i < N; i++) { pon(i / N); foto(a.o); } a.drop(); }); };
