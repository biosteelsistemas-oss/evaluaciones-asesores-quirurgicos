import { useEffect, useMemo, useState } from 'react';
import {
  KeyRound, LogIn, Search, RefreshCw, AlertCircle, LogOut, Trash2,
  FileDown, Loader2, AlertTriangle,
} from 'lucide-react';
import { api } from '../api.js';
import { hojaRespuestasBlob } from '../pdf.js';

export default function Admin() {
  // La clave vive solo en memoria: al recargar la página se vuelve a pedir.
  const [clave, setClave] = useState('');
  const [datos, setDatos] = useState(null); // { total, asesores: [...] }
  const [filtro, setFiltro] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [abierto, setAbierto] = useState(null); // { clave, url, nombre, error }
  const [aEliminar, setAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  async function cargar(e) {
    e?.preventDefault();
    setCargando(true);
    setError('');
    try {
      setDatos(await api.resultados(clave));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  function salir() {
    cerrar();
    setClave('');
    setDatos(null);
  }

  function cerrar() {
    if (abierto?.url) URL.revokeObjectURL(abierto.url);
    setAbierto(null);
  }

  // Abre (o cierra) el PDF del asesor dentro de su fila. Se genera en el momento,
  // así siempre refleja lo que lleva respondido, incluido lo preguardado.
  async function alternar(asesor) {
    if (abierto?.clave === asesor.clave) { cerrar(); return; }
    cerrar();
    setAbierto({ clave: asesor.clave });
    try {
      const hoja = await api.hojaAsesor(clave, asesor.clave);
      const { blob, nombre } = await hojaRespuestasBlob(hoja);
      setAbierto((v) => (v?.clave === asesor.clave ? { clave: asesor.clave, url: URL.createObjectURL(blob), nombre } : v));
    } catch (err) {
      setAbierto((v) => (v?.clave === asesor.clave ? { clave: asesor.clave, error: err.message } : v));
    }
  }

  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape' && !eliminando) setAEliminar(null); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [eliminando]);

  async function confirmarEliminar() {
    setEliminando(true);
    try {
      await api.eliminarAsesor(clave, aEliminar.clave);
      if (abierto?.clave === aEliminar.clave) cerrar();
      setDatos((d) => ({ ...d, asesores: d.asesores.filter((a) => a.clave !== aEliminar.clave) }));
    } catch (err) {
      setError(err.message);
    } finally {
      setEliminando(false);
      setAEliminar(null);
    }
  }

  const filtrados = useMemo(() => {
    if (!datos) return [];
    const f = filtro.toLowerCase();
    return datos.asesores.filter((a) => [a.nombre, a.sede].some((v) => v.toLowerCase().includes(f)));
  }, [datos, filtro]);

  if (!datos) {
    return (
      <form className="tarjeta login" onSubmit={cargar} autoComplete="off">
        <div className="card-icono grande"><KeyRound size={30} /></div>
        <h1>Panel de resultados</h1>
        <p className="sub">Acceso solo para evaluadores.</p>
        <input
          type="password"
          name="clave-panel"
          autoComplete="new-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          placeholder="Clave de administrador"
        />
        {error && <p className="alerta"><AlertCircle size={18} /> {error}</p>}
        <button className="btn btn-primario" disabled={!clave || cargando}>
          <LogIn size={18} /> {cargando ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    );
  }

  return (
    <div className="admin-angosto">
      <div className="admin-barra">
        <div>
          <h1>Respuestas de los asesores</h1>
          <p className="sub admin-sub">{filtrados.length} asesor(es). Abra uno para ver su hoja de respuestas.</p>
        </div>
        <div className="acciones">
          <button className="btn btn-fantasma" onClick={cargar} disabled={cargando}>
            <RefreshCw size={18} className={cargando ? 'girar' : ''} /> Actualizar
          </button>
          <button className="btn btn-fantasma" onClick={salir}><LogOut size={18} /> Salir</button>
        </div>
      </div>

      {error && <p className="alerta" style={{ marginBottom: 14 }}><AlertCircle size={18} /> {error}</p>}

      <label className="buscar">
        <Search size={18} />
        <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Buscar por asesor o sede" />
      </label>

      <div className="lista-asesores">
        {filtrados.map((a) => {
          const estaAbierto = abierto?.clave === a.clave;
          return (
            <div key={a.clave} className={`asesor-item ${estaAbierto ? 'abierto' : ''}`}>
              <div
                className="asesor-fila"
                role="button"
                tabIndex={0}
                aria-expanded={estaAbierto}
                onClick={() => alternar(a)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(a); } }}
              >
                <div className="asesor-info">
                  <strong>{a.nombre}</strong>
                  <span className="asesor-resumen">
                    <span className="chip-resumen">{a.enviadas}/{datos.total} enviadas</span>
                    {a.en_progreso > 0 && <span className="chip-resumen curso">{a.en_progreso} en progreso</span>}
                  </span>
                </div>
                <button
                  className="btn-eliminar"
                  title="Eliminar respuestas del asesor"
                  aria-label={`Eliminar respuestas de ${a.nombre}`}
                  onClick={(e) => { e.stopPropagation(); setAEliminar(a); }}
                >
                  <Trash2 size={17} />
                </button>
              </div>

              {estaAbierto && (
                <div className="asesor-pdf">
                  {!abierto.url && !abierto.error && (
                    <p className="cargando centro-flex"><Loader2 className="girar" size={20} /> Generando hoja de respuestas…</p>
                  )}
                  {abierto.error && <p className="alerta"><AlertCircle size={18} /> {abierto.error}</p>}
                  {abierto.url && (
                    <>
                      <div className="asesor-pdf-barra">
                        <span>Hoja de respuestas actualizada con lo preguardado</span>
                        <a className="btn btn-primario" href={abierto.url} download={abierto.nombre}>
                          <FileDown size={17} /> Descargar PDF
                        </a>
                      </div>
                      <iframe src={abierto.url} title={`Hoja de respuestas de ${a.nombre}`} />
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {!filtrados.length && <p className="vacio centro tarjeta">Todavía no hay respuestas.</p>}
      </div>

      {aEliminar && (
        <div className="modal-fondo" onClick={() => !eliminando && setAEliminar(null)}>
          <div className="modal modal-confirmar" onClick={(e) => e.stopPropagation()} role="alertdialog" aria-modal="true">
            <div className="resultado-icono mal"><AlertTriangle size={34} /></div>
            <h2>¿Eliminar las respuestas de este asesor?</h2>
            <p className="sub">
              <b>{aEliminar.nombre}</b> · {aEliminar.sede}<br />
              Se borrará toda su hoja de respuestas (pre, test y post). Podrá presentar las evaluaciones de nuevo.
            </p>
            <p className="sub">Esta acción no se puede deshacer.</p>
            <div className="acciones">
              <button className="btn btn-fantasma" onClick={() => setAEliminar(null)} disabled={eliminando}>Cancelar</button>
              <button className="btn btn-peligro" onClick={confirmarEliminar} disabled={eliminando}>
                {eliminando ? <Loader2 className="girar" size={18} /> : <Trash2 size={18} />} Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
