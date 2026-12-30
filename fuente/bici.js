// Las bicis: cinco modelos que se compran en Villa Rueda y se usan en cualquier lugar al aire libre.
import {T, kit, INK1} from './escena.js';
/* nombre, precio, velocidad, marco, detalles */
export const BICIS = {
  paseo: ['Bici de paseo', 400, 8, '#ff7da0', '#fffaf0'], canasto: ['Bici con canasto', 900, 8.6, '#3fc7b8', '#ffc93c'], bmx: ['BMX', 1600, 9.2, '#5a4bc0', '#ff8a2e'],
  montana: ['Bici de montaña', 2800, 9.9, '#2fa36b', '#2b2b3a'], dorada: ['Bici dorada', 6000, 10.8, '#ffc93c', '#e8485f']};
export const ORDEN = Object.keys(BICIS);
const R = .56, EJE = [-.92, .98];
const rueda = (c, gorda) => kit(k => { k.tor(R - .06, gorda ? .1 : .075, '#2b2b3a', [0, 0, 0], [0, Math.PI / 2, 0]); k.tor(R - .16, .028, c, [0, 0, 0], [0, Math.PI / 2, 0]); for (let i = 0; i < 5; i++) k.cyl(.016, .016, (R - .16) * 2, '#e9edf2', [0, 0, 0], [i * .628, 0, 0], 5); k.cyl(.075, .075, .2, c, [0, 0, 0], [0, 0, Math.PI / 2], 12); }, INK1);
const cuadro = q => kit(k => { const [, , , a, b] = BICIS[q], [t, d] = EJE, bajo = q === 'paseo' || q === 'canasto', y = bajo ? .82 : 1.02;
  for (const s of [-1, 1]) { k.tube([[s * .13, R, t], [s * .1, .98, -.42]], .04, a); k.tube([[s * .13, R, t], [s * .07, .5, .06]], .04, a); k.tube([[s * .13, R, d], [s * .1, 1.18, .78]], .045, b); }
  k.tube([[0, .5, .06], [0, 1.12, -.46]], .07, a); k.tube([[0, .5, .06], [0, .8, .5], [0, 1.2, .72]], .08, a); k.tube(bajo ? [[0, .78, -.2], [0, .74, .25], [0, 1.08, .68]] : [[0, y, -.4], [0, 1.2, .7]], .065, a);
  k.box(.44, .14, .56, b === '#fffaf0' ? '#7a4a2a' : '#3a2a3a', [0, 1.2, -.5], undefined, .06); k.cyl(.05, .05, .5, '#e9edf2', [0, 1.36, .7], [-.2, 0, 0], 10); k.tube([[-.62, 1.66, .4], [-.42, 1.64, .66], [0, 1.6, .68], [.42, 1.64, .66], [.62, 1.66, .4]], .045, '#e9edf2'); for (const s of [-1, 1]) k.cyl(.07, .07, .24, b === '#fffaf0' ? '#7a4a2a' : b, [s * .63, 1.665, .33], [Math.PI / 2 - .1, 0, -s * .5], 10);
  k.cyl(.17, .17, .05, '#cfd6de', [.12, .5, .06], [0, 0, Math.PI / 2], 16); k.sph(.09, '#ffe9a8', [0, 1.36, .88]); k.box(.12, .08, .05, '#ff3f58', [0, 1.02, -.86], undefined, .02);
  if (q !== 'bmx') for (const [z, c] of [[t, b], [d, b]]) k.add(new T.TorusGeometry(R + .07, .05, 8, 18, 2.2), c, [0, R, z], [0, Math.PI / 2, 0], [1, 1, 2]);
  if (q === 'canasto') { k.box(.62, .4, .42, '#d9a566', [0, 1.5, 1.12], undefined, .05); for (let i = 0; i < 3; i++) k.box(.65, .035, .45, '#b9803f', [0, 1.38 + i * .12, 1.12], undefined, .01); for (const [x, c] of [[-.16, '#ff7da0'], [.02, '#ffc93c'], [.18, '#fffaf0']]) { k.sph(.11, c, [x, 1.77, 1.12]); k.sph(.05, '#e08a2c', [x, 1.8, 1.21]); } }
  if (q === 'bmx') { k.cyl(.05, .05, .34, '#ff8a2e', [0, R, t], [0, 0, Math.PI / 2], 10); k.cyl(.05, .05, .34, '#ff8a2e', [0, R, d], [0, 0, Math.PI / 2], 10); k.box(.3, .22, .06, '#ff8a2e', [0, 1.44, .84], [-.2, 0, 0], .03); }
  if (q === 'montana') { for (const s of [-1, 1]) k.cyl(.07, .07, .3, '#e8485f', [s * .115, .92, .87], [-.32, 0, 0], 10); k.cyl(.07, .07, .34, '#59c8f2', [0, .86, .42], [.75, 0, 0], 10); }
  if (q === 'dorada') { k.sph(.1, '#fff4c8', [0, 1.02, .62]); k.box(.3, .34, .05, '#e8485f', [0, 1.36, -.92], [.12, 0, 0], .02); k.cyl(.015, .015, .9, '#fffaf0', [0, 1.1, -.96], [.12, 0, 0], 6); } }, INK1);
/* una bici lista para andar: ruedas que giran y pedales que dan la vuelta */
export const hacer = q => { const o = new T.Group(), c = cuadro(q), w = EJE.map(z => { const r = rueda(q === 'dorada' ? '#fff4c8' : BICIS[q][4], q === 'montana' || q === 'bmx'); r.position.set(0, R, z); o.add(r); return r; }), p = kit(k => { for (const s of [-1, 1]) { k.box(.05, .26, .05, '#cfd6de', [s * .2, s * .12, 0], undefined, .01); k.box(.26, .05, .18, '#2b2b3a', [s * .33, s * .25, 0], undefined, .02); } }, INK1); p.position.set(0, .5, .06); o.add(c, p); o.traverse(e => { e.castShadow = false; }); o.gira = f => { for (const r of w) r.rotation.x = f; p.rotation.x = f * .45; }; return o; };
