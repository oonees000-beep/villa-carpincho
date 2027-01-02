// Dónde va cada cosa del centro y de Villa Rueda: un solo lugar para moverlas.
export const CENTRO = {
  mascotas: [-11.9, -8.5],
  ropa: [-7.1, -8.6],
  muebles: [3.6, -9.2],
  obras: [9, -8.9],
  torre: [-23.6, -4.9],
  naranjas: [-16.4, 9.2],
  laguna: [9.6, 7.4],
  salto: [20.9, 11.6],
  sangucheria: [9.7, 20.4],
  bichos: [12.4, -2.6],
  pozo: [-7.2, 9.5],
  sendas: [[1.7, [[-23.4, -3.2], [-23.6, -.4], [-24, 2.6]]], [1.6, [[-16.2, 10.6], [-16, 12.6]]], [1.6, [[9.6, 19.4], [9.2, 17.6], [8.6, 15.3]]], [1.7, [[20.9, 13], [21.4, 16.8]]], [1.6, [[12.4, -1], [12, 1.2]]], [1.6, [[4.6, 7.4], [2.4, 8.6], [-1.2, 9.4]]]]};
export const VILLA = {
  oeste: -78,
  bicis: [-39.8, -2.8],
  helados: [-48, -3],
  arcade: [-50.4, -12],
  escenario: [-62.4, -9.6],
  skate: [-52.6, 11.6],
  autos: [-70.6, 8.6],
  casilla: [-62.6, 7.4],
  plaza: [-62.4, -5.4, 5.2, 3.3],
  faroles: [[-37.4, 2], [-42.2, 1.7], [-50.5, 1.7], [-56.4, -2.4], [-56.6, 6.4], [-67.6, -2.6], [-54.8, -8.6], [-47.4, 8.3], [-61, 2]],
  bancos: [[-66, -3.6, 2.1], [-58.8, -3.6, -2.1], [-43.8, 1.5, 0], [-52.2, 1.5, 0]],
  sendas: [[2, [[-40.9, -.6], [-40.8, 3.6]]], [2, [[-48.9, -.8], [-48.8, 3.8]]], [2, [[-51.4, -9.8], [-53.6, -6], [-54, 3.8]]], [2, [[-54, -3.6], [-56.2, -5], [-58.6, -5.9], [-62, -5.8]]], [2, [[-60, 4], [-64, 4.4], [-66, 5.4]]], [1.8, [[-62.6, 9.2], [-60.4, 7.4], [-59.8, 4.4]]], [1.7, [[-46.6, 12.9], [-46, 8], [-46.2, 4]]]]};
/* lo que no tiene que quedar atrás de una copa: la cámara mira desde el sureste */
const VISTA = [...[CENTRO.mascotas, CENTRO.ropa, CENTRO.muebles, CENTRO.obras, CENTRO.torre, CENTRO.naranjas, CENTRO.salto, CENTRO.sangucheria, CENTRO.bichos].map(q => [...q, 2]), [...CENTRO.laguna, 4.4], [...CENTRO.pozo, 2.8], ...[VILLA.bicis, VILLA.helados, VILLA.arcade].map(q => [...q, 2.2]), [...VILLA.escenario, 4], [VILLA.plaza[0], VILLA.plaza[1], VILLA.plaza[2]], [...VILLA.skate, 4.6], [...VILLA.autos, 5.6], [...VILLA.casilla, 1]];
export const tapaVista = (x, z) => Math.hypot(x + 45, z - 10.4) < 2.2 || VISTA.some(([a, b, r]) => { const u = x - a, v = z - b, l = (u + v) * .707; return l > -1 && l < r * .8 + 5.5 && Math.abs(u - v) * .707 < r + .9; });
