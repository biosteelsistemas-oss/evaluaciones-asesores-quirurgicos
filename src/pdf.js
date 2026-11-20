import { jsPDF } from 'jspdf';
import { mostrarFecha } from './fecha.js';

/*
  Hoja de respuestas del asesor (un solo PDF), con el formato del documento original:
  datos del asesor + tabla "Evaluación | Prueba | P1 … P8 | Puntaje" (opción marcada en negro),
  con tres filas por módulo: Pre, Test y Post. Incluye pruebas enviadas y preguardadas (en curso).
*/

const GRIS = [91, 107, 130];
const AZUL = [11, 79, 150];
const TURQUESA = [10, 110, 138];
const TIPOS = ['pre', 'test', 'post'];
const NOMBRE = { pre: 'Pre', test: 'Test', post: 'Post' };
const COLOR = { pre: AZUL, test: [80, 60, 140], post: TURQUESA };

let logoCache;
async function cargarLogo() {
  if (logoCache !== undefined) return logoCache;
  try {
    const blob = await fetch('/logo.png').then((r) => r.blob());
    logoCache = await new Promise((ok, fail) => {
      const fr = new FileReader();
      fr.onload = () => ok(fr.result);
      fr.onerror = fail;
      fr.readAsDataURL(blob);
    });
  } catch {
    logoCache = null;
  }
  return logoCache;
}

const fechaLarga = (iso) =>
  new Date(iso).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });

/**
 * Formato de la "Hoja de respuestas" del documento original, con Pre, Test y Post por módulo.
 * hoja = { nombre, sede, evaluaciones: [{ id, titulo, pre: { estado, fecha?, respuestas, puntaje?, total? }, test: {...}, post: {...} }] }
 */
