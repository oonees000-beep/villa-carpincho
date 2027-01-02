// Cuánto sale todo lo que se compra con naranjas. Los números de cada cosa están en su archivo; acá se dice por cuánto se multiplican, así se ajustan todos juntos.
export const FACTOR = {ropa: 3, disfraz: 5, herramienta: 3, mueble: 3, obra: 5, mascota: 5, bici: 4, casa: 4, pala: 2.5}, BARRIO = 5000, MUDANZA = 1000;
const redondo = n => { const p = n < 200 ? 10 : n < 1000 ? 50 : n < 5000 ? 100 : 500; return Math.round(n / p) * p; };
export const sale = (base, tipo) => base > 0 ? redondo(base * FACTOR[tipo]) : base;
const UTIL = /^(cana|pala)(bam|ace|oro|hie|far)$/;
/* cada tabla guarda el precio en un lugar distinto de su ficha */
export const ponePrecios = ({IT = {}, FU = {}, MASCOTAS = {}, BICIS = {}, FACHADAS = {}, PALAS = []}) => {
  for (const k in IT) IT[k][2] = sale(IT[k][2], UTIL.test(k) ? 'herramienta' : IT[k][0] === 'disfraz' ? 'disfraz' : 'ropa');
  for (const k in FU) FU[k][1] = sale(FU[k][1], FU[k][2] === 4 ? 'obra' : 'mueble');
  for (const [T, t] of [[MASCOTAS, 'mascota'], [BICIS, 'bici'], [FACHADAS, 'casa'], [PALAS, 'pala']]) for (const k in T) T[k][1] = sale(T[k][1], t);
};
