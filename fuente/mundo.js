// El mundo abierto: 128 × 96 pasos, todo recorrible. Los datos de acá sirven para dibujar, chocar, nadar y para el mapa.
import {T, Kit, kit, GEO, toon, VC, INK2, INK1, rnd, waterT, lamp, dock, house, tower, bird, prism, BUILD} from './escena.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const LIM = [-61, 61, -44, 45];
const curva = (p, n) => new T.CatmullRomCurve3(p.map(([x, z]) => new T.Vector3(x, 0, z))).getPoints(n).map(v => [v.x, v.z]);
const RIO = curva([[27, -70], [25, -50], [30, -36], [29, -24], [22, -9], [26.5, 6], [20, 20], [23.5, 31], [23, 50]], 90);
const SENDAS = [
  [2.2, curva([[-66, 6], [-48, 3], [-28, 3.5], [-10, .6], [0, -.6], [9, .4], [18, 2.2], [26, 1.6], [36, 3], [50, -1], [68, -2]], 90)],
  [2.1, curva([[-4.4, -1.4], [-4.2, .8], [-1.2, 4.6], [.8, 9], [-2, 17], [2, 27], [-1, 34], [0, 37]], 50)],
  [1.7, curva([[3.3, -2.4], [3.3, -.5]], 4)], [1.7, curva([[-10.4, -2], [-10.4, 1]], 4)],
  [1.8, curva([[9, .2], [11, -8], [6, -17], [9, -26], [2, -33], [-6, -37]], 50)],
  [1.8, curva([[-14, 1.5], [-22, -8], [-32, -14], [-44, -20], [-50, -30]], 50)],
  [1.8, curva([[-2, 17], [-16, 18], [-30, 21], [-46, 23], [-60, 24]], 50)],
  [1.8, curva([[8, -21], [18, -25], [29, -25], [40, -26], [50, -28.6]], 40)],
  [1.8, curva([[1, 26], [12, 30], [23, 30], [36, 31], [52, 34]], 40)],
  [1.6, curva([[36, 3], [36, 10], [38.5, 13]], 14)], [1.6, curva([[47, -.4], [50, -12], [50, -28.6]], 30)], [1.5, curva([[-13, 1], [-15, 9], [-11, 12.6]], 14)]
];
const cerca = (P, x, z) => { let m = 1e9; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - t * dx, z - az - t * dz); if (d < m) m = d; } return m; };
const LAGOS = [[3.5, 2.1, 2.75, 1.75], [47, 14, 9.5, 6.5], [54.5, 22, 5.5, 3.6], [-5, -39, 3.6, 2.4], [-54, 29.5, 3.4, 2.2], [-27, -27, 3.4, 2.3]];
const ANCHO = 2.9, mar = x => 39.6 + Math.sin(x * .22) * 1.1 + Math.sin(x * .09 + 2) * .9;
const lago = (x, z, k = 1) => LAGOS.some(l => Math.hypot((x - l[0]) / l[2], (z - l[1]) / l[3]) < k);
// puentes y muelles: x, z, medio largo, medio ancho
const TABLAS = [[25.6, 1.7, 4.4, 1.15], [29, -25, 4.4, 1.05], [23.3, 30.3, 4.4, 1.05], [40.2, 13.6, 2.6, .6], [52, 38.5, .6, 3.4]];
export const deck = (x, z) => TABLAS.some(t => Math.abs(x - t[0]) < t[2] && Math.abs(z - t[1]) < t[3]);
export const wet = (x, z) => !deck(x, z) && (lago(x, z, .94) || z > mar(x) + .3 || cerca(RIO, x, z) < ANCHO - .25);
const orilla = (x, z, m) => lago(x, z, 1 + m * .35) || z > mar(x) - m || cerca(RIO, x, z) < ANCHO + m;
const enSenda = (x, z, m) => SENDAS.some(([w, P]) => cerca(P, x, z) < w / 2 + m);

export const ZONAS = [
  {n: 'Plaza', x: -1, z: 3, c: '#ffc93c', in: (x, z) => Math.hypot((x + 3) / 15, (z - 1) / 10) < 1},
  {n: 'Montaña nevada', x: 2, z: -31, c: '#ffffff', in: (x, z) => z < -26 + Math.sin(x * .2) * 1.5 && x > -21 && x < 24},
  {n: 'Bosque', x: -33, z: -12, c: '#3f9a4a', in: (x, z) => x < -20 && z < -5},
  {n: 'Quebrada', x: 48, z: -22, c: '#e8734a', in: (x, z) => x > 33 && z < -9},
  {n: 'Esteros', x: 36, z: 8, c: '#3fa9e0', in: (x, z) => x > 29 && z < 28},
  {n: 'Playa', x: 0, z: 35, c: '#f6d58a', in: (x, z) => z > 31.5},
  {n: 'Campo', x: -28, z: 19, c: '#c9d84a', in: (x, z) => x < -18 && z > 9},
  {n: 'Pradera', x: 10, z: 14, c: '#93d959', in: () => true}];
export const zona = (x, z) => ZONAS.find(q => q.in(x, z));

