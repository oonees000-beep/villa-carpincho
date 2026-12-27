// Terrenos de los barrios: 99 barrios de 25. Se guardan en Redis (Upstash) si está conectado; si no, duran lo que dure el servidor
// y cada jugador vuelve a ocupar el suyo cuando entra. Una casa puede ocupar 1, 2 o 3 terrenos pegados: los datos van en el
// principal y los demás solo apuntan a él ({o, m: 'barrio-terreno'}).
export const BARRIOS = 99, LOTES = 25, MAYOR = 3;
const URL_R = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, CLAVE = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN, H = 'villa:casas';
export const guardado = !!(URL_R && CLAVE);
export const redis = async (...c) => { const r = await fetch(URL_R, { method: 'POST', headers: { authorization: `Bearer ${CLAVE}` }, body: JSON.stringify(c), signal: AbortSignal.timeout(4000) }); const j = await r.json(); if (!r.ok || j.error) throw Error(j.error || r.status); return j.result; };
/* mismos lugares que en el juego (fuente/barrio.js): columna y lado de la calle de cada terreno */
export const PLANO = (() => { const L = []; for (let i = -6; i <= 6; i++) { L.push([i, -1]); if (i) L.push([i, 1]); } return L.sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]) || a[1] - b[1] || a[0] - b[0]); })();
const enPlano = (c, s) => PLANO.findIndex(q => q[0] === c && q[1] === s);
const casas = new Map(), deQuien = new Map(), id = (b, l) => b + '-' + l; let cargado = null, cola = Promise.resolve(); const porIp = new Map();
const meter = (k, c) => { casas.set(k, c); if (!c.m) deQuien.set(c.o, k); };
const cargar = () => cargado ??= (async () => { if (!guardado) return; const a = await redis('HGETALL', H); for (let i = 0; i < a.length; i += 2) try { const c = JSON.parse(a[i + 1]); if (/^\d+-\d+$/.test(a[i]) && c.o) meter(a[i], c); } catch { } })().catch(e => { cargado = null; throw e; });
const num = (v, a, b) => Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v)) * 100) / 100 : 0;
/* cada mueble: [cuál, x, z, giro de 0 a 7] medido desde el centro del terreno */
export const muebles = (f, n = 1) => Array.isArray(f) ? f.slice(0, 9 + n * 16).filter(m => Array.isArray(m) && typeof m[0] === 'string' && /^[a-z]{2,12}$/.test(m[0])).map(m => [m[0], num(m[1], -3.4 - 5.2 * (n - 1), 3.4 + 5.2 * (n - 1)), num(m[2], -2.6, 2.6), Number.isInteger(m[3]) ? (m[3] % 8 + 8) % 8 : 0]) : [];
const color = c => Number.isInteger(c) && c >= 0 && c < 6 ? c : 0;
const partes = k => k.split('-').map(Number), lotes = (k, c) => c.p || [partes(k)[1]];
const enFila = f => { const r = cola.catch(() => { }).then(f); cola = r.catch(() => { }); return r; };
/* reserva una clave: si otro servidor la tomó antes, la anota y avisa que no */
const tomar = async (k, c) => { if (casas.has(k)) return false; if (guardado && !await redis('HSETNX', H, k, JSON.stringify(c))) { try { meter(k, JSON.parse(await redis('HGET', H, k))); } catch { } return false; } meter(k, c); return true; };
const dejar = async k => { casas.delete(k); if (guardado) await redis('HDEL', H, k).catch(() => { }); };
const mezclar = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
const casaDe = k => ({ k: partes(k), p: lotes(k, casas.get(k)) });
/* cada dueño tiene una sola casa. Los barrios se llenan en orden (1, 2, 3…) y adentro del barrio toca un terreno al azar */
export const ocupar = (o, n, ip, antes) => enFila(async () => {
  await cargar(); let k = deQuien.get(o); if (k) { const c = casas.get(k); if (n && String(n) !== String(c.n)) { c.n = n; escribir(k); } return casaDe(k); }
  const q = porIp.get(ip) || 0; if (q >= 6) return null; const c = { o, n: n || [0, 0, 1], f: muebles(antes?.f), c: color(antes?.c) }, L = [], int = Number.isInteger;
  if (!guardado && int(antes?.b) && int(antes?.l) && antes.b > 0 && antes.b <= BARRIOS && antes.l >= 0 && antes.l < LOTES) L.push([antes.b, antes.l]);
  for (let b = 1; b <= BARRIOS; b++) L.push(...mezclar(Array.from({ length: LOTES }, (_, l) => [b, l]).filter(([, l]) => !casas.has(id(b, l)))));
  for (const [b, l] of L) { k = id(b, l); if (!await tomar(k, c)) continue; porIp.set(ip, q + 1);
    if (!guardado && b === antes?.b && Array.isArray(antes.p) && antes.p.length > 1 && antes.p.length <= MAYOR && antes.p.includes(l) && seguidos(antes.p)) { const X = antes.p.filter(x => x !== l); if (X.every(x => !casas.has(id(b, x)))) { for (const x of X) await tomar(id(b, x), { o, m: k }); c.p = porColumna(antes.p); c.f = muebles(antes.f, c.p.length); } }
    return casaDe(k); }
  return null;
});
const porColumna = p => p.slice().sort((a, b) => PLANO[a][0] - PLANO[b][0]);
const seguidos = p => { if (new Set(p).size !== p.length || !p.every(l => Number.isInteger(l) && PLANO[l])) return false; const q = porColumna(p).map(l => PLANO[l]); return q.every((a, i) => !i || (a[1] === q[0][1] && a[0] === q[i - 1][0] + 1)); };
/* todas las formas de tener n terrenos pegados que cumplan una condición */
const tiras = (n, vale) => { const R = []; for (const s of [-1, 1]) for (let c = -6; c + n - 1 <= 6; c++) { const p = Array.from({ length: n }, (_, i) => enPlano(c + i, s)); if (p.every(l => l >= 0 && vale(l))) R.push(p); } return R; };
/* agranda la casa: si al lado hay lugar se queda donde está; si no, se muda al primer barrio con lugar */
export const ampliar = (o, n) => enFila(async () => {
  await cargar(); const k = deQuien.get(o); if (!k) return { r: 'nada' }; const c = casas.get(k), [b, l] = partes(k), ya = lotes(k, c); if (!Number.isInteger(n) || n < 2 || n > MAYOR || n <= ya.length) return { r: 'nada' };
  for (const p of tiras(n, x => ya.includes(x) || !casas.has(id(b, x))).filter(p => ya.every(x => p.includes(x)))) {
    const T = []; let bien = true; for (const x of p) if (!ya.includes(x)) { if (await tomar(id(b, x), { o, m: k })) T.push(id(b, x)); else { bien = false; break; } }
    if (!bien) { for (const t of T) await dejar(t); continue; } c.p = p; if (guardado) await redis('HSET', H, k, JSON.stringify(c)); return { r: 'ok', ...casaDe(k), antes: null }; }
  for (let B = 1; B <= BARRIOS; B++) for (const p of mezclar(tiras(n, x => !casas.has(id(B, x))))) {
    const nk = id(B, p[0]), nc = { ...c, p }, T = []; let bien = true; deQuien.delete(o);
    for (const x of p) { const t = id(B, x); if (await tomar(t, x === p[0] ? nc : { o, m: nk })) T.push(t); else { bien = false; break; } }
    if (!bien) { for (const t of T) await dejar(t); deQuien.set(o, k); continue; }
    const pe = pend.get(k); if (pe) { clearTimeout(pe); pend.delete(k); } for (const x of ya) await dejar(id(b, x)); return { r: 'ok', ...casaDe(nk), antes: b }; }
  return { r: 'lleno' };
});
const pend = new Map(); const escribir = k => { if (!guardado || pend.has(k)) return; pend.set(k, setTimeout(() => { pend.delete(k); if (casas.has(k)) redis('HSET', H, k, JSON.stringify(casas.get(k))).catch(() => { }); }, 1200)); };
export const cambiar = (o, d) => { const k = deQuien.get(o); if (!k) return null; const c = casas.get(k); if (d.f) c.f = muebles(d.f, lotes(k, c).length); if (d.c !== undefined) c.c = color(d.c); if (d.n) c.n = d.n; escribir(k); return partes(k); };
const ver = (k, c) => [c.n, c.f, c.c, lotes(k, c)];
export const una = (b, l) => { const k = id(b, l), c = casas.get(k); return c && !c.m ? ver(k, c) : null; };
export const barrio = async b => { await cargar(); const L = []; for (let l = 0; l < LOTES; l++) { const c = una(b, l); if (c) L.push([l, ...c]); } return L; };
export const censo = async () => { await cargar(); const n = Array(BARRIOS).fill(0); for (const k of casas.keys()) n[partes(k)[0] - 1]++; return n; };
export const habitantes = async () => { await cargar(); return deQuien.size; };
