// Sala en vivo de CapiWorld: reparte dónde está cada jugador, qué lleva puesto y qué frase o gesto eligió.
// Nombres y gestos viajan como números y se comprueban acá. El chat pasa por un filtro y no se guarda.
import http from 'node:http';
import { createHash } from 'node:crypto';
import { WebSocketServer } from 'ws';
import * as casas from '../servidor/casas.js';
import * as nombres from '../servidor/nombres.js';
import * as amigos from '../servidor/amigos.js';
import * as pozo from '../servidor/pozo.js';
import { cambios } from '../servidor/cambios.js';
import * as marcas from '../servidor/marcas.js';
import * as privados from '../servidor/privados.js';
import * as visitas from '../servidor/visitas.js';
import * as paso from '../servidor/paso.js';
import { cuentas, alSalir, pide } from '../servidor/cuentas.js';
import { filtrar } from '../servidor/filtro.js';
import * as admin from '../servidor/admin.js';

const LUGARES = new Set(['mundo', 'tienda', 'club', 'pozo']);
/* un barrio que existe (los privados, solo para quien puede pasar) y, adentro de una casa ('c3-12'), solo si la puerta está abierta para él */
const barrioOk = (b, j) => ent(b, 1, casas.BARRIOS) || privados.esPrivado(b) && privados.puede(b, j?.p.f), lugarOk = (s, j) => { if (typeof s !== 'string') return false; if (LUGARES.has(s)) return true; const m = /^(?:b(\d{1,3})|c(\d{1,3})-(\d{1,2}))$/.exec(s); if (!m) return false; return m[1] ? barrioOk(+m[1], j) : ent(+m[3], 0, casas.LOTES - 1) && barrioOk(+m[2], j) && casas.pasa(+m[2], +m[3], j?.p.f, j?.am?.S); };
const RANURAS = ['disfraz', 'cabeza', 'cara', 'cuello', 'cuerpo', 'piernas', 'pies', 'espalda', 'mano'];
const MAX = 150, MAX_IP = 25, GRACIA = 5000, RITMO = 90;

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST') return /[?&]panel\b/.test(req.url) ? jefe.pedido(req, res) : alSalir(req, res);
  let casasOcupadas = null; try { casasOcupadas = await casas.habitantes(); } catch { } let excavacion = null; try { excavacion = await pozo.salud(); } catch { }
  res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify({ sala: 'villa-carpincho', jugadores: gente.size, casasGuardadas: casas.guardado, casasOcupadas, excavacion }));
});
const wss = new WebSocketServer({ server, maxPayload: 65536 });
const gente = new Map(); // id público -> {ws, p, ip, fichas, t, adios}
let sucios = new Set(), idos = new Set(), reloj = null, pulso = null;

