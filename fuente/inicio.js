// Pantalla de inicio: aparece antes de cargar el mundo. Acá se entra con Google, se elige el nombre y recién después se abre el juego.
import * as CU from './cuenta.js';
import { botonDiscord } from './discord.js';
import { portada } from './sonidos.js';
const $ = i => document.getElementById(i); let op, abierta = false, clave = '', paso = 'inicio', propio = '', entrando = false, tarde = false, saludado = false, oyeNombre = null, listo = null;
export const enInicio = () => abierta;
const el = (p, e, x, c) => { const q = document.createElement(e); if (x != null) q.textContent = x; if (c) q.className = c; p.append(q); return q; }, boton = (p, t, f, c, id) => { const b = el(p, 'button', t, c); b.type = 'button'; b.onclick = f; if (id) b.id = id; return b; };
const chapa = t => { $('in-n').textContent = t || ''; $('in-n').hidden = !t; }, falla = t => { const e = $('in-e'); if (e) { e.textContent = t; e.hidden = !t; } };
const limpio = t => t.replace(/\s+/g, ' ').trim(), sirve = t => /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9][A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]{1,14}[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]$/.test(t);
const pie = (p, L) => { const q = el(p, 'p', null, 'in-p'); for (const [t, f] of L) boton(q, t, f); };
const legal = p => { const q = el(p, 'p', null, 'in-l'), a = (t, h) => { const x = el(q, 'a', t); x.href = h; x.target = '_blank'; x.rel = 'noopener'; }; q.append('Al jugar aceptás los '); a('Términos', '/terminos.html'); q.append(' y la '); a('Privacidad', '/privacidad.html'); q.append('.'); };
const google = p => { if (CU.enApp()) { el(p, 'p', 'Para entrar con Google, abrí capiworld.online en Chrome o en Safari.', 'in-t'); return; } const g = el(p, 'div', null, 'ggb'); g.id = 'ggb'; el(g, 'p', 'Conectando…', 'in-t'); };
const como = () => { const S = op.S; if (CU.conCuenta() && CU.eligiendo()) return 'dos'; if (CU.conCuenta() && !CU.alDia() && !tarde) return 'trae'; if (S.in) return CU.conCuenta() ? 'cuenta' : 'sigue'; return CU.conCuenta() || paso === 'nombre' ? 'nombre' : 'nuevo'; };
/* se vuelve a dibujar solo si cambió algo: así el botón de Google no parpadea */
export const pinta = () => {
  if (!abierta || entrando) return; const S = op.S, m = como(), k = [m, op.nombre(), S.coins, CU.disponible()].join('|'); if (k === clave) return; clave = k; const c = $('in'); c.replaceChildren(); c.dataset.m = m;
  if (m === 'nuevo') { chapa(''); if (CU.disponible() || !tarde) google(c); el(c, 'p', 'Con Google, tu partida te sigue a cualquier aparato.', 'in-t'); boton(c, 'Jugar sin cuenta', () => { paso = 'nombre'; pinta(); }, '', 'in-sin'); botonDiscord(c, 'Unite al Discord'); pie(c, [['Tengo un código', op.codigo], ['Reglas', op.reglas]]); legal(c); if (CU.disponible()) CU.pideBoton(); }
  else if (m === 'nombre') { chapa(propio || op.nombre()); el(c, 'h2', 'Elegí tu nombre'); const f = el(c, 'form', null, 'in-f'), i = el(f, 'input'); i.id = 'in-i'; i.maxLength = 16; i.placeholder = 'Escribí el tuyo'; i.ariaLabel = 'Tu nombre en el juego'; i.autocomplete = 'off'; i.spellcheck = false; i.value = propio; i.oninput = () => { propio = limpio(i.value); falla(''); chapa(propio || op.nombre()); }; const d = boton(f, 'Al azar', () => { propio = i.value = ''; falla(''); op.azar(); clave = [m, op.nombre(), S.coins, CU.disponible()].join('|'); chapa(op.nombre()); }); d.id = 'in-az';
    el(c, 'p', 'Lo ven todos. No pongas tu nombre real ni tu apellido.', 'in-t'); const e = el(c, 'p', '', 'in-e'); e.id = 'in-e'; e.hidden = true; e.setAttribute('role', 'alert'); const b = boton(c, 'Entrar al mundo', () => entrar(), 'go gde', 'i-go'); f.onsubmit = q => { q.preventDefault(); b.click(); }; if (!CU.conCuenta()) pie(c, [['Volver', () => { paso = 'inicio'; pinta(); }]]); }
  else if (m === 'trae') { chapa(''); el(c, 'h2', 'Buscando tu partida…'); el(c, 'p', 'Un segundito.', 'in-t'); }
  else if (m === 'dos') { chapa(''); el(c, 'h2', 'Encontramos dos partidas'); boton(c, 'Elegir con cuál seguir', CU.elegirDeNuevo, 'go gde'); }
  else { chapa(''); el(c, 'h2', `¡Hola, ${op.nombre()}!`); const q = el(c, 'p', null, 'in-d'); el(q, 'i', null, 'coin'); q.append(S.coins.toLocaleString('es-AR') + ' naranjas'); boton(c, 'Entrar al mundo', () => entrar(), 'go gde', 'i-go'); botonDiscord(c, 'Unite al Discord');
    if (m === 'cuenta') { el(c, 'p', CU.alDia() ? 'Tu cuenta de Google está lista.' : 'Sin conexión. Tu cuenta se pone al día cuando vuelva.', 'in-t'); pie(c, [['Usar otra cuenta', CU.cerrarSesion]]); } else { if (CU.disponible()) { el(c, 'p', 'Para no perder tu partida, guardala en tu cuenta:', 'in-t'); google(c); CU.pideBoton(); } pie(c, [['Tengo un código', op.codigo], ['Reglas', op.reglas]]); } }
};
export const nombreDice = o => { if (oyeNombre) oyeNombre(o); };
const espera = (vale, ms) => new Promise(r => { const t = setTimeout(() => { oyeNombre = null; r(null); }, ms); oyeNombre = o => { if (!vale(o.r)) return; clearTimeout(t); oyeNombre = null; r(o.r); }; });
const pausa = ms => new Promise(r => setTimeout(r, ms));
/* el nombre propio se revisa acá mismo: si ya está usado, se avisa antes de cargar el juego */
const entrar = async () => {
  if (entrando) return; const S = op.S, b = $('i-go'), nuevo = !S.in; if (nuevo && propio && !sirve(propio)) { falla('Tiene que tener de 3 a 16 letras o números.'); return; }
  entrando = true; b.disabled = true; b.textContent = 'Entrando…'; const quedo = t => { entrando = false; b.disabled = false; b.textContent = 'Entrar al mundo'; falla(t); };
  if (nuevo && propio && propio !== S.apodo) {
    if (!saludado) { const r = espera(q => q === 'es', 6000); if (!op.saluda()) { quedo('Todavía se está conectando. Probá de nuevo en un ratito.'); return; } saludado = true; await r; }
    let r = null; for (let i = 0; i < 3; i++) { const q = espera(x => x !== 'es', 6000); op.pideNombre(propio); r = await q; if (r !== 'despacio') break; await pausa(1300); }
    if (r !== 'listo' && r !== 'igual') { quedo(r === 'usado' ? 'Ese nombre ya lo tiene otro. Probá con uno distinto.' : r === 'mal' ? 'Ese nombre no se puede usar. Probá con otro.' : r === 'espera' ? 'Todavía no podés cambiar tu nombre. Dejalo vacío para seguir con el que tenés.' : 'No se pudo guardar el nombre. Probá de nuevo.'); return; }
  }
  if (!abierta) return; abierta = false; chapa(''); $('load').classList.remove('inicio'); $('in').hidden = true; $('load').style.removeProperty('--in'); listo(nuevo);
};
/* se cumple cuando la persona toca Entrar; dice si es nueva */
export const abrir = o => { op = o; abierta = true; portada(); $('load').classList.add('inicio'); $('in').hidden = false; pinta(); const mide = new ResizeObserver(() => { if (!abierta) { mide.disconnect(); return; } $('load').style.setProperty('--in', $('in').offsetHeight + 26 + 'px'); }); mide.observe($('in')); setTimeout(() => { tarde = true; pinta(); }, 8000); return new Promise(r => { listo = r; }); };
export const robot = () => ({m: como(), clave});
