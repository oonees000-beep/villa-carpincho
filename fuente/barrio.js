// Barrios 1 a 99, en tres zonas (prado, playa y nieve): una calle con 25 terrenos. Una casa puede ocupar 1, 2 o 3 pegados. Cada terreno es pasto, un cerquito bajo, el buzón y una cama de carpincho.
import {T, Kit, kit, toon, tex, VC, INK2, INK1, rnd, lamp, BUILD, furniture} from './escena.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {planta, flor} from './mundo.js';

export const BARRIOS = 99, MAYOR = 3, PASO = 10.4, LARGO = 67, HONDO = 11.6, MX = 3.4, MZ = 2.6;
export const ZONAB = [['Prado', 1, 33, '#62b23c'], ['Playa', 34, 66, '#ffb02e'], ['Nieve', 67, 99, '#5aa9dc']], zonaB = n => n < 34 ? 0 : n < 67 ? 1 : 2;
const COLORES = ['#e8485f', '#2f8fdc', '#ffb02e', '#e86aa6', '#8a6ad8', '#f0802e', '#14a3a0', '#d9b400', '#5b86b8', '#c8413a']; export const acento = n => COLORES[(n - 1) % 10];
const HOJAS = ['#62b23c', '#3f9058', '#5fb845', '#f08fc0', '#a98be8', '#f0a04a', '#4aa86a', '#f2cf45', '#5a9ab0', '#e4576b'];
export const CERCOS = ['#ffffff', '#ff8f9d', '#ffc93c', '#6fc0ff', '#9bdc5c', '#b99cf0'];
/* 13 de un lado y 12 del otro (en el medio está la parada). El 1 queda al lado de la parada y los demás se van alejando. */
export const LOTES = (() => { const L = []; for (let i = -6; i <= 6; i++) { L.push([i * PASO, -7, -1]); if (i) L.push([i * PASO, 7, 1]); } return L.sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]) || a[1] - b[1] || a[0] - b[0]); })();
/* una casa es [nombre, muebles, cerco, terrenos, terreno principal]; los muebles se miden desde el centro de todo lo que ocupa */
export const centro = p => [p.reduce((a, l) => a + LOTES[l][0], 0) / p.length, LOTES[p[0]][1]], anchoX = n => MX + (n - 1) * PASO / 2;
export const columna = l => Math.round(LOTES[l][0] / PASO);
/* la cama arranca al fondo del terreno; el dueño la puede mover, y viaja como un mueble más llamado 'nido' */
export const cama = (l, casa) => { const n = casa && casa[1].find(m => m[0] === 'nido'); if (n) { const c = centro(casa[3]); return [c[0] + n[1], c[1] + n[2], n[3] || 0]; } const q = LOTES[casa ? casa[4] : l]; return [q[0], q[1] + q[2] * 1.5, 0]; };
export const entrada = l => [LOTES[l][0], LOTES[l][2] * 3.7];
export const loteEn = (x, z, m = 0) => LOTES.findIndex(q => Math.abs(x - q[0]) < PASO / 2 + m && Math.abs(z - q[1]) < 4.2 + m);
export const FAROLES = [-5, -3, -1, 1, 3, 5].map(i => [i * PASO + PASO / 2, -2.75]);

