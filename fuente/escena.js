// Mundo 3D con acabado de dibujo animado
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

let M, GEO = {}; export const movil = matchMedia('(pointer:coarse)').matches;
const INK = 0x3a2219;
/* tres tonos con el borde apenas suavizado, para que las sombras no queden serruchadas */
const ramp = (() => { const N = 128, D = new Uint8Array(N * 4), s = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; for (let i = 0; i < N; i++) { const x = (i + .5) / N, v = 120 + 58 * s(.235, .265, x) + 77 * s(.485, .515, x); D.set([v, v, v, 255], i * 4); } const t = new T.DataTexture(D, N, 1); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
const toon = (o = {}) => new T.MeshToonMaterial({gradientMap: ramp, ...o});
const inkMat = (th = .02, o = {}) => {
  const m = new T.MeshBasicMaterial({color: INK, side: T.BackSide, ...o});
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${th.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'ink' + th; return m;
};
const VC = toon({vertexColors: true}), INK2 = inkMat(.022), INK1 = inkMat(.013), INKF = inkMat(.007);
/* acabado de los personajes: luz suave en el contorno y un brillo arriba */
const conBrillo = (m, f = 1) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 vv = normalize(vViewPosition), hh = normalize(vv + vec3(-.35, .75, .55)); float bo = pow(1. - max(dot(normal, vv), 0.), 2.6) * smoothstep(-.35, .75, normal.y), br = smoothstep(.93, .985, dot(normal, hh)); outgoingLight += diffuseColor.rgb * (bo * .55 + br * ${(.16 * f).toFixed(3)}) + vec3(.045 * bo + ${(.035 * f).toFixed(3)} * br); }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'brillo' + f; return m; };
const piel = conBrillo(toon({vertexColors: true}));

/* ---------- mallas ---------- */
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
const unpack = o => {
  const g = new T.BufferGeometry(), q = new Uint16Array(b64(o.p)), p = new Float32Array(o.n * 3), m = new Int8Array(b64(o.m)), nn = new Float32Array(o.n * 3);
  for (let i = 0; i < o.n * 3; i++) { const k = i % 3; p[i] = o.lo[k] + q[i] / 65535 * (o.hi[k] - o.lo[k]); nn[i] = m[i] / 127; }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(b64(o.i)), 1));
  if (o.c) { const c = new Uint8Array(b64(o.c)), f = new Float32Array(c.length), t = new T.Color(); for (let i = 0; i < c.length; i += 3) { t.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, T.SRGBColorSpace); f[i] = t.r; f[i + 1] = t.g; f[i + 2] = t.b; } g.setAttribute('color', new T.BufferAttribute(f, 3)); }
  if (o.si) { g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(b64(o.si)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(b64(o.sw)), 4, true));
    const u = new Float32Array(o.n * 2); for (let i = 0; i < o.n; i++) { u[i * 2] = p[i * 3] + .5; u[i * 2 + 1] = (p[i * 3 + 1] - .55) / .95; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); }
  return g;
};
const UVS = {pantalon: [.9, .1, .75], short: [.9, .3, .55], medias: [.9, .1, .32]}, abrir = (M, L) => { for (const k of L) if (M[k]) { const g = GEO[k] = unpack(M[k]), q = UVS[k]; if (q) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * q[0] + .5, (p.getY(i) - q[1]) / q[2]); } } };
/* disfraces: cada uno es una piel entera (fuente/disfraces.py) que se baja recién cuando alguien se lo pone */
const TRAJES = {}, PIDE = {}; let alLlegar = () => {}; export const cuandoLlegue = f => { alLlegar = f; }; export const hayTraje = k => !!TRAJES[k];
export const traerTraje = k => PIDE[k] ??= fetch(`disfraces/${k}.json?v=VERSION`).then(r => { if (!r.ok) throw Error(k); return r.json(); }).then(d => { const g = unpack(d), n = d.n, p = g.attributes.position, I = new Uint8Array(n * 4), W = new Float32Array(n * 4), s = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let i = 0; i < n; i++) { if (i >= d.br[0]) { I[i * 4] = i < d.br[1] ? 2 : 3; W[i * 4] = 1; continue; } const x = p.getX(i), y = p.getY(i), h = s(1.36, 1.62, y), l = p.getZ(i) < -.52 && y < 1.5 ? 0 : s(.62, .34, y), R = s(-.07, .07, x); I.set([0, 1, 4, 5], i * 4); W.set([Math.max(0, 1 - h - l), h, l * R, l * (1 - R)], i * 4); }
  g.setAttribute('skinIndex', new T.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(W, 4)); const q = []; for (const [b, L] of [[1, d.cab], [0, d.cue]]) { if (L[0].length) q.push([b, arma(L[0], INKF)]); if (L[1].length) q.push([b, arma(L[1], null)]); }
  TRAJES[k] = {geo: g, q}; shots.clear(); tiras.clear(); alLlegar(k); }).catch(() => { setTimeout(() => delete PIDE[k], 5000); });
/* piezas sueltas que vienen dibujadas en los archivos: esferas, tubos, cajas, cuernos… */
const triAla = g => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const a of [p, n]) { const x = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)]; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, ...x); } };
const extru = (f, s, d = .012, b = .013) => { const q = new T.Shape(); f(q); const g = new T.ExtrudeGeometry(q, {depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 12}); if (s < 0) { g.scale(-1, 1, 1); triAla(g); } return g; };
const punta = (R, h) => { const q = [new T.Vector2(.0001, -h / 2)]; for (let i = 0; i <= 12; i++) { const t = i / 12; q.push(new T.Vector2(i === 12 ? .0001 : R * Math.pow(1 - t, .85) * .92 + .014 * Math.sqrt(1 - t), -h / 2 + h * t)); } return new T.LatheGeometry(q, 18); };
const espiral = (r, h) => { const g = new T.ConeGeometry(r, h, 24, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + .5, a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + .13 * Math.sin(a * 2 + y * 17); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } g.computeVertexNormals(); return g; };
export const arma = (L, tinta) => { const k = new Kit(); for (const [t, c, p, r, e] of L) {
  if (t === 's') { const f = Math.max(...e) < .025; k.add(new T.SphereGeometry(1, f ? 10 : 22, f ? 8 : 15), c, p, r, e); } else if (t === 't') k.add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => new T.Vector3(...q))), p.length * 4, r, r > .03 ? 12 : 7), c); else if (t === 'o') k.add(new T.TorusGeometry(e[0], e[1], 12, 44), c, p, r, [e[2] || 1, e[3] || 1, 1]);
  else if (t === 'c') k.add(punta(...e), c, p, r); else if (t === 'h') k.add(espiral(...e), c, p, r); else if (t === 'b') k.add(new RoundedBoxGeometry(e[0], e[1], e[2], 3, Math.min(e[3], e[0] / 2.05, e[1] / 2.05, e[2] / 2.05)), c, p, r); else if (t === 'y') k.add(new T.CylinderGeometry(e[0], e[1], e[2], 26), c, p, r);
  else if (t === 'r') k.add(extru(q => { const [w, h] = e; q.moveTo(-w * .34, h / 2); q.lineTo(w * .34, h / 2); q.quadraticCurveTo(w * .62, 0, w / 2, -h / 2); q.lineTo(0, -h * .36); q.lineTo(-w / 2, -h / 2); q.quadraticCurveTo(-w * .62, 0, -w * .34, h / 2); }, 1), c, p, r);
  else if (t === 'a') k.add(extru(q => { const z = e[1]; q.moveTo(0, 0); q.bezierCurveTo(z * .1, z * .62, z * 1.02, z * .72, z, z * .2); q.bezierCurveTo(z * .98, -z * .2, z * .3, -z * .22, 0, 0); }, e[0]), c, p, r);
  else if (t === 'w') k.add(extru(q => { q.moveTo(0, .06); q.quadraticCurveTo(.16, .34, .38, .40); q.quadraticCurveTo(.36, .24, .47, .12); q.quadraticCurveTo(.33, .14, .29, -.03); q.quadraticCurveTo(.17, .04, .0, -.08); }, e[0]), c, p, r); } return k.build(tinta, piel); };
let FR = null, AT = null, EM = null; export const empeine = z => { if (!EM) return .28; const a = Math.max(0, Math.min(12.999, (z - .10) / .02)), i = a | 0; return EM[i] * (1 - a + i) + EM[i + 1] * (a - i); }; const lee = (F, x, y) => { if (!F) return .45; const a = Math.min(10.999, Math.abs(x) / .04), b = Math.max(0, Math.min(25.999, (y - .2) / .05)), i = a | 0, j = b | 0, u = a - i, v = b - j; return (F[j][i] * (1 - u) + F[j][i + 1] * u) * (1 - v) + (F[j + 1][i] * (1 - u) + F[j + 1][i + 1] * u) * v; };
/* dónde queda la panza (o la espalda) en ese punto, para apoyar botones, cierres y bolsillos */
export const panza = (x, y, g = .05) => lee(FR, x, y) + g, espalda = (x, y, g = .05) => -lee(AT, x, y) - g;
/* la ropa grande baja después, sin demorar la entrada */
let ROPAP; export const loadRopa = () => ROPAP ??= bajaRopa().catch(e => { ROPAP = null; throw e; });
const bajaRopa = async () => { const r = await fetch(document.querySelector('link[href^="ropa.json"]')?.href || 'ropa.json'); if (!r.ok) throw Error('ropa.json'); const J = await r.json(); abrir(J, ['remera', 'campera', 'poncho', 'pantalon', 'short', 'medias', 'zapas', 'botas']); FR = J.frente; AT = J.atras; EM = J.empeine; shots.clear(); tiras.clear(); };
export const load = async () => { const r = await fetch(document.querySelector('link[href^="carpincho.json"]')?.href || 'carpincho.json'); if (!r.ok) throw Error('carpincho.json'); M = await r.json(); abrir(M, ['cuerpo', 'copa', 'nube']); GEO.hoja = follaje(); };
/* copa de árbol: globos de hojas que se funden entre sí, con la luz de arriba ya puesta en el color */
const follaje = () => { const L = [[0, .62, 0, .92], [.72, .1, .28, .74], [-.74, .06, .2, .76], [.18, -.02, .78, .74], [-.16, .02, -.78, .74], [.62, .05, -.56, .66], [-.58, .02, -.6, .64], [-.42, .1, .7, .62], [.42, .62, .4, .62], [-.46, .58, .22, .62], [0, -.42, 0, .86]];
  const b = new T.IcosahedronGeometry(1, 7); b.deleteAttribute('uv'); b.deleteAttribute('normal'); const g = mergeVertices(b, 1e-4), p = g.attributes.position, d = new T.Vector3(), C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); let s = 0; const k = 13; for (const [x, y, z, r] of L) { const m = d.x * x + d.y * y + d.z * z, q = m * m - (x * x + y * y + z * z - r * r); if (q > 0) s += Math.exp(k * (m + Math.sqrt(q))); } const r = Math.log(s) / k; p.setXYZ(i, d.x * r * .98, 2.36 + d.y * r * .94, d.z * r * .98); }
  g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const y = (p.getY(i) - 1.1) / 2.7, v = Math.max(0, Math.min(1, y)) * .22 + n.getY(i) * .1; C[i * 3] = .84 + v * 1.15; C[i * 3 + 1] = .86 + v * .62; C[i * 3 + 2] = .9 + v * .1; } g.setAttribute('luz', new T.BufferAttribute(C, 3)); return g; };
