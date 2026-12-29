// Amigos: pedidos, lista y ficha pública (nombre, ropa y casa). En Redis si está conectado; si no, en memoria.
import { createHash } from 'node:crypto';
import { redis, guardado } from './casas.js';
const ABC = '23456789abcdefghjkmnpqrstuvwxyz', P = 'villa:perfil', K = f => 'villa:am:' + f, MAX = 100;
export const esCodigo = f => typeof f === 'string' && /^[2-9a-hjkmnp-z]{8}$/.test(f);
/* código público del jugador: sale de su llave, pero la llave no se puede sacar de él */
export const codigo = llave => [...createHash('sha256').update('amigo:' + llave).digest().subarray(0, 8)].map(b => ABC[b % ABC.length]).join('');
const M = new Map(), mapa = k => M.get(k) || M.set(k, new Map()).get(k);
const leer = async (k, c) => guardado ? await redis('HGET', k, c) : mapa(k).get(c) ?? null;
const poner = async (k, c, v) => guardado ? await redis('HSET', k, c, v) : void mapa(k).set(c, v);
const sacar = async (k, c) => guardado ? await redis('HDEL', k, c) : void mapa(k).delete(c);
const todo = async k => { if (!guardado) return new Map(mapa(k)); const a = await redis('HGETALL', k), m = new Map(); for (let i = 0; i < a.length; i += 2) m.set(a[i], a[i + 1]); return m; };
export const guardarPerfil = (f, p) => poner(P, f, JSON.stringify(p));
/* ---------- para el panel de administración ---------- */
export const perfiles = async () => { const m = new Map(), mete = (f, s) => { try { m.set(f, JSON.parse(s)); } catch { } }; if (!guardado) { for (const [f, s] of mapa(P)) mete(f, s); return m; } let i = '0'; do { const [s, L] = await redis('HSCAN', P, i, 'COUNT', 1000); i = String(s); for (let k = 0; k < L.length; k += 2) mete(L[k], L[k + 1]); } while (i !== '0'); return m; };
export const cambiarPerfil = async (f, o) => { let p = null; try { p = JSON.parse(await leer(P, f)); } catch { } if (p) await poner(P, f, JSON.stringify({ ...p, ...o })); };
export const separar = async (a, b) => { if (!esCodigo(a) || !esCodigo(b)) return; await sacar(K(a), b); await sacar(K(b), a); };
export const olvidar = async f => { for (const c of (await todo(K(f))).keys()) await sacar(K(c), f); if (guardado) await redis('DEL', K(f)); else M.delete(K(f)); await sacar(P, f); };
/* códigos de los que ya son amigos; nombre de cada código; si alguien lo tiene bloqueado */
export const suyos = async f => new Set([...await todo(K(f))].filter(([, e]) => e === 'a').map(([c]) => c));
export const llamados = async L => { if (!L.length) return []; const F = guardado ? await redis('HMGET', P, ...L) : L.map(f => mapa(P).get(f) ?? null); return L.map((f, i) => { let n = null; try { n = JSON.parse(F[i]).n; } catch { } return [f, n || [0, 0, 1]]; }); };
/* nombre y ropa de una lista de códigos */
export const fichas = async L => { if (!L.length) return []; const F = guardado ? await redis('HMGET', P, ...L) : L.map(f => mapa(P).get(f) ?? null); return F.map(s => { try { return JSON.parse(s); } catch { return null; } }); };
export const bloqueado = async (f, yo) => await leer(K(f), yo) === 'x';
/* estados, vistos por cada uno: a amigos · e pedido enviado · r pedido recibido · x bloqueado */
export const lista = async f => {
  const L = [...await todo(K(f))].filter(([, e]) => e !== 'x').slice(0, MAX * 2); if (!L.length) return [];
  const F = guardado ? await redis('HMGET', P, ...L.map(l => l[0])) : L.map(l => mapa(P).get(l[0]) ?? null);
  return L.map(([c, e], i) => { let p = null; try { p = JSON.parse(F[i]); } catch { } return p && [c, e, p.n, p.l || {}, e === 'a' ? p.h || null : null, p.t || 0]; }).filter(Boolean);
};
export const pedir = async (yo, f) => {
  if (yo === f) return 'vos'; if (!await leer(P, f)) return 'nadie'; const mio = await leer(K(yo), f);
  if (mio === 'a') return 'ya'; if (mio === 'r') { await poner(K(yo), f, 'a'); await poner(K(f), yo, 'a'); return 'amigos'; } if (mio === 'e') return 'enviado';
  if ((await todo(K(yo))).size >= MAX) return 'lleno'; const suyo = await leer(K(f), yo); await poner(K(yo), f, 'e');
  if (suyo === 'x' || (await todo(K(f))).size >= MAX * 2) return 'enviado'; await poner(K(f), yo, 'r'); return 'nuevo';
};
export const aceptar = async (yo, f) => { if (await leer(K(yo), f) !== 'r') return 'nada'; await poner(K(yo), f, 'a'); await poner(K(f), yo, 'a'); return 'amigos'; };
/* rechazar un pedido lo bloquea: esa persona no puede volver a insistir, salvo que la agregues vos */
export const quitar = async (yo, f) => { const e = await leer(K(yo), f); if (e === 'r') { await poner(K(yo), f, 'x'); return 'rechazado'; } if (!e) return 'nada'; await sacar(K(yo), f); if (await leer(K(f), yo) !== 'x') await sacar(K(f), yo); return 'fuera'; };
