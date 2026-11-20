import { getSupabase } from './_lib/supabase.js';
import { claveAsesor, TIPOS } from './_lib/asesor.js';
import { getEvaluaciones } from './_lib/data.js';

// Todas las rutas requieren la cabecera x-admin-key = ADMIN_PASSWORD
// GET    /api/resultados               -> un registro por asesor
// GET    /api/resultados?asesor=CLAVE  -> hoja de respuestas del asesor, pre, test y post por módulo (enviadas + preguardadas)
// DELETE /api/resultados?asesor=CLAVE  -> elimina todas las respuestas y preguardados del asesor
export default async function handler(req, res) {
  const clave = req.headers['x-admin-key'];
  if (!process.env.ADMIN_PASSWORD || clave !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Clave de administrador incorrecta' });
  }

  const asesor = req.query.asesor ? String(req.query.asesor) : null;
  const db = getSupabase();

  try {
    if (req.method === 'GET' && asesor) {
      const [r, b] = await Promise.all([
        db.from('respuestas_evaluacion').select('*').eq('asesor_clave', asesor),
        db.from('borradores_evaluacion').select('*').eq('asesor_clave', asesor),
      ]);
      if (r.error) throw r.error;
      if (b.error) throw b.error;
      const base = r.data[0] || b.data[0];
      if (!base) return res.status(404).json({ error: 'Asesor no encontrado' });

      // Cada módulo trae sus tres etapas (pre, test, post): enviada, en progreso (preguardado) o pendiente
      const estadoDe = (ev, tipo) => {
        const enviada = r.data.find((x) => x.evaluacion_id === ev.id && (x.tipo || 'pre') === tipo);
        if (enviada) {
          return {
            estado: 'enviada', fecha: enviada.created_at, respuestas: enviada.respuestas,
            detalle: enviada.detalle, puntaje: enviada.puntaje, total: enviada.total,
          };
        }
        const borrador = b.data.find((x) => x.evaluacion_id === ev.id && (x.tipo || 'pre') === tipo);
        if (borrador && Object.keys(borrador.respuestas || {}).length) {
          return { estado: 'en_progreso', fecha: borrador.updated_at, respuestas: borrador.respuestas };
        }
        return { estado: 'pendiente', respuestas: {} };
      };
      const evaluaciones = getEvaluaciones().map((ev) => ({
        id: ev.id,
        titulo: ev.titulo,
        total: ev.preguntas.length,
        ...Object.fromEntries(TIPOS.map((t) => [t, estadoDe(ev, t)])),
      }));

      // Capacitador y fecha: los del registro más reciente que los tenga
      const conDatos = [...r.data.map((x) => ({ ...x, t: x.created_at })), ...b.data.map((x) => ({ ...x, t: x.updated_at }))]
        .filter((x) => x.capacitador || x.fecha_capacitacion)
        .sort((x, y) => new Date(y.t) - new Date(x.t))[0] || {};
      return res.status(200).json({
        clave: asesor, nombre: base.nombre_asesor, sede: base.sede,
        capacitador: conDatos.capacitador || null, fechaCapacitacion: conDatos.fecha_capacitacion || null,
        evaluaciones,
      });
    }

    if (req.method === 'GET') {
      const [r, b] = await Promise.all([
        db.from('respuestas_evaluacion')
          .select('asesor_clave, nombre_asesor, sede, created_at, puntaje, total, tipo, evaluacion_id')
          .order('created_at', { ascending: false })
          .limit(10000),
        db.from('borradores_evaluacion')
          .select('asesor_clave, nombre_asesor, sede, updated_at, respuestas, evaluacion_id')
          .limit(10000),
      ]);
      if (r.error) throw r.error;
      if (b.error) throw b.error;

      const asesores = new Map();
      const obtener = (fila) => {
        const k = fila.asesor_clave || claveAsesor(fila.nombre_asesor, fila.sede);
        if (!asesores.has(k)) {
          asesores.set(k, {
            clave: k, nombre: fila.nombre_asesor, sede: fila.sede, ultima: null,
            modulosEnviados: new Set(), modulosEnCurso: new Set(),
            ...Object.fromEntries(TIPOS.map((t) => [t, { aciertos: 0, preguntas: 0 }])),
          });
        }
        return asesores.get(k);
      };
      const masReciente = (a, f) => (!a || new Date(f) > new Date(a) ? f : a);

      for (const fila of r.data) {
        const a = obtener(fila);
        const t = a[TIPOS.includes(fila.tipo) ? fila.tipo : 'pre'];
        a.modulosEnviados.add(fila.evaluacion_id);
        t.aciertos += fila.puntaje;
        t.preguntas += fila.total;
        a.ultima = masReciente(a.ultima, fila.created_at);
      }
      for (const fila of b.data) {
        if (!Object.keys(fila.respuestas || {}).length) continue;
        const a = obtener(fila);
        a.modulosEnCurso.add(fila.evaluacion_id);
        a.ultima = masReciente(a.ultima, fila.updated_at);
      }

      const lista = [...asesores.values()].map(({ modulosEnviados, modulosEnCurso, ...a }) => ({
        ...a,
        enviadas: modulosEnviados.size,
        en_progreso: [...modulosEnCurso].filter((id) => !modulosEnviados.has(id)).length,
      })).sort((x, y) => new Date(y.ultima) - new Date(x.ultima));
      return res.status(200).json({ total: getEvaluaciones().length, asesores: lista });
    }

    if (req.method === 'DELETE') {
      if (!asesor) return res.status(400).json({ error: 'Falta el asesor' });
      const [r, b] = await Promise.all([
        db.from('respuestas_evaluacion').delete().eq('asesor_clave', asesor),
        db.from('borradores_evaluacion').delete().eq('asesor_clave', asesor),
      ]);
      if (r.error) throw r.error;
      if (b.error) throw b.error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Método no permitido' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'No se pudo procesar la solicitud' });
  }
}
