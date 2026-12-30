// Misiones del día: tres pedidos de los carpinchos que atienden. Son los mismos para todos y cambian a la medianoche.
import {HALL, VECINOS} from './regiones.js';
import {suena} from './sonidos.js';
const T = [
  [['Nieves', 'h_trucha', 3, 90], ['Nieves', 'h_mojarra', 4, 80], ['Nieves', 'h_salmon', 2, 110], ['Escarcha', 'pesca', 5, 90, 'Pescá 5 peces en el lago helado']],
  [['Duna', 'h_moneda', 3, 90], ['Duna', 'h_vasija', 2, 90], ['Duna', 'h_hueso', 2, 75], ['Duna', 'h_escara', 1, 110], ['Huesos', 'cava', 6, 80, 'Cavá 6 veces en las arenas del tesoro']],
  [['Mandarina', 'juego', 2, 70, 'Jugá 2 minijuegos hasta el final'], ['Mandarina', 'gana', 50, 80, 'Ganá 50 naranjas en los minijuegos'], ['Mandarina', 'barrio', 2, 60, 'Paseá por 2 barrios distintos'], ['Mandarina', 'habla', 4, 60, 'Saludá a 4 vecinos distintos'], ['Mandarina', 'escond', 8, 80, 'Encontrá 8 naranjas escondidas'], ['Mandarina', 'bandera', 1, 90, 'Llegá a la banderita del parkour']]];
export const EXTRA = 150; let op, dia = '', L = [];
const plural = (k, n) => { const q = HALL[k][0]; return n === 1 ? q.toLowerCase() : `${n} ${({h_hueso: 'huesitos', h_moneda: 'monedas antiguas', h_vasija: 'vasijas de barro', h_salmon: 'salmones'})[k] || q.toLowerCase() + 's'}`; };
export const hoy = () => { const d = op.hoy(); if (d !== dia) { dia = d; let s = 7; for (const c of d) s = (s * 31 + c.charCodeAt(0)) % 2147483647; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); r(); L = T.map(G => { const [v, k, n, paga, t] = G[r() * G.length | 0]; return {v, k, n, paga, trae: !t, t: t || (n === 1 ? `Traeme un ${plural(k, 1)}` : `Traeme ${plural(k, n)}`)}; }); } return L; };
const est = () => { const S = op.S, d = op.hoy(); if (!S.mis || typeof S.mis !== 'object' || S.mis.d !== d || !S.mis.p || !Array.isArray(S.mis.h)) S.mis = {d, p: {}, v: {}, h: [], b: 0}; return S.mis; };
export const hecha = i => est().h.includes(i), va = i => { const m = hoy()[i]; return Math.min(m.n, m.trae ? op.S.bol && op.S.bol[m.k] || 0 : est().p[m.k] || 0); }, lista = i => !hecha(i) && va(i) >= hoy()[i].n;
/* algo que cuenta para una misión. Con "cual", cada cosa distinta vale una sola vez */
export const suma = (k, n = 1, cual) => { const E = est(); if (cual !== undefined) { const V = E.v[k] ||= []; if (V.includes(cual)) return; V.push(cual); } const i = hoy().findIndex(m => m.k === k), antes = i >= 0 && lista(i); E.p[k] = (E.p[k] || 0) + n; if (i >= 0 && !hecha(i)) { op.save(); if (!antes && lista(i)) avisa(i); } };
const avisa = i => { suena('puntazo'); op.toast(`¡Misión lista! Andá a contarle a ${hoy()[i].v}`); };
/* cuando entra algo a la bolsa */
export const bolsa = k => { const i = hoy().findIndex(m => m.k === k); if (i >= 0 && !hecha(i) && va(i) === hoy()[i].n && op.S.bol[k] === hoy()[i].n) avisa(i); };
export const de = v => { const i = hoy().findIndex(m => m.v === v); return i < 0 || hecha(i) ? null : {i, lista: lista(i)}; };
export const pendientes = () => hoy().some((_, i) => lista(i)) || est().vio !== 1;
const cobrar = i => { const m = hoy()[i], E = est(), S = op.S; if (!lista(i)) return; if (m.trae && (S.bol[m.k] -= m.n) <= 0) delete S.bol[m.k]; E.h.push(i); let n = m.paga; if (E.h.length === 3 && !E.b) { E.b = 1; n += EXTRA; } S.coins += n; op.save(); suena('premio'); op.fiesta('+' + n); op.toast(E.b && E.h.length === 3 ? `¡Completaste las 3 misiones! Ganaste ${n} naranjas` : `¡Gracias! Ganaste ${n} naranjas`); };
const barra = (p, i) => { const {el} = op, m = hoy()[i], h = hecha(i), n = h ? m.n : va(i), b = el(p, 'div', null, 'mba'); el(b, 'i').style.width = n / m.n * 100 + '%'; el(b, 'span', `${n} de ${m.n}`); };
/* lo que te dice el vecino cuando le hablás */
export const hablar = v => { const q = de(v.n); if (!q) return false; const {i} = q, m = hoy()[i]; op.open(v.n, b => { const {el, btn, precio} = op, d = el(b, 'div', null, 'mhb'); op.cara(d, v.look); const c = el(d, 'div'); el(c, 'b', q.lista ? m.trae ? '¡Los trajiste! ¿Me los das?' : '¡Lo lograste! Te lo ganaste.' : m.trae ? `${m.t} y te pago mejor que en la tienda.` : `${m.t}.`); barra(c, i); const r = el(c, 'small', 'Paga '); precio(r, m.paga); if (q.lista) btn(b, m.trae ? 'Entregar' : 'Cobrar', () => { op.cerrar(); cobrar(i); }, 'go gde'); else btn(b, '¡Dale!', () => op.cerrar(), 'go gde'); }); est().vio = 1; return true; };
export const ver = sigue => { est().vio = 1; op.save(); op.open('Misiones de hoy', b => { const {el, btn, precio} = op, E = est(); el(b, 'p', E.h.length === 3 ? '¡Las hiciste todas! Mañana hay nuevas.' : 'Cada día hay tres nuevas. Cuando termines una, hablá con quien te la pidió.', 'nota');
  hoy().forEach((m, i) => { const h = hecha(i), v = VECINOS.find(q => q.n === m.v), d = el(b, 'div', null, 'mhb' + (h ? ' ok' : lista(i) ? ' li' : '')); op.cara(d, v.look); const c = el(d, 'div'); el(c, 'b', m.t); barra(c, i); const r = el(c, 'small', m.v + ' paga '); precio(r, m.paga); if (h) el(d, 'em', '✓'); else btn(d, lista(i) ? 'Cobrar' : 'Ir', () => { op.cerrar(); op.ir(v, lista(i)); }, lista(i) ? 'go' : ''); });
  const x = el(b, 'p', E.b ? '¡Premio por las tres cobrado! ' : `Si hacés las tres: `, 'mex'); precio(x, EXTRA); }, sigue); };
export const usar = o => { op = o; };
