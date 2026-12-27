// Barrios 1 a 99, en tres zonas (prado, playa y nieve): una calle con 25 terrenos. Cada terreno es pasto, un cerquito bajo, el buzón y una cama de carpincho.
import {T, Kit, kit, toon, tex, VC, INK2, INK1, rnd, lamp, BUILD, furniture} from './escena.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {planta, flor} from './mundo.js';
import {frente as deFrente} from './construcciones.js';

/* dos calles paralelas con una plaza larga en el medio: en las dos, las casas quedan arriba de la calle y miran hacia adelante */
export const BARRIOS = 99, PASO = 10.4, LARGO = 67, HONDO = 11.6, CALLES = [0, 26.4], FIN = 30.6, MX = 3.4, MZ = 2.6;
export const ZONAB = [['Prado', 1, 33, '#62b23c'], ['Playa', 34, 66, '#ffb02e'], ['Nieve', 67, 99, '#5aa9dc']], zonaB = n => n < 34 ? 0 : n < 67 ? 1 : 2;
const COLORES = ['#e8485f', '#2f8fdc', '#ffb02e', '#e86aa6', '#8a6ad8', '#f0802e', '#14a3a0', '#d9b400', '#5b86b8', '#c8413a']; export const acento = n => COLORES[(n - 1) % 10];
const HOJAS = ['#62b23c', '#3f9058', '#5fb845', '#f08fc0', '#a98be8', '#f0a04a', '#4aa86a', '#f2cf45', '#5a9ab0', '#e4576b'];
export const CERCOS = ['#ffffff', '#ff8f9d', '#ffc93c', '#6fc0ff', '#9bdc5c', '#b99cf0'];
/* 13 en la calle de arriba y 12 en la de abajo (en el medio queda el paso entre las dos). Cada uno: x, z, hacia dónde mira y en qué calle está. El orden no se toca: es el número de terreno guardado */
export const LOTES = (() => { const L = []; for (let i = -6; i <= 6; i++) { L.push([i * PASO, CALLES[0] - 7, -1, 0]); if (i) L.push([i * PASO, CALLES[1] - 7, -1, 1]); } return L.sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]) || a[1] - b[1] || a[0] - b[0]); })();
/* una casa es [nombre, muebles, cerco]; los muebles se miden desde el centro del terreno */
/* la cama arranca al fondo del terreno; el dueño la puede mover, y viaja como un mueble más llamado 'nido' */
export const cama = (l, casa) => { const n = casa && casa[1].find(m => m[0] === 'nido'), q = LOTES[l]; return n ? [q[0] + n[1], q[1] + n[2], n[3] || 0] : [q[0], q[1] - 1.5, 0]; };
export const entrada = l => [LOTES[l][0], LOTES[l][1] + 3.55];
export const loteEn = (x, z, m = 0) => LOTES.findIndex(q => Math.abs(x - q[0]) < PASO / 2 + m && Math.abs(z - q[1]) < 4.2 + m);
export const FAROLES = CALLES.flatMap(z => [-5, -3, -1, 1, 3, 5].map(i => [i * PASO + PASO / 2, z - 2.75]));
export const BANCOS = [[-15.6, 9.4], [15.6, 9.4], [-36.4, 9.4], [36.4, 9.4], [-57.2, 9.4], [57.2, 9.4]];

