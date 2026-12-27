// Mundo 3D con acabado de dibujo animado
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

let M, GEO = {};
const INK = 0x3a2219;
const ramp = new T.DataTexture(new Uint8Array([120,120,120,255, 178,178,178,255, 255,255,255,255, 255,255,255,255]), 4, 1);
ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
const toon = (o = {}) => new T.MeshToonMaterial({gradientMap: ramp, ...o});
const inkMat = (th = .02, o = {}) => {
  const m = new T.MeshBasicMaterial({color: INK, side: T.BackSide, ...o});
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${th.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'ink' + th; return m;
};
const VC = toon({vertexColors: true}), INK2 = inkMat(.022), INK1 = inkMat(.013);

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
export const load = async () => { const r = await fetch('carpincho.json'); if (!r.ok) throw Error('carpincho.json'); M = await r.json(); for (const k of ['cuerpo', 'remera', 'campera', 'poncho', 'copa', 'nube']) GEO[k] = unpack(M[k]); };
export const tex = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };

/* arma muchas piezas de un color en una sola malla */
class Kit {
  constructor() { this.g = []; }
  add(geo, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3), q = new T.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.clearGroups(); this.g.push(g); return this;
  }
  box(w, h, d, c, p, r, q = .06) { return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(q, w / 2.05, h / 2.05, d / 2.05)), c, p, r); }
  cyl(a, b, h, c, p, r, n = 28) { return this.add(new T.CylinderGeometry(a, b, h, n), c, p, r); }
  sph(r, c, p, s, e) { return this.add(new T.SphereGeometry(r, 24, 16), c, p, e, s); }
  tor(R, r, c, p, e = [Math.PI / 2, 0, 0], s) { return this.add(new T.TorusGeometry(R, r, 12, 40), c, p, e, s); }
  tube(pts, r, c) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * 3, r, 8), c); }
  build(ink = INK2) { const g = mergeGeometries(this.g), o = new T.Group(), m = new T.Mesh(g, VC); m.castShadow = m.receiveShadow = true; o.add(m); if (ink) o.add(new T.Mesh(g, ink)); return o; }
}
const kit = (f, ink) => { const k = new Kit(); f(k); return k.build(ink); };

