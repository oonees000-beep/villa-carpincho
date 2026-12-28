// Muebles de plaza compartidos por la villa y los barrios, y los yacarés de la laguna.
import {T, kit, INK1} from './escena.js';
const MAD = ['#d79a5a', '#c98a4a', '#d29352'], HIE = '#2f4a4f', HIE2 = '#3d6167';
/* caño y aro livianos */
const cano = (k, P, r, c) => k.add(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), P.length * 2 - 1, r, 5), c);
export const aro = (k, R, r, c, p, e = [Math.PI / 2, 0, 0], n = 14) => k.add(new T.TorusGeometry(R, r, 5, n), c, p, e);
/* pone algo girado alrededor de (x, z) */
const giro = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return {p: (u, y, w) => [x + u * c + w * s, y, z - u * s + w * c], a}; };
/* banco de plaza: listones de madera curvados, patas de hierro con voluta y apoyabrazos */
export const banco = (k, x, z, a = 0, L = 1.7) => { const {p} = giro(x, z, a), R = (u, y, w, l, h, d, c, rx = 0) => { const g = new T.BoxGeometry(l, h, d); g.rotateX(rx); k.add(g, c, p(u, y, w), [0, a, 0]); };
  [[-.2, .485, .06], [-.05, .47, 0], [.1, .47, 0], [.25, .485, -.12]].forEach(([w, y, r], i) => R(0, y, w, L, .06, .125, MAD[i % 3], r));
  [[-.3, .66, -.22], [-.345, .82, -.26], [-.4, .98, -.32]].forEach(([w, y, r], i) => R(0, y, w, L, .125, .055, MAD[(i + 1) % 3], r));
  for (const e of [-1, 1]) { const u = e * (L / 2 - .12), t = (P, r = .034) => cano(k, P.map(([w, y]) => p(u, y, w)), r, HIE);
    t([[.33, .02], [.3, .16], [.2, .3], [.24, .42], [.3, .44]]); t([[-.33, .02], [-.27, .18], [-.2, .32], [-.24, .5], [-.33, .74], [-.44, 1.06]]); t([[.28, .43], [.05, .42], [-.22, .43]], .03); t([[-.33, .7], [-.12, .74], [.14, .73], [.29, .68], [.31, .56], [.24, .45]], .032);
    for (const w of [.34, -.34]) k.cyl(.062, .075, .05, HIE2, p(u, .025, w), undefined, 10); k.sph(.05, HIE2, p(u, 1.08, -.45)); } };
/* lo que ocupa un banco girado, en circulitos */
export const huellaBanco = (x, z, a = 0) => [-.58, 0, .58].map(u => [x + u * Math.cos(a), z - u * Math.sin(a), .3]);
/* farol de plaza: base torneada, poste con anillos y lámpara de vidrio con sombrerito */
export const farol = (k, x, z) => { const Y = (r0, r1, h, c, y, n = 14) => k.cyl(r0, r1, h, c, [x, y, z], undefined, n);
  Y(.17, .2, .1, HIE, .05); Y(.11, .16, .2, HIE2, .2); Y(.045, .062, 1.75, HIE, 1.12, 10); for (const [y, r] of [[.33, .1], [1.05, .075], [1.95, .085]]) aro(k, r - .02, .028, HIE2, [x, y, z]);
  for (const e of [-1, 1]) cano(k, [[x + e * .03, 1.7, z], [x + e * .2, 1.74, z], [x + e * .24, 1.86, z], [x + e * .15, 1.9, z]], .02, HIE);
  Y(.17, .1, .09, HIE, 2.02, 6); k.add(new T.CylinderGeometry(.215, .14, .4, 6), '#fff0b3', [x, 2.27, z]); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.sin(a), s = Math.cos(a); cano(k, [[x + c * .145, 2.07, z + s * .145], [x + c * .22, 2.47, z + s * .22]], .016, HIE); }
  Y(.25, .25, .05, HIE, 2.49, 6); k.add(new T.ConeGeometry(.27, .24, 6), HIE2, [x, 2.63, z]); k.sph(.05, '#ffc93c', [x, 2.78, z]); };
