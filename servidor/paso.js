// Pasar la partida a otro celular: se guarda 15 minutos con un código que sirve una sola vez.
import { randomInt } from 'node:crypto';
import { redis, guardado } from './casas.js';
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', K = c => 'villa:paso:' + c, M = new Map(), VIDA = 900, intentos = new Map();
export const guardar = async d => { if (typeof d !== 'string' || d.length < 20 || d.length > 36000) return null; try { JSON.parse(d); } catch { return null; } const c = Array.from({ length: 8 }, () => ABC[randomInt(ABC.length)]).join(''); if (guardado) await redis('SET', K(c), d, 'EX', VIDA); else { M.set(c, [d, Date.now()]); for (const [k, q] of M) if (Date.now() - q[1] > VIDA * 1000) M.delete(k); } return c; };
/* pocos intentos por conexión de internet, para que nadie adivine */
export const traer = async (c, ip) => { const n = Date.now(), v = (intentos.get(ip) || []).filter(t => n - t < 9e5); if (v.length >= 12) return 'muchos'; v.push(n); intentos.set(ip, v); if (intentos.size > 3000) intentos.clear(); c = String(c).toUpperCase().replace(/[^0-9A-Z]/g, ''); if (c.length !== 8) return null; if (guardado) return await redis('GETDEL', K(c)); const q = M.get(c); M.delete(c); return q && n - q[1] < VIDA * 1000 ? q[0] : null; };
