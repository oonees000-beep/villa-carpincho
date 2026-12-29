// Los mejores tiempos del parkour. El reloj lo lleva también el servidor, mirando por dónde pasa cada uno: así no se puede mandar un tiempo inventado.
import { redis, guardado } from './casas.js';
import { fichas } from './amigos.js';
const K = 'villa:parkour', M = new Map(); let top = null, tt = 0;
const cerca = (o, x, z, r) => Math.hypot(o[0] - x, o[1] - z) < r;
/* salida, banderita y torre: los mismos lugares que en fuente/parkour.js */
export const mirar = j => { const o = j.p.o; if (!o || j.p.s !== 'mundo') { j.mk = null; return false; } const y = o[2] || 0, n = Date.now();
  if (y > .1 && y < .5 && cerca(o, 37.9, 2.4, 1.7)) { j.mk = { t: n, p: 0 }; return false; } const m = j.mk; if (!m) return false;
  if (!m.p && y > 2 && cerca(o, 49.2, 1.7, 1.7)) m.p = 1; if (m.p && !m.f && y > 4.8 && cerca(o, 40.6, -7.2, 1.9)) { m.f = n - m.t; return true; } return false; };
/* el tiempo que dice el juego vale si coincide con lo que vio el servidor (la conexión puede demorar un poco) */
export const cerrar = async j => { const m = j.mk; if (!m || !m.f || !m.dice || !j.p.f) return null; j.mk = null; const d = m.dice * 1000; if (d < 4000 || d < m.f - 2000 || d > m.f + 3000) return null; const c = Math.round(m.dice * 100), f = j.p.f;
  if (guardado) await redis('ZADD', K, 'LT', String(c), f); else if (!(M.get(f) <= c)) M.set(f, c); const antes = JSON.stringify(top); tt = 0; await mejores(); return antes !== JSON.stringify(top); };
export const mejores = async () => { if (top && Date.now() - tt < 15000) return top; let L = []; if (guardado) { const a = await redis('ZRANGE', K, '0', '19', 'WITHSCORES'); for (let i = 0; i < a.length; i += 2) L.push([a[i], Number(a[i + 1])]); } else L = [...M].sort((a, b) => a[1] - b[1]).slice(0, 20);
  const P = await fichas(L.map(l => l[0])); top = L.map(([f, c], i) => [f, P[i]?.n || [0, 0, 1], P[i]?.l || {}, c]); tt = Date.now(); return top; };
export const mio = async f => { if (!f) return null; const c = guardado ? await redis('ZSCORE', K, f) : M.get(f); if (c == null) return null; const r = guardado ? await redis('ZRANK', K, f) : [...M].sort((a, b) => a[1] - b[1]).findIndex(q => q[0] === f); return [Number(r) + 1, Number(c)]; };
export const borrar = async f => { tt = 0; if (guardado) await redis('ZREM', K, f); else M.delete(f); };