/* ---------- ropa y accesorios (en coordenadas del carpincho parado) ---------- */
const stripes = tex(16, 256, (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f7fd0'; for (let i = 0; i < 6; i++) c.fillRect(0, 10 + i * 43, w, 21); });
const ponchoT = tex(16, 256, (c, w, h) => { c.fillStyle = '#c9405f'; c.fillRect(0, 0, w, h); [['#ffc93c', 118, 14], ['#fff4e0', 138, 7], ['#14a3a0', 152, 16], ['#ffc93c', 174, 6]].forEach(([f, y, k]) => { c.fillStyle = f; c.fillRect(0, y, w, k); }); });
const flower = (k, p, r, c, s = 1) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.sph(.055 * s, c, [p[0] + Math.cos(a) * .072 * s, p[1] + Math.sin(a) * .072 * s, p[2]], [1, 1, .6]); } k.sph(.045 * s, '#ffc93c', [p[0], p[1], p[2] + .03 * s]); };
const scarf = c => kit(k => { for (let i = 0; i < 1; i++) k.tor(.435, .085, c, [0, 1.45, .045], undefined, [1, 1, 1.25]); k.add(new T.CapsuleGeometry(.075, .2, 6, 14), c, [.27, 1.25, .47], [-.28, 0, .24], [1.15, 1, .75]); }, INK1);
const EY = [.315, 1.97, .345];
const MK = {
  paja: () => kit(k => { k.add(new T.SphereGeometry(.72, 40, 12), '#f3c95f', [0, 2.17, 0], [0, 0, 0], [1, .07, .95]); k.add(new T.SphereGeometry(.4, 32, 16, 0, 6.2832, 0, 1.57), '#f8d778', [0, 2.17, 0], [0, 0, 0], [1, .95, 1]); k.tor(.385, .045, '#e0454c', [0, 2.235, 0], undefined, [1, 1, 1.3]); }, INK1),
  gorra: () => kit(k => { k.add(new T.SphereGeometry(.45, 32, 16, 0, 6.2832, 0, 1.57), '#e8485f', [0, 2.06, -.02], [0, 0, 0], [1, .82, 1]); k.add(new T.SphereGeometry(.36, 28, 12), '#c2344b', [0, 2.09, .42], [.12, 0, 0], [1, .09, .95]); k.sph(.045, '#fff', [0, 2.43, -.02]); }, INK1),
  lana: () => kit(k => { k.add(new T.SphereGeometry(.47, 32, 16, 0, 6.2832, 0, 1.57), '#2f86dc', [0, 2.07, 0], [0, 0, 0], [1, .95, 1]); k.tor(.44, .085, '#fff6ea', [0, 2.09, 0], undefined, [1, 1, 1.3]); k.sph(.14, '#fff6ea', [0, 2.57, 0]); }, INK1),
  flor: () => kit(k => flower(k, [.25, 2.17, .2], 0, '#f0435e', 1.7), INK1),
  naranja: () => kit(k => { k.sph(.19, '#ff9422', [0, 2.34, .02], [1, .93, 1]); k.sph(.1, '#4fae3a', [.09, 2.54, .02], [1, .25, .5], [0, 0, .4]); }, INK1),
  corona: () => kit(k => { k.cyl(.36, .33, .2, '#ffc62e', [0, 2.25, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .52; k.add(new T.ConeGeometry(.12, .28, 14), '#ffc62e', [Math.sin(a) * .29, 2.42, Math.cos(a) * .29]); k.sph(.045, i % 2 ? '#ff5d73' : '#3fa9e0', [Math.sin(a + .52) * .36, 2.25, Math.cos(a + .52) * .36]); } }, INK1),
  sol: () => kit(k => { for (const s of [-1, 1]) k.add(new T.SphereGeometry(.15, 24, 14), '#22304a', [s * .335, 1.965, .37], [0, s * .55, 0], [1.05, .85, .35]); k.tube([[-.24, 2.0, .45], [0, 2.035, .56], [.24, 2.0, .45]], .024, '#22304a'); for (const s of [-1, 1]) k.sph(.028, '#fff', [s * .335 + .05, 2.02, .425]); }, INK1),
  redondos: () => kit(k => { for (const s of [-1, 1]) k.tor(.13, .024, '#d8483f', [s * .345, 1.965, .39], [0, s * .6, 0]); k.tube([[-.24, 1.99, .46], [0, 2.03, .56], [.24, 1.99, .46]], .02, '#d8483f'); }, null),
  pteal: () => scarf('#14a59e'), projo: () => scarf('#e23f4f'), pamar: () => scarf('#ffc22e'),
  mono: () => kit(k => { for (const s of [-1, 1]) k.add(new T.ConeGeometry(.13, .24, 20), '#e23f4f', [s * .13, 1.38, .5], [-.1, 0, s * Math.PI / 2], [1, 1, .6]); k.sph(.07, '#b92f46', [0, 1.38, .52]); k.tor(.42, .03, '#e23f4f', [0, 1.45, .04]); }, INK1),
  flores: () => kit(k => { for (let i = 0; i < 14; i++) { const a = i * .4488; flower(k, [Math.sin(a) * .46, 1.44 - .06 * Math.cos(a), .04 + Math.cos(a) * .47], 0, ['#ff5d73', '#fff', '#ffa53b', '#c88af0'][i % 4], .95); } }, INK1),
  rayas: () => cloth('remera', {map: stripes}), poncho: () => cloth('poncho', {map: ponchoT}), campera: () => cloth('campera', {color: 0x4f9a48}),
  salva: () => kit(k => { k.tor(.56, .15, '#fffaf2', [0, .95, .02], undefined, [1, 1, 1.05]); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; k.add(new T.TorusGeometry(.56, .163, 12, 8, .42), '#ff4f68', [0, .95, .02], [Math.PI / 2, 0, a - .21]); } }, INK1),
  mate: () => kit(k => { k.sph(.12, '#5c8f3c', [.66, .76, .27], [1, 1.1, 1]); k.cyl(.085, .085, .03, '#c7e07c', [.66, .88, .27]); k.cyl(.013, .013, .3, '#cfd6dc', [.7, 1.0, .3], [.15, 0, -.25]); }, INK1),
  globo: () => kit(k => { k.tube([[.66, .75, .26], [.8, 1.4, .2], [.86, 2.1, .1]], .011, '#7a5a4a'); k.sph(.33, '#ff5068', [.88, 2.5, .08], [1, 1.2, 1]); k.add(new T.ConeGeometry(.06, .1, 12), '#ff5068', [.87, 2.08, .1]); }, INK1),
  pelota: () => kit(k => { k.sph(.24, '#fff', [.70, .72, .33]); for (const [x, y, z] of [[0, 0, 1], [.85, .3, .4], [-.6, .6, .5], [.2, .95, .1], [0, -.7, .7]]) { const l = Math.hypot(x, y, z); k.sph(.075, '#2b2b3a', [.7 + x / l * .19, .72 + y / l * .19, .33 + z / l * .19]); } }, INK1),
  paraguas: () => kit(k => { k.cyl(.025, .025, 2.2, '#8a5a34', [.68, 1.6, .26]); for (let i = 0; i < 8; i++) k.add(new T.SphereGeometry(.85, 8, 10, i * .7854, .7854, 0, 1.15), i % 2 ? '#ff5d73' : '#ffd04a', [.68, 2.1, .26], [0, 0, 0], [1, .72, 1]); k.sph(.05, '#8a5a34', [.68, 2.74, .26]); }, null)
};
const cloth = (g, o) => ({cloth: g, mat: toon(o)});
const SLOT_BONE = {cabeza: 1, cara: 1, cuello: 0, cuerpo: 0, mano: 2};
const PIV = [[0, 0, 0], [0, 1.45, 0], [.40, 1.23, .02], [-.40, 1.23, .02], [.22, .58, 0], [-.22, .58, 0]];
const FACE = () => kit(k => { const n = M.nariz; for (const s of [-1, 1]) { k.sph(.036, '#1b0f0c', [s * n[0], n[1], n[2] - .008], [1, 1.35, .5]); } k.tube(M.boca, .0125, '#1b0f0c'); k.tube(M.linea, .0125, '#1b0f0c'); }, null);
const EYES = () => kit(k => { for (const s of [-1, 1]) { k.sph(.097, '#170c0a', [s * EY[0], EY[1], EY[2]], [.9, 1.15, .95]); } }, null);
const GLINT = (() => { let g; return () => { if (!g) { const L = []; for (const s of [-1, 1]) { L.push(new T.SphereGeometry(.03, 12, 8).translate(s * EY[0] + .012, EY[1] + .035, EY[2] + .078), new T.SphereGeometry(.014, 10, 6).translate(s * EY[0] - .024, EY[1] - .035, EY[2] + .085)); } g = mergeGeometries(L); } return new T.Mesh(g, new T.MeshBasicMaterial({color: 0xffffff})); }; })();
let ref = 0;
export class Avatar {
  constructor(tint) {
    this.o = new T.Group(); this.g = new T.Group(); this.o.add(this.g); this.look = {}; this.at = {}; this.p = 0; this.sitK = 0; this.ry = 0;
    const B = PIV.map(() => new T.Bone()); B.slice(1).forEach((b, i) => { b.position.set(...PIV[i + 1]); B[0].add(b); }); this.B = B; this.g.add(B[0]); this.g.updateMatrixWorld(true); this.sk = new T.Skeleton(B);
    const id = ref = ref % 250 + 1, m = toon({vertexColors: true, stencilWrite: true, stencilRef: id, stencilZPass: T.ReplaceStencilOp}); if (tint) m.color.set(tint);
    this.body = this.skin(GEO.cuerpo, m); this.body.castShadow = this.body.receiveShadow = true;
    this.line = this.skin(GEO.cuerpo, inkMat(.026, {stencilWrite: true, stencilRef: id, stencilFunc: T.NotEqualStencilFunc})); this.line.renderOrder = 5;
    this.eyes = new T.Group(); this.eyes.add(EYES(), GLINT()); this.hang(1, FACE()); this.hang(1, this.eyes);
    this.eyes.position.y = 0;
  }
  skin(geo, mat) { const s = new T.SkinnedMesh(geo, mat); s.bind(this.sk, new T.Matrix4()); s.frustumCulled = false; this.g.add(s); return s; }
  hang(b, o) { const w = new T.Group(); w.position.set(-PIV[b][0], -PIV[b][1], -PIV[b][2]); w.add(o); this.B[b].add(w); return w; }
  set(look) {
    for (const s in SLOT_BONE) { const k = look[s] || null; if (this.look[s] === k) continue; this.look[s] = k; (this.at[s] || []).forEach(o => o.removeFromParent()); this.at[s] = [];
      if (!k) continue; const r = MK[k](); if (r.cloth) { const a = this.skin(GEO[r.cloth], r.mat); a.castShadow = a.receiveShadow = true; this.at[s] = [a, this.skin(GEO[r.cloth], INK1)]; } else this.at[s] = [this.hang(SLOT_BONE[s], r)]; }
  }
  pose(t, o = {}) {
    const [r, h, al, ar, ll, lr] = this.B, w = o.walk ? 1 : 0, calm = o.calm; this.p += (w - this.p) * .25; const k = this.p, f = Math.sin(t * 10), e = o.emo;
    const sit = o.sit && !o.walk && e == null ? 1 : 0; this.sitK += (sit - this.sitK) * .2; const S = this.sitK;
    const br = calm ? 0 : Math.sin(t * 2.2) * .012; r.position.set(0, -.40 * S + Math.abs(Math.cos(t * 10)) * .06 * k, 0); r.rotation.set(-.06 * S, 0, f * .045 * k); r.scale.set(1 - br * .5, 1 + br, 1 - br * .5);
    h.rotation.set(.03 * Math.sin(t * 1.7) * (1 - k), calm ? 0 : Math.sin(t * .6) * .08 * (1 - k), -f * .05 * k); al.rotation.set(-f * .6 * k - .45 * S, 0, 0); ar.rotation.set(f * .6 * k - .45 * S, 0, 0);
    if (this.look.mano) al.rotation.x *= .35;
    ll.rotation.set(f * .7 * k - 1.38 * S, 0, .16 * S); lr.rotation.set(-f * .7 * k - 1.38 * S, 0, -.16 * S);
    this.g.rotation.set(0, 0, 0); this.g.position.set(0, 0, 0); let shut = !calm && t % 4.3 < .13;
    if (e === 0) { const j = Math.abs(Math.sin(t * 5.5)); r.position.y = j * .75; al.rotation.z = 1.9 * j; ar.rotation.z = -1.9 * j; ll.rotation.x = -.35 * j; lr.rotation.x = .35 * j; }
    if (e === 1) { const d = Math.sin(t * 7); r.rotation.y = d * .5; r.rotation.z = d * .1; r.position.y = Math.abs(d) * .1; al.rotation.z = 1.5 + d * .6; ar.rotation.z = -1.5 + d * .6; h.rotation.z = -d * .15; ll.rotation.x = d * .3; lr.rotation.x = -d * .3; }
    if (e === 2) { ar.rotation.z = -2.3 + Math.sin(t * 11) * .3; h.rotation.z = .1; }
    if (e === 3) { this.g.rotation.x = -Math.PI / 2 * .96; this.g.position.set(0, .5, .9); shut = true; r.scale.y = 1 + Math.sin(t * 1.6) * .025; }
    if (o.swim) { r.position.y = -1.02 + (calm ? 0 : Math.sin(t * 2.4) * .05); al.rotation.x = -1.2 + f * .5 * k; ar.rotation.x = -1.2 - f * .5 * k; }
    this.eyes.scale.y = shut ? .12 : 1; this.eyes.position.y = shut ? EY[1] * .88 : 0;
  }
  face(a, k = .18) { let d = (a - this.ry) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; this.ry += d * k; this.o.rotation.y = this.ry; }
  drop() { this.o.removeFromParent(); this.sk.dispose(); this.body.material.dispose(); this.line.material.dispose(); }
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
export const furniture = k => kit(FU[k]);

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
  b.position.set(x, 0, z); b.rotation.y = o.ry || 0; s.add(b); };
