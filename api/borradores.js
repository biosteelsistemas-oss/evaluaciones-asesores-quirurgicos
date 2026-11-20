import { getEvaluacion } from './_lib/data.js';
import { getSupabase } from './_lib/supabase.js';
import { claveAsesor, limpiarRespuestas, leerBody, datosCapacitacion, leerTipo } from './_lib/asesor.js';

// GET  /api/borradores?nombre=..&sede=..[&evaluacionId=..&tipo=pre|test|post]  -> preguardados del asesor
// PUT  /api/borradores  { nombre, sede, evaluacionId, tipo, respuestas } -> guarda el avance
export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const { nombre, sede, evaluacionId, tipo } = req.query;
      if (!nombre || !sede) return res.status(400).json({ error: 'Nombre y sede son obligatorios' });
      if (tipo && !leerTipo(tipo)) return res.status(400).json({ error: 'Etapa no válida (pre, test o post)' });

      let q = getSupabase()
        .from('borradores_evaluacion')
        .select('evaluacion_id, tipo, respuestas, updated_at')
        .eq('asesor_clave', claveAsesor(nombre, sede));
      if (evaluacionId) q = q.eq('evaluacion_id', Number(evaluacionId));
      if (tipo) q = q.eq('tipo', leerTipo(tipo));

      const { data, error } = await q;
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const body = leerBody(req);
      const nombre = String(body.nombre || '').trim();
      const sede = String(body.sede || '').trim();
      const ev = getEvaluacion(body.evaluacionId);
      const tipo = leerTipo(body.tipo);
      if (!nombre || !sede) return res.status(400).json({ error: 'Nombre y sede son obligatorios' });
      if (!ev) return res.status(400).json({ error: 'Evaluación no válida' });
      if (!tipo) return res.status(400).json({ error: 'Etapa no válida (pre, test o post)' });

      const respuestas = limpiarRespuestas(body.respuestas, ev);
      const updated_at = new Date().toISOString();
      const { error } = await getSupabase()
        .from('borradores_evaluacion')
        .upsert(
          {
            asesor_clave: claveAsesor(nombre, sede),
            nombre_asesor: nombre,
            sede,
            evaluacion_id: ev.id,
            tipo,
            respuestas,
            updated_at,
            ...datosCapacitacion(body),
          },
          { onConflict: 'asesor_clave,evaluacion_id,tipo' }
        );
      if (error) throw error;
      return res.status(200).json({ ok: true, updated_at });
    }

    return res.status(405).json({ error: 'Método no permitido' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'No se pudo procesar el preguardado' });
  }
}
