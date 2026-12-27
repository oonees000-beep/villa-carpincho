# Villa Carpincho

Mundo virtual de carpinchos en 3D con acabado de dibujo animado. Se juega en el navegador, en celular y PC.

- `public/`: la página lista para publicar.
- `fuente/`: el código sin comprimir (`juego.js`, `escena.js`, `mundo.js` con el mapa abierto, `sala.js`) y el generador de modelos (`malla.py`).

Para regenerar `public/juego.js` hacen falta `three@0.170.0` y `esbuild`:

```
npx esbuild fuente/juego.js --bundle --minify --format=esm --alias:three/addons=./node_modules/three/examples/jsm --outfile=public/juego.js
```

Se juega en https://villa-carpincho.vercel.app/

## En vivo

`api/sala.js` es el servidor (WebSocket en Vercel Functions) y `fuente/sala.js` la conexión del juego. La lista de jugadores vive en la memoria del servidor: si Vercel abre más de una copia, los de una no ven a los de la otra. Para crecer hay que sumar Redis.