const tower = (s, x, z, flag) => { const k = new Kit(), pr = [[1.2, 0], [1.1, .5], [1.08, 2.9], [1.2, 3.6]]; k.tor(1.22, .12, '#a4683a', [0, 3.62, 0]); door(k, 0, 1.12, '#6a4a9c', '#b8afc4'); k.cyl(.37, .37, .16, '#b8afc4', [0, 2.55, 1.04], [Math.PI / 2, 0, 0]); k.cyl(.27, .27, .2, '#ffe08a', [0, 2.55, 1.06], [Math.PI / 2, 0, 0]); k.cyl(.04, .04, 1.1, '#a4683a', [0, 6.35, 0]); k.box(.85, .46, .06, flag, [.46, 6.6, 0]);
  const b = k.build(), L = new T.LatheGeometry(pr.map(p => new T.Vector2(...p)), 48), a = new T.Mesh(L, toon({map: stoneT})); const cone = []; for (let i = 0; i <= 14; i++) { const q = i / 14; cone.push(new T.Vector2(1.62 * Math.pow(1 - q, 1.25) + .001, 3.62 + q * 2.4)); } const t = roofT('#6e66cc'); t.repeat.set(5, 2.2); const R = new T.LatheGeometry(cone, 48), c = new T.Mesh(R, toon({map: t, side: T.DoubleSide})); for (const m of [a, c]) { m.castShadow = m.receiveShadow = true; b.add(m); } b.add(new T.Mesh(L, INK2), new T.Mesh(R, INK2)); b.position.set(x, 0, z); s.add(b); };
