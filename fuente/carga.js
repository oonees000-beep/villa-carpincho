// Los minijuegos no vienen con el juego: se bajan solos cuando ya estás paseando, o en el momento si tocás uno antes.
let M = null, P = null;
export const traerJuegos = () => P ??= import('./minijuegos.js').then(m => { M = m; m.MJ.preparar(); return m; }).catch(e => { P = null; throw e; });
/* hace algo que necesita los minijuegos; si tardan, avisa */
let turno = 0; export const conJuegos = (f, toast) => { if (M) return f(); const n = ++turno, a = setTimeout(() => toast('Abriendo el juego…'), 450); traerJuegos().then(() => { clearTimeout(a); if (n === turno) f(); }, () => { clearTimeout(a); /* si salió una versión nueva, la vieja ya no encuentra sus partes: se recarga una sola vez */ let ya = 1; try { ya = sessionStorage.getItem('capi-recarga'); sessionStorage.setItem('capi-recarga', '1'); } catch (e) {} if (navigator.onLine && !ya) return location.reload(); toast('No se pudo abrir el juego. Fijate tu conexión y probá de nuevo.'); }); };
const si = k => (...a) => M ? M.MJ[k](...a) : false;
export const MJ = {get JUEGOS() { return M.MJ.JUEGOS; }};
for (const k of ['activo', 'enPausa', 'conPalanca', 'palanca', 'cuadro', 'tecla', 'jugar', 'cerrar', 'robot']) MJ[k] = si(k);
export const AU = {get CAPITULOS() { return M.AU.CAPITULOS; }, get NIVELES_T() { return M.AU.NIVELES_T; }, nuevoTorneo: n => M.AU.nuevoTorneo(n)};
/* se cumple un ratito después de entrar: lo que no hace falta para empezar espera a esto */
let ya; export const adentro = new Promise(r => { ya = r; }), entre = () => ya();
