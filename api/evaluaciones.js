import { getEvaluaciones, getEvaluacion, sinRespuestas } from './_lib/data.js';

// GET /api/evaluaciones          -> listado
// GET /api/evaluaciones?id=3     -> evaluación sin respuestas correctas
export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método no permitido' });

  const { id } = req.query;
  if (id) {
    const ev = getEvaluacion(id);
    if (!ev) return res.status(404).json({ error: 'Evaluación no encontrada' });
    return res.status(200).json(sinRespuestas(ev));
  }

  const lista = getEvaluaciones().map((e) => ({
    id: e.id,
    titulo: e.titulo,
    total: e.preguntas.length,
  }));
  return res.status(200).json(lista);
}
