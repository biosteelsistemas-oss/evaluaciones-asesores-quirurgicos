import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Send, CheckCircle2, Home, Loader2, AlertCircle, User, Building2, Check,
} from 'lucide-react';
import { api, asesorStore, borradorLocal, TIPOS, NOMBRE_TIPO } from '../api.js';
import { iconoEvaluacion } from '../iconos.js';

const DESCRIPCION = {
  pre: 'Responda con lo que sabe antes de la capacitación.',
  test: 'Responda de nuevo las mismas preguntas.',
  post: 'Última etapa: responda al terminar la capacitación y envíe sus respuestas.',
};

const vacias = () => Object.fromEntries(TIPOS.map((t) => [t, {}]));

export default function Evaluacion() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [asesor] = useState(() => asesorStore.get());
  const [ev, setEv] = useState(null);
  const [resp, setResp] = useState(vacias); // { pre: {1:'a'}, test: {...}, post: {...} }
  const [etapa, setEtapa] = useState(0); // índice en TIPOS
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const pendiente = useRef(null); // { tipo, respuestas } por guardar en el servidor
  const timer = useRef(null);

  // Cargar evaluación + preguardados de las tres etapas (servidor y copia local; gana el más reciente)
  useEffect(() => {
    if (!asesor?.nombre) { navigate('/'); return; }
    let activo = true;
    (async () => {
      try {
        const [evaluacion, remotos, enviadas] = await Promise.all([
          api.obtenerEvaluacion(id),
          api.borradores(asesor, id).catch(() => []),
          api.enviadas(asesor).catch(() => []),
        ]);
        if (!activo) return;
        setEv(evaluacion);
        if (enviadas.includes(Number(id))) { setResultado({ yaEnviada: true }); return; }

        const cargadas = vacias();
        for (const tipo of TIPOS) {
          const remoto = remotos.find((b) => b.tipo === tipo);
          const local = borradorLocal.get(asesor, id, tipo);
          const elegido = [remoto, local]
            .filter(Boolean)
            .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))[0];
          if (elegido) cargadas[tipo] = elegido.respuestas || {};
        }
        setResp(cargadas);
        // Continúa en la primera etapa que no esté completa
        const total = evaluacion.preguntas.length;
        const i = TIPOS.findIndex((t) => Object.keys(cargadas[t]).length < total);
        setEtapa(i === -1 ? TIPOS.length - 1 : i);
      } catch (e) {
        if (activo) setError(e.message);
      }
    })();
    return () => { activo = false; };
  }, [id, asesor, navigate]);

  const guardarAhora = useCallback(async () => {
    clearTimeout(timer.current);
    const p = pendiente.current;
    if (!p) return true;
    pendiente.current = null;
    try {
      await api.preguardar({ ...asesor, evaluacionId: Number(id), tipo: p.tipo, respuestas: p.respuestas });
      return true;
    } catch {
      return false; // queda la copia local en este equipo
    }
  }, [asesor, id]);

  // Guardar al cerrar o recargar la pestaña
  useEffect(() => {
    const alSalir = () => {
      const p = pendiente.current;
      if (!p) return;
      const body = JSON.stringify({ ...asesor, evaluacionId: Number(id), tipo: p.tipo, respuestas: p.respuestas });
      navigator.sendBeacon?.('/api/borradores', new Blob([body], { type: 'application/json' }));
    };
    window.addEventListener('pagehide', alSalir);
    return () => { window.removeEventListener('pagehide', alSalir); clearTimeout(timer.current); };
  }, [asesor, id]);

  const tipo = TIPOS[etapa];

  function elegir(n, letra) {
    const nuevas = { ...resp[tipo], [n]: letra };
    setResp((r) => ({ ...r, [tipo]: nuevas }));
    setError('');
    borradorLocal.set(asesor, id, tipo, nuevas);
    pendiente.current = { tipo, respuestas: nuevas };
    clearTimeout(timer.current);
    timer.current = setTimeout(guardarAhora, 700);
  }

  async function guardarYSalir() {
    await guardarAhora();
    navigate('/');
  }

  if (error && !ev) return <p className="alerta"><AlertCircle size={18} /> {error}</p>;
  if (!ev) return <p className="cargando"><Loader2 className="girar" size={20} /> Cargando…</p>;

  const Icono = iconoEvaluacion[ev.id];
  const total = ev.preguntas.length;
  const actuales = resp[tipo];
  const respondidas = Object.keys(actuales).length;
  const ultima = etapa === TIPOS.length - 1;

  async function siguiente() {
    if (respondidas < total) {
      setError(`Faltan ${total - respondidas} pregunta(s) por responder en el ${NOMBRE_TIPO[tipo].toLowerCase()}.`);
      return;
    }
    await guardarAhora();
    setError('');
    setEtapa(etapa + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function enviar() {
    if (enviando) return; // evita doble envío
    const falta = TIPOS.find((t) => Object.keys(resp[t]).length < total);
    if (falta) {
      setError(`Faltan preguntas por responder en el ${NOMBRE_TIPO[falta].toLowerCase()}.`);
      return;
    }
    clearTimeout(timer.current);
    pendiente.current = null;
    setEnviando(true);
    setError('');
    try {
      await api.enviarRespuestas({ ...asesor, evaluacionId: ev.id, etapas: resp });
      TIPOS.forEach((t) => borradorLocal.remove(asesor, ev.id, t));
      setResultado({ yaEnviada: false });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      if (/ya fue enviada/i.test(e.message)) {
        TIPOS.forEach((t) => borradorLocal.remove(asesor, ev.id, t));
        setResultado({ yaEnviada: true });
      } else {
        setError(e.message);
      }
    } finally {
      setEnviando(false);
    }
  }

  if (resultado) {
    return (
      <section className="tarjeta resultado">
        <div className="resultado-icono ok"><CheckCircle2 size={42} /></div>
        <h1>{resultado.yaEnviada ? 'Esta evaluación ya fue enviada' : '¡Respuestas enviadas!'}</h1>
        <p className="sub">
          Evaluación {ev.id}. {ev.titulo}
          <br />
          Sus respuestas del pre, el test y el post quedaron registradas. Continúe con las demás evaluaciones.
        </p>
        <div className="acciones">
          <Link to="/" className="btn btn-primario grande"><Home size={20} /> Inicio</Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="eval-barra">
        <Link to="/" className="volver" onClick={(e) => { e.preventDefault(); guardarYSalir(); }}>
          <ArrowLeft size={18} /> Volver
        </Link>
      </div>

      <section className="eval-cabecera">
        <div className="card-icono grande">{Icono && <Icono size={30} />}</div>
        <div className="eval-cabecera-texto">
          <span className="card-num">Evaluación {ev.id}</span>
          <h1>{ev.titulo}</h1>
          <p className="asesor">
            <span><User size={15} /> {asesor.nombre}</span>
            <span><Building2 size={15} /> {asesor.sede}</span>
          </p>
        </div>
      </section>

      <ol className="etapas" aria-label="Etapas de la evaluación">
        {TIPOS.map((t, i) => (
          <li key={t} className={i < etapa ? 'hecha' : i === etapa ? 'actual' : ''} aria-current={i === etapa ? 'step' : undefined}>
            <span className="etapa-num">{i < etapa ? <Check size={15} /> : i + 1}</span>
            <span className="etapa-nombre">{NOMBRE_TIPO[t]}</span>
          </li>
        ))}
      </ol>
      <p className="etapa-ayuda">
        <b>Etapa {etapa + 1} de {TIPOS.length}: {NOMBRE_TIPO[tipo]}.</b> {DESCRIPCION[tipo]}
      </p>

      <div className="progreso">
        <div className="barra"><div style={{ width: `${(respondidas / total) * 100}%` }} /></div>
        <span>{respondidas} / {total}</span>
      </div>

      <div className="preguntas" key={tipo}>
        {ev.preguntas.map((p) => (
          <fieldset key={p.n} className={`tarjeta pregunta ${actuales[p.n] ? 'respondida' : ''}`}>
            <legend><span className="num">{p.n}</span> {p.texto}</legend>
            <div className="opciones">
              {p.opciones.map((o) => (
                <label key={o.letra} className={`opcion ${actuales[p.n] === o.letra ? 'activa' : ''}`}>
                  <input
                    type="radio"
                    name={`${tipo}-p${p.n}`}
                    checked={actuales[p.n] === o.letra}
                    onChange={() => elegir(p.n, o.letra)}
                  />
                  <span className="letra">{o.letra}</span>
                  <span>{o.texto}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      {error && <p className="alerta"><AlertCircle size={18} /> {error}</p>}
      <div className="acciones fin">
        {ultima ? (
          <button className="btn btn-primario grande" onClick={enviar} disabled={enviando}>
            {enviando ? <Loader2 className="girar" size={20} /> : <Send size={20} />}
            {enviando ? 'Enviando…' : 'Enviar respuestas'}
          </button>
        ) : (
          <button className="btn btn-primario grande" onClick={siguiente}>
            Siguiente: {NOMBRE_TIPO[TIPOS[etapa + 1]]} <ArrowRight size={20} />
          </button>
        )}
      </div>
    </>
  );
}
