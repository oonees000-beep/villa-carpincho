// Menos trabajo para el celular, con el mismo dibujo: nada de esto cambia un solo píxel.
import * as T from 'three';
/* La cámara mira siempre desde la misma esquina: la cara de atrás de una casa o un cerco no se ve nunca. Se le manda a la placa solo la que puede verse.
   Si algo gira, vuelve solo a su modelo completo; las sombras, las fotos y el mapa usan siempre el completo */
const MIRA = new T.Vector3(1, 1, 1).normalize(), LIM = matchMedia('(pointer:coarse)').matches ? 7000 : 16000, CANTO = 4e-6;
const ejes = (m, d) => { const e = m.elements; for (let i = 0; i < 9; i++) if (Math.abs(d[i] - e[i + (i / 3 | 0)]) > 1e-6) return false; return true; };
const recorta = (g, mw, tinta, th) => {
  const M = new T.Matrix3().setFromMatrix4(mw); if (Math.abs(M.determinant()) < 1e-9) return null; const d = MIRA.clone().applyMatrix3(M.invert()).normalize(), {x: X, y: Y, z: Z} = d, P = g.attributes.position, N = g.attributes.normal, I = g.index.array, n = P.count, pa = P.array, na = N.array;
  if (P.isInterleavedBufferAttribute || N.isInterleavedBufferAttribute || P.itemSize !== 3) return null; let q = pa; const ni = N.itemSize; if (tinta) { q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = na[i * ni], b = na[i * ni + 1], c = na[i * ni + 2], l = th / (Math.hypot(a, b, c) || 1); q[i * 3] = pa[i * 3] + a * l; q[i * 3 + 1] = pa[i * 3 + 1] + b * l; q[i * 3 + 2] = pa[i * 3 + 2] + c * l; } }
  const R = new I.constructor(I.length); let k = 0; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = q[b] - q[a], uy = q[b + 1] - q[a + 1], uz = q[b + 2] - q[a + 2], vx = q[c] - q[a], vy = q[c + 1] - q[a + 1], vz = q[c + 2] - q[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); const w = nx * X + ny * Y + nz * Z; /* las que están casi de canto, o son una astilla, se quedan por las dudas: la placa redondea */ if ((tinta ? w > 0 : w < 0) && Math.abs(w) > .02 * l && w * w > CANTO * Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2)) continue; R[k++] = I[i]; R[k++] = I[i + 1]; R[k++] = I[i + 2]; }
  if (k > I.length * .94) return null; const s = new T.BufferGeometry(); for (const a in g.attributes) s.setAttribute(a, g.attributes[a]); s.setIndex(new T.BufferAttribute(R.slice(0, k), 1)); if (!g.boundingSphere) g.computeBoundingSphere(); s.boundingSphere = g.boundingSphere; if (!g.boundingBox) g.computeBoundingBox(); s.boundingBox = g.boundingBox; g.addEventListener('dispose', () => s.dispose()); return s;
};
export class DeFrente {
  constructor(s) { this.s = s; this.E = new WeakMap(); this.L = []; }
  /* anota lo que hay; se repite cada tanto porque el mundo cambia */
  junta() { const L = this.L = []; this.s.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry.index || !(o.layers.mask & 1)) return; const m = o.material; if (Array.isArray(m) || m.userData.linea === undefined || o.geometry.index.count < 60) return; let e = this.E.get(o); if (!e) this.E.set(o, e = {o, g: null, r: null, d: new Float32Array(9), t: 0, no: 0, m}); if (e.no < 3) { let c = o; while (c.parent && c.parent !== this.s) c = c.parent; e.c = c; L.push(e); } }); }
  /* antes de dibujar: pone la versión de frente en lo que está quieto. Cada modelo se recorta una vez, de a poco */
  pone(c, n) { let hoy = 0; const P = this.P ??= []; P.length = 0; for (const e of this.L) { if (e.c._cu !== n) continue; const o = e.o, g = o.geometry; if (e.g !== g || e.m !== o.material) { e.g = g; e.m = o.material; e.r = undefined; e.t = 0; }
      if (!ejes(o.matrixWorld, e.d)) { const E = o.matrixWorld.elements; for (let i = 0; i < 9; i++) e.d[i] = E[i + (i / 3 | 0)]; if (e.r) { e.no++; e.r.dispose(); } e.r = undefined; e.t = 0; continue; }
      if (e.r === undefined) { if (++e.t < 12 || hoy > LIM || e.no > 2 || !c(o)) continue; hoy += g.index.count / 3; const m = o.material; e.r = recorta(g, o.matrixWorld, m.side === T.BackSide, m.userData.linea); }
      if (e.r) { if (e.r.index.count) o.geometry = e.r; else o.layers.disable(0); P.push(e); } } }
  saca() { for (const e of this.P) { e.o.geometry = e.g; if (!e.r.index.count) e.o.layers.enable(0); } }
}
/* Lo que está quieto y fuera de la pantalla ni se recorre: de cada cosa del mundo se guarda el rectángulo que ocupa. Si algo empieza a moverse, pasa a la lista de lo que se mira siempre */
const firma = (o, S) => { const p = o.position, q = o.quaternion, e = o.scale; S.push(p.x, p.y, p.z, q._x, q._y, q._z, q._w, e.x, e.y, e.z, o.children.length); for (const c of o.children) firma(c, S); return S; };
const igual = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
const E = new T.Sphere(), sirve = o => { let ok = true; o.traverse(q => { if (q.isLight || q.isBone || q.isSkinnedMesh || q.isSprite || q.isPoints || q.isLine || (q.isMesh && !q.frustumCulled) || (q.isInstancedMesh && q.layers.mask & 1)) ok = false; }); return ok; };
/* cómo se ve: materiales, colores y dibujos. Si cambia sin moverse de lugar, sigue quieto pero hay que volver a pintarlo */
const cara = (o, S) => { S.push(o.visible ? 1 : 0); if (o.isMesh) { S.push(o.geometry.id, o.geometry.attributes.position?.version || 0, o.layers.mask & 1); const M = o.material; if (Array.isArray(M)) for (const m of M) tono(m, S); else tono(M, S); } for (const c of o.children) cara(c, S); return S; }, tono = (m, S) => { const c = m.color, t = m.map; S.push(m.id, c ? c.r + c.g * 7 + c.b * 53 : 0, m.opacity, m.emissiveIntensity || 0, t ? t.id : 0, t ? t.version : 0); };
export class Cerca {
  constructor(s, avisa) { this.s = s; this.avisa = avisa; this.V = []; this.F = []; this.i = 0; this.S = []; }
  /* algo quieto se movió: se dibuja siempre. Si después se queda en su lugar un buen rato, vuelve con lo quieto */
  solto(c) { if (c._fijo.ok) this.avisa(c._fijo, 3); c._fijo = null; c._mv = (c._mv || 0) + 1; c._es = 3; }
  junta(p) { this.F.length = 0; for (const c of this.s.children) { let f = c._fijo; if (f === null) { if (c._mv && c._mv < 7 && --c._es <= 0) c._fijo = undefined; continue; } if (f === undefined) { c._fijo = sirve(c) ? {S: firma(c, []), ok: 0} : null; continue; }
      if (!f.ok) { this.S.length = 0; if (!igual(firma(c, this.S), f.S)) { this.solto(c); continue; } if (!sirve(c)) { c._fijo = null; continue; } let a = 1e9, b = -1e9, d = 1e9, e = -1e9; c.updateMatrixWorld(); c.traverse(o => { if (!o.isMesh || !(o.layers.mask & 1)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); E.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); const u = E.center.dot(p.D), v = E.center.dot(p.U), r = E.radius + .4; a = Math.min(a, u - r); b = Math.max(b, u + r); d = Math.min(d, v - r); e = Math.max(e, v + r); }); Object.assign(f, {a, b, d, e, ok: 1, nuevo: 1, C: cara(c, []), cc: 0}); }
      this.F.push(c); } }
  mira(c) { const f = c._fijo; this.S.length = 0; if (!igual(firma(c, this.S), f.S)) { this.solto(c); return; } this.S.length = 0; if (!igual(cara(c, this.S), f.C)) { const era = f.C[0], v = f.viva; f.C = this.S.slice(); f.viva = ++f.cc > 12 && !c.userData.suelo ? 1 : undefined; this.avisa(f, c.userData.suelo && v !== 2 ? 2 : 3); } }
  /* devuelve lo que puede verse en este cuadro, y de paso vuelve a revisar una parte de lo quieto */
  elige(p, n) { const V = this.V, F = this.F, x0 = p.x - p.A, x1 = p.x + p.A, y0 = p.y - p.B, y1 = p.y + p.B; V.length = 0; for (let k = Math.ceil(F.length / 10); k-- > 0;) { const c = F[this.i++ % F.length]; if (c._fijo) this.mira(c); }
    for (let i = F.length; i-- > 0;) { const c = F[i]; if (c.parent !== this.s) { F.splice(i, 1); if (c._fijo) { this.avisa(c._fijo, 3); c._fijo = undefined; } } }
    let i = n; for (const c of this.s.children) { const f = c._fijo; if (f && f.ok) { if (f.b < x0 || f.a > x1 || f.e < y0 || f.d > y1) continue; const q = c.position, r = c.quaternion, S = f.S; if (++i % 3 === 0 || q.x !== S[0] || q.y !== S[1] || q.z !== S[2] || r._y !== S[4] || c.visible != f.C[0]) this.mira(c); } c._cu = n; c.updateMatrixWorld(); V.push(c); } return V; }
}
