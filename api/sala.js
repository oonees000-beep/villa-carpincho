// Sala en vivo de Villa Carpincho: reparte dónde está cada jugador, qué lleva puesto y qué frase o gesto eligió.
// Nombres y gestos viajan como números y se comprueban acá. El chat pasa por un filtro y no se guarda.
import http from 'node:http';
import { createHash } from 'node:crypto';
import { WebSocketServer } from 'ws';
import * as casas from '../servidor/casas.js';
import * as nombres from '../servidor/nombres.js';
import * as amigos from '../servidor/amigos.js';
import * as pozo from '../servidor/pozo.js';

const LUGARES = new Set(['mundo', 'tienda', 'club', 'pozo', ...Array.from({ length: casas.BARRIOS }, (_, i) => 'b' + (i + 1))]);
const RANURAS = ['disfraz', 'cabeza', 'cara', 'cuello', 'cuerpo', 'piernas', 'pies', 'espalda', 'mano'];
const MAX = 80, MAX_IP = 10, GRACIA = 5000, RITMO = 80;

const server = http.createServer(async (req, res) => {
  let casasOcupadas = null; try { casasOcupadas = await casas.habitantes(); } catch { } let excavacion = null; try { excavacion = await pozo.salud(); } catch { }
  res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify({ sala: 'villa-carpincho', jugadores: gente.size, casasGuardadas: casas.guardado, casasOcupadas, excavacion }));
});
const wss = new WebSocketServer({ server, maxPayload: 6144 });
const gente = new Map(); // id público -> {ws, p, ip, fichas, t, adios}
let sucios = new Set(), idos = new Set(), reloj = null, pulso = null;

