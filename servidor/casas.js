// Terrenos de los barrios: 99 barrios de 25. Se guardan en Redis (Upstash) si está conectado; si no, duran lo que dure el servidor
// y cada jugador vuelve a ocupar el suyo cuando entra. Cada casa ocupa un terreno. Hubo casas de 2 o 3 terrenos:
// los que sobran ({o, m: 'barrio-terreno'}) se liberan cuando entra el dueño.
export const BARRIOS = 99, LOTES = 25;
const URL_R = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, CLAVE = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN, H = 'villa:casas';
export const guardado = !!(URL_R && CLAVE);
export const redis = async (...c) => { const r = await fetch(URL_R, { method: 'POST', headers: { authorization: `Bearer ${CLAVE}` }, body: JSON.stringify(c), signal: AbortSignal.timeout(4000) }); const j = await r.json(); if (!r.ok || j.error) throw Error(j.error || r.status); return j.result; };
const casas = new Map(), deQuien = new Map(), id = (b, l) => b + '-' + l; let cargado = null, cola = Promise.resolve(); const porIp = new Map();
const meter = (k, c) => { casas.set(k, c); if (!c.m) deQuien.set(c.o, k); };
const cargar = () => cargado ??= (async () => { if (!guardado) return; const a = await redis('HGETALL', H); for (let i = 0; i < a.length; i += 2) try { const c = JSON.parse(a[i + 1]); if (/^\d+-\d+$/.test(a[i]) && c.o) meter(a[i], c); } catch { } })().catch(e => { cargado = null; throw e; });
const num = (v, a, b) => Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v)) * 100) / 100 : 0;
/* cada mueble: [cuál, x, z, giro de 0 a 7] medido desde el centro del terreno */
export const muebles = f => Array.isArray(f) ? f.slice(0, 25).filter(m => Array.isArray(m) && typeof m[0] === 'string' && /^[a-z]{2,12}$/.test(m[0])).map(m => [m[0], num(m[1], -3.4, 3.4), num(m[2], -2.6, 2.6), Number.isInteger(m[3]) ? (m[3] % 8 + 8) % 8 : 0, /* los peces de la pecera */ ...(m[0] === 'pecera' && typeof m[4] === 'string' && /^[mtsldc]{1,5}$/.test(m[4]) ? [m[4]] : [])]) : [];
const color = c => Number.isInteger(c) && c >= 0 && c < 6 ? c : 0;
const partes = k => k.split('-').map(Number);
/* la puerta (a): 0 entra cualquiera, 1 amigos e invitados, 2 solo invitados, 3 nadie más que el dueño. i: códigos de los invitados; y: código público del dueño */
const acceso = a => Number.isInteger(a) && a >= 0 && a < 4 ? a : 0, invitados = i => Array.isArray(i) ? [...new Set(i.filter(f => typeof f === 'string' && /^[2-9a-hjkmnp-z]{8}$/.test(f)))].slice(0, 50) : [];
const puede = (c, f, S) => !c.a || !!f && (f === c.y || c.a < 3 && !!c.i?.includes(f) || c.a === 1 && !!S?.has(c.y));
/* mismo orden que LOTES en fuente/barrio.js */
const SITIOS = (() => { const L = []; for (let i = -6; i <= 6; i++) { L.push([i * 10.4, -7]); if (i) L.push([i * 10.4, 19.4]); } return L.sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]) || a[1] - b[1] || a[0] - b[0]); })();
const enFila = f => { const r = cola.catch(() => { }).then(f); cola = r.catch(() => { }); return r; };
/* reserva una clave: si otro servidor la tomó antes, la anota y avisa que no */
const tomar = async (k, c) => { if (casas.has(k)) return false; if (guardado && !await redis('HSETNX', H, k, JSON.stringify(c))) { try { meter(k, JSON.parse(await redis('HGET', H, k))); } catch { } return false; } meter(k, c); return true; };
const dejar = async k => { casas.delete(k); if (guardado) await redis('HDEL', H, k).catch(() => { }); };
const mezclar = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
const achicar = async k => { const c = casas.get(k); if (!c.p) return; delete c.p; c.f = muebles(c.f); for (const [q, x] of [...casas]) if (x.m === k) await dejar(q); escribir(k); };
/* cada dueño tiene una sola casa. Los barrios se llenan en orden (1, 2, 3…) y adentro del barrio toca un terreno al azar */
export const ocupar = (o, n, ip, antes, nueva = true) => enFila(async () => {
  await cargar(); let k = deQuien.get(o); if (k) { const c = casas.get(k); if (n && String(n) !== String(c.n)) { c.n = n; escribir(k); } await achicar(k); return partes(k); }
  if (!nueva) return null; // sin cuenta no toca parcela; quien ya tenía una la conserva
  const q = porIp.get(ip) || 0; if (q >= 30) return null; const c = { o, n: n || [0, 0, 1], f: muebles(antes?.f), c: color(antes?.c), a: acceso(antes?.a), i: invitados(antes?.i) }, L = [], int = Number.isInteger;
  if (!guardado && int(antes?.b) && int(antes?.l) && antes.b > 0 && antes.b <= BARRIOS && antes.l >= 0 && antes.l < LOTES) L.push([antes.b, antes.l]);
  for (let b = 1; b <= BARRIOS; b++) L.push(...mezclar(Array.from({ length: LOTES }, (_, l) => [b, l]).filter(([, l]) => !casas.has(id(b, l)))));
  for (const [b, l] of L) { k = id(b, l); if (!await tomar(k, c)) continue; porIp.set(ip, q + 1); return [b, l]; }
  return null;
});
/* el dueño elige su terreno una sola vez (q: ya eligió). El que le había tocado al entrar queda libre */
export const reclamar = (o, b, l) => enFila(async () => {
  await cargar(); const k = deQuien.get(o); if (!k) return { r: 'nada' }; const c = casas.get(k), v = id(b, l); if (c.q) return { r: 'ya', k: partes(k) };
  if (v === k) { c.q = 1; escribir(k); return { r: 'listo', k: [b, l], antes: null }; } if (!await tomar(v, { ...c, q: 1 })) return { r: 'ocupada' };
  deQuien.set(o, v); await dejar(k); return { r: 'listo', k: [b, l], antes: partes(k) };
});
const pend = new Map(); const escribir = k => { if (!guardado || pend.has(k)) return; pend.set(k, setTimeout(() => { pend.delete(k); if (casas.has(k)) redis('HSET', H, k, JSON.stringify(casas.get(k))).catch(() => { }); }, 1200)); };
export const cambiar = (o, d) => { const k = deQuien.get(o); if (!k) return null; const c = casas.get(k); if (d.f) c.f = muebles(d.f); if (d.c !== undefined) c.c = color(d.c); if (d.n) c.n = d.n; escribir(k); return partes(k); };
/* lo que ve cada uno: si está cerrada para él, no le llega nada de lo que hay adentro. f: su código; S: los códigos de sus amigos */
const ver = (c, f, S) => { if (!c.a) return [c.n, c.f, c.c]; const si = puede(c, f, S); return [c.n, si ? c.f : [], c.c, c.a, si ? 1 : 0]; };
export const una = (b, l, f, S) => { const c = casas.get(id(b, l)); return c && !c.m ? ver(c, f, S) : null; };
export const barrio = async (b, f, S) => { await cargar(); const L = []; for (let l = 0; l < LOTES; l++) { const c = una(b, l, f, S); if (c) L.push([l, ...c]); } return L; };
/* ---------- la puerta ---------- */
export const cerrada = (b, l) => !!casas.get(id(b, l))?.a;
export const firmar = (o, y) => { const k = deQuien.get(o), c = k && casas.get(k); if (c && c.y !== y) { c.y = y; escribir(k); } };
export const puerta = o => { const c = casas.get(deQuien.get(o)); return c ? { a: c.a | 0, i: c.i || [] } : null; };
export const cambiarPuerta = (o, d) => { const k = deQuien.get(o), c = k && casas.get(k); if (!c) return null; if (d.a !== undefined) c.a = acceso(d.a); if (d.invita && !(c.i ||= []).includes(d.invita)) c.i = invitados([d.invita, ...c.i]); if (d.echa) c.i = (c.i || []).filter(f => f !== d.echa); escribir(k); return partes(k); };
export const deCodigo = f => { for (const [k, c] of casas) if (c.y === f && !c.m) return partes(k); return null; };
/* si está parado adentro de una casa donde no puede estar, devuelve la vereda de esa casa */
export const afuera = (b, x, z, f, S) => { const l = SITIOS.findIndex(q => Math.abs(x - q[0]) < 4.4 && Math.abs(z - q[1]) < 3.5), c = l >= 0 && casas.get(id(b, l)); return c && !c.m && !puede(c, f, S) ? [SITIOS[l][0], SITIOS[l][1] + 4.4] : null; };
export const censo = async () => { await cargar(); const n = Array(BARRIOS).fill(0); for (const k of casas.keys()) n[partes(k)[0] - 1]++; return n; };
export const habitantes = async () => { await cargar(); return deQuien.size; };
/* ---------- para el panel de administración ---------- */
export const recargar = () => { casas.clear(); deQuien.clear(); cargado = null; return cargar(); };
export const duenio = async (b, l) => { await cargar(); const c = casas.get(id(b, l)); return c && !c.m ? { o: c.o, n: c.n } : null; };
export const detalle = async b => { await cargar(); const L = []; for (let l = 0; l < LOTES; l++) { const c = casas.get(id(b, l)); if (c && !c.m) L.push({ l, n: c.n, m: muebles(c.f).length, q: c.q ? 1 : 0 }); } return L; };
export const liberar = o => enFila(async () => { await cargar(); const k = deQuien.get(o); if (!k) return null; clearTimeout(pend.get(k)); pend.delete(k); deQuien.delete(o); await dejar(k); return partes(k); });
export const llevar = (o, b, l) => enFila(async () => { await cargar(); const k = deQuien.get(o), v = id(b, l); if (!k) return { r: 'nada' }; if (v === k) return { r: 'listo', antes: partes(k) }; const c = casas.get(k); if (!await tomar(v, { ...c, q: 1 })) return { r: 'ocupada' }; deQuien.set(o, v); clearTimeout(pend.get(k)); pend.delete(k); await dejar(k); return { r: 'listo', antes: partes(k) }; });
export const otraVez = async o => { await cargar(); const k = deQuien.get(o); if (!k) return false; const c = casas.get(k); delete c.q; escribir(k); return true; };
