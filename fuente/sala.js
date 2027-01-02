// Conexión en vivo con /api/sala. Se vuelve a conectar sola: el servidor corta cada conexión a los pocos minutos.
export const sala = (duenio, casa) => {
  const k = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  let echado = false, ws = null, p = {}, oir = null, vecinos = null, estado = null, tarda = 400, cola = null, salio = 0, sucio = {}, dormido = false, act = Date.now(), t0, olvido, aus = 0, vueltas = 0; const otros = new Map();
  const peer = (id, q) => ({ peer: id, kind: 'viewer', sameTab: false, presence: q });
  const vaciar = () => { const l = [...otros.keys()].map(i => peer(i, {})); otros.clear(); if (l.length && oir) oir({ left: l, joined: [], updated: [] }); };
  const abrir = () => {
    clearTimeout(t0); if (dormido || ws) return; const s = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/sala');
    s.onopen = () => { sucio = {}; s.au = aus; s.send(JSON.stringify({ k, z: 1, au: aus, p, d: duenio(), n: Array.isArray(p.n) ? p.n : undefined, casa: casa() })); };
    s.onmessage = e => {
      let o; try { o = JSON.parse(e.data); } catch { return; }
      if (o.t === 'h') { tarda = 400; clearTimeout(olvido); const v = new Set(o.u.map(u => u[0])), j = [], u = [], x = []; for (const i of [...otros.keys()]) if (!v.has(i)) { otros.delete(i); x.push(peer(i, {})); } for (const [i, q] of o.u) { (otros.has(i) ? u : j).push(peer(i, q)); otros.set(i, q); } s.yo = o.yo; oir && oir({ left: x, joined: j, updated: u }); if (o.v) return; estado && estado(true); if (s.au !== aus) s.send(JSON.stringify({ au: s.au = aus })); if (Object.keys(sucio).length) { s.send(JSON.stringify({ p: sucio })); sucio = {}; } }
      if (o.t === 'mia' || o.t === 'rec' || o.t === 'b' || o.t === 'c1' || o.t === 'n' || o.t === 'am' || o.t === 'amr' || o.t === 'amn' || o.t === 'nom' || o.t === 'pre' || o.t === 'pz' || o.t === 'pm' || o.t === 'pc' || o.t === 'pg' || o.t === 'mej' || o.t === 'cv' || o.t === 'ap' || o.t === 'tr' || o.t === 'paso' || o.t === 'mudo' || o.t === 'cta' || o.t === 'buz' || o.t === 'aviso' || o.t === 'aj' || o.t === 'susp' || o.t === 'lla' || o.t === 'inv' || o.t === 'hog' || o.t === 'vis' || o.t === 'top' || o.t === 'pb' || o.t === 'pbr') vecinos && vecinos(o);
      if (o.t === 'c') { const j = [], u = []; for (const [i, q] of o.u) { if (i === s.yo) continue; const v = otros.get(i); let e = v ? { ...v, ...q } : q; if (!q.e && v?.e?.[0] === 1 && (e.x !== v.x || e.z !== v.z || q.q === 1)) { const { e: _, ...r } = e; e = r; } (v ? u : j).push(peer(i, e)); otros.set(i, e); if (e.t) { const { t: _, ...r } = e; otros.set(i, r); } } const x = o.x.filter(i => otros.delete(i)).map(i => peer(i, {})); if (oir && (x.length || j.length || u.length)) oir({ left: x, joined: j, updated: u }); }
    };
    s.onerror = () => {};
    s.onclose = e => { if (ws !== s) return; ws = null; clearTimeout(olvido); if (e.code === 4006) { /* no queda nadie jugando: se descansa, y cada tanto se fija si llegó alguien */ dormido = true; vaciar(); estado && estado(false); if (!aus) dormir(false); else if (vueltas++ < 12) t0 = setTimeout(() => { if (aus) dormir(false); }, 600000); return; } if (e.code === 4004 || e.code === 4005) { dormido = true; echado = e.code === 4005; vaciar(); estado && estado(false); return; } olvido = setTimeout(() => { vaciar(); estado && estado(false); }, dormido ? 0 : 6000); if (e.code === 4002) tarda = 30000; if (!dormido) { t0 = setTimeout(abrir, tarda * (.7 + Math.random() * .6)); tarda = Math.min(tarda * 2, 30000); } };
  };
  const dormir = v => { if (echado || dormido === v) return; dormido = v; if (v) { clearTimeout(t0); ws && ws.close(1000); } else { tarda = 400; abrir(); } };
  /* 0: jugando · 1: el juego está en otra pestaña · 2: hace rato que no toca nada. Sigue conectado y a la vista de todos; el servidor lo suelta recién cuando no queda nadie jugando, para no gastar el plan gratis */
  const ausente = v => { if (!v) { act = Date.now(); vueltas = 0; } if (aus !== v) { aus = v; if (ws && ws.readyState === 1 && ws.yo) ws.send(JSON.stringify({ au: ws.au = v })); } if (!v) dormir(false); };
  let oculto; document.addEventListener('visibilitychange', () => { clearTimeout(oculto); if (document.hidden) oculto = setTimeout(ausente, 2000, 1); else ausente(0); });
  addEventListener('pagehide', () => { if (ws) dormir(true); }); addEventListener('pageshow', e => { if (e.persisted) dormir(false); }); // al cerrar la página, avisa en el acto
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { if (!document.hidden) ausente(0); }, true);
  setInterval(() => { if (!aus && Date.now() - act > 600000) ausente(document.hidden ? 1 : 2); }, 15000);
  return {
    presence: async q => { if (!q.e && p.e?.[0] === 1 && ('x' in q || q.q === 1)) { delete p.e; delete sucio.e; } /* se movió: ya no baila */ for (const i in q) if (i !== 't') p[i] = q[i]; Object.assign(sucio, q); cola ??= setTimeout(() => { cola = null; if (ws && ws.readyState === 1 && ws.yo) { salio = Date.now(); ws.send(JSON.stringify({ p: sucio })); sucio = {}; } }, Math.max(0, 60 - (Date.now() - salio))); },
    onCasas: f => { vecinos = f; }, pedir: o => { if (ws && ws.readyState === 1 && ws.yo) { ws.send(JSON.stringify(o)); return true; } return false; },
    onPeers: f => { oir = f; abrir(); }, onEstado: f => { estado = f; }
  };
};
