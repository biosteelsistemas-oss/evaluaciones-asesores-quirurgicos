import evaluaciones from './evaluaciones.js';

export const NOTA_APROBACION = 6;

export function getEvaluaciones() {
  return evaluaciones;
}

export function getEvaluacion(id) {
  return evaluaciones.find((e) => e.id === Number(id));
}

/** Copia de la evaluación sin las respuestas correctas (para enviar al navegador). */
export function sinRespuestas(evaluacion) {
  return {
    ...evaluacion,
    preguntas: evaluacion.preguntas.map(({ correcta, ...p }) => p),
  };
}