export const tex = (w, h, f, rep) => { const c = document.createElement('canvas'), q = w * h <= 262144 && w > 16 ? 2 : 1, g = c.getContext('2d'); c.width = w * q; c.height = h * q; g.scale(q, q); f(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };

/* arma muchas piezas de un color en una sola malla */
/* junta los vértices repetidos: la placa trabaja entre tres y cinco veces menos */
const SOLD = new WeakMap(), suelda = g => { let q = SOLD.get(g); if (!q) { q = g.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'luz') q.deleteAttribute(k); q = mergeVertices(q, 1e-4); SOLD.set(g, q); } return q; };
const CAJAS = new Map();
class Kit {
  constructor() { this.g = []; if (location.hash === '#medir') (window.piezas ??= []).push(this.d = []); }
  add(geo, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    let g = (geo.index ? geo : suelda(geo)).clone(); const luz = g.attributes.luz; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), q = new T.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; } if (luz) for (let i = 0; i < n * 3; i++) a[i] *= luz.array[i];
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.clearGroups(); this.g.push(g); if (this.d) { g.computeBoundingBox(); this.d.push([...g.boundingBox.min.toArray(), ...g.boundingBox.max.toArray(), c]); } return this;
  }
  box(w, h, d, c, p, r, q = .06) { q = Math.min(q, w / 2.05, h / 2.05, d / 2.05); const e = [w, h, d, q].map(v => v.toFixed(3)).join(); let g = CAJAS.get(e); if (!g) { g = Math.max(w, h, d) < .3 ? new T.BoxGeometry(w, h, d) : suelda(new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < .8 ? 1 : 2, q)); if (CAJAS.size < 400) CAJAS.set(e, g); } return this.add(g, c, p, r); }
  cyl(a, b, h, c, p, r, n = 28) { return this.add(new T.CylinderGeometry(a, b, h, n), c, p, r); }
  sph(r, c, p, s, e) { const q = Math.max(...(s || [1])) * r * (this.fino ? 2.2 : 1); return this.add(q < .08 ? new T.SphereGeometry(r, 8, 6) : q < .3 ? new T.SphereGeometry(r, 14, 9) : new T.SphereGeometry(r, 20, 13), c, p, e, s); }
  tor(R, r, c, p, e = [Math.PI / 2, 0, 0], s) { return this.add(new T.TorusGeometry(R, r, 12, 40), c, p, e, s); }
  tube(pts, r, c) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * (this.fino ? 5 : 3), r, this.fino && r > .03 ? 12 : 8), c); }
  build(ink = INK2, mat = VC) { const g = mergeGeometries(this.g.map(q => q.index ? q : mergeVertices(q, 1e-4))), o = new T.Group(), m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; o.add(m); if (ink) o.add(new T.Mesh(g, ink)); return o; }
}
const kit = (f, ink, mat) => { const k = new Kit(); k.fino = !!mat; f(k); return k.build(ink, mat); }, fino = (f, ink = INK1) => kit(f, ink, piel);

