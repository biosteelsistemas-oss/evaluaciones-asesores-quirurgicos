async function request(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

export const api = {
  listarEvaluaciones: () => request('/api/evaluaciones'),
  obtenerEvaluacion: (id) => request(`/api/evaluaciones?id=${id}`),
  enviadas: ({ nombre, sede }) => request(`/api/respuestas?${new URLSearchParams({ nombre, sede })}`),
  enviarRespuestas: (payload) =>
    request('/api/respuestas', { method: 'POST', body: JSON.stringify(payload) }),
  resultados: (clave) => request('/api/resultados', { headers: { 'x-admin-key': clave } }),
  hojaAsesor: (clave, asesor) =>
    request(`/api/resultados?asesor=${encodeURIComponent(asesor)}`, { headers: { 'x-admin-key': clave } }),
  eliminarAsesor: (clave, asesor) =>
    request(`/api/resultados?asesor=${encodeURIComponent(asesor)}`, { method: 'DELETE', headers: { 'x-admin-key': clave } }),
  borradores: ({ nombre, sede }, evaluacionId, tipo) => {
    const qs = new URLSearchParams({ nombre, sede });
    if (evaluacionId) qs.set('evaluacionId', evaluacionId);
    if (tipo) qs.set('tipo', tipo);
    return request(`/api/borradores?${qs}`);
  },
  preguardar: (payload) =>
    request('/api/borradores', { method: 'PUT', body: JSON.stringify(payload) }),
};

/** Etapas de cada módulo, con las mismas preguntas. Se envían juntas al terminar el post. */
export const TIPOS = ['pre', 'test', 'post'];
export const NOMBRE_TIPO = { pre: 'Pre', test: 'Test', post: 'Post' };

// Copia local del preguardado, por si se pierde la conexión.
const claveLocal = (asesor, id, tipo) => `bsc_borrador_${asesor.nombre}|${asesor.sede}|${id}|${tipo}`.toLowerCase();
export const borradorLocal = {
  get(asesor, id, tipo) {
    try { return JSON.parse(localStorage.getItem(claveLocal(asesor, id, tipo))) || null; } catch { return null; }
  },
  set(asesor, id, tipo, respuestas) {
    try {
      localStorage.setItem(claveLocal(asesor, id, tipo), JSON.stringify({ respuestas, updated_at: new Date().toISOString() }));
    } catch { /* sin almacenamiento */ }
  },
  remove(asesor, id, tipo) {
    try { localStorage.removeItem(claveLocal(asesor, id, tipo)); } catch { /* sin almacenamiento */ }
  },
};

const KEY = 'bsc_asesor';
export const asesorStore = {
  get() {
    try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
  },
  set(v) {
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sin almacenamiento */ }
  },
};
