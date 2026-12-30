// Cómo se mueven las mascotas: siguen el camino de su dueño, dan pasos de verdad y, cuando paran, viven un poco (miran, se sientan, juegan).
import {T} from './escena.js';
const PI = Math.PI, TAU = PI * 2, azar = (a, b) => a + Math.random() * (b - a), tope = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (a, b, x) => { x = tope((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const corto = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };
/* cada una: cómo anda (4 patas, 2 patas, sentada, vuela), alto de la pata, medio del cuerpo, dónde empieza la cola, dónde gira la cabeza */
const P4 = [4, .31, -.03, -.36, .52], CUERPO = {
  meimei: P4, leomei: [4, .31, -.03, -.36, .56], llora: P4, popcat: P4, doge: [4, .36, -.03, -.33, .62], moodeng: [4, .26, -.03, -.42, .42], minicapi: [4, .33, -.05, -.9, .5], unicornio: [4, .4, -.04, -.34, .62],
  banana: [2, .16, 0, -.9, .62], pinguito: [2, .14, 0, -.9, .78], topo: [2, .14, 0, -.3, .5], dino: [2, .26, 0, -.2, .5], cristalito: [2, .16, 0, -.9, .9],
  cheems: [1, .1, -.1, -.4, .68], punch: [1, .1, -.1, -.34, .62],
  dragon: [0, .2, 0, -.16, .52], fenix: [0, .12, 0, -.14, .66], ajolote: [0, .3, -.03, -.2, .9]
};
/* la malla se dobla en la placa: patas, cola, cabeza y alas */
const CAB = `uniform vec4 mP; uniform vec4 mC; uniform vec4 mH; uniform vec4 mF;
vec3 mueve(vec3 p) {
  float pat = 1. - smoothstep(mF.x * .4, mF.x, p.y), ade = clamp((p.z - mF.y) / .07, -1., 1.), lad = clamp(p.x / .05, -1., 1.);
  float s = mH.w > 3. ? mix(lad * ade, ade, mP.z) : lad, y0 = p.y;
  p.z += pat * mP.x * s * sin(mP.w); p.y += pat * mP.y * max(0., s * cos(mP.w));
  float baja = mF.x * (mC.z * .55 * smoothstep(mF.y + .22, mF.y - .22, p.z) + mC.w * .5); p.y = max(p.y - baja, p.y * .22);
  float cab = smoothstep(mF.w - .1, mF.w + .1, y0) * smoothstep(-.3, -.02, p.z); vec3 q = p - vec3(0., mF.w, .05);
  float a = mH.x * cab, b = mH.y * cab; q.xz = vec2(q.x * cos(a) + q.z * sin(a), -q.x * sin(a) + q.z * cos(a)); q.yz = vec2(q.y * cos(b) - q.z * sin(b), q.y * sin(b) + q.z * cos(b)); p = q + vec3(0., mF.w, .05);
  float col = max(0., mF.z - p.z) * (1. - cab); p.x += col * mC.x; p.y += col * mC.y;
  float ala = max(0., abs(p.x) - .2); p.y += ala * mH.z; p.x -= sign(p.x) * ala * abs(mH.z) * .3;
  return p;
}
`;
/* una copia de los materiales por mascota, con sus propios números; el programa de la placa es el mismo para todas */
export const prepara = (k, m) => {
  const c = CUERPO[k] || P4, V = () => ({value: new T.Vector4()}), U = {mP: V(), mC: V(), mH: V(), mF: {value: new T.Vector4(c[1], c[2], c[3], c[4])}}, C = new Map(); U.mH.value.w = c[0];
  m.traverse(e => { if (!e.isMesh) return; const cambia = o => { let n = C.get(o); if (!n) { n = o.clone(); delete n.userData.linea; n.onBeforeCompile = (s, r) => { o.onBeforeCompile(s, r); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('void main() {', CAB + 'void main() {').replace('#include <project_vertex>', 'transformed = mueve(transformed);\n#include <project_vertex>'); }; n.customProgramCacheKey = () => o.customProgramCacheKey() + 'mueve'; C.set(o, n); } return n; }; e.material = Array.isArray(e.material) ? e.material.map(cambia) : cambia(e.material); });
  m.rotation.order = 'YXZ'; return {U, t: c[0]};
};
export const nace = (p, a) => Object.assign(p, {x: a.x - .8, z: a.z + .5, vx: 0, vz: 0, d: .785, y: 0, f: azar(0, 6), T: [], va: 0, q: 0, sen: 0, ech: 0, gal: 0, amp: 0, giro: 0, inc: 0, cy: 0, cp: 0, my: 0, mp: 0, prox: azar(1, 3), haz: null, hazT: azar(5, 10), sale: 0, vel: 0, ax: a.x, az: a.z, va1: 0});
/* o: {corre, alto, emo, libre(x,z), agua, piso, calma} */
export const anda = (p, a, dt, T0, o) => {
  dt = Math.min(dt, .05); let dx = a.x - p.x, dz = a.z - p.z, od = Math.hypot(dx, dz);
  if (od > 9) { const {f} = p; nace(p, a); p.f = f; p.x = a.x - .8; p.z = a.z + .5; if (!o.libre(p.x, p.z)) { p.x = a.x; p.z = a.z; } dx = a.x - p.x; dz = a.z - p.z; od = Math.hypot(dx, dz); }
  p.sale = Math.min(1, p.sale + dt * 4); const va = Math.hypot(a.x - p.ax, a.z - p.az) / Math.max(dt, .001); p.va1 += (Math.min(va, 9) - p.va1) * Math.min(1, dt * 8); p.ax = a.x; p.az = a.z;
  /* las huellas del dueño: ir por ahí evita cruzar árboles y paredes */
  const H = p.T, u = H.at(-1) || p; if (Math.hypot(a.x - u.x, a.z - u.z) > .28) { H.push({x: a.x, z: a.z}); if (H.length > 70) H.shift(); }
  while (H.length > 1 && Math.hypot(H[0].x - p.x, H[0].z - p.z) < .42) H.shift(); if (od < 1.5 && !p.va) H.length = 0;
  let L = 0, bx = p.x, bz = p.z; for (const h of H) { L += Math.hypot(h.x - bx, h.z - bz); bx = h.x; bz = h.z; } L += Math.hypot(a.x - bx, a.z - bz); if (!H.length) L = od;
  const vuela = p.t === 0, espera = o.alto && !vuela; if (!p.va && L > 1.6 && !espera) { p.va = 1; p.haz = null; } if (p.va && (L < 1.15 || espera)) p.va = 0;
  let wx = 0, wz = 0; if (p.va) { let g = H[0] || a; const d0 = Math.hypot(g.x - p.x, g.z - p.z), m = H[1] || a; let gx = g.x, gz = g.z; if (d0 < .8) { const k = 1 - d0 / .8; gx += (m.x - g.x) * k; gz += (m.z - g.z) * k; } const e = Math.hypot(gx - p.x, gz - p.z) || 1, v = Math.min(Math.max(o.corre ? 7.8 : 4.8, p.va1 * 1.2), (L - .95) * 4.6); wx = (gx - p.x) / e * v; wz = (gz - p.z) / e * v; }
  else if (od < .74 && od > .001) { /* si le caminan encima, se corre */ const s = od < .35 ? 2.6 : 1.7, x = -dx / od, z = -dz / od; for (const g of [0, .9, -.9, 1.7, -1.7]) { const X = x * Math.cos(g) - z * Math.sin(g), Z = x * Math.sin(g) + z * Math.cos(g); if (o.libre(p.x + X * .3, p.z + Z * .3)) { wx = X * s; wz = Z * s; break; } } }
  const ka = Math.min(1, dt * (p.va ? 9 : 11)); p.vx += (wx - p.vx) * ka; p.vz += (wz - p.vz) * ka; const v = Math.hypot(p.vx, p.vz); if (v > .04) { p.x += p.vx * dt; p.z += p.vz * dt; }
  const ace = (v - p.vel) / Math.max(dt, .001); p.vel = v; const mov = v > .3, bai = !mov && o.emo === 1, due = !mov && o.emo === 3;
  /* hacia dónde mira el cuerpo: camina para adelante y, si para, se acomoda de frente al dueño */
  const haciaDuenio = Math.atan2(dx, dz); let quiere = p.d; if (mov) quiere = Math.atan2(p.vx, p.vz); else if (p.haz !== 'vuelta' && !due && od > .3 && (p.gira || Math.abs(corto(haciaDuenio - p.d)) > 1.1)) { quiere = haciaDuenio; p.gira = Math.abs(corto(haciaDuenio - p.d)) > .15; }
  let g = corto(quiere - p.d); const r = tope(g * (mov ? 11 : 5), mov ? -13 : -4.2, mov ? 13 : 4.2); p.d += Math.abs(r * dt) > Math.abs(g) ? g : r * dt; p.giro += ((mov ? r : 0) - p.giro) * Math.min(1, dt * 8); const pasito = mov ? 0 : Math.min(1, Math.abs(r) / 3);
  /* quieta: a ratos mira alrededor, se sienta, huele el piso, salta o se persigue la cola */
  p.q = mov ? 0 : p.q + dt; if (mov) { p.hazT = azar(4, 8); p.prox = azar(.8, 2); p.gira = 0; }
  if (!mov && !bai && !due && !o.calma) { if ((p.prox -= dt) < 0) { p.prox = azar(1.4, 3.6); const m = Math.random(); p.my = m < .5 ? null : azar(-.75, .75); p.mp = m > .8 ? -.22 : 0; } if (!p.haz && (p.hazT -= dt) < 0) { const L = p.t === 4 ? ['huele', 'salto', 'vuelta'] : p.t === 0 ? ['vuelta', 'salto'] : ['salto', 'salto', 'huele']; p.haz = L[Math.random() * L.length | 0]; p.ht = 0; } }
  if (p.haz) { p.ht += dt; const D = {huele: 2.4, salto: 1, vuelta: 1.15}[p.haz]; if (p.haz === 'vuelta') p.d += TAU / D * dt; if (p.ht > D || mov || bai || due) { p.haz = null; p.hazT = azar(6, 13); } }
  const act = p.haz, sentar = p.t === 4 && !mov && !bai && !act && !pasito && p.q > 3.2 && !o.agua ? 1 : 0; p.sen += ((due ? 0 : sentar) - p.sen) * Math.min(1, dt * (mov ? 12 : 5)); p.ech += ((due ? 1 : 0) - p.ech) * Math.min(1, dt * (mov ? 12 : 4));
  /* el paso: trote de a dos patas cruzadas y, corriendo, galope */
  const am = Math.min(1, Math.max(v / 2, pasito * .5, act === 'vuelta' ? .8 : 0, bai ? .5 : 0, o.agua ? .6 : 0)); p.amp += (am - p.amp) * Math.min(1, dt * 12); p.gal += ((p.t === 4 ? suave(4.7, 6, v) : 0) - p.gal) * Math.min(1, dt * 6); p.f += dt * (mov ? 9 + v * 1.7 : bai ? 12.566 : pasito || act === 'vuelta' ? 13 : o.agua ? 7 : 0); if (p.f > 1e4) p.f %= TAU;
  const s = Math.sin(p.f), c = Math.cos(p.f), A = p.amp, G = p.gal, U = p.U; let y = 0, pit = tope(-ace * .006, -.1, .1), rol = tope(-p.giro * v * .006, -.22, .22), sq = 0;
  if (p.t === 4) { y = A * ((1 - G) * Math.abs(c) * .045 + G * Math.max(0, s) * .17); pit += G * A * c * .15; rol += (1 - G) * A * s * .035; sq = G * A * s * .05; }
  else if (p.t === 2) { y = A * Math.abs(c) * .07; rol += A * s * .13; pit += A * .06; }
  else if (p.t === 1) { const h = Math.abs(s); y = A * h * .2; sq = A * (h - .45) * .2; pit += A * c * Math.sign(s) * .07; }
  if (act === 'salto') { const q = p.ht * 2 % 1, h = 4 * q * (1 - q); y += h * .24; sq += (h - .4) * .16; } if (bai) { const h = Math.abs(Math.sin(p.f / 2)); y += h * .13; sq += (h - .5) * .14; rol += Math.sin(p.f / 2) * .14; }
  if (vuela) { const m = o.calma ? 0 : 1; y = (due ? .04 : .6) + m * (Math.sin((T0 + p.ph) * 2.6) * (due ? .01 : .075) + (act === 'salto' ? Math.sin(p.ht * PI) * .3 : 0)) + (bai ? Math.abs(Math.sin(p.f / 2)) * .12 : 0); pit = tope(v * .055, 0, .36) + tope(-ace * .004, -.1, .1); rol *= 1.9; }
  else y += o.agua ? o.hondo + (o.calma ? 0 : Math.sin(T0 * 2.4 + p.ph) * .02) : o.piso; p.y += (y - p.y) * Math.min(1, dt * 22); p.inc += (rol - p.inc) * Math.min(1, dt * 14); p.pit = (p.pit || 0) + (pit - (p.pit || 0)) * Math.min(1, dt * 14);
  const res = o.calma || mov ? 0 : Math.sin(T0 * (due ? 1.5 : 2.4) + p.ph) * .014;
  /* cabeza y cola */
  const mira = p.my == null || mov ? tope(corto(haciaDuenio - p.d), -.8, .8) * (mov ? .35 : 1) : p.my; const cy = due || o.calma ? 0 : act === 'huele' ? Math.sin(p.ht * 5) * .22 : mov ? mira + p.giro * .03 : mira, cp = due ? .3 : act === 'huele' ? .42 : mov ? -s * A * .05 + (G ? -c * G * .1 : 0) : (p.mp || 0) - p.sen * .06; p.cy += (cy - p.cy) * Math.min(1, dt * 6); p.cp += (cp - p.cp) * Math.min(1, dt * 7);
  const cont = due ? 0 : mov ? .16 : bai || act === 'salto' ? .6 : p.q < 2.5 ? .5 : p.my == null ? .3 : .1, col = o.calma ? 0 : Math.sin(T0 * (vuela ? 4.2 : mov ? 9 : 11) + p.ph) * (vuela ? .35 : cont); p.co = (p.co || 0) + (col - (p.co || 0)) * Math.min(1, dt * 18);
  const ti = 4 * (mov || act === 'salto' ? 1 : .62); p.al = (p.al || 0) + dt * ti * 4.2; const paso = [.02, .13, .07, .14, .12][p.t] * (1 + G * .35) * A * (p.t === 4 ? 1 : .8);
  U.mP.value.set(paso, paso * .62, G, p.f); U.mC.value.set(p.co - tope(p.giro * .05, -.4, .4), G * A * .25 + (due ? -.2 : 0), p.sen, p.ech); U.mH.value.set(p.cy, p.cp, vuela && !due ? Math.sin(p.al) * (p.k === 'ajolote' ? .22 : .75) : p.t === 2 && (bai || act === 'salto') ? Math.abs(Math.sin(p.f + p.ht * 12 || 0)) * .5 : 0, p.t);
  const m = p.m, h = 1 + sq + res, e = .7 * (.4 + .6 * suave(0, 1, p.sale)), w = 1 / Math.sqrt(h); p.o.position.set(p.x, 0, p.z); m.position.y = p.y; m.rotation.set(p.pit - p.sen * .13, p.d, p.inc); m.scale.set(e * w, e * h, e * w); p.b.visible = !o.agua; const so = 1 - tope((p.y - o.piso) * .45, 0, .45); p.b.scale.set(so, 1, so); if (o.piso) p.b.position.y = o.piso + .035; else p.b.position.y = .035;
};
