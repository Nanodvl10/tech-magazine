/* Tech Magazine en GitHub Pages: da a app.js los datos de la carpeta datos/ con la misma forma que la base de datos de la revista. */
{
const REC = ['ediciones', 'noticias', 'radar', 'empresas', 'fotos', 'sistema'];
const leer = async f => { const r = await fetch('datos/' + f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); };
let reciente = null, pedido = null, cuando = 0; const meses = new Map(), oyentes = new Set();
const cargar = () => pedido ??= leer('reciente.json').then(d => { reciente = d; cuando = Date.now(); return d; }).finally(() => { pedido = null; });
const mes = m => { if (!meses.has(m)) meses.set(m, leer(`archivo/${m}.json`).catch(x => { meses.delete(m); throw x; })); return meses.get(m); };
const foto = l => ({ docs: l.map(d => ({ id: d.id, data: () => d.data })), empty: !l.length, metadata: { fromCache: false, hasPendingWrites: false } });
const consulta = (c, o = {}) => {
  const filtrar = l => { let r = [...l]; if (o.campo) r.sort((a, b) => { const x = a.data[o.campo] ?? '', y = b.data[o.campo] ?? ''; return (x < y ? -1 : x > y ? 1 : 0) * (o.sentido === 'desc' ? -1 : 1); }); return o.max ? r.slice(0, o.max) : r; };
  return {
    orderBy: (campo, sentido = 'asc') => consulta(c, { ...o, campo, sentido }),
    limit: max => consulta(c, { ...o, max }),
    get: async () => { const d = reciente ?? await cargar(); const l = new Map(); for (const a of await Promise.all((d.meses || []).map(mes))) for (const x of a[c] || []) l.set(x.id, x); for (const x of d[c] || []) l.set(x.id, x); return foto(filtrar([...l.values()])); },
    onSnapshot: (bien, mal) => { const f = () => bien(foto(filtrar(reciente[c] || []))); oyentes.add(f); (reciente ? Promise.resolve() : cargar()).then(f, x => mal?.(x)); return () => oyentes.delete(f); }
  };
};
const uno = (c, id) => { const x = (reciente?.[c] || []).find(d => d.id === id); return { id, exists: !!x, data: () => x?.data, metadata: { fromCache: false, hasPendingWrites: false } }; };
const documento = ruta => { const [c, id] = ruta.split('/'); return {
  get: async () => { if (!reciente) await cargar(); const s = uno(c, id); if (s.exists) return s; const m = id.slice(0, 7); if (!(reciente.meses || []).includes(m)) return s; const x = ((await mes(m))[c] || []).find(d => d.id === id); return { ...s, exists: !!x, data: () => x?.data }; },
  onSnapshot: (bien, mal) => { const f = () => bien(uno(c, id)); oyentes.add(f); (reciente ? Promise.resolve() : cargar()).then(f, x => mal?.(x)); return () => oyentes.delete(f); }
}; };
/* La app del iPhone se queda abierta en segundo plano: al volver, busca si hay edición nueva. */
const refrescar = async () => { if (document.visibilityState !== 'visible' || !reciente || Date.now() - cuando < 3e5) return; const antes = JSON.stringify(reciente.sistema); try { await cargar(); if (JSON.stringify(reciente.sistema) !== antes) { meses.clear(); oyentes.forEach(f => f()); } } catch {} };
document.addEventListener('visibilitychange', refrescar);
window.TM_WEB = true;
window.claude = { use: async q => q === 'db' ? { collection: c => { if (!REC.includes(c)) throw new Error(c); return consulta(c); }, doc: documento } : null };
}
