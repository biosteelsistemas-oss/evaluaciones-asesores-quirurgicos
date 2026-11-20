/** Clave estable del asesor a partir de nombre y sede (sin tildes, mayúsculas ni espacios extra). */
export function claveAsesor(nombre, sede) {
  const norm = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  return `${norm(nombre)}|${norm(sede)}`;
}

/** Deja solo respuestas válidas: preguntas existentes y letras a-d. */
export function limpiarRespuestas(respuestas, evaluacion) {
  const validas = {};
  const nums = new Set(evaluacion.preguntas.map((p) => String(p.n)));
  for (const [n, letra] of Object.entries(respuestas || {})) {
    if (nums.has(String(n)) && /^[a-d]$/.test(letra)) validas[n] = letra;
  }
  return validas;
}

/** Capacitador y fecha (YYYY-MM-DD) que acompañan cada registro. */
export function datosCapacitacion(body) {
  const capacitador = String(body.capacitador || '').trim().slice(0, 120) || null;
  const f = String(body.fecha || '');
  const fecha_capacitacion = /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : null;
  return { capacitador, fecha_capacitacion };
}

export function leerBody(req) {
  return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
}

/** Cada módulo tiene tres etapas con las mismas preguntas: pre, test y post. Se envían juntas al final. */
export const TIPOS = ['pre', 'test', 'post'];

/** Devuelve 'pre' | 'test' | 'post' o null si no es válido. */
export function leerTipo(v) {
  const t = String(v || '').toLowerCase().trim();
  return TIPOS.includes(t) ? t : null;
}
