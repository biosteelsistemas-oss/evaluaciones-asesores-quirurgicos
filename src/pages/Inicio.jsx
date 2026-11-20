import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Building2, CalendarDays, GraduationCap, Play, AlertCircle, Loader2, ListChecks, History, CheckCircle2,
} from 'lucide-react';
import { api, asesorStore, TIPOS, NOMBRE_TIPO } from '../api.js';
import { hoyIso, leerFecha, mostrarFecha } from '../fecha.js';
import IlustracionEvaluacion from '../components/IlustracionEvaluacion.jsx';

export default function Inicio() {
  const navigate = useNavigate();
  const guardado = asesorStore.get() || {};
  const [nombre, setNombre] = useState(guardado.nombre || '');
  const [sede, setSede] = useState(guardado.sede || '');
  const [evaluaciones, setEvaluaciones] = useState([]);
  const [borradores, setBorradores] = useState({});
  const [enviadas, setEnviadas] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [tocado, setTocado] = useState(false);
  const faltaApellido = nombre.trim() !== '' && nombre.trim().split(/\s+/).length < 3;
  const [capacitador, setCapacitador] = useState(guardado.capacitador || '');
  const [fechaIso, setFechaIso] = useState(guardado.fecha || hoyIso());
  const [fechaTexto, setFechaTexto] = useState(() => mostrarFecha(guardado.fecha || hoyIso()));
  const [fechaMal, setFechaMal] = useState(false);
  const selectorFecha = useRef(null);

  // Escribe 10/04/2026 y se convierte en "10 de abril 2026"
  function escribirFecha(texto, final = false) {
    setFechaTexto(texto);
    setError('');
    const completa = final || /\d{4}\s*$/.test(texto) || /^\d{4}-\d{1,2}-\d{1,2}$/.test(texto.trim());
    const iso = completa ? leerFecha(texto) : null;
    if (iso) {
      setFechaIso(iso);
      setFechaTexto(mostrarFecha(iso));
      setFechaMal(false);
    } else if (final) {
      setFechaMal(true);
      setFechaIso('');
    } else {
      setFechaIso('');
    }
  }
  function elegirEnCalendario(iso) {
    if (!iso) return;
    setFechaIso(iso);
    setFechaTexto(mostrarFecha(iso));
    setFechaMal(false);
    setError('');
  }
  function abrirCalendario() {
    const el = selectorFecha.current;
    if (!el) return;
    if (fechaIso) el.value = fechaIso;
    try { el.showPicker(); } catch { el.focus(); el.click(); }
  }

  useEffect(() => {
    api.listarEvaluaciones()
      .then(setEvaluaciones)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  // Avance del asesor: preguardados y evaluaciones ya enviadas
  useEffect(() => {
    const n = nombre.trim();
    const s = sede.trim();
    if (!n || !s) { setBorradores({}); setEnviadas([]); return; }
    const t = setTimeout(() => {
      // Preguardados por módulo y etapa: { "3-pre": 8, "3-test": 2 }
      api.borradores({ nombre: n, sede: s })
        .then((lista) => setBorradores(Object.fromEntries(
          lista.map((b) => [`${b.evaluacion_id}-${b.tipo}`, Object.keys(b.respuestas || {}).length]))))
        .catch(() => setBorradores({}));
      api.enviadas({ nombre: n, sede: s })
        .then(setEnviadas)
        .catch(() => setEnviadas([]));
    }, 500);
    return () => clearTimeout(t);
  }, [nombre, sede]);

  function iniciar(id) {
    if (!nombre.trim() || !sede.trim() || faltaApellido || !capacitador.trim() || !fechaIso) {
      setTocado(true);
      if (!fechaIso) setFechaMal(true);
      setError(faltaApellido
        ? 'Ingrese sus nombres y apellidos completos antes de iniciar una evaluación.'
        : 'Complete nombres y apellidos, sede, capacitador y fecha antes de iniciar una evaluación.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    asesorStore.set({ nombre: nombre.trim(), sede: sede.trim(), capacitador: capacitador.trim(), fecha: fechaIso });
    navigate(`/evaluacion/${id}`);
  }

  const total = evaluaciones.length || 16;
  const avanceDe = (id) => TIPOS.map((t) => borradores[`${id}-${t}`] || 0);
  const enProgreso = evaluaciones.filter((ev) => !enviadas.includes(ev.id) && avanceDe(ev.id).some((n) => n > 0)).length;

  return (
    <>
      <section className="hero">
        <div className="hero-texto">
          <span className="hero-etiqueta">Programa de capacitación</span>
          <h1>Evaluaciones de capacitación</h1>
          <p>
            Cada evaluación corresponde a un material de capacitación y tiene 8 preguntas de selección
            múltiple con una sola respuesta correcta. Cada módulo tiene tres etapas con las mismas preguntas:
            <b> pre</b>, <b>test</b> y <b>post</b>. Al terminar el post se envían todas las respuestas.
            Su avance se guarda automáticamente: puede salir y continuar después con los mismos nombres,
            apellidos y sede.
          </p>
        </div>
        <div className="hero-datos">
          <div><b>{total}</b><span>Evaluaciones</span></div>
        </div>
      </section>

      <section className="tarjeta datos">
        <div className="datos-cabecera">
          <h2><User size={20} /> Datos del asesor</h2>
          {enviadas.length > 0 && (
            <span className="avance-general">
              <CheckCircle2 size={16} /> {enviadas.length} de {total} enviadas
            </span>
          )}
        </div>
        <div className="campos">
          <label>
            <span><User size={15} /> Nombres y apellidos del asesor</span>
            <input
              value={nombre}
              onChange={(e) => { setNombre(e.target.value); setError(''); }}
              onBlur={() => setTocado(true)}
              placeholder="Ej: Juan Carlos Pérez Gómez"
              className={tocado && faltaApellido ? 'invalido' : ''}
              aria-invalid={tocado && faltaApellido}
            />
            {tocado && faltaApellido && <small className="campo-error">Escriba sus dos nombres y sus apellidos (ej: Juan Carlos Pérez Gómez).</small>}
          </label>
          <label>
            <span><Building2 size={15} /> Sede</span>
            <input value={sede} onChange={(e) => { setSede(e.target.value); setError(''); }} placeholder="Ciudad o sede" />
          </label>
          <label>
            <span><GraduationCap size={15} /> Nombre del capacitador</span>
            <input
              value={capacitador}
              onChange={(e) => { setCapacitador(e.target.value); setError(''); }}
              placeholder="Quien dictó la capacitación"
              className={tocado && !capacitador.trim() ? 'invalido' : ''}
            />
            {tocado && !capacitador.trim() && <small className="campo-error">Escriba el nombre del capacitador.</small>}
          </label>
          <div className="campo">
            <span className="campo-etiqueta"><CalendarDays size={15} /> Fecha</span>
            <div className="campo-fecha">
              <input
                value={fechaTexto}
                onFocus={(e) => e.target.select()}
                onChange={(e) => escribirFecha(e.target.value)}
                onBlur={(e) => escribirFecha(e.target.value, true)}
                onKeyDown={(e) => { if (e.key === 'Enter') escribirFecha(e.currentTarget.value, true); }}
                placeholder="dd/mm/aaaa"
                className={fechaMal ? 'invalido' : ''}
                aria-label="Fecha"
              />
              <button type="button" className="btn-calendario" onClick={abrirCalendario} title="Escoger en el calendario" aria-label="Escoger fecha en el calendario">
                <CalendarDays size={18} />
              </button>
              <input
                ref={selectorFecha}
                type="date"
                className="selector-fecha-oculto"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => elegirEnCalendario(e.target.value)}
              />
            </div>
            {fechaMal && <small className="campo-error">Fecha no válida. Escríbala como 10/04/2026.</small>}
          </div>
        </div>
        {enProgreso > 0 && (
          <p className="aviso"><History size={18} /> Tiene {enProgreso} evaluación(es) en progreso. Puede continuar donde las dejó.</p>
        )}
        {error && <p className="alerta"><AlertCircle size={18} /> {error}</p>}
      </section>

      <div className="seccion-cabecera">
        <h2 className="titulo-seccion">Seleccione una evaluación</h2>
        <span className="seccion-meta">{total} disponibles · pre, test y post</span>
      </div>

      {cargando ? (
        <p className="cargando"><Loader2 className="girar" size={20} /> Cargando evaluaciones…</p>
      ) : (
        <div className="grid">
          {evaluaciones.map((ev) => {
            const enviada = enviadas.includes(ev.id);
            const avance = avanceDe(ev.id);
            // Etapa actual: la primera que no está completa
            const iActual = enviada ? TIPOS.length : Math.max(0, avance.findIndex((n) => n < ev.total));
            const conAvance = !enviada && avance.some((n) => n > 0);
            const estado = enviada ? 'enviada' : conAvance ? 'en-progreso' : '';
            const respondidas = avance.reduce((a, n) => a + n, 0);
            const totalModulo = ev.total * TIPOS.length;
            return (
              <article key={ev.id} className={`card-eval ${estado}`}>
                <div className="card-media">
                  <IlustracionEvaluacion id={ev.id} titulo={ev.titulo} />
                  <span className="card-badge-num">{String(ev.id).padStart(2, '0')}</span>
                  {enviada && <span className="etiqueta-estado ok"><CheckCircle2 size={13} /> Enviada</span>}
                  {conAvance && <span className="etiqueta-estado"><History size={13} /> En progreso</span>}
                </div>
                <div className="card-cuerpo">
                  <span className="card-num">Evaluación {ev.id}</span>
                  <h3>{ev.titulo}</h3>
                  <div className="etapas-mini" aria-label="Etapas">
                    {TIPOS.map((t, i) => (
                      <span key={t} className={`etapa-mini ${i < iActual ? 'hecha' : i === iActual && conAvance ? 'actual' : ''}`}>
                        {i < iActual && <CheckCircle2 size={13} />} {NOMBRE_TIPO[t]}
                      </span>
                    ))}
                  </div>
                  {conAvance && (
                    <div className="mini-progreso">
                      <div className="barra"><div style={{ width: `${(respondidas / totalModulo) * 100}%` }} /></div>
                      <span>{respondidas}/{totalModulo}</span>
                    </div>
                  )}
                  <div className="card-pie">
                    <span className="card-meta"><ListChecks size={15} /> {ev.total} preguntas × 3</span>
                    {enviada ? (
                      <span className="btn btn-enviada"><CheckCircle2 size={16} /> Enviada</span>
                    ) : (
                      <button className="btn btn-primario" onClick={() => iniciar(ev.id)}>
                        {conAvance ? <><History size={16} /> Continuar</> : <><Play size={16} /> Presentar</>}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
