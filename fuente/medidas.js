// Cuánto ocupa cada cosa, medido de su propio modelo: para que apoye en el piso, para que no se atraviese y para poder sentarse.
import {T, furniture} from './escena.js';
const C = {}; const caja = k => { if (k in C) return C[k]; const o = furniture(k); if (!o) return C[k] = null; const b = new T.Box3().setFromObject(o); return C[k] = b; };
/* la parte más baja del modelo, cuando queda en el aire */
export const bajo = k => { const b = caja(k); return b && b.min.y > .015 ? b.min.y : 0; };
/* lo que se pisa o se cruza por abajo, y lo que solo tiene un palo en el medio */
const LIBRE = new Set(['alfombra', 'tapete', 'cancha', 'arco', 'globos', 'tarima', 'alfroja', 'alfazul']), PALO = {lampara: .24, farol: .22, sombri: .2, arbolito: .32, pinito: .4};
/* postes de lo que es abierto por abajo: [x, z, radio] */
const POSTES = {quincho: [[-1.65, -1.05, .14], [1.65, -1.05, .14], [-1.65, 1.05, .14], [1.65, 1.05, .14], [-.3, .1, .85], [1.15, -.6, .5]], glorieta: [...Array.from({length: 6}, (_, i) => [Math.sin(i * 1.0472) * 1.3, Math.cos(i * 1.0472) * 1.3, .13]), ...[1, 2, 3, 4, 5].map(i => [Math.sin(i * 1.0472 + .5236) * 1.13, Math.cos(i * 1.0472 + .5236) * 1.13, .3]), [0, 0, .32]], puentecito: [[-1.1, -.52, .1], [-.6, -.52, .1], [0, -.52, .1], [.6, -.52, .1], [1.1, -.52, .1], [-1.1, .52, .1], [-.6, .52, .1], [0, .52, .1], [.6, .52, .1], [1.1, .52, .1]], cancha: [[-2.3, -.6, .1], [-2.3, .6, .1], [2.3, -.6, .1], [2.3, .6, .1]], arco: [[-1.15, .05, .36], [1.15, .05, .36]]};
/* obstáculos de una cosa puesta en x, z con giro g (de a 45 grados), en el formato de paso.js */
export const choque = (k, x, z, g = 0, E = .8) => { const a = g * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), en = (u, v) => [x + (u * c + v * s) * E, z + (v * c - u * s) * E]; if (POSTES[k]) return POSTES[k].map(([u, v, r]) => [...en(u, v), r * E]); if (LIBRE.has(k)) return []; if (PALO[k]) return [[x, z, PALO[k] * E]]; const b = caja(k); if (!b || b.max.y < .3) return [];
  const w = (b.max.x - b.min.x) / 2 * .9, d = (b.max.z - b.min.z) / 2 * .88, [X, Z] = en((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2); if (g % 2 === 0) return [[X, Z, (g % 4 ? d : w) * E, (g % 4 ? w : d) * E]];
  /* torcida: una fila de círculos a lo largo del lado más largo */ const l = Math.max(w, d), r = Math.min(w, d), n = Math.max(1, Math.round(l / r)), O = []; for (let i = 0; i < n; i++) { const t = n > 1 ? (i / (n - 1) * 2 - 1) * (l - r) : 0, [u, v] = w > d ? [t, 0] : [0, t]; O.push([X + (u * c + v * s) * E, Z + (v * c - u * s) * E, r * E]); } return O; };
/* medio ancho y medio fondo ya puesta y girada: las torcidas ocupan lo mismo para los dos lados */
export const mitades = (k, g = 0, E = .8) => { const b = caja(k); if (!b) return [0, 0]; const w = Math.max(-b.min.x, b.max.x) * E, d = Math.max(-b.min.z, b.max.z) * E; return g % 2 ? [(w + d) * .71, (w + d) * .71] : g % 4 ? [d, w] : [w, d]; };
/* si un punto cae arriba de una tarima puesta ahí */
export const sobre = ([, x, z, g = 0], u, v) => { const a = g * Math.PI / 4, X = u - x, Z = v - z, c = Math.cos(a), s = Math.sin(a); return Math.abs(X * c - Z * s) < 2.42 && Math.abs(X * s + Z * c) < 1.27; };
/* dónde se sienta uno: [corrido a lo ancho, a lo largo, altura del asiento] */
const ASIENTO = {silla: [[0, .05, .68]], sillon: [[-.45, .1, .84], [.45, .1, .84]], puf: [[0, .04, .8]], banco: [[-.45, .02, .5], [.45, .02, .5]], reposera: [[0, .3, .46]], hamaca: [[0, 0, .64]], cama: [[0, .3, .72]], trono: [[0, .12, .84]], trampolin: [[0, 0, .66]]};
export const asientos = (k, x, z, g = 0, E = .8) => { const a = g * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), y = bajo(k); return (ASIENTO[k] || []).map(([u, v, h]) => [x + (u * c + v * s) * E, z + (v * c - u * s) * E, (h - y) * E, a]); };