const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const deFabrica = n => Array.isArray(n) && ent(n[0], 0, 11) && ent(n[1], 0, 9) && ent(n[2], 1, 99);
const limpiar = (p, q, fijo, j) => { // si eligió un nombre propio, manda ese
  if (!fijo && typeof p.n !== 'string' && deFabrica(q.n)) p.n = q.n.slice(0, 3);
  if (typeof q.m === 'string' && /^[a-z]{0,12}$/.test(q.m)) p.m = q.m; // mascota que lo sigue
  if (q.l && typeof q.l === 'object') { const l = {}; for (const r of RANURAS) if (typeof q.l[r] === 'string' && /^[a-z]{2,12}$/.test(q.l[r])) l[r] = q.l[r]; p.l = l; }
  if (ent(q.c, -1, 3)) p.c = q.c;
  if (ent(q.b, 0, 9)) p.b = q.b; // en qué bici anda (0, a pie)
  // ficha del carpincho: día en que llegó, récords, prendas y estado de ánimo
  if (Array.isArray(q.i) && q.i.length === 6 && q.i.every(v => ent(v, 0, 99999))) p.i = q.i.slice();
  if (lugarOk(q.s, j)) p.s = q.s;
  for (const k of ['x', 'z']) if (Number.isFinite(q[k])) p[k] = Math.max(-70, Math.min(p.s === 'pozo' ? 260 : 70, q[k]));
  if (q.q === 0 || q.q === 1) p.q = q.q;
  /* dónde estaba al mandar el paso (o) y si va corriendo (r): con eso los demás repiten el camino tal cual */
  if (Array.isArray(q.o) && Number.isFinite(q.o[0]) && Number.isFinite(q.o[1])) { p.o = [Math.max(-84, Math.min(70, q.o[0])), Math.max(-70, Math.min(70, q.o[1]))]; if (Number.isFinite(q.o[2]) && q.o[2] > 0) p.o.push(Math.min(9, q.o[2])); /* a qué altura está, en el parkour */ } else if ('x' in q || 'z' in q) delete p.o;
  if (q.r === 0 || q.r === 1) p.r = q.r;
  if (Array.isArray(q.e) && ent(q.e[0], 0, 9) && ent(q.e[1], 0, 1e9)) p.e = q.e.slice(0, 2); else if (p.e?.[0] === 1 && ('x' in q || 'z' in q || q.q === 1)) delete p.e; /* el baile dura hasta que se mueve: quien llega después no lo ve bailar de gusto */
};
// chat: texto corto, sin enlaces, correos ni teléfonos; no se guarda, sale una vez y se borra
const texto = filtrar, charla = []; // lo último del chat queda en memoria un rato para moderar; no se guarda
const hablar = (j, t) => { const n = Date.now(); if (!Array.isArray(t) || typeof t[0] !== 'string' || !ent(t[1], 0, 1e9)) return; if (!admin.ajustes().chat) return enviar(j.ws, admin.publico()); if (j.mudo > n) return enviar(j.ws, { t: 'mudo', m: Math.ceil((j.mudo - n) / 6e4), a: j.mudoA ? 1 : 0 }); j.ch = Math.min(4, (j.ch ?? 4) + (n - (j.ct || n)) / 2500); j.ct = n; if (j.ch < 1) return; j.ch--; const x = texto(t[0]); if (x) { j.p.t = [x, t[1]]; const d = [n, x]; (j.dice ??= []).push(d); if (j.dice.length > 8) j.dice.shift(); charla.push({ t: n, f: j.p.f || '', n: admin.llamado(j.p.n), s: j.p.s || 'mundo', x }); if (charla.length > 200) charla.shift(); } };
const enviar = (ws, o) => { if (ws && ws.readyState === 1 && ws.bufferedAmount < 262144) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const trueque = cambios(gente, enviar), cuenta = cuentas(gente, enviar, j => { const b = admin.bloqueado(null, j.cta); if (b) jefe.echar(j, b); else if (j.sin) { j.sin = false; darCasa(j).then(c => { if (c) { casas.firmar(j.duenio, j.p.f); casaA(j, c); contarPuerta(j); perfil(j); novedad(c); marcar(j); } }).catch(() => { }); } });
/* a cada uno le llega solo lo que cambió, y las posiciones, solo de quienes están en su mismo lugar */
const cambio = j => { const d = {}, p = j.p, v = j.env ??= {}; for (const k in p) { const q = k === 'x' || k === 'z' || k === 's' || k === 'q' || k === 'r' ? p[k] : JSON.stringify(p[k]); if (v[k] !== q) { v[k] = q; d[k] = p[k]; } } if ('s' in d) for (const k of ['x', 'z', 'q', 'o', 'r']) if (k in p) d[k] = p[k]; if ('o' in d && !('x' in d)) d.x = p.x; if ('x' in d && p.o) d.o = p.o; return d; };
const presentar = j => { const s = j.p.s, u = [...gente].filter(([, q]) => q !== j && q.p.s === s).map(([i, q]) => [i, { s, x: q.p.x, z: q.p.z, q: q.p.q }]); if (u.length) enviar(j.ws, { t: 'c', u, x: [] }); };
let ultimo = 0; const repartir = () => {
  reloj = null; ultimo = Date.now(); if (!sucios.size && !idos.size) return; const x = [...idos], L = [], viejos = [];
  for (const i of sucios) { const j = gente.get(i); if (!j) continue; viejos.push([i, j.p]); L.push([i, cambio(j), j.p.s]); }
  let entero = null; const por = new Map(); for (const j of gente.values()) { if (j.au === 1) continue; /* con el juego en otra pestaña no mira: al volver recibe todo junto */ if (!j.z) { enviar(j.ws, entero ??= JSON.stringify({ t: 'c', u: viejos, x })); continue; } const s = j.p.s; if (!por.has(s)) { const u = []; for (const [i, d, q] of L) { if (q === s) { if (Object.keys(d).length) u.push([i, d]); continue; } const { x: _x, z: _z, q: _q, o: _o, r: _r, ...r } = d; if (Object.keys(r).length) u.push([i, r]); } por.set(s, u.length || x.length ? JSON.stringify({ t: 'c', u, x }) : null); } const m = por.get(s); if (m) enviar(j.ws, m); }
  for (const i of sucios) if (gente.has(i)) { const j = gente.get(i); delete j.p.t; delete j.env.t; }
  sucios = new Set(); idos = new Set();
};
/* los amigos de cada uno se recuerdan un ratito, para saber en qué casas cerradas puede entrar */
const susAmigos = async j => { if (!j.p.f) return null; if (!j.am || Date.now() - j.am.t > 3e4) try { j.am = { t: Date.now(), S: await amigos.suyos(j.p.f) }; } catch { return j.am?.S || null; } return j.am.S; };
const novedad = ([b, l]) => { const c = `c${b}-${l}`, L = [...gente.values()].filter(j => j.p.s === 'b' + b || j.p.s === c); if (!casas.cerrada(b, l)) { const m = JSON.stringify({ t: 'c1', b, l, d: casas.una(b, l) }); for (const j of L) enviar(j.ws, m); return; } for (const j of L) susAmigos(j).then(S => enviar(j.ws, { t: 'c1', b, l, d: casas.una(b, l, j.p.f, S) })); };
/* adentro de la casa: muebles, me gusta y libro. Se manda al entrar y cuando el dueño acomoda algo */
const casaDe = async (j, b, l, todo = true) => { const S = await susAmigos(j), c = await casas.cuarto(b, l, j.p.f, S); if (!c) return enviar(j.ws, { t: 'hog', b, l, no: 'nadie' }); const o = { t: 'hog', b, l, n: c.n, a: c.a, k: c.k, d: c.d, yo: c.y && c.y === j.p.f ? 1 : 0 }; if (todo && c.y) { const [g, L] = await Promise.all([visitas.gustos(c.y, j.p.f), visitas.libro(c.y)]); o.g = g; o.L = L.map(q => [q[0], q[2], q[3], q[4], q[1] === j.p.f || c.y === j.p.f ? 1 : 0]); } enviar(j.ws, o); };
const acomodo = ([b, l]) => { for (const q of gente.values()) if (q.ws && q.p.s === `c${b}-${l}` && q.p.h?.[0] + '-' + q.p.h?.[1] !== b + '-' + l) casaDe(q, b, l, false).catch(() => { }); };
const DONDE = /^(?:b(\d+)|c(\d+)-(\d+))$/, enSuCasa = (j, b, l) => { const m = DONDE.exec(j.p.s || ''); return !!m && (m[1] ? +m[1] === b : +m[2] === b && +m[3] === l); };
/* me gusta y libro: hay que estar ahí, y tener cuenta si el juego las usa */
const visita = async (j, o, n) => {
  const [b, l, x] = o.gus || o.lib || o.libx; if (!ent(b, 1, 999) || !ent(l, 0, casas.LOTES - 1) || !j.p.f) return; const c = await casas.cuarto(b, l, j.p.f, await susAmigos(j)); if (!c?.y) return;
  if (o.libx) { if (typeof x === 'string' && await visitas.borrar(c.y, j.p.f, x)) await casaDe(j, b, l); return; }
  const dice = r => enviar(j.ws, { t: 'vis', r }); if (c.y === j.p.f) return dice('tuya'); if (!enSuCasa(j, b, l)) return dice('lejos'); if (pide() && !j.cta) return dice('cuenta');
  if (o.gus) { if (await visitas.gustar(c.y, j.p.f, !!x)) { visitas.fresca(); if (x) for (const q of conCodigo(c.y)) enviar(q.ws, { t: 'vis', r: 'gusto', n: j.p.n }); } return casaDe(j, b, l); }
  if (!admin.ajustes().chat || j.mudo > n) return dice('mudo'); const r = await visitas.firmar(c.y, j.p.f, j.p.n || [0, 0, 1], x); if (r !== 'listo') return dice(r); charla.push({ t: n, f: j.p.f, n: admin.llamado(j.p.n), s: 'libro de ' + admin.llamado(c.n), x: filtrar(x) }); if (charla.length > 200) charla.shift(); for (const q of conCodigo(c.y)) enviar(q.ws, { t: 'vis', r: 'firmo', n: j.p.n }); dice('firmaste'); return casaDe(j, b, l);
};
const semanal = async j => { const q = await visitas.top(); const arma = async L => { const F = await amigos.fichas(L.map(x => x[0])), o = []; L.forEach(([f, n], i) => { const k = casas.deCodigo(f), p = F[i]; if (!k || !p || o.length >= 10 || casas.cerrada(...k) || privados.esPrivado(k[0]) && !privados.abierto(k[0])) return; o.push([f, p.n, p.l || {}, k, n]); }); return o; }; const L = await arma(q.L), A = L.length ? [] : await arma(q.A); enviar(j.ws, { t: 'top', L, A }); };
/* barrio de amigos */
const miBarrio = async j => { const q = await privados.mirar(j.p.f), C = [...(q.mio ? [...q.mio.M, ...q.mio.I] : []), ...q.inv.map(i => i.o)], N = new Map(await amigos.llamados([...new Set(C)])), de = f => [f, N.get(f) || [0, 0, 1]]; enviar(j.ws, { t: 'pb', mio: q.mio && { ...q.mio, M: q.mio.M.map(f => { const k = casas.deCodigo(f); return [...de(f), k && k[0] === q.mio.n ? k[1] : -1]; }), I: q.mio.I.map(de) }, inv: q.inv.map(({ o, ...i }) => ({ ...i, de: N.get(o) || [0, 0, 1] })) }); };
const mudado = async c => { if (!c) return; novedad(c.antes); novedad(c.k); jefe.afuera({ k: 'casa', o: c.o, L: [c.antes, c.k] }).catch(() => { }); for (const q of gente.values()) if (q.duenio === c.o) { casaA(q, c.k); perfil(q); marcar(q); } };
const vecindario = async (j, o) => {
  const yo = j.p.f, di = r => enviar(j.ws, { t: 'pbr', r, q: o.pb }); if (o.pb === 'ver') return miBarrio(j); let r, otros = [];
  if (pide() && !j.cta) return di('cuenta'); const era = (await privados.mirar(yo)).mio;
  if (o.pb === 'crear') r = await privados.crear(yo, o); else if (o.pb === 'cambia') { r = await privados.cambiar(yo, { nom: o.nom, ban: o.ban, v: o.ab }); if (era) otros = era.M; } else if (o.pb === 'invita') { if (!(await amigos.suyos(yo)).has(o.f)) return di('amigo'); r = await privados.invitar(yo, o.f); if (r === 'listo') for (const q of conCodigo(o.f)) { enviar(q.ws, { t: 'pbr', q: 'teinvitan', n: j.p.n, nom: era?.nom }); miBarrio(q).catch(() => { }); } } else if (o.pb === 'acepta') { r = await privados.aceptar(yo, o.n); if (r === 'listo') otros = (await privados.mirar(yo)).mio?.M || []; } else if (o.pb === 'rechaza') r = await privados.rechazar(yo, o.n);
  else if (o.pb === 'sale') { const q = await privados.salir(yo); r = q.r; otros = era?.M || []; await mudado(q.casa); } else if (o.pb === 'echa') { const q = await privados.echar(yo, o.f); r = q.r; otros = [...(era?.M || []), o.f]; await mudado(q.casa); } else return;
  di(r); await miBarrio(j); for (const f of new Set(otros)) if (f !== yo) for (const q of conCodigo(f)) miBarrio(q).catch(() => { });
};
/* la puerta de tu casa: quién entra y a quién invitaste */
const contarPuerta = async j => { const p = j.duenio && casas.puerta(j.duenio); if (p) enviar(j.ws, { t: 'lla', a: p.a, i: await amigos.llamados(p.i).catch(() => p.i.map(f => [f, [0, 0, 1]])) }); };
const puerta = async (j, d, n) => {
  const f = d.invita ?? d.echa; if (f !== undefined && (!amigos.esCodigo(f) || f === j.p.f)) return; if (d.a !== undefined && !ent(d.a, 0, 3)) return;
  const k = casas.cambiarPuerta(j.duenio, { a: d.a, invita: d.invita, echa: d.echa }); if (!k) return; await contarPuerta(j); novedad(k);
  if (!d.invita) return; const V = j.iv ??= new Map(); if (n - (V.get(f) || 0) < 20000) return; V.set(f, n); if (V.size > 60) V.clear(); if (await amigos.bloqueado(f, j.p.f)) return; for (const q of conCodigo(f)) enviar(q.ws, { t: 'inv', n: j.p.n, f: j.p.f, h: k });
};
const marcar = j => { for (const [i, q] of gente) if (q === j) { sucios.add(i); avisar(); } };
// ficha pública para la lista de amigos; se guarda de a poco
const perfil = j => { if (!j.p.f || j.pf) return; j.pf = setTimeout(() => { j.pf = null; amigos.guardarPerfil(j.p.f, { n: j.p.n || [0, 0, 1], l: j.p.l || {}, h: j.p.h || null, t: Date.now() }).catch(() => { }); }, 600); };
const conCodigo = f => [...gente.values()].filter(j => j.p.f === f && j.ws);
const listar = async j => { if (!j.p.f) return; try { const L = await amigos.lista(j.p.f); enviar(j.ws, { t: 'am', yo: j.p.f, l: L.map(q => { const e = q[1] === 'a' && conCodigo(q[0])[0]; return [...q, e ? e.p.s || 'mundo' : null]; }) }); } catch { enviar(j.ws, { t: 'am', yo: j.p.f, err: 1 }); } };
const amistad = async (j, o) => {
  if (o.am === 'lista') return listar(j); let f = o.f; if (o.am === 'pedir' && typeof o.nombre === 'string') try { f = await nombres.buscar(o.nombre); } catch { return enviar(j.ws, { t: 'amr', r: 'error' }); } if (!amigos.esCodigo(f)) return enviar(j.ws, { t: 'amr', r: 'nadie' }); const yo = j.p.f; let r;
  try { if (o.am === 'pedir') { await amigos.guardarPerfil(yo, { n: j.p.n || [0, 0, 1], l: j.p.l || {}, h: j.p.h || null, t: Date.now() }); r = await amigos.pedir(yo, f); } else if (o.am === 'aceptar') r = await amigos.aceptar(yo, f); else if (o.am === 'quitar') r = await amigos.quitar(yo, f); else return; } catch { r = 'error'; }
  enviar(j.ws, { t: 'amr', r }); if (r === 'amigos' || r === 'fuera') { j.am = null; for (const q of conCodigo(f)) q.am = null; for (const k of [casas.deCodigo(yo), casas.deCodigo(f)]) if (k && casas.cerrada(...k)) novedad(k); } listar(j); if (r === 'nuevo' || r === 'amigos' || r === 'fuera') for (const q of conCodigo(f)) { if (r !== 'fuera') enviar(q.ws, { t: 'amn', r, n: j.p.n }); listar(q); }
};
/* la excavación: lo que pasa abajo lo ven los que están abajo; las piezas y las capas nuevas, todos */
const abajo = () => [...gente.values()].filter(j => j.pz && j.ws), aTodos = o => { const m = JSON.stringify(o); for (const j of gente.values()) enviar(j.ws, m); };
pozo.alCambiar((q, k) => { aTodos({ t: 'pz', e: pozo.publico(), q, k }); if (q === 'derrumbe' || q === 'capa') pozo.bits(true).then(() => { for (const j of abajo()) enviar(j.ws, { t: 'pm', m: pozo.mapa() }); }).catch(() => { }); });
const jefe = admin.panel({ gente, enviar, marcar, novedad, charla, abajo });
let ojo = null; const vigilar = () => { ojo ??= setInterval(() => { if (!gente.size) { clearInterval(ojo); ojo = null; return; } admin.latido(gente, jefe.dato).catch(() => { }); pozo.estado().catch(() => { }); if (abajo().length) pozo.bits().then(() => { const m = JSON.stringify({ t: 'pm', m: pozo.mapa() }); for (const j of abajo()) if (j.pm !== m) { j.pm = m; enviar(j.ws, m); } }).catch(() => { }); }, 10000); };
const tablaDe = async j => enviar(j.ws, { t: 'mej', L: await marcas.mejores(), yo: await marcas.mio(j.p.f) });
/* un tiempo nuevo en el parkour: si cambió la tabla, se enteran los que están paseando */
const marcar1 = j => { marcas.cerrar(j).then(async q => { if (q === null) return; await tablaDe(j); if (!q) return; const m = JSON.stringify({ t: 'mej', L: await marcas.mejores() }); for (const x of gente.values()) if (x !== j && x.p.s === 'mundo') enviar(x.ws, m); }).catch(e => console.error('marcas', e.message)); };
const excavar = async (j, o, id) => {
  try {
    if (o.pz === 'sale') { j.pz = 0; return pozo.volcar(j.p.f); }
    if (o.pz) { await pozo.estado(); const yo = j.p.f ? await pozo.ficha(j.p.f) : null; enviar(j.ws, { t: 'pz', e: pozo.publico(), yo }); if (o.pz === 'entra') { j.pz = 1; await pozo.bits(); enviar(j.ws, { t: 'pm', m: pozo.mapa() }); } return; }
    if (!j.p.f) return enviar(j.ws, { t: 'cv', no: 'espera', d: o.cv });
    if (o.apo) { const q = await pozo.aportar(j.p.f, o.apo); return enviar(j.ws, { t: 'ap', ...q, yo: await pozo.ficha(j.p.f), e: pozo.publico() }); }
    if (!Array.isArray(o.cv)) return; const [c, r, h] = o.cv, q = await pozo.cavar(j.p.f, j.p.n || [0, 0, 1], c, r, h); enviar(j.ws, { t: 'cv', d: [c, r], ...q, yo: await pozo.ficha(j.p.f) });
    if (q.q) { const m = JSON.stringify({ t: 'pc', d: [c, r], i: id }); for (const x of abajo()) if (x !== j) enviar(x.ws, m); }
  } catch { enviar(j.ws, { t: 'cv', no: 'error', d: o.cv }); }
};
// terreno propio: la llave del dueño no se comparte ni se guarda, solo su huella
const casaA = (j, k) => { if (k) j.p.h = k; enviar(j.ws, { t: 'mia', k, g: casas.guardado }); };
/* la parcela nueva es solo para quien tiene cuenta. Si la cuenta entra después, se le da en ese momento */
const darCasa = async (j, antes) => { const va = !pide() || !!j.cta, c = await casas.ocupar(j.duenio, j.p.n, j.ip, antes, va); if (!c && !va) { if (j.cta) return darCasa(j, antes); j.sin = true; } return c; };
const mudar = (j, o) => {
  if (typeof o.d !== 'string' || !/^[a-f0-9]{32}$/.test(o.d) || j.duenio) return void (j.duenio && darCasa(j).then(c => { if (c) { casaA(j, c); contarPuerta(j); } }).catch(() => { }));
  const cod = j.p.f = amigos.codigo(o.d), d = j.duenio = createHash('sha256').update('casa:' + o.d).digest('hex').slice(0, 20); unico(j); if (deFabrica(o.n)) j.p.n = o.n.slice(0, 3);
  admin.listo().then(() => { const b = admin.bloqueado(cod, j.cta, j.ip); if (b) return jefe.echar(j, b); admin.desde(cod, j.pais); j.mudo = Math.max(j.mudo || 0, admin.callado(cod)); j.mudoA = admin.callado(cod) > 0; return admin.llego(cod).then(() => admin.pendientes(cod)).then(L => { for (const q of L) enviar(j.ws, { t: 'buz', o: q }); }); }).catch(() => { });
  nombres.mio(cod).then(async q => { if (q) j.p.n = q.n; else j.p.n = await nombres.asignar(cod, deFabrica(j.p.n) ? j.p.n : [0, 0, 1]); j.fijo = true; enviar(j.ws, { t: 'nom', r: 'es', ...(q || { a: j.p.n }) }); return darCasa(j, o.casa); })
    .then(c => { trueque.pendiente(j).catch(() => { }); if (c) casas.firmar(d, cod); casaA(j, c); contarPuerta(j); perfil(j); listar(j); if (c) novedad(c); marcar(j); }).catch(() => { j.duenio = null; enviar(j.ws, { t: 'mia', k: null, err: 1 }); });
};
const avisar = () => { reloj ??= setTimeout(repartir, Math.max(12, RITMO - (Date.now() - ultimo))); };
/* un jugador, un solo carpincho: si volvió a entrar, el que había quedado de antes se va en el acto (si era otra pestaña abierta, se desconecta) */
const unico = j => { for (const [id, q] of [...gente]) if (q !== j && q.duenio && q.duenio === j.duenio) { const w = q.ws; sacar(id); q.ws = null; if (w) { w.close(4004, 'entró de nuevo'); setTimeout(() => w.terminate(), 3000); } } };
const sacar = id => { const j = gente.get(id); if (!j) return; trueque.cortar(j); clearTimeout(j.adios); gente.delete(id); if (j.p.f && ![...gente.values()].some(q => q.p.f === j.p.f)) pozo.soltar(j.p.f); sucios.delete(id); idos.add(id); avisar(); if (!gente.size) { clearInterval(pulso); pulso = null; solos = 0; } };
/* el que dejó el juego abierto sigue a la vista mientras haya alguien jugando. Si solo quedan ausentes, se los suelta: una sala abierta para nadie se come el plan gratis */
let solos = 0; const SOLOS = 45000, todos = i => { const q = gente.get(i); enviar(q.ws, { t: 'h', v: 1, yo: i, u: [...gente].filter(([x]) => x !== i).map(([x, y]) => [x, y.p]) }); };
const descansar = () => { for (const j of gente.values()) if (!j.au) { solos = 0; return; } solos ||= Date.now(); if (Date.now() - solos >= SOLOS) for (const j of gente.values()) if (j.ws) j.ws.close(4006, 'nadie'); };
const latir = () => { descansar();  for (const [id, j] of gente) { if (!j.ws) continue; if (!j.vivo) { j.ws.terminate(); continue; } j.vivo = false; j.ws.ping(); } };

wss.on('connection', (ws, req) => {
  let yo = null; const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0];
  const origen = req.headers.origin; try { if (origen && new URL(origen).host !== (req.headers['x-forwarded-host'] || req.headers.host)) return ws.close(4003, 'origen'); } catch { return ws.close(4003, 'origen'); }
  const espera = setTimeout(() => { if (!yo) ws.close(4001, 'sin saludo'); }, 8000);
  ws.on('error', () => {});
  ws.on('pong', () => { const j = yo && gente.get(yo); if (j) j.vivo = true; });
  ws.on('message', d => {
    if (d.length > 6144 && !(yo && /^\{"(pasar|cta)"/.test(String(d.subarray(0, 12))))) return ws.close(1009, 'largo'); let o; try { o = JSON.parse(d); } catch { return; } if (!o || typeof o !== 'object') return;
    if (!yo) {
      if (typeof o.k !== 'string' || !/^[a-f0-9]{32}$/.test(o.k)) return ws.close(4001, 'saludo');
      const id = createHash('sha256').update(o.k).digest('hex').slice(0, 12), viejo = gente.get(id); // la clave no se comparte con nadie
      if (!viejo && !o.au && gente.size >= MAX) for (const [i, q] of gente) if (q.au) { const w = q.ws; sacar(i); q.ws = null; w?.close(4006, 'lugar'); break; } // el lugar es para quien está jugando
      if (!viejo && (gente.size >= MAX || [...gente.values()].filter(j => j.ip === ip).length >= MAX_IP)) return ws.close(4002, 'lleno');
      clearTimeout(espera); yo = id; const j = viejo || { p: {}, fichas: 40, t: Date.now(), desde: Date.now() }; clearTimeout(j.adios); const antes = j.ws; j.ws = ws; j.ip = ip; j.pais = String(req.headers['x-vercel-ip-country'] || '').toUpperCase(); j.vivo = true; j.z = o.z === 1; j.au = ent(o.au, 0, 2) ? o.au : 0; if (o.au === undefined && o.p) delete o.p.e; gente.set(id, j); idos.delete(id);
      if (antes && antes !== ws) antes.close(4004, 'otra pestaña');
      if (o.p && typeof o.p === 'object') limpiar(j.p, o.p, j.fijo, j); pulso ??= setInterval(latir, 12000); vigilar();
      enviar(ws, { t: 'h', yo: id, u: [...gente].filter(([i]) => i !== id).map(([i, q]) => [i, q.p]) }); sucios.add(id); avisar();
      cuenta.saluda(j); mudar(j, o); if (j.p.f && viejo) { trueque.pendiente(j).catch(() => { }); admin.pendientes(j.p.f).then(L => { for (const q of L) enviar(j.ws, { t: 'buz', o: q }); }).catch(() => { }); }
      admin.listo().then(() => { const a = admin.publico(); if (!a.chat || !a.cambios || a.mant || a.x > 1 || a.cartel) enviar(j.ws, a); }).catch(() => { });
      return;
    }
    const j = gente.get(yo); if (!j || j.ws !== ws) return; const n = Date.now(); j.fichas = Math.min(40, j.fichas + (n - j.t) / 50); j.t = n; if (j.fichas < 1) return; j.fichas--; j.vivo = true; if (ent(o.au, 0, 2)) { const era = j.au; j.au = o.au; if (era === 1 && j.au !== 1) todos(yo); return; }
    if (typeof o.cta === 'string') return void cuenta.recibe(j, o).catch(() => enviar(ws, { t: 'cta', q: 'error' }));
    if (o.pasar) { if (n - (j.ps || 0) < 5000) return enviar(ws, { t: 'paso', no: 1 }); j.ps = n; return void paso.guardar(o.pasar).then(c => enviar(ws, { t: 'paso', c })).catch(() => enviar(ws, { t: 'paso', no: 1 })); }
    if (typeof o.traer === 'string') return void paso.traer(o.traer, ip).then(q => enviar(ws, { t: 'paso', d: q === 'muchos' ? null : q, no: q === 'muchos' ? 2 : undefined })).catch(() => enviar(ws, { t: 'paso', no: 1 }));
    /* si tres personas distintas denuncian a alguien en diez minutos, no puede escribir por un rato */
    if (o.flu) { if (j.p.f && n - (j.fl || 0) > 40000) { j.fl = n; admin.fluidez(o.flu); } return; }
    if (typeof o.den === 'string') { const b = gente.get(o.den); if (!b || b === j) return; if (n - (j.dt || 0) < 2000) return; j.dt = n; const antes = (b.den || []).some(q => q[0] === ip && n - q[1] < 6e5); b.den = (b.den || []).filter(q => n - q[1] < 6e5 && q[0] !== ip); b.den.push([ip, n]); if (!antes && b.p.f) admin.denuncia({ a: b.p.f, n: admin.llamado(b.p.n), de: j.p.f || '', dn: admin.llamado(j.p.n), s: b.p.s || 'mundo', d: b.dice || [] }).catch(() => { }); if (b.den.length >= 3) { b.mudo = n + 9e5; b.den = []; enviar(b.ws, { t: 'mudo', m: 15 }); } return; }
    if (typeof o.buz === 'string') { if (j.p.f) admin.recibido(j.p.f, o.buz).catch(() => { }); return; }
    if (typeof o.tr === 'string' && !admin.ajustes().cambios && o.tr !== 'recibi' && o.tr !== 'chau') return enviar(ws, { t: 'tr', q: 'cerrado' });
    if (typeof o.tr === 'string') return void trueque.recibe(j, o).catch(() => enviar(ws, { t: 'tr', q: 'error' }));
    if (ent(o.v, 1, 999)) return void privados.listo().then(() => { if (!barrioOk(o.v, j)) return enviar(ws, { t: 'b', b: o.v, l: [], no: 1 }); return susAmigos(j).then(S => casas.barrio(o.v, j.p.f, S)).then(l => enviar(ws, { t: 'b', b: o.v, l, i: privados.publico(o.v) || undefined, m: privados.miembro(o.v, j.p.f) ? 1 : undefined })); }).catch(() => { });
    if (Array.isArray(o.vi)) { const [b, l] = o.vi; if (!ent(b, 1, 999) || !ent(l, 0, casas.LOTES - 1)) return; return void privados.listo().then(() => barrioOk(b, j) ? casaDe(j, b, l) : enviar(ws, { t: 'hog', b, l, no: 'nadie' })).catch(() => enviar(ws, { t: 'hog', b, l, no: 'error' })); }
    if (Array.isArray(o.gus) || Array.isArray(o.lib) || Array.isArray(o.libx)) { if (n - (j.gl || 0) < 400) return; j.gl = n; return void visita(j, o, n).catch(() => { }); }
    if (o.top) { if (n - (j.tp || 0) < 1500) return; j.tp = n; return void privados.listo().then(() => semanal(j)).catch(() => { }); }
    if (typeof o.pb === 'string') { if (!j.p.f || n - (j.pbt || 0) < 300) return; j.pbt = n; return void vecindario(j, o).catch(() => enviar(ws, { t: 'pbr', r: 'error', q: o.pb })); }
    if (o.d) return void mudar(j, o);
    if (!o.am && (typeof o.nombre === 'string' || typeof o.codigo === 'string')) {
      if (!j.p.f || n - (j.nt || 0) < 1200) return enviar(ws, { t: 'nom', r: 'despacio' }); j.nt = n;
      if (typeof o.codigo === 'string') return void nombres.regalo(j.p.f, o.codigo).then(async c => { if (c) return enviar(ws, { t: 'pre', c }); const r = await admin.canjear(j.p.f, o.codigo); if (r !== 'listo') return enviar(ws, { t: 'pre', c: 0, r }); for (const q of await admin.pendientes(j.p.f)) enviar(ws, { t: 'buz', o: q }); }).catch(() => enviar(ws, { t: 'nom', r: 'error' }));
      return void nombres.cambiar(j.p.f, o.nombre).then(q => { enviar(ws, { t: 'nom', ...q }); if (q.r !== 'listo') return; j.p.n = q.n; marcar(j); perfil(j); const k = casas.cambiar(j.duenio, { n: q.n }); if (k) novedad(k); }).catch(() => enviar(ws, { t: 'nom', r: 'error' }));
    }
    if (typeof o.am === 'string') { if (!j.p.f || n - (j.at || 0) < 250) return; j.at = n; return void amistad(j, o); }
    if (o.mejores) { if (n - (j.mj || 0) < 1500) return; j.mj = n; return void tablaDe(j).catch(() => { }); }
    if (typeof o.viejo === 'number') { if (j.vj || !j.p.f) return; j.vj = 1; return void marcas.traido(j.p.f, o.viejo).then(async q => { if (!q) return; await new Promise(r => setTimeout(r, 1500)); marcas.fresca(); const m = JSON.stringify({ t: 'mej', L: await marcas.mejores() }); for (const x of gente.values()) if (x.p.s === 'mundo') enviar(x.ws, m); }).catch(() => { }); }
    if (typeof o.marca === 'number') { if (j.mk && Number.isFinite(o.marca)) { j.mk.dice = o.marca; marcar1(j); } return; }
    /* empezó a cavar: columna, fila, golpes que faltan y pala. Es solo para que los de abajo vean el gesto */
    if (Array.isArray(o.pg)) { const [c, r, g, k] = o.pg; if (!j.pz || n - (j.gt || 0) < 60 || !ent(c, 0, 63) || !ent(r, 0, 999) || !ent(g, 1, 60) || !ent(k, 0, 9)) return; j.gt = n; const m = JSON.stringify({ t: 'pg', i: yo, d: [c, r, g, k] }); for (const x of abajo()) if (x !== j) enviar(x.ws, m); return; }
    if (o.pz || o.cv || o.apo) { if (o.cv && n - (j.vt || 0) < 90) return enviar(ws, { t: 'cv', no: 'despacio', d: o.cv }); if (o.cv) j.vt = n; return void excavar(j, o, yo); }
    if (o.censo) return void casas.censo().then(c => enviar(ws, { t: 'n', n: c })).catch(() => { });
    if (Array.isArray(o.reclama)) { const [b, l] = o.reclama; if (!j.duenio || n - (j.rt || 0) < 500 || !ent(b, 1, 999) || !ent(l, 0, casas.LOTES - 1) || b > casas.BARRIOS && !privados.miembro(b, j.p.f)) return enviar(ws, { t: 'rec', r: 'nada' }); j.rt = n; if (pide() && !j.cta) return enviar(ws, { t: 'rec', r: 'cuenta' });
      return void casas.reclamar(j.duenio, b, l, o.muda === 1).then(q => { enviar(ws, { t: 'rec', r: q.r, k: q.k }); if (q.r !== 'listo') return; j.p.h = q.k; if (q.antes) novedad(q.antes); novedad(q.k); perfil(j); marcar(j); if (q.antes) jefe.afuera({ k: 'casa', o: j.duenio, L: [q.antes, q.k] }).catch(() => { }); }).catch(() => enviar(ws, { t: 'rec', r: 'nada' })); }
    if (o.casa && typeof o.casa === 'object' && j.duenio) { const k = casas.cambiar(j.duenio, { f: o.casa.f, c: o.casa.c, j: o.casa.j, n: j.p.n }); if (k) { if (o.casa.j || o.casa.c !== undefined) novedad(k); if (o.casa.j || o.casa.f) acomodo(k); } return; }
    if (o.llave && typeof o.llave === 'object' && j.duenio) { if (n - (j.lt || 0) < 200) return; j.lt = n; return void puerta(j, o.llave, n).catch(() => { }); }
    if (o.p && typeof o.p === 'object') { const antes = j.p.s; limpiar(j.p, o.p, j.fijo, j); if (o.p.o && marcas.mirar(j)) marcar1(j); if (/^b\d/.test(j.p.s || '')) { const q = casas.afuera(+j.p.s.slice(1), j.p.x, j.p.z, j.p.f, j.am?.S); if (q) { if (j.am) { [j.p.x, j.p.z] = q; delete j.p.o; } else susAmigos(j); } } else if (/^c\d/.test(j.p.s || '') && !lugarOk(j.p.s, j)) { const [b, l] = j.p.s.slice(1).split('-').map(Number); j.p.s = 'b' + b; [j.p.x, j.p.z] = casas.vereda(l); delete j.p.o; } if (j.z && j.p.s !== antes) presentar(j); if (o.p.t) hablar(j, o.p.t); if (o.p.n || o.p.l) perfil(j); sucios.add(yo); avisar(); }
  });
  ws.on('close', () => { clearTimeout(espera); const j = yo && gente.get(yo); if (j && j.ws === ws) { trueque.cortar(j); j.ws = null; j.pz = 0; if (j.p.f) pozo.volcar(j.p.f); j.adios = setTimeout(sacar, GRACIA, yo); } });
});

export default server;
