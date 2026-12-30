// Lo que llega desde el panel de administración: regalos y ajustes a la partida, mensajes, novedades, mantenimiento y suspensiones.
import {suena} from './sonidos.js';
let op, A = {chat: 1, cambios: 1, mant: null, x: 1, xh: 0, cartel: null}, cola = [], fila = [], reloj = null, fuera = false; export const usar = o => { op = o; };
const el = (p, e, x, c) => { const q = document.createElement(e); if (x != null) q.textContent = x; if (c) q.className = c; p.append(q); return q; };
/* evento de naranjas: multiplica lo que pagan los minijuegos */
export const por = () => A.x > 1 && A.xh > Date.now() ? A.x : 1, chat = () => !!A.chat, cerrado = () => fuera;
const NOM = {r: k => op.IT[k]?.[1], m: k => op.FU[k]?.[0], b: k => op.MASCOTAS[k]?.[0]}, FOTO = {r: k => op.fotoRopa(k), m: k => op.fotoMueble(k), b: k => op.fotoMasco(k)};
/* ---------- tarjetas: de a una y sin tapar un juego en curso ---------- */
let dlg = null; const tarjeta = o => { fila.push(o); sigue(); };
const sigue = () => { if (dlg || !fila.length || fuera) return; if (!op.dentro() || op.ocupado() || document.querySelector('dialog[open]')) { setTimeout(sigue, 1500); return; } const o = fila.shift(), d = dlg = el(document.body, 'dialog', null, 'avi'); el(d, 'h2', o.tit || 'CapiWorld'); if (o.txt) el(d, 'p', o.txt);
  if (o.nar) { const n = el(d, 'div', null, 'avn'); el(n, 'i', null, 'coin'); n.append((o.nar > 0 ? '+' : '−') + Math.abs(o.nar).toLocaleString('es-AR')); } if (o.cosas?.length) { const g = el(d, 'div', null, 'trg'); for (const [t, k, n] of o.cosas) { const c = el(g, 'div', null, 'trc'); op.thumb(c, () => FOTO[t](k)); if (n > 1) el(c, 'b', '×' + n); el(c, 'small', NOM[t](k)); } }
  const b = el(d, 'button', o.bot || '¡Genial!', 'go'); b.onclick = () => { d.close(); o.va && o.va(); }; if (o.va) { const n = el(d, 'button', 'Ahora no'); n.onclick = () => d.close(); } d.onclose = () => { d.remove(); dlg = null; setTimeout(sigue, 350); }; d.showModal(); suena(o.nar > 0 || o.cosas?.length ? 'premio' : 'mensaje'); };
