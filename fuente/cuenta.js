// Cuenta de Google: el botón oficial, la partida guardada en el servidor y qué pasa si se juega en varios aparatos.
import {suena} from './sonidos.js';
const LC = 'villa-carpincho-cuenta', $ = i => document.getElementById(i), TIT = 'Cuenta de Google'; let op, C = null, id = '', jwt = null, espera = 0, reloj = null, estado = 'listo', cierro = 0, bloqueo = 0, elige = null, num = 0, enviado = 0; export const usar = o => { op = o; };
try { const q = JSON.parse(localStorage.getItem(LC)); if (q && /^[a-f0-9]{64}$/.test(q.s) && Number.isInteger(q.v)) C = q; } catch (e) {}
const anota = () => { try { C ? localStorage.setItem(LC, JSON.stringify(C)) : localStorage.removeItem(LC); } catch (e) {} };
export const conCuenta = () => !!C, disponible = () => !!id, frenada = () => !!bloqueo;
const cambiaEstado = e => { estado = e; const q = $('cte'); if (q) q.textContent = texto(); }, texto = () => estado === 'guardando' ? 'Guardando…' : estado === 'mal' ? 'Sin conexión. Queda en este aparato y se sube cuando vuelva.' : C && C.p ? 'Hay cambios por guardar.' : 'Todo guardado en tu cuenta.';
const datos = () => ({S: op.S, k: op.llave});
/* cada cambio queda anotado; se sube junto, cada 15 segundos como mucho */
/* al abrir, el juego se acomoda solo y guarda: eso no cuenta como partida distinta si la de la cuenta es más nueva */
let primera = true, t1 = 0; const arranque = () => primera && Date.now() - (t1 ||= Date.now()) < 15000;
export const cambio = () => { if (!C || bloqueo) return; num++; if (arranque()) { reloj ??= setTimeout(() => { reloj = null; if (C && !C.p) { C.p = 1; anota(); } subir(); }, 15000); return; } if (!C.p) { C.p = 1; anota(); } reloj ??= setTimeout(subir, 15000); };
export const subir = () => { clearTimeout(reloj); reloj = null; if (!C || !C.p || bloqueo || elige || !lista) return; if (enviado) { reloj = setTimeout(subir, 1500); return; } enviado = num || -1; cambiaEstado('guardando'); if (!op.pedir({cta: 'guarda', v: C.v, i: num, d: datos()})) { enviado = 0; cambiaEstado('mal'); return; } clearTimeout(espera); espera = setTimeout(() => { if (enviado) { enviado = 0; cambiaEstado('mal'); reloj ??= setTimeout(subir, 8000); } }, 9000); };
let lista = false; export const conecta = () => { lista = false; enviado = 0; if (C && !bloqueo) op.pedir({cta: 'sesion', s: C.s, v: C.v}); if (jwt) mandaJwt(); }, corta = () => { lista = false; if (C) cambiaEstado('mal'); };
document.addEventListener('visibilitychange', () => { if (document.hidden) subir(); }); addEventListener('pagehide', () => subir());
const mandaJwt = () => { if (op.pedir({cta: 'entrar', jwt, d: datos()})) jwt = null; };
/* cambia toda la partida por la de la cuenta y vuelve a abrir el juego */
const cargar = (d, v) => { bloqueo = 1; C.v = v; C.p = 0; if (!op.poner(d)) { bloqueo = 0; op.toast('Este navegador no deja guardar la partida'); return; } anota(); op.toast('Abriendo tu villa…'); setTimeout(() => location.reload(), 600); };
const el = (p, e, x, c) => { const q = document.createElement(e); if (x != null) q.textContent = x; if (c) q.className = c; p.append(q); return q; }, boton = (p, t, f, c) => { const b = el(p, 'button', t, c); b.onclick = f; return b; };
const cuando = t => { const d = new Date(t || 0); return t ? d.toLocaleString('es-AR', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false}) : ''; };
/* hay dos partidas distintas: la persona elige cuál sigue */
const elegir = (d, v) => { elige = {d, v}; op.open('¿Con cuál seguís?', b => { el(b, 'p', 'Hay una partida en tu cuenta y otra distinta en este aparato. La que no elijas se pierde.', 'nota'); const q = el(b, 'div', null, 'ctd'); const caja = (t, S, f) => { const c = el(q, 'div', null, 'ctc'); el(c, 'b', t); const n = el(c, 'div', null, 'trn'); el(n, 'i', null, 'coin'); n.append((S.coins | 0).toLocaleString('es-AR')); el(c, 'small', `${S.own.length} prendas · ${(S.pets || []).length} mascotas`); if (S.t) el(c, 'small', 'Última vez: ' + cuando(S.t)); boton(c, 'Seguir con esta', f, 'go'); }; let dudo = 0; caja('En tu cuenta', d.S, () => { elige = null; cargar(d, v); }); caja('En este aparato', op.S, e => { if (!dudo) { dudo = 1; e.target.textContent = '¿Seguro? Tocá otra vez'; return; } elige = null; C.v = v; C.p = 1; anota(); lista = true; op.cerrar(); subir(); op.toast('Listo. Se guarda esta partida en tu cuenta.'); }); el(b, 'p', 'Si cerrás esta ventana, te lo vuelvo a preguntar.', 'nota'); }); };
const iguales = d => JSON.stringify(d.S) === JSON.stringify(op.S) && d.k === op.llave;
/* ---------- ventana ---------- */
const enApp = () => /; wv\)|FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly/i.test(navigator.userAgent);
let guion = null; const google = () => guion ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => ok(); s.onerror = () => { guion = null; s.remove(); no(); }; document.head.append(s); });
export const ventana = () => op.open(TIT, b => {
  if (C) { el(b, 'p', 'Tu partida está en tu cuenta. Entrá con la misma cuenta de Google en cualquier celular o compu y seguís donde dejaste.', 'nota'); const e = el(b, 'p', texto(), 'cte'); e.id = 'cte'; const r = el(b, 'div', null, 'row'); boton(r, 'Guardar ahora', () => { C.p = 1; subir(); }, 'go'); boton(r, 'Cerrar sesión', () => { if (!lista) { op.toast('Para cerrar sesión necesitás conexión'); return; } cierro = 1; if (C.p) { subir(); cierro = 1; op.toast('Guardando antes de salir…'); } else salir(); });
    el(b, 'h2', 'Borrar la cuenta', 'sub'); el(b, 'p', 'Borra la partida guardada en el servidor. La de este aparato queda.', 'nota'); let n = 0; boton(b, 'Borrar mi cuenta', e => { if (!n++) { e.target.textContent = '¿Seguro? Tocá otra vez'; return; } if (!op.pedir({cta: 'borrar', s: C.s})) op.toast('Necesitás conexión'); }); return; }
  el(b, 'p', op.S.in ? 'Guardá tu partida para no perderla y seguir jugando en cualquier aparato.' : 'Si ya jugaste con tu cuenta, seguís donde dejaste. Si no, se crea en el momento.', 'nota');
  if (enApp()) { el(b, 'p', 'Google no deja entrar desde adentro de otra aplicación. Abrí villa-carpincho.vercel.app en Chrome o en Safari y probá ahí.', 'nota ojo'); return; }
  const g = el(b, 'div', null, 'ggb'); g.id = 'ggb'; el(g, 'p', 'Cargando…', 'nota'); el(b, 'p', 'No guardamos tu correo, tu nombre real ni tu foto. Los demás jugadores solo ven tu nombre del juego.', 'nota'); if (!op.pedir({cta: 'nonce'})) g.replaceChildren(document.createTextNode('Todavía se está conectando. Cerrá esta ventana y probá de nuevo.')); });