const dock = (k, x, z, n, ry) => { const c = Math.cos(ry), q = Math.sin(ry); for (let i = 0; i < n; i++) k.box(.36, .1, 1.1, i % 2 ? '#c98d50' : '#bb7f45', [x + i * .42 * c, .28, z - i * .42 * q], [0, ry, 0], .04); for (const i of [0, n - 1]) for (const e of [-.5, .5]) k.cyl(.08, .08, .95, '#6b4630', [x + i * .42 * c + e * q, .2, z - i * .42 * q + e * c]); };
const room = (s, w, d, wall, floor, band) => { floor.repeat.set(2, 1.4 * (d + 9) / d); const f = new T.Mesh(new T.PlaneGeometry(w, d + 9), toon({map: floor})); f.rotation.x = -Math.PI / 2; f.position.z = 4.5; f.receiveShadow = true; s.add(f); s.background = new T.Color('#4b3f63');
  const m = new T.MeshToonMaterial({gradientMap: ramp, map: wall}); s.wall = m; const b = new T.Mesh(new T.PlaneGeometry(w, 6), m); b.position.set(0, 3, -d / 2); b.receiveShadow = true; s.add(b); for (const q of [-1, 1]) { const l = new T.Mesh(new T.PlaneGeometry(d + 9, 6), m); l.rotation.y = -q * Math.PI / 2; l.position.set(q * w / 2, 3, 4.5); s.add(l); } s.add(kit(k => { k.box(w, .26, .12, band, [0, .13, -d / 2 + .06]); for (const q of [-1, 1]) k.box(.12, .26, d + 9, band, [q * (w / 2 - .06), .13, 4.5]); })); };
