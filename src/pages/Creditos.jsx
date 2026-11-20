import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { creditosImagenes, fotoEvaluacion } from '../imagenes.js';

export default function Creditos() {
  return (
    <>
      <Link to="/" className="volver"><ArrowLeft size={18} /> Volver</Link>
      <div className="seccion-cabecera" style={{ marginTop: 16 }}>
        <h1 className="titulo-pagina">Créditos de imágenes</h1>
      </div>
      <p className="sub">Imágenes de referencia obtenidas de Wikimedia Commons bajo licencias libres.</p>
      <div className="tabla-wrap">
        <table>
          <thead>
            <tr><th>Evaluación</th><th>Imagen</th><th>Autor</th><th>Licencia</th><th /></tr>
          </thead>
          <tbody>
            {Object.entries(creditosImagenes).map(([id, c]) => (
              <tr key={id}>
                <td>{id}</td>
                <td><img className="credito-thumb" src={fotoEvaluacion[id]} alt="" /> {c.titulo}</td>
                <td>{c.autor}</td>
                <td>{c.licencia}</td>
                <td><a className="enlace" href={c.fuente} target="_blank" rel="noreferrer">Fuente <ExternalLink size={14} /></a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