/* ---------- buzón: cada envío se aplica una sola vez, aunque llegue repetido ---------- */
const puede = () => op.dentro() && !fuera && !op.enMesa() && (!op.conCuenta() || op.alDia());
const aplicar = o => {
  const S = op.S; S.bz = Array.isArray(S.bz) ? S.bz : []; if (S.bz.includes(o.id)) return; if (o.reinicia) { op.reinicia(o.id); return; }
  const antes = S.coins, da = []; if (Number.isInteger(o.fija)) S.coins = Math.max(0, o.fija); if (Number.isInteger(o.n)) S.coins = Math.max(0, S.coins + o.n);
  for (const [t, k, n] of o.mas || []) { if (!NOM[t] || !NOM[t](k)) continue; if (t === 'r') { if (S.own.includes(k)) continue; S.own.push(k); } else if (t === 'b') { if (S.pets.includes(k)) continue; S.pets.push(k); } else S.inv[k] = (S.inv[k] || 0) + n; da.push([t, k, n]); }
  let menos = 0; for (const [t, k, n] of o.menos || []) { if (t === 'r') { if (!S.own.includes(k)) continue; S.own = S.own.filter(q => q !== k); for (const s in S.look) if (S.look[s] === k) delete S.look[s]; } else if (t === 'b') { if (!S.pets.includes(k)) continue; S.pets = S.pets.filter(q => q !== k); if (S.pet === k) S.pet = ''; } else { let q = n; const v = Math.min(q, S.inv[k] || 0); q -= v; if (v) { S.inv[k] -= v; if (!S.inv[k]) delete S.inv[k]; } if (q) { op.sacaMueble(k, q); } } menos++; }
  if (o.elige) S.recl = 0; S.bz.push(o.id); S.bz = S.bz.slice(-80); op.save(); op.avisa(); op.sube();
  const nar = S.coins - antes; if (o.elige) tarjeta({tit: 'Tu parcela', txt: o.txt, bot: 'Elegir ahora', va: op.elige}); else if (nar > 0 || da.length || o.txt) tarjeta({tit: o.tit || (nar > 0 || da.length ? '¡Te llegó un regalo!' : 'CapiWorld'), txt: o.txt, nar, cosas: da}); else if (nar < 0 || menos) op.toast('Un administrador hizo un cambio en tu partida');
};
const reparte = () => { clearTimeout(reloj); reloj = null; if (!cola.length) return; if (!puede()) { reloj = setTimeout(reparte, 1500); return; } const o = cola.shift(); aplicar(o); if (o.id[0] === 'b') op.pedir({buz: o.id}); if (cola.length) reloj = setTimeout(reparte, 60); };
/* ---------- carteles que tapan todo ---------- */
const tapa = (id, tit, txt, boton, f) => { let d = document.getElementById(id); if (!d) { d = el(document.body, 'dialog', null, 'avi'); d.id = id; d.oncancel = e => e.preventDefault(); } d.replaceChildren(); el(d, 'h2', tit); el(d, 'p', txt); if (boton) { const b = el(d, 'button', boton, 'go'); b.onclick = f; } if (!d.open) d.showModal(); return d; };
const cuando = t => new Date(t).toLocaleString('es-AR', {weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false});
const novedades = () => { const c = A.cartel; if (!c) return; let v = ''; try { v = localStorage.getItem('villa-carpincho-cartel'); } catch (e) {} if (v === c.id) return; if (!op.dentro() || op.S.tut) { setTimeout(novedades, 4000); return; } try { localStorage.setItem('villa-carpincho-cartel', c.id); } catch (e) {} tarjeta({tit: c.tit || 'Novedades', txt: c.m, bot: 'Entendido'}); };
export const recibe = o => {
  if (o.t === 'buz' && o.o && typeof o.o.id === 'string') { if (!cola.some(q => q.id === o.o.id)) cola.push(o.o); reparte(); }
  else if (o.t === 'aviso') tarjeta({tit: o.tit, txt: o.m, bot: 'Entendido'});
  else if (o.t === 'aj') { const a = A; A = o; if (a.chat && !o.chat) op.toast('El chat está apagado por ahora'); if (por() > 1 && a.x !== o.x) { const va = () => { if (!op.dentro()) return setTimeout(va, 3000); op.toast(`¡Evento! Los minijuegos dan ×${por()} naranjas`); }; va(); } const m = document.getElementById('avi-mant'); if (o.mant) tapa('avi-mant', 'Volvemos enseguida', o.mant.m, 'Probar de nuevo', () => location.reload()); else if (m && m.open) location.reload(); if (!a.cartel || o.cartel?.id !== a.cartel.id) novedades(); }
  else if (o.t === 'susp') { fuera = true; op.cierra(); if (o.sale) tapa('avi-susp', 'Saliste de la sala', o.m || 'Un administrador te sacó de la sala.', 'Volver a entrar', () => location.reload()); else tapa('avi-susp', 'Tu carpincho está suspendido', (o.m ? 'Motivo: ' + o.m + '. ' : '') + (o.hasta ? 'Podés volver el ' + cuando(o.hasta) + '.' : 'La suspensión no tiene fecha de fin.')); }
};
export const robot = () => ({A, cola, fila, fuera});
/* ---------- versión nueva: el que dejó el juego abierto se queda con el mapa viejo hasta que recarga ---------- */
const MIA = /[?&]v=(\w+)/.exec(import.meta.url)?.[1]; let miro = 0, dije = 0, tapado = 0; const VA = 'villa-carpincho-version';
const recarga = v => { try { sessionStorage.setItem(VA, v); } catch (e) {} op.save(); setTimeout(() => location.reload(), 300); };
const hayNueva = async vuelve => {
  const n = Date.now(); if (!MIA || document.hidden || fuera || n - miro < 60000) return; miro = n;
  let v = null; try { const r = await fetch('/', {cache: 'no-store'}); if (r.ok) v = /juego\.js\?v=(\w+)/.exec(await r.text())?.[1]; } catch (e) {} if (!v || v === MIA) return;
  let ya = null; try { ya = sessionStorage.getItem(VA); } catch (e) {} // si ya recargó por esta misma y sigue igual, no insiste solo
  if (ya !== v && vuelve && !op.ocupado() && !document.querySelector('dialog[open]')) return recarga(v);
  if (n - dije < 12e5) return; dije = n; tarjeta({tit: '¡Hay una versión nueva!', txt: 'Actualizá el juego para ver los lugares y las cosas nuevas. Tu partida queda guardada.', bot: 'Actualizar', va: () => recarga(v)});
};
document.addEventListener('visibilitychange', () => { if (document.hidden) tapado = Date.now(); else hayNueva(tapado && Date.now() - tapado > 30000); }); setInterval(hayNueva, 300000, false);
export const revisa = hayNueva;
