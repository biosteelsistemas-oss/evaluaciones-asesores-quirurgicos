const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const dos = (n) => String(n).padStart(2, '0');
const armar = (d, m, a) => {
  if (a < 100) a += 2000;
  const f = new Date(a, m - 1, d);
  if (f.getFullYear() !== a || f.getMonth() !== m - 1 || f.getDate() !== d) return null;
  return `${a}-${dos(m)}-${dos(d)}`;
};

export function hoyIso() {
  const h = new Date();
  return `${h.getFullYear()}-${dos(h.getMonth() + 1)}-${dos(h.getDate())}`;
}

/** Entiende 10/04/2026, 10-4-26, 10.04.2026, 2026-04-10 o "10 de abril 2026". Devuelve YYYY-MM-DD o null. */
export function leerFecha(texto) {
  const t = sinTildes(String(texto || '').trim());
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return armar(+m[3], +m[2], +m[1]);
  m = t.match(/^(\d{1,2})\s*[/.\-\s]\s*(\d{1,2})\s*[/.\-\s]\s*(\d{2}|\d{4})$/);
  if (m) return armar(+m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})\s*(?:de\s+)?([a-z]+)\.?\s*(?:de(?:l)?\s+)?(\d{2}|\d{4})$/);
  if (m) {
    const mes = MESES.findIndex((x) => x.startsWith(m[2].slice(0, 3)));
    if (mes >= 0) return armar(+m[1], mes + 1, +m[3]);
  }
  return null;
}

/** YYYY-MM-DD -> "10 de abril 2026" */
export function mostrarFecha(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  return `${+m[3]} de ${MESES[+m[2] - 1]} ${m[1]}`;
}