const TIERRA = [['#86cf4e', 'rgba(255,255,150,.17)', 'rgba(30,110,50,.12)'], ['#f3dca2', 'rgba(255,250,220,.5)', 'rgba(200,150,80,.16)'], ['#f2fafe', 'rgba(255,255,255,.8)', 'rgba(150,200,225,.22)']], SUELOS = {};
/* tira de suelo de un terreno de ancho: q 0 sin casas, 1 con casas, 2 el paso del medio. Va en dos mitades, arriba y abajo */
const Z0 = -15.6, ALTO = 26.8, suelo = (casas, z, m) => SUELOS[[casas, z, m]] ??= (() => { const c = document.createElement('canvas'), k = 1024 / PASO; c.width = 1024; c.height = Math.round(ALTO * k); const g = c.getContext('2d'), L = Z0 + m * ALTO; g.scale(k, k); g.translate(PASO / 2, -L); g.fillStyle = TIERRA[z][0]; g.fillRect(-6, L - 1, 12, ALTO + 2); const r = rnd(41 + z + m * 7);
  for (let i = 0; i < 30; i++) { g.fillStyle = TIERRA[z][1 + i % 2]; g.beginPath(); g.ellipse(-4 + r() * 8, L + 1 + r() * (ALTO - 2), .5 + r() * .7, .3 + r() * .3, 0, 0, 7); g.fill(); }
  g.lineCap = 'round'; g.lineWidth = .04; for (let i = 0; i < 46; i++) { const x = -4.9 + r() * 9.8, y = L + .5 + r() * (ALTO - 1), q = r(); if (z === 0) { g.strokeStyle = q < .5 ? '#6cb93d' : '#a9e573'; g.beginPath(); for (const d of [-1, 0, 1]) { g.moveTo(x + d * .05, y); g.quadraticCurveTo(x + d * .06, y - .1, x + d * .13, y - .2 + Math.abs(d) * .05); } g.stroke(); } else { g.fillStyle = z === 1 ? (q < .5 ? '#dfc07c' : '#fff3cf') : q < .5 ? 'rgba(150,200,228,.6)' : '#ffffff'; g.beginPath(); g.ellipse(x, y, .05 + q * .06, .035, 0, 0, 7); g.fill(); } }
  const V = '#d9a566', S = '#f3d9a4'; if (casas === 2) { g.fillStyle = V; g.fillRect(-1.75, 2.9, 3.5, 20.8); g.fillStyle = '#f0cb8c'; g.fillRect(-1.6, 2.9, 3.2, 20.8); g.fillStyle = 'rgba(190,140,80,.35)'; for (let y = 3.6; y < 23.4; y += .9) g.fillRect(-1.6, y, 3.2, .05); }
  { g.fillStyle = V; g.fillRect(-6, 7.65, 12, 2.5); g.fillStyle = '#f0cb8c'; g.fillRect(-6, 7.8, 12, 2.2); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#dfb272' : '#fbe2ae'; g.beginPath(); g.ellipse(-5 + r() * 10, 8 + r() * 1.8, .04 + r() * .06, .035, 0, 0, 7); g.fill(); } } // sendero de la plaza
  for (const c of CALLES) { g.save(); g.translate(0, c); g.fillStyle = V; g.fillRect(-6, -3.05, 12, 6.1); g.fillStyle = S; g.fillRect(-6, -2.95, 12, 5.9); g.strokeStyle = 'rgba(190,140,80,.5)'; g.lineWidth = .05; for (let i = -5; i <= 5; i++) for (const y of [-2.95, 2.1]) { g.beginPath(); g.moveTo(i * 1.04, y); g.lineTo(i * 1.04, y + .85); g.stroke(); } g.fillStyle = '#b9b3c4'; g.fillRect(-6, -2.1, 12, 4.2); g.fillStyle = '#8f8a9d'; g.fillRect(-6, -1.95, 12, 3.9); g.fillStyle = '#ffe9a8'; for (const x of [-3.9, -1.3, 1.3, 3.9]) g.fillRect(x - .65, -.09, 1.3, .18);
    if (casas === 2) { g.fillStyle = '#f4f1f8'; for (let i = 0; i < 6; i++) g.fillRect(-1.45 + i * .52, -1.8, .3, 3.6); } if (casas === 1 || casas === 2 && !c) { const w = [['#6db83c', 4.65, 3.75, .5], ['#98de60', 4.5, 3.6, .4]]; for (const [q, a, b, e] of w) { g.fillStyle = q; g.beginPath(); g.roundRect(-a, -7 - b, a * 2, b * 2, e); g.fill(); } g.fillStyle = '#a5e76d'; for (let i = 0; i < 6; i++) g.fillRect(-4.5 + i * 1.5, -10.6, .75, 7.2); g.fillStyle = '#f0cb8c'; g.beginPath(); g.roundRect(-.75, -4, 1.5, 1.05, .2); g.fill(); } g.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = T.RepeatWrapping; return t; })();
const nido = () => { const k = new Kit(); k.add(new T.CylinderGeometry(1.02, .92, .2, 20), '#b5793f', [0, .1, 0]); k.add(new T.TorusGeometry(.92, .2, 7, 20), '#e0b066', [0, .25, 0], [Math.PI / 2, 0, 0]); k.add(new T.CylinderGeometry(.82, .82, .16, 20), '#fff4e0', [0, .2, 0]); k.add(new T.SphereGeometry(.4, 12, 8), '#ffffff', [-.32, .36, -.32], [0, .785, 0], [1.25, .42, .75]); k.add(new T.SphereGeometry(.74, 16, 6, 0, 6.2832, 0, 1.2), '#2f9fd0', [.2, .1, .2], [0, 0, 0], [.95, .34, .95]); return mergeGeometries(k.g); };
const poste = (k, x, z) => k.add(new T.CylinderGeometry(.09, .1, .5, 6), '#ffffff', [x, .25, z]), liston = (k, w, d, x, z) => k.add(new T.BoxGeometry(w, .11, d), '#ffffff', [x, .3, z]);
const frente = () => { const k = new Kit(); for (const x of [-4.55, -2.3, 0, 2.3, 4.55]) poste(k, x, -3.65); for (const x of [-4.55, -2.7, -1, 1, 2.7, 4.55]) poste(k, x, 3.65); for (const x of [-4.55, 4.55]) { for (const z of [-1.2, 1.2]) poste(k, x, z); liston(k, .07, 7.3, x, 0); } liston(k, 9.1, .07, 0, -3.65); liston(k, 3.5, .07, -2.78, 3.65); liston(k, 3.5, .07, 2.78, 3.65); return mergeGeometries(k.g); };
const buzon = () => { const k = new Kit(); k.add(new T.CylinderGeometry(.05, .06, .7, 6), '#8a5a34', [0, .35, 0]); k.add(new T.BoxGeometry(.42, .3, .5), '#ffffff', [0, .82, 0]); k.add(new T.CylinderGeometry(.21, .21, .5, 10, 1, false, 0, Math.PI), '#ffffff', [0, .97, 0], [Math.PI / 2, 0, Math.PI / 2]); return mergeGeometries(k.g); };

const GEOS = {}, geo = (k, f) => GEOS[k] ??= f();
const armar = (s, n) => {
  const zo = zonaB(n), c = acento(n); s.background = new T.Color(TIERRA[zo][0]); s.propio = []; const M4 = new T.Matrix4(), V = new T.Vector3(), V1 = new T.Vector3(), Q = new T.Quaternion(), EJE = new T.Vector3(0, 1, 0), C = new T.Color();
  for (const m of [0, 1]) for (const [casas, x, l] of [[2, 0, 1], [1, -3.5 * PASO, 6], [1, 3.5 * PASO, 6], [0, -10 * PASO, 7], [0, 10 * PASO, 7]]) { const G = geo('piso' + l, () => { const g = new T.PlaneGeometry(PASO * l, ALTO), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * l); return g; }), q = new T.Mesh(G, toon({map: suelo(casas, zo, m)})); q.rotation.x = -Math.PI / 2; q.position.set(x, 0, Z0 + ALTO * (m + .5)); q.receiveShadow = true; s.add(q); }
  // repetidos, de a tramos de calle: solo se dibuja lo que se ve
  const rep = (geo, mat, tinta, L, sombra) => { const K = new Map(); L.forEach((p, i) => { const k = Math.floor(p[0] / 21); if (!K.has(k)) K.set(k, []); K.get(k).push([p, i]); }); const D = [], pon = (m, j, x, z, a, q) => m.setMatrixAt(j, M4.compose(V.set(x, 0, z), Q.setFromAxisAngle(EJE, a), V1.set(q, q, q)));
    for (const A of K.values()) { const m = new T.InstancedMesh(geo, mat, A.length); A.forEach(([p, i], j) => { const [x, z, q = 1, a = 0, c = '#fff'] = p; pon(m, j, x, z, a, q); m.setColorAt(j, C.set(c)); D[i] = [m, j, x, z, a, q]; }); m.castShadow = !!sombra; m.receiveShadow = true; m.computeBoundingSphere(); s.add(m); s.propio.push(m); if (tinta) { const l = new T.InstancedMesh(geo, tinta, A.length); l.instanceMatrix = m.instanceMatrix; l.boundingSphere = m.boundingSphere; s.add(l); } }
    return {color: (i, c) => { const [m, j] = D[i]; m.setColorAt(j, C.set(c)); m.instanceColor.needsUpdate = true; }, mueve: (i, x, z, a) => { const d = D[i], [m, j] = d; d[2] = x; d[3] = z; d[4] = a; pon(m, j, x, z, a, d[5]); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }}; };
  const cerco = rep(geo('frente', frente), VC, INK1, LOTES.map(q => [q[0], q[1], 1, 0]), 1);
  const caja = rep(geo('buzon', buzon), VC, INK1, LOTES.map(q => [q[0] + 1.45, q[1] + 3.98]), 1), nidos = rep(geo('nido', nido), VC, INK2, LOTES.map((q, l) => cama(l)).map(q => [q[0], q[1]]), 1); s.cama = (l, x, z, a = 0) => nidos.mueve(l, x, z, a);
  const G = geo('plantas', planta), r = rnd(100 + n * 7), tipo = zo === 1 ? 'palmera' : zo === 2 ? 'nevado' : ['arbol', 'pino', 'arbol'][n % 3], hoja = zo ? '#fff' : HOJAS[(n - 1) % 10], fondo = zo === 1 ? '#79bf4a' : zo === 2 ? '#8fb8c4' : '#55a63a', A = [], F = [];
  const paso = x => Math.abs(x) < 3.2; for (let x = -96; x <= 96; x += 3.4) { A.push([x + r() * 1.6, -13.4 - r() * 1.4, .95 + r() * .35, r() * 6, hoja]); if (r() < .75) A.push([x + r() * 2, -17 - r() * 3, 1.1 + r() * .4, r() * 6, fondo, 1]); if (r() < .8) A.push([x + r() * 2, 34 + r() * 3, .9 + r() * .3, r() * 6, hoja]); }
  for (let x = -66; x <= 66; x += 6.6) { const a = x + r() * 1.4; if (!paso(a)) A.push([a, 13.2 + r() * .9, .8 + r() * .22, r() * 6, r() < .3 && !zo ? HOJAS[(n + 3) % 10] : hoja]); }
  for (const e of [-1, 1]) for (let i = 0; i < 15; i++) A.push([e * (71.5 + r() * 3), -12 + i * 3.2, 1.05, r() * 6, hoja]);
  rep(G[tipo], VC, INK2, A.filter(a => !a[5]), 1); rep(zo === 2 ? G.pino : G.arbol, VC, INK2, A.filter(a => a[5]), 1);
  const M = []; for (let x = -68; x <= 68; x += 2.6) for (const z of [5.2, 14.6, 31.2]) if (z > 30 || !paso(x + .5) && (z > 6 || r() < .42)) M.push([x + r(), z + r() * .5, .8 + r() * .3, r() * 6, zo === 2 ? '#e4f3f9' : zo === 1 ? '#8cc04e' : '#4a9c45']); rep(G.mata, VC, INK2, M, 1);
  for (let i = -6; i <= 7; i++) for (const e of [0, 1, 2, 3]) for (let j = 0; j < 5; j++) F.push([e > 1 ? (i - 1 + r()) * PASO + (Math.abs((i - .5) * PASO) < 6 ? 5 : 0) : (i - .5) * PASO + (r() - .5) * .8, e === 3 ? 10.6 + r() * 2 : e === 2 ? 4 + r() * 3 : CALLES[e] - 3.6 - r() * 7, 1.1 + r() * .5, r() * 6, (zo === 2 ? ['#8fd0f0', '#ffffff', '#c9b8f0', '#6fb8e0'] : ['#ff7d92', '#ffffff', '#ffb35a', '#d9a4f7'])[r() * 4 | 0]]); rep(geo('flor', flor), VC, null, F);
  const pieza = f => { const q = kit(f); s.add(q); q.traverse(m => m.geometry && s.propio.push(m.geometry)); return q; };
  pieza(k => { for (const [x, z] of FAROLES) if (x < 0) lamp(k, x, z); }); pieza(k => { for (const [x, z] of FAROLES) if (x > 0) lamp(k, x, z); });
  pieza(k => { for (const [x, z] of BANCOS) { k.box(1.7, .1, .5, '#c98d50', [x, .48, z - 2.1], undefined, .03); k.box(1.7, .42, .09, '#c98d50', [x, .78, z - 2.36], [-.12, 0, 0], .03); for (const q of [-.65, .65]) k.box(.1, .48, .42, '#5b4650', [x + q, .24, z - 2.12]); } });
  pieza(k => { // plazoleta y parada
    k.cyl(3.4, 3.4, .06, '#f0cb8c', [0, .02, 6.6], undefined, 40); k.cyl(3.1, 3.1, .08, '#f7dcaa', [0, .02, 6.6], undefined, 40);
    for (const x of [-1.7, 1.7]) k.cyl(.13, .16, 3.2, '#fff4e0', [x, 1.6, 9.2]); k.box(4.2, .95, .28, c, [0, 3.3, 9.2], undefined, .12);
    k.box(2.6, .12, 1.1, c, [-.2, 2.1, 7.4], undefined, .05); k.box(2.4, 1.3, .08, '#bfeaf5', [-.2, 1.2, 7.85], undefined, .03); for (const x of [-1.35, .95]) k.cyl(.05, .05, 2.1, '#5b4650', [x, 1.05, 7]); k.box(1.9, .1, .45, '#c98d50', [-.2, .5, 7.5]); for (const x of [-.9, .5]) k.box(.09, .5, .35, '#5b4650', [x, .25, 7.5]); k.cyl(.04, .05, 2.4, '#5b4650', [1.75, 1.2, 6.8]); k.cyl(.36, .36, .07, c, [1.75, 2.45, 6.8], [Math.PI / 2, 0, 0]); k.cyl(.24, .24, .09, '#ffffff', [1.75, 2.45, 6.8], [Math.PI / 2, 0, 0]);
  });
  { const t = tex(512, 96, g => { g.fillStyle = '#fff4e0'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#3a2219'; g.font = '400 70px "Lilita One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Barrio ' + n, 256, 52); }), m = new T.Mesh(geo('letrero', () => new T.PlaneGeometry(3.85, .72)), new T.MeshBasicMaterial({map: t})); m.position.set(0, 3.3, 9.36); s.add(m); s.propio.push(t, m.material); }
  // lo que hay en cada terreno
  const M2 = Array(25).fill(null); s.muebles = M2; s.suelta = () => s.propio.forEach(o => o.dispose());
  s.lote = (l, casa, mia) => { cerco.color(l, casa ? CERCOS[casa[2]] || '#fff' : '#cfe8b4'); caja.color(l, mia ? '#ffc93c' : casa ? c : '#e9e2dc');
    const B = cama(l, casa); nidos.mueve(l, B[0], B[1], B[2] * Math.PI / 4); (M2[l] || []).forEach(o => o.removeFromParent());
    const [cx, cz] = LOTES[l]; M2[l] = (casa ? casa[1].filter(q => q[0] !== 'nido') : []).map(([k, x, z, g]) => { const o = furniture(k); if (!o) return null; o.scale.setScalar(.8); o.rotation.y = deFrente(k, g) * Math.PI / 4; o.position.set(cx + Math.max(-MX, Math.min(MX, x)), 0, cz + Math.max(-MZ, Math.min(MZ, z))); s.add(o); return o; }).filter(Boolean); };
};
for (let n = 1; n <= BARRIOS; n++) BUILD['b' + n] = s => armar(s, n);
