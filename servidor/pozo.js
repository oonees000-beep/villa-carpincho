// La Gran Excavación: un solo pozo y un solo portal para toda la villa. Lo cavado se guarda como bits, una clave por capa.
// Dónde está cada pieza y qué hay adentro de los bloques sale de una semilla secreta que vive en Redis, no en el código.
import { createHash, randomBytes } from 'node:crypto';
import { redis, guardado } from './casas.js';
import { ANCHO, ALTO, CAPAS, ENERGIA, PALAS, TUBO, capaDe, tubo, golpes } from '../fuente/capas.js';
const N = CAPAS.length, H = 'villa:pozo', J = 'villa:pozo:gente', DIA = 864e5, ART = 3 * 36e5, BYTES = ANCHO * ALTO / 8, llave = (k, g) => `${H}:b2:${k}:${g}`;
const URL_R = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, CLAVE = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
/* sin Redis, lo mismo en memoria */
const mh = new Map(), mj = new Map(), mb = new Map();
const uno = async (c, v) => guardado ? await redis('HSETNX', H, c, v) === 1 : !mh.has(c) && !!mh.set(c, String(v));
const suma = async (c, n) => guardado ? Number(await redis('HINCRBY', H, c, n)) : (mh.set(c, String(Number(mh.get(c) || 0) + n)), Number(mh.get(c)));
const todo = async () => { if (!guardado) return new Map(mh); const a = await redis('HGETALL', H), m = new Map(); for (let i = 0; i < a.length; i += 2) m.set(a[i], a[i + 1]); return m; };
const marca = async (k, g, i) => { if (guardado) return await redis('SETBIT', llave(k, g), i, 1) === 0; const c = llave(k, g); if (!mb.has(c)) mb.set(c, Buffer.alloc(BYTES)); const b = mb.get(c), v = 128 >> (i & 7); if (b[i >> 3] & v) return false; b[i >> 3] |= v; return true; };
const bajar = async L => { if (!guardado) return L.map(c => Buffer.from(mb.get(c) || Buffer.alloc(BYTES))); const r = await fetch(URL_R, { method: 'POST', headers: { authorization: `Bearer ${CLAVE}`, 'Upstash-Encoding': 'base64' }, body: JSON.stringify(['MGET', ...L]), signal: AbortSignal.timeout(4000) }), j = await r.json(); if (!r.ok || j.error) throw Error(j.error || r.status); return j.result.map(s => { const b = Buffer.alloc(BYTES); if (s) Buffer.from(s, 'base64').copy(b); return b; }); };

let E = null, B = [], t1 = 0, t2 = 0, va = null, vb = null; // E: estado, B: bits de cada capa
/* cada capa abre a las 18 (hora argentina), dos días después de la anterior y solo si la pieza ya está prendida. Si la terminan de cavar antes, la siguiente se abre en el momento, esté o no prendida la pieza (v) */
const seis = t => Math.floor((t - ART) / DIA) * DIA + ART + 2 * DIA + 18 * 36e5;
/* cuánta gente cava: el mayor entre hoy y ayer. Con muchos, la pieza pide más cristales. Lo cavado queda cavado: las capas no se vuelven a llenar nunca */
const cavan = m => { const h = Math.floor((Date.now() - ART) / DIA); return Math.max(1, Number(m.get('a' + h) || 0), Number(m.get('a' + (h - 1)) || 0)); };
const pide = (k, n) => Math.round(CAPAS[k][7] * Math.max(1, n / 4));
const calcular = m => { const p = [], g = [], ab = [Number(m.get('inicio'))]; let sig = 0;
  for (let k = 0; k < N; k++) { let q = null; try { q = JSON.parse(m.get('p' + k) || 'null'); } catch { } const l = Number(m.get('l' + k) || 0); const f = Number(m.get('n' + k) || 0) || CAPAS[k][7]; p.push([q ? q.n : null, q ? q.t : 0, Math.min(f, Number(m.get('c' + k) || 0)), l, f]); g.push(Number(m.get('g' + k) || 0)); if ((l || m.has('v' + k)) && ab.length === k + 1 && k < N - 1) ab.push(Number(m.get('y' + (k + 1))) || Math.max(l || Date.now(), seis(ab[k]))); }
  const n = Date.now(), abiertas = ab.filter(t => t <= n).length; if (ab.length > abiertas) sig = ab[abiertas]; return { p, g, ab: abiertas, sig, fin: p[N - 1][3] ? p[N - 1][3] + DIA : 0, s: m.get('semilla'), t: ab, n: cavan(m), pa: m.get('pausa') === '1' ? 1 : 0 }; };