/* maceta de piedra repleta de flores */
export const maceta = (k, x, z, r, n) => { k.add(new T.LatheGeometry([[r * .82, 0], [r * .9, .06], [r * .86, .12], [r * 1.02, .4], [r * 1.12, .46], [r * 1.12, .54], [r * .98, .56], [r * .94, .48]].map(q => new T.Vector2(...q)), 28), '#ece5f1', [x, 0, z]); k.tor(r * .93, .025, '#b7aec6', [x, .24, z]); k.sph(r * .97, '#3f8f3f', [x, .46, z], [1, .42, 1]);
  const C = [['#ff6f8d', '#ffd1dc', '#ffffff'], ['#ffb52e', '#ffe07a', '#ff8a4a'], ['#a97af0', '#dcc6ff', '#ffffff'], ['#ff86b5', '#ffc93c', '#ffffff']][n % 4];
  for (let i = 0; i < 34; i++) { const q = Math.sqrt((i + .5) / 34), a = i * 2.39996, d = q * r * .98, y = .5 + r * .42 * Math.sqrt(Math.max(0, 1 - q * q * .92)), p = [x + Math.cos(a) * d, y, z + Math.sin(a) * d]; if (i % 4 === 3) { k.sph(.07, i % 8 === 3 ? '#66bb4b' : '#4ea53f', [p[0], y + .03, p[2]], [1, .8, 1]); continue; } k.sph(.079, C[i % 3], p, [1, .7, 1]); k.sph(.032, i % 3 ? '#ffd23f' : '#fff6c8', [p[0], y + .05, p[2]]); } };

/* ---------- yacarés ----------
   nadan en ronda según la hora, así todos los jugadores los ven en el mismo lugar */