/* ---------- ropa y accesorios (en coordenadas del carpincho parado) ---------- */
const stripes = tex(16, 256, (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f7fd0'; for (let i = 0; i < 6; i++) c.fillRect(0, 10 + i * 43, w, 21); });
const ponchoT = tex(16, 256, (c, w, h) => { c.fillStyle = '#c9405f'; c.fillRect(0, 0, w, h); [['#ffc93c', 118, 14], ['#fff4e0', 138, 7], ['#14a3a0', 152, 16], ['#ffc93c', 174, 6]].forEach(([f, y, k]) => { c.fillStyle = f; c.fillRect(0, y, w, k); }); });
const flower = (k, p, r, c, s = 1) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.sph(.055 * s, c, [p[0] + Math.cos(a) * .072 * s, p[1] + Math.sin(a) * .072 * s, p[2]], [1, 1, .6]); } k.sph(.045 * s, '#ffc93c', [p[0], p[1], p[2] + .03 * s]); };
const scarf = c => fino(k => { for (let i = 0; i < 1; i++) k.tor(.435, .085, c, [0, 1.45, .045], undefined, [1, 1, 1.25]); k.add(new T.CapsuleGeometry(.075, .2, 6, 14), c, [.27, 1.25, .47], [-.28, 0, .24], [1.15, 1, .75]); }, INK1);
const EY = [.315, 1.97, .345];
const MK = {
  paja: () => fino(k => { k.add(new T.SphereGeometry(.72, 40, 12), '#f3c95f', [0, 2.17, 0], [0, 0, 0], [1, .07, .95]); k.add(new T.SphereGeometry(.4, 32, 16, 0, 6.2832, 0, 1.57), '#f8d778', [0, 2.17, 0], [0, 0, 0], [1, .95, 1]); k.tor(.385, .045, '#e0454c', [0, 2.235, 0], undefined, [1, 1, 1.3]); }),
  gorra: () => fino(k => { k.add(new T.SphereGeometry(.45, 32, 16, 0, 6.2832, 0, 1.57), '#e8485f', [0, 2.06, -.02], [0, 0, 0], [1, .82, 1]); k.add(new T.SphereGeometry(.36, 28, 12), '#c2344b', [0, 2.09, .42], [.12, 0, 0], [1, .09, .95]); k.sph(.045, '#fff', [0, 2.43, -.02]); }),
  lana: () => fino(k => { k.add(new T.SphereGeometry(.47, 32, 16, 0, 6.2832, 0, 1.57), '#2f86dc', [0, 2.07, 0], [0, 0, 0], [1, .95, 1]); k.tor(.44, .085, '#fff6ea', [0, 2.09, 0], undefined, [1, 1, 1.3]); k.sph(.14, '#fff6ea', [0, 2.57, 0]); }),
  flor: () => fino(k => flower(k, [.25, 2.17, .2], 0, '#f0435e', 1.7)),
  naranja: () => fino(k => { k.sph(.19, '#ff9422', [0, 2.34, .02], [1, .93, 1]); k.sph(.1, '#4fae3a', [.09, 2.54, .02], [1, .25, .5], [0, 0, .4]); }),
  corona: () => fino(k => { k.cyl(.36, .33, .2, '#ffc62e', [0, 2.25, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .52; k.add(new T.ConeGeometry(.12, .28, 14), '#ffc62e', [Math.sin(a) * .29, 2.42, Math.cos(a) * .29]); k.sph(.045, i % 2 ? '#ff5d73' : '#3fa9e0', [Math.sin(a + .52) * .36, 2.25, Math.cos(a + .52) * .36]); } }),
  sol: () => fino(k => { for (const s of [-1, 1]) k.add(new T.SphereGeometry(.15, 24, 14), '#22304a', [s * .335, 1.965, .37], [0, s * .55, 0], [1.05, .85, .35]); k.tube([[-.24, 2.0, .45], [0, 2.035, .56], [.24, 2.0, .45]], .024, '#22304a'); for (const s of [-1, 1]) k.sph(.028, '#fff', [s * .335 + .05, 2.02, .425]); }),
  redondos: () => fino(k => { for (const s of [-1, 1]) k.tor(.13, .024, '#d8483f', [s * .345, 1.965, .39], [0, s * .6, 0]); k.tube([[-.24, 1.99, .46], [0, 2.03, .56], [.24, 1.99, .46]], .02, '#d8483f'); }, null),
  pteal: () => scarf('#14a59e'), projo: () => scarf('#e23f4f'), pamar: () => scarf('#ffc22e'),
  mono: () => fino(k => { for (const s of [-1, 1]) k.add(new T.ConeGeometry(.13, .24, 20), '#e23f4f', [s * .13, 1.38, .5], [-.1, 0, s * Math.PI / 2], [1, 1, .6]); k.sph(.07, '#b92f46', [0, 1.38, .52]); k.tor(.42, .03, '#e23f4f', [0, 1.45, .04]); }),
  flores: () => fino(k => { for (let i = 0; i < 14; i++) { const a = i * .4488; flower(k, [Math.sin(a) * .46, 1.44 - .06 * Math.cos(a), .04 + Math.cos(a) * .47], 0, ['#ff5d73', '#fff', '#ffa53b', '#c88af0'][i % 4], .95); } }),
  rayas: () => cloth('remera', {map: stripes}), poncho: () => cloth('poncho', {map: ponchoT}),
  salva: () => fino(k => { k.tor(.56, .15, '#fffaf2', [0, .95, .02], undefined, [1, 1, 1.05]); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; k.add(new T.TorusGeometry(.56, .163, 12, 8, .42), '#ff4f68', [0, .95, .02], [Math.PI / 2, 0, a - .21]); } }),
  mate: () => fino(k => { k.sph(.12, '#5c8f3c', [.66, .76, .27], [1, 1.1, 1]); k.cyl(.085, .085, .03, '#c7e07c', [.66, .88, .27]); k.cyl(.013, .013, .3, '#cfd6dc', [.7, 1.0, .3], [.15, 0, -.25]); }),
  globo: () => fino(k => { k.tube([[.66, .75, .26], [.8, 1.4, .2], [.86, 2.1, .1]], .011, '#7a5a4a'); k.sph(.33, '#ff5068', [.88, 2.5, .08], [1, 1.2, 1]); k.add(new T.ConeGeometry(.06, .1, 12), '#ff5068', [.87, 2.08, .1]); }),
  pelota: () => fino(k => { k.sph(.24, '#fff', [.70, .72, .33]); for (const [x, y, z] of [[0, 0, 1], [.85, .3, .4], [-.6, .6, .5], [.2, .95, .1], [0, -.7, .7]]) { const l = Math.hypot(x, y, z); k.sph(.075, '#2b2b3a', [.7 + x / l * .19, .72 + y / l * .19, .33 + z / l * .19]); } }),
  paraguas: () => fino(k => { k.cyl(.025, .025, 2.2, '#8a5a34', [.68, 1.6, .26]); for (let i = 0; i < 8; i++) k.add(new T.SphereGeometry(.85, 8, 10, i * .7854, .7854, 0, 1.15), i % 2 ? '#ff5d73' : '#ffd04a', [.68, 2.1, .26], [0, 0, 0], [1, .72, 1]); k.sph(.05, '#8a5a34', [.68, 2.74, .26]); }, null)
};
const cloth = (g, o) => ({cloth: g, mat: conBrillo(toon({vertexColors: true, ...o}), .35)});
const SLOT_BONE = {disfraz: 0, cabeza: 1, cara: 1, cuello: 0, cuerpo: 0, piernas: 0, pies: 0, espalda: 0, mano: 2}, TAPA = ['cabeza', 'cuello', 'cuerpo', 'piernas', 'pies', 'espalda'];
const SINOREJAS = new Set(['paja', 'gorra', 'lana', 'boina', 'galera', 'chef', 'pirata', 'hongo', 'mago', 'casco', 'gorraaz', 'gorrane', 'vaquero', 'marinero', 'graduado']); let REDONDA; const PIV = [[0, 0, 0], [0, 1.45, 0], [.40, 1.23, .02], [-.40, 1.23, .02], [.22, .58, 0], [-.22, .58, 0]];
const FACE = () => kit(k => { const n = M.nariz; for (const s of [-1, 1]) { k.sph(.036, '#1b0f0c', [s * n[0], n[1], n[2] - .008], [1, 1.35, .5]); } k.tube(M.boca, .0125, '#1b0f0c'); k.tube(M.linea, .0125, '#1b0f0c'); }, null);
const EYES = () => kit(k => { for (const s of [-1, 1]) { k.sph(.097, '#170c0a', [s * EY[0], EY[1], EY[2]], [.9, 1.15, .95]); } }, null);
const GLINT = (() => { let g; return () => { if (!g) { const L = []; for (const s of [-1, 1]) { L.push(new T.SphereGeometry(.03, 12, 8).translate(s * EY[0] + .012, EY[1] + .035, EY[2] + .078), new T.SphereGeometry(.014, 10, 6).translate(s * EY[0] - .024, EY[1] - .035, EY[2] + .085)); } g = mergeGeometries(L); } return new T.Mesh(g, new T.MeshBasicMaterial({color: 0xffffff})); }; })();
let ref = 0; const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export class Avatar {
  constructor(tint) {
    this.o = new T.Group(); this.g = new T.Group(); this.o.add(this.g); this.look = {}; this.at = {}; this.p = 0; this.sitK = 0; this.ry = 0;
    const B = PIV.map(() => new T.Bone()); B.slice(1).forEach((b, i) => { b.position.set(...PIV[i + 1]); B[0].add(b); }); this.B = B; this.g.add(B[0]); this.g.updateMatrixWorld(true); this.sk = new T.Skeleton(B);
    const id = ref = ref % 250 + 1, m = toon({vertexColors: true, stencilWrite: true, stencilRef: id, stencilZPass: T.ReplaceStencilOp}); if (tint) m.color.set(tint);
    this.body = this.skin(GEO.cuerpo, m); this.body.receiveShadow = !movil; { REDONDA ??= new T.Mesh(new T.CircleGeometry(.62, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0x2a3a1a, transparent: true, opacity: .26, depthWrite: false})); this.mancha = REDONDA.clone(); this.mancha.position.y = .03; this.o.add(this.mancha); }
    this.line = this.skin(GEO.cuerpo, inkMat(.026, {stencilWrite: true, stencilRef: id, stencilFunc: T.NotEqualStencilFunc})); this.line.renderOrder = 5;
    this.eyes = new T.Group(); this.eyes.add(EYES(), GLINT()); this.hang(1, FACE()); this.hang(1, this.eyes);
    this.eyes.position.y = 0;
  }
  skin(geo, mat) { const s = new T.SkinnedMesh(geo, mat); s.bind(this.sk, new T.Matrix4()); s.frustumCulled = false; this.g.add(s); return s; }
  hang(b, o) { const w = new T.Group(); w.position.set(-PIV[b][0], -PIV[b][1], -PIV[b][2]); w.add(o); this.B[b].add(w); return w; }
  /* viste al personaje. Un disfraz es de cuerpo entero: mientras está puesto no se ve la ropa de abajo */
  set(look) {
    if (!GEO.liso) { const g = GEO.liso = GEO.cuerpo.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 2.13 && Math.abs(p.getX(i)) > .14) p.setY(i, 2.13); } // sin orejas, para las capuchas
    const d = look.disfraz && (TRAJES[look.disfraz] || (traerTraje(look.disfraz), null)); this.body.geometry = this.line.geometry = d || SINOREJAS.has(look.cabeza) ? GEO.liso : GEO.cuerpo; for (const s in SLOT_BONE) { const k = (d && TAPA.includes(s) ? null : s === 'disfraz' && !d ? null : look[s]) || null; if (this.look[s] === k) continue; this.look[s] = k; (this.at[s] || []).forEach(o => o.removeFromParent()); this.at[s] = [];
      if (s === 'disfraz' && k) { const a = this.skin(d.geo, piel); a.receiveShadow = !movil; this.at[s].push(a, this.skin(d.geo, INK1), ...d.q.map(([b, o]) => this.hang(b, o.clone()))); continue; } if (!k || !MK[k]) continue; const r = MK[k](); for (const e of Array.isArray(r) ? r : [r]) {
        if (e.cloth || e.geo) { const g = e.geo || GEO[e.cloth]; if (!g) continue; const a = this.skin(g, e.mat); a.receiveShadow = !movil; this.at[s].push(a, this.skin(g, INK1)); }
        else { const o = e.o || e, b = e.b ?? SLOT_BONE[s]; o.traverse(q => { q.castShadow = false; if (movil) q.receiveShadow = false; }); this.at[s].push(this.hang(b, o)); } } }
  }
  /* Cada articulación tiene un destino y va hacia él; encima se suma el paso, que avanza según la velocidad real. */
  empuje(v) { this.sv += v; }
  pose(t, o = {}) {
    const [r, h, al, ar, ll, lr] = this.B, calm = !!o.calm, dt = o.dt || 1 / 60, now = this.sa === undefined || o.ya, e = o.emo == null ? -1 : o.emo, sin = Math.sin, cos = Math.cos, abs = Math.abs;
    if (now) { this.sa = {}; this.sq = this.sv = 0; this.fase = 0; this.k = this.kr = this.lean = this.giro = 0; this.ryA = this.ry; this.emoA = -1; this.te = 0; this.sitA = this.wetA = false; this.seco = 9; this.ocio = null; this.to = 4 + Math.random() * 6; }
    const walk = o.walk && !calm ? 1 : 0, run = walk && o.run ? 1 : 0, sit = !!o.sit && !o.walk && e < 0 && !o.swim, m = q => now ? 1 : 1 - Math.exp(-dt * q);
    // cambios de estado: cada uno da un empujoncito al resorte del cuerpo
    if (e !== this.emoA) { this.te = 0; this.emoA = e; if (e >= 0) this.sv -= 1.1; } else this.te += dt; const te = this.te;
    if (sit !== this.sitA) { this.sitA = sit; this.sv += sit ? -2.6 : 2.6; } if (!!o.swim !== this.wetA) { this.wetA = !!o.swim; if (this.mancha) this.mancha.visible = !o.swim; this.sv -= 2; if (!o.swim && !now) this.seco = 0; } this.seco += dt;
    if (this.k > .6 && !walk) { if (!this.freno) { this.freno = 1; this.sv -= 1.5; } } else if (walk) this.freno = 0;
    this.sv += (-230 * this.sq - 15 * this.sv) * dt; this.sq = Math.max(-.3, Math.min(.3, this.sq + this.sv * dt)); if (calm) this.sq = 0;
    this.k += (walk - this.k) * m(12); this.kr += (run - this.kr) * m(8); const k = this.k, kr = this.kr, antes = sin(this.fase); this.fase += dt * (o.swim ? 7 : 10.5 + 5 * kr) * Math.max(walk, k); const f = sin(this.fase), c2 = cos(this.fase); this.piso = walk && !o.swim && antes * f < 0; // toca el suelo: sirve para el sonido y el polvo
    let dg = this.ry - this.ryA; this.ryA = this.ry; if (dg > 3.14) dg -= 6.2832; if (dg < -3.14) dg += 6.2832; this.giro += (Math.max(-1, Math.min(1, dg / dt * .1)) - this.giro) * m(9);
    // destinos: cuerpo (y, x, z, giro) · cabeza (x, y, z) · brazos · patas
    const D = {by: 0, bx: 0, bz: 0, bg: 0, hx: 0, hy: 0, hz: 0, alx: 0, alz: 0, arx: 0, arz: 0, llx: 0, llz: 0, lrx: 0, lrz: 0, gx: 0, gy: 0, gz: 0}, S = {}; let shut = !calm && (t % 4.3 < .12 || t % 9.7 < .1), ry2 = 0, add = 0, rap = 14;
    const quieto = !walk && e < 0 && !sit && !o.swim && !calm;
    if (quieto) { // de vez en cuando hace algo solo
      this.to -= dt; if (this.to < 0) { this.ocio = {n: Math.random() * 5 | 0, t: 0}; this.to = 6 + Math.random() * 9; }
      D.hy = sin(t * .55) * .12; D.hx = sin(t * 1.3) * .025; D.alz = .05 + sin(t * 2) * .03; D.arz = -.05 - sin(t * 2) * .03;
      const q = this.ocio; if (q) { q.t += dt; const u = q.t, z = (a, b) => ss(a, a + .25, u) * (1 - ss(b - .25, b, u));
        if (q.n === 0) { D.hy = .55 * z(0, 1.1) - .55 * z(1.2, 2.4); if (u > 2.5) this.ocio = null; }
        else if (q.n === 1) { const w = z(0, 1.7); D.arz = -1.95 * w; D.arx = -.5 * w; D.hz = -.2 * w; S.arz = sin(u * 26) * .14 * w; if (u > 1.8) this.ocio = null; }
        else if (q.n === 2) { const w = z(0, 1.4); D.hx = -.2 * w; S.hx = sin(u * 24) * .05 * w; D.bx = .08 * w; if (u > 1.5) this.ocio = null; }
        else if (q.n === 3) { const w = z(0, 1.9); D.alz = 2.05 * w; D.arz = -2.05 * w; D.hx = -.25 * w; D.by = .04 * w; shut = shut || w > .5; if (u > 2) { this.ocio = null; this.sv -= 1; } }
        else { const w = z(0, 1.2); D.bz = sin(u * 5.2) * .08 * w; S.llx = Math.max(0, sin(u * 13)) * -.5 * w; if (u > 1.3) this.ocio = null; } }
    } else this.ocio = null;
    if (sit) { D.by = -.41; D.bx = -.05; D.llx = D.lrx = -1.42; D.llz = .2; D.lrz = -.2; D.alx = D.arx = -.55; D.alz = .1; D.arz = -.1; D.hy = sin(t * .5) * .14; D.hz = sin(t * .9) * .05; S.llz = sin(t * 3.1) * .07 * (sin(t * .4) > 0 ? 1 : 0); S.lrz = -S.llz; }
    if (o.swim) { D.by = -1.03; D.bx = .32 * k; D.hx = -.26 * k; S.by = calm ? 0 : sin(t * 2.3) * .05; S.bz = calm ? 0 : sin(t * 1.6) * .05; D.alx = D.arx = -1.25; D.alz = .5; D.arz = -.5; const w = .16 + .5 * k; S.alx = calm ? 0 : sin(k > .4 ? this.fase : t * 2.6) * w; S.arx = -S.alx; S.alz = calm ? 0 : cos(k > .4 ? this.fase : t * 2.6) * w * .5; S.arz = S.alz; }
    if (e === 0) { const T = .78, u = te % T / T, a = Math.max(0, Math.min(1, (u - .16) / .62)); if (u < .16) { S.sy = -.2 * sin(u / .16 * 1.57); D.alx = D.arx = .7; } else if (u < .78) { add = 1.05 * 4 * a * (1 - a); S.sy = .13 * (1 - 2 * a) * (a < .5 ? 1 : .3); D.alz = 1.95; D.arz = -1.95; D.llx = -.5; D.lrx = .35; } else { S.sy = -.22 * (1 - (u - .78) / .22); D.alz = .7; D.arz = -.7; } this.aire = add > .05; rap = 26; }
    if (e === 1) { const b = te * 7.2, n = Math.floor(te / 1.75) % 3, w = sin(b), y = abs(sin(b)); add = y * .1; S.sy = (y - .5) * .1; S.hz = -w * .16; S.llx = Math.max(0, w) * -.55; S.lrx = Math.max(0, -w) * -.55; S.bz = w * .11; if (n === 0) { D.alz = 1.5; D.arz = -1.5; S.alz = w * .75; S.arz = w * .75; S.bg = w * .3; } else if (n === 1) { D.alx = D.arx = -1.5; S.alx = w * .6; S.arx = -w * .6; S.bg = w * .55; } else { D.alz = 1.95; D.arz = -1.95; S.alz = cos(b) * .2; S.arz = -S.alz; ry2 = te % 1.75 / 1.75 * 6.2832; } }
    if (e === 2) { D.arz = -1.9; D.arx = -.1; S.arz = sin(te * 12.500) * .36; D.hz = .13; D.bz = .06; D.hx = -.05; S.sy = sin(te * 6.25) * .02; }
    if (e === 3) { D.gx = -1.5; D.gy = .46; D.gz = .85; D.alx = D.arx = -.35; D.alz = .35; D.arz = -.35; D.llz = .16; D.lrz = -.16; shut = shut || te > .5 || now; S.sy = sin(t * 1.7) * .03; S.hz = sin(t * .85) * .03; rap = 7; }
    if (e === 4) { D.hx = -.3; D.alx = D.arx = -.95; D.alz = -.35; D.arz = .35; S.by = abs(sin(te * 13)) * .05; S.sy = sin(te * 26) * .035; S.hz = sin(te * 13) * .05; D.bx = -.1; shut = true; }
    if (e === 5) { const w = .5 + .5 * sin(te * 17); D.alx = D.arx = -1.35; D.alz = .1; D.arz = -.1; S.alz = -.62 * (1 - w) + .1; S.arz = -S.alz; S.by = abs(sin(te * 8.500)) * .05; D.hx = -.08; rap = 22; }
    if (e === 6) { const u = Math.min(1, te / 1.15), q = u * u * (3 - 2 * u); ry2 = q * 12.5664; add = sin(u * 3.1416) * .45; D.alz = u < 1 ? 1.5 : 2; D.arz = -D.alz; S.sy = sin(u * 3.1416) * .08; if (u >= 1 && !this.fing) { this.fing = 1; this.sv -= 2.4; } if (u < 1) this.fing = 0; }
    if (e === 7) { const w = ss(.2, .6, te % 2.4) * (1 - ss(1.5, 1.9, te % 2.4)); D.alx = -1.2 - .85 * w; D.alz = -.5; D.hx = -.05 - .22 * w; D.bx = -.05 * w; shut = shut || w > .8; D.arx = -.2; rap = 9; }
    if (o.fijo) { Object.assign(D, o.fijo); rap = 1e7; shut = false; }
    if (this.look.mano && e < 0 && !o.swim) { D.alx = Math.min(D.alx, -.28); D.alz = Math.max(D.alz, .02); }
    if (this.seco < .75 && !o.swim && !calm) { const w = 1 - this.seco / .75; S.bg = sin(t * 46) * .3 * w; S.hz = (S.hz || 0) + sin(t * 46 + .7) * .22 * w; S.alz = (S.alz || 0) + .5 * w; S.arz = (S.arz || 0) - .5 * w; }
    const q = this.sa, M = m(rap), v = n => { q[n] = q[n] === undefined ? D[n] : q[n] + (D[n] - q[n]) * M; return q[n] + (S[n] || 0); };
    // paso: patas que se levantan, caderas y hombros cruzados, cabeza que compensa
    const kp = o.swim ? 0 : k, z = .72 + .28 * kr, lev = (.075 + .05 * kr) * kp, br = calm ? 0 : sin(t * 2.2) * .012 * (1 - k), sy = this.sq + (S.sy || 0) + br + (kp ? (abs(c2) - .55) * .035 * kp : 0);
    this.sa = q; r.position.set(0, v('by') + add + (.05 + .05 * kr) * abs(c2) * kp, 0); r.rotation.set(v('bx') + (.05 + .2 * kr) * kp, v('bg') + f * .07 * kp, v('bz') + c2 * .03 * kp - this.giro * .22 * k); r.scale.set(1 - sy * .55, 1 + sy, 1 - sy * .55);
    h.rotation.set(v('hx') - (.03 + .13 * kr) * kp + abs(f) * .03 * kp, v('hy') - f * .05 * kp + this.giro * .3 * k, v('hz') - c2 * .025 * kp);
    al.rotation.set(v('alx') - f * (this.look.mano ? .22 : z) * kp, 0, v('alz') + (.1 + .22 * kr) * kp); ar.rotation.set(v('arx') + f * z * kp, 0, v('arz') - (.1 + .22 * kr) * kp);
    ll.rotation.set(v('llx') + f * (1 + .15 * kr) * kp, 0, v('llz')); lr.rotation.set(v('lrx') - f * (1 + .15 * kr) * kp, 0, v('lrz')); ll.position.y = PIV[4][1] + Math.max(0, -c2) * lev; lr.position.y = PIV[5][1] + Math.max(0, c2) * lev;
    this.g.rotation.set(v('gx'), ry2, 0); this.g.position.set(0, v('gy'), v('gz'));
    this.ojo = (this.ojo ?? 1) + ((shut ? .1 : 1) - (this.ojo ?? 1)) * m(30); this.eyes.scale.y = this.ojo; this.eyes.position.y = EY[1] * (1 - this.ojo);
  }
  mira(a, k) { this.face(Math.round(a / (Math.PI / 4)) * (Math.PI / 4), k); }
  face(a, k = .18) { let d = (a - this.ry) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; this.ry += d * k; this.o.rotation.y = this.ry; }
  drop() { this.o.removeFromParent(); this.sk.dispose(); this.body.material.dispose(); this.line.material.dispose(); }
}

