// Nombre de perfil propio (uno por mes, sin repetir) y códigos de regalo.
import { createHash } from 'node:crypto';
import { redis, guardado } from './casas.js';
const N = 'villa:nombres', U = 'villa:nombres-usados', R = 'villa:regalos', B = 'villa:nombres-base', MES = 30 * 864e5, M = { [N]: new Map(), [U]: new Map(), [R]: new Map(), [B]: new Map() };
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
  const t0 = Date.now(); await poner(N, f, JSON.stringify({ n, t: t0 })); if (v && llano(v.n) !== q) await soltar(U, llano(v.n)); if (!v) { const b = base(await leer(B, f)); if (b && llano(dicho(b)) !== q) { await soltar(U, llano(dicho(b))); await soltar(B, f); } } return { r: 'listo', n, hasta: t0 + MES };
};
/* ---------- para el panel de administración ---------- */
export const escrito = n => typeof n === 'string' ? n : Array.isArray(n) && N1[n[0]] && N2[n[1]] ? dicho(n) : 'Sin nombre';
const soltarNombre = async f => { const v = await mio(f); if (v) { await soltar(U, llano(v.n)); await soltar(N, f); } const b = base(await leer(B, f)); if (b) { await soltar(U, llano(dicho(b))); await soltar(B, f); } };
export const forzar = async (f, t) => { const n = typeof t === 'string' ? t.normalize('NFC').replace(/\s+/g, ' ').trim() : ''; if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]{3,16}$/.test(n)) return { r: 'mal' }; const q = llano(n); if (!q) return { r: 'mal' }; if (await leer(U, q) !== f && !await reservar(U, q, f)) return { r: 'usado' }; const v = await mio(f), b = base(await leer(B, f)); await poner(N, f, JSON.stringify({ n, t: Date.now() })); if (v && llano(v.n) !== q) await soltar(U, llano(v.n)); if (b) { if (llano(dicho(b)) !== q) await soltar(U, llano(dicho(b))); await soltar(B, f); } return { r: 'listo', n }; };
export const deFabrica = async f => { const v = await mio(f); if (v) { await soltar(U, llano(v.n)); await soltar(N, f); } return asignar(f, [Math.random() * N1.length | 0, Math.random() * N2.length | 0, 1 + (Math.random() * 99 | 0)]); };
export const permitir = async f => { const v = await mio(f); if (!v) return false; await poner(N, f, JSON.stringify({ n: v.n, t: 0 })); return true; };
export const olvidar = f => soltarNombre(f);
/* nombres que da el juego al empezar: también son únicos, así se puede agregar a cualquiera por su nombre */
const N1 = ['Yuyo', 'Chipá', 'Camalote', 'Totora', 'Irupé', 'Tereré', 'Ceibo', 'Junco', 'Mburucuyá', 'Pastito', 'Laguna', 'Bizcocho'], N2 = ['Veloz', 'Tranqui', 'Nadador', 'Mojado', 'Matero', 'Valiente', 'Saltarín', 'Remolón', 'Curioso', 'Risueño'];
const dicho = n => `${N1[n[0]]} ${N2[n[1]]} ${n[2]}`, base = t => { try { const n = JSON.parse(t); return Array.isArray(n) && N1[n[0]] && N2[n[1]] && Number.isInteger(n[2]) ? n : null; } catch { return null; } };
export const asignar = async (f, n) => {
  const v = base(await leer(B, f)); if (v) return v; const L = [n]; for (let i = 0; i < 40; i++) L.push([i < 12 ? n[0] : Math.random() * N1.length | 0, i < 12 ? n[1] : Math.random() * N2.length | 0, 1 + (Math.random() * 99 | 0)]);
  for (const q of L) { const c = llano(dicho(q)); if (await leer(U, c) !== f && !await reservar(U, c, f)) continue; await poner(B, f, JSON.stringify(q)); return q; } return n;
};
export const buscar = async t => { if (typeof t !== 'string' || t.length > 40) return null; const q = llano(t); return q ? await leer(U, q) : null; };
/* acá solo está la huella del código: con esto no se puede averiguar cuál es. El primero que lo usa se lo queda y puede repetirlo. */
const REGALOS = { 'b40d104d411bfc995d4f0f56460a5f33f98c31cbc4c589226c441584cf8b90ea': 50000, '2678e27ceb93e4d2251bf53c727baba3ae6cc6d6b11e4a874ad4ba22ef3b0d41': 50000 };
export const regalo = async (f, c) => { if (typeof c !== 'string' || c.length > 60) return 0; const h = createHash('sha256').update('regalo:' + c.toUpperCase().replace(/[^A-Z0-9]/g, '')).digest('hex'); if (!Object.hasOwn(REGALOS, h)) return 0; if (await leer(R, h) !== f && !await reservar(R, h, f)) return 0; return REGALOS[h]; };