/* 29/12/2026, pedido del dueño: la primera pieza ya apareció. Se prende, se abre la segunda capa y la primera, que se había vuelto a llenar, queda con túneles. Corre una sola vez */
const TUNELES = () => { let x = 7; const r = () => (x = (x * 16807) % 2147483647) / 2147483647, S = new Set(), pon = (c, f) => { if (c >= 1 && c < ANCHO - 1 && f >= 0 && f < ALTO) S.add(f * ANCHO + c); };
  for (const [d, f0] of [[-1, 2], [1, 4], [-1, 8], [1, 10], [-1, 14], [1, 16], [-1, 18]]) { let c = TUBO[d < 0 ? 0 : 1], f = f0; for (let i = 0; i < 40 && c > 1 && c < ANCHO - 2; i++) { const q = r(); if (q < .7) c += d; else { const v = q < .85 ? -1 : 1; if (f + v > 0 && f + v < ALTO - 1) f += v; } pon(c, f); if (r() < .16) for (const [a, b] of [[0, -1], [1, 0], [1, -1]]) pon(c + a, f + b); } }
  return [...S]; };
const unaVez = async m => { if (!guardado || m.has('hecho1')) return m; const g = Number(m.get('g0') || 0); await uno('p0', JSON.stringify({ n: 'Toda la villa', t: Date.now() })); await uno('n0', String(CAPAS[0][7])); const n = Number(await redis('HGET', H, 'n0')); await redis('HSET', H, 'c0', String(Math.max(n, Number(m.get('c0') || 0)))); await uno('l0', String(Date.now()));
  if (!(Number(m.get('y1')) <= Date.now())) await redis('HSET', H, 'y1', String(Date.now() - 1000)); await redis('BITFIELD', llave(0, g), ...TUNELES().flatMap(i => ['SET', 'u1', String(i), '1'])); await uno('hecho1', '1'); return todo(); };
/* 29/12/2026, pedido del dueño: sacar el 80% de los bloques que quedan en la primera capa y el 20% de los de la segunda. Corre una sola vez.
   Abre cuevas a partir de lo ya cavado. El plan se guarda antes de aplicarlo: si dos servidores llegan juntos, o uno se corta, sacan los mismos bloques */
const cueva = (b, parte, semilla) => { let x = semilla; const r = () => (x = (x * 16807) % 2147483647) / 2147483647, G = Array.from({ length: 7 * 14 }, r), hueco = (c, f) => tubo(c) || !!(b[(f * ANCHO + c) >> 3] & 128 >> ((f * ANCHO + c) & 7)), S = new Set(), F = [];
  const peso = (c, f) => { const u = c / 4, v = f / 3.5, i = Math.floor(u), j = Math.floor(v), a = u - i, d = v - j, q = (m, n) => G[(n % 7) * 14 + m % 14]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - d) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * d + r() * .22; };
  const vista = new Set(), ve = (c, f) => { for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = c + a, n = f + d, i = n * ANCHO + m; if (m < 0 || m >= ANCHO || n < 0 || n >= ALTO || vista.has(i) || hueco(m, n)) continue; vista.add(i); F.push([peso(m, n), m, n]); } };
  let tapados = 0; for (let f = 0; f < ALTO; f++) for (let c = 0; c < ANCHO; c++) if (hueco(c, f)) ve(c, f); else tapados++;
  const n = Math.round(tapados * parte); while (S.size < n && F.length) { let k = 0; for (let i = 1; i < F.length; i++) if (F[i][0] < F[k][0]) k = i; const [, c, f] = F.splice(k, 1)[0]; S.add(f * ANCHO + c); ve(c, f); } return [...S]; };
const segunda = async m => { if (!guardado || m.has('hecho2')) return m; if (!m.has('plan2')) { const g = [0, 1].map(k => Number(m.get('g' + k) || 0)), L = await bajar([llave(0, g[0]), llave(1, g[1])]); await uno('plan2', JSON.stringify([[g[0], cueva(L[0], .8, 11)], [g[1], cueva(L[1], .2, 29)]])); }
  const P = JSON.parse(await redis('HGET', H, 'plan2')); for (const [k, [g, L]] of P.entries()) { if (!L.length) continue; try { await redis('BITFIELD', llave(k, g), ...L.flatMap(i => ['SET', 'u1', String(i), '1'])); } catch { for (let i = 0; i < L.length; i += 40) await Promise.all(L.slice(i, i + 40).map(q => redis('SETBIT', llave(k, g), q, 1))); } }
  await uno('hecho2', '1'); t2 = 0; return todo(); };
