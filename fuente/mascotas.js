// Mascotas: la piel de cada una viene modelada en public/bichos (se arma con fuente/bichos.py) y se baja recién cuando hace falta.
import {baja} from './compacto.js';
import {T, unpack, leve, fusiona, piel, arma, INK1, INKF} from './escena.js';
import {aligera} from './liviano.js';
export const MASCOTAS = {
  meimei: ['Meimei', 700, 1], leomei: ['Leopardo Meimei', 900, 1], doge: ['Doge', 700, 1], cheems: ['Cheems', 650, 1], punch: ['Punch, el monito', 800, 1], moodeng: ['Moo Deng', 750, 1], llora: ['Gato llorón', 500, 1], popcat: ['Pop Cat', 550, 1], banana: ['Gato banana', 600, 1], pinguito: ['Pingüino gigante', 650, 1],
  minicapi: ['Mini carpincho', 500], dragon: ['Dragoncito', 900], unicornio: ['Unicornio bebé', 950], fenix: ['Fénix', 1000], ajolote: ['Ajolote mágico', 700],
  /* no se venden: nacen de los huevos del pozo */
  topo: ['Topito minero', 0, 0, 1], dino: ['Dino bebé', 0, 0, 1], cristalito: ['Cristalito', 0, 0, 1]
};
/* las que ya no se venden: a quien las tenía se le devuelve lo que pagó */
export const RETIRADAS = {perro: 250, gato: 250, conejo: 220, pato: 180, tortuga: 200, hamster: 160, pinguino: 320, zorrito: 380, chanchito: 240, ovejita: 260, llama: 420, loro: 300, buho: 340, rana: 150, erizo: 280, fantasma: 600, gelatina: 450, nubecita: 550, estrella: 800, robotito: 850, honguito: 520, golem: 580, marciano: 750};
export const VUELA = new Set(['dragon', 'fenix', 'ajolote']);
const G = {}, P = {};
export const traer = k => P[k] ??= baja(`bichos/${k}.bin?v=VERSION`).then(async d => { await aligera(); const g = leve(unpack(d)), o = new T.Group(), m = new T.Mesh(g, piel); m.castShadow = true; o.add(m, new T.Mesh(g, INK1)); if (d.tinta.length) o.add(arma(d.tinta, INKF)); if (d.liso.length) o.add(arma(d.liso, null)); G[k] = fusiona(o); }).catch(() => { setTimeout(() => delete P[k], 4000); });
/* devuelve la mascota si ya bajó; si no, la pide y devuelve null */
export const mascota = k => { if (!Object.hasOwn(MASCOTAS, k)) return null; if (G[k]) return G[k].clone(); traer(k); return null; };
