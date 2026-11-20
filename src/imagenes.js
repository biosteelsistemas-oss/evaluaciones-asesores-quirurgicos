import creditos from './creditosImagenes.json';

/*
  Imagen de vista previa de cada evaluación (public/evaluaciones/<id>.jpg).
  Fuente: Wikimedia Commons, con licencias libres (ver créditos en src/creditosImagenes.json
  y en la página /creditos). Para cambiar una, reemplace el archivo y actualice sus créditos.
*/
export const fotoEvaluacion = Object.fromEntries(
  Array.from({ length: 16 }, (_, i) => [i + 1, `/evaluaciones/${i + 1}.jpg`])
);

export const creditosImagenes = creditos;