/* el panel avisa por acá que cambió algo, para que se enteren los demás servidores sin preguntar aparte */
let av = null, avisa = async () => { }; export const alAvisar = f => { avisa = f; }; const mirarAviso = m => { const v = m.get('av') || ''; if (av !== null && av !== v) avisa().catch(() => { }); av = v; };
let oir = () => { }; export const alCambiar = f => { oir = f; };
const poner = e => { const a = E; E = e; if (!a) return; if (a.s !== e.s) { B = []; t2 = 0; return; } for (let k = 0; k < N; k++) { if (a.g[k] !== e.g[k]) { B[k] = null; oir('derrumbe', k); } if (!a.p[k][0] && e.p[k][0]) oir('pieza', k); if (!a.p[k][3] && e.p[k][3]) oir('prendida', k); } if (a.ab < e.ab) oir('capa', e.ab - 1); };
export const estado = async fuerza => { if (E && !fuerza && Date.now() - t1 < 25000) { if (E.sig && E.sig <= Date.now()) { E.ab++; E.sig = 0; oir('capa', E.ab - 1); } return E; } return va ??= (async () => { try { let m = await todo(); if (!m.has('semilla') || !m.has('inicio')) { await uno('semilla', randomBytes(16).toString('hex')); await uno('inicio', String(Date.now())); m = await todo(); } if (!m.has('ancho48')) { await uno('ancho48', '1'); await marca(0, 0, TUBO[0]); } m = await unaVez(m).catch(e => { console.error('pozo', e.message); return m; }); m = await segunda(m).catch(e => { console.error('pozo', e.message); return m; }); mirarAviso(m); poner(calcular(m)); t1 = Date.now(); return E; } finally { va = null; } })(); };
/* la capa del fondo, ¿quedó toda cavada? entonces se abre la que sigue */
const toda = k => { const b = B[k]; if (!b) return false; for (let r = 0; r < ALTO; r++) for (let c = 0; c < ANCHO; c++) { const i = r * ANCHO + c; if (!tubo(c) && !(b[i >> 3] & 128 >> (i & 7))) return false; } return true; };
const siguiente = async () => { const k = E.ab - 1; if (k >= N - 1 || !toda(k)) return; if (!await uno('v' + k, '1')) return void await estado(true); await fijar('y' + (k + 1), String(Date.now() - 1000)); await estado(true); };
export const bits = async fuerza => { await estado(); if (!fuerza && Date.now() - t2 < 8000 && B.filter(Boolean).length >= E.ab) return B; return vb ??= (async () => { try { const n = E.ab, g = E.g.slice(), L = await bajar(Array.from({ length: n }, (_, k) => llave(k, g[k]))); L.forEach((b, k) => { if (g[k] === E.g[k]) B[k] = b; }); t2 = Date.now(); siguiente().catch(e => console.error('pozo', e.message)); return B; } finally { vb = null; } })(); };
const abierto = (c, r) => { if (c < 0 || c >= ANCHO || r >= E.ab * ALTO) return false; if (r < 0) return true; if (tubo(c)) return true; const k = capaDe(r), i = (r % ALTO) * ANCHO + c, b = B[k]; return !!b && !!(b[i >> 3] & 128 >> (i & 7)); };
export const publico = () => ({ ab: E.ab, sig: E.sig, fin: E.fin, p: E.p, g: E.g, ...(E.pa ? { pa: 1 } : {}) });
export const mapa = () => B.slice(0, E.ab).map(b => (b || Buffer.alloc(BYTES)).toString('base64'));

