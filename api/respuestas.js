import { getEvaluacion, NOTA_APROBACION } from './_lib/data.js';
import { getSupabase } from './_lib/supabase.js';
import { claveAsesor, limpiarRespuestas, leerBody, datosCapacitacion, TIPOS } from './_lib/asesor.js';

// GET  /api/respuestas?nombre=..&sede=..  -> [ids] módulos ya enviados
// POST /api/respuestas  { nombre, sede, evaluacionId, etapas: { pre: {...}, test: {...}, post: {...} } }
// Las tres etapas del módulo (mismas preguntas) se envían juntas, en un solo envío al final.
export default async function handler(req, res) {
  if (req.method === 'GET') return enviadas(req, res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

  let body;
  try {
    body = leerBody(req);
  } catch {
    return res.status(400).json({ error: 'Solicitud no válida' });
  }
  const nombre = String(body.nombre || '').trim();
  const sede = String(body.sede || '').trim();
  const ev = getEvaluacion(body.evaluacionId);

  if (!nombre || !sede) return res.status(400).json({ error: 'Nombre y sede son obligatorios' });
  if (!ev) return res.status(400).json({ error: 'Evaluación no válida' });

  const etapas = body.etapas && typeof body.etapas === 'object' ? body.etapas : {};
  const calificadas = TIPOS.map((tipo) => {
    const respuestas = limpiarRespuestas(etapas[tipo], ev);
    const detalle = ev.preguntas.map((p) => {
      const elegida = respuestas[p.n] ?? null;
      return { n: p.n, elegida, correcta: p.correcta, acierto: elegida === p.correcta };
    });
    return { tipo, respuestas, detalle, puntaje: detalle.filter((d) => d.acierto).length };
  });
  const incompleta = calificadas.find((c) => c.detalle.some((d) => !d.elegida));
  if (incompleta) {
    return res.status(400).json({ error: `Debe responder todas las preguntas del ${incompleta.tipo}` });
  }

  const clave = claveAsesor(nombre, sede);
  const db = getSupabase();

  try {
    // Una sola respuesta por asesor y módulo
    const { data: previa, error: errPrevia } = await db
      .from('respuestas_evaluacion')
      .select('id')
      .eq('asesor_clave', clave)
      .eq('evaluacion_id', ev.id)
      .limit(1);
    if (errPrevia) throw errPrevia;
    if (previa.length) return res.status(409).json({ error: 'Esta evaluación ya fue enviada.' });

    // Un solo insert con las tres filas: o se guardan todas o ninguna
    const capacitacion = datosCapacitacion(body);
    const { error } = await db.from('respuestas_evaluacion').insert(
      calificadas.map((c) => ({
        asesor_clave: clave,
        nombre_asesor: nombre,
        sede,
        evaluacion_id: ev.id,
        evaluacion_titulo: ev.titulo,
        tipo: c.tipo,
        puntaje: c.puntaje,
        total: ev.preguntas.length,
        aprobado: c.puntaje >= NOTA_APROBACION,
        respuestas: c.respuestas,
        detalle: c.detalle,
        ...capacitacion,
      }))
    );
    if (error) throw error;
  } catch (err) {
    // 23505 = violación de la restricción única (envío duplicado simultáneo)
    if (err?.code === '23505') return res.status(409).json({ error: 'Esta evaluación ya fue enviada.' });
    console.error(err);
    return res.status(500).json({ error: 'No se pudo guardar la respuesta. Intente de nuevo.' });
  }

  // Los preguardados del módulo ya no se necesitan (si falla, no afecta el envío)
  const { error: errBorrador } = await db
    .from('borradores_evaluacion')
    .delete()
    .eq('asesor_clave', clave)
    .eq('evaluacion_id', ev.id);
  if (errBorrador) console.error(errBorrador);

  // Al asesor no se le muestra el puntaje ni qué respuestas acertó.
  return res.status(200).json({ ok: true });
}

async function enviadas(req, res) {
  const { nombre, sede } = req.query;
  if (!nombre || !sede) return res.status(400).json({ error: 'Nombre y sede son obligatorios' });
  try {
    const { data, error } = await getSupabase()
      .from('respuestas_evaluacion')
      .select('evaluacion_id')
      .eq('asesor_clave', claveAsesor(nombre, sede));
    if (error) throw error;
    return res.status(200).json([...new Set(data.map((r) => r.evaluacion_id))]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'No se pudo consultar' });
  }
}
