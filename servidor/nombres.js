// Nombre de perfil propio (uno por mes, sin repetir) y códigos de regalo.
import { createHash } from 'node:crypto';
import { redis, guardado } from './casas.js';
const N = 'villa:nombres', U = 'villa:nombres-usados', R = 'villa:regalos', MES = 30 * 864e5, M = { [N]: new Map(), [U]: new Map(), [R]: new Map() };
const leer = async (k, c) => guardado ? await redis('HGET', k, c) : M[k].get(c) ?? null;
const poner = async (k, c, v) => guardado ? await redis('HSET', k, c, v) : void M[k].set(c, v);
const reservar = async (k, c, v) => guardado ? await redis('HSETNX', k, c, v) === 1 : !M[k].has(c) && !!M[k].set(c, v);
const soltar = async (k, c) => guardado ? await redis('HDEL', k, c) : void M[k].delete(c);
const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const MAL = /mierda|puto|puta|pelotud|forro|conchud|mogolic|trolo|maricon|verga|culiad|suicid|nigger|faggot|fuck|bitch|nazi|hitler|violador|pedofil|admin|moderador|^pij|^hdp/;
/* de 3 a 16 letras o números, con espacios sueltos en el medio */
export const revisar = t => { if (typeof t !== 'string') return null; t = t.normalize('NFC').replace(/\s+/g, ' ').trim(); if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9][A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]{1,14}[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]$/.test(t)) return null; const q = llano(t), l = q.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't'); return !/[a-z]/.test(q) || /\d{6}/.test(q) || MAL.test(q) || MAL.test(l) ? null : t; };
export const mio = async f => { try { const o = JSON.parse(await leer(N, f)); return o && typeof o.n === 'string' ? { n: o.n, hasta: o.t + MES } : null; } catch { return null; } };
export const cambiar = async (f, t) => {
  const n = revisar(t); if (!n) return { r: 'mal' }; const v = await mio(f), q = llano(n); if (v && v.n === n) return { r: 'igual', ...v }; if (v && Date.now() < v.hasta) return { r: 'espera', ...v };
  if (await leer(U, q) !== f && !await reservar(U, q, f)) return { r: 'usado' };
  const t0 = Date.now(); await poner(N, f, JSON.stringify({ n, t: t0 })); if (v && llano(v.n) !== q) await soltar(U, llano(v.n)); return { r: 'listo', n, hasta: t0 + MES };
};
/* acá solo está la huella del código: con esto no se puede averiguar cuál es. El primero que lo usa se lo queda y puede repetirlo. */
const REGALOS = { 'b40d104d411bfc995d4f0f56460a5f33f98c31cbc4c589226c441584cf8b90ea': 50000 };
export const regalo = async (f, c) => { if (typeof c !== 'string' || c.length > 60) return 0; const h = createHash('sha256').update('regalo:' + c.toUpperCase().replace(/[^A-Z0-9]/g, '')).digest('hex'); if (!Object.hasOwn(REGALOS, h)) return 0; if (await leer(R, h) !== f && !await reservar(R, h, f)) return 0; return REGALOS[h]; };