/* polvo, gotas y ondas */
export class Motas {
  constructor(n = 70) { this.n = n; this.P = []; this.m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({transparent: true, opacity: .85}), n); this.a = new T.InstancedMesh(new T.RingGeometry(.84, 1, 26).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0xe6fbff, transparent: true, opacity: .75, depthWrite: false}), 20); this.A = []; for (const q of [this.m, this.a]) { q.frustumCulled = false; q.count = 0; } this.C = new T.Color(); this.M = new T.Matrix4(); this.m.setColorAt(0, this.C.set('#fff')); }
  en(s) { s.add(this.m, this.a); this.P = []; this.A = []; }
  tira(x, y, z, c, n, f, up, tam) { for (let i = 0; i < n && this.P.length < this.n; i++) { const a = Math.random() * 6.28, q = f * (.4 + Math.random() * .6); this.P.push({x: x + Math.cos(a) * .1, y, z: z + Math.sin(a) * .1, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: up * (.5 + Math.random() * .6), g: up > 1.5 ? 9 : .6, t: 0, d: .35 + Math.random() * .3, s: tam * (.6 + Math.random() * .6), c}); } }
  onda(x, z, r = .8) { if (this.A.length < 20) this.A.push({x, z, r, t: 0}); }
  anda(dt) { this.P = this.P.filter(p => (p.t += dt) < p.d); this.P.forEach((p, i) => { p.vy -= p.g * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(.02, p.y + p.vy * dt); const k = p.s * Math.sin(Math.min(1, p.t / p.d * .85 + .15) * 3.1416); this.m.setMatrixAt(i, this.M.makeScale(k, k, k).setPosition(p.x, p.y, p.z)); this.m.setColorAt(i, this.C.set(p.c)); }); this.m.count = this.P.length; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
    this.A = this.A.filter(p => (p.t += dt) < 1); this.A.forEach((p, i) => { const k = .2 + p.r * (1 - (1 - p.t) ** 2); this.a.setMatrixAt(i, this.M.makeScale(k, 1, k * .9).setPosition(p.x, -.02 + p.t * .001, p.z)); }); this.a.count = this.A.length; this.a.instanceMatrix.needsUpdate = true; this.a.material.opacity = .6; }
}

