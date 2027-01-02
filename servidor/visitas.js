// Me gusta, libro de visitas y la casa más votada de la semana. Todo va por el código público del dueño, así que sigue a la casa si se muda.
import { redis, guardado } from './casas.js';
import { filtrar } from './filtro.js';
/* las semanas empiezan el lunes a la medianoche de Buenos Aires */
export const semana = (t = Date.now()) => Math.floor(((t - 108e5) / 864e5 - 4) / 7);
const Z = s => 'villa:top:' + s, V = (s, f) => `villa:gusta:${s}:${f}`, T = 'villa:gustas', L = f => 'villa:libro:' + f, VIDA = 86400 * 35, CABEN = 30;
const M = { set: new Map(), z: new Map(), t: new Map(), l: new Map() }, de = (m, k, f) => m.get(k) || m.set(k, f()).get(k);
/* un voto por persona, por casa y por semana. Devuelve si cambió algo */
export const gustar = async (f, quien, si) => { const s = semana();
  if (!guardado) { const S = de(M.set, V(s, f), () => new Set()), ya = S.has(quien); if (ya === !!si) return false; si ? S.add(quien) : S.delete(quien); const z = de(M.z, s, () => new Map()), d = si ? 1 : -1; z.set(f, (z.get(f) || 0) + d); M.t.set(f, (M.t.get(f) || 0) + d); return true; }
  const n = await redis(si ? 'SADD' : 'SREM', V(s, f), quien); if (!n) return false; const d = si ? 1 : -1; await Promise.all([redis('ZINCRBY', Z(s), d, f), redis('HINCRBY', T, f, d), redis('EXPIRE', V(s, f), VIDA), redis('EXPIRE', Z(s), VIDA)]); return true; };
export const gustos = async (f, quien) => { const s = semana(); if (!guardado) return { g: M.t.get(f) || 0, s: M.z.get(s)?.get(f) || 0, yo: M.set.get(V(s, f))?.has(quien) ? 1 : 0 }; const [g, z, yo] = await Promise.all([redis('HGET', T, f), redis('ZSCORE', Z(s), f), quien ? redis('SISMEMBER', V(s, f), quien) : 0]); return { g: Math.max(0, +g || 0), s: Math.max(0, +z || 0), yo: yo ? 1 : 0 }; };
const ranking = async (s, n) => { if (!guardado) return [...(M.z.get(s) || new Map())].filter(q => q[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n); const a = await redis('ZREVRANGE', Z(s), 0, n - 1, 'WITHSCORES'), o = []; for (let i = 0; i < a.length; i += 2) if (+a[i + 1] > 0) o.push([a[i], +a[i + 1]]); return o; };
let memo = null; export const top = async () => { if (memo && Date.now() - memo.t < 15000) return memo; const s = semana(); return memo = { t: Date.now(), L: await ranking(s, 20), A: await ranking(s - 1, 20) }; }; export const fresca = () => { memo = null; };
/* el libro: [id, código, nombre, texto, cuándo], lo más nuevo primero */
const leer = async f => { if (!guardado) return M.l.get(f) || []; try { return JSON.parse(await redis('GET', L(f)) || '[]'); } catch { return []; } };
const guardar = async (f, l) => { if (guardado) await redis('SET', L(f), JSON.stringify(l)); else M.l.set(f, l); };
const colas = new Map(), turno = (f, h) => { const r = (colas.get(f) || Promise.resolve()).catch(() => { }).then(h); colas.set(f, r); r.catch(() => { }).finally(() => { if (colas.get(f) === r) colas.delete(f); }); return r; };
export const libro = leer;
export const firmar = (f, quien, n, texto) => turno(f, async () => { const x = typeof texto === 'string' ? filtrar(texto.slice(0, 90)) : ''; if (!x || x.length < 2) return 'mal'; const l = await leer(f), ya = l.findIndex(q => q[1] === quien && Date.now() - q[4] < 72e5); if (ya >= 0) return 'ya'; l.unshift([Math.random().toString(36).slice(2, 9), quien, n, x, Date.now()]); await guardar(f, l.slice(0, CABEN)); return 'listo'; });
export const borrar = (f, quien, id) => turno(f, async () => { const l = await leer(f), q = l.find(x => x[0] === id); if (!q || quien !== f && q[1] !== quien) return false; await guardar(f, l.filter(x => x !== q)); return q; });
export const olvidar = async f => { if (!guardado) { M.l.delete(f); M.t.delete(f); for (const z of M.z.values()) z.delete(f); return; } const s = semana(); await Promise.all([redis('DEL', L(f)), redis('HDEL', T, f), redis('ZREM', Z(s), f), redis('ZREM', Z(s - 1), f)]); };
