# Villa Carpincho

Mundo virtual de carpinchos en 3D con acabado de dibujo animado. Se juega en el navegador, en celular y PC.

- `public/`: la página lista para publicar.
- `fuente/`: el código sin comprimir (`juego.js`, `escena.js`) y el generador del modelo (`malla.py`).

Para regenerar `public/juego.js` hacen falta `three@0.170.0` y `esbuild`:

```
npx esbuild fuente/juego.js --bundle --minify --format=esm --alias:three/addons=./node_modules/three/examples/jsm --outfile=public/juego.js
```

Se juega en https://oonees000-beep.github.io/villa-carpincho/