/* ---------- muebles ---------- */
const FU = {
  planta: k => { k.cyl(.3, .22, .45, '#e0683c', [0, .23, 0]); k.cyl(.33, .33, .1, '#e97c50', [0, .45, 0]); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .25 + i % 3 * .28; k.sph(.3, i % 2 ? '#4fae4a' : '#6cc455', [Math.sin(a) * q * .55, .75 + (8 - i) * .06, Math.cos(a) * q * .55], [.35, 1.35, .16], [Math.cos(a) * q, a, -Math.sin(a) * q]); } },
  alfombra: k => { k.cyl(1.5, 1.5, .04, '#e0454c', [0, .02, 0], undefined, 48); k.cyl(1.15, 1.15, .05, '#ffc93c', [0, .022, 0], undefined, 48); k.cyl(.7, .7, .06, '#14a59e', [0, .024, 0], undefined, 48); },
  mesa: k => { k.cyl(.85, .85, .12, '#cf9150', [0, .78, 0], undefined, 40); for (const [x, z] of [[.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]]) k.cyl(.07, .05, .75, '#a4633a', [x, .37, z]); k.sph(.14, '#5c8f3c', [.2, .95, .1], [1, 1.1, 1]); k.cyl(.012, .012, .3, '#dfe5ea', [.25, 1.14, .1], [0, 0, -.25]); },
  lampara: k => { k.cyl(.3, .34, .08, '#5b3a86', [0, .04, 0]); k.cyl(.04, .04, 1.9, '#5b3a86', [0, 1, 0]); k.cyl(.28, .48, .55, '#ffe08a', [0, 2.1, 0]); },
  sillon: k => { k.box(2.2, .5, 1, '#14a59e', [0, .4, 0], undefined, .16); k.box(2.2, 1, .35, '#14a59e', [0, .85, -.42], undefined, .16); for (const s of [-1, 1]) { k.box(.36, .8, 1.05, '#12948e', [s * 1.1, .5, 0], undefined, .16); k.box(.88, .24, .78, '#4bcac2', [s * .45, .72, .08], undefined, .1); } },
  cama: k => { k.box(1.9, .4, 2.6, '#a4633a', [0, .3, 0], undefined, .1); k.box(1.95, 1.1, .16, '#8f5230', [0, .65, -1.3], undefined, .12); k.box(1.75, .32, 2.45, '#fff', [0, .6, 0], undefined, .14); k.box(1.82, .3, 1.6, '#2f86dc', [0, .68, .45], undefined, .14); k.box(1.1, .22, .5, '#ffe9c2', [0, .85, -.9], undefined, .11); },
  tele: k => { k.box(1.6, .5, .6, '#a4633a', [0, .25, 0]); k.box(1.4, .95, .25, '#38424f', [0, 1.02, 0], undefined, .1); k.box(1.2, .75, .04, '#8be6ff', [0, 1.02, .13], undefined, .02); k.sph(.18, '#ffe08a', [.3, 1.16, .15], [1, 1, .1]); k.sph(.5, '#8ccc55', [-.1, .76, .15], [1, .28, .04]); for (const s of [-1, 1]) k.cyl(.02, .02, .5, '#38424f', [s * .14, 1.7, 0], [0, 0, -s * .4]); },
  pileta: k => { k.cyl(1.5, 1.45, .55, '#2f86dc', [0, .28, 0], undefined, 48); k.tor(1.48, .1, '#fff', [0, .55, 0]); k.cyl(1.4, 1.4, .02, '#7fdcf5', [0, .56, 0], undefined, 48); k.tor(.28, .1, '#ffc93c', [.6, .62, .2]); }
};
const FG = {}; export const furniture = k => Object.hasOwn(FU, k) ? (FG[k] ??= kit(FU[k])).clone() : null;

