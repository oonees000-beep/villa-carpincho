// El mundo abierto: 86 × 75 pasos, con la plaza en el medio. Los datos de acá sirven para dibujar, chocar, nadar y para el mapa.
import {aro, banco, farol, huellaBanco, armarYacares} from './adornos.js';
import {T, Kit, kit, GEO, toon, VC, INK2, INK1, tex, rnd, waterT, lamp, dock, house, tower, bird, prism, BUILD, movil, zonas} from './escena.js';
import {armarSuelo} from './suelo.js';
import {furniture} from './escena.js';
import {mascota, traer} from './mascotas.js';
import {EST, libreDe, pintarParkour, armarParkour, SOLIDOS, TABLA} from './parkour.js';
import {PORTAL, POZO, armarPortal, armarPozo, pintarPozo} from './portal.js';
import {FUENTE, RX, RZ, SALTO, LICUADOS, BICHOS, CANTEROS, pintarPlaza, armarFuente, armarCanteros, armarSalto, armarLicuados, armarBichos} from './plaza.js';
import {OASIS, HELADO, ARENAS, FIJOS_R, PUERTAS_R, MONEDAS_R, pisoNorte, detallesNorte, armarRegiones} from './regiones.js';
import {PISTA, FIJOS_P, armarPista} from './pista.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const LIM = [-34, 52, -48, 27]; const NORTE = -26; // de ahí para arriba, la nieve grande y el desierto
const curva = (p, n) => new T.CatmullRomCurve3(p.map(([x, z]) => new T.Vector3(x, 0, z))).getPoints(n).map(v => [v.x, v.z]);
const RIO = curva([[20, -60], [18, -38], [19, -22], [17, -12], [19.5, -2], [18.5, 6], [16, 14], [18, 23], [18, 40]], 80);
const SENDAS = [
  [2.2, curva([[-60, 4], [-36, 3.4], [-24, 2.6], [-14, 2.6], [-9, 1.4], [-2, .6], [4, .6], [9, 1.2], [19.4, 1.4], [27, .4], [36, -.6], [60, -1]], 90)],
  [2.2, curva([[-1.8, 3], [-1.6, 8], [-.4, 12], [-1, 16], [0, 24]], 40)],
  [2.3, curva([[-19, -8], [-14.6, -6.1], [-9, -5.7], [-2, -5.6], [5, -5.7], [13.4, -6]], 40)], // calle de las tiendas
  [1.4, curva([[.75, -5.6], [.75, -9], [.5, -12.4], [0, -16.4], [1.2, -21], [1.9, -26], [1.4, -31], [1.8, -33.4]], 50)],
  [1.8, curva([[-14, -6], [-18, -7.2], [-22, -9], [-27, -13.4], [-32, -20]], 40)],
  [1.8, curva([[-1.4, 11.6], [-6, 13.2], [-12, 13], [-18, 12.4], [-28, 12], [-50, 13]], 40)],
  [1.8, curva([[.6, -11.4], [8.4, -12.2], [17.4, -13], [26, -14.6], [31, -16.6]], 40)],
  [1.8, curva([[-.6, 13.8], [8, 15.2], [16.4, 16.4], [24, 17.6], [25, 24]], 40)],
  [1.7, curva([[-3, 6.9], [-7.4, 6.4]], 5)], [1.8, curva([[-15.4, .4], [-14.6, 2.4]], 5)],
  [1.7, curva([[4.9, 12.9], [4.6, 14.4]], 4)], [1.7, curva([[10.6, 13], [10.4, 15.2]], 4)], [1.6, curva([[3.9, 5.6], [2.6, 8.6], [-.6, 10]], 12)],
  [1.7, curva([[27, .4], [28, -7], [26, -14.6]], 24)], [1.6, curva([[1.6, -31.6], [-1.4, -32.6], [-5, -34.4]], 16)], [1.8, curva([[1.7, -28.4], [7, -29.4], [12.6, -32.6], [18.1, -34], [23.6, -33.6], [29, -31.4], [35, -31], [41.4, -31.2]], 60)], [1.8, curva([[26.6, -14.8], [28.3, -19], [28.2, -25], [29.4, -31.2]], 30)], [1.6, curva([[-32, -20], [-30.6, -26], [-24.6, -29.4], [-20.6, -33.4]], 24)], [1.6, curva([[22.4, 1], [21.6, 7]], 10)], [1.5, curva([[-12, 3], [-13, 5.6]], 6)]
];
const cerca = (P, x, z) => { let m = 1e9; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), u = x - ax - t * dx, v = z - az - t * dz, d = u * u + v * v; if (d < m) m = d; } return Math.sqrt(m); };
const LAGOS = [[9.2, 5.6, 3, 2], [28, 7.6, 4.8, 3.8], [-4, -21, 2.6, 1.6], [-20.6, -18, 2.6, 1.7], EST, OASIS];
const ANCHO = 2.2, mar = x => 23.2 + Math.sin(x * .3) * .7 + Math.sin(x * .13 + 2) * .5;
const lago = (x, z, k = 1) => LAGOS.some(l => Math.hypot((x - l[0]) / l[2], (z - l[1]) / l[3]) < k);
// puentes y muelles: x, z, medio largo, medio ancho
const TABLAS = [[19.3, 1.3, 3.5, 1.1], [17.3, -13, 3.5, 1.05], [16.5, 16.4, 3.5, 1.05], [18.1, -34, 3.5, 1.05], [23.6, 7.6, 1.7, .6], [25, 23.6, .6, 2.6], [7, 5.6, 1.5, .6]];
export const deck = (x, z) => TABLAS.some(t => Math.abs(x - t[0]) < t[2] && Math.abs(z - t[1]) < t[3]);
export const wet = (x, z) => !deck(x, z) && (lago(x, z, .94) || z > mar(x) + .3 || cerca(RIO, x, z) < ANCHO - .25);
const orilla = (x, z, m) => lago(x, z, 1 + m * .35) || z > mar(x) - m || cerca(RIO, x, z) < ANCHO + m;
const enSenda = (x, z, m) => SENDAS.some(([w, P]) => cerca(P, x, z) < w / 2 + m);

export const ZONAS = [
  {n: 'Parkour', x: 36.4, z: 1.4, in: (x, z) => !libreDe(x, z)},
  {n: 'Parque', x: 9.2, z: 9.6, in: (x, z) => x > 6.8 - (z > 4 ? 3.4 : 0) && x < 16.8 && z > (x > 11.8 ? -10 : -5) && z < 14},
  {n: 'Plaza', x: -2, z: 3.6, in: (x, z) => Math.hypot((x - .5) / 16, (z + .2) / 10.6) < 1},
  {n: 'Montaña nevada', x: 1.4, z: -29, in: (x, z) => z < -14 + Math.sin(x * .3) && x > -14 && x < 13.5 || z < NORTE && x < 18.6},
  {n: 'Bosque', x: -19, z: -6.6, in: (x, z) => x < -13 && z < -1},
  {n: 'Desierto', x: 28.4, z: -24.6, in: (x, z) => x > 19 && z < -6},
  {n: 'Esteros', x: 23, z: 4.2, in: (x, z) => x > 20 && z < 15.5},
  {n: 'Playa', x: 0, z: 20, in: (x, z) => z > 17.6},
  {n: 'Campo', x: -17, z: 11, in: (x, z) => x < -12 && z > 6.5},
  {n: 'Pradera', x: 6, z: 12, in: () => true}];
export const zona = (x, z) => ZONAS.find(q => q.in(x, z));

