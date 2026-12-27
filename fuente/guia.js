// Pío, el pajarito que muestra lo básico la primera vez. Son pocos pasos cortos y se puede saltear en cualquier momento.
import {suena} from './sonidos.js';
const $ = i => document.getElementById(i); let op, n = -1, P = [], G = null, x = 0, y = 0, vuela = 0, desde = null, abrio = false, anillo, globo, pio, dir = 1, alto = 0, chau = 0;
/* Pío es un benteveo. pio.webp: parado, guiñada y cuatro momentos del aleteo */
const CARA = 'pio.webp?v=PIOV', L = 112, PISO = 95, VUELO = [2, 3, 4, 5, 4, 3]; let foto = null;
const rect = i => { const e = $(i); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? {x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height} : null; };
const toca = () => matchMedia('(pointer:coarse)').matches;
export const activa = () => n >= 0;
export const empezar = o => {
  if (n >= 0) return; op = o; const meta = op.lugarCerca();
  P = [
    {t: `¡Hola, ${op.nombre()}! Soy Pío. ¿Te muestro lo básico? Es un minutito.`, d: () => op.yo(), b: 'Dale', no: 'Ahora no'},
    {t: toca() ? 'Tocá el piso, donde está el círculo, y tu carpincho va caminando.' : 'Hacé clic en el círculo para ir caminando. También podés usar las flechas.', d: () => op.piso(...meta), hecho: () => op.lejos(...meta) < 1.2, suelo: 1},
    {t: '¡Eso! Estas son tus naranjas. Las ganás jugando y con ellas comprás ropa, mascotas y cosas para tu casa.', d: () => caja('coins'), b: 'Siguiente'},
    {t: 'Con el mapa vas rápido a las tiendas, los juegos y tu casa. Abrilo y chusmealo.', d: () => rect('b-map'), hecho: () => { if ($('md').open) abrio = true; return abrio && !$('md').open; }},
    {t: 'Acá charlás con los demás. Si tocás a otro jugador, lo podés agregar como amigo.', d: () => rect('ct'), b: 'Siguiente'},
    {t: 'Estos circulitos marcan las tiendas y los juegos: tocás uno y entrás. ¡Listo, a pasear!', d: () => op.puerta() || op.yo(), b: '¡Gracias, Pío!'}
  ];
  G = document.createElement('div'); G.id = 'gu'; G.innerHTML = `<div id="gu-a"></div><div id="gu-g" role="status"><p></p><div class="gu-b"></div><div class="gu-p"></div></div><div id="gu-p"><i style="background-image:url(${CARA})"></i></div>`; document.body.append(G); anillo = $('gu-a'); globo = $('gu-g'); pio = $('gu-p'); foto = pio.firstChild; x = innerWidth + 60; y = innerHeight * .2; new Image().src = CARA; abrio = false; chau = 0; ir(0);
};
const caja = i => { const r = $(i).parentElement.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height}; };
const ir = k => {
  n = k; desde = {x, y, t: performance.now()}; vuela = 1; globo.classList.remove('ve'); const q = P[k]; globo.querySelector('p').textContent = q.t; const b = globo.querySelector('.gu-b'), pt = globo.querySelector('.gu-p'); b.replaceChildren(); pt.replaceChildren();
  const bo = (t, f, c) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = t; if (c) e.className = c; e.onclick = f; b.append(e); }; if (k) { const s = document.createElement('span'); s.textContent = `${k} de ${P.length - 1}`; b.append(s); if (k < P.length - 1) bo('Saltear', () => fin(false), 'gu-s'); }
  if (q.no) bo(q.no, () => fin(false)); if (q.b) bo(q.b, sigue, 'go'); alto = globo.offsetHeight;
};
const sigue = () => { if (n < P.length - 1) ir(n + 1); else fin(true); };
const fin = bien => { op.fin(bien); n = -1; chau = 1; globo.classList.remove('ve'); anillo.style.opacity = 0; const g = G; const al = setInterval(() => cuadro(true), 40); setTimeout(() => clearInterval(al), 950); pio.style.transition = 'transform .9s cubic-bezier(.5,0,.9,.6)'; pio.style.transform = `translate(${innerWidth + 90}px,${-90}px)`; setTimeout(() => g.remove(), 950); };
const cuadro = v => { const t = performance.now(), c = v ? VUELO[Math.floor(t / 62) % 6] : t % 3400 < 150 ? 1 : 0; foto.style.backgroundPositionX = c * 20 + '%'; };
/* se llama en cada cuadro del mundo */
export const anda = (dt, ve) => {
  if (n < 0) return; G.hidden = !ve; if (!ve) { const q = P[n]; if (q.hecho && n === 3) q.hecho(); return; } const q = P[n]; if (q.hecho && q.hecho()) { suena('pop'); sigue(); return; }
  const W = innerWidth, H = innerHeight, d = q.d() || {x: W / 2, y: H / 2, w: 0, h: 0}, w = globo.offsetWidth, h = globo.offsetHeight || alto, m = 10; const tx = Math.max(24, Math.min(W - 24, d.x)), ty = Math.max(90, Math.min(H - 60, d.y)), arriba = ty > H * .42;
  /* al enseñar a caminar, el globo va abajo (o a un costado si la pantalla es bajita) para no tapar al carpincho ni al círculo */ const baja = q.suelo && H < 480, gx = baja ? m : Math.max(m, Math.min(W - w - m, tx - w / 2)), gy = q.suelo ? Math.max(96 + 44 * baja, H - h - 150) : arriba ? Math.max(96, ty - d.h / 2 - 20 - h) : Math.min(H - h - 150, ty + d.h / 2 + 94); globo.style.transform = `translate(${gx}px,${gy}px)`;
  /* Pío se para en el borde de arriba del globo, del lado de lo que está mostrando */
  const px = Math.max(gx, Math.min(gx + w - L, tx - L / 2)), py = gy - PISO; if (vuela > 0) { vuela = Math.max(0, 1 - (performance.now() - desde.t) / 750); const u = 1 - vuela, e = u * u * (3 - 2 * u); dir = px >= desde.x ? 1 : -1; x = desde.x + (px - desde.x) * e; y = desde.y + (py - desde.y) * e - Math.sin(u * Math.PI) * 46; if (!vuela) { globo.classList.add('ve'); suena('tic'); } } else { x = px; y = py; if (Math.abs(tx - x - L / 2) > 14) dir = tx > x + L / 2 ? 1 : -1; }
  cuadro(vuela > 0); pio.style.transform = `translate(${x}px,${y}px) scaleX(${dir})`;
  const v = n > 0 && !vuela; anillo.style.opacity = v ? 1 : 0; anillo.className = q.suelo ? 'su' : ''; const aw = q.suelo ? 84 : Math.max(44, d.w + 12), ah = q.suelo ? 48 : Math.max(44, d.h + 12); anillo.style.width = aw + 'px'; anillo.style.height = ah + 'px'; anillo.style.transform = `translate(${d.x - aw / 2}px,${d.y - ah / 2}px)`;
};
export const robot = () => n;