/* ---------- escenarios ---------- */
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const roofT = c => tex(256, 256, g => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); const r = rnd(7); for (let y = -1; y < 9; y++) for (let x = -1; x < 5; x++) { const X = x * 64 + (y & 1) * 32, Y = y * 32; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y + 18); g.quadraticCurveTo(X + 32, Y + 52, X + 64, Y + 18); g.lineTo(X + 64, Y); g.closePath(); } for (let y = 8; y >= -1; y--) for (let x = -1; x < 5; x++) { const X = x * 64 + (y & 1) * 32, Y = y * 32; g.beginPath(); g.moveTo(X, Y - 4); g.lineTo(X, Y + 18); g.quadraticCurveTo(X + 32, Y + 50, X + 64, Y + 18); g.lineTo(X + 64, Y - 4); g.closePath(); g.fillStyle = c; g.fill(); g.fillStyle = `rgba(255,255,255,${((x & 3) * 7 + y * 5) % 4 * .045})`; g.fill(); g.strokeStyle = 'rgba(70,20,30,.45)'; g.lineWidth = 3.5; g.stroke(); } }, [1, 1]);
const stoneT = tex(512, 512, g => { g.fillStyle = '#8f7cc0'; g.fillRect(0, 0, 512, 512); const r = rnd(9), C = ['#c5b4ea', '#bba8e4', '#cfc0ef', '#b5a2de']; for (let y = 0; y < 9; y++) for (let x = -1; x < 7; x++) { g.fillStyle = C[r() * 4 | 0]; g.beginPath(); g.roundRect(x * 85.3 + (y & 1) * 42 + 3, y * 57 + 3, 79, 51, 9); g.fill(); } }, [1.5, 1]);
const plankT = (a, b) => tex(512, 512, g => { const r = rnd(4); for (let y = 0; y < 8; y++) { g.fillStyle = y % 2 ? a : b; g.fillRect(0, y * 64, 512, 64); g.fillStyle = 'rgba(80,35,15,.5)'; g.fillRect(0, y * 64, 512, 4); g.fillRect(r() * 500, y * 64, 4, 64); g.fillStyle = 'rgba(80,35,15,.13)'; for (let i = 0; i < 4; i++) g.fillRect(r() * 400, y * 64 + 12 + i * 13, 60 + r() * 90, 3); } }, [2, 1.4]);
const waterT = tex(512, 512, g => { g.fillStyle = '#4db6ea'; g.fillRect(0, 0, 512, 512); const r = rnd(12); g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = r() * 512, y = r() * 512, l = 25 + r() * 45; for (const ox of [0, -512]) { g.strokeStyle = i % 3 ? '#7fd3f6' : '#d9f6ff'; g.lineWidth = i % 3 ? 7 : 5; g.beginPath(); g.moveTo(x + ox, y); g.quadraticCurveTo(x + ox + l / 2, y - 9, x + ox + l, y); g.stroke(); } } }, [1, 1]);
const water = (geo, x, z, rx, rz) => { const t = waterT.clone(); t.repeat.set(rx, rz); t.needsUpdate = true; const m = new T.Mesh(geo, new T.MeshBasicMaterial({map: t})); m.rotation.x = -Math.PI / 2; m.position.set(x, .015, z); m.userData.flow = t; return m; };
const ground = (w, d, cx, cz, f) => { const q = 2048 / w, t = tex(2048, Math.round(2048 * d / w), g => { g.scale(q, q); g.translate(w / 2 - cx, d / 2 - cz); f(g); }); const m = new T.Mesh(new T.PlaneGeometry(w, d), toon({map: t})); m.rotation.x = -Math.PI / 2; m.position.set(cx, 0, cz); m.receiveShadow = true; return m; };
const grass = (g, x0, x1, z0, z1, s = 3) => { g.fillStyle = '#86cf4e'; g.fillRect(x0, z0, x1 - x0, z1 - z0); const r = rnd(s); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? '#93d959' : '#7ac445'; g.beginPath(); const x = x0 + r() * (x1 - x0), y = z0 + r() * (z1 - z0), a = .8 + r() * 1.8; g.ellipse(x, y, a, a * .5, r() * .6 - .3, 0, 7); g.fill(); } };
const path = (g, pts, w) => { for (const [c, k] of [['#d9a566', .16], ['#f0cb8c', 0]]) { g.strokeStyle = c; g.lineWidth = w + k * 2; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts[pts.length - 1]); g.stroke(); } };
const spots = (g, r, f, n, x0, x1, z0, z1, c) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = z0 + r() * (z1 - z0); if (f(x, y)) { g.beginPath(); g.ellipse(x, y, .07 + r() * .1, .04 + r() * .05, 0, 0, 7); g.fill(); } } };
const COPA = {}, copa = c => COPA[c] || (COPA[c] = toon({color: c}));
const tree = (s, k, x, z, q, c = 0x62b23c) => { k.cyl(.17 * q, .27 * q, 1.7 * q, '#9a6238', [x, .85 * q, z]); k.cyl(.06 * q, .1 * q, .9 * q, '#9a6238', [x + .3 * q, 1.4 * q, z + .1], [0, 0, -.7]); const o = new T.Group(); const m = new T.Mesh(GEO.copa, copa(c)); m.castShadow = m.receiveShadow = true; o.add(m, new T.Mesh(GEO.copa, INK2)); o.position.set(x, 0, z); o.scale.setScalar(q); o.rotation.y = x * 3; s.add(o); };
const bush = (s, x, z, q) => { const o = new T.Group(), m = new T.Mesh(GEO.copa, copa(0x4fa544)); m.castShadow = m.receiveShadow = true; o.add(m, new T.Mesh(GEO.copa, INK2)); o.scale.set(q, q * .6, q); o.position.set(x, -q * .75, z); s.add(o); };
const lamp = (k, x, z) => { k.cyl(.05, .07, 2.1, '#4a3a42', [x, 1.05, z]); k.box(.3, .4, .3, '#ffe9a8', [x, 2.25, z]); k.add(new T.ConeGeometry(.32, .3, 20), '#4a3a42', [x, 2.6, z]); };
const sky = s => { s.background = tex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#58bdee'); g.addColorStop(.75, '#d3f1fb'); g.addColorStop(1, '#eafaff'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  s.clouds = []; for (const [x, y, z, q] of [[-14, 8.5, -26, .95], [2, 10.5, -30, 1.1], [16, 8.2, -27, .9], [30, 9.5, -30, 1]]) { const o = new T.Group(); o.add(new T.Mesh(GEO.nube, new T.MeshToonMaterial({gradientMap: ramp, color: 0xffffff, emissive: 0x9fb8c8, emissiveIntensity: .35}))); o.position.set(x, y, z); o.scale.setScalar(q); s.add(o); s.clouds.push(o); } };
const hills = (k, L) => L.forEach(([x, z, r, h, c]) => { k.sph(1, c, [x, -.4, z], [r, h * .62, r * .5]); for (let i = 0; i < 6; i++) { const a = -.75 + i * .3, y = h * .62 * Math.sqrt(1 - a * a) * .93; k.cyl(.12, .16, .8, '#8a5a3c', [x + r * a, y, z + r * .12]); k.sph(.75 + (i % 3) * .2, i % 2 ? '#63b765' : '#56ab5c', [x + r * a, y + .95, z + r * .12], [1, 1.15, 1]); } });
const plants = (s, ok, x0, x1, z0, z1, n = 260) => { const r = rnd(21), bl = []; for (let i = 0; i < 4; i++) bl.push(new T.ConeGeometry(.028, .26 + i * .03, 5).translate(0, .13, 0).rotateX(.35).rotateY(i * 1.6)); const G = mergeGeometries(bl.map(b => b.toNonIndexed())), P = [];
  const F = new Kit(); F.cyl(.012, .012, .26, '#4b9c38', [0, .13, 0], undefined, 5); for (let i = 0; i < 6; i++) F.add(new T.SphereGeometry(.05, 8, 6), '#ffffff', [Math.cos(i * 1.047) * .065, .27, Math.sin(i * 1.047) * .065], [0, 0, 0], [1, .5, 1]); F.sph(.04, '#ffc93c', [0, .29, 0]); const fg = mergeGeometries(F.g);
  for (let i = 0; i < n * 3 && P.length < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (ok(x, z)) P.push([x, z, r(), r()]); }
  const A = P.filter(p => p[2] < .66), B = P.filter(p => p[2] >= .66), m = new T.InstancedMesh(G, toon({color: 0x57a83a}), A.length), f = new T.InstancedMesh(fg, VC, B.length), M4 = new T.Matrix4(), C = ['#ff7d92', '#ffffff', '#ffb35a', '#d9a4f7', '#ff9fc0'];
  A.forEach((p, i) => m.setMatrixAt(i, M4.makeRotationY(p[3] * 6).scale(new T.Vector3(1, 1, 1).multiplyScalar(.8 + p[3] * .6)).setPosition(p[0], 0, p[1]))); B.forEach((p, i) => { f.setMatrixAt(i, M4.makeRotationY(p[3] * 6).setPosition(p[0], 0, p[1])); f.setColorAt(i, new T.Color(C[p[3] * 5 | 0])); }); s.add(m, f); };
const prism = (w, h, d) => { const q = new T.Shape(); q.moveTo(-d / 2, 0); q.lineTo(d / 2, 0); q.lineTo(0, h); q.closePath(); return new T.ExtrudeGeometry(q, {depth: w, bevelEnabled: false}).translate(0, 0, -w / 2).rotateY(Math.PI / 2); };
const door = (k, x, z, c, fr = '#a4683a', q = 1) => { k.box(1.02 * q, 1.4 * q, .14, fr, [x, .7 * q, z]); k.cyl(.51 * q, .51 * q, .14, fr, [x, 1.38 * q, z], [Math.PI / 2, 0, 0]); k.box(.8 * q, 1.35 * q, .16, c, [x, .68 * q, z + .03]); k.cyl(.4 * q, .4 * q, .16, c, [x, 1.36 * q, z + .03], [Math.PI / 2, 0, 0]); k.sph(.055, '#ffc93c', [x + .27 * q, .75 * q, z + .14]); };
const win = (k, x, y, z, w, h) => { k.box(w + .2, h + .2, .12, '#a4683a', [x, y, z]); k.box(w, h, .14, '#aee3f5', [x, y, z + .02], undefined, .03); k.box(.06, h, .18, '#a4683a', [x, y, z + .02]); k.add(new T.PlaneGeometry(.1, h * .8), '#eefbff', [x - w * .3, y, z + .1], [0, 0, -.3]); };
const house = (s, x, z, o) => { const k = new Kit(); k.box(3.7, 2.6, 2.7, '#fbe6c0', [0, 1.3, 0], undefined, .08); k.add(prism(3.55, 1.38, 2.75), '#fbe6c0', [0, 2.5, 0]); k.box(3.8, .25, 2.8, '#e2c394', [0, .12, 0]);
  k.box(.5, 1.2, .5, '#c9b7b0', [1.15, 3.6, -.5]); k.box(.64, .2, .64, '#a4683a', [1.15, 4.2, -.5]); door(k, -.95, 1.36, o.door); win(k, .8, 1.25, 1.36, 1.3, .9); k.box(1.6, .24, .34, '#a4683a', [.8, .62, 1.52]); for (let i = 0; i < 5; i++) { k.sph(.13, '#5fb33c', [.2 + i * .3, .8, 1.52]); k.sph(.075, ['#ff5d73', '#fff', '#ffa53b'][i % 3], [.2 + i * .3, .9, 1.6]); }
  if (o.awn) for (let i = 0; i < 8; i++) { const c = i % 2 ? '#fff6ea' : '#ea5060'; k.box(.44, .07, .95, c, [-1.54 + i * .44, 2.02, 1.72], [.5, 0, 0], .03); k.cyl(.22, .22, .06, c, [-1.54 + i * .44, 1.78, 2.13], [Math.PI / 2, 0, 0]); }
  const b = k.build(); const t = roofT(o.roof); t.repeat.set(3, 1.6); const geo = new RoundedBoxGeometry(4.3, .16, 2.25, 2, .06), side = toon({map: t});
  for (const q of [-1, 1]) { const r = new T.Mesh(new T.BoxGeometry(4.3, .16, 2.25), [toon({color: o.edge}), toon({color: o.edge}), side, toon({color: o.edge}), toon({color: o.edge}), toon({color: o.edge})]); r.castShadow = r.receiveShadow = true; const l = new T.Mesh(geo, INK2); for (const m of [r, l]) { m.rotation.x = q * .7854; m.position.set(0, 3.12, q * .76); b.add(m); } if (q < 0) r.rotation.set(-.7854, 0, 0); }
  b.position.set(x, 0, z); b.rotation.y = o.ry || 0; s.add(b); return b; };
const tower = (s, x, z, flag) => { const k = new Kit(), pr = [[1.2, 0], [1.1, .5], [1.08, 2.9], [1.2, 3.6]]; k.tor(1.22, .12, '#a4683a', [0, 3.62, 0]); door(k, 0, 1.12, '#6a4a9c', '#b8afc4'); k.cyl(.37, .37, .16, '#b8afc4', [0, 2.55, 1.04], [Math.PI / 2, 0, 0]); k.cyl(.27, .27, .2, '#ffe08a', [0, 2.55, 1.06], [Math.PI / 2, 0, 0]); k.cyl(.04, .04, 1.1, '#a4683a', [0, 6.35, 0]); k.box(.85, .46, .06, flag, [.46, 6.6, 0]);
  const b = k.build(), L = new T.LatheGeometry(pr.map(p => new T.Vector2(...p)), 48), a = new T.Mesh(L, toon({map: stoneT})); const cone = []; for (let i = 0; i <= 14; i++) { const q = i / 14; cone.push(new T.Vector2(1.62 * Math.pow(1 - q, 1.25) + .001, 3.62 + q * 2.4)); } const t = roofT('#6e66cc'); t.repeat.set(5, 2.2); const R = new T.LatheGeometry(cone, 48), c = new T.Mesh(R, toon({map: t, side: T.DoubleSide})); for (const m of [a, c]) { m.castShadow = m.receiveShadow = true; b.add(m); } b.add(new T.Mesh(L, INK2), new T.Mesh(R, INK2)); b.position.set(x, 0, z); s.add(b); return b; };
const dock = (k, x, z, n, ry) => { const c = Math.cos(ry), q = Math.sin(ry); for (let i = 0; i < n; i++) k.box(.36, .1, 1.1, i % 2 ? '#c98d50' : '#bb7f45', [x + i * .42 * c, .28, z - i * .42 * q], [0, ry, 0], .04); for (const i of [0, n - 1]) for (const e of [-.5, .5]) k.cyl(.08, .08, .95, '#6b4630', [x + i * .42 * c + e * q, .2, z - i * .42 * q + e * c]); };
const room = (s, w, d, wall, floor, band) => { floor.repeat.set(2, 1.4); const f = new T.Mesh(new T.PlaneGeometry(w, d), toon({map: floor})); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f); s.background = new T.Color('#5d4f7a');
  const m = new T.MeshToonMaterial({gradientMap: ramp, map: wall}); s.wall = m; const b = new T.Mesh(new T.PlaneGeometry(w, 6), m); b.position.set(0, 3, -d / 2); b.receiveShadow = true; s.add(b); const l = new T.Mesh(new T.PlaneGeometry(d, 6), m); l.rotation.y = Math.PI / 2; l.position.set(-w / 2, 3, 0); l.receiveShadow = true; s.add(l);
  s.add(kit(k => { k.box(w, .26, .12, band, [0, .13, -d / 2 + .06]); k.box(.12, .26, d, band, [-w / 2 + .06, .13, 0]); k.box(w + .3, .35, d + .3, '#8a5a34', [.0, -.19, 0], undefined, .05); k.box(.3, 6.2, d + .3, band, [-w / 2 - .16, 2.9, 0], undefined, .05); k.box(w + .6, 6.2, .3, band, [-.15, 2.9, -d / 2 - .16], undefined, .05); })); };