const num = (...a) => { const h = createHash('sha256').update([E.s, ...a].join(':')).digest(); return [h.readUInt32BE(0) / 2 ** 32, h.readUInt32BE(4) / 2 ** 32, h.readUInt32BE(8) / 2 ** 32]; };
/* la pieza queda siempre lejos del tubo del medio y no pegada al borde de arriba */
/* si ese lugar ya está cavado (de cuando la pieza todavía no había aparecido), pasa al siguiente que siga tapado. Sin ninguno, null */
export const lugar = k => { for (let j = 0; j < 300; j++) { const [a, b] = num('pieza', k, E.g[k], ...(j ? [j] : [])), c = Math.floor(a * 36), q = [c < 18 ? c : c + 12, k * ALTO + 3 + Math.floor(b * (ALTO - 3))]; if (!abierto(...q)) return q; } for (let r = k * ALTO + ALTO - 1; r >= k * ALTO; r--) for (let c = 0; c < ANCHO; c++) if (!abierto(c, r)) return [c, r]; return null; };
/* qué sale de un bloque: o naranjas, c cristales, t tesoro, h huevo */
const premio = (c, r, g) => { const k = capaDe(r), [a, b, d] = num(g, c, r), o = {};
  if (a < .004) { o.o = 40 + Math.floor(b * 40) + k * 8; if (d < .3) o.t = tesoro(k, b); else o.c = 3; } // cofre
  else if (a < .011) o.t = tesoro(k, b); else if (a < .0145) o.h = 1; else if (a < .07) o.c = 1 + Math.floor(b * 3); else if (a < .1) o.c = 1;
  else if (a < .16) o.o = 8 + Math.floor(b * 8) + k * 2; else if (a < .36) o.o = 3 + Math.floor(b * 5) + k; return o; };
const tesoro = (k, v) => Math.floor(k / 2) * 2 + (v * 97 % 1 < .85 ? 0 : 1);

/* cada jugador: día, energía usada, cristales, bloques rotos. Se escribe de a poco */
const gente = new Map(), pend = new Map(), hoy = () => Math.floor((Date.now() - ART) / DIA);
const escribir = f => { if (pend.has(f)) return; pend.set(f, setTimeout(() => volcar(f), 1500)); };
export const volcar = f => { if (!pend.has(f)) return; clearTimeout(pend.get(f)); pend.delete(f); const v = gente.get(f); if (!v) return; const t = JSON.stringify([v.d, v.e, v.c, v.n]); if (guardado) redis('HSET', J, f, t).catch(() => { }); else mj.set(f, t); };
export const soltar = f => { volcar(f); gente.delete(f); };
const dia = v => { const h = hoy(); if (v.d === h) return 0; v.d = h; v.e = 0; v.c += 2; return 2; }; // cada día: energía llena y dos cristales de regalo
export const ficha = async f => { let v = gente.get(f); if (!v) { let a = null; try { a = JSON.parse(guardado ? await redis('HGET', J, f) : mj.get(f) || 'null'); } catch (e) { if (!(e instanceof SyntaxError)) throw e; } v = gente.get(f) || (Array.isArray(a) ? { d: a[0], e: a[1], c: a[2], n: a[3] } : { d: 0, e: 0, c: 0, n: 0 }); gente.set(f, v); } const r = dia(v); if (r) escribir(f); return [ENERGIA - v.e, v.c, v.n, r]; };

