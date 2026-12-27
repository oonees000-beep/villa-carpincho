# Villa Carpincho

Mundo virtual de carpinchos en 2.5D isométrico con acabado de dibujo animado. Se juega en el navegador, en celular y PC.

- `public/`: la página lista para publicar.
- `fuente/`: el código sin comprimir (`juego.js`, `escena.js`, `mundo.js` con el mapa abierto, `sala.js`) y el generador de modelos (`malla.py`).

Para regenerar `public/juego.js` hacen falta `three@0.170.0` y `esbuild`:

```
npx esbuild fuente/juego.js --bundle --minify --format=esm --alias:three/addons=./node_modules/three/examples/jsm --outfile=public/juego.js
```

Se juega en https://villa-carpincho.vercel.app/

## En vivo

`api/sala.js` es el servidor (WebSocket en Vercel Functions) y `fuente/sala.js` la conexión del juego. La lista de jugadores vive en la memoria del servidor: si Vercel abre más de una copia, los de una no ven a los de la otra. Para crecer hay que sumar Redis.

## Versión 3D

La versión con cámara 3D está guardada completa en la rama `version-3d` (etiqueta `v3d`).

## Barrios y casas

- 10 barrios de 25 terrenos (`fuente/barrio.js`). Los jugadores nuevos llenan primero el barrio 1, después el 2, etc. (`servidor/casas.js`).
- Para que los terrenos queden guardados para siempre hay que conectar una base Upstash Redis al proyecto en Vercel (Storage). Se usan `KV_REST_API_URL` y `KV_REST_API_TOKEN` (o `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`). Sin eso, cada jugador vuelve a ocupar su terreno al entrar, pero los de quienes no están se pierden cuando el servidor se reinicia.

## Sonidos

Los archivos van en `public/sonidos/` y se anotan en `lista.json` (`{"pop": ["pop1.mp3", "pop2.mp3"]}`). Lo que no esté en la lista se hace con Web Audio.

## Minijuegos

En `fuente/juegos.js`, dibujados en 2D. Los carpinchos son figuritas sacadas del propio personaje (`cuadros` en `fuente/escena.js`), así llevan la ropa del jugador.

## Amigos

`servidor/amigos.js`: pedidos, lista y código de 8 letras. Usa la misma base que las casas.

## Clanes

Sacados por ahora. La última versión con clanes está en la rama `con-clanes`.