const still = (geo, mat) => { const o = new T.Group(), m = new T.Mesh(geo, mat); m.castShadow = true; o.add(m, new T.Mesh(geo, INK1)); return o; };
const show = (s, k, x, y, z, q = 1, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(q); g.rotation.y = ry; s.add(g); const pon = () => { const r = MK[k](); for (const e of Array.isArray(r) ? r : [r]) if (e.cloth) g.add(still(GEO[e.cloth], e.mat)); else g.add(e.o || e); }; GEO.remera ? pon() : loadRopa().then(pon).catch(() => {}); return g; };
const bird = c => kit(k => { k.sph(.2, c, [0, .2, 0], [1, .95, 1.1]); k.add(new T.ConeGeometry(.055, .14, 12), '#f08a2c', [0, .22, .26], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) { k.sph(.03, '#170c0a', [s * .1, .28, .17]); k.sph(.13, c, [s * .17, .18, -.03], [.4, .7, 1.1]); } }, INK1);

export const BUILD = {
  tienda(s) {
    room(s, 13.5, 8.5, tex(512, 256, c => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffe1a8' : '#ffd186'; c.fillRect(i * 32, 0, 32, 256); } }), plankT('#d99a5b', '#cf8d4e'), '#a4683a');
    s.add(kit(k => { for (const y of [2.05, 3.55]) k.box(4.2, .12, .7, '#a4683a', [0, y, -3.85]); k.box(3.4, .1, .1, '#8a5a34', [-4.5, 3.1, -3.7]); for (const q of [-1, 1]) k.cyl(.06, .06, 3.1, '#8a5a34', [-4.5 + q * 1.6, 1.55, -3.7]); k.box(3.2, .9, .9, '#c98d50', [4.6, .45, -3.5]); k.box(3.4, .12, 1.05, '#a4683a', [4.6, .95, -3.5]); k.box(2.6, 1, .8, '#e0683c', [4.9, .5, 1.6]); k.box(2.8, .12, 1, '#fff0d6', [4.9, 1.05, 1.6]); k.box(.7, .45, .5, '#38424f', [4.4, 1.32, 1.6]); k.cyl(1.9, 1.9, .03, '#14a59e', [0, .015, .8], undefined, 48); k.cyl(1.55, 1.55, .04, '#4bcac2', [0, .017, .8], undefined, 48); }));
    // la salida: el mismo umbral por donde se entra
    s.add(kit(k => { k.box(2, .05, .95, '#2f8f8a', [-2, .03, 3.75], undefined, .02); k.box(1.7, .06, .68, '#4bb5ae', [-2, .03, 3.75], undefined, .02); for (const q of [-1.15, 1.15]) k.cyl(.09, .11, 2.35, '#8a5230', [-2 + q, 1.17, 4.2], undefined, 12); k.box(2.7, .62, .2, '#2f8f8a', [-2, 2.45, 4.2], undefined, .08); }));
    { const m = new T.Mesh(new T.PlaneGeometry(2.4, .44), new T.MeshBasicMaterial({map: tex(512, 94, (g, W, H) => { g.fillStyle = '#fff4e0'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a2219'; g.font = '400 72px "Lilita One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Salida', W / 2, H * .54); })})); m.position.set(-2, 2.45, 4.31); s.add(m); }
    ['rayas', 'campera', 'poncho'].forEach((k, i) => show(s, k, -5.5 + i * 1.05, 1.45, -3.65, 1)); ['paja', 'gorra', 'corona'].forEach((k, i) => show(s, k, -1.35 + i * 1.35, 3.62 - 2.1 * .9, -3.8, .9)); ['lana', 'naranja', 'flor'].forEach((k, i) => show(s, k, -1.35 + i * 1.35 - (i > 1 ? .25 : 0), 2.12 - 2.1 * .9 + (i > 1 ? .1 : .02), -3.8, .9));
    [['ddoge', 3.55], ['dmeimei', 4.6], ['ddino', 5.65]].forEach(([d, x]) => traerTraje(d).then(() => { const m = new Avatar(); m.set({disfraz: d}); m.pose(1, {calm: 1, ya: 1}); m.o.position.set(x, 1.02, -3.5); m.o.scale.setScalar(.5); m.o.rotation.y = .45; m.o.traverse(o => { o.castShadow = false; }); s.add(m.o); }));
  },
};
export const makeScene = (id, o = {}) => { const s = new T.Scene(); BUILD[id](s, o); s.add(new T.HemisphereLight(0xeaf6ff, 0xc9b28e, 1.75)); const l = new T.DirectionalLight(0xfff3dc, 2.35); l.position.set(-6, 11, 8); l.castShadow = true; l.shadow.bias = -.0006; l.shadow.normalBias = .035; s.add(l, l.target); s.sun = l; return s; };

/* ---------- pantalla y fotos ---------- */
/* puntos por píxel en automático: arranca en la nitidez real de la pantalla (en monitores comunes, con un poco de más) */
export const PASOS = (() => { const d = devicePixelRatio || 1; return movil ? [1.5, 1.75, 2, 2.3, 2.6].filter((v, i) => !i || v <= d + .15) : d < 1.5 ? [1, 1.25, 1.5] : [1.25, 1.5, 1.75, 2]; })(), auto = n => PASOS[Math.max(0, Math.min(PASOS.length - 1, n))];
/* borde de sombra parejo con 9 lecturas en vez de 17 */
{ const C = T.ShaderChunk, a = C.shadowmap_pars_fragment, i = a.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), j = a.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'); C.shadowmap_pars_fragment = a.slice(0, i) + `#if defined( SHADOWMAP_TYPE_PCF )
  vec2 sp = shadowCoord.xy * shadowMapSize, sb = floor( sp ) + .5, sf = sp - sb, st = 1. / shadowMapSize;
  vec3 wx = vec3( .5 * ( .5 - sf.x ) * ( .5 - sf.x ), .75 - sf.x * sf.x, .5 * ( .5 + sf.x ) * ( .5 + sf.x ) ), wy = vec3( .5 * ( .5 - sf.y ) * ( .5 - sf.y ), .75 - sf.y * sf.y, .5 * ( .5 + sf.y ) * ( .5 + sf.y ) );
  shadow = 0.;
  for ( int j = 0; j < 3; j ++ ) for ( int i = 0; i < 3; i ++ ) shadow += wx[ i ] * wy[ j ] * texture2DCompare( shadowMap, ( sb + vec2( float( i - 1 ), float( j - 1 ) ) ) * st, shadowCoord.z );
` + a.slice(j); }
export const View = class {
  constructor(cv) { this.r = new T.WebGLRenderer({canvas: cv, antialias: true, stencil: true, powerPreference: 'high-performance'}); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.shadowMap.autoUpdate = false; this.low = 2; this.pide = 1; this.r.debug.checkShaderErrors = location.hash === '#medir'; const d = new T.Vector3(-7, 11, 5).normalize(); { const U = new T.Vector3(-1, 0, -1); U.addScaledVector(d, -U.dot(d)).normalize(); this.luz = [new T.Vector3().crossVectors(U, d).normalize(), U, d]; } this.cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 160); this.at = new T.Vector3(); this.v = new T.Vector3(); this.ray = new T.Raycaster(); this.pl = new T.Plane(new T.Vector3(0, 1, 0), 0); }
  size(w, h) { this.w = w; this.h = h; this.r.setPixelRatio(this.nit || auto(this.low)); this.r.setSize(w, h, false); // alto visible, en pasos: el dibujo entra igual en celular y en PC
    const a = w / h, alto = this.alto = Math.max(this.in ? 12.6 : 12.4, (this.in ? 9 : 8.4) / a); Object.assign(this.cam, {left: -alto * a / 2, right: alto * a / 2, top: alto / 2, bottom: -alto / 2}); this.cam.updateProjectionMatrix(); this.cub = null; }
  lite(n) { this.low = n; this.size(this.w, this.h); }
  /* cámara isométrica: siempre desde la misma esquina, sin perspectiva */
  sigue(x, z, k, inside) { if (this.in !== inside) { this.in = inside; this.size(this.w, this.h); } this.at.lerp(this.v.set(x, inside ? 1.3 : .55, z), k); const D = 45; this.cam.position.set(this.at.x + D * .5, this.at.y + D * .5 * 1, this.at.z + D * .5); this.cam.lookAt(this.at.x, this.at.y, this.at.z); }
  /* foto isométrica del mundo entero, para el mapa */
  foto(s, w, h, k) { const c = document.createElement('canvas'); c.width = w; c.height = h; const a = new T.OrthographicCamera(-w / 2 / k, w / 2 / k, h / 2 / k, -h / 2 / k, .1, 400); a.position.set(110, 110, 110); a.lookAt(0, 0, 0); const v = s.sun.castShadow, pr = this.r.getPixelRatio(); s.sun.castShadow = false; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.r.render(s, a); c.getContext('2d').drawImage(this.r.domElement, 0, 0); s.sun.castShadow = v; this.r.setPixelRatio(pr); this.size(this.w, this.h); return c; }
  px(x, y, z) { this.v.set(x, y, z).project(this.cam); return [(this.v.x + 1) / 2 * this.w, (1 - this.v.y) / 2 * this.h, this.v.z < 1]; }
  pick(px, py) { this.ray.setFromCamera(new T.Vector2(px / this.w * 2 - 1, 1 - py / this.h * 2), this.cam); const p = new T.Vector3(); return {o: this.ray.ray.origin.clone(), ground: this.ray.ray.intersectPlane(this.pl, p) ? p : null, box: b => { const q = new T.Vector3(), B = new T.Box3(new T.Vector3(b[0], b[1], b[2]), new T.Vector3(b[3], b[4], b[5])); const h = this.ray.ray.intersectBox(B, q); return h ? q.distanceTo(this.ray.ray.origin) : 0; }}; }
  sombra() { this.pide = 1; }
  /* antes de empezar, le manda todo el mundo a la placa, de a partes: así no se traba al llegar a un lugar nuevo */
  async calienta(s, aire) { const N = 8, L = [], c = this.cam, m = c.layers.mask; let k = 0; s.traverse(o => { if (o.isLight) { L.push([o, o.layers.mask, o.frustumCulled, o.visible]); o.layers.enableAll(); } else if (o.isMesh) { L.push([o, o.layers.mask, o.frustumCulled, o.visible]); o.layers.mask = 1 << 20 + k++ % N; o.frustumCulled = false; } }); const V = []; s.traverse(o => { if (!o.visible) { V.push(o); o.visible = true; } }); this.r.setViewport(0, 0, 4, 4);
    for (let i = 0; i < N; i++) { c.layers.set(20 + i); this.r.render(s, c); if (aire) await aire(); } c.layers.mask = m; for (const [o, a, b, v] of L) { o.layers.mask = a; o.frustumCulled = b; } for (const o of V) o.visible = false; this.size(this.w, this.h); }
  /* sombras de lo que está quieto: un mapa grande que acompaña a la cámara. El siguiente se arma de a pedacitos, en varios cuadros, y recién ahí reemplaza al anterior */
  cubre() { const a = this.w / this.h * this.alto / 2, b = this.alto / 2, [R, U] = this.luz, V = this.v, e = [[1e9, -1e9], [1e9, -1e9]]; for (const y of [-.55, 6.5]) for (const u of [-a, a]) for (const v of [-b, b]) { const l = 2 * y - Math.sqrt(6) * v; V.set((l + Math.SQRT2 * u) / 2, y, (l - Math.SQRT2 * u) / 2); [R, U].forEach((q, i) => { const d = V.dot(q); e[i][0] = Math.min(e[i][0], d); e[i][1] = Math.max(e[i][1], d); }); } const M = 5, r = this.r.capabilities.maxTextureSize >= 8192 ? 4096 : 3072, W = e[0][1] - e[0][0] + 2 * M, H = e[1][1] - e[1][0] + 2 * M, q = Math.min(movil ? 72 : 84, r / W, r / H); return {W, H, M, q, w: Math.round(W * q), h: Math.round(H * q), cu: (e[0][0] + e[0][1]) / 2, cv: (e[1][0] + e[1][1]) / 2}; }
  sombrea(s, ya) {
    const c = this.cub ??= this.cubre(), [R, U, N] = this.luz, S = this.som ??= {t: [], cam: new T.OrthographicCamera(-1, 1, 1, -1, 1, 70), mat: new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, side: T.BackSide}), en: new T.Vector3(1e9, 0, 0), i: 0, n: 0}, G = 6;
    if (S.w !== c.w || S.h !== c.h) { S.t.forEach(t => t.dispose()); S.t = [0, 1].map(() => new T.WebGLRenderTarget(c.w, c.h, {minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false})); S.w = c.w; S.h = c.h; S.n = 0; ya = 1; }
    const lejos = S.en.distanceTo(this.at); if (lejos > c.M) ya = 1; if (ya) S.n = 0; if (!S.n) { if (!ya && !this.pide && lejos < 2) return; this.pide = 0; S.n = G; S.va = this.at.clone(); let k = 0; s.traverse(o => { if (o.isMesh && o.castShadow) { o.layers.mask = o.layers.mask & 1 | 1 << 10 + k++ % G; } });
      const a = Math.round((this.at.dot(R) + c.cu) * c.q) / c.q, b = Math.round((this.at.dot(U) + c.cv) * c.q) / c.q, d = Math.round(this.at.dot(N)); S.cam.position.set(0, 0, 0).addScaledVector(R, a).addScaledVector(U, b).addScaledVector(N, d + 34); S.cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(R, U, N)); Object.assign(S.cam, {left: -c.w / c.q / 2, right: c.w / c.q / 2, top: c.h / c.q / 2, bottom: -c.h / c.q / 2}); S.cam.updateProjectionMatrix(); S.cam.updateMatrixWorld(); }
    const r = this.r, fo = s.background, ac = r.autoClear, cs = s.sun.castShadow, at = S.t[1 - S.i]; s.background = null; s.overrideMaterial = S.mat; r.autoClear = false; s.sun.castShadow = false; r.setRenderTarget(at);
    do { if (S.n === G) { r.getClearColor(this.cc ??= new T.Color()); const al = r.getClearAlpha(); r.setClearColor(0xffffff, 1); r.clear(); r.setClearColor(this.cc, al); } S.n--; S.cam.layers.set(10 + S.n); r.render(s, S.cam); } while (ya && S.n);
    r.setRenderTarget(null); s.background = fo; s.overrideMaterial = null; r.autoClear = ac; s.sun.castShadow = cs;
    if (!S.n) { S.i = 1 - S.i; S.en.copy(S.va); const h = s.sun.shadow; h.map = at; h.mapSize.set(c.w, c.h); h.matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(S.cam.projectionMatrix).multiply(S.cam.matrixWorldInverse); }
  }
  draw(s) { const otra = s !== this.s; if (otra) { if (this.s && this.s.sun) this.s.sun.shadow.map = null; this.s = s; } if (s.sun && s.sun.castShadow) { s.updateMatrixWorld(); this.sombrea(s, otra || !s.sun.shadow.map); } if (s.sun) { s.sun.target.position.set(0, 0, 0); s.sun.position.copy(this.luz[2]).multiplyScalar(26); } this.r.render(s, this.cam); }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let SR, SS, SC, SA; const shots = new Map();
const studio = () => { if (SR) return; SR = new T.WebGLRenderer({antialias: true, alpha: true, stencil: true, preserveDrawingBuffer: true}); SR.setPixelRatio(1); SS = new T.Scene(); SS.add(new T.HemisphereLight(0xf2f8ff, 0xd9c2a0, 1.9)); const l = new T.DirectionalLight(0xfff3dc, 2.3); l.position.set(-3, 6, 7); SS.add(l); SC = new T.OrthographicCamera(-1.4625, 1.4625, 3.46, -.14, .1, 40); };
const grab = (w, h, s, c) => { SR.setSize(w, h, false); SR.render(s, c); const q = document.createElement('canvas'); q.width = w; q.height = h; q.getContext('2d').drawImage(SR.domElement, 0, 0); return q; };
/* foto del carpincho: 2.6 × 3.2 unidades */
export const shot = (look, back) => { const key = JSON.stringify(look) + (back ? 1 : 0); if (shots.has(key)) return shots.get(key); studio(); if (!SA) SA = new Avatar(); SA.set(look); SA.pose(1, {calm: 1, ya: 1}); SA.o.rotation.y = back ? 2.6 : .55; SS.add(SA.o); SC.position.set(0, 2.2, 12); SC.lookAt(0, 0, 0); const q = grab(494, 608, SS, SC); SA.o.removeFromParent(); if (look.disfraz && !TRAJES[look.disfraz]) return q; if (shots.size > 220) shots.clear(); shots.set(key, q); return q; };
/* figuritas para los minijuegos: el carpincho en varios cuadros de una animación */
let CS, CC; const tiras = new Map();
export const cuadros = (look, tipo) => { const key = tipo + JSON.stringify(look); if (tiras.has(key)) return tiras.get(key); studio(); const a = new Avatar(); a.set(look); CC ??= (() => { const c = new T.OrthographicCamera(-1.6, 1.6, 3.3, -.3, .1, 40); c.position.set(0, 1.5, 12); c.lookAt(0, 0, 0); return c; })(); SS.add(a.o); const Q = [], dos = (n, dt, o) => { for (let i = 0; i < n; i++) a.pose(9.3, {dt, ...o}); }, foto = () => Q.push(grab(320, 360, SS, CC));
  a.o.rotation.y = {nada: 1.2, salta: 1.25, corre: 1.15}[tipo] || (tipo === 'quieto' ? .25 : .3);
  if (tipo === 'nada') { dos(60, .03, {swim: 1, walk: 1}); a.o.rotation.z = -.1; for (let i = 0; i < 8; i++) { dos(1, 6.2832 / 56, {swim: 1, walk: 1}); foto(); } } else if (tipo === 'corre') { dos(60, .03, {walk: 1, run: 1}); for (let i = 0; i < 8; i++) { dos(1, 6.2832 / 144, {walk: 1, run: 1}); foto(); } } else if (tipo === 'salta') { dos(20, .0175, {emo: 0}); a.g.position.y = .06; a.o.scale.setScalar(.84); foto(); a.o.scale.setScalar(1); } else if (tipo === 'festeja') { dos(30, .0616, {emo: 5}); for (let i = 0; i < 6; i++) { dos(1, .0616, {emo: 5}); foto(); } } else { dos(40, .03, {}); foto(); }
  a.drop(); if (tiras.size > 60) tiras.clear(); if (!look.disfraz || TRAJES[look.disfraz]) tiras.set(key, Q); return Q; };
/* cuadros a medida: 4 × 4.2 unidades, con los pies en y = 0 */
let CM; export const filmar = (key, look, n, f) => { if (tiras.has(key)) return tiras.get(key); studio(); CM ??= (() => { const c = new T.OrthographicCamera(-2, 2, 3.7, -.5, .1, 40); c.position.set(0, 1, 12); c.lookAt(0, 0, 0); return c; })(); const Q = []; f(o => { if (!o.parent) SS.add(o); Q.push(grab(400, 420, SS, CM)); }); if (tiras.size > 60) tiras.clear(); if (!look.disfraz || TRAJES[look.disfraz]) tiras.set(key, Q); return Q; };
export const shotFurn = (k, hace = furniture, giro = 0) => { const key = (hace === furniture ? 'm' : 'p') + k; if (shots.has(key)) return shots.get(key); studio(); const o = hace(k); if (!o) return null; if (giro) o.rotation.y = giro; SS.add(o); const c = new T.OrthographicCamera(-1.9, 1.9, 1.63, -1.63, .1, 40); c.position.set(3, 5.4, 9); c.lookAt(0, 0, 0); { const q = new T.Box3().setFromObject(o), a = [], v = new T.Vector3(); c.updateMatrixWorld(); for (const x of [q.min.x, q.max.x]) for (const y of [q.min.y, q.max.y]) for (const z of [q.min.z, q.max.z]) { v.set(x, y, z).applyMatrix4(c.matrixWorldInverse); a.push([v.x, v.y]); } const X = a.map(e => e[0]), Y = a.map(e => e[1]), mx = (Math.min(...X) + Math.max(...X)) / 2, my = (Math.min(...Y) + Math.max(...Y)) / 2, h = Math.max(hace === furniture ? 1 : .3, (Math.max(...Y) - Math.min(...Y)) / 2, (Math.max(...X) - Math.min(...X)) / 2 / 1.1667) * (hace === furniture ? 1.02 : 1.12); Object.assign(c, {left: mx - h * 1.1667, right: mx + h * 1.1667, top: my + h, bottom: my - h}); c.updateProjectionMatrix(); } const q = grab(420, 360, SS, c); o.removeFromParent(); shots.set(key, q); return q; };
export {punta, extru, unpack, piel, conBrillo, INKF, MK, FU as MUE, flower, cloth, T, Kit, kit, GEO, toon, VC, INK2, INK1, rnd, waterT, lamp, dock, house, tower, bird, prism};