const RONDAS = [{x: 28.7, z: 9.3, a: 1.9, b: .7, v: .2, f: 0}, {x: 29.2, z: 5.7, a: 1.4, b: .5, v: -.26, f: 2}];
const lugar = (q, t) => { const w = q.f + t * q.v, x = q.x + Math.cos(w) * q.a, z = q.z + Math.sin(w) * q.b, s = Math.sign(q.v); return [x, z, Math.atan2(-Math.sin(w) * q.a * s, Math.cos(w) * q.b * s)]; };
const BOLAS = [[.95, .3], [.5, .4], [0, .46], [-.5, .4], [-.95, .27]]; // a lo largo del cuerpo: distancia y radio
let ahora = [];
export const yacares = () => ahora;
/* corre un punto afuera del yacaré; devuelve además cuál tocó */
export const fueraDeYacares = (x, z, r = .3) => { let toco = null; for (const y of ahora) { if (Math.hypot(x - y.x, z - y.z) > 2.2) continue; const s = Math.sin(y.r), c = Math.cos(y.r); for (const [d, R] of BOLAS) { const a = y.x + s * d, b = y.z + c * d, D = Math.hypot(x - a, z - b); if (D < R + r) { const u = D > .01 ? (x - a) / D : c, v = D > .01 ? (z - b) / D : -s; x = a + u * (R + r); z = b + v * (R + r); toco = y; } } } return [x, z, toco]; };
const V = '#6fae4c', V2 = '#4f8a3a', PANZA = '#c5e59a';
const modelo = () => { const o = new T.Group(), cuerpo = new T.Group(); o.add(cuerpo);
  cuerpo.add(kit(k => { k.sph(.42, V, [0, .1, 0], [1, .62, 1.75]); k.sph(.33, V, [0, .1, .55], [1.02, .62, 1.1]); k.sph(.3, V, [0, .08, -.62], [.95, .6, 1.25]); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) k.add(new T.ConeGeometry(.065 - i * .004, .15, 5), V2, [e * .13, .345 - Math.abs(i - 2) * .02, .42 - i * .22], [-.25, 0, 0]); for (const [z, e] of [[.36, 1], [.36, -1], [-.42, 1], [-.42, -1]]) k.sph(.13, V, [e * .4, .02, z], [1.25, .5, .8], [0, e * .5, 0]); }));
  const cabeza = new T.Group(); cabeza.position.set(0, .1, .82); cuerpo.add(cabeza);
  cabeza.add(kit(k => { k.box(.36, .1, .72, V, [0, -.03, .32], undefined, .05); k.box(.3, .03, .62, '#f48aa0', [0, .035, .32], undefined, .01); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) k.add(new T.ConeGeometry(.026, .07, 5), '#ffffff', [e * .145, .06, .12 + i * .12]); }));
  const boca = new T.Group(); boca.position.set(0, .06, .02); cabeza.add(boca);
  boca.add(kit(k => { k.box(.46, .19, .32, V, [0, .07, .04], undefined, .08); k.box(.36, .12, .68, V, [0, .055, .34], undefined, .055); k.sph(.13, V, [0, .075, .64], [1.25, .7, .8]); for (const e of [-1, 1]) { k.sph(.032, V2, [e * .06, .155, .67]); k.sph(.115, V, [e * .15, .19, .02]); k.sph(.088, '#fff6b0', [e * .165, .205, .06]); k.sph(.045, '#1b1512', [e * .175, .215, .13], [.6, 1.3, .6]); k.sph(.016, '#ffffff', [e * .165, .245, .155]); } for (let i = 0; i < 4; i++) for (const e of [-1, 1]) k.add(new T.ConeGeometry(.026, .07, 5), '#ffffff', [e * .15, -.02, .2 + i * .12], [Math.PI, 0, 0]); for (let i = 0; i < 3; i++) k.sph(.03, V2, [(i % 2 ? .06 : -.05), .12, .26 + i * .11], [1.2, .5, 1]); }));
  const cola = []; let p = cuerpo, z = -.85; for (let i = 0; i < 4; i++) { const g = new T.Group(); g.position.set(0, i ? 0 : .08, z); p.add(g); const r = .25 - i * .052; g.add(kit(k => { k.sph(r, V, [0, 0, -.12], [.85, .72, 1.15]); for (const q of [-.02, -.2]) k.add(new T.ConeGeometry(.05 - i * .006, .16 - i * .02, 5), V2, [0, r * .62, q], [-.3, 0, 0]); }, INK1)); cola.push(g); p = g; z = -.27; }
  const ola = new T.Mesh(new T.RingGeometry(.86, .93, 36), new T.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .55, depthWrite: false})); ola.rotation.x = -Math.PI / 2; ola.scale.set(.62, 1.35, 1); ola.position.y = .012; o.add(ola); return {o, cuerpo, boca, cola, ola}; };
export const armarYacares = s => { const M = RONDAS.map(() => { const m = modelo(); s.add(m.o); return m; }); ahora = RONDAS.map(() => ({x: 0, z: 0, r: 0, m: 0, ab: 0}));
  return (dt, T0, quieto, cerca) => { const t = quieto ? 0 : Date.now() / 1000 % 1e5; RONDAS.forEach((q, i) => { const a = ahora[i], m = M[i]; [a.x, a.z, a.r] = lugar(q, t); a.m = Math.max(0, a.m - dt); m.o.position.set(a.x, -.02 + Math.sin(T0 * 1.7 + i) * .02, a.z); m.o.rotation.y = a.r;
    const d = cerca(a.x + Math.sin(a.r) * .9, a.z + Math.cos(a.r) * .9), quiere = a.m > 0 ? (a.m > .45 ? 0 : .75) : d < 1.9 ? .55 + Math.sin(T0 * 5) * .08 : (T0 + i * 3) % 9 < 1.1 ? .4 : .03; a.ab += (quiere - a.ab) * Math.min(1, dt * (a.m > 0 ? 26 : 7)); m.boca.rotation.x = -a.ab; const w = quieto ? 0 : 1; m.cuerpo.rotation.y = Math.sin(T0 * 2.4 + i) * .05 * w; m.cola.forEach((c, j) => c.rotation.y = Math.sin(T0 * 2.4 + i - j * .7) * .2 * w); m.ola.scale.set(.62 + Math.sin(T0 * 2) * .03, 1.35 + Math.sin(T0 * 2) * .05, 1); }); }; };