const TIERRA = [['#86cf4e', 'rgba(255,255,150,.17)', 'rgba(30,110,50,.12)'], ['#f3dca2', 'rgba(255,250,220,.5)', 'rgba(200,150,80,.16)'], ['#f2fafe', 'rgba(255,255,255,.8)', 'rgba(150,200,225,.22)']], SUELOS = {};
const suelo = (casas, z) => SUELOS[casas + '-' + z] ??= tex(512, 1536, g => { // 10.4 × 31.2
  const q = 512 / PASO; g.scale(q, q); g.translate(PASO / 2, 15.6); g.fillStyle = TIERRA[z][0]; g.fillRect(-6, -16, 12, 32); const r = rnd(41 + z);
  for (let i = 0; i < 26; i++) { g.fillStyle = TIERRA[z][1 + i % 2]; g.beginPath(); g.ellipse(-4 + r() * 8, -15 + r() * 30, .5 + r() * .7, .3 + r() * .3, 0, 0, 7); g.fill(); }
  g.fillStyle = '#d9a566'; g.fillRect(-6, -3.05, 12, 6.1); g.fillStyle = '#f3d9a4'; g.fillRect(-6, -2.95, 12, 5.9); g.strokeStyle = 'rgba(190,140,80,.5)'; g.lineWidth = .05; for (let i = -5; i <= 5; i++) for (const z of [-2.95, 2.1]) { g.beginPath(); g.moveTo(i * 1.04, z); g.lineTo(i * 1.04, z + .85); g.stroke(); }
  g.fillStyle = '#b9b3c4'; g.fillRect(-6, -2.1, 12, 4.2); g.fillStyle = '#8f8a9d'; g.fillRect(-6, -1.95, 12, 3.9); g.fillStyle = '#ffe9a8'; for (const x of [-3.9, -1.3, 1.3, 3.9]) g.fillRect(x - .65, -.09, 1.3, .18);
  if (casas) for (const s of [-1, 1]) { g.fillStyle = '#6db83c'; g.beginPath(); g.roundRect(-4.65, s * 7 - 3.75, 9.3, 7.5, .5); g.fill(); g.fillStyle = '#98de60'; g.beginPath(); g.roundRect(-4.5, s * 7 - 3.6, 9, 7.2, .4); g.fill(); g.fillStyle = '#a5e76d'; for (let i = 0; i < 6; i++) { g.fillRect(-4.5 + i * 1.5, s * 7 - 3.6, .75, 7.2); } g.fillStyle = '#f0cb8c'; g.beginPath(); g.roundRect(-.75, s < 0 ? -4 : 2.95, 1.5, 1.05, .2); g.fill(); }
});
const nido = () => { const k = new Kit(); k.add(new T.CylinderGeometry(1.02, .92, .2, 20), '#b5793f', [0, .1, 0]); k.add(new T.TorusGeometry(.92, .2, 7, 20), '#e0b066', [0, .25, 0], [Math.PI / 2, 0, 0]); k.add(new T.CylinderGeometry(.82, .82, .16, 20), '#fff4e0', [0, .2, 0]); k.add(new T.SphereGeometry(.4, 12, 8), '#ffffff', [-.32, .36, -.32], [0, .785, 0], [1.25, .42, .75]); k.add(new T.SphereGeometry(.74, 16, 6, 0, 6.2832, 0, 1.2), '#2f9fd0', [.2, .1, .2], [0, 0, 0], [.95, .34, .95]); return mergeGeometries(k.g); };
const poste = (k, x, z) => k.add(new T.CylinderGeometry(.09, .1, .5, 6), '#ffffff', [x, .25, z]), liston = (k, w, d, x, z) => k.add(new T.BoxGeometry(w, .11, d), '#ffffff', [x, .3, z]);
const frente = () => { const k = new Kit(); for (const x of [-4.55, -2.3, 0, 2.3, 4.55]) poste(k, x, -3.65); for (const x of [-4.55, -2.7, -1, 1, 2.7, 4.55]) poste(k, x, 3.65); liston(k, 9.1, .07, 0, -3.65); liston(k, 3.5, .07, -2.78, 3.65); liston(k, 3.5, .07, 2.78, 3.65); return mergeGeometries(k.g); };
const costado = () => { const k = new Kit(); for (const z of [-1.2, 1.2]) poste(k, 0, z); liston(k, .07, 7.3, 0, 0); return mergeGeometries(k.g); };
const enlace = () => { const k = new Kit(); for (const z of [-3.65, 3.65]) liston(k, 1.4, .07, 0, z); return mergeGeometries(k.g); };
const buzon = () => { const k = new Kit(); k.add(new T.CylinderGeometry(.05, .06, .7, 6), '#8a5a34', [0, .35, 0]); k.add(new T.BoxGeometry(.42, .3, .5), '#ffffff', [0, .82, 0]); k.add(new T.CylinderGeometry(.21, .21, .5, 10, 1, false, 0, Math.PI), '#ffffff', [0, .97, 0], [Math.PI / 2, 0, Math.PI / 2]); return mergeGeometries(k.g); };

