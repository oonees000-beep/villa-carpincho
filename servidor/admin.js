// Panel de administración. Entra solo quien confirma con Google el correo del administrador. Acá está solo su huella (scrypt con sal), no el correo.
// Se pueden sumar otros con la variable ADMINS del servidor, separados por coma.
// Cada pedido se comprueba acá, y todo lo que cambia algo queda anotado en el historial.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { redis, guardado } from './casas.js';
import * as casas from './casas.js';
import * as privados from './privados.js';
import * as visitas from './visitas.js';
import * as nombres from './nombres.js';
import * as amigos from './amigos.js';
import * as pozo from './pozo.js';
import * as marcas from './marcas.js';
import * as ct from './cuentas.js';

const h = (a, b) => createHash('sha256').update(a + ':' + b).digest('hex'), sal = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || 'prueba';
export const huellaIp = ip => h('ip:' + sal, ip).slice(0, 24);
const JEFE = '4a11acec34be057fe450e9eb51b48c34:c064db60bb902f123acc5a0e7cc0d9f2950ec60ac0e5c04bf36af594bc6d12ac', probados = new Map(), esJefe = m => { if (!m) return false; if (JEFES().includes(m)) return true; if (probados.size > 500) probados.clear(); if (!probados.has(m)) probados.set(m, new Promise(ok => { const [s, h0] = JEFE.split(':'); scrypt(m, s, 32, { N: 65536, r: 8, p: 1, maxmem: 2 ** 28 }, (e, k) => ok(!e && timingSafeEqual(k, Buffer.from(h0, 'hex')))); })); return probados.get(m); };
const JEFES = () => String(process.env.ADMINS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
const DIA = 864e5, HORAS = 12, YO = randomBytes(5).toString('hex'), dia = (t = Date.now()) => new Date(t - 3 * 36e5).toISOString().slice(0, 10);
/* ---------- guardado: Redis o, sin él, memoria ---------- */
const M = new Map(), mapa = k => M.get(k) || M.set(k, new Map()).get(k), pares = a => { const m = new Map(); for (let i = 0; i < a.length; i += 2) m.set(a[i], a[i + 1]); return m; };
const todo = async k => guardado ? pares(await redis('HGETALL', k)) : new Map(mapa(k));
const pone = async (k, c, v) => guardado ? await redis('HSET', k, c, v) : void mapa(k).set(c, v);
const saca = async (k, c) => guardado ? await redis('HDEL', k, c) : void mapa(k).delete(c);
const lee = async (k, c) => guardado ? await redis('HGET', k, c) : mapa(k).get(c) ?? null;
const empuja = async (k, v, tope) => { if (guardado) { await redis('LPUSH', k, v); await redis('LTRIM', k, 0, tope - 1); } else { const L = M.get(k) || []; L.unshift(v); L.length = Math.min(L.length, tope); M.set(k, L); } };
const lista = async (k, n) => (guardado ? await redis('LRANGE', k, 0, n - 1) : (M.get(k) || []).slice(0, n)).map(s => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean);
const vaciar = async k => { if (guardado) await redis('DEL', k); else M.delete(k); };

/* ---------- ajustes del juego y bloqueos: se leen una vez y se vuelven a leer cuando el panel los cambia ---------- */
const AJ = 'villa:ajustes', BL = 'villa:bloqueos', DEN = 'villa:denuncias', LOG = 'villa:admin:historial', ORD = 'villa:ordenes', COD = 'villa:codigos', SAL = 'villa:salas', EST = 'villa:cuentadias';
const NORMAL = { chat: 1, cambios: 1, mant: null, x: 1, xh: 0, cartel: null, regalo: null }; let aj = { ...NORMAL }, blo = new Map(), listo0 = null;
const leerAj = async () => { let o = null; try { o = JSON.parse(await lee(AJ, 'a')); } catch (e) { if (!(e instanceof SyntaxError)) throw e; } aj = { ...NORMAL, ...(o || {}) }; };
const leerBlo = async () => { const m = new Map(); for (const [k, v] of await todo(BL)) try { m.set(k, JSON.parse(v)); } catch { } blo = m; };
export const listo = () => listo0 ??= Promise.all([leerAj(), leerBlo()]).catch(e => { listo0 = null; throw e; });
const vigente = k => { const b = blo.get(k); return b && (!b.hasta || b.hasta > Date.now()) ? b : null; };
export const ajustes = () => aj;
/* lo que el juego necesita saber */
export const publico = () => { const n = Date.now(); return { t: 'aj', chat: aj.chat ? 1 : 0, cambios: aj.cambios ? 1 : 0, mant: aj.mant || null, x: aj.x > 1 && aj.xh > n ? aj.x : 1, xh: aj.xh, cartel: aj.cartel && (!aj.cartel.hasta || aj.cartel.hasta > n) ? aj.cartel : null }; };
export const bloqueado = (f, q, ip) => (f && vigente('f:' + f)) || (q && vigente('q:' + q)) || (ip && vigente('i:' + huellaIp(ip))) || null;
export const callado = f => { const b = f && vigente('m:' + f); return b ? b.hasta || Date.now() + 365 * DIA : 0; };

/* ---------- buzón: lo que se le da o se le saca a alguien. Lo aplica su juego al entrar y avisa que lo recibió ---------- */
const BZ = f => 'villa:buz:' + f;
const alBuzon = async (f, o) => { const q = { id: 'b' + randomBytes(6).toString('hex'), t: Date.now(), ...o }; await pone(BZ(f), q.id, JSON.stringify(q)); if (guardado) await redis('EXPIRE', BZ(f), 180 * 86400); return q; };
const buzon = async f => [...(await todo(BZ(f))).values()].map(s => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean).sort((a, b) => a.t - b.t);
export const recibido = async (f, id) => { if (typeof id === 'string' && /^b[a-f0-9]{12}$/.test(id)) await saca(BZ(f), id); };
const regaloDeTodos = () => aj.regalo && aj.regalo.hasta > Date.now() ? [aj.regalo] : [];
export const pendientes = async f => [...await buzon(f), ...regaloDeTodos()];

/* ---------- códigos de regalo hechos desde el panel ---------- */
const llanoCod = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
export const canjear = async (f, c) => {
  const k = llanoCod(c); if (k.length < 4 || k.length > 30) return 'mal'; let o = null; try { o = JSON.parse(await lee(COD, k)); } catch { } if (!o) return 'mal'; if (!o.on || (o.hasta && o.hasta < Date.now())) return 'vencido';
  const U = 'villa:codigo:' + o.id; let n; if (guardado) { n = await redis('EVAL', "if redis.call('SISMEMBER',KEYS[1],ARGV[1])==1 then return -1 end if tonumber(ARGV[2])>0 and redis.call('SCARD',KEYS[1])>=tonumber(ARGV[2]) then return -2 end redis.call('SADD',KEYS[1],ARGV[1]) return 1", 1, U, f, o.max || 0); } else { const s = mapa(U); n = s.has(f) ? -1 : o.max && s.size >= o.max ? -2 : 1; if (n === 1) s.set(f, 1); }
  if (n === -1) return 'usado'; if (n === -2) return 'agotado'; await alBuzon(f, { n: o.n || 0, mas: o.mas || [], tit: 'Código canjeado', txt: '' }); return 'listo';
};

/* ---------- denuncias: con lo último que escribió esa persona, para poder revisarlas ---------- */
export const denuncia = o => empuja(DEN, JSON.stringify({ id: randomBytes(5).toString('hex'), t: Date.now(), ...o }), 300);

/* ---------- cuenta de jugadores por día ---------- */
const vistos = new Set(); let pico = [null, 0], tz = 0;
/* de qué países juegan: solo se cuenta cuántos jugadores distintos hay por país (HyperLogLog), sin guardar de dónde es cada uno */
const PAI = 'villa:paises', PP = 'villa:pais:', paiMem = new Map(), paiYa = new Set();
export const desde = async (f, p) => { if (!/^[A-Z]{2}$/.test(p || '') || p === 'XX') return; const k = p + f; if (paiYa.has(k)) return; if (paiYa.size > 5000) paiYa.clear(); paiYa.add(k);
  if (!guardado) { if (!paiMem.has(p)) paiMem.set(p, new Set()); paiMem.get(p).add(f); return; } try { await redis('PFADD', PP + p, f); await redis('SADD', PAI, p); } catch { paiYa.delete(k); } };
const paises = async () => { const L = guardado ? await Promise.all(((await redis('SMEMBERS', PAI)) || []).map(async p => [p, +(await redis('PFCOUNT', PP + p)) || 0])) : [...paiMem].map(([p, q]) => [p, q.size]); return L.filter(q => q[1]).sort((a, b) => b[1] - a[1]); };
export const llego = async f => { const d = dia(), k = d + f; if (vistos.has(k)) return; if (vistos.size > 5000) vistos.clear(); vistos.add(k);
  if (guardado) await redis('EVAL', "redis.call('PFADD',KEYS[1],ARGV[1]) redis.call('EXPIRE',KEYS[1],5184000) redis.call('HSET',KEYS[3],'j:'..ARGV[2],redis.call('PFCOUNT',KEYS[1])) if redis.call('HEXISTS','villa:perfil',ARGV[1])==0 and redis.call('PFADD',KEYS[2],ARGV[1])==1 then redis.call('HINCRBY',KEYS[3],'n:'..ARGV[2],1) end return 1", 3, 'villa:dia:' + d, 'villa:llegaron', EST, f, d);
  else { const s = mapa(EST), T = mapa('dia' + d), G = mapa('gente'); T.set(f, 1); s.set('j:' + d, T.size); if (!G.has(f)) { G.set(f, 1); s.set('n:' + d, (s.get('n:' + d) || 0) + 1); } } };
export const latido = async (gente, dato) => { const n = [...gente.values()].filter(j => j.p.f).length, d = dia(); if (pico[0] !== d) pico = [d, Number(await lee(EST, 'p:' + d)) || 0]; if (n > pico[1]) { pico[1] = n; await pone(EST, 'p:' + d, n); } if (Date.now() - tz < 55000) return; tz = Date.now(); await bajaFps().catch(() => { }); await pone(SAL, YO, JSON.stringify({ t: tz, g: dato() })); };

/* ---------- fluidez: cuántos cuadros por segundo se ven, sumado entre todos. No se guarda de quién es cada dato ---------- */
const FPS = 'villa:fps:', LUG = new Set(['plaza', 'rueda', 'mundo', 'barrio', 'casa', 'local']), fpsN = new Map();
export const fluidez = L => { if (!Array.isArray(L) || L.length !== 4) return; const [m, l, f, t] = L; if ((m !== 0 && m !== 1) || !LUG.has(l) || !Number.isFinite(f) || f < 1 || f > 260 || !Number.isFinite(t) || t < 0 || t > 1000) return; const k = (m ? 'c' : 'p') + ':' + l + ':', s = (q, v) => fpsN.set(k + q, (fpsN.get(k + q) || 0) + v); s('n', 1); s('s', Math.round(Math.min(260, f))); s('t', Math.round(t)); s(f < 25 ? 'a' : f < 45 ? 'b' : 'c', 1); };
const bajaFps = async () => { if (!fpsN.size) return; const k = FPS + dia(), L = [...fpsN]; fpsN.clear(); if (guardado) await redis('EVAL', "for i=1,#ARGV,2 do redis.call('HINCRBY',KEYS[1],ARGV[i],ARGV[i+1]) end redis.call('EXPIRE',KEYS[1],1296000) return 1", 1, k, ...L.flat()); else { const q = mapa(k); for (const [c, v] of L) q.set(c, (q.get(c) || 0) + v); } };
const fps7 = async () => { await bajaFps(); const o = {}; for (const D of await Promise.all(Array.from({ length: 7 }, (e, i) => todo(FPS + dia(Date.now() - i * DIA))))) for (const [c, v] of D) { const [m, l, q] = c.split(':'); ((o[m + ':' + l] ??= {})[q] = (o[m + ':' + l][q] || 0) + +v); } return Object.entries(o).filter(q => q[1].n).map(([c, q]) => [...c.split(':'), q.n, Math.round(q.s / q.n), q.a || 0, q.b || 0, q.c || 0, Math.round(q.t / q.n)]); };

/* ---------- lista de cuentas y de jugadores ---------- */
const resumen = new Map(); // cuenta -> {v, r}
const leerCuentas = async () => {
  const L = await ct.todas(), vivas = new Set(L.map(l => l[0])); for (const k of resumen.keys()) if (!vivas.has(k)) resumen.delete(k);
  const faltan = L.filter(([q, v]) => resumen.get(q)?.v !== v).map(l => l[0]);
  for (let i = 0; i < faltan.length; i += 12) { const D = await ct.partidas(faltan.slice(i, i + 12)); for (const [q, v, d] of D) try { const o = JSON.parse(d), S = o.S; resumen.set(q, { v, r: { q, f: amigos.codigo(o.k), o: createHash('sha256').update('casa:' + o.k).digest('hex').slice(0, 20), nar: S.coins | 0, ropa: S.own.length, pets: (S.pets || []).length, mue: S.furn.length + Object.values(S.inv || {}).reduce((a, b) => a + (+b || 0), 0), t: S.t || 0, alta: S.alta || 0, n: S.apodo || S.name } }); } catch { } }
  return [...resumen.values()].map(x => x.r);
};
let LJ = null, tj = 0, vaL = null; const jugadores = async ya => { if (LJ && !ya && Date.now() - tj < 20000) return LJ; return vaL ??= (async () => { try {
  const [P, C] = await Promise.all([amigos.perfiles(), leerCuentas()]), m = new Map(); for (const [f, p] of P) m.set(f, { f, n: p.n, l: p.l, h: p.h, t: p.t || 0 });
  for (const c of C) { const a = m.get(c.f) || { f: c.f, n: c.n, l: {}, h: null, t: c.t }; m.set(c.f, { ...a, q: c.q, nar: c.nar, ropa: c.ropa, pets: c.pets, mue: c.mue, t: Math.max(a.t, c.t || 0), alta: c.alta }); } LJ = [...m.values()]; tj = Date.now(); return LJ; } finally { vaL = null; } })(); };
export const llamado = n => nombres.escrito(n);
const sinTilde = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* ---------- sesión del panel ---------- */
const SE = t => 'villa:admin:s:' + h('panel', t).slice(0, 40), MS = new Map(), galleta = r => /(?:^|;\s*)capipanel=([a-f0-9]{64})/.exec(r.headers.cookie || '')?.[1];
const quienEs = async r => { const t = galleta(r); if (!t) return null; const s = guardado ? await redis('GET', SE(t)) : MS.get(SE(t)); if (!s) return null; const [q, m] = String(s).split('|'); return await esJefe(m) ? { q, m, t } : null; };
const tarro = (r, v, s) => r.setHeader('set-cookie', `capipanel=${v}; Path=/api/sala; HttpOnly; SameSite=Strict; Max-Age=${s}${process.env.VERCEL ? '; Secure' : ''}`);
const intentos = new Map(), muchos = ip => { const n = Date.now(), v = (intentos.get(ip) || []).filter(t => n - t < 6e5); v.push(n); if (intentos.size > 2000) intentos.clear(); intentos.set(ip, v); return v.length > 15; };

/* ---------- lo que se puede hacer ---------- */
const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, frase = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const cosas = L => Array.isArray(L) ? L.slice(0, 60).filter(c => Array.isArray(c) && ['r', 'm', 'b'].includes(c[0]) && typeof c[1] === 'string' && /^[a-z]{2,12}$/.test(c[1]) && ent(c[2], 1, 99)).map(c => [c[0], c[1], c[0] === 'm' ? c[2] : 1]) : [];
class Mal extends Error { } const mal = t => { throw new Mal(t); };

export const panel = ({ gente, enviar, marcar, novedad, charla, abajo }) => {
  const de = f => [...gente.values()].filter(j => j.p.f === f), enLinea = () => [...gente].filter(([, j]) => j.p.f).map(([id, j]) => ({ id, f: j.p.f, n: j.p.n, s: j.p.s || 'mundo', d: j.desde || 0, cta: j.cta ? 1 : 0, mudo: j.mudo > Date.now() ? j.mudo : 0, l: j.p.l || {} }));
  const echar = (j, b) => { enviar(j.ws, { t: 'susp', hasta: b.hasta || 0, m: b.m || '' }); const w = j.ws; setTimeout(() => w && w.close(4005, 'suspendido'), 250); };
  /* se hace acá mismo y, si hay otro servidor con gente, también allá */
  const hacer = async o => {
    if (o.k === 'aj') { await leerAj(); const m = JSON.stringify(publico()); for (const j of gente.values()) enviar(j.ws, m); if (o.r) for (const j of gente.values()) if (j.p.f) for (const q of regaloDeTodos()) enviar(j.ws, { t: 'buz', o: q }); }
    else if (o.k === 'blo') { await leerBlo(); for (const j of gente.values()) { const b = bloqueado(j.p.f, j.cta, j.ip); if (b) echar(j, b); const m = callado(j.p.f); if (m && m !== j.mudo) enviar(j.ws, { t: 'mudo', m: Math.ceil((m - Date.now()) / 6e4), a: 1 }); if (j.p.f && (m || j.mudoA)) { j.mudo = m; j.mudoA = !!m; } } }
    else if (o.k === 'buz') { const J = de(o.f); if (J.length) for (const q of await buzon(o.f)) for (const j of J) enviar(j.ws, { t: 'buz', o: q }); }
    else if (o.k === 'echa') for (const j of de(o.f)) { enviar(j.ws, { t: 'susp', sale: 1, m: o.m || '' }); const w = j.ws; setTimeout(() => w && w.close(4005, 'afuera'), 250); }
    else if (o.k === 'nom') { for (const j of de(o.f)) { j.p.n = o.n; j.fijo = true; enviar(j.ws, { t: 'nom', r: 'es', ...(typeof o.n === 'string' ? { n: o.n, hasta: o.h || 0 } : { a: o.n }) }); marcar(j); const k = j.duenio && casas.cambiar(j.duenio, { n: o.n }); if (k) novedad(k); } }
    else if (o.k === 'dice') { const m = JSON.stringify({ t: 'aviso', m: o.m, tit: o.tit || '' }); for (const j of o.f ? de(o.f) : gente.values()) enviar(j.ws, m); }
    else if (o.k === 'casa') { if (o.de !== YO) await casas.recargar(); for (const j of gente.values()) if (j.duenio === o.o) { const c = await casas.ocupar(j.duenio, j.p.n, j.ip); if (c) { j.p.h = c; enviar(j.ws, { t: 'mia', k: c, g: casas.guardado }); novedad(c); marcar(j); } } for (const k of o.L || []) novedad(k); }
    else if (o.k === 'cta') { for (const j of gente.values()) if (j.cta === o.q) { j.cta = null; enviar(j.ws, { t: 'cta', q: 'vencida' }); } }
    else if (o.k === 'pozo') { await pozo.estado(true); if (o.nuevo) await pozo.bits(true); const m = JSON.stringify({ t: 'pz', e: pozo.publico() }); for (const j of gente.values()) enviar(j.ws, m); if (o.nuevo) for (const j of abajo()) enviar(j.ws, { t: 'pm', m: pozo.mapa() }); if (o.f) for (const j of de(o.f)) { pozo.olvidar(o.f); enviar(j.ws, { t: 'pz', e: pozo.publico(), yo: await pozo.ficha(o.f) }); } }
  };
  let hecha = Date.now(); const manda = async o => { o.de = YO; o.t = Date.now(); if (o.k === 'pozo' && o.f) await pozo.ya(o.f); await hacer(o); if (guardado) { await empuja(ORD, JSON.stringify(o), 40); await redis('HSET', 'villa:pozo', 'av', String(o.t) + YO); } };
  /* lo que ya se hizo acá (una mudanza) y falta que se enteren los otros servidores */ const afuera = async o => { if (!guardado) return; o.de = YO; o.t = Date.now(); await empuja(ORD, JSON.stringify(o), 40); await redis('HSET', 'villa:pozo', 'av', String(o.t) + YO); };
  pozo.alAvisar(async () => { const n = hecha; hecha = Date.now(); for (const o of (await lista(ORD, 40)).reverse()) if (o.t > n - 40000 && o.de !== YO && !yaHice.has(o.t + o.de)) { yaHice.add(o.t + o.de); await hacer(o); } }); const yaHice = new Set();

  const anota = (a, f, n, x) => empuja(LOG, JSON.stringify({ t: Date.now(), a, f: f || '', n: n || '', x: x || '' }), 500);
  const ficha = async f => { if (!amigos.esCodigo(f)) mal('No encuentro a ese jugador'); return (await jugadores()).find(q => q.f === f) || (await jugadores(true)).find(q => q.f === f) || (de(f)[0] ? { f, n: de(f)[0].p.n, l: de(f)[0].p.l || {}, h: de(f)[0].p.h || null, t: Date.now() } : mal('No encuentro a ese jugador')); };
  const duenioDe = async p => { const j = de(p.f)[0]; if (j?.duenio) return j.duenio; const c = p.q && resumen.get(p.q)?.r.o; if (c) return c; const o = p.h && await casas.duenio(p.h[0], p.h[1]); return o && String(o.n) === String(p.n) ? o.o : null; };
  const castigo = async (pre, L, hs, m, n) => { const b = JSON.stringify({ t: Date.now(), hasta: hs ? Date.now() + hs * 36e5 : 0, m: frase(m, 160), n }); for (const k of L) await pone(BL, pre + k, b); };

  const HACE = {
    async inicio() {
      const J = await jugadores(), E = await todo(EST), S = await salas(), n = Date.now(), D = []; for (let i = 13; i >= 0; i--) { const d = dia(n - i * DIA); D.push([d, +E.get('j:' + d) || 0, +E.get('n:' + d) || 0, +E.get('p:' + d) || 0]); } await pozo.estado();
      const den = await lista(DEN, 300); return { linea: S.reduce((a, s) => a + s.g.length, 0), portada: [...gente.values()].filter(j => !j.p.f && j.ws).length, total: J.length, cuentas: J.filter(j => j.q).length, hoy: J.filter(j => n - j.t < DIA).length, semana: J.filter(j => n - j.t < 7 * DIA).length, casas: await casas.habitantes(), naranjas: J.reduce((a, j) => a + (j.nar || 0), 0), dias: D, den: den.filter(d => !d.ok).length, bloq: [...blo.keys()].filter(k => k[0] === 'f' && vigente(k)).length, pozo: pozo.publico(), aj, guardado, paises: await paises().catch(() => []), fps: await fps7().catch(() => []) };
    },
    async linea() { return { L: (await salas()).flatMap(s => s.g) }; },
    async charla() { return { L: charla.slice(-100) }; },
    async jugadores({ q, filtro, orden, desde, ya }) {
      let L = await jugadores(!!ya); const on = new Set((await salas()).flatMap(s => s.g.map(g => g.f))), b = sinTilde(frase(q, 40)); if (b) L = L.filter(j => sinTilde(llamado(j.n)).includes(b) || j.f === b);
      if (filtro === 'cuenta') L = L.filter(j => j.q); else if (filtro === 'invitado') L = L.filter(j => !j.q); else if (filtro === 'linea') L = L.filter(j => on.has(j.f)); else if (filtro === 'bloq') L = L.filter(j => vigente('f:' + j.f) || vigente('m:' + j.f));
      const O = { ultimo: (a, b) => b.t - a.t, naranjas: (a, b) => (b.nar ?? -1) - (a.nar ?? -1), nombre: (a, b) => llamado(a.n).localeCompare(llamado(b.n), 'es'), nuevo: (a, b) => (b.alta || 0) - (a.alta || 0) }; L = L.slice().sort(O[orden] || O.ultimo); const d = ent(desde, 0, 1e6) ? desde : 0;
      return { total: L.length, desde: d, L: L.slice(d, d + 40).map(j => ({ f: j.f, n: llamado(j.n), t: j.t, q: j.q ? 1 : 0, nar: j.nar, h: j.h, on: on.has(j.f) ? 1 : 0, sus: vigente('f:' + j.f) ? 1 : 0, mudo: vigente('m:' + j.f) ? 1 : 0 })) };
    },
    async jugador({ f }) {
      const p = await ficha(f), [nom, am, bz, pz, den, log, S] = await Promise.all([nombres.mio(f), amigos.lista(f).catch(() => []), buzon(f), pozo.mirar(f), lista(DEN, 300), lista(LOG, 500), salas()]); let c = null;
      if (p.q) { const a = await ct.abrir(p.q); if (a) try { const s = JSON.parse(a.d).S; c = { v: a.v, nar: s.coins | 0, own: s.own, pets: s.pets || [], pet: s.pet || '', inv: s.inv || {}, furn: s.furn.map(x => x.k), look: s.look || {}, rec: s.rec || {}, tes: s.tes || {}, huevos: (s.huevos || []).length, pala: s.pala || 0, alta: s.alta || 0, t: s.t || 0, largo: a.d.length }; } catch { } }
      const J = de(f)[0], on = S.flatMap(s => s.g).find(g => g.f === f); return { f, n: llamado(p.n), propio: nom ? { n: nom.n, hasta: nom.hasta } : null, l: p.l, h: p.h, t: p.t, cuenta: c, amigos: am.map(a => ({ f: a[0], e: a[1], n: llamado(a[2]) })), buzon: bz, pozo: pz, on: on ? { s: on.s, d: on.d } : null, conIp: !!J, bloq: vigente('f:' + f), mudo: vigente('m:' + f), den: den.filter(d => d.a === f), log: log.filter(l => l.f === f).slice(0, 20) };
    },
    async dar({ f, n, fija, mas, menos, txt }) { const p = await ficha(f), o = {}; if (fija !== undefined && fija !== null) { if (!ent(fija, 0, 9999999)) mal('Poné un número entre 0 y 9.999.999'); o.fija = fija; } if (n) { if (!ent(n, -9999999, 9999999)) mal('Esa cantidad no sirve'); o.n = n; } const a = cosas(mas), b = cosas(menos); if (a.length) o.mas = a; if (b.length) o.menos = b; if (!Object.keys(o).length) mal('No elegiste nada'); o.txt = frase(txt, 160); await alBuzon(f, o); await manda({ k: 'buz', f }); await anota('Naranjas y cosas', f, llamado(p.n), [o.fija !== undefined ? `dejar en ${o.fija} naranjas` : '', o.n ? `${o.n > 0 ? '+' : ''}${o.n} naranjas` : '', a.length ? `dar ${a.map(c => c[1] + (c[2] > 1 ? '×' + c[2] : '')).join(', ')}` : '', b.length ? `sacar ${b.map(c => c[1]).join(', ')}` : ''].filter(Boolean).join(' · ')); },
    async cancelar({ f, id }) { const p = await ficha(f); await recibido(f, id); await anota('Canceló un envío', f, llamado(p.n)); },
    async reiniciar({ f }) { const p = await ficha(f); await alBuzon(f, { reinicia: 1 }); await manda({ k: 'buz', f }); await anota('Reinició la partida', f, llamado(p.n)); },
    async nombre({ f, n }) { const p = await ficha(f), r = await nombres.forzar(f, n); if (r.r !== 'listo') mal(r.r === 'usado' ? 'Ese nombre ya lo tiene otro' : 'Ese nombre no se puede usar: de 3 a 16 letras o números'); await amigos.cambiarPerfil(f, { n: r.n }); LJ = null; await manda({ k: 'nom', f, n: r.n }); await anota('Cambió el nombre', f, llamado(p.n), 'ahora ' + r.n); },
    async quitarNombre({ f }) { const p = await ficha(f), n = await nombres.deFabrica(f); await amigos.cambiarPerfil(f, { n }); LJ = null; await manda({ k: 'nom', f, n }); await anota('Le sacó el nombre', f, llamado(p.n), 'ahora ' + llamado(n)); },
    async permitirNombre({ f }) { const p = await ficha(f); if (!await nombres.permitir(f)) mal('Todavía no eligió un nombre propio: ya puede hacerlo'); const v = await nombres.mio(f); await manda({ k: 'nom', f, n: v.n, h: 0 }); await anota('Le dejó cambiar el nombre', f, llamado(p.n)); },
    async suspender({ f, horas, motivo, ip }) { const p = await ficha(f), hs = ent(horas, 0, 87600) ? horas : 24, n = llamado(p.n); await castigo('f:', [f], hs, motivo, n); if (p.q) await castigo('q:', [p.q], hs, motivo, n); if (ip) { const L = [...new Set(de(f).map(j => huellaIp(j.ip)))]; if (!L.length) mal('Para bloquear su conexión tiene que estar conectado. La suspensión sí quedó puesta.'); await castigo('i:', L, Math.min(hs || 168, 168), motivo, n); } await manda({ k: 'blo' }); await anota('Suspendió', f, n, (hs ? hs + ' h' : 'para siempre') + (ip ? ' y su conexión' : '') + (motivo ? ' · ' + frase(motivo, 160) : '')); },
    async perdonar({ f }) { const p = await ficha(f), n = llamado(p.n); await saca(BL, 'f:' + f); if (p.q) await saca(BL, 'q:' + p.q); const viejo = blo.get('f:' + f); for (const [k, b] of blo) if (k[0] === 'i' && b.n === (viejo?.n || n)) await saca(BL, k); await manda({ k: 'blo' }); await anota('Sacó la suspensión', f, n); },
    async silenciar({ f, horas, motivo }) { const p = await ficha(f), hs = ent(horas, 0, 87600) ? horas : 1; await castigo('m:', [f], hs, motivo, llamado(p.n)); await manda({ k: 'blo' }); await anota('Silenció', f, llamado(p.n), hs ? hs + ' h' : 'para siempre'); },
    async dejarHablar({ f }) { const p = await ficha(f); await saca(BL, 'm:' + f); await manda({ k: 'blo' }); await anota('Le dejó hablar', f, llamado(p.n)); },
    async echar({ f, motivo }) { const p = await ficha(f); await manda({ k: 'echa', f, m: frase(motivo, 160) }); await anota('Echó de la sala', f, llamado(p.n)); },
    async mensaje({ f, m }) { m = frase(m, 300); if (!m) mal('Escribí el mensaje'); const p = await ficha(f); if (de(f).length) await manda({ k: 'dice', f, m, tit: 'Mensaje de CapiWorld' }); else { await alBuzon(f, { txt: m, tit: 'Mensaje de CapiWorld' }); await manda({ k: 'buz', f }); } await anota('Mensaje', f, llamado(p.n), m); },
    async quitarAmigo({ f, a }) { const p = await ficha(f); await amigos.separar(f, a); await anota('Separó amigos', f, llamado(p.n)); },
    async sesiones({ f }) { const p = await ficha(f); if (!p.q) mal('No tiene cuenta'); await ct.cerrarTodas(p.q); await manda({ k: 'cta', q: p.q }); await anota('Cerró sus sesiones', f, llamado(p.n)); },
    async copia({ f }) { const p = await ficha(f); if (!p.q) mal('No tiene cuenta'); const a = await ct.abrir(p.q), o = JSON.parse(a.d); await anota('Bajó una copia', f, llamado(p.n)); return { S: o.S, n: llamado(p.n) }; },
    async borrar({ f, todo: t }) { const p = await ficha(f), n = llamado(p.n), o = t ? await duenioDe(p) : null; if (p.q) { await ct.borrar(p.q); resumen.delete(p.q); await manda({ k: 'cta', q: p.q }); } else if (!t) mal('No tiene cuenta'); if (t) { await manda({ k: 'echa', f, m: 'Se borró tu carpincho.' }); await privados.olvidar(f).catch(() => { }); await visitas.olvidar(f).catch(() => { }); await amigos.olvidar(f); await nombres.olvidar(f); await pozo.borrarFicha(f); await marcas.borrar(f); await vaciar(BZ(f)); if (o) { const k = await casas.liberar(o); if (k) await manda({ k: 'casa', o: '', L: [k] }); } } LJ = null; await anota(t ? 'Borró al jugador' : 'Borró la cuenta', f, n); },
    async casas({ b }) { const J = await jugadores(), c = await casas.censo(); if (!ent(b, 1, casas.BARRIOS)) return { censo: c }; return { censo: c, L: (await casas.detalle(b)).map(x => { const p = J.find(j => j.h && j.h[0] === b && j.h[1] === x.l && String(j.n) === String(x.n)); return { ...x, n: llamado(x.n), f: p?.f || null, t: p?.t || 0 }; }) }; },
    async liberarCasa({ b, l }) { const c = await casas.duenio(b, l); if (!c) mal('Ese terreno ya está libre'); await casas.liberar(c.o); await manda({ k: 'casa', o: c.o, L: [[b, l]] }); LJ = null; await anota('Liberó un terreno', '', llamado(c.n), `Barrio ${b}, terreno ${l + 1}`); },
    async mudarCasa({ f, b, l }) { const p = await ficha(f), o = await duenioDe(p); if (!o) mal('No encuentro su casa. Probá cuando esté conectado.'); if (!ent(b, 1, casas.BARRIOS) || !ent(l, 0, casas.LOTES - 1)) mal('Ese terreno no existe'); const r = await casas.llevar(o, b, l); if (r.r !== 'listo') mal(r.r === 'ocupada' ? 'Ese terreno está ocupado' : 'Todavía no tiene casa'); await amigos.cambiarPerfil(f, { h: [b, l] }); await manda({ k: 'casa', o, L: [r.antes, [b, l]] }); LJ = null; await anota('Mudó su casa', f, llamado(p.n), `al Barrio ${b}, terreno ${l + 1}`); },
    async elegirCasa({ f }) { const p = await ficha(f), o = await duenioDe(p); if (!o || !await casas.otraVez(o)) mal('No encuentro su casa. Probá cuando esté conectado.'); await alBuzon(f, { elige: 1, txt: 'Podés elegir tu parcela de nuevo.' }); await manda({ k: 'casa', o }); await manda({ k: 'buz', f }); await anota('Le dejó elegir parcela de nuevo', f, llamado(p.n)); },
    async denuncias() { return { L: await lista(DEN, 300) }; },
    async denunciaLista({ id }) { const L = await lista(DEN, 300); if (guardado) { await redis('DEL', DEN); if (L.length) await redis('RPUSH', DEN, ...L.map(d => JSON.stringify(d.id === id || id === 'todas' ? { ...d, ok: 1 } : d))); } else M.set(DEN, L.map(d => JSON.stringify(d.id === id || id === 'todas' ? { ...d, ok: 1 } : d))); },
    async borrarDenuncias() { await vaciar(DEN); await anota('Borró las denuncias'); },
    async bloqueos() { return { L: [...blo].filter(([k]) => vigente(k) && (k[0] === 'f' || k[0] === 'm')).map(([k, b]) => ({ k: k[0], f: k.slice(2), ...b })).sort((a, b) => b.t - a.t) }; },
    async codigos() { const L = []; for (const [k, v] of await todo(COD)) try { const o = JSON.parse(v); o.usos = guardado ? await redis('SCARD', 'villa:codigo:' + o.id) : mapa('villa:codigo:' + o.id).size; L.push({ k, ...o }); } catch { } return { L: L.sort((a, b) => b.t - a.t) }; },
    async crearCodigo({ c, n, mas, max, dias }) { let k = llanoCod(c || ''); if (!k) k = 'CAPI' + Array.from(randomBytes(6), b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join(''); if (k.length < 4 || k.length > 30) mal('El código lleva de 4 a 30 letras o números'); if (await lee(COD, k)) mal('Ese código ya existe'); const a = cosas(mas); if (!ent(n, 0, 9999999)) mal('Esa cantidad de naranjas no sirve'); if (!n && !a.length) mal('Elegí qué regala el código'); await pone(COD, k, JSON.stringify({ id: randomBytes(6).toString('hex'), t: Date.now(), n, mas: a, max: ent(max, 0, 1e6) ? max : 0, hasta: ent(dias, 1, 3650) ? Date.now() + dias * DIA : 0, on: 1 })); await anota('Creó un código', '', '', `${k} · ${n} naranjas${a.length ? ' y ' + a.map(q => q[1]).join(', ') : ''}`); return { k }; },
    async cambiarCodigo({ k, on, borra }) { k = llanoCod(k || ''); let o = null; try { o = JSON.parse(await lee(COD, k)); } catch { } if (!o) mal('Ese código no existe'); if (borra) { await saca(COD, k); await vaciar('villa:codigo:' + o.id); } else await pone(COD, k, JSON.stringify({ ...o, on: on ? 1 : 0 })); await anota(borra ? 'Borró un código' : on ? 'Prendió un código' : 'Apagó un código', '', '', k); },
    async ajustar(o) {
      const v = { ...aj }, T = []; if ('chat' in o) { v.chat = o.chat ? 1 : 0; T.push('chat ' + (o.chat ? 'prendido' : 'apagado')); } if ('cambios' in o) { v.cambios = o.cambios ? 1 : 0; T.push('intercambios ' + (o.cambios ? 'prendidos' : 'apagados')); }
      if ('mant' in o) { v.mant = o.mant ? { m: frase(o.mant.m, 200) || 'Estamos mejorando CapiWorld. Volvé en un ratito.' } : null; T.push(v.mant ? 'mantenimiento prendido' : 'mantenimiento apagado'); } if ('x' in o) { v.x = [1, 2, 3, 5].includes(o.x) ? o.x : 1; v.xh = v.x > 1 ? Date.now() + (ent(o.horas, 1, 720) ? o.horas : 24) * 36e5 : 0; T.push(v.x > 1 ? `naranjas ×${v.x}` : 'naranjas normales'); }
      if ('cartel' in o) { const m = o.cartel && frase(o.cartel.m, 300); v.cartel = m ? { id: randomBytes(4).toString('hex'), tit: frase(o.cartel.tit, 40), m, hasta: ent(o.cartel.dias, 1, 365) ? Date.now() + o.cartel.dias * DIA : 0 } : null; T.push(m ? 'cartel de novedades: ' + m : 'sacó el cartel'); }
      if ('regalo' in o) { if (o.regalo) { const n = ent(o.regalo.n, 0, 999999) ? o.regalo.n : 0, a = cosas(o.regalo.mas); if (!n && !a.length) mal('Elegí qué regalar'); v.regalo = { id: 't' + randomBytes(6).toString('hex'), t: Date.now(), n, mas: a, tit: '¡Un regalo para todos!', txt: frase(o.regalo.txt, 160), hasta: Date.now() + (ent(o.regalo.dias, 1, 60) ? o.regalo.dias : 7) * DIA }; T.push(`regalo para todos: ${n} naranjas${a.length ? ' y ' + a.map(q => q[1]).join(', ') : ''}`); } else { v.regalo = null; T.push('sacó el regalo para todos'); } }
      await pone(AJ, 'a', JSON.stringify(v)); await manda({ k: 'aj', r: o.regalo ? 1 : 0 }); await anota('Ajustes', '', '', T.join(' · ')); return { aj };
    },
    async anuncio({ m, tit }) { m = frase(m, 300); if (!m) mal('Escribí el mensaje'); await manda({ k: 'dice', m, tit: frase(tit, 40) || 'CapiWorld' }); await anota('Mensaje para todos', '', '', m); },
    async pozo() { await pozo.estado(true); return { e: pozo.publico(), info: pozo.capas(), aportan: await conNombre(await pozo.mejores()) }; },
    async pozoHacer({ q, k, n, f, e, c }) {
      let x = ''; if (q === 'cristales') { if (!ent(n, 1, 100000)) mal('Poné cuántos cristales'); const r = await pozo.sumarCristales(n); if (!r) mal('Ahora no hay ninguna pieza esperando cristales'); x = `+${n} cristales`; } else if (q === 'prender') { if (!await pozo.prender()) mal('Ahora no hay ninguna pieza esperando'); x = 'prendió la pieza'; } else if (q === 'abrir') { if (!await pozo.abrirYa()) mal('Primero hay que prender la pieza de la capa abierta'); x = 'abrió la capa siguiente'; }
      else if (q === 'pausa') { await pozo.pausar(!!n); x = n ? 'frenó la excavación' : 'reanudó la excavación'; } else if (q === 'nuevo') { await pozo.empezarDeNuevo(); x = 'empezó la excavación de cero'; } else if (q === 'jugador') { const p = await ficha(f); await pozo.darFicha(f, !!e, ent(c, 0, 10000) ? c : 0); await manda({ k: 'pozo', f }); return void await anota('Excavación', f, llamado(p.n), (e ? 'energía llena ' : '') + (c ? `+${c} cristales` : '')); } else mal('No se puede'); await manda({ k: 'pozo', nuevo: q === 'nuevo' ? 1 : 0 }); await anota('Excavación', '', '', x);
    },
    async historial() { return { L: await lista(LOG, 500) }; },
    async salir(_, yo, res) { if (guardado) await redis('DEL', SE(yo.t)); else MS.delete(SE(yo.t)); tarro(res, '', 0); }
  };
  const conNombre = async L => { const J = await jugadores(); return L.map(q => [...q, llamado(J.find(j => j.f === q[0])?.n)]); };
  const salas = async () => { const L = [{ g: enLinea() }]; for (const [k, v] of guardado ? await todo(SAL) : []) { if (k === YO) continue; try { const o = JSON.parse(v); if (Date.now() - o.t > 130000) { if (Date.now() - o.t > 36e5) saca(SAL, k).catch(() => { }); continue; } const v0 = new Set(L[0].g.map(g => g.f)); L.push({ g: o.g.filter(g => !v0.has(g.f)) }); } catch { } } return L; };

  const pedido = async (req, res) => {
    const fin = (c, o) => { res.statusCode = c; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(o)); }, ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0];
    try { if (!req.headers.origin || new URL(req.headers.origin).host !== (req.headers['x-forwarded-host'] || req.headers.host)) return fin(403, { e: 'origen' }); } catch { return fin(403, { e: 'origen' }); }
    let o; try { let n = 0; const P = []; for await (const p of req) { n += p.length; if (n > 20000) return fin(413, { e: 'largo' }); P.push(p); } o = JSON.parse(Buffer.concat(P)); } catch { return fin(400, { e: 'mal' }); } if (!o || typeof o !== 'object' || typeof o.a !== 'string') return fin(400, { e: 'mal' });
    try {
      if (o.a === 'nonce') return fin(200, { id: ct.CLIENTE, n: ct.nonce() });
      if (o.a === 'entrar') {
        if (muchos(ip)) return fin(429, { e: 'Demasiados intentos. Probá en unos minutos.' }); const d = await ct.comprobante(o.jwt); if (!d) return fin(403, { e: 'No se pudo comprobar la cuenta. Probá de nuevo.' }); const m = String(d.email || '').toLowerCase();
        if (d.email_verified !== true || !await esJefe(m)) return fin(403, { e: 'Esa cuenta de Google no es la de administrador.' }); const t = randomBytes(32).toString('hex'), q = ct.huella(d.sub); if (guardado) await redis('SET', SE(t), q + '|' + m, 'EX', HORAS * 3600); else MS.set(SE(t), q + '|' + m); tarro(res, t, HORAS * 3600); await anota('Entró al panel'); return fin(200, { ok: 1 });
      }
      const yo = await quienEs(req); if (!yo) return fin(401, { e: 'sesion' }); if (!Object.hasOwn(HACE, o.a)) return fin(404, { e: 'No existe' }); await listo(); const r = await HACE[o.a](o, yo, res); fin(200, r || { ok: 1 });
    } catch (e) { if (e instanceof Mal) return fin(400, { e: e.message }); console.error('panel', o.a, e.message); fin(500, { e: 'No se pudo. Probá de nuevo.' }); }
  };
  return { pedido, echar, afuera, dato: enLinea };
};