const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const deFabrica = n => Array.isArray(n) && ent(n[0], 0, 11) && ent(n[1], 0, 9) && ent(n[2], 1, 99);
const limpiar = (p, q, fijo) => { // si eligió un nombre propio, manda ese
  if (!fijo && typeof p.n !== 'string' && deFabrica(q.n)) p.n = q.n.slice(0, 3);
  if (typeof q.m === 'string' && /^[a-z]{0,12}$/.test(q.m)) p.m = q.m; // mascota que lo sigue
  if (q.l && typeof q.l === 'object') { const l = {}; for (const r of RANURAS) if (typeof q.l[r] === 'string' && /^[a-z]{2,12}$/.test(q.l[r])) l[r] = q.l[r]; p.l = l; }
  if (ent(q.c, -1, 3)) p.c = q.c;
  // ficha del carpincho: día en que llegó, récords, prendas y estado de ánimo
  if (Array.isArray(q.i) && q.i.length === 6 && q.i.every(v => ent(v, 0, 99999))) p.i = q.i.slice();
  if (LUGARES.has(q.s)) p.s = q.s;
  for (const k of ['x', 'z']) if (Number.isFinite(q[k])) p[k] = Math.max(-70, Math.min(p.s === 'pozo' ? 200 : 70, q[k]));
  if (q.q === 0 || q.q === 1) p.q = q.q;
  if (Array.isArray(q.e) && ent(q.e[0], 0, 7) && ent(q.e[1], 0, 1e9)) p.e = q.e.slice(0, 2);
};
// chat: texto corto, sin enlaces, correos ni teléfonos; no se guarda, sale una vez y se borra
const LINK = /(https?:|www\.|\b[\w-]+\s*\.\s*(com|net|org|ar|io|gg|me|tv|app|xyz|ly)\b|[\w.+-]+\s*@\s*[\w-]+)\S*/gi, TEL = /(?:\+?\d[\s().-]*){7,}/g;
const FEO = /\b(put[oa]s?|puti?t[oa]s?|hij[oa]s? de put[ao]|hdp|pelotud[oa]s?|forr[oa]s?|conchud[oa]s?|la concha de tu \S+|mog[oó]lic[oa]s?|trol[oa]s?|marac[oa]s?|maric[oó]n(es)?|mierda|verga|pij[ao]s?|culiad[oa]s?|suicid[aá]te|matate|nigger|faggot|fuck\w*|bitch)(?=$|[^\p{L}])/giu;
const texto = v => String(v).normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 90).replace(LINK, '···').replace(TEL, '···').replace(FEO, w => '*'.repeat(Math.min(6, w.length)));
const hablar = (j, t) => { const n = Date.now(); if (!Array.isArray(t) || typeof t[0] !== 'string' || !ent(t[1], 0, 1e9)) return; j.ch = Math.min(4, (j.ch ?? 4) + (n - (j.ct || n)) / 2500); j.ct = n; if (j.ch < 1) return; j.ch--; const x = texto(t[0]); if (x) j.p.t = [x, t[1]]; };
const enviar = (ws, o) => { if (ws && ws.readyState === 1 && ws.bufferedAmount < 262144) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const repartir = () => {
  reloj = null; if (!sucios.size && !idos.size) return;
  const m = JSON.stringify({ t: 'c', u: [...sucios].filter(i => gente.has(i)).map(i => [i, gente.get(i).p]), x: [...idos] });
  for (const i of sucios) if (gente.has(i)) delete gente.get(i).p.t;
  sucios = new Set(); idos = new Set(); for (const j of gente.values()) enviar(j.ws, m);
};
const novedad = ([b, l]) => { const m = JSON.stringify({ t: 'c1', b, l, d: casas.una(b, l) }); for (const j of gente.values()) if (j.p.s === 'b' + b) enviar(j.ws, m); };
const marcar = j => { for (const [i, q] of gente) if (q === j) { sucios.add(i); avisar(); } };
// ficha pública para la lista de amigos; se guarda de a poco
const perfil = j => { if (!j.p.f || j.pf) return; j.pf = setTimeout(() => { j.pf = null; amigos.guardarPerfil(j.p.f, { n: j.p.n || [0, 0, 1], l: j.p.l || {}, h: j.p.h || null, t: Date.now() }).catch(() => { }); }, 600); };
const conCodigo = f => [...gente.values()].filter(j => j.p.f === f && j.ws);
const listar = async j => { if (!j.p.f) return; try { const L = await amigos.lista(j.p.f); enviar(j.ws, { t: 'am', yo: j.p.f, l: L.map(q => { const e = q[1] === 'a' && conCodigo(q[0])[0]; return [...q, e ? e.p.s || 'mundo' : null]; }) }); } catch { enviar(j.ws, { t: 'am', yo: j.p.f, err: 1 }); } };
const amistad = async (j, o) => {
  if (o.am === 'lista') return listar(j); let f = o.f; if (o.am === 'pedir' && typeof o.nombre === 'string') try { f = await nombres.buscar(o.nombre); } catch { return enviar(j.ws, { t: 'amr', r: 'error' }); } if (!amigos.esCodigo(f)) return enviar(j.ws, { t: 'amr', r: 'nadie' }); const yo = j.p.f; let r;
  try { if (o.am === 'pedir') { await amigos.guardarPerfil(yo, { n: j.p.n || [0, 0, 1], l: j.p.l || {}, h: j.p.h || null, t: Date.now() }); r = await amigos.pedir(yo, f); } else if (o.am === 'aceptar') r = await amigos.aceptar(yo, f); else if (o.am === 'quitar') r = await amigos.quitar(yo, f); else return; } catch { r = 'error'; }
  enviar(j.ws, { t: 'amr', r }); listar(j); if (r === 'nuevo' || r === 'amigos' || r === 'fuera') for (const q of conCodigo(f)) { if (r !== 'fuera') enviar(q.ws, { t: 'amn', r, n: j.p.n }); listar(q); }
};
/* la excavación: lo que pasa abajo lo ven los que están abajo; las piezas y las capas nuevas, todos */
const abajo = () => [...gente.values()].filter(j => j.pz && j.ws), aTodos = o => { const m = JSON.stringify(o); for (const j of gente.values()) enviar(j.ws, m); };
pozo.alCambiar((q, k) => { aTodos({ t: 'pz', e: pozo.publico(), q, k }); if (q === 'derrumbe' || q === 'capa') pozo.bits(true).then(() => { for (const j of abajo()) enviar(j.ws, { t: 'pm', m: pozo.mapa() }); }).catch(() => { }); });
let ojo = null; const vigilar = () => { ojo ??= setInterval(() => { if (!gente.size) { clearInterval(ojo); ojo = null; return; } pozo.estado().catch(() => { }); if (abajo().length) pozo.bits().then(() => { const m = JSON.stringify({ t: 'pm', m: pozo.mapa() }); for (const j of abajo()) if (j.pm !== m) { j.pm = m; enviar(j.ws, m); } }).catch(() => { }); }, 10000); };
const excavar = async (j, o) => {
  try {
    if (o.pz === 'sale') { j.pz = 0; return pozo.volcar(j.p.f); }
    if (o.pz) { await pozo.estado(); const yo = j.p.f ? await pozo.ficha(j.p.f) : null; enviar(j.ws, { t: 'pz', e: pozo.publico(), yo }); if (o.pz === 'entra') { j.pz = 1; await pozo.bits(); enviar(j.ws, { t: 'pm', m: pozo.mapa() }); } return; }
    if (!j.p.f) return enviar(j.ws, { t: 'cv', no: 'espera', d: o.cv });
    if (o.apo) { const q = await pozo.aportar(j.p.f, o.apo); return enviar(j.ws, { t: 'ap', ...q, yo: await pozo.ficha(j.p.f), e: pozo.publico() }); }
    if (!Array.isArray(o.cv)) return; const [c, r, h] = o.cv, q = await pozo.cavar(j.p.f, j.p.n || [0, 0, 1], c, r, h); enviar(j.ws, { t: 'cv', d: [c, r], ...q, yo: await pozo.ficha(j.p.f) });
    if (q.q) { const m = JSON.stringify({ t: 'pc', d: [c, r] }); for (const x of abajo()) if (x !== j) enviar(x.ws, m); }
  } catch { enviar(j.ws, { t: 'cv', no: 'error', d: o.cv }); }
};
// terreno propio: la llave del dueño no se comparte ni se guarda, solo su huella
const casaA = (j, k) => { if (k) j.p.h = k; enviar(j.ws, { t: 'mia', k, g: casas.guardado }); };
const mudar = (j, o) => {
  if (typeof o.d !== 'string' || !/^[a-f0-9]{32}$/.test(o.d) || j.duenio) return void (j.duenio && casas.ocupar(j.duenio, j.p.n, j.ip).then(c => c && casaA(j, c)).catch(() => { }));
  const cod = j.p.f = amigos.codigo(o.d), d = j.duenio = createHash('sha256').update('casa:' + o.d).digest('hex').slice(0, 20); if (deFabrica(o.n)) j.p.n = o.n.slice(0, 3);
  nombres.mio(cod).then(async q => { if (q) j.p.n = q.n; else j.p.n = await nombres.asignar(cod, deFabrica(j.p.n) ? j.p.n : [0, 0, 1]); j.fijo = true; enviar(j.ws, { t: 'nom', r: 'es', ...(q || { a: j.p.n }) }); return casas.ocupar(d, j.p.n, j.ip, o.casa); })
    .then(c => { casaA(j, c); perfil(j); listar(j); if (c) novedad(c); marcar(j); }).catch(() => { j.duenio = null; enviar(j.ws, { t: 'mia', k: null, err: 1 }); });
};
const avisar = () => { reloj ??= setTimeout(repartir, RITMO); };
const sacar = id => { const j = gente.get(id); if (!j) return; clearTimeout(j.adios); gente.delete(id); if (j.p.f && ![...gente.values()].some(q => q.p.f === j.p.f)) pozo.soltar(j.p.f); sucios.delete(id); idos.add(id); avisar(); if (!gente.size) { clearInterval(pulso); pulso = null; } };
const latir = () => { for (const [id, j] of gente) { if (!j.ws) continue; if (!j.vivo) { j.ws.terminate(); continue; } j.vivo = false; j.ws.ping(); } };

wss.on('connection', (ws, req) => {
  let yo = null; const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0];
  const origen = req.headers.origin; try { if (origen && new URL(origen).host !== (req.headers['x-forwarded-host'] || req.headers.host)) return ws.close(4003, 'origen'); } catch { return ws.close(4003, 'origen'); }
  const espera = setTimeout(() => { if (!yo) ws.close(4001, 'sin saludo'); }, 8000);
  ws.on('error', () => {});
  ws.on('pong', () => { const j = yo && gente.get(yo); if (j) j.vivo = true; });
  ws.on('message', d => {
    let o; try { o = JSON.parse(d); } catch { return; } if (!o || typeof o !== 'object') return;
    if (!yo) {
      if (typeof o.k !== 'string' || !/^[a-f0-9]{32}$/.test(o.k)) return ws.close(4001, 'saludo');
      const id = createHash('sha256').update(o.k).digest('hex').slice(0, 12), viejo = gente.get(id); // la clave no se comparte con nadie
      if (!viejo && (gente.size >= MAX || [...gente.values()].filter(j => j.ip === ip).length >= MAX_IP)) return ws.close(4002, 'lleno');
      clearTimeout(espera); yo = id; const j = viejo || { p: {}, fichas: 40, t: Date.now() }; clearTimeout(j.adios); const antes = j.ws; j.ws = ws; j.ip = ip; j.vivo = true; gente.set(id, j); idos.delete(id);
      if (antes && antes !== ws) antes.close(4004, 'otra pestaña');
      if (o.p && typeof o.p === 'object') limpiar(j.p, o.p, j.fijo); pulso ??= setInterval(latir, 25000); vigilar();
      enviar(ws, { t: 'h', yo: id, u: [...gente].filter(([i]) => i !== id).map(([i, q]) => [i, q.p]) }); sucios.add(id); avisar();
      mudar(j, o);
      return;
    }
    const j = gente.get(yo); if (!j || j.ws !== ws) return; const n = Date.now(); j.fichas = Math.min(40, j.fichas + (n - j.t) / 50); j.t = n; if (j.fichas < 1) return; j.fichas--; j.vivo = true;
    if (ent(o.v, 1, casas.BARRIOS)) return void casas.barrio(o.v).then(l => enviar(ws, { t: 'b', b: o.v, l })).catch(() => { });
    if (o.d) return void mudar(j, o);
    if (!o.am && (typeof o.nombre === 'string' || typeof o.codigo === 'string')) {
      if (!j.p.f || n - (j.nt || 0) < 1200) return enviar(ws, { t: 'nom', r: 'despacio' }); j.nt = n;
      if (typeof o.codigo === 'string') return void nombres.regalo(j.p.f, o.codigo).then(c => enviar(ws, { t: 'pre', c })).catch(() => enviar(ws, { t: 'nom', r: 'error' }));
      return void nombres.cambiar(j.p.f, o.nombre).then(q => { enviar(ws, { t: 'nom', ...q }); if (q.r !== 'listo') return; j.p.n = q.n; marcar(j); perfil(j); const k = casas.cambiar(j.duenio, { n: q.n }); if (k) novedad(k); }).catch(() => enviar(ws, { t: 'nom', r: 'error' }));
    }
    if (typeof o.am === 'string') { if (!j.p.f || n - (j.at || 0) < 250) return; j.at = n; return void amistad(j, o); }
    if (o.pz || o.cv || o.apo) { if (o.cv && n - (j.vt || 0) < 90) return enviar(ws, { t: 'cv', no: 'despacio', d: o.cv }); if (o.cv) j.vt = n; return void excavar(j, o); }
    if (o.censo) return void casas.censo().then(c => enviar(ws, { t: 'n', n: c })).catch(() => { });
    if (o.casa && typeof o.casa === 'object' && j.duenio) { const k = casas.cambiar(j.duenio, { f: o.casa.f, c: o.casa.c, n: j.p.n }); if (k) novedad(k); return; }
    if (o.p && typeof o.p === 'object') { limpiar(j.p, o.p, j.fijo); if (o.p.t) hablar(j, o.p.t); if (o.p.n || o.p.l) perfil(j); sucios.add(yo); avisar(); }
  });
  ws.on('close', () => { clearTimeout(espera); const j = yo && gente.get(yo); if (j && j.ws === ws) { j.ws = null; j.pz = 0; if (j.p.f) pozo.volcar(j.p.f); j.adios = setTimeout(sacar, GRACIA, yo); } });
});

export default server;