const still = (geo, mat) => { const o = new T.Group(), m = new T.Mesh(geo, mat); m.castShadow = true; o.add(m, new T.Mesh(geo, INK1)); return o; };
const show = (s, k, x, y, z, q = 1, ry = 0) => { const r = MK[k](), o = r.cloth ? still(GEO[r.cloth], r.mat) : r; o.position.set(x, y, z); o.scale.setScalar(q); o.rotation.y = ry; s.add(o); return o; };
export const bird = c => kit(k => { k.sph(.2, c, [0, .2, 0], [1, .95, 1.1]); k.add(new T.ConeGeometry(.055, .14, 12), '#f08a2c', [0, .22, .26], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) { k.sph(.03, '#170c0a', [s * .1, .28, .17]); k.sph(.13, c, [s * .17, .18, -.03], [.4, .7, 1.1]); } }, INK1);

const pond = (x, z, k = 1) => Math.hypot((x - 3.5) / 2.75, (z - 2.1) / 1.75) < k;
export const BUILD = {
  plaza(s, o) {
    sky(s); const k = new Kit(); hills(k, [[-20, -18, 13, 5, '#7cc98a'], [-4, -20, 14, 4.2, '#8ad394'], [14, -19, 15, 5.4, '#79c688'], [32, -18, 14, 4.6, '#8ad394'], [-34, -16, 14, 4, '#8ad394']]);
    const P = [[[-1.2, 11], [.8, 6], [-1.6, 3.2], [-4.4, .6], [-4.5, -1.6]], [[-10.2, -1.5], [-9.5, .8], [-4, .4], [2, -.9], [6, -.6], [14, .6]], [[3.3, -2.6], [3.3, -1.6], [3, -.8]]];
    s.add(ground(64, 34, 0, 0, g => { grass(g, -32, 32, -17, 17); path(g, P[0], 1.5); path(g, P[1], 1.35); path(g, P[2], 1.2); g.fillStyle = '#d9a566'; g.beginPath(); g.ellipse(3.5, 2.1, 3.25, 2.22, 0, 0, 7); g.fill(); g.fillStyle = '#f0cb8c'; g.beginPath(); g.ellipse(3.5, 2.1, 3.12, 2.1, 0, 0, 7); g.fill(); g.fillStyle = '#f0cb8c'; g.fillRect(11.2, -17, 21, 34); g.fillStyle = '#d9a566'; g.fillRect(11.05, -17, .16, 34); }));
    const w = water(new T.CircleGeometry(1, 56), 3.5, 2.1, 1.1, .8); w.scale.set(2.75, 1.75, 1); s.add(w); const rv = water(new T.PlaneGeometry(20, 34), 23, 0, 4, 7); s.add(rv); s.flow = [w, rv];
    house(s, -3.6, -3.4, {door: '#2f8f8a', roof: '#e2583f', edge: '#b8432f', awn: 1}); house(s, -10.4, -3.6, {door: '#c8574a', roof: '#f0932e', edge: '#c46f1c'}); tower(s, 3.3, -4.4, o.flag || '#ffc62e');
    for (const [x, z, q, c] of [[-7, -4.6, 1.05], [.1, -5.2, 1.02, 0x55a63a], [6.7, -4.6, 1.15], [9.6, -5.6, 1.25, 0x55a63a], [-13.6, -4.4, 1.2, 0x55a63a], [-15, 1.5, 1], [8.8, 5.6, .85], [-9.2, 5.6, .8, 0x55a63a], [-18, -6, 1.3], [-20, 3, 1.2]]) tree(s, k, x, z, q, c); bush(s, -1.2, -4, .5); bush(s, 5.4, -3.9, .45); bush(s, -12.6, 4.6, .6);
    lamp(k, -1.35, -1.5); lamp(k, 7.4, 3.6); lamp(k, -6.6, 2.7); dock(k, .55, 2.6, 4, 0); k.cyl(.08, .09, 1.5, '#8a5a34', [10.2, .75, -1.1]); k.box(1.5, .5, .1, '#c98d50', [10.35, 1.35, -1.02], [0, 0, .04]); s.add(k.build());
    plants(s, (x, z) => !pond(x, z, 1.3) && Math.abs(z) < 9 && ![[-3.6, -3.4, 2.6], [-10.4, -3.6, 2.6], [3.3, -4.4, 1.6], [-4.4, -.6, 1.4], [-3, 2, 1.5], [-1.2, 3.8, 1.5], [0, 6, 1.6], [-.9, 8, 1.5], [-10, -1, 1.5]].some(q => Math.hypot(x - q[0], z - q[1]) < q[2]) && !(z > -2 && z < 1.5), -16, 10.8, -6.5, 8.5);
  },
  rio(s) {
    sky(s); const k = new Kit(); hills(k, [[-18, -24, 13, 5, '#7cc98a'], [0, -26, 15, 4.4, '#8ad394'], [18, -25, 14, 5.6, '#79c688'], [36, -24, 14, 4.6, '#8ad394'], [-36, -24, 14, 4.6, '#8ad394']]);
    s.add(ground(70, 50, 0, -6, g => { grass(g, -35, 35, -31, 19, 5); g.fillStyle = '#d9a566'; g.fillRect(-35, -14.2, 70, 24); g.fillStyle = '#f3d294'; g.fillRect(-35, -14, 70, 23.500); const r = rnd(8); spots(g, r, () => 1, 260, -16, 16, -2, 8, '#dfb673'); }));
    const w = water(new T.PlaneGeometry(70, 11), 0, -7.8, 12, 2.4); s.add(w); s.flow = [w]; const foam = new T.Mesh(new T.PlaneGeometry(70, .16), new T.MeshBasicMaterial({color: 0xf4fdff})); foam.rotation.x = -Math.PI / 2; foam.position.set(0, .02, -2.3); s.add(foam);
    dock(k, -5.6, -1.4, 9, Math.PI / 2); k.tor(.34, .13, '#fff', [-4.6, .75, -.9], [0, .5, 0]); k.cyl(.07, .07, 1, '#6b4630', [-4.6, .4, -1.05]); tree(s, k, .2, -.9, 1.15); const r = rnd(6); for (let i = 0; i < 15; i++) { const a = r() * 6.28, y = r(), R = .95 + .35 * Math.sin(y * 3); k.sph(.15, '#ff9422', [.2 + Math.sin(a) * R * 1.05, 1.95 + y * 1.5, -.9 + Math.abs(Math.cos(a)) * R + .12]); }
    for (const [x, z] of [[1.6, .4], [-1, .2], [1.1, 1]]) k.sph(.14, '#ff9422', [x, .13, z]); k.cyl(.36, .36, 2.6, '#9a6238', [5.8, .36, -.6], [0, 0, Math.PI / 2]); for (const q of [-1, 1]) { k.cyl(.28, .28, .04, '#e9b878', [5.8 + q * 1.3, .36, -.6], [0, 0, Math.PI / 2]); }
    s.birds = ['#ffc93c', '#6fc0ff', '#ff8f9d'].map((c, i) => { const b = bird(c); b.position.set(5.1 + i * .7, .7, -.6); s.add(b); return b; });
    for (const x of [-9.4, -8.6, 9, 9.8, 2.6]) for (let i = 0; i < 4; i++) { const X = x + i * .2, h = 1.3 + i % 3 * .3; k.cyl(.02, .03, h, '#4f8f38', [X, h / 2, -2.5 - i % 2 * .3], [0, 0, (i - 1.500) * .06], 8); if (i % 2) k.cyl(.065, .065, .35, '#8a5a34', [X, h, -2.5 - i % 2 * .3]); }
    k.sph(.3, '#a9a3b4', [-2.6, .1, -1.6], [1.4, .8, 1]); k.sph(.22, '#c1bccb', [-2.1, .08, -1.4]); k.sph(.4, '#a9a3b4', [8.2, .15, -1.7], [1.3, .8, 1]); tree(s, k, -12, 1, 1.2, 0x55a63a); tree(s, k, 12.5, .5, 1.3); s.add(k.build());
  },
  tienda(s) {
    room(s, 13.5, 8.5, tex(512, 256, c => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffe1a8' : '#ffd186'; c.fillRect(i * 32, 0, 32, 256); } }), plankT('#d99a5b', '#cf8d4e'), '#a4683a');
    s.add(kit(k => { for (const y of [2.05, 3.55]) k.box(4.2, .12, .7, '#a4683a', [0, y, -3.85]); k.box(3.4, .1, .1, '#8a5a34', [-4.5, 3.1, -3.7]); for (const q of [-1, 1]) k.cyl(.06, .06, 3.1, '#8a5a34', [-4.5 + q * 1.6, 1.55, -3.7]); k.box(3.2, .9, .9, '#c98d50', [4.6, .45, -3.5]); k.box(3.4, .12, 1.05, '#a4683a', [4.6, .95, -3.5]); k.box(2.6, 1, .8, '#e0683c', [4.9, .5, 1.6]); k.box(2.8, .12, 1, '#fff0d6', [4.9, 1.05, 1.6]); k.box(.7, .45, .5, '#38424f', [4.4, 1.32, 1.6]); k.cyl(1.9, 1.9, .03, '#14a59e', [0, .015, .8], undefined, 48); k.cyl(1.55, 1.55, .04, '#4bcac2', [0, .017, .8], undefined, 48); }));
    ['rayas', 'campera', 'poncho'].forEach((k, i) => show(s, k, -5.5 + i * 1.05, 1.45, -3.65, 1)); ['paja', 'gorra', 'corona'].forEach((k, i) => show(s, k, -1.35 + i * 1.35, 3.62 - 2.1 * .9, -3.8, .9)); ['lana', 'naranja', 'flor'].forEach((k, i) => show(s, k, -1.35 + i * 1.35 - (i > 1 ? .25 : 0), 2.12 - 2.1 * .9 + (i > 1 ? .1 : .02), -3.8, .9));
    show(s, 'sol', 3.9, 1.3 - 1.96 * 1.2, -3.85, 1.2); show(s, 'redondos', 5.1, 1.3 - 1.96 * 1.2, -3.85, 1.2); show(s, 'pelota', 4.6 - .7, .5, -3.9); show(s, 'globo', 5.1, .3, -4.0); show(s, 'mono', 4.5, 1.2 - 1.38, -3.65);
  },
  club(s, o) {
    room(s, 14.5, 8.5, tex(512, 512, g => { g.fillStyle = '#7f6bb4'; g.fillRect(0, 0, 512, 512); const r = rnd(9), C = ['#b3a0de', '#a996d8', '#bcaae4']; for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { g.fillStyle = C[r() * 3 | 0]; g.beginPath(); g.roundRect(x * 102.4 + (y & 1) * 51 + 3, y * 64 + 3, 96, 58, 9); g.fill(); } }), plankT('#8f6a9c', '#855f93'), '#5b3a86'); s.wall.map.wrapS = T.RepeatWrapping; s.wall.map.repeat.set(1.6, 1);
    o.flags.forEach((t, i) => { const g = new T.Shape(); g.moveTo(-.85, 1.5); g.lineTo(.85, 1.5); g.lineTo(.85, -1); g.lineTo(0, -1.7); g.lineTo(-.85, -1); g.closePath(); const q = new T.ShapeGeometry(g), u = q.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (q.attributes.position.getX(j) + .85) / 1.7, (q.attributes.position.getY(j) + 1.7) / 3.2); const b = new T.Mesh(q, toon({map: t})); b.position.set(-5.1 + i * 3.4, 3.1, -4.12); s.add(b); });
    s.add(kit(k => { for (let i = 0; i < 4; i++) { k.cyl(.07, .07, 2.1, '#ffc93c', [-5.1 + i * 3.4, 4.65, -4.05], [0, 0, Math.PI / 2]); } k.box(3.2, .03, 7.5, '#c9405f', [0, .015, .3]); k.box(2.8, .04, 7.5, '#dd5574', [0, .016, .3]); k.cyl(1.3, 1.3, .16, '#cf9150', [0, 1.0, -2.2], undefined, 48); k.cyl(.25, .5, .95, '#a4683a', [0, .47, -2.2]); k.box(.7, .03, .5, '#fff6ea', [-.3, 1.1, -2.1], [0, .3, 0]); k.cyl(.12, .1, .25, '#ffc62e', [.5, 1.22, -2.3]); for (const q of [-1, 1]) { k.box(1.5, .5, .5, '#a4683a', [q * 4.6, .3, -2.9]); lamp(k, q * 6.4, -3.3); } }));
  },
  casa(s, o) {
    room(s, 13, 8, tex(8, 8, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 8); }), plankT('#d99a5b', '#cf8d4e'), '#fff6ea'); s.wall.color.set(o.wall);
    s.add(kit(k => { k.box(3.1, 2.2, .14, '#a4683a', [0, 3.1, -3.95]); k.box(2.8, 1.9, .16, '#a7e3f7', [0, 3.1, -3.93], undefined, .02); k.sph(1, '#8ccc55', [-.3, 2.35, -3.86], [1.05, .42, .02]); k.sph(.25, '#ffe08a', [.85, 3.65, -3.86], [1, 1, .06]); k.box(.09, 1.9, .2, '#a4683a', [0, 3.1, -3.9]); k.box(2.8, .09, .2, '#a4683a', [0, 3.1, -3.9]); }));
  }
};
export const makeScene = (id, o = {}) => { const s = new T.Scene(); BUILD[id](s, o); s.add(new T.HemisphereLight(0xeaf6ff, 0xc9b28e, 1.75)); const l = new T.DirectionalLight(0xfff3dc, 2.35); l.position.set(-6, 11, 8); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, {left: -13, right: 13, top: 12, bottom: -9, near: 1, far: 42}); l.shadow.bias = -.0006; l.shadow.normalBias = .035; s.add(l, l.target); s.sun = l; return s; };

