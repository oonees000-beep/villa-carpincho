// Cavar en la arena y pescar en el hielo: qué sale, el juego de la caña, la bolsa y las tiendas que compran.
import {HALL, HOYOS, MONTONES, hallazgo} from './regiones.js';
import {suena} from './sonidos.js';
import {shotFurn} from './escena.js';
const VUELVE = 5 * 60e3, $ = i => document.getElementById(i), azar = (a, b) => a + Math.random() * (b - a), PREMIO = {arena: ['explora', 'faraon'], pez: ['piluso']};
let op, A = null, P = null, tapa = 0, C = null; // A: lo que está haciendo ahora
export const activo = () => !!A, foto = k => shotFurn(k, hallazgo, .35);
const bolsa = () => { const S = op.S; if (!S.bol || typeof S.bol !== 'object' || Array.isArray(S.bol)) S.bol = {}; for (const k in S.bol) if (!Object.hasOwn(HALL, k) || !(S.bol[k] > 0)) delete S.bol[k]; return S.bol; };
const album = () => { const S = op.S; if (!S.alb || typeof S.alb !== 'object' || Array.isArray(S.alb)) S.alb = {}; return S.alb; };
const cavados = () => { const S = op.S; if (!S.cv || typeof S.cv !== 'object' || Array.isArray(S.cv)) S.cv = {}; return S.cv; };
const sortea = d => { const L = Object.keys(HALL).filter(k => HALL[k][3] === d); let t = L.reduce((s, k) => s + HALL[k][2], 0) * Math.random(); for (const k of L) if ((t -= HALL[k][2]) < 0) return k; return L[0]; };
/* tarjetita que muestra lo que salió */
const muestra = (pinta, t, n, raro) => { if (!C) { C = document.createElement('div'); C.id = 'hal'; C.setAttribute('role', 'status'); document.body.append(C); } const c = document.createElement('canvas'), a = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'); c.width = 280; c.height = 240; b.textContent = t; s.textContent = n; a.append(b, s); C.replaceChildren(c, a); pinta(c); C.className = raro ? 've raro' : 've'; clearTimeout(tapa); tapa = setTimeout(() => { C.className = ''; }, 2600); };
const conFoto = k => c => c.getContext('2d').drawImage(foto(k), 0, 0, 280, 240);
const guarda = k => { const h = HALL[k], B = bolsa(), L = album(), nuevo = !L[k]; B[k] = (B[k] || 0) + 1; L[k] = (L[k] || 0) + 1; op.save(); const raro = h[1] >= 28; suena(raro ? 'premio' : 'punto'); muestra(conFoto(k), h[0], (nuevo ? '¡Nuevo! ' : '') + `Vale ${h[1]} ${h[1] === 1 ? 'naranja' : 'naranjas'}`, raro); if (raro) for (const c of ['#ffc93c', '#ff7d5a', '#8fe07a']) op.motas.tira(op.me.x, .9, op.me.z, c, 9, 2, 3.4, .07); };
/* cada tanto aparece ropa: primero la que solo se consigue así, después cualquiera que falte */
const ropa = d => { const S = op.S, L = PREMIO[d].filter(k => !S.own.includes(k)), M = Object.keys(op.IT).filter(k => op.IT[k][0] !== 'disfraz' && !op.IT[k][3] && op.IT[k][2] <= 130 && !S.own.includes(k)), k = L.length && Math.random() < .5 ? L[Math.random() * L.length | 0] : M[Math.random() * M.length | 0] || L[0]; if (!k) return false; S.own.push(k); op.save(); suena('premio'); muestra(c => op.fotoRopa(k, c), op.IT[k][1], '¡Es ropa! Ya está en tu inventario', 1); for (const c of ['#ffc93c', '#ff9fc0']) op.motas.tira(op.me.x, .9, op.me.z, c, 12, 2, 3.4, .07); return true; };
const naranjas = n => { op.S.coins += n; op.save(); suena('moneda'); op.sube('+' + n); muestra(c => op.fotoNaranjas(c), `${n} naranjas`, 'Estaban enterradas'); };
export const corta = () => { if (!A) return; const q = A.q; A = null; op.gesto(null); if (P) P.hidden = true; if (q === 'pesca') op.boya(false); };

/* ---------- cavar ---------- */
export const cavar = i => { if (A) return; A = {q: 'cava', i, t: 0, n: 0}; op.gesto(8, 'pala'); };
const cavado = i => { cavados()[i] = Date.now() + VUELVE; montones(true); const r = Math.random(); if (r < .03 && ropa('arena')) return; if (r < .3) naranjas(Math.round(azar(4, 12))); else guarda(sortea('arena')); };
let miro = 0; export const montones = ya => { const n = Date.now(); if (!ya && n - miro < 700) return; miro = n; const c = cavados(); let cambio = false; MONTONES.forEach((_, i) => { const lleno = !(c[i] > n && c[i] < n + VUELVE + 1000); if (lleno && c[i]) delete c[i]; cambio = op.monton(i, lleno) || cambio; }); if (cambio) op.sombra(); };

/* ---------- pescar ---------- */
const panel = () => { if (!P) { P = document.createElement('div'); P.id = 'pes'; P.hidden = true; P.innerHTML = '<b role="status"></b><div class="pba"><i></i><u></u></div><div class="ppu"></div><button type="button" class="go"></button>'; P.querySelector('button').onpointerdown = e => { e.preventDefault(); if (A && A.f === 'espera') corta(); else toca(); }; P.querySelector('button').onclick = e => { if (!e.detail && A) A.f === 'espera' ? corta() : toca(); }; document.body.append(P); } return P; };
const pone = (t, b, barra) => { const p = panel(); p.hidden = false; p.querySelector('b').textContent = t; const x = p.querySelector('button'); x.textContent = b; x.className = A.f === 'espera' ? '' : 'go'; p.className = A.f; p.querySelector('.pba').hidden = p.querySelector('.ppu').hidden = !barra; };
const espera = () => { A.f = 'espera'; A.t = 0; A.va = azar(2.5, 6.5); A.am = azar(.8, 1.6); pone('Esperá a que pique…', 'Dejar de pescar'); };
export const pescar = i => { if (A) return; A = {q: 'pesca', i, t: 0}; op.gesto(9, 'cana'); const [x, z] = HOYOS[i]; op.boya(true, x, z); suena('salto'); setTimeout(() => { if (A && A.q === 'pesca') { suena('chapuzon'); op.motas.onda(x, z, .6); } }, 260); espera(); };
const lucha = () => { A.f = 'barra'; A.t = 0; A.u = 0; A.k = Math.random() < .035 ? 'ropa' : sortea('pez'); const v = A.k === 'ropa' ? 40 : HALL[A.k][1]; A.de = v >= 28 ? 3 : v >= 14 ? 2 : 1; A.an = Math.max(.17, .36 - v * .0024); A.ve = .62 + Math.min(.5, v * .007); A.van = 0; zona(); pone(A.de > 1 ? '¡Es grande! Tocá en lo verde' : '¡Tocá en lo verde!', '¡Ahora!', 1); puntos(); suena('ya'); };
const zona = () => { let c; do c = azar(.06, .94 - A.an); while (A.ce !== undefined && Math.abs(c - A.ce) < .12); A.ce = c; const i = P.querySelector('i'); i.style.left = c * 100 + '%'; i.style.width = A.an * 100 + '%'; };
const puntos = () => P.querySelector('.ppu').replaceChildren(...Array.from({length: A.de}, (_, i) => { const s = document.createElement('s'); if (i < A.van) s.className = 'ok'; return s; }));
/* un toque mientras pesca. Devuelve si lo usó */
export const toca = () => { if (!A || A.q !== 'pesca') return false; const [x, z] = HOYOS[A.i]; if (A.f === 'pica') { op.motas.tira(x, .1, z, '#c9f2ff', 10, 1.2, 2.4, .06); lucha(); return true; } if (A.f !== 'barra') return false; if (A.t < .18) return true;
  const p = marca(); if (p > A.ce - .025 && p < A.ce + A.an + .025) { A.van++; puntos(); suena('punto'); op.motas.tira(x, .1, z, '#c9f2ff', 12, 1.4, 2.8, .06); if (A.van >= A.de) { const k = A.k; suena('chapuzon'); corta(); if (k !== 'ropa' || !ropa('pez')) guarda(k === 'ropa' ? 'h_salmon' : k); op.festeja(); } else { A.t = .001; A.fa = A.u; zona(); } } else { suena('error'); op.toast('¡Se escapó! Probá otra vez'); espera(); } return true; };
const marca = () => { const u = A.u % 2; return u < 1 ? u : 2 - u; };
export const anda = dt => { montones(); if (!A) return; if (op.seFue()) { corta(); return; } A.t += dt;
  if (A.q === 'cava') { const [x, z] = MONTONES[A.i], n = Math.floor((A.t + .12) / .48); if (n > A.n && n < 5) { A.n = n; suena('paso', 'arena'); suena('pica'); op.motas.tira(x, .35, z, n % 2 ? '#fbd894' : '#e3ab5e', 11, 1.4, 3, .09); } if (A.t > 2.1) { const i = A.i; corta(); op.motas.tira(x, .3, z, '#f6d08a', 16, 1.8, 3, .09); cavado(i); } return; }
  const [x, z] = HOYOS[A.i]; if (A.f === 'espera') { if (A.t > A.am && A.t < A.va - .5) { A.am = A.t + azar(.9, 1.8); op.motas.onda(x, z, .45); } if (A.t > A.va) { A.f = 'pica'; A.t = 0; pone('¡Picó!', '¡Tirá!'); suena('puntazo'); op.motas.tira(x, .08, z, '#c9f2ff', 12, 1.1, 2.6, .055); op.motas.onda(x, z, .9); } }
  else if (A.f === 'pica') { if (A.t > 1.9) { op.toast('Se soltó… ¡tirá más rápido!'); espera(); } } else { A.u += dt * A.ve * 2; P.querySelector('u').style.left = marca() * 100 + '%'; if (A.t > 9) { op.toast('Se cansó de esperar y se fue'); espera(); } }
  if (A && A.q === 'pesca') op.flota(A.f === 'espera' ? Math.sin(A.t * 2.4) * .025 : A.f === 'pica' ? -.1 + Math.sin(A.t * 26) * .05 : -.05 + Math.sin(A.t * 15) * .05, A.f === 'pica'); };
export const bicho = () => A && A.f === 'pica' ? HOYOS[A.i] : null;

/* ---------- vender ---------- */
const DONDE = {pez: ['Pescadería', 'Nieves te compra todo lo que saques del lago helado.', 'Todavía no pescaste nada. Buscá los hoyos en el lago helado y tocá Pescar.', 'Peces'], arena: ['Mercado de reliquias', 'Duna te compra lo que encuentres en las arenas del tesoro.', 'Todavía no tenés nada para vender. Buscá los montones con una X y tocá Cavar.', 'Reliquias']};
export const vender = (d, sigue) => op.open(DONDE[d][0], b => { const {el, btn, precio, thumb} = op, B = bolsa(), L = Object.keys(B).filter(k => HALL[k][3] === d), total = L.reduce((s, k) => s + B[k] * HALL[k][1], 0);
  el(b, 'p', L.length ? DONDE[d][1] : DONDE[d][2], 'nota'); const cobra = (n, k) => { op.S.coins += n; op.save(); suena('comprar'); op.toast(`¡Genial! Ganaste ${n.toLocaleString('es-AR')} naranjas`); vender(d, 1); };
  if (L.length) { const t = btn(b, 'Vender todo', () => { for (const k of L) delete B[k]; cobra(total); }, 'go gde'); t.append(' · '); precio(t, total); const q = el(b, 'div', null, 'g'); q.style.marginTop = '14px'; for (const k of L.sort((x, y) => HALL[y][1] - HALL[x][1])) { const c = el(q, 'div', null, 'it'); thumb(c, k); const n = el(c, 'span', HALL[k][0]); el(n, 'small', B[k] > 1 ? `Tenés ${B[k]}` : 'Tenés 1'); const x = btn(c, 'Vender ', () => { if (--B[k] <= 0) delete B[k]; cobra(HALL[k][1]); }); precio(x, HALL[k][1]); } }
  const T = Object.keys(HALL).filter(k => HALL[k][3] === d), M = album(); el(b, 'h2', `${DONDE[d][3]} que encontraste: ${T.filter(k => M[k]).length} de ${T.length}`, 'sub'); const q = el(b, 'div', null, 'alb'); for (const k of T) { const c = el(q, 'div', null, M[k] ? '' : 'no'); thumb(c, k, !M[k]); el(c, 'span', M[k] ? HALL[k][0] : '???'); } }, sigue);
export const usar = o => { op = o; }; export const robot = () => ({A, lucha: k => { lucha(); if (k) A.k = k; }, marca, guarda, ropa, pica: () => { A.va = 0; }});
