// Configuración de este aparato: nitidez de la imagen, con qué se camina (dedo, flechas o joystick), sombras y cuadros por segundo.
const LS = 'villa-carpincho-ajustes', $ = i => document.getElementById(i);
export const A = {res: 'auto', ctl: 'dedo', lado: 'izq', tam: 'm', sombras: 1, fps: 0, trato: 1};
const VALE = {res: ['auto', 'baja', 'media', 'alta', 'max'], ctl: ['dedo', 'flechas', 'joystick'], lado: ['izq', 'der'], tam: ['c', 'm', 'g'], sombras: [0, 1], fps: [0, 1], trato: [0, 1]};
try { const o = JSON.parse(localStorage.getItem(LS) || '{}'); for (const k in VALE) if (VALE[k].includes(o[k])) A[k] = o[k]; } catch (e) {}
export const poner = (k, v) => { if (!VALE[k].includes(v)) return; A[k] = v; try { localStorage.setItem(LS, JSON.stringify(A)); } catch (e) {} verPalanca(); };
/* puntos por píxel de pantalla. En automático manda el juego; si no, lo elegido */
const ESC = d => d >= 2 ? {baja: 1.25, media: 1.75, alta: Math.min(d, 2.5), max: Math.min(Math.max(d, 2.5), 3.5)} : {baja: .7, media: 1, alta: 1.5, max: 2};
export const nitidez = (auto, q = A.res) => q === 'auto' ? auto : ESC(devicePixelRatio || 1)[q];
/* ---------- flechas y joystick ---------- un solo control: la dirección sale de dónde está el dedo respecto del centro */
export const palanca = {x: 0, y: 0};
let id = null, listo = 0, avisa = () => {}, visible = null;
const suelta = () => { id = null; palanca.x = palanca.y = 0; const p = $('pd'); if (!p) return; p.style.setProperty('--x', '0px'); p.style.setProperty('--y', '0px'); p.dataset.d = ''; };
const lee = e => { const p = $('pd'), r = p.getBoundingClientRect(), m = r.width / 2; let x = (e.clientX - r.left - m) / m, y = (e.clientY - r.top - m) / m; const d = Math.hypot(x, y);
  if (A.ctl === 'flechas') { if (d < .2) { palanca.x = palanca.y = 0; p.dataset.d = ''; return; } const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)), k = Math.PI / 4 * a; palanca.x = Math.round(Math.cos(k) * 100) / 100; palanca.y = Math.round(Math.sin(k) * 100) / 100; p.dataset.d = (palanca.x > .3 ? 'r' : palanca.x < -.3 ? 'l' : '') + (palanca.y > .3 ? 'b' : palanca.y < -.3 ? 't' : ''); return; }
  const q = Math.min(1, d / .72), c = d > .01 ? q / d : 0; x *= c; y *= c; palanca.x = q < .16 ? 0 : x; palanca.y = q < .16 ? 0 : y; p.style.setProperty('--x', x * m * .56 + 'px'); p.style.setProperty('--y', y * m * .56 + 'px'); };
export const prepararPalanca = usar => { if (listo) return; listo = 1; avisa = usar; const p = $('pd'); p.onpointerdown = e => { e.preventDefault(); id = e.pointerId; try { p.setPointerCapture(id); } catch (x) {} lee(e); }; p.onpointermove = e => { if (e.pointerId === id) lee(e); }; p.onpointerup = p.onpointercancel = p.onlostpointercapture = e => { if (e.pointerId === id) suelta(); }; $('pu').onpointerdown = e => { e.preventDefault(); avisa(); }; $('pu').onclick = e => { if (e.detail === 0) avisa(); }; for (const q of [p, $('pu')]) q.oncontextmenu = e => e.preventDefault(); addEventListener('blur', suelta); verPalanca(); };
const verPalanca = () => { const o = $('pal'); if (!o) return; o.className = `${A.ctl} ${A.lado} t${A.tam}`; suelta(); };
/* dónde se muestra: '' no, 'm' mundo, 'p' pozo, 'j' minijuego */
export const mostrar = (d, t) => { /* con el dedo no hay palanca, pero sí el botón de saltar (en la compu, la barra espaciadora) */ if (A.ctl === 'dedo' && (d !== 'm' || !matchMedia('(pointer:coarse)').matches)) d = ''; if (d !== visible) { visible = d; const o = $('pal'); o.hidden = !d; o.dataset.en = d; suelta(); } if (d === 'm' && $('pu').textContent !== t) $('pu').textContent = t; };