/* ---------- piso ---------- */
const mancha = (g, x, z, rx, rz, c, s) => { const r = rnd(s), f = [r() * 6, r() * 6, r() * 6]; g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 220; i++) { const a = i / 220 * 6.2832, k = 1 + .07 * Math.sin(a * 3 + f[0]) + .05 * Math.sin(a * 7 + f[1]) + .025 * Math.sin(a * 13 + f[2]); g.lineTo(x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k); } g.fill(); };
const linea = (g, P, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(...P[P.length - 1]); g.stroke(); };
const VARIAS = (() => { const r = rnd(33), L = []; for (let i = 0; i < 520; i++) L.push([r() * 130 - 65, r() * 120 - 60, .7 + r() * 1.7, r()]); return L; })();
const costa = (g, off, x0, x1) => { g.beginPath(); g.moveTo(x0, 90); for (let x = x0; x <= x1; x += .35) g.lineTo(x, mar(x) + off); g.lineTo(x1, 90); g.fill(); };
export const piso = (g, x0, z0, x1, z1, agua) => {
  g.fillStyle = '#86cf4e'; g.fillRect(x0, z0, x1 - x0, z1 - z0);
  mancha(g, -34, -18, 22, 18, '#5fae48', 11); mancha(g, -32, 14, 20, 9.5, '#b9d158', 12); mancha(g, 32, 5, 14, 11.5, '#74bf62', 13);
  mancha(g, 38, -26, 20, 19.5, '#dd9a62', 14); mancha(g, 39, -27, 18, 17, '#e8aa70', 15); mancha(g, 0, -32, 16.5, 18.5, '#d3ebf4', 16); mancha(g, 0, -33, 15.5, 18.6, '#f5fcff', 17); pisoNorte(g);
  for (const [x, z, a, k] of VARIAS) { if (x < x0 - 3 || x > x1 + 3 || z < z0 - 3 || z > z1 + 3) continue; const q = zona(x, z).n; g.fillStyle = q === 'Montaña nevada' ? 'rgba(170,215,235,.35)' : q === 'Desierto' ? (k < .5 ? 'rgba(200,110,60,.22)' : 'rgba(255,220,170,.3)') : k < .5 ? 'rgba(255,255,150,.17)' : 'rgba(30,110,50,.13)'; g.beginPath(); g.ellipse(x, z, a, a * .5, k - .5, 0, 7); g.fill(); }
  { // matitas de pasto pintadas, para que el verde no quede liso
    const r = rnd(91); g.lineCap = 'round'; g.lineWidth = .045; for (let i = 0; i < 2600; i++) { const x = r() * 76 - 38, z = r() * 58 - 30, k = r(), c = r(), q = zona(x, z).n; if (q === 'Montaña nevada') { g.fillStyle = k < .5 ? 'rgba(150,200,228,.5)' : '#ffffff'; g.beginPath(); g.ellipse(x, z, .09 + k * .08, .035, 0, 0, 7); g.fill(); continue; } if (q === 'Desierto') { g.fillStyle = k < .5 ? 'rgba(150,80,40,.3)' : 'rgba(255,225,180,.5)'; g.beginPath(); g.ellipse(x, z, .05 + k * .1, .04 + k * .04, c * 3, 0, 7); g.fill(); continue; } g.strokeStyle = q === 'Bosque' ? (c < .5 ? '#4a9440' : '#77c05c') : q === 'Campo' ? (c < .5 ? '#9db63f' : '#d0e07c') : c < .5 ? '#6cb93d' : '#a9e573'; g.beginPath(); for (const d of [-1, 0, 1]) { const h = .13 + k * .1 - Math.abs(d) * .04; g.moveTo(x + d * .05, z); g.quadraticCurveTo(x + d * .06 - h * .3, z - h * .6, x + d * .12 - h * .6, z - h * .8); } g.stroke(); } }
  g.fillStyle = '#ddb371'; costa(g, -5.4, x0 - 1, x1 + 1); g.fillStyle = '#f6dc9f'; costa(g, -5.15, x0 - 1, x1 + 1);
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#c99a5c' : '#b98748'; g.beginPath(); g.roundRect(-26.4, 14.7 + i * .95, 8.8, .6, .3); g.fill(); } // surcos
  for (const [w, P] of SENDAS) linea(g, P, w + .3, '#d9a566');
  for (const [w, P] of SENDAS) linea(g, P, w, '#f0cb8c');
  { // piedritas y granitos en los caminos y la arena
    const r = rnd(17); for (const [w, P] of SENDAS) for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.hypot(c - a, d - b) || 1; for (let j = 0; j < l * 2.4; j++) { const t = r(), u = (r() - .5) * w * .84, k = r(), x = a + (c - a) * t - (d - b) / l * u, z = b + (d - b) * t + (c - a) / l * u; if (Math.abs(x) > 38 || z < -46 || z > 26) continue; g.fillStyle = k < .45 ? '#dfb272' : k < .8 ? '#fbe2ae' : '#cfa268'; g.beginPath(); g.ellipse(x, z, .035 + k * .06, .028 + k * .035, k * 6, 0, 7); g.fill(); } }
    for (let i = 0; i < 620; i++) { const x = r() * 76 - 38, k = r(), z = mar(x) - .3 - r() * 4.5; g.fillStyle = k < .5 ? '#e6c47e' : '#fff0c4'; g.beginPath(); g.ellipse(x, z, .04 + k * .05, .03, 0, 0, 7); g.fill(); } }
  { // paseo de los juegos: una vuelta de baldosas de colores alrededor de la laguna
    const [X, Z] = LAGOS[0], vuelta = (a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X, Z, a, b, 0, 0, 7); g.fill(); }; vuelta(5.05, 4.2, '#c9a3dc'); vuelta(4.85, 4, '#e8d3f2'); const C = ['#f6e3fb', '#d9bbec', '#ffe9b8', '#c8ecf0']; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832 + .02, b = (i + 1) / 40 * 6.2832 - .02; for (const [q, w, m] of [[4.78, 3.93, 0], [4.24, 3.36, 2]]) { g.fillStyle = C[(i + m) % 4]; g.beginPath(); g.ellipse(X, Z, q, w, 0, a, b); g.ellipse(X, Z, q - .48, w - .5, 0, b, a, true); g.fill(); } } }
  pintarPlaza(g);
  g.fillStyle = '#bfe4f2'; g.beginPath(); g.ellipse(7.6, -20.6, 4.3, 2.7, 0, 0, 7); g.fill(); g.fillStyle = '#d9f3fb'; g.beginPath(); g.ellipse(7.6, -20.6, 4.05, 2.45, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = .1; for (const [a, b, c, d] of [[5, -21.2, 7, -20.6], [7.6, -22, 9.8, -21.3], [7, -19.4, 9.6, -19.1]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2, b - .5, c, d); g.stroke(); }
  { const r = rnd(47); for (let i = 0; i < 2600; i++) { const x = r() * 118 - 56, z = -26 - r() * 38, k = r(), c = r(); if (x < 18.6) { g.fillStyle = k < .5 ? 'rgba(150,200,228,.5)' : '#ffffff'; g.beginPath(); g.ellipse(x, z, .09 + k * .08, .035, 0, 0, 7); g.fill(); } else { g.fillStyle = k < .5 ? 'rgba(150,80,40,.3)' : 'rgba(255,225,180,.5)'; g.beginPath(); g.ellipse(x, z, .05 + k * .1, .04 + k * .04, c * 3, 0, 7); g.fill(); } } }
  detallesNorte(g); pintarPozo(g); pintarParkour(g);
  // orillas y agua
  linea(g, RIO, ANCHO * 2 + 1.1, '#d9a566'); linea(g, RIO, ANCHO * 2 + .8, '#f0cb8c'); for (const [k, c] of [[.42, '#d9a566'], [.3, '#f0cb8c']]) { g.fillStyle = c; for (const l of LAGOS) { g.beginPath(); g.ellipse(l[0], l[1], l[2] + k, l[3] + k, 0, 0, 7); g.fill(); } }
  const tapa = f => { if (agua) f('#4db6ea'); else { g.globalCompositeOperation = 'destination-out'; f('#000'); g.globalCompositeOperation = 'source-over'; } };
  tapa(c => { linea(g, RIO, ANCHO * 2, c); g.fillStyle = c; for (const l of LAGOS) { g.beginPath(); g.ellipse(l[0], l[1], l[2], l[3], 0, 0, 7); g.fill(); } costa(g, 0, x0 - 1, x1 + 1); });
};