const GEOS = {}, geo = (k, f) => GEOS[k] ??= f(); let CESPED = null;
const armar = (s, n) => {
  const zo = zonaB(n), c = acento(n); s.background = new T.Color(TIERRA[zo][0]); s.propio = []; const M4 = new T.Matrix4(), V = new T.Vector3(), V1 = new T.Vector3(), Q = new T.Quaternion(), EJE = new T.Vector3(0, 1, 0), C = new T.Color();
  for (const [casas, x, l] of [[1, 0, 13], [0, -10 * PASO, 7], [0, 10 * PASO, 7]]) { const t = suelo(casas, zo); t.wrapS = T.RepeatWrapping; const G = geo('piso' + l, () => { const g = new T.PlaneGeometry(PASO * l, 31.2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * l); return g; }), m = new T.Mesh(G, toon({map: t})); m.rotation.x = -Math.PI / 2; m.position.x = x; m.receiveShadow = true; s.add(m); }
  // repetidos, de a tramos de calle: solo se dibuja lo que se ve
  const rep = (geo, mat, tinta, L, sombra) => { const K = new Map(); L.forEach((p, i) => { const k = Math.floor(p[0] / 21); if (!K.has(k)) K.set(k, []); K.get(k).push([p, i]); }); const D = [], pon = (m, j, x, z, a, q) => m.setMatrixAt(j, M4.compose(V.set(x, 0, z), Q.setFromAxisAngle(EJE, a), V1.set(q, q, q)));
    for (const A of K.values()) { const m = new T.InstancedMesh(geo, mat, A.length); A.forEach(([p, i], j) => { const [x, z, q = 1, a = 0, c = '#fff'] = p; pon(m, j, x, z, a, q); m.setColorAt(j, C.set(c)); D[i] = [m, j, x, z, a, q]; }); m.castShadow = !!sombra; m.receiveShadow = true; m.computeBoundingSphere(); s.add(m); s.propio.push(m); if (tinta) { const l = new T.InstancedMesh(geo, tinta, A.length); l.instanceMatrix = m.instanceMatrix; l.boundingSphere = m.boundingSphere; s.add(l); } }
    return {color: (i, c) => { const [m, j] = D[i]; m.setColorAt(j, C.set(c)); m.instanceColor.needsUpdate = true; }, ver: (i, v) => { const [m, j, x, z, a, q] = D[i]; pon(m, j, x, z, a, v ? q : 1e-4); m.instanceMatrix.needsUpdate = true; }, mueve: (i, x, z, a, v = 1) => { const d = D[i], [m, j] = d; d[2] = x; d[3] = z; d[4] = a; pon(m, j, x, z, a, v ? d[5] : 1e-4); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }}; };
  const vuelta = q => q[2] > 0 ? Math.PI : 0, cerco = rep(geo('frente', frente), VC, INK1, LOTES.map(q => [q[0], q[1], 1, vuelta(q)]), 1), izq = rep(geo('costado', costado), VC, INK1, LOTES.map(q => [q[0] - 4.55, q[1]]), 1), der = rep(geo('costado', costado), VC, INK1, LOTES.map(q => [q[0] + 4.55, q[1]]), 1), une = rep(geo('enlace', enlace), VC, INK1, LOTES.map(q => [q[0] + PASO / 2, q[1]]), 1);
  const caja = rep(geo('buzon', buzon), VC, INK1, LOTES.map(q => [q[0] + 1.45, q[2] * 3.02]), 1), nidos = rep(geo('nido', nido), VC, INK2, LOTES.map((q, l) => cama(l)).map(q => [q[0], q[1]]), 1); s.cama = (l, x, z, a = 0) => nidos.mueve(l, x, z, a);
  const G = geo('plantas', planta), r = rnd(100 + n * 7), tipo = zo === 1 ? 'palmera' : zo === 2 ? 'nevado' : ['arbol', 'pino', 'arbol'][n % 3], hoja = zo ? '#fff' : HOJAS[(n - 1) % 10], fondo = zo === 1 ? '#79bf4a' : zo === 2 ? '#8fb8c4' : '#55a63a', A = [], F = [];
  for (let x = -96; x <= 96; x += 3.4) { A.push([x + r() * 1.6, -13.4 - r() * 1.4, .95 + r() * .35, r() * 6, hoja]); if (r() < .75) A.push([x + r() * 2, -17 - r() * 3, 1.1 + r() * .4, r() * 6, fondo, 1]); if (r() < .8) A.push([x + r() * 2, 17.2 + r() * 3, .9 + r() * .3, r() * 6, hoja]); }
  for (const e of [-1, 1]) for (let i = 0; i < 9; i++) A.push([e * (71.5 + r() * 3), (i - 4) * 3 + (i > 4 ? 1 : -1), 1.05, r() * 6, hoja]);
  rep(G[tipo], VC, INK2, A.filter(a => !a[5]), 1); rep(zo === 2 ? G.pino : G.arbol, VC, INK2, A.filter(a => a[5]), 1);
  const M = []; for (let x = -68; x <= 68; x += 2.6) M.push([x + r(), 12.7 + r() * .5, .8 + r() * .3, r() * 6, zo === 2 ? '#e4f3f9' : zo === 1 ? '#8cc04e' : '#4a9c45']); rep(G.mata, VC, INK2, M, 1);
  for (let i = -6; i <= 7; i++) for (const e of [-1, 1]) for (let j = 0; j < 5; j++) F.push([(i - .5) * PASO + (r() - .5) * .8, e * (3.6 + r() * 7), 1.1 + r() * .5, r() * 6, (zo === 2 ? ['#8fd0f0', '#ffffff', '#c9b8f0', '#6fb8e0'] : ['#ff7d92', '#ffffff', '#ffb35a', '#d9a4f7'])[r() * 4 | 0]]); rep(geo('flor', flor), VC, null, F);
  const pieza = f => { const q = kit(f); s.add(q); q.traverse(m => m.geometry && s.propio.push(m.geometry)); return q; };
  pieza(k => { for (const [x, z] of FAROLES) if (x < 0) lamp(k, x, z); }); pieza(k => { for (const [x, z] of FAROLES) if (x > 0) lamp(k, x, z); });
  pieza(k => { // plazoleta y parada
    k.cyl(3.4, 3.4, .06, '#f0cb8c', [0, .02, 6.6], undefined, 40); k.cyl(3.1, 3.1, .08, '#f7dcaa', [0, .02, 6.6], undefined, 40);
    for (const x of [-1.7, 1.7]) k.cyl(.13, .16, 3.2, '#fff4e0', [x, 1.6, 9.2]); k.box(4.2, .95, .28, c, [0, 3.3, 9.2], undefined, .12);
    k.box(2.6, .12, 1.1, c, [-.2, 2.1, 7.4], undefined, .05); k.box(2.4, 1.3, .08, '#bfeaf5', [-.2, 1.2, 7.85], undefined, .03); for (const x of [-1.35, .95]) k.cyl(.05, .05, 2.1, '#5b4650', [x, 1.05, 7]); k.box(1.9, .1, .45, '#c98d50', [-.2, .5, 7.5]); for (const x of [-.9, .5]) k.box(.09, .5, .35, '#5b4650', [x, .25, 7.5]); k.cyl(.04, .05, 2.4, '#5b4650', [1.75, 1.2, 6.8]); k.cyl(.36, .36, .07, c, [1.75, 2.45, 6.8], [Math.PI / 2, 0, 0]); k.cyl(.24, .24, .09, '#ffffff', [1.75, 2.45, 6.8], [Math.PI / 2, 0, 0]);
  });
  { const t = tex(512, 96, g => { g.fillStyle = '#fff4e0'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#3a2219'; g.font = '400 70px "Lilita One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Barrio ' + n, 256, 52); }), m = new T.Mesh(geo('letrero', () => new T.PlaneGeometry(3.85, .72)), new T.MeshBasicMaterial({map: t})); m.position.set(0, 3.3, 9.36); s.add(m); s.propio.push(t, m.material); }
  // lo que hay en cada terreno
  const M2 = Array(25).fill(null), pasto = Array(25).fill(null); s.muebles = M2; s.tapan = []; s.suelta = () => s.propio.forEach(o => o.dispose());
  const derecha = LOTES.map((q, l) => LOTES.findIndex(p => p[2] === q[2] && columna(LOTES.indexOf(p)) === columna(l) + 1));
  s.lote = (l, casa, mia) => { const p = casa ? casa[3] : [l], main = casa ? casa[4] : l, tinte = casa ? CERCOS[casa[2]] || '#fff' : '#cfe8b4', R = derecha[l], I = derecha.indexOf(l), jr = R >= 0 && p.includes(R), ji = I >= 0 && p.includes(I);
    for (const q of [cerco, izq, der, une]) q.color(l, tinte); izq.ver(l, !ji); der.ver(l, !jr); une.ver(l, jr); caja.color(l, mia ? '#ffc93c' : casa ? c : '#e9e2dc'); caja.ver(l, main === l);
    if (jr && !pasto[l]) { CESPED ??= toon({color: '#98de60'}); const m = pasto[l] = new T.Mesh(geo('cesped', () => new T.PlaneGeometry(1.75, 7.2).rotateX(-Math.PI / 2)), CESPED); m.position.set(LOTES[l][0] + PASO / 2, .012, LOTES[l][1]); m.receiveShadow = true; s.add(m); } if (pasto[l]) pasto[l].visible = jr;
    const B = cama(l, casa); nidos.mueve(l, B[0], B[1], B[2] * Math.PI / 4, main === l); (M2[l] || []).forEach(o => o.removeFromParent()); s.tapan = s.tapan.filter(t => t.l !== l);
    const [cx, cz] = centro(p), an = anchoX(p.length); M2[l] = (casa && main === l ? casa[1].filter(q => q[0] !== 'nido') : []).map(([k, x, z, g]) => { const o = furniture(k); if (!o) return null; o.scale.setScalar(.8); o.rotation.y = (g || 0) * Math.PI / 4; o.position.set(cx + Math.max(-an, Math.min(an, x)), 0, cz + Math.max(-MZ, Math.min(MZ, z))); s.add(o); return o; }).filter(Boolean); };
};
for (let n = 1; n <= BARRIOS; n++) BUILD['b' + n] = s => armar(s, n);
