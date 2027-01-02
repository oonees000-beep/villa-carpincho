// Conexión en vivo con /api/sala. Se vuelve a conectar sola: el servidor corta cada conexión a los pocos minutos.
export const sala = (duenio, casa) => {
  const k = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  let echado = false, ws = null, p = {}, oir = null, vecinos = null, estado = null, tarda = 400, cola = null, salio = 0, sucio = {}, dormido = false, act = Date.now(), t0, olvido; const otros = new Map();
  const peer = (id, q) => ({ peer: id, kind: 'viewer', sameTab: false, presence: q });
  const vaciar = () => { const l = [...otros.keys()].map(i => peer(i, {})); otros.clear(); if (l.length && oir) oir({ left: l, joined: [], updated: [] }); };
  const abrir = () => {
    clearTimeout(t0); if (dormido || ws) return; const s = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/sala');
    s.onopen = () => { sucio = {}; s.send(JSON.stringify({ k, z: 1, p, d: duenio(), n: Array.isArray(p.n) ? p.n : undefined, casa: casa() })); };
    s.onmessage = e => {
      let o; try { o = JSON.parse(e.data); } catch { return; }
      if (o.t === 'h') { tarda = 400; clearTimeout(olvido); const v = new Set(o.u.map(u => u[0])), j = [], u = [], x = []; for (const i of [...otros.keys()]) if (!v.has(i)) { otros.delete(i); x.push(peer(i, {})); } for (const [i, q] of o.u) { (otros.has(i) ? u : j).push(peer(i, q)); otros.set(i, q); } s.yo = o.yo; oir && oir({ left: x, joined: j, updated: u }); estado && estado(true); if (Object.keys(sucio).length) { s.send(JSON.stringify({ p: sucio })); sucio = {}; } }
      if (o.t === 'mia' || o.t === 'rec' || o.t === 'b' || o.t === 'c1' || o.t === 'n' || o.t === 'am' || o.t === 'amr' || o.t === 'amn' || o.t === 'nom' || o.t === 'pre' || o.t === 'pz' || o.t === 'pm' || o.t === 'pc' || o.t === 'pg' || o.t === 'mej' || o.t === 'cv' || o.t === 'ap' || o.t === 'tr' || o.t === 'paso' || o.t === 'mudo' || o.t === 'cta' || o.t === 'buz' || o.t === 'aviso' || o.t === 'aj' || o.t === 'susp' || o.t === 'lla' || o.t === 'inv' || o.t === 'hog' || o.t === 'vis' || o.t === 'top' || o.t === 'pb' || o.t === 'pbr') vecinos && vecinos(o);
      if (o.t === 'c') { const j = [], u = []; for (const [i, q] of o.u) { if (i === s.yo) continue; const v = otros.get(i), e = v ? { ...v, ...q } : q; (v ? u : j).push(peer(i, e)); otros.set(i, e); if (e.t) { const { t: _, ...r } = e; otros.set(i, r); } } const x = o.x.filter(i => otros.delete(i)).map(i => peer(i, {})); if (oir && (x.length || j.length || u.length)) oir({ left: x, joined: j, updated: u }); }
    };
    s.onerror = () => {};
    s.onclose = e => { if (ws !== s) return; ws = null; clearTimeout(olvido); if (e.code === 4004 || e.code === 4005) { dormido = true; echado = e.code === 4005; vaciar(); estado && estado(false); return; } olvido = setTimeout(() => { vaciar(); estado && estado(false); }, dormido ? 0 : 6000); if (e.code === 4002) tarda = 30000; if (!dormido) { t0 = setTimeout(abrir, tarda * (.7 + Math.random() * .6)); tarda = Math.min(tarda * 2, 30000); } };
  };
  const dormir = v => { if (echado || dormido === v) return; dormido = v; if (v) { clearTimeout(t0); ws && ws.close(1000); } else { tarda = 400; abrir(); } };
  // sin jugar, se desconecta para no gastar el plan gratis
  let oculto; document.addEventListener('visibilitychange', () => { clearTimeout(oculto); if (document.hidden) oculto = setTimeout(dormir, 20000, true); else { act = Date.now(); dormir(false); } });
  addEventListener('pagehide', () => { if (ws) dormir(true); }); addEventListener('pageshow', e => { if (e.persisted) dormir(false); }); // al cerrar la página, avisa en el acto
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { act = Date.now(); if (!document.hidden) dormir(false); }, true);
  setInterval(() => { if (Date.now() - act > 600000) dormir(true); }, 15000);
  return {
    presence: async q => { for (const i in q) if (i !== 't') p[i] = q[i]; Object.assign(sucio, q); cola ??= setTimeout(() => { cola = null; if (ws && ws.readyState === 1 && ws.yo) { salio = Date.now(); ws.send(JSON.stringify({ p: sucio })); sucio = {}; } }, Math.max(0, 60 - (Date.now() - salio))); },
    onCasas: f => { vecinos = f; }, pedir: o => { if (ws && ws.readyState === 1 && ws.yo) { ws.send(JSON.stringify(o)); return true; } return false; },
    onPeers: f => { oir = f; abrir(); }, onEstado: f => { estado = f; }
  };
};