/* ---------- plantas ---------- */
/* piso de pino: un cono con el borde ondulado y la luz de arriba en el color */
const falda = (r, h, cae = 1) => { const N = 26, g = new T.ConeGeometry(r, h, N, 3, true), p = g.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + .5, a = Math.atan2(p.getX(i), p.getZ(i)), b = (1 - y) ** 2, o = Math.cos(a * 9), q = 1 + b * .09 * o; p.setXYZ(i, p.getX(i) * q, p.getY(i) + b * .07 * o + (1 - y) * y * -.125 * h * cae, p.getZ(i) * q); C[i * 3] = .84 + y * .34; C[i * 3 + 1] = .88 + y * .2; C[i * 3 + 2] = .94 + y * .06; } g.computeVertexNormals(); g.setAttribute('luz', new T.BufferAttribute(C, 3)); const f = new T.CircleGeometry(r * .97, N).rotateX(Math.PI / 2).translate(0, -h / 2 + .02, 0), L = new Float32Array(f.attributes.position.count * 3).fill(.7); f.setAttribute('luz', new T.BufferAttribute(L, 3)); return mergeGeometries([g, f]); };
const dos = f => { const k = new Kit(); f(k); return mergeGeometries(k.g); };
export const planta = () => ({
  arbol: dos(k => { k.cyl(.17, .27, 1.7, '#9a6238', [0, .85, 0], undefined, 14); k.add(GEO.hoja, '#ffffff'); }),
  pino: dos(k => { k.cyl(.15, .22, 1, '#8a5636', [0, .5, 0], undefined, 8); for (const [y, r, h] of [[1.35, 1.15, 1.5], [2.15, .9, 1.3], [2.9, .62, 1.15]]) k.add(falda(r, h), '#ffffff', [0, y, 0]); }),
  nevado: dos(k => { k.cyl(.15, .22, 1, '#8a5636', [0, .5, 0], undefined, 8); for (const [y, r, h] of [[1.35, 1.15, 1.5], [2.15, .9, 1.3], [2.9, .62, 1.15]]) { k.add(falda(r, h, 0), '#4d9a86', [0, y, 0]); k.add(falda(r * .7, h * .62, 0), '#ffffff', [0, y + h * .235, 0]); } }),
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

/* ---------- lo que no se atraviesa ---------- círculo [x, z, radio] o caja [x, z, medio ancho, medio fondo] */
const CX0 = -27, CX1 = -17, CZ0 = 14, CZ1 = 18.6, PUERTA_CAMPO = [-23, -21];
const SOMBRILLAS = [[-8, 21.1, '#ff5d73'], [7, 20.8, '#3fa9e0'], [12.4, 20.2, '#ffc93c'], [-21.4, 21, '#9a78d8'], [-26, 20.8, '#3fa9e0']];
const FARDOS = [[-20.4, 9.2], [-22.2, 9.6], [-15.4, 13.6]], NARANJOS = [[9.3, -3.4, 1], [12.5, -3.6, 1.05], [10.9, -4.1, 1.05]], FAROLES = [[-9.8, -5.5], [-13.9, -4.3], [-4.9, -7.2], [-11.4, 4], [7.4, -2.2], [16, 2.6], [3.3, 7.2], [8.1, 13.4], [-3.4, 9.6]], BANCOS = [183, 248, 292, 357].map(q => { const a = q * Math.PI / 180, x = FUENTE[0] + Math.cos(a) * 7.5, z = FUENTE[1] + Math.sin(a) * 5; return [x, z, Math.atan2(FUENTE[0] - x, FUENTE[1] - z)]; }); // miran a la fuente
/* negocios del lado de la pradera: x, z, techo, borde, puerta */
const LOCALES = [[-11.9, -8.5, '#8a6ad8', '#6a4fb0', '#ff8f9d', 'Mascotas'], [3.6, -9.2, '#f0932e', '#c46f14', '#2f8fdc', 'Mueblería'], [9, -8.9, '#3f7fd0', '#2b5fa4', '#ffc93c', 'Construcciones']];
/* lugares que todavía se están construyendo: x, z, medio ancho, medio fondo, qué asoma */
export const CORRALES = [[-31.7, 3.4, 1.9, 2.1, 0], [-31.4, 16.4, 2, 2, 3]];
/* lo bajito se puede saltar: a es la altura de arriba, donde uno también se puede parar; v, lo que se pasa por encima pero no se pisa */
const bajo = (o, a) => (o.a = a, o), pasa = (o, v) => (o.v = v, o);
const FIJOS = [
  ...SOLIDOS, ...FIJOS_R, ...FIJOS_P, [...PORTAL, 2.05], [...POZO, 2.7, 2.1], [POZO[0] + 3.1, POZO[1] + 1, .8],
  ...LOCALES.map(([x, z]) => [x, z, 1.9, 1.4]), ...CORRALES.map(([x, z, a, b]) => [x, z, a + .1, b + .1]), [-9.35, -7.3, .35], [-9.5, -8.6, .3], bajo([6.3, -7.6, .5, .4], .42), [11.9, -7.6, .55],
  [...FUENTE, 2.5], ...CANTEROS.map(q => bajo([...q], .55)), [...SALTO, 1.3], [LICUADOS[0], LICUADOS[1], 1.25, .62], [BICHOS[0], BICHOS[1], 1.6, .8], [-15.4, -2.5, 2.75, .75], [-15.6, -1.05, 2.05, .75], // terminal y colectivo
  [-7.1, -8.6, 1.9, 1.4], [13.6, -8.6, 1.25], [10.8, -1.4, .85, .5], // tienda, torre, puesto de naranjas
  ...NARANJOS.map(([x, z]) => [x, z, .3]), ...FAROLES.map(([x, z]) => [x, z, .1]), ...BANCOS.flatMap(q => huellaBanco(...q)).map(q => bajo(q, .5)),
  [5.15, 6.6, .12], [5.15, 4.6, .12], // arco de nado
  [-27.6, -17.2, 1.9, 1.4], pasa([-24.4, -14.2, .75], .8), bajo([-26.2, -14, .24, .75], .46), bajo([-22.6, -13.8, .24, .75], .46), bajo([-24.2, -12.4, .75, .24], .46),
  [-26.6, 8.4, 2.55, 1.75], [-31.4, 10.4, .6], ...FARDOS.map(([x, z]) => [x, z, .6, .7]),
  [-10.6, -20.6, 1.75], [3.6, -17.2, .62], [29.6, 19.8, 1.05], [-3.4, 21, 1.05], bajo([2.4, 21.2, .32], .62),
  bajo([25.6, -8.4, 1.25, .34], .7), ...SOMBRILLAS.map(([x, z]) => [x, z, .08])
];
for (const [a, b] of [[CX0, PUERTA_CAMPO[0]], [PUERTA_CAMPO[1], CX1]]) FIJOS.push(bajo([(a + b) / 2, CZ0, (b - a) / 2, .08], .98)); FIJOS.push(...[[(CX0 + CX1) / 2, CZ1, (CX1 - CX0) / 2, .08], [CX0, (CZ0 + CZ1) / 2, .08, (CZ1 - CZ0) / 2], [CX1, (CZ0 + CZ1) / 2, .08, (CZ1 - CZ0) / 2]].map(q => bajo(q, .98)));
for (const [x, z, a, b] of TABLAS.slice(0, 4)) FIJOS.push(bajo([x, z - b - .06, a + .1, .07], .97), bajo([x, z + b + .06, a + .1, .07], .97)); // barandas
const CERROS = [[24.6, -20.6, 2.5], [31.6, -20, 2.1], [31.4, -9.4, 1.7]]; for (const [x, z, a] of CERROS) FIJOS.push([x, z, a * .86]);
for (let i = 0; i < 12; i++) { const a = i * .5236; if (i !== 3) FIJOS.push(bajo([-4 + Math.cos(a) * 3.1, -21 + Math.sin(a) * 2, .34], .38)); }

export const PUERTAS = [
  {x: POZO[0], z: POZO[1] - 2.9, l: [POZO[0], 3.3, POZO[1] - .9], h: [POZO[0] - 2.6, 0, POZO[1] - 2.1, POZO[0] + 2.6, 2.9, POZO[1] + 2], t: 'La Gran Excavación', pozo: 1, k: 'juegos'},
  {x: PORTAL[0], z: PORTAL[1] + 2.8, l: [PORTAL[0], 4.9, PORTAL[1]], h: [PORTAL[0] - 1.9, 0, PORTAL[1] - 1.4, PORTAL[0] + 1.9, 4.4, PORTAL[1] + 1.4], t: 'El portal', portal: 1, k: 'lugares'},
  {x: -12.8, z: -6.3, l: [-11.9, 3.95, -7], h: [-13.9, 0, -10, -9.9, 4.6, -6.3], t: 'Mascotas', u: [-12.85, -7.1], panel: 'mascotas', k: 'tiendas'},
  {x: 2.7, z: -7, l: [3.6, 3.95, -7.7], h: [1.6, 0, -10.7, 5.6, 4.6, -7], t: 'Mueblería', u: [2.65, -7.8], panel: 'muebles', k: 'tiendas'},
  {x: 8.1, z: -6.7, l: [9, 3.95, -7.4], h: [7, 0, -10.4, 11, 4.6, -6.7], t: 'Construcciones', u: [8.05, -7.5], panel: 'casas', k: 'tiendas'},
  {x: -8, z: -6.4, l: [-7.1, 3.95, -7.1], h: [-9.1, 0, -10.1, -5.1, 4.6, -6.4], t: 'Tienda de ropa', u: [-8.05, -7.2], go: 'tienda', k: 'tiendas'},
  ...CORRALES.map(([x, z, a, b]) => ({x: x < -20 ? x + a + 1 : x > 20 ? x - a - 1 : x, z: Math.abs(x) > 20 ? z : z + b + 1, l: [x, 2.1, z + b], t: 'Próximamente', pronto: 1, bg: '#ffe3b0'})),
  {x: -15.4, z: .7, l: [-14.1, .5, .3], h: [-18.4, 0, -3.2, -12.7, 3.1, -.2], t: 'Ir a los barrios', bg: '#8be0ff', barrios: 1, k: 'barrios'},
  {x: 13.6, z: -6.7, l: [13.6, 4.15, -7.4], h: [12.3, 0, -10, 14.9, 6.5, -7.2], t: 'Torre de pajaritos', game: 'torre', k: 'juegos'},
  {x: 10.6, z: -.3, l: [10.9, 3.7, -2.4], h: [8.3, 0, -5.2, 13.5, 3.4, -.9], t: 'Lluvia de naranjas', game: 'naranjas', k: 'juegos'},
  {x: TABLA[0] + .9, z: TABLA[1] + .9, l: [TABLA[0], 5.2, TABLA[1]], h: [TABLA[0] - 1.3, 0, TABLA[1] - 1.3, TABLA[0] + 1.3, 4.2, TABLA[1] + 1.3], t: 'Mejores tiempos', tabla: 1, k: 'juegos'},
  {x: BICHOS[0], z: BICHOS[1] + 1.7, l: [BICHOS[0], 3.9, BICHOS[1]], h: [BICHOS[0] - 1.6, 0, BICHOS[1] - .8, BICHOS[0] + 1.6, 3.4, BICHOS[1] + .9], t: 'CapiBlast', game: 'bloques', k: 'juegos'},
  {x: 4.7, z: 5.6, l: [5.15, 3.05, 5.6], h: [4.9, 0, 4.4, 8.4, 2.9, 6.8], t: 'Carrera de nado', game: 'nado', k: 'juegos'},
  {x: SALTO[0], z: SALTO[1] + 1.9, l: [SALTO[0], 3.5, SALTO[1] - 1.1], h: [SALTO[0] - 1.4, 0, SALTO[1] - 1.3, SALTO[0] + 1.4, 3.2, SALTO[1] + 1.3], t: 'Carpincho saltarín', game: 'saltarin', k: 'juegos'},
  {x: LICUADOS[0] + .2, z: LICUADOS[1] + 1.4, l: [LICUADOS[0], 4.7, LICUADOS[1]], h: [LICUADOS[0] - 1.3, 0, LICUADOS[1] - .6, LICUADOS[0] + 1.3, 4.2, LICUADOS[1] + .8], t: 'Puesto de licuados', game: 'licuados', k: 'juegos'}, ...PUERTAS_R];
/* monedas para buscar, una vuelta por día */
export const MONEDAS = [[14.4, 9], [-11, -4.4], [-17, -3.6], [-14.6, -14], [-31, -22], [-32.4, -5], [-27.6, -10.4], [-13, -17], [-4, -21], [7.6, -20.6], [12, -17], [10.6, -9.6], [21.6, -17.4], [32.6, -23], [32.4, -5], [23, -9.6], [32.6, 3], [28, 7.6], [30, 13.4], [25, 25.4], [13.6, 18.4], [4, 25.4], [-13, 24.6], [-31, 23.6], [-25.6, 16.2], [-32, 6.6], [-20, 21], [7.3, 9.9], [-6.4, 14.6], [21.6, 12.6], ...MONEDAS_R];

const REJA = new Map(), clave = (a, b) => a * 1000 + b, poner = o => { const e = o.length === 4 ? [o[2], o[3]] : [o[2], o[2]]; for (let a = Math.floor((o[0] - e[0] - 1) / 4); a <= Math.floor((o[0] + e[0] + 1) / 4); a++) for (let b = Math.floor((o[1] - e[1] - 1) / 4); b <= Math.floor((o[1] + e[1] + 1) / 4); b++) { const k = clave(a, b); if (!REJA.has(k)) REJA.set(k, []); REJA.get(k).push(o); } }, NADA = [];
export const cercaDe = (x, z) => REJA.get(clave(Math.floor(x / 4), Math.floor(z / 4))) || NADA;
/* hasta dónde llega lo que hay debajo de los pies, si se puede pisar */
export const techoDe = (x, z, h) => { let y = 0; for (const o of cercaDe(x, z)) if (o.a > y && h >= o.a - .12 && lejosDe(o, x, z) < .14) y = o.a; return y; };
const lejosDe = (o, x, z) => o.length === 4 ? Math.hypot(Math.max(0, Math.abs(x - o[0]) - o[2]), Math.max(0, Math.abs(z - o[1]) - o[3])) : Math.hypot(x - o[0], z - o[1]) - o[2];
export const ARBOLES = []; // tipo, x, z, tamaño, giro, color
let listo = false;
const sembrar = () => {
  if (listo) return; listo = true; let enNorte = 0; const r = rnd(77), pon = (t, x, z, q, c, rad) => { if (!enNorte && z < NORTE || !libreDe(x, z) || x > 34 && x + z > 44 && x + z < 60 && z < 14 && t !== 'mata' || Math.abs(x - PISTA[0]) < 4.6 && Math.abs(z - PISTA[1]) < 3.6 || Math.hypot(x - PORTAL[0], z - PORTAL[1]) < 3.4 || (t !== 'arbol' || q > 1.06 || q < .8) && Math.hypot(x - POZO[0], z - POZO[1]) < 4.4) { r(); return; } ARBOLES.push([t, x, z, q, r() * 6.28, c]); if (rad) poner(t === 'roca' ? bajo([x, z, rad], .5 * q) : [x, z, rad]); };
  FIJOS.forEach(poner);
  const libre = (x, z, m) => !(x > 2.5 && x < 16.8 && z > -6 && z < 14.4) && !(z > -12 && z < -4 && x > -17 && x < 13) && !orilla(x, z, m) && !enSenda(x, z, .5 + m * .5) && !FIJOS.some(f => lejosDe(f, x, z) < .9 + m) && !TABLAS.some(t => Math.abs(x - t[0]) < t[2] + 1.5 && Math.abs(z - t[1]) < t[3] + 1) && !(x > CX0 - 1 && x < CX1 + 1 && z > CZ0 - 1 && z < CZ1 + 1) && !(Math.hypot((x - 7.6) / 5, (z + 20.6) / 3.4) < 1) && !PUERTAS.some(p => Math.hypot(x - p.x, z - p.z) < 2.4) && !MONEDAS.some(p => Math.hypot(x - p[0], z - p[1]) < 1.2);
  for (let i = -58; i < 60; i += 2.5) for (let j = -52; j < 44; j += 2.5) {
    const x = i + r() * 2, z = j + r() * 2, borde = x < LIM[0] - .5 || x > LIM[1] + .5 || z < -25.5, q = zona(x, z).n, a = r(), b = r(), v = ['#62b23c', '#55a63a', '#6fbf45', '#4c9d3f'][r() * 4 | 0], s = .8 + b * .45; if (z > 22 && !borde) continue; if (borde && z > mar(x) - 3) continue; if (borde ? orilla(x, z, .6) || a > .9 : !libre(x, z, .5)) continue;
    if (z < -28 && x > -22 && x < 60) continue; // ahí van las montañas
    if (q === 'Bosque') { if (borde || a < .4) pon(b < .45 ? 'pino' : 'arbol', x, z, s * 1.05, b < .45 ? ['#3f9058', '#4a9c52', '#368552'][r() * 3 | 0] : v, .3); else if (a < .47) pon('mata', x, z, s, '#4a9c45', 0); else if (a < .54) pon('hongo', x, z, s, '#ffffff', 0); }
    else if (q === 'Montaña nevada') { if (borde || a < .22) pon('nevado', x, z, s * 1.05, '#ffffff', .3); else if (a < .27) pon('roca', x, z, s, '#c9d3e2', .55); }
    else if (q === 'Desierto') { if (a < (borde ? .5 : .15)) pon('cardon', x, z, s, '#ffffff', .32); else if (a < .25) pon('roca', x, z, s, '#d97f55', .6); }
    else if (q === 'Playa') { if (z < 20.5 && a < .16) pon('palmera', x, z, s * 1.05, '#ffffff', .25); }
    else if (q === 'Esteros') { if (borde || a < .16) pon('arbol', x, z, s, b < .35 ? '#e4576b' : v, .3); else if (a < .25) pon('mata', x, z, s, '#5fae45', 0); }
    else if (q === 'Campo') { if (borde || a < .06) pon('arbol', x, z, s, v, .3); else if (a < .16) pon('girasol', x, z, s, '#ffffff', 0); }
    else if (q === 'Plaza') { if (a < .2 && !(x > -12.5 && x < 16.5 && z > -6.5 && z < 10.5)) pon('arbol', x, z, s * .95, v, .3); }
    else if (borde || a < .15) pon('arbol', x, z, s, v, .3); else if (a < .21) pon('mata', x, z, s, '#5fae45', 0); else if (a < .225) pon('roca', x, z, s * .8, '#b9b4c6', .45);
  }
  enNorte = 1; { const r = rnd(131), enLago = (x, z) => Math.hypot((x - HELADO[0]) / (HELADO[2] + 1.5), (z - HELADO[1]) / (HELADO[3] + 1.5)) < 1, enArena = (x, z) => Math.hypot((x - ARENAS[0]) / (ARENAS[2] + .8), (z - ARENAS[1]) / (ARENAS[3] + .8)) < 1;
    for (let i = -60; i < 64; i += 2.5) for (let j = -63; j < NORTE; j += 2.5) { const x = i + r() * 2, z = j + r() * 2, a = r(), b = r(), s = .8 + b * .45, borde = x < LIM[0] - .5 || x > LIM[1] + .5 || z < LIM[2] - .5; if (z > NORTE || borde && (z < -52.5 && x > -48 || x > 55) || (borde ? orilla(x, z, .6) || a > .9 : !libre(x, z, .5) || enLago(x, z) || enArena(x, z) || x > 37 && x < 47 && z > -32 && z < -26)) continue;
      if (x < 18.6) { if (borde || a < .2) pon('nevado', x, z, s * 1.08, '#ffffff', .3); else if (a < .25) pon('roca', x, z, s, '#c9d3e2', .55); } else if (a < (borde ? .4 : .1)) pon('cardon', x, z, s, '#ffffff', .32); else if (a < .19) pon('roca', x, z, s, '#d97f55', .6); }
    for (const [x, z, q] of [[40.4, -24.9, 1.05], [47.9, -27, .95], [48.2, -23.8, 1.1], [42.2, -22.9, .9]]) pon('palmera', x, z, q, '#ffffff', .25); for (let i = 0; i < 26; i++) { const a = r() * 6.28; pon('junco', OASIS[0] + Math.cos(a) * (OASIS[2] + .35), OASIS[1] + Math.sin(a) * (OASIS[3] + .35), .6 + r() * .3, '#ffffff', 0); } }
  enNorte = 0; for (const [x, z, q] of [[-9.5, -11.6, 1.05], [6.3, -11, .95], [-15.2, -9.6, 1.05], [-4.9, -10.6, .95], [10.9, -11.2, 1], [1.8, 11.4, 1], [14.9, 9.6, .95], [2.2, 6, .8], [-9.9, 6.4, .9], [-12.2, 10.6, 1]]) pon('arbol', x, z, q, '#5cad3c', .3);
  for (let i = 0; i < 220; i++) { const x = -34 + r() * 68, z = -25 + r() * 44; if (z > -15 && orilla(x, z, .75) && !orilla(x, z, .15) && !enSenda(x, z, .8) && z < 17 && !(x > 4 && x < 13 && z < 9) && !TABLAS.some(t => Math.abs(x - t[0]) < t[2] + 1 && Math.abs(z - t[1]) < t[3] + 1)) pon('junco', x, z, .75 + r() * .4, '#ffffff', 0); }
  for (let i = 0; i < 90; i++) { const x = 23 + r() * 10, z = 3.6 + r() * 8; if (lago(x, z, .9) && Math.hypot((x - 28.8) / 4.3, (z - 7.4) / 3.1) > 1 && !deck(x, z) && !(x < 26 && Math.abs(z - 7.6) < 1.2)) pon('camalote', x, z, .8 + r() * .5, '#ffffff', 0); }
  for (const [x, z] of [[11.2, 6.6], [10.9, 4.6], [9.6, 7.1]]) pon('camalote', x, z, .8, '#ffffff', 0);
};
sembrar();

/* ---------- construcción ---------- */
const naranjo = (k, x, z, q = 1) => { k.cyl(.14 * q, .2 * q, 1.5 * q, '#9a6238', [x, .75 * q, z], undefined, 10); k.add(GEO.hoja, '#4fa544', [x, -.35 * q, z], [0, x, 0], [.8 * q, .8 * q, .8 * q]); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = i / 14; k.sph(.14 * q, '#ff9422', [x + Math.sin(a) * (.98 - y * .3) * q, (1.05 + y * 1.3) * q, z + Math.cos(a) * (.94 - y * .3) * q]); } };
/* cartel pintado: parte del mundo, no un texto flotando */
const letrero = (t, x, y, z, w, h, fondo = '#fff4e0', tinta = '#3a2219') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = fondo; g.fillRect(0, 0, W, H); let q = H * .74; g.font = `400 ${q}px "Lilita One",sans-serif`; q *= Math.min(1, W * .9 / g.measureText(t).width); g.font = `400 ${q}px "Lilita One",sans-serif`; g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, H * .54); })})); m.position.set(x, y, z); return m; };
/* nombre sobre el toldo de un local */
const marquesina = (b, t, c) => { const o = kit(k => { k.box(3.1, .74, .16, c, [0, 2.72, 1.92], undefined, .07); for (const q of [-1.2, 1.2]) k.cyl(.04, .04, .5, '#5b4650', [q, 2.42, 1.86], [.3, 0, 0], 8); }); o.add(letrero(t, 0, 2.72, 2.012, 2.86, .54)); b.add(o); return b; };
const muelle = (k, x, z, a, b) => { const largo = a > b, L = Math.max(a, b), A = Math.min(a, b), n = Math.round(L * 2 / .42); for (let i = 0; i <= n; i++) { const d = -L + i * L * 2 / n; k.box(largo ? .4 : A * 2, .1, largo ? A * 2 : .4, i % 2 ? '#c98d50' : '#bb7f45', [x + (largo ? d : 0), .28, z + (largo ? 0 : d)], undefined, .04); } for (const e of [-A * .82, A * .82]) { k.box(largo ? L * 2 : .1, .14, largo ? .1 : L * 2, '#8a5a34', [x + (largo ? 0 : e), .18, z + (largo ? e : 0)]); for (let i = 0; i < 3; i++) { const d = -L + .1 + i * (L - .1); k.cyl(.08, .08, 1.05, '#6b4630', [x + (largo ? d : e * 1.22), .16, z + (largo ? e * 1.22 : d)], undefined, 10); } } };
const cerro = (k, x, z, r, h, C) => { let y = 0; C.forEach((c, i) => { const a = 1 - i / C.length, b = 1 - (i + 1) / C.length, dh = h / C.length; k.add(new T.CylinderGeometry(r * (.12 + b * .88), r * (.12 + a * .88), dh, 22), c, [x, y + dh / 2, z], [0, x, 0], [1, 1, .72]); y += dh; }); };
BUILD.mundo = (s, o) => {
  s.background = new T.Color('#86cf4e'); s.flow = []; s.gira = [];
  const t = waterT.clone(); t.repeat.set(18, 16); t.needsUpdate = true; const w = new T.Mesh(new T.PlaneGeometry(144, 128), new T.MeshBasicMaterial({map: t})); w.rotation.x = -Math.PI / 2; w.position.y = -.05; w.renderOrder = 2; w.userData.flow = t; s.add(w); s.flow.push(w);
  const SU = armarSuelo(s, g => piso(g, -64, -64, 64, 64), movil ? 26 : 40); s.pintar = (x, z, a, b) => { const q = SU.anda(x, z, a, b); w.visible = Math.abs(x) > 36 || Math.abs(z) > 36 || SU.costa(); return q; };
  /* para la foto del mapa: todo el piso de una vez */
  s.pisoEntero = () => { const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d'); g.scale(16, 16); g.translate(64, 64); piso(g, -64, -64, 64, 64, true); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; const q = new T.Mesh(new T.PlaneGeometry(128, 128), new T.MeshBasicMaterial({map: m})); q.rotation.x = -Math.PI / 2; SU.ver(false); w.visible = true; s.add(q); return () => { s.remove(q); q.geometry.dispose(); q.material.dispose(); m.dispose(); SU.ver(true); }; };
  // plantas por zona de 16 × 16, así solo se dibuja lo que se ve
  const G = planta(), K = new Map(), M4 = new T.Matrix4(), V = new T.Vector3(), C = new T.Color(), meter = (t, x, z, q, a, c) => { const k = Math.floor(x / 14) + ',' + Math.floor(z / 14) + ',' + t; if (!K.has(k)) K.set(k, []); K.get(k).push([x, z, q, a, c]); };
  for (const [t, x, z, q, a, c] of ARBOLES) meter(t, x, z, q, a, c);
  const r = rnd(5), col = ['#ff7d92', '#ffffff', '#ffb35a', '#d9a4f7', '#ff9fc0']; for (let i = 0; i < 2600; i++) { const x = -42 + r() * 84, z = -30 + r() * 47, q = zona(x, z).n; if (q === 'Montaña nevada' || (q === 'Desierto' && r() < .85) || x < -13 && z < -23.8 || z > 17 || orilla(x, z, .5) || enSenda(x, z, .25) || Math.hypot((x - 9.2) / 5.2, (z - 5.6) / 4.35) < 1 || Math.hypot((x - FUENTE[0]) / (RX + .35), (z - FUENTE[1]) / (RZ + .35)) < 1 || (x > CX0 && x < CX1 && z > CZ0 && z < CZ1) || FIJOS.some(f => lejosDe(f, x, z) < .15)) continue; const f = r() < (q === 'Bosque' ? .12 : .3); meter(f ? 'flor' : 'pasto', x, z, .8 + r() * .5, r() * 6, f ? col[r() * 5 | 0] : q === 'Campo' ? '#8fae3a' : q === 'Desierto' ? '#b98a4a' : q === 'Bosque' ? '#3f8f3a' : '#57a83a'); }
  G.pasto = pasto(); G.flor = flor(); const PM = toon({}), pequeño = {pasto: 1, flor: 1, camalote: 1, junco: 1, girasol: 1};
  for (const [k, A] of K) { const tp = k.split(',')[2], m = new T.InstancedMesh(G[tp], tp === 'pasto' ? PM : VC, A.length); A.forEach(([x, z, q, a, c], i) => { m.setMatrixAt(i, M4.makeRotationY(a).scale(V.set(q, q, q)).setPosition(x, tp === 'camalote' ? -.03 : 0, z)); m.setColorAt(i, C.set(c)); }); m.receiveShadow = true; m.castShadow = !pequeño[tp]; m.computeBoundingSphere(); s.add(m); if (tp !== 'pasto' && tp !== 'flor') { const l = new T.InstancedMesh(G[tp], pequeño[tp] ? INK1 : INK2, A.length); l.instanceMatrix = m.instanceMatrix; l.boundingSphere = m.boundingSphere; s.add(l); } }
  const pieza = f => { const q = kit(f); s.add(q); return q; }, tapa = q => q;
  // plaza
  tapa(marquesina(house(s, -7.1, -8.6, {door: '#2f8f8a', roof: '#e2583f', edge: '#b8432f', awn: 1}), 'Ropa', '#2f8f8a'), -7.1, -8.6, 2.6, 6); const tw = tapa(tower(s, 13.6, -8.6, '#ffc93c'), 13.6, -8.6, 1.8, 8);
  tapa(pieza(k => { const x = -15.4, z = -1.4; // terminal de colectivos: de acá se va a los barrios
    k.box(5.6, .14, 3.1, '#d8cfe0', [x, .07, z - .25], undefined, .05); for (const a of [-2.4, 2.4]) k.cyl(.09, .1, 2.9, '#5b4650', [x + a, 1.5, z - 1.35]); k.box(5.5, .2, 1.6, '#f0932e', [x, 2.98, z - 1.05], [.1, 0, 0], .08); k.box(4.8, 1.3, .1, '#bfeaf5', [x, 1.75, z - 1.42], undefined, .03); k.box(4.8, .1, .16, '#5b4650', [x, 1.06, z - 1.42]); k.box(4.8, .1, .16, '#5b4650', [x, 2.42, z - 1.42]);
    k.box(3.9, 1.35, 1.35, '#2f8fdc', [x - .2, 1.12, z + .35], undefined, .2); k.box(3.95, .26, 1.4, '#ffffff', [x - .2, .92, z + .35], undefined, .08); k.box(3.5, .16, 1.15, '#ffffff', [x - .2, 1.83, z + .35], undefined, .07); for (let i = 0; i < 4; i++) k.box(.62, .5, .08, '#aee3f5', [x - 1.7 + i * .76, 1.42, z + 1.03], undefined, .06); k.box(.5, .95, .08, '#ffe08a', [x + 1.32, 1.12, z + 1.03], undefined, .06); k.box(.08, .6, 1, '#aee3f5', [x + 1.75, 1.38, z + .35], undefined, .04);
    for (const a of [-1.5, 1]) { k.cyl(.33, .33, .2, '#2b2b3a', [x + a, .46, z + 1], [Math.PI / 2, 0, 0], 20); k.cyl(.33, .33, .2, '#2b2b3a', [x + a, .46, z - .3], [Math.PI / 2, 0, 0], 20); k.cyl(.15, .15, .22, '#e9edf2', [x + a, .46, z + 1.01], [Math.PI / 2, 0, 0], 14); } for (const a of [-.1, .8]) k.sph(.09, '#ffe9a8', [x + 1.78, .85, z + a]);
  }), -15.4, -1.4, 2.8, 5);
  zonas(s, k => { for (const [x, z] of FAROLES) farol(k, x, z); for (const q of BANCOS) banco(k, ...q); });
  { const f = armarFuente(s); s.fuente = f; tapa(f.o, ...FUENTE, 1.5, 4); } zonas(s, armarCanteros); armarSalto(s); tapa(armarBichos(s), ...BICHOS, 1.7, 4); tapa(armarLicuados(s), ...LICUADOS, 1.5, 4); s.portal = armarPortal(s); tapa(s.portal.o, ...PORTAL, 2, 5); armarPozo(s); armarParkour(s); s.yacares = armarYacares(s);
  // pajaritos de la torre
  s.birds = [[12.4, -7, '#ffc93c'], [14.7, -7, '#6fc0ff'], [15, -7.7, '#ff8f9d']].map(([x, z, c]) => { const b = bird(c); b.position.set(x, 0, z); s.add(b); return b; });
  // naranjal
  for (const [x, z, q] of NARANJOS) tapa(pieza(k => naranjo(k, x, z, q)), x, z, 1.1, 3);
  pieza(k => { const x = 10.8, z = -1.4; for (let i = 0; i < 6; i++) k.box(.275, .74, .84, i % 2 ? '#c98a4a' : '#d79a5a', [x - .7 + i * .28, .41, z], undefined, .02); k.box(1.78, .1, .94, '#8a5a34', [x, .06, z], undefined, .03); k.box(1.86, .09, 1.06, '#a4683a', [x, .83, z], undefined, .04); k.box(1.5, .05, .14, '#8a5a34', [x, .9, z + .4], undefined, .02); for (const a of [-.82, .82]) for (const b of [-.38, .4]) k.cyl(.04, .045, b > 0 ? .95 : 1.3, '#8a5a34', [x + a, b > 0 ? 1.33 : 1.5, z + b], undefined, 8); for (let i = 0; i < 6; i++) { const c = i % 2 ? '#fff8ec' : '#ff8f2e'; k.box(.33, .06, 1.2, c, [x - .825 + i * .33, 2.02, z + .04], [.32, 0, 0], .02); k.cyl(.165, .165, .05, c, [x - .825 + i * .33, 1.8, z + .61], [Math.PI / 2, 0, 0], 16); } k.sph(.24, '#ff9422', [x, 2.45, z - .05]); k.cyl(.02, .025, .1, '#6b4630', [x, 2.7, z - .05], undefined, 6); k.sph(.12, '#5fb845', [x + .12, 2.72, z - .05], [1.2, .3, .6], [0, 0, .4]); for (let i = 0; i < 9; i++) k.sph(.14, '#ff9422', [x - .6 + i % 5 * .3, .98 + (i > 4 ? .2 : 0), z + (i > 4 ? .02 : .12)]); k.box(.75, .42, .55, '#bb7f45', [12.2, .21, -1.4], [0, .3, 0], .04); for (let i = 0; i < 6; i++) k.sph(.13, '#ff9422', [12 + i % 3 * .2, .45, -1.5 + (i > 2 ? .22 : 0)]); });
  // largada de nado: muelle y arco
  pieza(k => { muelle(k, 7, 5.6, 1.5, .6); for (const z of [4.6, 6.6]) k.cyl(.09, .11, 2.6, '#ffffff', [5.15, 1.3, z]); k.box(.2, .62, 2.5, '#2f8fdc', [5.15, 2.45, 5.6], undefined, .08); for (let i = 0; i < 6; i++) k.box(.22, .2, .34, i % 2 ? '#ffffff' : '#2b3a55', [5.17, 2.06, 4.72 + i * .35], undefined, .02); k.tor(.34, .13, '#ff5d73', [5.32, 1.35, 4.6], [0, Math.PI / 2, 0]); for (let i = 0; i < 4; i++) k.sph(.12, i % 2 ? '#ffffff' : '#ff5d73', [8.8 + i * .75, .02, 5.6]); });
  // negocios nuevos, cada uno con algo en la vereda
  for (const [x, z, roof, edge, door, n] of LOCALES) tapa(marquesina(house(s, x, z, {door, roof, edge, awn: 1}), n, edge), x, z, 2.6, 6);
  for (const [f, k, x, z, q, a] of [[mascota, 'doge', -9.35, -7.3, .95, .5], [mascota, 'meimei', -9.5, -8.6, .95, .4], [furniture, 'sillon', 6.3, -7.6, .5, .2], [furniture, 'casita', 11.9, -7.6, .3, .2]]) { const pon = () => { const o = f(k); if (!o) return false; o.scale.setScalar(q); o.position.set(x, 0, z); o.rotation.y = a; s.add(o); return true; }; if (!pon()) traer(k).then(pon); }
  // corrales de obra: vallas, tierra removida y algo tapado con una lona
  for (const [x, z, a, b, n] of CORRALES) { const obra = pieza(k => { k.box(a * 2, .05, b * 2, '#c99a5c', [x, .03, z], undefined, .02); const lado = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), m = Math.max(1, Math.round(l / 1.1)), v = x0 === x1; for (let i = 0; i <= m; i++) k.cyl(.06, .07, .95, '#8a5a34', [x0 + (x1 - x0) * i / m, .47, z0 + (z1 - z0) * i / m], undefined, 8); for (const y of [.42, .76]) for (let i = 0; i < m * 2; i++) { const t = (i + .5) / m / 2; k.box(v ? .06 : l / m / 2, .17, v ? l / m / 2 : .06, i % 2 ? '#ffffff' : '#ff8a2e', [x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t], undefined, .01); } }; lado(x - a, z - b, x + a, z - b); lado(x - a, z + b, x + a, z + b); lado(x - a, z - b, x - a, z + b); lado(x + a, z - b, x + a, z + b);
    const lona = ['#5b8fd0', '#c9705a', '#8a6ad8', '#4f9a6a', '#d9a02f'][n]; if (n === 0) { k.sph(.95, lona, [x - .3, .3, z - .3], [1, 1.35, .9]); k.add(new T.ConeGeometry(.5, .9, 7), lona, [x - .3, 1.75, z - .3]); } else if (n === 1) { k.box(1.7, 1.3, 1.5, lona, [x - .2, .66, z - .3], [0, .15, 0], .2); k.box(.9, .7, .9, lona, [x - .5, 1.5, z - .4], [0, .15, 0], .15); } else if (n === 2) { k.add(new T.ConeGeometry(.95, 1.7, 8), lona, [x - .2, .85, z - .1]); } else if (n === 3) { k.add(new T.TorusGeometry(.85, .22, 8, 20), lona, [x - .2, 1.05, z - .4], [0, .5, 0]); k.box(1.2, .4, .6, lona, [x - .2, .25, z - .4], [0, .5, 0], .1); } else { k.cyl(.55, .75, 1.7, lona, [x - .2, .85, z - .3], undefined, 9); k.sph(.6, lona, [x - .2, 1.75, z - .3], [1, .6, 1]); }
    k.tor(.62, .035, '#f3e3b8', [x - .3, .62, z - .3], undefined, [1.35, 1.35, 1]); k.sph(.42, '#a8743f', [x + a - .6, .1, z + b - .55], [1.2, .9, 1]); k.box(.5, .4, .4, '#c98d50', [x - a + .5, .22, z + b - .45], [0, .3, 0], .03); k.add(new T.ConeGeometry(.15, .42, 12), '#ff8a2e', [x + a - .3, .25, z - b + .4]); k.cyl(.1, .115, .09, '#ffffff', [x + a - .3, .26, z - b + .4]);
    k.cyl(.05, .05, 1.7, '#8a5a34', [x + .1, .85, z + b + .02], undefined, 8); k.box(2.7, .72, .08, '#8a5a34', [x + .1, 1.55, z + b + .06], undefined, .03); }); obra.add(letrero('Próximamente', x + .1, 1.55, z + b + .115, 2.54, .56, '#ffe3b0')); tapa(obra, x, z, a, 3); }
  // puentes y muelles
  zonas(s, k => { for (const [x, z, a, b] of TABLAS.slice(0, 4)) { const n = Math.round(a * 2 / .42); for (let i = 0; i <= n; i++) k.box(.4, .12, b * 2, i % 2 ? '#c98d50' : '#bb7f45', [x - a + i * a * 2 / n, .27, z], undefined, .04); for (const q of [-b, b]) { k.box(a * 2 + .2, .22, .1, '#8a5a34', [x, .15, z + q * .96]); k.box(a * 2 + .3, .1, .1, '#a4683a', [x, .95, z + q]); for (let i = 0; i <= 5; i++) k.cyl(.07, .07, 1.15, '#8a5a34', [x - a + i * a * 2 / 5, .45, z + q], undefined, 8); } } muelle(k, 23.6, 7.6, 1.7, .6); muelle(k, 25, 23.6, .6, 2.6); });
  // esteros y quebrada
  pieza(k => { const X = 25.6, Z = -8.4; k.cyl(.36, .36, 2.6, '#9a6238', [X, .34, Z], [0, 0, Math.PI / 2]); for (const q of [-1, 1]) k.cyl(.28, .28, .04, '#e9b878', [X + q * 1.3, .34, Z], [0, 0, Math.PI / 2]); });
  // bosque
  tapa(house(s, -27.6, -17.2, {door: '#8a4a2a', roof: '#4f8f5a', edge: '#3a6e44'}), -27.6, -17.2, 2.6, 6); pieza(k => { const X = -24.4, Z = -14.2; for (let i = 0; i < 9; i++) k.sph(.2, i % 2 ? '#a9a3b4' : '#c1bccb', [X + Math.cos(i * .698) * .7, .08, Z + Math.sin(i * .698) * .7]); for (const a of [0, 1.05, 2.1]) k.cyl(.1, .1, 1, '#8a5636', [X, .12, Z], [Math.PI / 2 - .2, 0, a]); for (const [r, h, c] of [[.34, .9, '#ff8a2e'], [.2, .6, '#ffd95a']]) k.add(new T.ConeGeometry(r, h, 10), c, [X, .15 + h / 2, Z + (r < .3 ? .16 : 0)]); for (const [x, z, a] of [[-26.2, -14, 1.57], [-22.6, -13.8, 1.57], [-24.2, -12.4, 0]]) k.cyl(.24, .24, 1.5, '#9a6238', [x, .22, z], [0, a, Math.PI / 2]); });
  // campo
  tapa(pieza(k => { const x = -26.6, z = 8.4; k.box(5, 3, 3.4, '#d8483f', [x, 1.5, z], undefined, .06); k.box(5.12, .3, 3.52, '#b9a9a4', [x, .15, z], undefined, .04); for (let i = 1; i < 12; i++) if (Math.abs(i - 6) > 2) k.box(.035, 2.66, .03, '#b8352f', [x - 2.5 + i * .4167, 1.64, z + 1.7], undefined, .01); for (let i = 1; i < 8; i++) k.box(.03, 2.66, .035, '#a92f2a', [x + 2.5, 1.64, z - 1.7 + i * .425], undefined, .01); for (const [a, b] of [[-1, 1], [1, 1], [1, -1]]) k.box(.17, 2.74, .17, '#fff4e0', [x + a * 2.46, 1.66, z + b * 1.66], undefined, .03); k.box(5.1, .15, .1, '#fff4e0', [x, 2.93, z + 1.72], undefined, .03); k.box(.1, .15, 3.5, '#fff4e0', [x + 2.52, 2.93, z], undefined, .03); k.box(.08, .95, 1.05, '#fff4e0', [x + 2.52, 1.7, z + .1], undefined, .03); k.box(.1, .75, .85, '#6b3a34', [x + 2.53, 1.7, z + .1], undefined, .02); for (const q of [0]) { k.box(.12, .75, .07, '#fff4e0', [x + 2.55, 1.7, z + .1 + q]); k.box(.12, .07, .85, '#fff4e0', [x + 2.55, 1.7, z + .1]); } k.add(prism(5.4, 1.7, 3.9), '#8f3a34', [x, 2.98, z]); k.box(1.9, 2.1, .12, '#fff4e0', [x, 1.05, z + 1.72]); k.box(1.65, 1.95, .14, '#b8352f', [x, 1, z + 1.74]); for (const a of [-.86, .86]) k.box(.12, 2.4, .16, '#fff4e0', [x, 1, z + 1.76], [0, 0, a * .8]); k.cyl(.36, .36, .14, '#fff4e0', [x, 2.6, z + 1.72], [Math.PI / 2, 0, 0]); }), -26.6, 8.4, 3, 6);
  tapa(pieza(k => { const x = -31.4, z = 10.4; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(.05, .07, 5.2, '#8d95a5', [x + a * .3, 2.55, z + b * .3], [-b * .09, 0, a * .09], 8); for (const y of [1, 2.2, 3.4]) k.box(.95 - y * .15, .06, .95 - y * .15, '#8d95a5', [x, y, z]); k.box(.3, .3, .9, '#5b6476', [x, 5.2, z]); k.box(.06, .7, .9, '#d8483f', [x, 5.3, z - .8]); }), -31.4, 10.4, 1, 5);
  const asp = kit(k => { for (let i = 0; i < 10; i++) { const a = i * .628; k.box(.26, 1.2, .04, i % 2 ? '#e9edf2' : '#cfd6e0', [Math.sin(a) * .66, Math.cos(a) * .66, 0], [.3, 0, -a], .02); } k.sph(.16, '#d8483f', [0, 0, .05]); }); asp.position.set(-31.4, 5.2, 10.9); s.add(asp); s.gira.push([asp, 'z', -1.4]);
  zonas(s, k => { const post = (x, z) => k.cyl(.09, .1, 1.05, '#a4683a', [x, .52, z], undefined, 8), tramo = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.5)); for (let i = 0; i <= n; i++) post(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); for (const y of [.45, .82]) k.box(x1 === x0 ? .07 : l, .1, x1 === x0 ? l : .07, '#c98d50', [(x0 + x1) / 2, y, (z0 + z1) / 2]); }; tramo(CX0, CZ0, PUERTA_CAMPO[0], CZ0); tramo(PUERTA_CAMPO[1], CZ0, CX1, CZ0); tramo(CX0, CZ1, CX1, CZ1); tramo(CX0, CZ0, CX0, CZ1); tramo(CX1, CZ0, CX1, CZ1); });
  zonas(s, k => { for (const [x, z] of FARDOS) { k.cyl(.7, .7, 1.06, '#f0c84e', [x, .68, z], [0, 0, Math.PI / 2], 24); for (const q of [-.3, .3]) aro(k, .695, .028, '#c98a3a', [x + q, .68, z], [0, Math.PI / 2, 0], 26); for (const q of [-1, 1]) { aro(k, .62, .07, '#e6ba42', [x + q * .53, .68, z], [0, Math.PI / 2, 0], 22); k.cyl(.56, .56, .04, '#dcae38', [x + q * .54, .68, z], [0, 0, Math.PI / 2], 24); for (const R of [.42, .27, .12]) aro(k, R, .026, '#c4932a', [x + q * .56, .68, z], [0, Math.PI / 2, 0]); } for (let i = 0; i < 7; i++) k.box(.3, .025, .03, '#f5d569', [x - .5 + i * .17, .02, z + .72 + i % 3 * .1], [0, i * 1.3, 0], .01); } const r = rnd(9); for (let i = 0; i < 4; i++) for (let x = -25.9; x < -17.8; x += 1.1) { const z = 15 + i * .95; if (Math.hypot(x + 25.6, z - 16.2) < 1) continue; if (i % 3 === 1) { k.sph(.27, '#ff9a3c', [x, .2, z], [1, .8, 1]); k.cyl(.03, .04, .16, '#4f8f38', [x, .44, z], undefined, 6); } else { const h = .8 + r() * .3; k.cyl(.04, .05, h, '#5fa03c', [x, h / 2, z], undefined, 6); k.sph(.22, '#7cc44e', [x, h * .7, z], [1.1, .25, .4], [0, r() * 3, .4]); k.sph(.09, '#ffd95a', [x + .05, h * .85, z + .03], [.8, 1.8, .8]); } } });
  // nieve
  tapa(pieza(k => { const x = -10.6, z = -20.6; k.add(new T.SphereGeometry(1.7, 24, 12, 0, 6.2832, 0, 1.57), '#eef8fd', [x, 0, z]); for (const y of [.5, 1, 1.4]) k.tor(Math.sqrt(2.89 - y * y) + .01, .025, '#bcdcea', [x, y, z]); k.add(new T.CylinderGeometry(.75, .75, 1, 20, 1, false, -1.57, 3.1416), '#e0f1f9', [x, 0, z + 1.7], [-Math.PI / 2, 0, 0]); k.add(new T.CircleGeometry(.52, 20, 0, 3.1416), '#5f8aa5', [x, .02, z + 2.215]); }), -10.6, -20.6, 1.8, 3);
  pieza(k => { const x = 3.6, z = -17.2; k.sph(.6, '#ffffff', [x, .5, z]); k.sph(.44, '#ffffff', [x, 1.25, z]); k.sph(.33, '#ffffff', [x, 1.85, z]); k.add(new T.ConeGeometry(.07, .4, 10), '#ff8a2e', [x, 1.85, z + .45], [Math.PI / 2, 0, 0]); for (const q of [-.12, .12]) k.sph(.045, '#22120f', [x + q, 1.95, z + .3]); k.tor(.34, .08, '#e8485f', [x, 1.6, z]); for (const q of [-1, 1]) k.cyl(.03, .04, .8, '#8a5636', [x + q * .66, 1.4, z], [0, 0, -q * 1], 6); for (let i = 0; i < 12; i++) { const a = i * .5236; if (i === 3) continue; k.sph(.42 + i % 3 * .06, i % 2 ? '#a9a3b4' : '#c1bccb', [-4 + Math.cos(a) * 3.1, .1, -21 + Math.sin(a) * 2], [1.1, .7, 1]); } });
  // playa y faro
  tapa(pieza(k => { const x = 29.6, z = 19.8; for (let i = 0; i < 6; i++) k.cyl(.92 - i * .08, 1 - i * .08, .97, i % 2 ? '#ffffff' : '#e8485f', [x, .47 + i * .95, z], undefined, 28); k.cyl(.78, .78, .16, '#5b4650', [x, 5.74, z]); k.cyl(.36, .36, .74, '#ffe9a8', [x, 6.15, z]); k.add(new T.ConeGeometry(.62, .6, 24), '#e8485f', [x, 6.8, z]); }), 29.6, 19.8, 1.3, 7);
  zonas(s, k => { SOMBRILLAS.forEach(([x, z, c], n) => { k.cyl(.04, .04, 2.36, '#fff4e0', [x, 1.18, z], undefined, 8); for (let i = 0; i < 8; i++) k.add(new T.SphereGeometry(1.25, 6, 6, i * .7854, .7854, 0, 1.1), i % 2 ? '#ffffff' : c, [x, 1.65, z], [0, 0, 0], [1, .6, 1]); k.sph(.075, '#ffc93c', [x, 2.42, z]); k.cyl(.2, .28, .1, '#efd59a', [x, .04, z], undefined, 14); { const T0 = (u, y, w) => [x + 1.3 + u * .9928 + w * .1197, y, z + .2 - u * .1197 + w * .9928]; for (let i = 0; i < 9; i++) k.box(.86, .045, .205, i % 2 ? '#ffffff' : c, T0(0, .025, -.8 + i * .2), [0, .12, 0], .01); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) k.box(.03, .03, .12, '#ffffff', T0(-.35 + i * .14, .02, e * .95), [0, .12, 0], .005); k.box(.62, .16, .32, '#ffffff', T0(0, .12, -.66), [0, .12, 0], .07); } if (n % 2) { k.box(.5, .34, .36, c, [x - .75, .18, z + .45], [0, .4, 0], .05); k.box(.54, .1, .4, '#ffffff', [x - .75, .39, z + .45], [0, .4, 0], .04); } else { k.cyl(.17, .13, .26, '#ffc93c', [x - .7, .13, z + .5], undefined, 16); k.tor(.14, .015, '#ffffff', [x - .7, .27, z + .5], [0, .5, 0]); k.sph(.13, '#e9cf92', [x - .7, .26, z + .5], [1, .5, 1]); } }); k.sph(.32, '#ffffff', [2.4, .31, 21.2]); for (const a of [0, 2.09, 4.19]) k.sph(.325, ['#ff5d73', '#ffc93c', '#3fa9e0'][a / 2.09 | 0], [2.4, .31, 21.2], [.36, 1, 1], [0, a, 0]); const x = -3.4, z = 21; k.cyl(.6, .7, .6, '#e9c27a', [x, .3, z]); for (const a of [0, 1.57, 3.14, 4.71]) { k.cyl(.24, .28, .8, '#f0cb8c', [x + Math.cos(a) * .75, .4, z + Math.sin(a) * .75], undefined, 14); k.add(new T.ConeGeometry(.3, .35, 14), '#e0b066', [x + Math.cos(a) * .75, .97, z + Math.sin(a) * .75]); } k.cyl(.02, .02, .7, '#8a5a34', [x, .9, z], undefined, 6); k.box(.3, .2, .03, '#ff5d73', [x + .15, 1.14, z]); });
  armarPista(s); armarRegiones(s, {pieza, zonas, house, marquesina, letrero});
  // cerros y montañas que cierran el mapa
  pieza(k => { const Q = ['#c8603f', '#e08a52', '#f0c07a', '#b9705c', '#e8a066', '#d0564a']; for (const [x, z, a, h] of [[25, -57, 7, 8], [35, -58, 8.5, 10.5], [46, -57.5, 8, 9], [57, -55, 7.5, 9], [61, -42, 7, 7.5], [61, -29, 6.5, 6], [44, -15, 5.5, 5.5]]) cerro(k, x, z, a, h, Q); });
  pieza(k => { for (const [x, z, a, h] of [[-44, -58, 8, 10], [-32, -58, 8.5, 12], [-20.5, -57.5, 8, 10], [-9, -58.5, 9, 13], [3, -57.5, 8, 10.5], [12.5, -57, 6.5, 8], [-46, -45, 8, 10]]) { k.add(new T.ConeGeometry(a, h, 9), '#8d9fc0', [x, h / 2, z]); k.add(new T.ConeGeometry(a * .5, h * .5, 9), '#ffffff', [x, h * .752, z]); } });
  for (const [x, z, a] of CERROS) tapa(pieza(k => cerro(k, x, z, a, a * 1.05, ['#c8603f', '#e08a52', '#f0c07a', '#b9705c'])), x, z, a, a * 1.2);
  // monedas
  const mg = kit(k => { k.sph(.32, '#ff9422', [0, 0, 0], [1, .95, 1]); k.cyl(.025, .03, .12, '#5b7a34', [0, .34, 0], undefined, 6); k.sph(.16, '#5fb845', [.13, .38, 0], [1, .22, .55], [0, 0, .4]); }, INK1); s.monedas = MONEDAS.map(([x, z]) => { const q = mg.clone(); q.position.set(x, wet(x, z) ? .12 : deck(x, z) ? .63 : .29, z); q.rotation.set(.12, x * 2.3 + z, .1); s.add(q); return q; });
};


/* pasa del mundo a la hoja del mapa, que es una foto isométrica de 1780 × 1030, centrada en x, z */
export const MAPA = {w: 1780, h: 1030, k: 15.6, x: 9, z: -10.5};
export const enMapa = (x, z) => [MAPA.w / 2 + (x - MAPA.x - z + MAPA.z) * .7071 * MAPA.k, MAPA.h / 2 + (x - MAPA.x + z - MAPA.z) * .7071 * .57735 * MAPA.k];
