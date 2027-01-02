// Lo nuevo de cada actualización, contado a los jugadores. Se muestra una sola vez al entrar y se puede volver a ver desde Configuración.
// Cada entrega: [número que siempre sube, fecha, [[foto, título, texto], …]]. La más nueva va primero. La foto es 'casa:', 'mueble:', 'barrio:', 'juego:' o 'icono:' y cuál.
export const ENTREGAS = [
  [15, '2 de enero', [
    ['icono:candado', 'Entrar con Google en el celular', 'A veces la ventana de Google quedaba en blanco. Ahora elegís tu cuenta sin salir del juego.']]],
  [14, '2 de enero', [
    ['icono:nota', 'Bailá sin parar', 'Tocá Bailar una sola vez y tu carpincho sigue bailando hasta que lo muevas.'],
    ['casa:comun', 'Seguís en el mundo', 'Si cambiás de pestaña, los demás te siguen viendo mientras haya alguien jugando.'],
    ['icono:correr', 'Más fluido cerca del agua', 'La plaza y la playa le cuestan bastante menos a tu aparato. Además, el click derecho ya no traba las teclas.']]],
  [13, '2 de enero', [
    ['casa:comun', 'Caminos despejados', 'Corrimos los faroles que estorbaban, y el camino del bosque ya no choca con la casita.']]],
  [12, '2 de enero', [
    ['icono:candado', 'Tu cuenta, más segura', 'Si un Google ya está conectado a otra cuenta, ahora te avisa y no se pierde nada.']]],
  [11, '2 de enero', [
    ['juego:autos', 'Carreras nuevas de verdad', 'Pista más ancha, rampas para saltar, defensas en las curvas y paisajes con más vida.'],
    ['icono:correr', 'Derrapá y salí con turbo', 'Mantené apretado en la curva hasta que salten chispas y soltá. Si vas pegado atrás de otro, agarrás rebufo.'],
    ['icono:copa', 'Rivales que corren en serio', 'Ahora buscan los turbos, saltan y te pelean el puesto. ¿Le ganás a Turbo?']]],
  [10, '2 de enero', [
    ['casa:comun', 'Mudanzas arregladas', 'Si te mudabas, a veces volvías a tu terreno anterior. Ahora te quedás donde elegiste.']]],
  [9, '2 de enero', [
    ['icono:correr', 'Sin límite de fluidez', 'Si tu pantalla es de 90 o 120, ahora el juego la aprovecha toda. Antes llegaba hasta 60.']]],
  [8, '1 de enero', [
    ['icono:nota', 'Música en el inicio', 'El juego tiene su propia canción para recibirte. El volumen se cambia en Configuración.'],
    ['casa:castillo', 'Cambiaron los precios', 'Ahora las cosas cuestan más, así cada compra vale la pena. Todo lo que ya tenías sigue siendo tuyo.']]],
  [6, '1 de enero', [
    ['icono:correr', 'El mundo va mucho más fluido', 'Se ve igual, pero tu celular trabaja bastante menos.'],
    ['juego:ladrillos', 'Arreglo en los minijuegos', 'En algunos celulares desaparecían las figuras y el fondo. Ahora vuelven solos.']]],
  [5, '1 de enero', [
    ['barrio:1', 'Barrios más fáciles de recorrer', 'Cada paisaje tiene sus barrios, del 1 al 33. Elegí el número con las flechas y tocá Ir.'],
    ['bandera:', 'Banderas nuevas', 'Para tu barrio de amigos: 8 diseños, 10 colores y 12 escudos, hasta uno de carpincho.']]],
  [4, '1 de enero', [
    ['casa:castillo', 'Casas distintas de verdad', 'Rancho, cabaña, iglú y castillo: cada una tiene su tamaño y sus ambientes. Elegí la tuya en Mi casa.'],
    ['mueble:trono', 'Regalos con cada casa', 'Trono, chimenea, horno de barro y más. Llegan a tu inventario y los ponés donde quieras.'],
    ['mueble:silla', 'Ahora te podés sentar', 'En sillas, sillones y bancos. Acercate y tocá Sentarse.'],
    ['icono:correr', 'Se puede correr adentro', 'En las tiendas y en las casas, igual que afuera.']]],
  [3, '1 de enero', [
    ['casa:comun', 'Tu casa tiene interior', 'Tocá la puerta y entrá. Lo que tenías en el terreno está adentro, y afuera te queda un jardín.'],
    ['barrio:0', 'Barrios con paisaje', 'Bosque, playa, nieve, ciudad y lago. Parate en un terreno libre y tocá Mudarme acá.'],
    ['barrio:4', 'Barrio de amigos', 'Armá uno solo para tu grupo, con nombre y bandera.'],
    ['icono:corazon', 'Me gusta y libro de visitas', 'Firmá las casas que visites. La más votada de la semana sale en el cartel de la plaza.'],
    ['icono:nota', 'Música nueva', 'Cada minijuego tiene su propia canción. El volumen se cambia en Configuración.']]],
  [2, '1 de enero', [
    ['juego:autos', 'Villa Rueda', 'Un pueblo nuevo al oeste: carreras de autos, heladería, skate, arcade y bicis.'],
    ['juego:sanguches', 'Sanguchería', 'Armá los pedidos antes de que se cansen de esperar.']]]
];
export const ULTIMA = ENTREGAS[0][0];
/* las que todavía no vio; como mucho las tres últimas, para que no sea eterno */
export const sinVer = v => ENTREGAS.filter(e => e[0] > (v || 0)).slice(0, 3);
