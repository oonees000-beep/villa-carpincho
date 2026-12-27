// La Gran Excavación: lo que comparten el juego y el servidor. Un pozo de 24 bloques de ancho y 12 capas de 12 filas.
export const ANCHO = 24, ALTO = 12, TUBO = [11, 12], ENERGIA = 100;
/* nombre, dureza, colores del bloque (base, claro, oscuro) y del fondo, color de su pieza del portal, cristales que pide */
export const CAPAS = [
  ['Tierra blanda', 1, '#b57a45', '#c98f58', '#93602f', '#6b4527', '#ff8f9d', 12], ['Raíces', 2, '#8f6038', '#a57447', '#6f4726', '#4e3320', '#8fdc55', 14],
  ['Arcilla roja', 2, '#c96a48', '#dd8360', '#a24d31', '#6e3525', '#ff9a3c', 16], ['Piedra gris', 3, '#9b98aa', '#b4b1c2', '#7b788c', '#4b495c', '#ffd95a', 18],
  ['Cueva de hongos', 4, '#5f7a8c', '#7894a5', '#48606f', '#26394a', '#5fe0c0', 20], ['Ruinas carpinchas', 5, '#cfae72', '#e2c68f', '#aa8850', '#5b4a36', '#ffc93c', 22],
  ['Río subterráneo', 6, '#4a8fa8', '#66aac0', '#357288', '#1d465a', '#4db6ea', 24], ['Hielo viejo', 7, '#9fd6ec', '#c6ebf8', '#76b5d1', '#386a88', '#c9f2ff', 26],
  ['Obsidiana', 9, '#574b70', '#71648c', '#3f3555', '#221b33', '#b79af0', 28], ['Lava dormida', 11, '#8a3d36', '#a6554a', '#692b28', '#3a1518', '#ff6a3c', 30],
  ['Bosque de cristal', 13, '#8a5fc4', '#a67fdc', '#6b45a0', '#33205a', '#e58cff', 32], ['El fondo', 16, '#35477c', '#4b5f98', '#263460', '#101a3c', '#7fd8ff', 34]];
export const FILAS = CAPAS.length * ALTO, capaDe = r => Math.floor(r / ALTO), tubo = c => c === TUBO[0] || c === TUBO[1];
/* herramientas: nombre, precio, fuerza */
export const PALAS = [['Pala', 0, 1], ['Pico de piedra', 250, 2], ['Pico de hierro', 900, 3], ['Taladro', 2400, 5], ['Taladro de cristal', 5500, 8]];
const azar = (c, r, g) => { let h = Math.imul(c + 1, 374761393) ^ Math.imul(r + 7, 668265263) ^ Math.imul(g + 3, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; h = Math.imul(h, 2654435769); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
/* lo que se ve en cada bloque sin romperlo: 1 oro, 2 cristal, 3 cofre, 4 piedra dura */
export const mena = (c, r, g = 0) => { const v = azar(c, r, g); return v < .06 ? 1 : v < .115 ? 2 : v < .125 ? 3 : v < .2 ? 4 : 0; };
export const golpes = (c, r, g, pala) => Math.max(1, Math.ceil(CAPAS[capaDe(r)][1] * (mena(c, r, g) === 4 ? 2 : 1) / PALAS[pala][2]));
