# CapiWorld

Mundo virtual de carpinchos en 2.5D isométrico con acabado de dibujo animado. Se juega en el navegador, en celular y PC.

- `public/`: la página lista para publicar.
- `fuente/`: el código sin comprimir (`juego.js`, `escena.js`, `mundo.js` con el mapa abierto, `sala.js`) y el generador de modelos (`malla.py`).

Para regenerar `public/juego.js` hacen falta `three@0.170.0` y `esbuild`:

```
npx esbuild fuente/juego.js --bundle --minify --format=esm --alias:three/addons=./node_modules/three/examples/jsm --outfile=public/juego.js
```

Se juega en https://www.capiworld.online/

## En vivo

`api/sala.js` es el servidor (WebSocket en Vercel Functions) y `fuente/sala.js` la conexión del juego. La lista de jugadores vive en la memoria del servidor: si Vercel abre más de una copia, los de una no ven a los de la otra. Para crecer hay que sumar Redis.

## Versión 3D

La versión con cámara 3D está guardada completa en la rama `version-3d` (etiqueta `v3d`).

## Barrios y casas

- 99 barrios de 25 terrenos en tres zonas: Prado (1 a 33), Playa (34 a 66) y Nieve (67 a 99) (`fuente/barrio.js`). Los jugadores nuevos llenan los barrios en orden y adentro les toca un terreno al azar. (`servidor/casas.js`)
- `fuente/ropero.js`: ropa y disfraces. `fuente/mascotas.js`: mascotas. `fuente/construcciones.js`: piletas, árboles, casas y demás.
- Para que los terrenos queden guardados para siempre hay que conectar una base Upstash Redis al proyecto en Vercel (Storage). Se usan `KV_REST_API_URL` y `KV_REST_API_TOKEN` (o `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`). Sin eso, cada jugador vuelve a ocupar su terreno al entrar, pero los de quienes no están se pierden cuando el servidor se reinicia.

## Sonidos

Los archivos van en `public/sonidos/` y se anotan en `lista.json` (`{"pop": ["pop1.mp3", "pop2.mp3"]}`). Lo que no esté en la lista se hace con Web Audio.

## Minijuegos

En `fuente/juegos.js`, dibujados en 2D. Los carpinchos son figuritas sacadas del propio personaje (`cuadros` en `fuente/escena.js`), así llevan la ropa del jugador.

## Amigos

`servidor/amigos.js`: pedidos y lista. Se agrega por nombre: todos los nombres son únicos (`servidor/nombres.js`). Usa la misma base que las casas.

## Clanes

Sacados por ahora. La última versión con clanes está en la rama `con-clanes`.

`fuente/formas.py` (formas suaves), `fuente/bichos.py` (mascotas → `public/bichos`), `fuente/disfraces.py` (disfraces → `public/disfraces`) y `fuente/costura.js` (terminaciones de la ropa). Los modelos de mascotas y disfraces se bajan recién cuando alguien los usa; la tienda muestra `public/fotos.webp`.

## La Gran Excavación y el portal

Un solo pozo de 12 capas y un solo portal para toda la villa. `fuente/capas.js` tiene capas, herramientas y durezas (lo usan el juego y el servidor), `servidor/pozo.js` guarda lo cavado, reparte premios y cuida la energía diaria, `fuente/pozo.js` es la pantalla de cavar, `fuente/minero.js` arma las animaciones del carpincho con sus herramientas, `fuente/portal.js` el arco y la boca del pozo, y `fuente/tesoros.js` los 12 tesoros. Dónde está cada pieza sale de una semilla secreta guardada en Redis. Cada capa abre a las 18 (hora argentina), como mínimo dos días después de la anterior, y solo si su pieza ya está prendida.

El pozo se adapta a la gente: cuantos más cavan por día, más cristales pide cada pieza. Lo cavado queda cavado: las capas no se vuelven a llenar. Cuando una capa queda toda cavada, la siguiente se abre en el momento; si no, dos días después de la anterior y con la pieza prendida.

`fuente/plaza.js` arma el centro (baldosas, fuente, canteros y los puestos de los juegos). `fuente/ajustes.js` guarda la configuración de cada aparato: resolución, controles en pantalla (flechas o joystick), sombras y velocidad. Los minijuegos están todos en `fuente/juegos.js`.

CapiBlast (el juego de bloques) usa `public/bloques.webp`: los ocho animales se esculpen en 3D con `herramientas/bloques.c` (se arma con `bloques.py`); el fondo es `claro.webp` (`fondoblast.py`). El juego solo copia esas imágenes. Tiene tres dificultades (`NIVELES` en `fuente/juegos.js`), cada una con su premio y su récord.

El suelo se pinta de a baldosas en un ayudante aparte (`fuente/suelo.js`) y las sombras se rehacen repartidas en varios cuadros (`View.sombrea` en `fuente/escena.js`): así se ve nítido y no se traba al caminar. En los barrios hay dos calles y todos los terrenos miran hacia adelante; el número de terreno guardado no cambió.

Intercambios: `servidor/cambios.js` (la mesa y el cierre, que se guarda para los dos en una sola operación) y `fuente/cambio.js` (pantalla). Música: `fuente/musica.py` compone y sintetiza los temas originales de `public/musica`. Chat: `servidor/filtro.js`. Pasar la partida a otro aparato: `servidor/paso.js`.

Cuentas con Google: `servidor/cuentas.js` y `fuente/cuenta.js`. El ID de cliente está en `servidor/cuentas.js` (es un dato público; no se usa clave secreta) y se puede cambiar con la variable `GOOGLE_CLIENT_ID`.

## Panel de administración

`/admin` (`public/admin.html`, `public/admin.js` y `servidor/admin.js`). Entra solo quien confirma con Google el correo del administrador: en el código está solo su huella, y se pueden sumar otros con la variable de entorno `ADMINS` (separados por coma). La sesión dura 12 horas en una cookie que la página no puede leer, y el servidor comprueba cada pedido y lo anota en el historial. Lo que se da o se saca viaja por un buzón (`villa:buz:<código>`) que el juego aplica una sola vez (`fuente/avisos.js`). `public/catalogo.json` lo arma `herramientas/catalogo.mjs`.
