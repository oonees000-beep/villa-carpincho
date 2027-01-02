// Pío, el pajarito que muestra lo básico la primera vez. Son pocos pasos cortos y se puede saltear en cualquier momento.
import {suena} from './sonidos.js';
import {A} from './ajustes.js';
const $ = i => document.getElementById(i); let op, n = -1, P = [], G = null, x = 0, y = 0, vuela = 0, desde = null, abrio = false, anillo, globo, pio, dir = 1, alto = 0, chau = 0, acto = null;
/* Pío es un benteveo. pio.webp: parado, guiñada y cuatro momentos del aleteo */
const CARA = 'pio.webp?v=PIOV', L = 112, PISO = 95, VUELO = [2, 3, 4, 5, 4, 3]; let foto = null;
const rect = i => { const e = $(i); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? {x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height} : null; };
const toca = () => matchMedia('(pointer:coarse)').matches;
/* en qué lugar tiene sentido el paso: los de la parcela, en un barrio; el resto, en la plaza */
export const sirve = sc => { const q = P[n]; if (!q) return false; if (q.ba && sc === 'mundo') { op.parcela.cancela(); sigue(); return true; } return q.ba ? /^b\d/.test(sc) : sc === 'mundo'; };
export const activa = () => n >= 0;
export const empezar = o => {
  if (n >= 0) return; op = o; let meta = null; const ahi = () => meta ??= op.lugarCerca();
  const Q = op.parcela, nueva = Q.nueva(); P = [
    {t: `¡Hola, ${op.nombre()}! Soy Pío. ¿Te muestro lo básico? Es un minutito.`, d: () => op.yo(), b: 'Dale', no: 'Ahora no'},
    {si: toca, t: '¿Cómo querés moverte? Después lo podés cambiar en Configuración.', d: () => op.yo(), elige: [['joystick', 'Joystick', 'Recomendado'], ['flechas', 'Flechas'], ['dedo', 'Solo el dedo']], pulsa: k => { op.control(k); meta = null; }},
    {t: () => !toca() ? 'Hacé clic en el círculo para ir caminando. También podés usar las flechas.' : A.ctl === 'dedo' ? 'Tocá el piso, donde está el círculo, y tu carpincho va caminando.' : A.ctl === 'joystick' ? 'Mové el joystick y llevá a tu carpincho hasta el círculo.' : 'Usá las flechas para llevar a tu carpincho hasta el círculo.', d: () => op.piso(...ahi()), hecho: () => op.lejos(...ahi()) < 1.2, suelo: 1},
    {t: '¡Eso! Estas son tus naranjas. Las ganás jugando y con ellas comprás ropa, mascotas y cosas para tu casa.', d: () => caja('coins'), b: 'Siguiente'},
    {t: 'Con el mapa vas rápido a las tiendas, los juegos y tu casa. Abrilo y chusmealo.', d: () => rect('b-map'), hecho: () => { if ($('md').open) abrio = true; return abrio && !$('md').open; }},
    {si: () => Q.faltaCuenta(), t: 'En los barrios podés tener tu propia parcela y armar tu casa. Para reclamarla necesitás una cuenta: entrás con Google y listo.', d: () => op.yo(), b: 'Crear cuenta', antes: Q.cuenta, no: 'Después', salta: 0, sigue: 1, corto: 1},
    {si: () => !Q.faltaCuenta() && Q.hay(), t: nueva ? 'Ahora lo mejor: en los barrios hay una parcela para vos. ¿Vamos a elegirla?' : '¿Te acordás de tu parcela? Vamos a verla.', d: () => op.yo(), b: '¡Vamos!', antes: Q.ir, no: 'Después', salta: 2, corto: 1},
    {si: () => nueva && Q.enBarrio(), ba: 1, suelo: 1, t: 'Caminá hasta un terreno libre que te guste y reclamalo. Más adelante te podés mudar.', d: () => { const e = Q.cerca(); return e && op.piso(...e); }, hecho: Q.lista, boton: () => { const l = Q.frente(); return l >= 0 && `Reclamar terreno ${l + 1}`; }, pulsa: Q.reclama},
    {si: Q.enBarrio, ba: 1, t: (nueva ? '¡Ya es tuya! ' : 'Esta es tu parcela. ') + 'Entrá a la casa para ponerle muebles. Afuera, con Decorar, armás el jardín.', d: () => rect('b-edit') || op.yo(), b: 'Volver a la plaza', antes: Q.volver, corto: 1},
    {t: 'Acá charlás con los demás. Si tocás a otro jugador, lo podés agregar como amigo.', d: () => rect('ct'), b: 'Siguiente'},
    {t: 'Estos circulitos marcan las tiendas y los juegos: tocás uno y entrás. ¡Listo, a pasear!', d: () => op.puerta() || op.yo(), b: '¡Gracias, Pío!'}
  ];
  G = document.createElement('div'); G.id = 'gu'; G.innerHTML = `<div id="gu-a"></div><div id="gu-g" role="status"><p></p><div class="gu-b"></div><div class="gu-p"></div></div><div id="gu-p"><i style="background-image:url(${CARA})"></i></div>`; document.body.append(G); anillo = $('gu-a'); globo = $('gu-g'); pio = $('gu-p'); foto = pio.firstChild; x = innerWidth + 60; y = innerHeight * .2; new Image().src = CARA; abrio = false; chau = 0; ir(0);
};
const caja = i => { const r = $(i).parentElement.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height}; };
const ir = k => {
  n = k; desde = {x, y, t: performance.now()}; vuela = 1; globo.classList.remove('ve'); const q = P[k]; globo.querySelector('p').textContent = typeof q.t === 'function' ? q.t() : q.t; globo.querySelector('.gu-o')?.remove(); if (q.elige) { const o = document.createElement('div'); o.className = 'gu-o'; for (const [k, t, r] of q.elige) { const e = document.createElement('button'); e.type = 'button'; e.textContent = t; if (r) { e.className = 'go'; const s = document.createElement('small'); s.textContent = r; e.append(s); } e.onclick = () => { suena('tic'); q.pulsa(k); sigue(); }; o.append(e); } globo.querySelector('p').after(o); } const b = globo.querySelector('.gu-b'), pt = globo.querySelector('.gu-p'); b.replaceChildren(); pt.replaceChildren();
  const bo = (t, f, c) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = t; if (c) e.className = c; e.onclick = f; b.append(e); }; if (k) { const s = document.createElement('span'); s.textContent = `${k} de ${P.length - 1}`; b.append(s); if (k < P.length - 1 && !q.corto) bo('Saltear', () => fin(false), 'gu-s'); }
  if (q.no) bo(q.no, () => { if (q.sigue) { sigue(); return; } if (!q.salta) { fin(false); return; } ir(k + q.salta + 1); }); if (q.b) bo(q.b, () => { if (q.antes) q.antes(); sigue(); }, 'go'); acto = null; if (q.boton) { bo('Reclamar', q.pulsa, 'go'); acto = b.lastChild; acto.hidden = true; } alto = globo.offsetHeight;
};
const sigue = () => { let k = n + 1; while (P[k] && P[k].si && !P[k].si()) k++; if (P[k]) ir(k); else fin(true); };
const fin = bien => { op.fin(bien); n = -1; chau = 1; globo.classList.remove('ve'); anillo.style.opacity = 0; const g = G; const al = setInterval(() => cuadro(true), 40); setTimeout(() => clearInterval(al), 950); pio.style.transition = 'transform .9s cubic-bezier(.5,0,.9,.6)'; pio.style.transform = `translate(${innerWidth + 90}px,${-90}px)`; setTimeout(() => g.remove(), 950); };
/* con la pantalla acostada el globo va a un costado, y se cambia de lado solo si taparía el círculo */
let lado = 0; const costado = (tx, W, w, m) => { if (!lado && tx < m + w + 40) lado = 1; else if (lado && tx > W - w - m - 40) lado = 0; return lado ? W - w - m : m; };
const cuadro = v => { const t = performance.now(), c = v ? VUELO[Math.floor(t / 62) % 6] : t % 3400 < 150 ? 1 : 0; foto.style.backgroundPositionX = c * 20 + '%'; };
/* se llama en cada cuadro del mundo */
export const anda = (dt, ve) => {
  if (n < 0) return; G.hidden = !ve; if (!ve) { const q = P[n]; if (q.hecho && n === 4) q.hecho(); return; } const q = P[n]; if (q.hecho && q.hecho()) { suena('pop'); sigue(); return; }
  if (acto) { const t = q.boton(); acto.hidden = !t; const s = globo.querySelector('.gu-s'); if (s) s.hidden = !!t; if (t && acto.textContent !== t) acto.textContent = t; }
  const W = innerWidth, H = innerHeight, d = q.d() || {x: W / 2, y: H / 2, w: 0, h: 0}, w = globo.offsetWidth, h = globo.offsetHeight || alto, m = 10; const tx = Math.max(24, Math.min(W - 24, d.x)), ty = Math.max(90, Math.min(H - 60, d.y)), arriba = ty > H * .42;
  /* nada de esto tapa los botones de abajo. Cuando hay que caminar, el globo va abajo, o arriba si la pantalla es bajita (y a un costado si está acostada), para ver al carpincho y al círculo */
  const c = rect('ct'), piso = W < 1280 && c && c.y > H * .4 ? c.y - c.h / 2 - 12 : H - 84, pal = $('pal'), conP = pal && !pal.hidden, alta = q.suelo && (H < 640 || conP), acost = H < 640 && W > H, gx = acost && alta ? costado(tx, W, w, m) : Math.max(m, Math.min(W - w - m, (q.suelo ? W / 2 : tx) - w / 2)), gy = q.elige ? Math.max(8, H - h - 14) : alta ? H < 640 ? 80 : 124 : q.suelo ? piso - h : arriba ? Math.max(96, Math.min(piso - h, ty - d.h / 2 - 20 - h)) : Math.min(piso - h, ty + d.h / 2 + 94); globo.style.transform = `translate(${gx}px,${gy}px)`;
  /* Pío se para en el borde del globo, del lado de lo que está mostrando; si quedaría encima del carpincho, se corre a la punta */
  const py = alta ? gy + h - 16 : gy - PISO; let px = Math.max(gx, Math.min(gx + w - L, tx - L / 2)); if (n && py < H / 2 + 60 && py + L > H / 2 - 60 && px < W / 2 + 40 && px + L > W / 2 - 40) px = tx < W / 2 ? gx : gx + w - L; if (alta && acost) px = gx > W / 2 ? gx + w - L : gx;
  if (vuela > 0) { vuela = Math.max(0, 1 - (performance.now() - desde.t) / 750); const u = 1 - vuela, e = u * u * (3 - 2 * u); dir = px >= desde.x ? 1 : -1; x = desde.x + (px - desde.x) * e; y = desde.y + (py - desde.y) * e - Math.sin(u * Math.PI) * 46; if (!vuela) { globo.classList.add('ve'); suena('tic'); } } else { x = px; y = py; if (Math.abs(tx - x - L / 2) > 14) dir = tx > x + L / 2 ? 1 : -1; }
  cuadro(vuela > 0); pio.style.transform = `translate(${x}px,${y}px) scaleX(${dir})`;
  const v = n > 0 && !vuela; anillo.style.opacity = v ? 1 : 0; anillo.className = q.suelo ? 'su' : ''; const aw = q.suelo ? 84 : Math.max(44, d.w + 12), ah = q.suelo ? 48 : Math.max(44, d.h + 12); anillo.style.width = aw + 'px'; anillo.style.height = ah + 'px'; anillo.style.transform = `translate(${d.x - aw / 2}px,${d.y - ah / 2}px)`;
};
export const robot = () => n;
