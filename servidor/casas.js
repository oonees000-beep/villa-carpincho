// Terrenos de los barrios: 10 barrios de 25. Se guardan en Redis (Upstash) si está conectado; si no, duran lo que dure el servidor
// y cada jugador vuelve a ocupar el suyo cuando entra.
export const BARRIOS = 10, LOTES = 25;
const URL_R = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, CLAVE = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN, H = 'villa:casas';
export const guardado = !!(URL_R && CLAVE);
export const redis = async (...c) => { const r = await fetch(URL_R, { method: 'POST', headers: { authorization: `Bearer ${CLAVE}` }, body: JSON.stringify(c), signal: AbortSignal.timeout(4000) }); const j = await r.json(); if (!r.ok || j.error) throw Error(j.error || r.status); return j.result; };
const casas = new Map(), deQuien = new Map(), id = (b, l) => b + '-' + l; let cargado = null, cola = Promise.resolve(); const porIp = new Map();
const meter = (k, c) => { casas.set(k, c); deQuien.set(c.o, k); };
const cargar = () => cargado ??= (async () => { if (!guardado) return; const a = await redis('HGETALL', H); for (let i = 0; i < a.length; i += 2) try { const c = JSON.parse(a[i + 1]); if (/^\d+-\d+$/.test(a[i]) && c.o) meter(a[i], c); } catch { } })().catch(e => { cargado = null; throw e; });
const num = (v, a, b) => Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v)) * 100) / 100 : 0;
export const muebles = f => Array.isArray(f) ? f.slice(0, 16).filter(m => Array.isArray(m) && typeof m[0] === 'string' && /^[a-z]{2,12}$/.test(m[0])).map(m => [m[0], num(m[1], -3.4, 3.4), num(m[2], -2.6, 2.6)]) : [];
const color = c => Number.isInteger(c) && c >= 0 && c < 6 ? c : 0;
const partes = k => k.split('-').map(Number);
/* cada dueño tiene un solo terreno; los nuevos llenan primero el barrio 1, después el 2… */
export const ocupar = (o, n, ip, antes) => cola = cola.catch(() => { }).then(async () => {
  await cargar(); let k = deQuien.get(o); if (k) { const c = casas.get(k); if (n && String(n) !== String(c.n)) { c.n = n; escribir(k); } return partes(k); }
  const q = porIp.get(ip) || 0; if (q >= 6) return null; const c = { o, n: n || [0, 0, 1], f: muebles(antes?.f), c: color(antes?.c) }, L = [];
  if (!guardado && Number.isInteger(antes?.b) && Number.isInteger(antes?.l) && antes.b > 0 && antes.b <= BARRIOS && antes.l >= 0 && antes.l < LOTES) L.push([antes.b, antes.l]);
  for (let b = 1; b <= BARRIOS; b++) for (let l = 0; l < LOTES; l++) L.push([b, l]);
  for (const [b, l] of L) { k = id(b, l); if (casas.has(k)) continue; if (guardado && !await redis('HSETNX', H, k, JSON.stringify(c))) { try { meter(k, JSON.parse(await redis('HGET', H, k))); } catch { } continue; } meter(k, c); porIp.set(ip, q + 1); return [b, l]; }
  return null;
});
const pend = new Map(); const escribir = k => { if (!guardado || pend.has(k)) return; pend.set(k, setTimeout(() => { pend.delete(k); redis('HSET', H, k, JSON.stringify(casas.get(k))).catch(() => { }); }, 1200)); };
export const cambiar = (o, d) => { const k = deQuien.get(o); if (!k) return null; const c = casas.get(k); if (d.f) c.f = muebles(d.f); if (d.c !== undefined) c.c = color(d.c); if (d.n) c.n = d.n; escribir(k); return partes(k); };
const ver = c => [c.n, c.f, c.c];
export const una = (b, l) => { const c = casas.get(id(b, l)); return c ? ver(c) : null; };
export const barrio = async b => { await cargar(); const L = []; for (let l = 0; l < LOTES; l++) { const c = casas.get(id(b, l)); if (c) L.push([l, ...ver(c)]); } return L; };
export const censo = async () => { await cargar(); const n = Array(BARRIOS).fill(0); for (const k of casas.keys()) n[partes(k)[0] - 1]++; return n; };