/* ---------- piso ---------- */
const mancha = (g, x, z, rx, rz, c, s) => { const r = rnd(s), f = [r() * 6, r() * 6, r() * 6]; g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832, k = 1 + .07 * Math.sin(a * 3 + f[0]) + .05 * Math.sin(a * 7 + f[1]) + .025 * Math.sin(a * 13 + f[2]); g.lineTo(x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k); } g.fill(); };
const linea = (g, P, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
const VARIAS = (() => { const r = rnd(33), L = []; for (let i = 0; i < 700; i++) L.push([r() * 176 - 88, r() * 144 - 72, .7 + r() * 1.9, r()]); return L; })();
const costa = (g, off, x0, x1) => { g.beginPath(); g.moveTo(x0, 90); for (let x = x0; x <= x1; x += .7) g.lineTo(x, mar(x) + off); g.lineTo(x1, 90); g.fill(); };
export const piso = (g, x0, z0, x1, z1, agua) => {
  g.fillStyle = '#86cf4e'; g.fillRect(x0, z0, x1 - x0, z1 - z0);
  mancha(g, -52, -34, 37, 34, '#5fae48', 11); mancha(g, -46, 30, 34, 19, '#b9d158', 12); mancha(g, 52, 13, 25, 18, '#74bf62', 13);
  mancha(g, 60, -40, 32, 32, '#dd9a62', 14); mancha(g, 62, -42, 28, 27, '#e8aa70', 15); mancha(g, 4, -56, 27, 31, '#d3ebf4', 16); mancha(g, 4, -58, 25.5, 31, '#f5fcff', 17);
  for (const [x, z, a, k] of VARIAS) { if (x < x0 - 3 || x > x1 + 3 || z < z0 - 3 || z > z1 + 3) continue; const q = zona(x, z).n; g.fillStyle = q === 'Montaña nevada' ? 'rgba(170,215,235,.35)' : q === 'Quebrada' ? (k < .5 ? 'rgba(200,110,60,.22)' : 'rgba(255,220,170,.3)') : k < .5 ? 'rgba(255,255,150,.17)' : 'rgba(30,110,50,.13)'; g.beginPath(); g.ellipse(x, z, a, a * .5, k - .5, 0, 7); g.fill(); }
  g.fillStyle = '#ddb371'; costa(g, -8.3, x0 - 1, x1 + 1); g.fillStyle = '#f6dc9f'; costa(g, -8, x0 - 1, x1 + 1);
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#c99a5c' : '#b98748'; g.fillRect(-41, 25.3 + i * 1.05, 13, .62); } // surcos
  for (const [w, P] of SENDAS) linea(g, P, w + .3, '#d9a566'); for (const [w, P] of SENDAS) linea(g, P, w, '#f0cb8c');
  mancha(g, -1.8, 1.6, 4.4, 2.6, '#d9a566', 21); mancha(g, -1.8, 1.6, 4.25, 2.45, '#f0cb8c', 21);
  g.fillStyle = '#bfe4f2'; g.beginPath(); g.ellipse(13, -37, 6.2, 3.8, 0, 0, 7); g.fill(); g.fillStyle = '#d9f3fb'; g.beginPath(); g.ellipse(13, -37, 5.9, 3.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = .1; for (const [a, b, c, d] of [[9, -37.500, 12, -36.8], [13, -38.6, 16, -37.8], [12, -35.6, 15.500, -35.2]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2, b - .5, c, d); g.stroke(); }
  // orillas y agua
  linea(g, RIO, ANCHO * 2 + 1.3, '#d9a566'); linea(g, RIO, ANCHO * 2 + 1, '#f0cb8c'); for (const [k, c] of [[.42, '#d9a566'], [.3, '#f0cb8c']]) { g.fillStyle = c; for (const l of LAGOS) { g.beginPath(); g.ellipse(l[0], l[1], l[2] + k, l[3] + k, 0, 0, 7); g.fill(); } }
  const tapa = f => { if (agua) f('#4db6ea'); else { g.globalCompositeOperation = 'destination-out'; f('#000'); g.globalCompositeOperation = 'source-over'; } };
  tapa(c => { linea(g, RIO, ANCHO * 2, c); g.fillStyle = c; for (const l of LAGOS) { g.beginPath(); g.ellipse(l[0], l[1], l[2], l[3], 0, 0, 7); g.fill(); } costa(g, 0, x0 - 1, x1 + 1); });
};

/* ---------- plantas ---------- */
const dos = f => { const k = new Kit(); f(k); return mergeGeometries(k.g); };
export const planta = () => ({
  arbol: dos(k => { k.cyl(.17, .27, 1.7, '#9a6238', [0, .85, 0], undefined, 10); k.add(GEO.hoja, '#ffffff'); }),
  pino: dos(k => { k.cyl(.15, .22, 1, '#8a5636', [0, .5, 0], undefined, 8); for (const [y, r, h] of [[1.35, 1.15, 1.5], [2.15, .9, 1.3], [2.9, .62, 1.15]]) k.add(new T.ConeGeometry(r, h, 14), '#ffffff', [0, y, 0]); }),
  nevado: dos(k => { k.cyl(.15, .22, 1, '#8a5636', [0, .5, 0], undefined, 8); for (const [y, r, h] of [[1.35, 1.15, 1.5], [2.15, .9, 1.3], [2.9, .62, 1.15]]) { k.add(new T.ConeGeometry(r, h, 14), '#4d9a86', [0, y, 0]); k.add(new T.ConeGeometry(r * .62, h * .6, 14), '#ffffff', [0, y + h * .215, 0]); } }),
  palmera: dos(k => { for (let i = 0; i < 6; i++) k.cyl(.15 - i * .01, .19 - i * .01, .6, i % 2 ? '#b98350' : '#a87244', [Math.pow(i / 5, 2) * .55, .3 + i * .52, 0], [0, 0, -i * .035], 9); for (let i = 0; i < 7; i++) { const a = i * .9; k.sph(.8, i % 2 ? '#5fb845' : '#4aa23c', [.55 + Math.cos(a) * .75, 3.15 - (i % 2) * .08, Math.sin(a) * .75], [1, .12, .3], [0, -a, 0]); } for (const [x, z] of [[.4, .2], [.7, .15], [.55, -.15]]) k.sph(.14, '#8a5636', [x, 2.95, z]); }),
  cardon: dos(k => { k.add(new T.CapsuleGeometry(.27, 1.9, 6, 12), '#5fa04c', [0, 1.1, 0]); for (const [s, y, h] of [[1, 1.1, .7], [-1, .8, .55]]) { k.add(new T.CapsuleGeometry(.15, .3, 5, 10), '#5fa04c', [s * .38, y, 0], [0, 0, 1.57]); k.add(new T.CapsuleGeometry(.16, h, 5, 10), '#6cb057', [s * .58, y + h * .55, 0]); } k.sph(.12, '#ff7d92', [0, 2.34, 0]); k.sph(.08, '#ff7d92', [.58, 2.0, 0]); }),
  mata: dos(k => { k.add(GEO.hoja, '#ffffff', [0, -.62, 0], [0, 0, 0], [.55, .36, .55]); }),
  junco: dos(k => { for (let i = 0; i < 5; i++) { const h = 1 + i % 3 * .3, x = (i - 2) * .16; k.cyl(.018, .03, h, '#4f8f38', [x, h / 2, i % 2 * .14], [0, 0, -(i - 2) * .06], 6); if (i % 2) k.cyl(.06, .06, .3, '#8a5a34', [x + (i - 2) * .03, h, i % 2 * .14], undefined, 8); } }),
  roca: dos(k => { k.sph(.5, '#ffffff', [0, .18, 0], [1.2, .8, 1]); k.sph(.3, '#e8e8f0', [.5, .1, .25], [1.1, .8, 1]); }),
  hongo: dos(k => { k.cyl(.1, .14, .4, '#fff4e0', [0, .2, 0], undefined, 10); k.add(new T.SphereGeometry(.34, 18, 8, 0, 6.2832, 0, 1.57), '#e8485f', [0, .36, 0], [0, 0, 0], [1, .8, 1]); for (const [x, y, z] of [[0, .6, .1], [.18, .52, .16], [-.2, .5, .14], [.05, .5, -.2]]) k.sph(.055, '#ffffff', [x, y, z]); }),
  camalote: dos(k => { k.cyl(.55, .55, .05, '#5fb845', [0, 0, 0], undefined, 18); k.cyl(.35, .35, .05, '#74c957', [.62, .01, .3], undefined, 16); for (let i = 0; i < 5; i++) k.sph(.11, '#d9a4f7', [Math.cos(i * 1.257) * .12, .12, Math.sin(i * 1.257) * .12], [1, .9, 1]); k.sph(.07, '#ffe08a', [0, .18, 0]); }),
  girasol: dos(k => { k.cyl(.035, .045, 1.15, '#4f8f38', [0, .58, 0], undefined, 7); for (let i = 0; i < 9; i++) k.sph(.12, '#ffc62e', [Math.cos(i * .698) * .2, 1.2 + Math.sin(i * .698) * .2, .05], [1, 1, .4]); k.sph(.15, '#7a4a2a', [0, 1.2, .1], [1, 1, .5]); })
});
const pasto = () => { const b = []; for (let i = 0; i < 4; i++) b.push(new T.ConeGeometry(.028, .26 + i * .03, 5).translate(0, .13, 0).rotateX(.35).rotateY(i * 1.6).toNonIndexed()); return mergeGeometries(b); };
export const flor = () => dos(k => { k.cyl(.012, .012, .26, '#4b9c38', [0, .13, 0], undefined, 5); for (let i = 0; i < 6; i++) k.add(new T.SphereGeometry(.05, 7, 5), '#ffffff', [Math.cos(i * 1.047) * .065, .27, Math.sin(i * 1.047) * .065], [0, 0, 0], [1, .5, 1]); k.sph(.04, '#ffc93c', [0, .29, 0]); });

/* lugares fijos: círculos que no se atraviesan */
const FIJOS = [[-3.6, -3.5, 2.35], [-10.4, -3.7, 2.35], [3.3, -4.4, 1.3], [-1.35, -1.5, .15], [7.4, 3.6, .15], [-6.6, 3.2, .15], [9.8, -4.4, 1.1], [-14.6, 7.6, 2], [-46.4, -25, 2.3], [-41.5, -20.6, .7], [-45, 15.3, 2.8], [-50.5, 19.5, 1], [-14, -40, 1.7], [5.4, -30.6, .7], [54.6, 35, 1.4], [38.4, -8.2, .5], [39.6, -8.2, .5], [40.6, -8.2, .5], [-34.8, 16.2, .8], [-36.8, 16.6, .8], [-25, 23.5, .8], [-11, 11.6, .55], [-7.8, 13.4, .55], [-13.6, 14.2, .55]];
const CERCO = []; for (let x = -42; x <= -27; x += 1.5) { CERCO.push([x, 24.6, 0]); CERCO.push([x, 33.2, 0]); } for (let z = 24.6; z <= 33.2; z += 1.433) { CERCO.push([-42, z, 1]); if (z < 28 || z > 30.5) CERCO.push([-27, z, 1]); }
export const PUERTAS = [
  {x: -4.55, z: -1.3, l: [-3.6, 3.95, -1.9], h: [-5.6, 0, -5, -1.6, 4.6, -1.2], t: 'Tienda', go: 'tienda'}, {x: 3.3, z: -1.8, l: [3.3, 4.15, -3.2], h: [2, 0, -5.8, 4.6, 6.5, -3], t: 'Clanes', go: 'club'}, {x: -10.4, z: -1.1, l: [-9.4, .55, -1.3], h: [-13, 0, -5, -7.6, 3.2, -1.9], t: 'Barrios', barrios: 1}];
/* puertas de los minijuegos, guardadas para cuando vuelvan (sumarlas a PUERTAS) */
export const JUEGOS = [{x: 41.6, z: 13.6, l: [41.6, 2.1, 13], h: [40.6, 0, 12.9, 43, 1, 14.3], t: 'Carrera de nado', game: 'nado'}, {x: -10.9, z: 13, l: [-11, 4.2, 11.6], h: [-12.6, 0, 10.6, -9.4, 4.2, 12.6], t: 'Lluvia de naranjas', game: 'naranjas'}, {x: 39.5, z: -6.9, l: [39.5, 1.9, -8.2], h: [38, 0, -8.7, 41, 1.4, -7.7], t: 'Torre de pajaritos', game: 'torre'}];
/* monedas para buscar, una vuelta por día */
export const MONEDAS = [[14, 10], [-19, 5], [-31, -7], [-24, -29.5], [-55, -38], [-57, -9], [-40, -33], [-14.500, -34], [-5, -39], [13, -37], [22, -40], [17, -14], [38, -36], [58, -40], [57, -14], [45, -20], [58, 6], [54.5, 22], [47, 14], [52, 41], [30, 36], [8, 43], [-24, 36], [-45, 37], [-34.500, 28.8], [-57, 18], [-52, 9], [-20, 26], [10, 21], [33, 18]];

const REJA = new Map(), clave = (a, b) => a * 1000 + b, poner = o => { const a = Math.floor(o[0] / 5), b = Math.floor(o[1] / 5), k = clave(a, b); if (!REJA.has(k)) REJA.set(k, []); REJA.get(k).push(o); };
export const cercaDe = (x, z) => { const a = Math.floor(x / 5), b = Math.floor(z / 5), L = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = REJA.get(clave(a + i, b + j)); if (q) L.push(...q); } return L; };
export const ARBOLES = []; // tipo, x, z, tamaño, giro, color
let listo = false;
const sembrar = () => {
  if (listo) return; listo = true; const r = rnd(77), pon = (t, x, z, q, c, rad) => { ARBOLES.push([t, x, z, q, r() * 6.28, c]); if (rad) poner([x, z, rad]); };
  FIJOS.forEach(poner); CERCO.forEach(([x, z]) => poner([x, z, .12]));
  const libre = (x, z, m) => !orilla(x, z, m) && !enSenda(x, z, .7 + m * .4) && !FIJOS.some(f => Math.hypot(x - f[0], z - f[1]) < f[2] + 1 + m) && !TABLAS.some(t => Math.abs(x - t[0]) < t[2] + 1.5 && Math.abs(z - t[1]) < t[3] + 1) && !(x > -43 && x < -26 && z > 23.5 && z < 34) && ![...PUERTAS, ...JUEGOS].some(p => Math.hypot(x - p.x, z - p.z) < 2.6) && !MONEDAS.some(p => Math.hypot(x - p[0], z - p[1]) < 1.3);
  for (let i = -79; i < 80; i += 2.6) for (let j = -60; j < 62; j += 2.6) {
    const x = i + r() * 2.1, z = j + r() * 2.1, borde = x < LIM[0] - .5 || x > LIM[1] + .5 || z < LIM[2] - .5, q = zona(x, z).n, a = r(), b = r(), v = ['#62b23c', '#55a63a', '#6fbf45', '#4c9d3f'][r() * 4 | 0], s = .8 + b * .5; if (z > 37 && !borde) continue; if (borde && z > mar(x) - 3) continue; if (borde ? orilla(x, z, .6) || a > .9 : !libre(x, z, .5)) continue;
    if (q === 'Bosque') { if (borde || a < .4) pon(b < .45 ? 'pino' : 'arbol', x, z, s * 1.08, b < .45 ? ['#3f9058', '#4a9c52', '#368552'][r() * 3 | 0] : v, .42); else if (a < .47) pon('mata', x, z, s, '#4a9c45', 0); else if (a < .52) pon('hongo', x, z, s, '#ffffff', 0); }
    else if (q === 'Montaña nevada') { if (borde || a < .2) pon('nevado', x, z, s * 1.05, '#ffffff', .4); else if (a < .25) pon('roca', x, z, s, '#c9d3e2', .55); }
    else if (q === 'Quebrada') { if (a < (borde ? .6 : .13)) pon('cardon', x, z, s, '#ffffff', .4); else if (a < .24) pon('roca', x, z, s * 1.1, '#d97f55', .65); }
    else if (q === 'Playa') { if (z < 36.500 && a < .1) pon('palmera', x, z, s * 1.05, '#ffffff', .3); }
    else if (q === 'Esteros') { if (borde || a < .15) pon('arbol', x, z, s, b < .35 ? '#e4576b' : v, .42); else if (a < .24) pon('mata', x, z, s, '#5fae45', 0); }
    else if (q === 'Campo') { if (borde || a < .05) pon('arbol', x, z, s, v, .42); else if (a < .12) pon('girasol', x, z, s, '#ffffff', 0); }
    else if (q === 'Plaza') { if (a < .16 && !(x > -13 && x < 10 && z > -2.5 && z < 8)) pon('arbol', x, z, s * .95, v, .42); }
    else if (borde || a < .13) pon('arbol', x, z, s, v, .42); else if (a < .18) pon('mata', x, z, s, '#5fae45', 0); else if (a < .195) pon('roca', x, z, s * .8, '#b9b4c6', .5);
  }
  for (const [x, z, q] of [[.1, -5.4, 1.02], [-7, -5.2, 1.05], [6.4, -6.6, 1.1], [-14.6, -4.6, 1.15]]) pon('arbol', x, z, q, '#5cad3c', .42);
  for (let i = 0; i < 260; i++) { const x = -60 + r() * 122, z = -44 + r() * 80; if (z > -27 && orilla(x, z, .75) && !orilla(x, z, .15) && !enSenda(x, z, .8) && z < 30 && !TABLAS.some(t => Math.abs(x - t[0]) < t[2] + 1 && Math.abs(z - t[1]) < t[3] + 1)) pon('junco', x, z, .75 + r() * .4, '#ffffff', 0); }
  for (let i = 0; i < 170; i++) { const x = 37 + r() * 24, z = 7 + r() * 20; if (lago(x, z, .8) && !deck(x, z) && Math.hypot(x - 41.6, z - 13.6) > 2.5) pon('camalote', x, z, .8 + r() * .5, '#ffffff', 0); }
};
sembrar();

/* las plantas que quedan delante del jugador se abren en un círculo para que siempre se vea */
const YO = {value: new T.Vector3()};
const calado = m => { const q = m.clone(), antes = m.onBeforeCompile; q.onBeforeCompile = (h, r) => { antes.call(q, h, r); h.uniforms.uYo = YO;
  h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOjo;').replace('#include <project_vertex>', '#include <project_vertex>\nvOjo = -mvPosition.xyz;');
  h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOjo;\nuniform vec3 uYo;').replace('void main() {', 'void main() {\nvec3 yo = -(viewMatrix * vec4(uYo, 1.)).xyz;\nif (vOjo.z < yo.z - .6) { float d = length(vOjo.xy - yo.xy); if (d < 1.55 && (d < 1.1 || mod(floor(gl_FragCoord.x * .5) + floor(gl_FragCoord.y * .5), 2.) < 1.)) discard; }'); };
  q.customProgramCacheKey = () => m.customProgramCacheKey() + 'calado' + m.type; return q; };

/* ---------- construcción ---------- */
const naranjo = (k, x, z) => { k.cyl(.14, .2, 1.3, '#9a6238', [x, .65, z], undefined, 10); k.add(GEO.hoja, '#4fa544', [x, -.35, z], [0, x, 0], [.8, .8, .8]); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = i / 12; k.sph(.13, '#ff9422', [x + Math.sin(a) * (1.05 - y * .3), 1.05 + y * 1.35, z + Math.cos(a) * (1.0 - y * .3)]); } };
const cerro = (k, x, z, r, h, C) => { let y = 0; C.forEach((c, i) => { const a = 1 - i / C.length, b = 1 - (i + 1) / C.length, dh = h / C.length; k.add(new T.CylinderGeometry(r * (.12 + b * .88), r * (.12 + a * .88), dh, 22), c, [x, y + dh / 2, z], [0, x, 0], [1, 1, .72]); y += dh; }); };
BUILD.mundo = (s, o) => {
  s.background = new T.Color('#86cf4e'); s.flow = []; s.gira = []; s.tapan = [];
  const t = waterT.clone(); t.repeat.set(26, 21); t.needsUpdate = true; const w = new T.Mesh(new T.PlaneGeometry(208, 168), new T.MeshBasicMaterial({map: t})); w.rotation.x = -Math.PI / 2; w.position.y = -.05; w.userData.flow = t; s.add(w); s.flow.push(w);
  // el piso se pinta de a pedazos, cuando te acercás
  const LADO = 32, L = []; for (let x = -80; x < 80; x += LADO) for (let z = -64; z < 64; z += LADO) L.push({x, z}); const PG = new T.PlaneGeometry(LADO, LADO);
  s.pintar = (x, z, todos) => { const D = q => Math.max(Math.abs(q.x + 16 - x), Math.abs(q.z + 16 - z)); L.sort((a, b) => D(a) - D(b)); let n = 0; for (const q of L) { const d = D(q); if (q.m) { q.m.visible = d < 46; if (d > 75) { s.remove(q.m); q.m.material.map.dispose(); q.m.material.dispose(); q.m = null; } continue; } if (d > 42 || n >= (todos ? 9 : 1)) continue; n++;
    const c = document.createElement('canvas'), N = o.fino ? 1024 : 768; c.width = c.height = N; const g = c.getContext('2d'); g.scale(N / LADO, N / LADO); g.translate(-q.x, -q.z); piso(g, q.x, q.z, q.x + LADO, q.z + LADO); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 4; q.m = new T.Mesh(PG, toon({map: m, alphaTest: .5})); q.m.rotation.x = -Math.PI / 2; q.m.position.set(q.x + 16, 0, q.z + 16); q.m.receiveShadow = true; s.add(q.m); } };
  // plantas por zona de 16 × 16, así solo se dibuja lo que se ve
  const G = planta(), K = new Map(), M4 = new T.Matrix4(), V = new T.Vector3(), C = new T.Color(), meter = (t, x, z, q, a, c) => { const k = Math.floor(x / 16) + ',' + Math.floor(z / 16) + ',' + t; if (!K.has(k)) K.set(k, []); K.get(k).push([x, z, q, a, c]); };
  for (const [t, x, z, q, a, c] of ARBOLES) meter(t, x, z, q, a, c);
  const r = rnd(5), col = ['#ff7d92', '#ffffff', '#ffb35a', '#d9a4f7', '#ff9fc0']; for (let i = 0; i < 5200; i++) { const x = -68 + r() * 136, z = -48 + r() * 84, q = zona(x, z).n; if (q === 'Montaña nevada' || (q === 'Quebrada' && r() < .85) || z > 30 || orilla(x, z, .5) || enSenda(x, z, .25) || (x > -42 && x < -27 && z > 24.6 && z < 33.2)) continue; const f = r() < (q === 'Bosque' ? .12 : .3); meter(f ? 'flor' : 'pasto', x, z, .8 + r() * .5, r() * 6, f ? col[r() * 5 | 0] : q === 'Campo' ? '#8fae3a' : q === 'Quebrada' ? '#b98a4a' : q === 'Bosque' ? '#3f8f3a' : '#57a83a'); }
  G.pasto = pasto(); G.flor = flor(); const PM = toon({}), VC2 = calado(VC), TINTA = calado(INK2), pequeño = {pasto: 1, flor: 1, camalote: 1, junco: 1, girasol: 1};
  for (const [k, A] of K) { const tp = k.split(',')[2], m = new T.InstancedMesh(G[tp], tp === 'pasto' ? PM : pequeño[tp] ? VC : VC2, A.length); A.forEach(([x, z, q, a, c], i) => { m.setMatrixAt(i, M4.makeRotationY(a).scale(V.set(q, q, q)).setPosition(x, 0, z)); m.setColorAt(i, C.set(c)); }); m.receiveShadow = true; m.castShadow = !pequeño[tp]; m.computeBoundingSphere(); s.add(m); if (tp !== 'pasto' && tp !== 'flor') { const l = new T.InstancedMesh(G[tp], pequeño[tp] ? INK1 : TINTA, A.length); l.instanceMatrix = m.instanceMatrix; l.boundingSphere = m.boundingSphere; s.add(l); } }
  const pieza = f => { const q = kit(f); s.add(q); return q; }, tapa = (q, x, z, a, f) => { s.tapan.push({q, x, z, a, f}); return q; };
  // plaza
  tapa(house(s, -3.6, -3.4, {door: '#2f8f8a', roof: '#e2583f', edge: '#b8432f', awn: 1}), -3.6, -3.4, 2.6, 6); tapa(pieza(k => { const x = -10.4, z = -3.5; // terminal de colectivos: de acá se va a los barrios
    k.box(5.4, .16, 2.9, '#d8cfe0', [x, .08, z], undefined, .05); for (const a of [-2.4, 2.4]) k.cyl(.09, .1, 2.9, '#5b4650', [x + a, 1.45, z - 1.1]); k.box(5.5, .2, 1.5, '#f0932e', [x, 2.95, z - .8], [.1, 0, 0], .08); k.box(4.6, 1.2, .1, '#bfeaf5', [x, 1.75, z - 1.2], undefined, .03);
    k.box(3.9, 1.35, 1.35, '#2f8fdc', [x - .2, 1.12, z + .35], undefined, .2); k.box(3.95, .26, 1.4, '#ffffff', [x - .2, .92, z + .35], undefined, .08); k.box(3.5, .16, 1.15, '#ffffff', [x - .2, 1.83, z + .35], undefined, .07); for (let i = 0; i < 4; i++) k.box(.62, .5, .08, '#aee3f5', [x - 1.7 + i * .76, 1.42, z + 1.03], undefined, .06); k.box(.5, .95, .08, '#ffe08a', [x + 1.32, 1.12, z + 1.03], undefined, .06); k.box(.08, .6, 1, '#aee3f5', [x + 1.75, 1.38, z + .35], undefined, .04);
    for (const a of [-1.5, 1]) { k.cyl(.33, .33, .2, '#2b2b3a', [x + a, .42, z + 1], [Math.PI / 2, 0, 0], 20); k.cyl(.15, .15, .22, '#e9edf2', [x + a, .42, z + 1.01], [Math.PI / 2, 0, 0], 14); } for (const a of [-.1, .8]) k.sph(.09, '#ffe9a8', [x + 1.78, .85, z + a]); }), -10.4, -3.6, 2.8, 5); const tw = tapa(tower(s, 3.3, -4.4, '#ffffff'), 3.3, -4.4, 1.8, 8);
  const ban = new T.Mesh(new T.BoxGeometry(.87, .48, .08), toon({color: o.flag})); ban.position.set(.46, 6.6, 0); tw.add(ban); s.bandera = c => ban.material.color.set(c);
  pieza(k => { lamp(k, -1.35, -1.5); lamp(k, 7.4, 3.6); lamp(k, -6.6, 3.2); dock(k, .55, 2.6, 4, 0); for (const [x, z] of [[-3.2, 4.6], [4.4, 5]]) { k.box(1.5, .1, .5, '#c98d50', [x, .5, z]); k.box(1.5, .45, .09, '#c98d50', [x, .85, z - .24], [-.12, 0, 0]); for (const q of [-.6, .6]) k.box(.1, .5, .4, '#5b4650', [x + q, .25, z]); } });
  tapa(pieza(k => { const x = 9.8, z = -4.4; k.box(2.2, 2.3, 1.5, '#3f9fd0', [x, 1.15, z], undefined, .08); k.box(1.7, .9, .1, '#2b3a55', [x, 1.45, z + .74]); k.box(2.3, .12, .5, '#fff4e0', [x, .95, z + .85]); for (let i = 0; i < 6; i++) k.box(.42, .07, .9, i % 2 ? '#ffffff' : '#7cc6ec', [x - 1.05 + i * .42, 2.35, z + 1], [.4, 0, 0], .03); k.box(2.5, .18, 1.8, '#2f86b8', [x, 2.55, z]); for (let i = 0; i < 6; i++) k.sph(.1, ['#ff5d73', '#ffc93c', '#9bdc5c'][i % 3], [x - .75 + i * .3, 1.12, z + .9]); }), 9.8, -4.4, 1.6, 4);
  { // calesita
    const base = kit(k => { k.cyl(1.9, 2, .25, '#e8485f', [0, .13, 0], undefined, 36); k.cyl(.18, .18, 2.6, '#fff4e0', [0, 1.4, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.0472, c = ['#ffc93c', '#6fc0ff', '#ff8f9d'][i % 3], x = Math.cos(a) * 1.35, z = Math.sin(a) * 1.35; k.cyl(.035, .035, 2.3, '#fff4e0', [x, 1.35, z], undefined, 8); k.sph(.3, c, [x, .9, z], [.75, .7, 1.2], [0, -a, 0]); k.sph(.17, c, [x - Math.sin(a) * .36, 1.16, z + Math.cos(a) * .36]); } for (let i = 0; i < 12; i++) k.add(new T.ConeGeometry(2.15, 1, 3, 1, false, i * .5236, .5236), i % 2 ? '#ffffff' : '#e8485f', [0, 3.05, 0]); k.sph(.16, '#ffc93c', [0, 3.6, 0]); }); base.position.set(-14.6, 0, 7.6); s.add(base); s.gira.push([base, 'y', .5]); tapa(base, -14.6, 7.6, 2.3, 4.5); }
  for (const [x, z] of [[-11, 11.6], [-7.8, 13.4], [-13.6, 14.2]]) tapa(pieza(k => naranjo(k, x, z)), x, z, 1.1, 3);
  pieza(k => { k.box(.8, .4, .55, '#c98d50', [-9.6, .2, 12.9], [0, .3, 0]); for (let i = 0; i < 5; i++) k.sph(.12, '#ff9422', [-9.85 + i * .13, .45, 12.85 + i % 2 * .13]); });
  // puentes y muelles
  pieza(k => { for (const [x, z, a, b] of TABLAS.slice(0, 3)) { const n = Math.round(a * 2 / .42); for (let i = 0; i <= n; i++) k.box(.37, .12, b * 2, i % 2 ? '#c98d50' : '#bb7f45', [x - a + i * a * 2 / n, .27, z], undefined, .04); for (const q of [-b, b]) { k.box(a * 2 + .3, .1, .1, '#a4683a', [x, .95, z + q]); for (let i = 0; i <= 6; i++) k.cyl(.07, .07, 1.1, '#8a5a34', [x - a + i * a / 3, .5, z + q], undefined, 8); } } dock(k, 37.8, 13.6, 12, 0); dock(k, 52, 35.3, 16, -Math.PI / 2); k.tor(.34, .13, '#ff5d73', [38.4, .75, 12.95], [0, .3, 0]); });
  // esteros
  pieza(k => { k.cyl(.36, .36, 2.6, '#9a6238', [39.5, .36, -8.2], [0, 0, Math.PI / 2]); for (const q of [-1, 1]) k.cyl(.28, .28, .04, '#e9b878', [39.5 + q * 1.3, .36, -8.2], [0, 0, Math.PI / 2]); for (const [x, z, a] of [[50.5, 16.5, .4], [55, 21, -1.1]]) { const c = Math.cos(a), n = Math.sin(a), p = (d, y, e = 0) => [x + c * d + n * e, y, z - n * d + c * e]; k.sph(.5, '#6d9a4a', p(0, .02), [1.9, .42, .8], [0, a, 0]); k.sph(.34, '#6d9a4a', p(1.1, .04), [1.7, .45, .8], [0, a, 0]); for (const e of [-.17, .17]) { k.sph(.12, '#6d9a4a', p(.8, .22, e)); k.sph(.05, '#170c0a', p(.88, .27, e)); } for (let i = 0; i < 4; i++) k.sph(.1, '#577f3a', p(-.6 + i * .3, .23)); } });
  s.birds = ['#ffc93c', '#6fc0ff', '#ff8f9d'].map((c, i) => { const b = bird(c); b.position.set(38.8 + i * .7, .7, -8.2); s.add(b); return b; });
  // bosque
  tapa(house(s, -46.4, -25, {door: '#8a4a2a', roof: '#4f8f5a', edge: '#3a6e44'}), -46.4, -25, 2.6, 6); pieza(k => { for (let i = 0; i < 9; i++) k.sph(.2, i % 2 ? '#a9a3b4' : '#c1bccb', [-41.5 + Math.cos(i * .698) * .75, .1, -20.6 + Math.sin(i * .698) * .75]); for (const a of [0, 1.05, 2.1]) k.cyl(.1, .1, 1, '#8a5636', [-41.5, .2, -20.6], [Math.PI / 2 - .25, 0, a]); for (const [r, h, c] of [[.34, .9, '#ff8a2e'], [.2, .6, '#ffd95a']]) k.add(new T.ConeGeometry(r, h, 10), c, [-41.5, .25 + h / 2, -20.6 + (r < .3 ? .16 : 0)]); for (const [x, z, a] of [[-43.4, -20.4, 1.4], [-39.7, -20.2, 1.8], [-41.3, -18.7, 0]]) k.cyl(.24, .24, 1.5, '#9a6238', [x, .24, z], [0, a, Math.PI / 2]); });
  // campo
  tapa(pieza(k => { const x = -45, z = 15; k.box(5, 3, 3.4, '#d8483f', [x, 1.5, z], undefined, .06); k.add(prism(5.4, 1.7, 3.9), '#8f3a34', [x, 3, z]); k.box(1.9, 2.1, .12, '#fff4e0', [x, 1.05, z + 1.72]); k.box(1.65, 1.95, .14, '#b8352f', [x, 1, z + 1.74]); for (const a of [-.86, .86]) k.box(.12, 2.4, .16, '#fff4e0', [x, 1, z + 1.78], [0, 0, a * .8]); k.cyl(.36, .36, .14, '#fff4e0', [x, 2.6, z + 1.72], [Math.PI / 2, 0, 0]); }), -45, 15, 3, 6);
  tapa(pieza(k => { const x = -50.5, z = 19.5; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(.05, .07, 5.2, '#8d95a5', [x + a * .42, 2.55, z + b * .42], [b * .11, 0, -a * -.11], 8); for (const y of [1, 2.2, 3.4]) k.box(1.1 - y * .16, .06, 1.1 - y * .16, '#8d95a5', [x, y, z]); k.box(.3, .3, .8, '#5b6476', [x, 5.2, z]); k.box(.06, .7, .9, '#d8483f', [x, 5.3, z - .8]); }), -50.5, 19.5, 1, 5);
  const asp = kit(k => { for (let i = 0; i < 10; i++) { const a = i * .628; k.box(.26, 1, .04, i % 2 ? '#e9edf2' : '#cfd6e0', [Math.sin(a) * .75, Math.cos(a) * .75, 0], [.3, 0, -a], .02); } k.sph(.14, '#d8483f', [0, 0, .05]); }); asp.position.set(-50.5, 5.2, 20); s.add(asp); s.gira.push([asp, 'z', -1.4]);
  pieza(k => { for (const [x, z, e] of CERCO) { k.cyl(.09, .1, 1.05, '#a4683a', [x, .52, z], undefined, 8); } for (const z of [24.6, 33.2]) for (const y of [.45, .82]) k.box(15, .1, .07, '#c98d50', [-34.5, y, z]); for (const y of [.45, .82]) { k.box(.07, .1, 8.6, '#c98d50', [-42, y, 28.9]); k.box(.07, .1, 2.9, '#c98d50', [-27, y, 26]); k.box(.07, .1, 2, '#c98d50', [-27, y, 32.2]); } });
  pieza(k => { for (const [x, z] of [[-34.8, 16.2], [-36.8, 16.6], [-25, 23.5]]) { k.cyl(.72, .72, 1.1, '#f0c84e', [x, .72, z], [0, 0, Math.PI / 2], 24); for (const q of [-1, 1]) k.cyl(.45, .45, .03, '#d9a92f', [x + q * .56, .72, z], [0, 0, Math.PI / 2], 20); } const r = rnd(9); for (let i = 0; i < 7; i++) for (let x = -40.3; x < -28.4; x += 1.15) { const z = 25.6 + i * 1.05; if (Math.hypot(x + 34.5, z - 28.8) < 1.4) continue; if (i % 3 === 1) { k.sph(.27, '#ff9a3c', [x, .2, z], [1, .8, 1]); k.cyl(.03, .04, .14, '#4f8f38', [x, .45, z], undefined, 6); } else { const h = .8 + r() * .3; k.cyl(.04, .05, h, '#5fa03c', [x, h / 2, z], undefined, 6); k.sph(.22, '#7cc44e', [x, h * .7, z], [1.1, .25, .4], [0, r() * 3, .4]); k.sph(.09, '#ffd95a', [x + .08, h * .8, z + .05], [.8, 1.8, .8]); } } });
  // nieve
  tapa(pieza(k => { const x = -14, z = -40; k.add(new T.SphereGeometry(1.7, 24, 12, 0, 6.2832, 0, 1.57), '#eef8fd', [x, 0, z]); for (const y of [.5, 1, 1.4]) k.tor(Math.sqrt(2.89 - y * y) + .01, .025, '#bcdcea', [x, y, z]); k.add(new T.CylinderGeometry(.75, .75, 1, 20, 1, false, -1.57, 3.1416), '#e0f1f9', [x, 0, z + 1.7], [-Math.PI / 2, 0, 0]); k.add(new T.CircleGeometry(.52, 20, 0, 3.1416), '#5f8aa5', [x, .02, z + 2.215]); }), -14, -40, 1.8, 3);
  pieza(k => { const x = 5.4, z = -30.6; k.sph(.6, '#ffffff', [x, .5, z]); k.sph(.44, '#ffffff', [x, 1.25, z]); k.sph(.33, '#ffffff', [x, 1.85, z]); k.add(new T.ConeGeometry(.07, .4, 10), '#ff8a2e', [x, 1.85, z + .45], [Math.PI / 2, 0, 0]); for (const q of [-.12, .12]) k.sph(.045, '#22120f', [x + q, 1.95, z + .3]); k.tor(.34, .08, '#e8485f', [x, 1.6, z]); for (const q of [-1, 1]) k.cyl(.03, .04, .8, '#8a5636', [x + q * .7, 1.4, z], [0, 0, -q * 1], 6); for (let i = 0; i < 12; i++) { const a = i * .5236; k.sph(.42 + i % 3 * .1, i % 2 ? '#a9a3b4' : '#c1bccb', [-5 + Math.cos(a) * 4, .12, -39 + Math.sin(a) * 2.8], [1.1, .7, 1]); } });
  // el agua termal
  // playa y faro
  tapa(pieza(k => { const x = 54.6, z = 34.6; for (let i = 0; i < 6; i++) k.cyl(.92 - i * .08, 1 - i * .08, .95, i % 2 ? '#ffffff' : '#e8485f', [x, .47 + i * .95, z], undefined, 28); k.cyl(.78, .78, .14, '#5b4650', [x, 5.75, z]); k.cyl(.36, .36, .7, '#ffe9a8', [x, 6.15, z]); k.add(new T.ConeGeometry(.62, .6, 24), '#e8485f', [x, 6.8, z]); }), 54.6, 34.6, 1.3, 7);
  pieza(k => { [[-9, 36.4, '#ff5d73'], [7.5, 36.8, '#3fa9e0'], [14.5, 35.8, '#ffc93c'], [-22, 36, '#9a78d8'], [33, 36.2, '#ff5d73'], [-40, 36.5, '#3fa9e0']].forEach(([x, z, c]) => { k.cyl(.04, .04, 2.3, '#fff4e0', [x, 1.15, z], undefined, 8); for (let i = 0; i < 8; i++) k.add(new T.SphereGeometry(1.25, 6, 6, i * .7854, .7854, 0, 1.1), i % 2 ? '#ffffff' : c, [x, 1.65, z], [0, 0, 0], [1, .6, 1]); k.box(.8, .04, 1.8, c, [x + 1.3, .03, z + .2], [0, .12, 0], .01); k.box(.8, .05, .25, '#ffffff', [x + 1.3, .03, z + .5], [0, .12, 0], .01); }); k.sph(.32, '#ffffff', [4.4, .32, 37.6]); for (const a of [0, 2.09, 4.19]) k.sph(.325, ['#ff5d73', '#ffc93c', '#3fa9e0'][a / 2.09 | 0], [4.4, .32, 37.6], [.36, 1, 1], [0, a, 0]); const x = -3.6, z = 37.2; k.cyl(.6, .7, .6, '#e9c27a', [x, .3, z]); for (const a of [0, 1.57, 3.14, 4.71]) { k.cyl(.24, .28, .8, '#f0cb8c', [x + Math.cos(a) * .75, .4, z + Math.sin(a) * .75], undefined, 14); k.add(new T.ConeGeometry(.3, .35, 14), '#e0b066', [x + Math.cos(a) * .75, .97, z + Math.sin(a) * .75]); } k.box(.3, .2, .03, '#ff5d73', [x + .15, 1.1, z]); k.cyl(.02, .02, .7, '#8a5a34', [x, .9, z], undefined, 6); });
  // cerros y montañas que cierran el mapa
  pieza(k => { const Q = ['#c8603f', '#e08a52', '#f0c07a', '#b9705c', '#e8a066', '#d0564a']; for (const [x, z, a, h] of [[42, -49, 7, 6], [53, -51, 9, 8], [66, -46, 8, 7], [70, -30, 8, 6.5], [70, -15, 6, 5]]) cerro(k, x, z, a, h, Q); });
  pieza(k => { for (const [x, z, a, h] of [[-17, -53, 8, 9], [-4, -55, 9, 12], [9, -54, 8.5, 10], [20, -54, 7, 8]]) { k.add(new T.ConeGeometry(a, h, 9), '#8d9fc0', [x, h / 2, z]); k.add(new T.ConeGeometry(a * .5, h * .5, 9), '#ffffff', [x, h * .752, z]); } });
  for (const [x, z, a] of [[44, -39, 3.2], [58.5, -33, 2.6], [38, -16, 2.2]]) { tapa(pieza(k => cerro(k, x, z, a, a * 1.05, ['#c8603f', '#e08a52', '#f0c07a', '#b9705c'])), x, z, a, a * 1.2); poner([x, z, a * .82]); }
  // monedas
  const mg = kit(k => { k.cyl(.34, .34, .1, '#ffc62e', [0, 0, 0], [Math.PI / 2, 0, 0]); k.cyl(.2, .2, .13, '#ffe48a', [0, 0, 0], [Math.PI / 2, 0, 0]); }, INK1); s.monedas = MONEDAS.map(([x, z]) => { const q = mg.clone(); q.position.set(x, .8, z); s.add(q); return q; });
};
/* lo que tapa al jugador se vuelve transparente */
export const destapar = (s, x, z) => { YO.value.set(x, .75, z); for (const t of s.tapan) { const dx = t.x - x, dz = t.z - z, hacia = (dx + dz) * .7071, lado = Math.abs(dx - dz) * .7071, v = lado < t.a * 1.15 + .3 && hacia > .5 && hacia < t.f * 1.42 && !(z > t.z + t.a * .5 && dx < t.a); if (v === !!t.v) continue; t.v = v; t.q.traverse(m => { if (!m.isMesh) return; if (m.material.side === T.BackSide) { m.visible = !v; return; } m.userData.o ??= m.material; const cambia = q => { const c = q.clone(); c.transparent = true; c.opacity = .3; c.depthWrite = false; return c; }; m.material = v ? (m.userData.v ??= Array.isArray(m.userData.o) ? m.userData.o.map(cambia) : cambia(m.userData.o)) : m.userData.o; }); } };

/* pasa del mundo a la hoja del mapa isométrico de 1000 × 600 */
export const enMapa = (x, z) => [500 + (x - z) * .7071 * 6.45, 300 + (x + z) * .7071 * .577 * 6.45];
