// Intercambios: pedido, mesa con las dos ofertas y cierre. Si alguien cambia algo, los dos tienen que volver a aceptar.
// El resultado se guarda para los dos en una sola operación antes de avisar; si a uno se le corta internet, lo recibe al volver.
import { randomBytes } from 'node:crypto';
import { redis, guardado } from './casas.js';
const H = 'villa:cambios', M = new Map(), VIDA = 25000, TOPE = 999999, LARGO = 12;
const leer = async f => { const s = guardado ? await redis('HGET', H, f) : M.get(f); return s ? JSON.parse(s) : null; };
const anotar = async (a, x, b, y) => { if (guardado) await redis('HSET', H, a, JSON.stringify(x), b, JSON.stringify(y)); else { M.set(a, JSON.stringify(x)); M.set(b, JSON.stringify(y)); } };
const borrar = async f => { if (guardado) await redis('HDEL', H, f); else M.delete(f); };
const UTILES = new Set(['pala', 'palahie', 'palaoro', 'palafar', 'cana', 'canabam', 'canaace', 'canaoro']);
const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
/* oferta: naranjas y hasta 12 cosas [tipo, cuál, cuántas]; r ropa y disfraces, m muebles y construcciones, b mascotas (bichos) */
export const oferta = o => { if (!o || typeof o !== 'object' || !ent(o.n, 0, TOPE) || !Array.isArray(o.i) || o.i.length > LARGO) return null; const v = new Set(), i = []; for (const q of o.i) { if (!Array.isArray(q) || !['r', 'm', 'b'].includes(q[0]) || typeof q[1] !== 'string' || !/^[a-z]{2,12}$/.test(q[1]) || !ent(q[2], 1, q[0] === 'm' ? 99 : 1) || v.has(q[0] + q[1])) return null; v.add(q[0] + q[1]); /* las palas y las cañas son de cada uno: no se intercambian */ if (q[0] === 'r' && UTILES.has(q[1])) continue; i.push([q[0], q[1], q[2]]); } return { n: o.n, i }; };
export const cambios = (gente, enviar) => {
  const pedidos = new Map(), aviso = (j, q, o = {}) => enviar(j.ws, { t: 'tr', q, ...o }), idDe = j => { for (const [i, q] of gente) if (q === j) return i; return null; };
  const otro = (s, j) => s.a === j ? s.b : s.a, lado = (s, j) => s.a === j ? 'a' : 'b';
  const cortar = (j, q = 'corta') => { const s = j.tr; if (!s || s.fin) return; const o = otro(s, j); j.tr = o.tr = null; aviso(j, 'chau'); aviso(o, q); };
  const cerrar = async s => {
    s.fin = 1; const id = randomBytes(6).toString('hex'), A = { id, da: s.of.a, trae: s.of.b, con: s.b.p.n }, B = { id, da: s.of.b, trae: s.of.a, con: s.a.p.n };
    try { await anotar(s.a.p.f, A, s.b.p.f, B); } catch { s.a.tr = s.b.tr = null; aviso(s.a, 'error'); aviso(s.b, 'error'); return; }
    s.a.tr = s.b.tr = null; aviso(s.a, 'hecho', A); aviso(s.b, 'hecho', B);
  };
  return {
    cortar, pendiente: async j => { if (!j.p.f) return; const q = await leer(j.p.f); if (q) aviso(j, 'hecho', q); },
    async recibe(j, o) {
      const n = Date.now(); if (!j.p.f) return aviso(j, 'espera');
      if (o.tr === 'pedir') {
        const b = gente.get(o.a), yo = idDe(j); if (!b || b === j || !b.ws || !b.p.f || b.p.f === j.p.f || b.p.s !== j.p.s) return aviso(j, 'lejos'); if (j.tr) return; if (b.tr) return aviso(j, 'ocupado'); if (n - (j.trt || 0) < 3000) return aviso(j, 'despacio'); j.trt = n;
        if (await leer(j.p.f)) return aviso(j, 'espera'); const cruzado = pedidos.get(o.a + '>' + yo); pedidos.set(yo + '>' + o.a, n); if (pedidos.size > 400) for (const [k, t] of pedidos) if (n - t > VIDA) pedidos.delete(k);
        if (!(cruzado && n - cruzado < VIDA)) { aviso(b, 'pide', { de: yo }); return aviso(j, 'mandado'); } o = { tr: 'si', a: o.a };
      }
      if (o.tr === 'si' || o.tr === 'no') {
        const a = gente.get(o.a), yo = idDe(j), k = o.a + '>' + yo, t = pedidos.get(k); pedidos.delete(k); if (!t) return; if (o.tr === 'no') return void (a && aviso(a, 'no', { de: yo }));
        if (!a || !a.ws || n - t > VIDA) return aviso(j, 'lejos'); if (a.tr || j.tr) return aviso(j, 'ocupado'); if (await leer(j.p.f) || await leer(a.p.f)) { aviso(a, 'espera'); return aviso(j, 'espera'); } if (a.tr || j.tr || !gente.has(o.a)) return;
        const s = { a, b: j, of: { a: { n: 0, i: [] }, b: { n: 0, i: [] } }, ok: {}, firma: {}, v: 0 }; a.tr = j.tr = s; pedidos.delete(yo + '>' + o.a); aviso(a, 'abre', { con: yo }); return aviso(j, 'abre', { con: o.a });
      }
      if (o.tr === 'recibi') { const q = await leer(j.p.f); if (q && q.id === o.id) await borrar(j.p.f); return; }
      const s = j.tr; if (!s || s.fin) return; const b = otro(s, j), l = lado(s, j);
      if (o.tr === 'chau') return cortar(j);
      if (o.tr === 'tengo') { if (Array.isArray(o.l)) aviso(b, 'tiene', { l: o.l.filter(k => typeof k === 'string' && /^[rb][a-z]{2,12}$/.test(k)).slice(0, 400) }); return; }
      if (o.tr === 'oferta') { const q = oferta(o.o); if (!q || s.cierre) return; s.of[l] = q; s.ok = {}; s.firma = {}; s.v++; aviso(b, 'oferta', { o: q, v: s.v }); return aviso(j, 'version', { v: s.v }); }
      if (o.tr === 'listo') { if (o.v !== s.v || s.cierre) return aviso(j, 'version', { v: s.v }); if (!s.of.a.n && !s.of.a.i.length && !s.of.b.n && !s.of.b.i.length) return; if (o.si === 0) { delete s.ok[l]; return aviso(b, 'listo', { si: 0 }); } s.ok[l] = 1; aviso(b, 'listo', { si: 1 }); if (s.ok.a && s.ok.b) { s.cierre = 1; aviso(s.a, 'firma', { v: s.v }); aviso(s.b, 'firma', { v: s.v }); setTimeout(() => { if (s.a.tr === s && !s.fin) cortar(s.a); }, 8000); } return; }
      if (o.tr === 'firma' && s.cierre && o.v === s.v) { if (!o.si) return cortar(j); s.firma[l] = 1; if (s.firma.a && s.firma.b) return cerrar(s); }
    }
  };
};
