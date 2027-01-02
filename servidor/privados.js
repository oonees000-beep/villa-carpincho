// Barrios de amigos: uno por creador, con nombre, tema, bandera y una lista de gente. Números 201 a 999; los terrenos se guardan con los demás, en casas.js.
import { redis, guardado, sacarDe, libres } from './casas.js';
import { esCodigo } from './amigos.js';
import { filtrar } from './filtro.js';
const H = 'villa:privados', B = new Map(), DE = 201, A = 999, TOPE = 25; let cargado = null;
let leido = 0; const leer = async () => { if (!guardado) return; const a = await redis('HGETALL', H); B.clear(); for (let i = 0; i < a.length; i += 2) try { const b = JSON.parse(a[i + 1]); if (b.o && Array.isArray(b.m)) B.set(+a[i], b); } catch { } leido = Date.now(); };
/* con varios servidores a la vez, otro pudo cambiar la lista: se vuelve a leer si pasó un ratito y siempre antes de cambiar algo */
const cargar = (ms = 15000) => cargado && guardado && Date.now() - leido > ms ? cargado = leer().catch(() => { }) : cargado ??= leer().catch(e => { cargado = null; throw e; });
const poner = async (n, b) => { B.set(n, b); if (guardado) await redis('HSET', H, n, JSON.stringify(b)); }, quitar = async n => { B.delete(n); if (guardado) await redis('HDEL', H, n); };
let cola = Promise.resolve(); const enFila = f => { const r = cola.catch(() => { }).then(async () => { await cargar(0); return f(); }); cola = r.catch(() => { }); return r; };
const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const esPrivado = n => ent(n, DE, A);
/* [color 1, color 2, escudo, diseño]; las primeras no tenían diseño */ const bandera = b => Array.isArray(b) && (b.length === 3 || b.length === 4) && ent(b[0], 0, 9) && ent(b[1], 0, 9) && ent(b[2], 0, 11) && ent(b[3] ?? 0, 0, 7) ? [b[0], b[1], b[2], b[3] ?? 0] : [0, 1, 0, 0];
export const nombreOk = t => { if (typeof t !== 'string') return null; const q = t.normalize('NFKC').replace(/\s+/g, ' ').trim(); if (!/^[\p{L}\p{N} .'!-]{3,18}$/u.test(q)) return null; return filtrar(q) === q ? q : null; };
const mio = f => { for (const [n, b] of B) if (b.m.includes(f)) return [n, b]; return null; };
/* quién puede pasar: los que son del barrio y los invitados; si está abierto a visitas, todos */
export const puede = (n, f) => { const b = B.get(n); return !!b && (!!b.v || !!f && (b.m.includes(f) || b.i.includes(f))); };
export const miembro = (n, f) => !!f && !!B.get(n)?.m.includes(f);
export const listo = () => cargar();
export const publico = n => { const b = B.get(n); return b ? { n, nom: b.nom, t: b.t, b: b.b } : null; };
export const abierto = n => !!B.get(n)?.v;
export const mirar = async f => { await cargar(); const q = mio(f), I = [...B].filter(([, b]) => b.i.includes(f)).slice(0, 10); return { mio: q && { ...publico(q[0]), v: q[1].v | 0, d: q[1].o === f ? 1 : 0, o: q[1].o, M: q[1].m, I: q[1].i }, inv: I.map(([n, b]) => ({ ...publico(n), o: b.o })) }; };
export const crear = (f, { nom, tema, ban }) => enFila(async () => { if (mio(f)) return 'ya'; const t = nombreOk(nom); if (!t) return 'nombre'; if (!ent(tema, 0, 4)) return 'nada'; let n = DE; while (B.has(n)) n++; if (n > A) return 'lleno'; await poner(n, { o: f, nom: t, t: tema, b: bandera(ban), m: [f], i: [], v: 0, c: Date.now() }); return 'listo'; });
export const cambiar = (f, { nom, ban, v }) => enFila(async () => { const q = mio(f); if (!q || q[1].o !== f) return 'nada'; const b = { ...q[1] }; if (nom !== undefined) { const t = nombreOk(nom); if (!t) return 'nombre'; b.nom = t; } if (ban !== undefined) b.b = bandera(ban); if (v === 0 || v === 1) b.v = v; await poner(q[0], b); return 'listo'; });
export const invitar = (f, a) => enFila(async () => { const q = mio(f); if (!q) return 'nada'; if (!esCodigo(a) || q[1].m.includes(a)) return 'ya'; if (q[1].i.includes(a)) return 'enviado'; if (q[1].m.length + q[1].i.length >= TOPE) return 'lleno'; await poner(q[0], { ...q[1], i: [...q[1].i, a] }); return 'listo'; });
export const aceptar = (f, n) => enFila(async () => { const b = B.get(n); if (!b || !b.i.includes(f)) return 'nada'; if (mio(f)) return 'ya'; if (b.m.length >= TOPE) return 'lleno'; await poner(n, { ...b, m: [...b.m, f], i: b.i.filter(q => q !== f) }); return 'listo'; });
export const rechazar = (f, n) => enFila(async () => { const b = B.get(n); if (b?.i.includes(f)) await poner(n, { ...b, i: b.i.filter(q => q !== f) }); return 'listo'; });
/* al irse (o si lo sacan), su casa pasa a un barrio común del mismo tema, con todo adentro. Si se va quien lo creó, queda a cargo el que sigue; si no queda nadie, se borra */
const irse = async (n, b, f) => { const casa = await sacarDe(n, f, b.t), m = b.m.filter(q => q !== f); if (m.length) await poner(n, { ...b, m, o: b.o === f ? m[0] : b.o }); else await quitar(n); return casa; };
export const salir = f => enFila(async () => { const q = mio(f); if (!q) return { r: 'nada' }; return { r: 'listo', n: q[0], casa: await irse(q[0], q[1], f) }; });
export const echar = (f, a) => enFila(async () => { const q = mio(f); if (!q || q[1].o !== f || a === f) return { r: 'nada' }; if (q[1].i.includes(a)) { await poner(q[0], { ...q[1], i: q[1].i.filter(x => x !== a) }); return { r: 'listo', n: q[0] }; } if (!q[1].m.includes(a)) return { r: 'nada' }; return { r: 'listo', n: q[0], casa: await irse(q[0], q[1], a) }; });
/* borró su cuenta o su perfil */
export const olvidar = f => enFila(async () => { const q = mio(f); if (q) await irse(q[0], q[1], f); for (const [n, b] of [...B]) if (b.i.includes(f)) await poner(n, { ...b, i: b.i.filter(x => x !== f) }); });
