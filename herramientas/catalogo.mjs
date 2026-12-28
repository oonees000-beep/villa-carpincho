// Arma public/catalogo.json: los nombres de la ropa, los muebles y las mascotas, para el panel de administración.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
/* esos archivos también dibujan: acá alcanza con un navegador de mentira */
const nada = new Proxy(function () { }, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nada, apply: () => nada, set: () => true }); globalThis.document ??= nada; globalThis.window ??= globalThis; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() { } }); globalThis.location ??= { hash: '', search: '', href: 'http://x/' }; globalThis.devicePixelRatio ??= 1; globalThis.addEventListener ??= () => { };
const [, , fuente, sale] = process.argv, trae = f => import(pathToFileURL(path.join(fuente, f)));
const s = fs.readFileSync(path.join(fuente, 'juego.js'), 'utf8'), [{ ROPA, COSAS }, { ROPA2 }, { OBRAS }, { TESOROS }, { MASCOTAS }] = await Promise.all(['objetos.js', 'ropero.js', 'construcciones.js', 'tesoros.js', 'mascotas.js'].map(trae));
const saca = (n, ...k) => Function(...k.map(q => q[0]), 'return ' + s.match(new RegExp('const ' + n + '=(\\{[\\s\\S]*?\\});\\n'))[1])(...k.map(q => q[1])), SL = saca('SL'), IT = saca('IT', ['ROPA', ROPA], ['ROPA2', ROPA2]), FU = saca('FU', ['COSAS', COSAS], ['OBRAS', OBRAS], ['TESOROS', TESOROS]);
const L = []; for (const k in IT) L.push(['r', k, IT[k][1], IT[k][2], SL[IT[k][0]] || 'Ropa']); for (const k in FU) L.push(['m', k, FU[k][0], FU[k][1], OBRAS[k] ? 'Construcciones' : TESOROS[k] ? 'Tesoros' : 'Muebles']); for (const k in MASCOTAS) L.push(['b', k, MASCOTAS[k][0], MASCOTAS[k][1], 'Mascotas']);
fs.writeFileSync(sale, JSON.stringify(L)); console.log(L.length, 'cosas');
