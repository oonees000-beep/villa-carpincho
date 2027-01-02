// Cuentas con Google. El juego manda el comprobante que firma Google; acá se revisa la firma y se guarda la partida.
// No se guardan correo, nombre ni foto: solo una huella del número de cuenta. El ID de cliente es público (no es una clave).
import { createHash, createHmac, createPublicKey, verify, randomBytes, timingSafeEqual } from 'node:crypto';
import { redis, guardado } from './casas.js';
export const CLIENTE = process.env.GOOGLE_CLIENT_ID || '117482200983-g8aedr9467eleur2urgmekeji2t2uto5.apps.googleusercontent.com';
const PRUEBA = !process.env.VERCEL && process.env.VILLA_PRUEBA_CLAVES; // solo para las pruebas en la compu
const CERT = 'https://www.googleapis.com/oauth2/v3/certs', SELLO = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || randomBytes(32).toString('hex');
const h = (a, b) => createHash('sha256').update(a + ':' + b).digest('hex').slice(0, 40), C = q => 'villa:cuenta:' + q, SE = t => 'villa:sesion:' + h('sesion', t), DIAS = 180 * 86400;
/* para tener una parcela hace falta cuenta (en las pruebas de la compu se puede apagar) */
export const pide = () => hay() && !(!process.env.VERCEL && process.env.VILLA_SIN_CUENTA);
export const hay = () => !!CLIENTE && (guardado || !process.env.VERCEL);
/* ---------- comprobante de Google ---------- */
let claves = null, vence = 0; const bajar = async () => { if (PRUEBA) return JSON.parse(PRUEBA).keys; const r = await fetch(CERT, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw Error('claves ' + r.status); vence = Date.now() + Math.max(300, +(/max-age=(\d+)/.exec(r.headers.get('cache-control') || '')?.[1] || 3600)) * 1000; return (await r.json()).keys; };
let ultima = 0; const clave = async kid => { if (!claves || Date.now() > vence) { claves = await bajar(); ultima = Date.now(); } let k = claves.find(q => q.kid === kid); if (!k && Date.now() - ultima > 60000) { claves = await bajar(); ultima = Date.now(); k = claves.find(q => q.kid === kid); } return k; };
const firma = s => createHmac('sha256', SELLO).update('nonce:' + s).digest('hex').slice(0, 32);
export const nonce = () => { const s = Date.now().toString(36) + '.' + randomBytes(9).toString('hex'); return s + '.' + firma(s); };
const usados = new Map(); const nonceBien = async n => { const p = String(n || '').split('.'); if (p.length !== 3) return false; const f = Buffer.from(firma(p[0] + '.' + p[1])), g = Buffer.from(p[2]); if (f.length !== g.length || !timingSafeEqual(f, g) || Date.now() - parseInt(p[0], 36) > 36e5) return false; if (guardado) return await redis('SET', 'villa:nonce:' + p[1], 1, 'NX', 'EX', 3700) === 'OK'; if (usados.has(p[1])) return false; usados.set(p[1], 1); return true; };
/* devuelve los datos del comprobante si lo firmó Google, es para este juego y no se usó antes */
export const comprobante = async jwt => {
  if (typeof jwt !== 'string' || jwt.length > 5000) return null; const p = jwt.split('.'); if (p.length !== 3) return null; let c, d; try { c = JSON.parse(Buffer.from(p[0], 'base64url')); d = JSON.parse(Buffer.from(p[1], 'base64url')); } catch { return null; }
  if (!c || !d || c.alg !== 'RS256' || typeof c.kid !== 'string') return null; const k = await clave(c.kid); if (!k || k.kty !== 'RSA') return null;
  if (!verify('RSA-SHA256', Buffer.from(p[0] + '.' + p[1]), createPublicKey({ key: k, format: 'jwk' }), Buffer.from(p[2], 'base64url'))) return null;
  const n = Date.now() / 1000; if (!CLIENTE || d.aud !== CLIENTE || !['accounts.google.com', 'https://accounts.google.com'].includes(d.iss) || !(d.exp > n - 30) || !(d.iat < n + 300) || typeof d.sub !== 'string' || !/^\d{3,40}$/.test(d.sub)) return null;
  return await nonceBien(d.nonce) ? d : null;
};
export const huella = sub => h('google', sub), verificar = async jwt => { const d = await comprobante(jwt); return d && huella(d.sub); };
/* ---------- partidas: se guardan con un número de versión, para no pisar algo más nuevo de otro aparato ---------- */
const M = new Map(), MS = new Map();
export const partida = d => { if (!d || typeof d !== 'object' || !d.S || d.S.v !== 1 || !Array.isArray(d.S.own) || !Array.isArray(d.S.furn) || !Array.isArray(d.S.name) || !/^[a-f0-9]{32}$/.test(d.k)) return null; const s = JSON.stringify({ S: d.S, k: d.k }); return s.length <= 36000 ? s : null; };
export const abrir = async (q, w) => { if (!guardado) { const c = M.get(q); return c ? { ...c, m: c['m:' + w] || 0 } : null; } const a = await redis('HMGET', C(q), 'd', 'v', 'c', 'w', 'm:' + (w || '')); return a && a[0] ? { d: a[0], v: +a[1], c: a[2], w: a[3] || null, m: +a[4] || 0 } : null; };
export const crear = async (q, d) => { const c = randomBytes(6).toString('hex'); if (!guardado) { if (M.has(q)) return null; M.set(q, { d, v: 1, c }); return c; } return await redis('EVAL', "if redis.call('EXISTS',KEYS[1])==1 then return 0 end redis.call('HSET',KEYS[1],'d',ARGV[1],'v',1,'c',ARGV[2]) return 1", 1, C(q), d, c) === 1 ? c : null; };
/* devuelve la versión nueva, 0 si hay una más nueva de otro aparato o null si la cuenta ya no existe.
   w dice qué aparato guardó último: si fue este mismo, sigue de largo aunque no le haya llegado la confirmación (pasa al cerrar el juego). t es la hora de la partida, por si dos guardados del mismo aparato llegan cruzados, y m:<aparato>, la última hora que guardó cada uno */
export const quien = t => SE(t).slice(-16); const hora = d => { try { const t = JSON.parse(d).S.t; return Number.isFinite(t) ? Math.round(t) : 0; } catch { return 0; } };
export const guardar = async (q, v, d, w = '') => { const t = hora(d); if (!guardado) { const c = M.get(q); if (!c) return null; if (c.v !== v) { if (!w || c.w !== w) return 0; if (t < (c.t || 0)) return c.v; } c.d = d; c.w = w; c.t = c['m:' + w] = t; return ++c.v; } const r = await redis('EVAL', "local v=redis.call('HGET',KEYS[1],'v') if not v then return -1 end if v~=ARGV[1] then if ARGV[3]=='' or redis.call('HGET',KEYS[1],'w')~=ARGV[3] then return 0 end if tonumber(ARGV[4])<tonumber(redis.call('HGET',KEYS[1],'t') or '0') then return tonumber(v) end end redis.call('HSET',KEYS[1],'d',ARGV[2],'v',v+1,'w',ARGV[3],'t',ARGV[4],'m:'..ARGV[3],ARGV[4]) return v+1", 1, C(q), String(v), d, w, String(t)); return r === -1 ? null : r; };
export const borrar = async q => { if (guardado) await redis('DEL', C(q)); else M.delete(q); };
/* ---------- para el panel de administración ---------- */
export const todas = async () => { if (!guardado) return [...M].map(([q, c]) => [q, String(c.v)]); const K = new Set(); let i = '0'; do { const [s, L] = await redis('SCAN', i, 'MATCH', 'villa:cuenta:*', 'COUNT', 1000); i = String(s); for (const k of L) K.add(k); } while (i !== '0'); const A = [...K], R = []; for (let n = 0; n < A.length; n += 400) { const L = A.slice(n, n + 400), v = await redis('EVAL', "local r={} for i,k in ipairs(KEYS) do r[i]=redis.call('HGET',k,'v') or '' end return r", L.length, ...L); L.forEach((k, j) => { if (v[j]) R.push([k.slice(13), String(v[j])]); }); } return R; };
export const partidas = async L => { if (!guardado) return L.map(q => [q, String(M.get(q).v), M.get(q).d]); const r = await redis('EVAL', "local r={} for i,k in ipairs(KEYS) do local a=redis.call('HMGET',k,'v','d') r[i*2-1]=a[1] or '' r[i*2]=a[2] or '' end return r", L.length, ...L.map(C)); return L.map((q, i) => [q, String(r[i * 2]), r[i * 2 + 1]]).filter(a => a[2]); };
export const cerrarTodas = async q => { const c = randomBytes(6).toString('hex'); if (guardado) await redis('EVAL', "if redis.call('EXISTS',KEYS[1])==1 then redis.call('HSET',KEYS[1],'c',ARGV[1]) end return 1", 1, C(q), c); else if (M.has(q)) M.get(q).c = c; };
/* ---------- sesión: queda en el aparato; en el servidor, solo su huella ---------- */
export const sesion = async (q, c) => { const t = randomBytes(32).toString('hex'); if (guardado) await redis('SET', SE(t), q + ':' + c, 'EX', DIAS); else MS.set(SE(t), q + ':' + c); return t; };
export const deSesion = async t => { if (typeof t !== 'string' || !/^[a-f0-9]{64}$/.test(t)) return null; const s = guardado ? await redis('GETEX', SE(t), 'EX', DIAS) : MS.get(SE(t)); if (!s) return null; const [q, c] = s.split(':'), a = await abrir(q, quien(t)); return a && a.c === c ? { q, ...a } : null; };
export const cerrar = async t => { if (typeof t !== 'string' || !/^[a-f0-9]{64}$/.test(t)) return; if (guardado) await redis('DEL', SE(t)); else MS.delete(SE(t)); };
/* ---------- pedidos que llegan por la conexión del juego ---------- */
export const cuentas = (gente, enviar, alEntrar = () => { }) => {
  const di = (j, q, o = {}) => enviar(j.ws, { t: 'cta', q, ...o }), tomar = (j, q) => { j.cta = q; alEntrar(j); for (const o of gente.values()) if (o !== j && o.cta === q) { o.cta = null; di(o, 'otro'); } };
  return { saluda: j => { if (hay()) di(j, 'id', { id: CLIENTE }); }, async recibe(j, o) {
    if (!hay()) return; const n = Date.now();
    if (o.cta === 'nonce') return di(j, 'nonce', { n: nonce() });
    if (o.cta === 'entrar') {
      if (n - (j.ctt || 0) < 1500) return di(j, 'despacio'); j.ctt = n; const q = await verificar(o.jwt); if (!q) return di(j, 'no'); const d = partida(o.d); let a = await abrir(q);
      if (!a) { if (!d) return di(j, 'no'); const c = await crear(q, d); if (c) { const s = await sesion(q, c); j.ctw = quien(s); tomar(j, q); return di(j, 'nueva', { s, v: 1 }); } a = await abrir(q); if (!a) return di(j, 'error'); }
      /* ese Google ya tiene la partida de otra persona (o de otro comienzo) y acá hay una empezada: no se entra, no se pisa nada ni se le cierra la sesión a nadie. Solo se avisa */
      const b = JSON.parse(a.d); j.ctq = null; if (o.n && d && o.d.S.in && o.d.k !== b.k) { j.ctq = { q, t: n }; return di(j, 'ocupada', { p: { n: b.S.apodo || b.S.name, c: b.S.coins | 0, r: b.S.own.length, m: (b.S.pets || []).length, t: b.S.t || 0 } }); }
      const s = await sesion(q, a.c); j.ctw = quien(s); tomar(j, q); return di(j, 'hay', { s, v: a.v, d: b });
    }
    /* después del aviso, la persona prefiere dejar la partida de este aparato y abrir la de su Google */
    if (o.cta === 'abrir') { const e = j.ctq; j.ctq = null; if (!e || n - e.t > 6e5) return di(j, 'no'); const a = await abrir(e.q); if (!a) return di(j, 'error'); const s = await sesion(e.q, a.c); j.ctw = quien(s); tomar(j, e.q); return di(j, 'hay', { s, v: a.v, d: JSON.parse(a.d), x: 1 }); }
    if (o.cta === 'sesion') { const a = await deSesion(o.s); if (!a) { j.cta = null; return di(j, 'vencida'); } tomar(j, a.q); j.ctw = quien(o.s); /* si lo último lo guardó este mismo aparato, lo que tiene acá es igual o más nuevo */ return di(j, 'ok', a.v === o.v || a.w === j.ctw ? { v: a.v } : { v: a.v, d: JSON.parse(a.d), m: a.m }); }
    if (o.cta === 'salir') { j.cta = null; await cerrar(o.s); return di(j, 'chau'); }
    if (!j.cta) return di(j, 'sin');
    if (o.cta === 'guarda') { if (n - (j.ctg || 0) < 900) return di(j, 'despacio'); j.ctg = n; const d = partida(o.d); if (!d || !Number.isInteger(o.v)) return di(j, 'error'); const q = j.cta, v = await guardar(q, o.v, d, j.ctw); if (v === null) { j.cta = null; return di(j, 'vencida'); } if (v) return di(j, 'guardado', { v, i: o.i }); const a = await abrir(q); return a ? di(j, 'choca', { v: a.v, d: JSON.parse(a.d) }) : di(j, 'vencida'); }
    if (o.cta === 'borrar') { const q = j.cta; j.cta = null; await borrar(q); await cerrar(o.s); return di(j, 'borrada'); }
  } };
};
/* ---------- guardado al salir ---------- cuando se cierra o se minimiza el juego, el navegador manda la partida por acá: la conexión en vivo puede cortarse antes de terminar */
export const alSalir = async (req, res) => {
  const fin = c => { res.statusCode = c; res.setHeader('cache-control', 'no-store'); res.end(); }; try { if (!hay() || !req.headers.origin || new URL(req.headers.origin).host !== (req.headers['x-forwarded-host'] || req.headers.host)) return fin(403); } catch { return fin(403); }
  let n = 0; const P = []; try { for await (const p of req) { n += p.length; if (n > 60000) return fin(413); P.push(p); } const o = JSON.parse(Buffer.concat(P)), d = partida(o.d); if (!d || !Number.isInteger(o.v)) return fin(400); const a = await deSesion(o.s); if (!a) return fin(401); const v = await guardar(a.q, o.v, d, quien(o.s)); return fin(v ? 204 : 409); } catch { return fin(400); }
};