const pintaBoton = async n => { const g = $('ggb'); if (!g) return; try { await google(); if (!g.isConnected) return; const a = window.google.accounts.id; a.initialize({client_id: id, nonce: n, ux_mode: 'popup', auto_select: false, callback: q => { jwt = q.credential; const g = $('ggb'); if (g) { g.replaceChildren(); el(g, 'p', 'Entrando…', 'nota'); } mandaJwt(); }}); g.replaceChildren(); a.renderButton(g, {type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'es', width: Math.min(300, g.clientWidth || 280)}); } catch (e) { g.replaceChildren(); el(g, 'p', 'No se pudo abrir Google. Fijate si tenés internet o un bloqueador de anuncios.', 'nota'); } };
const salir = () => { cierro = 0; op.pedir({cta: 'salir', s: C.s}); }, limpio = () => { bloqueo = 1; C = null; anota(); op.vaciar(); location.reload(); };
export const recibe = o => {
  if (o.q === 'id') { id = o.id; op.muestra(); }
  else if (o.q === 'nonce') pintaBoton(o.n);
  else if (o.q === 'nueva') { primera = false; C = {s: o.s, v: o.v, p: 1}; anota(); lista = true; op.muestra(); suena('premio'); op.toast('¡Listo! Tu partida ya se guarda en tu cuenta'); if (op.S.in) ventana(); else op.cerrar(); subir(); }
  else if (o.q === 'hay') { primera = false; C = {s: o.s, v: o.v, p: 0}; anota(); op.muestra(); suena('pop'); if (iguales(o.d)) { lista = true; ventana(); } else if (!op.S.in) cargar(o.d, o.v); else elegir(o.d, o.v); }
  else if (o.q === 'ok') { if (!C) return; if (o.d && !iguales(o.d)) { if (C.p) { if (!elige) elegir(o.d, o.v); } else cargar(o.d, o.v); return; } primera = false; C.v = o.v; if (num && !C.p) C.p = 1; anota(); lista = true; cambiaEstado('listo'); if (C.p) reloj ??= setTimeout(subir, 3000); }
  else if (o.q === 'guardado') { if (!C) return; clearTimeout(espera); C.v = o.v; if (o.i === num) C.p = 0; else reloj ??= setTimeout(subir, 15000); enviado = 0; anota(); cambiaEstado('listo'); if (cierro) { if (C.p) subir(); else salir(); } }
  else if (o.q === 'choca') { clearTimeout(espera); enviado = 0; cierro = 0; lista = false; if (iguales(o.d)) { C.v = o.v; C.p = 0; anota(); lista = true; } else elegir(o.d, o.v); }
  else if (o.q === 'despacio' || o.q === 'sin') { enviado = 0; clearTimeout(espera); if (o.q === 'sin') conecta(); else if (C) { clearTimeout(reloj); reloj = setTimeout(subir, 1500); } }
  else if (o.q === 'otro') { bloqueo = 1; op.fuera(); }
  else if (o.q === 'vencida') { if (!C) return; C = null; anota(); enviado = 0; op.muestra(); op.toast('Se cerró tu sesión. Volvé a entrar con Google para seguir guardando.'); }
  else if (o.q === 'chau') limpio();
  else if (o.q === 'borrada') { C = null; anota(); op.muestra(); op.cerrar(); op.toast('Cuenta borrada. Tu partida sigue en este aparato.'); }
  else if (o.q === 'no' || o.q === 'error') { enviado = 0; clearTimeout(espera); suena('error'); op.toast(o.q === 'no' ? 'No se pudo comprobar tu cuenta. Probá de nuevo.' : 'No se pudo guardar. Se vuelve a intentar.'); if ($('ggb')) op.pedir({cta: 'nonce'}); else if (C && C.p) reloj ??= setTimeout(subir, 15000); } };
export const robot = () => ({C, id, lista, estado, bloqueo, elige});