/* ---------- pantalla y fotos ---------- */
export const View = class {
  constructor(cv) { this.r = new T.WebGLRenderer({canvas: cv, antialias: true, stencil: true, powerPreference: 'high-performance'}); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap; this.cam = new T.PerspectiveCamera(34, 1, .5, 120); this.at = new T.Vector3(); this.v = new T.Vector3(); this.ray = new T.Raycaster(); this.pl = new T.Plane(new T.Vector3(0, 1, 0), 0); }
  size(w, h) { this.w = w; this.h = h; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.low ? (this.low > 1 ? 1 : 1.25) : 1.75)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  lite(n) { this.low = n; if (n > 1) { this.r.shadowMap.enabled = false; this.r.shadowMap.needsUpdate = true; } this.size(this.w, this.h); }
  follow(x, z, b, k, inside) { const tg = Math.tan(17 * Math.PI / 180), d = clamp(3.3 / (tg * this.cam.aspect), inside ? 13 : 15, 21), hw = d * tg * this.cam.aspect, m = Math.max(0, b[1] - hw * .9), n = Math.min(0, b[0] + hw * .9); const X = m > n ? clamp(x, n, m) : 0, Z = clamp(z, b[2] + 1, b[3] - .5); this.at.lerp(this.v.set(X, 1.35, Z), k); this.cam.position.set(this.at.x, this.at.y + d * .40, this.at.z + d * .90); this.cam.lookAt(this.at.x, this.at.y + d * .025, this.at.z); }
  px(x, y, z) { this.v.set(x, y, z).project(this.cam); return [(this.v.x + 1) / 2 * this.w, (1 - this.v.y) / 2 * this.h, this.v.z < 1]; }
  pick(px, py) { this.ray.setFromCamera(new T.Vector2(px / this.w * 2 - 1, 1 - py / this.h * 2), this.cam); const p = new T.Vector3(); return {ground: this.ray.ray.intersectPlane(this.pl, p) ? p : null, box: b => { const q = new T.Vector3(), B = new T.Box3(new T.Vector3(b[0], b[1], b[2]), new T.Vector3(b[3], b[4], b[5])); const h = this.ray.ray.intersectBox(B, q); return h ? q.distanceTo(this.cam.position) : 0; }}; }
  draw(s) { if (s.sun) { s.sun.target.position.set(this.at.x, 0, this.at.z - 1); s.sun.position.set(this.at.x - 6, 11, this.at.z + 7); } this.r.render(s, this.cam); }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let SR, SS, SC, SA; const shots = new Map();
const studio = () => { if (SR) return; SR = new T.WebGLRenderer({antialias: true, alpha: true, stencil: true, preserveDrawingBuffer: true}); SR.setPixelRatio(1); SS = new T.Scene(); SS.add(new T.HemisphereLight(0xf2f8ff, 0xd9c2a0, 1.9)); const l = new T.DirectionalLight(0xfff3dc, 2.3); l.position.set(-3, 6, 7); SS.add(l); SC = new T.OrthographicCamera(-1.3, 1.3, 3.08, -.12, .1, 40); };
const grab = (w, h, s, c) => { SR.setSize(w, h, false); SR.render(s, c); const q = document.createElement('canvas'); q.width = w; q.height = h; q.getContext('2d').drawImage(SR.domElement, 0, 0); return q; };
/* foto del carpincho: 2.6 × 3.2 unidades */
export const shot = (look, back) => { const key = JSON.stringify(look) + (back ? 1 : 0); if (shots.has(key)) return shots.get(key); studio(); if (!SA) SA = new Avatar(); SA.set(look); SA.sitK = SA.p = 0; SA.pose(1, {calm: 1}); SA.o.rotation.y = back ? .0 : .3; SS.add(SA.o); SC.position.set(0, 2.2, 12); SC.lookAt(0, 0, 0); SC.position.y += 0; const q = grab(494, 608, SS, SC); SA.o.removeFromParent(); if (shots.size > 80) shots.clear(); shots.set(key, q); return q; };
export const shotFurn = k => { const key = 'm' + k; if (shots.has(key)) return shots.get(key); studio(); const o = furniture(k); SS.add(o); const c = new T.OrthographicCamera(-1.9, 1.9, 1.63, -1.63, .1, 40); c.position.set(3, 5.4, 9); c.lookAt(0, k === 'lampara' ? 1.15 : .7, 0); const q = grab(420, 360, SS, c); o.removeFromParent(); shots.set(key, q); return q; };
export const shotScene = (s, x = 0) => { studio(); const c = new T.PerspectiveCamera(34, 1.17, .5, 120); c.position.set(x, 6.2, 13.5); c.lookAt(x, 1.5, -.8); return grab(420, 360, s, c); };
export {T};
