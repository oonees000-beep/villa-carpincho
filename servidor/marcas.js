// Los mejores tiempos del parkour. El reloj lo lleva también el servidor, mirando por dónde pasa cada uno: así no se puede mandar un tiempo inventado.
import { redis, guardado } from './casas.js';
import { fichas, codigo } from './amigos.js';
import { todas, partidas } from './cuentas.js';
const K = 'villa:parkour', M = new Map(); let top = null, tt = 0;
const cerca = (o, x, z, r) => Math.hypot(o[0] - x, o[1] - z) < r;
/* salida, banderita y torre: los mismos lugares que en fuente/parkour.js */
export const mirar = j => { const o = j.p.o; if (!o || j.p.s !== 'mundo') { j.mk = null; return false; } const y = o[2] || 0, n = Date.now();
  if (y > .1 && y < .5 && cerca(o, 37.9, 2.4, 1.7)) { j.mk = { t: n, p: 0 }; return false; } const m = j.mk; if (!m) return false;
  if (!m.p && y > 2 && cerca(o, 49.2, 1.7, 1.7)) m.p = 1; if (m.p && !m.f && y > 4.8 && cerca(o, 40.6, -7.2, 1.9)) { m.f = n - m.t; return true; } return false; };
/* el tiempo que dice el juego vale si coincide con lo que vio el servidor (la conexión puede demorar un poco) */
export const cerrar = async j => { const m = j.mk; if (!m || !m.f || !m.dice || !j.p.f) return null; j.mk = null; const d = m.dice * 1000; if (d < 4000 || d < m.f - 2000 || d > m.f + 3000) return null; const c = Math.round(m.dice * 100), f = j.p.f;
  await anotar(f, c); const antes = JSON.stringify(top); tt = 0; await mejores(); return antes !== JSON.stringify(top); };
const anotar = async (f, c) => { if (guardado) await redis('ZADD', K, 'LT', String(c), f); else if (!(M.get(f) <= c)) M.set(f, c); };
/* los tiempos de antes de la tabla (29/12/2026) quedaron en la partida de cada uno. Los de las cuentas de Google se leen una sola vez; los demás los manda el juego al entrar, uno por persona y solo durante unos días */
const FIN = Date.UTC(2027, 0, 5, 12), sano = m => Number.isFinite(m) && m >= 5 && m < 3600, P0 = new Set(); let vieja = null;
const unaVez = async c => { if (guardado) return await redis('HSETNX', K + ':pasados', c, '1') === 1; return !P0.has(c) && !!P0.add(c); };
const cuentasViejas = async () => { if (!await unaVez('cuentas')) return; try { const Q = (await todas()).map(q => q[0]); for (let i = 0; i < Q.length; i += 40) for (const [, , d] of await partidas(Q.slice(i, i + 40))) { let o = null; try { o = JSON.parse(d); } catch { } const m = o?.S?.pk?.m; if (sano(m) && typeof o.k === 'string') await anotar(codigo(o.k), Math.round(m * 100)); } } catch (e) { if (guardado) await redis('HDEL', K + ':pasados', 'cuentas'); throw e; } };
export const traido = async (f, m) => { if (!f || !sano(m) || Date.now() > FIN || !await unaVez(f)) return false; await anotar(f, Math.round(m * 100)); tt = 0; return true; };
export const mejores = async () => { await (vieja ??= cuentasViejas().catch(e => { vieja = null; console.error('marcas', e.message); })); if (top && Date.now() - tt < 15000) return top; let L = []; if (guardado) { const a = await redis('ZRANGE', K, '0', '19', 'WITHSCORES'); for (let i = 0; i < a.length; i += 2) L.push([a[i], Number(a[i + 1])]); } else L = [...M].sort((a, b) => a[1] - b[1]).slice(0, 20);
  const P = await fichas(L.map(l => l[0])); top = L.map(([f, c], i) => P[i] && [f, P[i].n || [0, 0, 1], P[i].l || {}, c]).filter(Boolean); tt = Date.now(); return top; };
export const mio = async f => { if (!f) return null; const c = guardado ? await redis('ZSCORE', K, f) : M.get(f); if (c == null) return null; const r = guardado ? await redis('ZRANK', K, f) : [...M].sort((a, b) => a[1] - b[1]).findIndex(q => q[0] === f); return [Number(r) + 1, Number(c)]; };
export const borrar = async f => { tt = 0; if (guardado) await redis('ZREM', K, f); else M.delete(f); };
export const fresca = () => { tt = 0; };
