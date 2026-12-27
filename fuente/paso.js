// Choques y caminos. Un obstáculo es un círculo [x, z, radio] o una caja [x, z, medio ancho, medio fondo].
const R = .3, cercaDe = (s, x, z) => s.cerca ? s.cerca(x, z) : s.ob;
/* empuja hacia afuera de lo que toque; así, al chocar en diagonal, resbala por el borde en vez de trabarse */
export const resolver = (s, x, z, r = R) => {
  const b = s.b, L = cercaDe(s, x, z);
  for (let n = 0; n < 4; n++) { let toco = false;
    for (const o of L) {
      if (o.length === 3) { let dx = x - o[0], dz = z - o[1], d = Math.hypot(dx, dz); const m = o[2] + r; if (d >= m - 1e-4) continue; if (d < 1e-3) { dx = 0; dz = 1; d = 1; } x = o[0] + dx / d * m; z = o[1] + dz / d * m; toco = true; }
      else { const dx = x - o[0], dz = z - o[1], cx = Math.max(-o[2], Math.min(o[2], dx)), cz = Math.max(-o[3], Math.min(o[3], dz)), ex = dx - cx, ez = dz - cz, d = Math.hypot(ex, ez);
        if (d >= r - 1e-4) continue; if (d > 1e-4) { x = o[0] + cx + ex / d * r; z = o[1] + cz + ez / d * r; } else if (o[2] - Math.abs(dx) < o[3] - Math.abs(dz)) x = o[0] + (dx < 0 ? -1 : 1) * (o[2] + r); else z = o[1] + (dz < 0 ? -1 : 1) * (o[3] + r); toco = true; }
    }
    x = Math.max(b[0], Math.min(b[1], x)); z = Math.max(b[2], Math.min(b[3], z)); if (!toco) break; }
  return [x, z];
};
export const libre = (s, x, z, r = R) => { const b = s.b; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return false; for (const o of cercaDe(s, x, z)) if (o.length === 3 ? Math.hypot(x - o[0], z - o[1]) < o[2] + r - .01 : Math.hypot(Math.max(0, Math.abs(x - o[0]) - o[2]), Math.max(0, Math.abs(z - o[1]) - o[3])) < r - .01) return false; return true; };
const recta = (s, a, b, c, d) => { const n = Math.ceil(Math.hypot(c - a, d - b) / .22); for (let i = 1; i <= n; i++) if (!libre(s, a + (c - a) * i / n, b + (d - b) * i / n)) return false; return true; };
/* camino que rodea los obstáculos; devuelve los puntos por donde pasar */
const Q = .5, grilla = s => s.gr ??= (() => { const b = s.b, w = Math.floor((b[1] - b[0]) / Q) + 1, h = Math.floor((b[3] - b[2]) / Q) + 1, m = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) m[j * w + i] = libre(s, b[0] + i * Q, b[2] + j * Q) ? 1 : 0; return { w, h, m }; })();
export const ruta = (s, x0, z0, x1, z1) => {
  [x1, z1] = resolver(s, x1, z1); if (recta(s, x0, z0, x1, z1)) return [[x1, z1]];
  const { w, h, m } = grilla(s), b = s.b, X = i => b[0] + i % w * Q, Z = i => b[2] + Math.floor(i / w) * Q;
  const cerca = (x, z) => { let k = -1, kd = 1e9; const ci = Math.round((x - b[0]) / Q), cj = Math.round((z - b[2]) / Q); for (let r = 0; r < 5 && k < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = ci + i, c = cj + j; if (a < 0 || c < 0 || a >= w || c >= h || !m[c * w + a]) continue; const d = Math.hypot(b[0] + a * Q - x, b[2] + c * Q - z); if (d < kd) { kd = d; k = c * w + a; } } return k; };
  const A = cerca(x0, z0), B = cerca(x1, z1); if (A < 0 || B < 0) return [[x1, z1]];
  const g = new Float32Array(w * h).fill(1e9), de = new Int32Array(w * h).fill(-1), ya = new Uint8Array(w * h), H = i => Math.hypot(X(i) - X(B), Z(i) - Z(B)), P = [[H(A), A]]; g[A] = 0;
  const sube = v => { P.push(v); let i = P.length - 1; while (i) { const p = i - 1 >> 1; if (P[p][0] <= P[i][0]) break; [P[p], P[i]] = [P[i], P[p]]; i = p; } }, baja = () => { const t = P[0], u = P.pop(); if (P.length) { P[0] = u; let i = 0; for (; ;) { let k = i, l = 2 * i + 1; if (l < P.length && P[l][0] < P[k][0]) k = l; if (l + 1 < P.length && P[l + 1][0] < P[k][0]) k = l + 1; if (k === i) break; [P[k], P[i]] = [P[i], P[k]]; i = k; } } return t; };
  let mejor = A; while (P.length) { const [, c] = baja(); if (ya[c]) continue; ya[c] = 1; if (H(c) < H(mejor)) mejor = c; if (c === B) break; const ci = c % w, cj = Math.floor(c / w); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = ci + i, d = cj + j, k = d * w + a; if ((!i && !j) || a < 0 || d < 0 || a >= w || d >= h || !m[k] || ya[k]) continue; if (i && j && (!m[cj * w + a] || !m[d * w + ci])) continue; const q = g[c] + Math.hypot(i, j) * Q; if (q < g[k]) { g[k] = q; de[k] = c; sube([q + H(k), k]); } } }
  const L = []; for (let c = mejor; c >= 0; c = de[c]) L.push([X(c), Z(c)]); L.reverse(); if (mejor === B) L.push([x1, z1]);
  const S = []; let px = x0, pz = z0, i = 0; while (i < L.length) { let k = i; for (let j = L.length - 1; j > i; j--) if (recta(s, px, pz, ...L[j])) { k = j; break; } S.push(L[k]); [px, pz] = L[k]; i = k + 1; } return S;
};
