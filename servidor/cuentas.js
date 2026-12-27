// Cuentas con Google. El juego manda el comprobante que firma Google; acá se revisa la firma y se guarda la partida.
// No se guardan correo, nombre ni foto: solo una huella del número de cuenta. El ID de cliente es público (no es una clave).
import { createHash, createHmac, createPublicKey, verify, randomBytes, timingSafeEqual } from 'node:crypto';
import { redis, guardado } from './casas.js';
export const CLIENTE = process.env.GOOGLE_CLIENT_ID || '117482200983-g8aedr9467eleur2urgmekeji2t2uto5.apps.googleusercontent.com';
const PRUEBA = !process.env.VERCEL && process.env.VILLA_PRUEBA_CLAVES; // solo para las pruebas en la compu
const CERT = 'https://www.googleapis.com/oauth2/v3/certs', SELLO = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || randomBytes(32).toString('hex');
const h = (a, b) => createHash('sha256').update(a + ':' + b).digest('hex').slice(0, 40), C = q => 'villa:cuenta:' + q, SE = t => 'villa:sesion:' + h('sesion', t), DIAS = 180 * 86400;
export const hay = () => !!CLIENTE && (guardado || !process.env.VERCEL);
/* ---------- comprobante de Google ---------- */
let claves = null, vence = 0; const bajar = async () => { if (PRUEBA) return JSON.parse(PRUEBA).keys; const r = await fetch(CERT, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw Error('claves ' + r.status); vence = Date.now() + Math.max(300, +(/max-age=(\d+)/.exec(r.headers.get('cache-control') || '')?.[1] || 3600)) * 1000; return (await r.json()).keys; };
let ultima = 0; const clave = async kid => { if (!claves || Date.now() > vence) { claves = await bajar(); ultima = Date.now(); } let k = claves.find(q => q.kid === kid); if (!k && Date.now() - ultima > 60000) { claves = await bajar(); ultima = Date.now(); k = claves.find(q => q.kid === kid); } return k; };
const firma = s => createHmac('sha256', SELLO).update('nonce:' + s).digest('hex').slice(0, 32);
export const nonce = () => { const s = Date.now().toString(36) + '.' + randomBytes(9).toString('hex'); return s + '.' + firma(s); };
const usados = new Map(); const nonceBien = async n => { const p = String(n || '').split('.'); if (p.length !== 3) return false; const f = Buffer.from(firma(p[0] + '.' + p[1])), g = Buffer.from(p[2]); if (f.length !== g.length || !timingSafeEqual(f, g) || Date.now() - parseInt(p[0], 36) > 36e5) return false; if (guardado) return await redis('SET', 'villa:nonce:' + p[1], 1, 'NX', 'EX', 3700) === 'OK'; if (usados.has(p[1])) return false; usados.set(p[1], 1); return true; };
export const verificar = async jwt => {
  if (typeof jwt !== 'string' || jwt.length > 5000) return null; const p = jwt.split('.'); if (p.length !== 3) return null; let c, d; try { c = JSON.parse(Buffer.from(p[0], 'base64url')); d = JSON.parse(Buffer.from(p[1], 'base64url')); } catch { return null; }
  if (!c || !d || c.alg !== 'RS256' || typeof c.kid !== 'string') return null; const k = await clave(c.kid); if (!k || k.kty !== 'RSA') return null;
  if (!verify('RSA-SHA256', Buffer.from(p[0] + '.' + p[1]), createPublicKey({ key: k, format: 'jwk' }), Buffer.from(p[2], 'base64url'))) return null;
  const n = Date.now() / 1000; if (!CLIENTE || d.aud !== CLIENTE || !['accounts.google.com', 'https://accounts.google.com'].includes(d.iss) || !(d.exp > n - 30) || !(d.iat < n + 300) || typeof d.sub !== 'string' || !/^\d{3,40}$/.test(d.sub)) return null;
  return await nonceBien(d.nonce) ? h('google', d.sub) : null;
};
/* ---------- partidas: se guardan con un número de versión, para no pisar algo más nuevo de otro aparato ---------- */
const M = new Map(), MS = new Map();
export const partida = d => { if (!d || typeof d !== 'object' || !d.S || d.S.v !== 1 || !Array.isArray(d.S.own) || !Array.isArray(d.S.furn) || !Array.isArray(d.S.name) || !/^[a-f0-9]{32}$/.test(d.k)) return null; const s = JSON.stringify({ S: d.S, k: d.k }); return s.length <= 36000 ? s : null; };
export const abrir = async q => { if (!guardado) { const c = M.get(q); return c ? { ...c } : null; } const a = await redis('HMGET', C(q), 'd', 'v', 'c'); return a && a[0] ? { d: a[0], v: +a[1], c: a[2] } : null; };
export const crear = async (q, d) => { const c = randomBytes(6).toString('hex'); if (!guardado) { if (M.has(q)) return null; M.set(q, { d, v: 1, c }); return c; } return await redis('EVAL', "if redis.call('EXISTS',KEYS[1])==1 then return 0 end redis.call('HSET',KEYS[1],'d',ARGV[1],'v',1,'c',ARGV[2]) return 1", 1, C(q), d, c) === 1 ? c : null; };
/* devuelve la versión nueva, 0 si hay una más nueva o null si la cuenta ya no existe */
export const guardar = async (q, v, d) => { if (!guardado) { const c = M.get(q); if (!c) return null; if (c.v !== v) return 0; c.d = d; return ++c.v; } const r = await redis('EVAL', "local v=redis.call('HGET',KEYS[1],'v') if not v then return -1 end if v~=ARGV[1] then return 0 end redis.call('HSET',KEYS[1],'d',ARGV[2],'v',v+1) return v+1", 1, C(q), String(v), d); return r === -1 ? null : r; };
export const borrar = async q => { if (guardado) await redis('DEL', C(q)); else M.delete(q); };
/* ---------- sesión: queda en el aparato; en el servidor, solo su huella ---------- */
export const sesion = async (q, c) => { const t = randomBytes(32).toString('hex'); if (guardado) await redis('SET', SE(t), q + ':' + c, 'EX', DIAS); else MS.set(SE(t), q + ':' + c); return t; };
export const deSesion = async t => { if (typeof t !== 'string' || !/^[a-f0-9]{64}$/.test(t)) return null; const s = guardado ? await redis('GETEX', SE(t), 'EX', DIAS) : MS.get(SE(t)); if (!s) return null; const [q, c] = s.split(':'), a = await abrir(q); return a && a.c === c ? { q, ...a } : null; };
export const cerrar = async t => { if (typeof t !== 'string' || !/^[a-f0-9]{64}$/.test(t)) return; if (guardado) await redis('DEL', SE(t)); else MS.delete(SE(t)); };
/* ---------- pedidos que llegan por la conexión del juego ---------- */
export const cuentas = (gente, enviar) => {
  const di = (j, q, o = {}) => enviar(j.ws, { t: 'cta', q, ...o }), tomar = (j, q) => { j.cta = q; for (const o of gente.values()) if (o !== j && o.cta === q) { o.cta = null; di(o, 'otro'); } };
  return { saluda: j => { if (hay()) di(j, 'id', { id: CLIENTE }); }, async recibe(j, o) {
    if (!hay()) return; const n = Date.now();
    if (o.cta === 'nonce') return di(j, 'nonce', { n: nonce() });
    if (o.cta === 'entrar') {
      if (n - (j.ctt || 0) < 1500) return di(j, 'despacio'); j.ctt = n; const q = await verificar(o.jwt); if (!q) return di(j, 'no'); const d = partida(o.d); let a = await abrir(q);
      if (!a) { if (!d) return di(j, 'no'); const c = await crear(q, d); if (c) { const s = await sesion(q, c); tomar(j, q); return di(j, 'nueva', { s, v: 1 }); } a = await abrir(q); if (!a) return di(j, 'error'); }
      const s = await sesion(q, a.c); tomar(j, q); return di(j, 'hay', { s, v: a.v, d: JSON.parse(a.d) });
    }
    if (o.cta === 'sesion') { const a = await deSesion(o.s); if (!a) { j.cta = null; return di(j, 'vencida'); } tomar(j, a.q); return di(j, 'ok', a.v === o.v ? { v: a.v } : { v: a.v, d: JSON.parse(a.d) }); }
    if (o.cta === 'salir') { j.cta = null; await cerrar(o.s); return di(j, 'chau'); }
    if (!j.cta) return di(j, 'sin');
    if (o.cta === 'guarda') { if (n - (j.ctg || 0) < 900) return di(j, 'despacio'); j.ctg = n; const d = partida(o.d); if (!d || !Number.isInteger(o.v)) return di(j, 'error'); const q = j.cta, v = await guardar(q, o.v, d); if (v === null) { j.cta = null; return di(j, 'vencida'); } if (v) return di(j, 'guardado', { v, i: o.i }); const a = await abrir(q); return a ? di(j, 'choca', { v: a.v, d: JSON.parse(a.d) }) : di(j, 'vencida'); }
    if (o.cta === 'borrar') { const q = j.cta; j.cta = null; await borrar(q); await cerrar(o.s); return di(j, 'borrada'); }
  } };
};