async function crearHoja(hoja) {
  const doc = new jsPDF({ unit: 'mm', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 18;
  const ancho = W - M * 2;
  const NEGRO = [0, 0, 0];
  const LINEA = [120, 120, 120];
  let y = M;

  const fechas = hoja.evaluaciones.flatMap((e) => TIPOS.map((t) => e[t]?.fecha)).filter(Boolean).sort();
  const ultima = fechas.length ? fechas[fechas.length - 1] : new Date().toISOString();

  const logo = await cargarLogo();
  if (logo) { doc.addImage(logo, 'PNG', W - M - 25, y - 4, 25, 15); }

  doc.setTextColor(...NEGRO);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Hoja de respuestas', M, y + 4);
  y += 11;
  doc.setFontSize(10);
  [
    ['Nombres y apellidos: ', hoja.nombre],
    ['Sede: ', hoja.sede],
    ['Capacitador: ', hoja.capacitador || '—'],
    ['Fecha: ', hoja.fechaCapacitacion ? mostrarFecha(hoja.fechaCapacitacion) : fechaLarga(ultima)],
  ].forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold');
    doc.text(k, M, y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(v), M + 42, y);
    y += 5.5;
  });
  y += 3;

  // Columnas: Evaluación | Prueba | P1 … P8 | Puntaje. Cada módulo ocupa tres filas: Pre, Test y Post.
  const colEval = 62;
  const colTipo = 15;
  const colPunt = 19;
  const colP = (ancho - colEval - colTipo - colPunt) / 8;
  const xTipo = M + colEval;
  const xP = (i) => xTipo + colTipo + colP * i;
  const xPunt = xP(8);
  doc.setLineWidth(0.25);
  doc.setDrawColor(...LINEA);

  const cabecera = () => {
    const alto = 8;
    doc.setFillColor(238, 241, 246);
    doc.rect(M, y, ancho, alto, 'FD');
    [xTipo, ...Array.from({ length: 8 }, (_, i) => xP(i)), xPunt].forEach((x) => doc.line(x, y, x, y + alto));
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...NEGRO);
    doc.text('Evaluación', M + 2.5, y + 5.4);
    doc.text('Prueba', xTipo + colTipo / 2, y + 5.4, { align: 'center' });
    for (let i = 0; i < 8; i++) doc.text(`P${i + 1}`, xP(i) + colP / 2, y + 5.4, { align: 'center' });
    doc.text('Puntaje', xPunt + colPunt / 2, y + 5.4, { align: 'center' });
    y += alto;
  };
  cabecera();

  let hayEnProgreso = false;
  hoja.evaluaciones.forEach((ev) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const titulo = doc.splitTextToSize(`${ev.id}. ${ev.titulo}`, colEval - 5);
    const altoFila = Math.max(7, (titulo.length * 4.2 + 3.5) / TIPOS.length);
    const alto = altoFila * TIPOS.length;
    if (y + alto > H - M - 22) { doc.addPage(); y = M; cabecera(); }

    // Celda del título (ocupa las dos filas) y bordes
    doc.rect(M, y, ancho, alto);
    for (let k = 1; k < TIPOS.length; k++) doc.line(xTipo, y + altoFila * k, M + ancho, y + altoFila * k);
    [xTipo, ...Array.from({ length: 8 }, (_, i) => xP(i)), xPunt].forEach((x) => doc.line(x, y, x, y + alto));
    doc.setFont('helvetica', 'normal'); // la cabecera de una página nueva deja la fuente en negrita
    doc.setFontSize(9.5);
    doc.setTextColor(...NEGRO);
    doc.text(titulo, M + 2.5, y + alto / 2 - ((titulo.length - 1) * 4.2) / 2 + 1.3);

    TIPOS.forEach((tipo, k) => {
      const prueba = ev[tipo] || { estado: 'pendiente', respuestas: {} };
      const yf = y + altoFila * k;
      const base = yf + altoFila / 2 + 1.5;
      const enProgreso = prueba.estado === 'en_progreso';
      if (enProgreso) hayEnProgreso = true;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...COLOR[tipo]);
      doc.text(`${NOMBRE[tipo]}${enProgreso ? '*' : ''}`, xTipo + colTipo / 2, base, { align: 'center' });

      doc.setTextColor(...NEGRO);
      doc.setFontSize(11);
      for (let i = 0; i < 8; i++) {
        const letra = prueba.respuestas?.[i + 1] || prueba.respuestas?.[String(i + 1)];
        if (letra) doc.text(letra, xP(i) + colP / 2, base, { align: 'center' });
      }

      doc.setFontSize(9.5);
      if (prueba.estado === 'enviada') {
        doc.setFont('helvetica', 'bold');
        doc.text(`${prueba.puntaje}/${prueba.total}`, xPunt + colPunt / 2, base, { align: 'center' });
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...GRIS);
        doc.text(enProgreso ? 'En curso' : '—', xPunt + colPunt / 2, base, { align: 'center' });
      }
    });
    y += alto;
  });

  // Resumen pre vs post (solo pruebas enviadas)
  const suma = (tipo) => hoja.evaluaciones.reduce((acc, ev) => {
    const p = ev[tipo];
    if (p?.estado === 'enviada') { acc.n += 1; acc.aciertos += p.puntaje; acc.preguntas += p.total; }
    return acc;
  }, { n: 0, aciertos: 0, preguntas: 0 });

  const pct = (s) => (s.preguntas ? Math.round((s.aciertos / s.preguntas) * 100) : null);
  if (y + 26 > H - M - 8) { doc.addPage(); y = M; }
  y += 6;
  doc.setTextColor(...NEGRO);
  doc.setFontSize(9.5);
  const linea = (k, v) => {
    doc.setFont('helvetica', 'bold');
    doc.text(k, M, y);
    doc.setFont('helvetica', 'normal');
    doc.text(v, M + 42, y);
    y += 5;
  };
  const textoSuma = (s) => (s.n ? `${s.aciertos}/${s.preguntas} aciertos (${pct(s)} %) en ${s.n} módulo(s)` : 'Sin pruebas enviadas');
  TIPOS.forEach((t) => linea(`Total ${NOMBRE[t].toLowerCase()}: `, textoSuma(suma(t))));
  if (hayEnProgreso) {
    y += 1;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(...GRIS);
    doc.text('* En curso: respuestas preguardadas que el asesor aún no ha enviado.', M, y);
  }
  // Pie
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GRIS);
    doc.text('BioSteel de Colombia', M, H - 8);
    doc.text(`Página ${i} de ${paginas}`, W - M, H - 8, { align: 'right' });
  }
  return doc;
}

const nombreArchivo = (hoja) =>
  `Hoja_de_respuestas_${hoja.nombre}_${hoja.sede}`
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '_') + '.pdf';

/** Devuelve la hoja como Blob para mostrarla dentro de la app. */
export async function hojaRespuestasBlob(hoja) {
  const doc = await crearHoja(hoja);
  return { blob: doc.output('blob'), nombre: nombreArchivo(hoja) };
}