/* un bloque roto. Devuelve lo que salió, o por qué no se pudo */
export const cavar = async (f, n, c, r, pala) => {
  if (![c, r, pala].every(Number.isInteger) || c < 0 || c >= ANCHO || r < 0 || r >= N * ALTO || !PALAS[pala]) return { no: 'mal' }; await bits(); await ficha(f); const v = gente.get(f);
  const k = capaDe(r); if (k >= E.ab) return { no: 'cerrada' }; if (abierto(c, r)) return { no: 'roto' }; if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => r + b >= 0 && abierto(c + a, r + b))) return { no: 'lejos' };
  if (E.pa) return { no: 'pausa' }; const g = E.g[k], e = golpes(c, r, g, pala); if (v.e + e > ENERGIA) return { no: 'energia' }; const i = (r % ALTO) * ANCHO + c, sitio = E.p[k][0] ? null : lugar(k); if (!v.e) suma('a' + v.d, 1).catch(() => { }); v.e += e;
  let nuevo; try { nuevo = await marca(k, g, i); } catch (x) { v.e -= e; throw x; } if (g === E.g[k]) { B[k] ??= Buffer.alloc(BYTES); B[k][i >> 3] |= 128 >> (i & 7); } if (!nuevo) { v.e -= e; return { no: 'roto' }; }
  const q = premio(c, r, g); v.n++; if (q.c) v.c += q.c; escribir(f); let calor = 0;
  if (sitio) { const [a, b] = sitio, d = Math.hypot(a - c, b - r); calor = d <= 1.5 ? 3 : d <= 3 ? 1 : 0; if (d === 0) await uno('n' + k, String(pide(k, E.n))); if (d === 0 && await uno('p' + k, JSON.stringify({ n, t: Date.now() }))) { q.p = k; await estado(true); } }
  if (r >= (E.ab - 1) * ALTO) await siguiente().catch(e => console.error('pozo', e.message));
  return { q, w: calor };
};
/* cristales para prender la pieza que está esperando */
export const aportar = async (f, n) => { await estado(true); await ficha(f); const v = gente.get(f), k = E.p.findIndex(p => p[0] && !p[3]); if (k < 0) return { no: 'nada' }; const x = Math.min(Number.isInteger(n) ? n : 0, v.c, E.p[k][4] - E.p[k][2]); if (x < 1) return { no: 'pocos' }; v.c -= x; const s = await suma('c' + k, x); const sobra = Math.min(x, Math.max(0, s - E.p[k][4])); v.c += sobra; escribir(f); if (s >= E.p[k][4]) await uno('l' + k, String(Date.now())); await estado(true); return { x: x - sobra, k }; };
/* ---------- para el panel de administración ---------- */
const espera = () => E.p.findIndex(p => p[0] && !p[3]), fijar = async (c, v) => { if (guardado) await redis('HSET', H, c, v); else mh.set(c, String(v)); };
export const capas = () => CAPAS.map((c, k) => ({ n: c[0], pieza: c[6], abre: E.t[k] || 0 }));
export const mirar = async f => { let a = null; try { a = gente.get(f) ? [gente.get(f).d, gente.get(f).e, gente.get(f).c, gente.get(f).n] : JSON.parse(guardado ? await redis('HGET', J, f) : mj.get(f) || 'null'); } catch { } return Array.isArray(a) ? { e: a[0] === hoy() ? ENERGIA - a[1] : ENERGIA, c: a[2], n: a[3], max: ENERGIA } : null; };
export const mejores = async () => { const a = guardado ? await redis('HGETALL', J) : [...mj].flat(), L = []; for (let i = 0; i < a.length; i += 2) try { const v = JSON.parse(a[i + 1]); L.push([a[i], v[3], v[2]]); } catch { } return L.sort((x, y) => y[1] - x[1]).slice(0, 15); };
export const sumarCristales = async n => { await estado(true); const k = espera(); if (k < 0) return false; const s = await suma('c' + k, n); if (s >= E.p[k][4]) await uno('l' + k, String(Date.now())); return true; };
export const prender = async () => { await estado(true); const k = espera(); if (k < 0) return false; await fijar('c' + k, String(E.p[k][4])); return uno('l' + k, String(Date.now())); };
export const abrirYa = async () => { await estado(true); const k = E.ab; if (k >= N || !E.p[k - 1][3]) return false; await fijar('y' + k, String(Date.now() - 1000)); return true; };
export const pausar = v => fijar('pausa', v ? '1' : '0');
export const olvidar = f => { clearTimeout(pend.get(f)); pend.delete(f); gente.delete(f); };
export const ya = async f => { const v = gente.get(f); clearTimeout(pend.get(f)); pend.delete(f); if (!v) return; const t = JSON.stringify([v.d, v.e, v.c, v.n]); if (guardado) await redis('HSET', J, f, t); else mj.set(f, t); };
export const darFicha = async (f, llena, c) => { await ficha(f); const v = gente.get(f); if (llena) v.e = 0; v.c += c; await ya(f); };
export const borrarFicha = async f => { olvidar(f); if (guardado) await redis('HDEL', J, f); else mj.delete(f); };
export const empezarDeNuevo = async () => { await estado(true); if (guardado) { const K = E.g.flatMap((g, k) => [llave(k, g), llave(k, g + 1)]); await redis('DEL', ...K); const a = await redis('HGET', H, 'av'); await redis('DEL', H); if (a) await redis('HSET', H, 'av', a); } else { mb.clear(); mh.clear(); } B = []; };
export const salud = async () => { await bits(); return { capas: E.ab, piezas: E.p.filter(p => p[0]).length, bits: !!(B[0] && B[0][TUBO[0] >> 3] & 128 >> (TUBO[0] & 7)) }; };
