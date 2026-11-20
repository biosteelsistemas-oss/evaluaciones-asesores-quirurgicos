import { useId } from 'react';
import { fotoEvaluacion } from '../imagenes.js';

/* Ilustraciones de cada evaluación con los colores de la marca.
   Si existe una foto en src/imagenes.js, se muestra la foto en su lugar. */

const T = '#ffffff';
const IMPLANTE = '#8fd3e3';

const Hueso = (props) => <path fill="rgba(255,255,255,0.14)" stroke={T} strokeWidth="4" strokeLinejoin="round" {...props} />;
const Linea = ({ w = 6, c = IMPLANTE, ...p }) => <line stroke={c} strokeWidth={w} strokeLinecap="round" {...p} />;

/** Tornillo apuntando hacia abajo, con cabeza en (x, y). */
function Tornillo({ x, y, largo = 110, grueso = 12, rot = 0 }) {
  const h = grueso / 2;
  const roscas = [];
  for (let i = 14; i < largo - 8; i += 9) roscas.push(`M${-h - 4} ${i} L${h + 4} ${i + 5}`);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-h - 8} y={-12} width={grueso + 16} height={14} rx={5} fill={IMPLANTE} />
      <path d={`M${-h} 2 L${h} 2 L${h} ${largo - 10} L0 ${largo} L${-h} ${largo - 10} Z`} fill={IMPLANTE} />
      <path d={roscas.join(' ')} stroke="#0a2a6b" strokeWidth="2" opacity="0.45" />
    </g>
  );
}

/** Placa con agujeros (tipo: 'redondo' | 'oval' | 'combi'). */
function Placa({ x, y, ancho, alto = 22, n = 5, tipo = 'redondo', vertical = false }) {
  const agujeros = [];
  for (let i = 0; i < n; i++) {
    const p = (ancho / n) * (i + 0.5);
    const cx = vertical ? x + alto / 2 : x + p;
    const cy = vertical ? y + p : y + alto / 2;
    if (tipo === 'oval') agujeros.push(<rect key={i} x={cx - (vertical ? 5 : 9)} y={cy - (vertical ? 9 : 5)} width={vertical ? 10 : 18} height={vertical ? 18 : 10} rx={5} fill="#0a3f86" />);
    else if (tipo === 'combi') agujeros.push(<g key={i}><circle cx={cx - 4} cy={cy} r={5} fill="#0a3f86" /><rect x={cx - 4} y={cy - 5} width={12} height={10} rx={5} fill="#0a3f86" /></g>);
    else agujeros.push(<circle key={i} cx={cx} cy={cy} r={5.5} fill="#0a3f86" />);
  }
  return (
    <g>
      <rect x={x} y={y} width={vertical ? alto : ancho} height={vertical ? ancho : alto} rx={alto / 2} fill={IMPLANTE} />
      {agujeros}
    </g>
  );
}

const huesoLargo = 'M85 80 L315 80 C320 52 358 52 358 80 C374 92 374 128 358 140 C358 168 320 168 315 140 L85 140 C80 168 42 168 42 140 C26 128 26 92 42 80 C42 52 80 52 85 80 Z';
const femurProximal = 'M178 230 L182 110 C178 90 175 70 185 55 C195 45 210 50 215 60 L240 72 C250 48 292 45 296 75 C299 101 270 112 250 103 L229 98 C224 106 222 120 222 135 L220 230 Z';
const femurDistal = 'M182 -10 L180 118 C160 138 150 175 165 196 C180 211 200 201 205 191 C210 201 230 211 245 196 C260 175 250 138 228 118 L222 -10 Z';
const tibia = 'M148 24 C148 6 262 6 262 24 C262 44 236 54 226 64 L219 230 L191 230 L184 64 C174 54 148 44 148 24 Z';

const ESCENAS = {
  gamma: (
    <>
      <Hueso d={femurProximal} />
      <Linea x1="201" y1="232" x2="199" y2="60" w={12} />
      <Tornillo x={203} y={112} largo={78} grueso={12} rot={-122} />
    </>
  ),
  gammaCorto: (
    <>
      <Hueso d={femurProximal} />
      <Linea x1="201" y1="190" x2="199" y2="60" w={13} />
      <path d="M203 112 L262 80" stroke={T} strokeWidth="10" strokeLinecap="round" />
      <Linea x1="176" y1="172" x2="228" y2="172" w={6} />
    </>
  ),
  pediatrica: (
    <>
      <Hueso d={femurProximal} />
      <path d="M228 220 L230 120 L262 86" fill="none" stroke={IMPLANTE} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      {[140, 170, 200].map((y) => <Linea key={y} x1="229" y1={y} x2="186" y2={y} w={5} />)}
    </>
  ),
  dcp: (
    <>
      <Hueso d={huesoLargo} />
      <path d="M200 74 L192 110 L206 146" fill="none" stroke={T} strokeWidth="3" strokeDasharray="6 5" />
      <Placa x={95} y={64} ancho={210} n={6} tipo="oval" />
      {[112, 147, 252, 287].map((x) => <Linea key={x} x1={x} y1={86} x2={x} y2={138} w={5} />)}
    </>
  ),
  lcp: (
    <>
      <Hueso d={huesoLargo} />
      <path d="M205 74 L198 110 L210 146" fill="none" stroke={T} strokeWidth="3" strokeDasharray="6 5" />
      <Placa x={95} y={64} ancho={210} n={6} tipo="combi" />
      {[[112, -14], [147, -6], [252, 6], [287, 14]].map(([x, d]) => <Linea key={x} x1={x} y1={86} x2={x + d} y2={138} w={6} c={T} />)}
    </>
  ),
  sitio: (
    <>
      <Hueso d={huesoLargo} />
      <Placa x={110} y={64} ancho={180} n={5} />
      <g transform="translate(282 26)">
        <path d="M0 0 C-22 0 -30 26 0 52 C30 26 22 0 0 0 Z" fill={T} />
        <circle cx="0" cy="18" r="8" fill="#0a3f86" />
      </g>
    </>
  ),
  hombro: (
    <>
      <Hueso d="M70 20 L170 40 C150 80 150 140 170 180 L80 205 C110 150 110 80 70 20 Z" />
      <path d="M176 52 C160 90 160 130 176 168" fill="none" stroke={IMPLANTE} strokeWidth="8" strokeLinecap="round" />
      <Hueso d="M215 70 C255 55 300 85 292 128 C288 150 275 160 262 166 L270 232 L232 232 L230 172 C205 160 190 140 192 112 C193 90 200 78 215 70 Z" />
      <path d="M250 40 C285 22 330 40 340 70" fill="none" stroke={T} strokeWidth="3" strokeDasharray="6 6" />
      <path d="M332 58 L341 72 L326 74" fill="none" stroke={T} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  retrogrado: (
    <>
      <Hueso d={femurDistal} />
      <Linea x1="205" y1="196" x2="203" y2="-6" w={12} />
      <Linea x1="168" y1="168" x2="242" y2="168" w={6} />
      <Linea x1="170" y1="40" x2="236" y2="40" w={6} />
    </>
  ),
  femurDistal: (
    <>
      <Hueso d={femurDistal} />
      <Placa x={226} y={10} ancho={180} alto={18} n={6} vertical />
      {[40, 70, 100].map((y) => <Linea key={y} x1="232" y1={y} x2="186" y2={y} w={5} />)}
      {[150, 172].map((y) => <Linea key={y} x1="240" y1={y} x2="160" y2={y + 6} w={5} />)}
    </>
  ),
  tibia: (
    <>
      <Hueso d={tibia} />
      <Linea x1="205" y1="14" x2="205" y2="222" w={12} />
      <Linea x1="168" y1="40" x2="244" y2="40" w={6} />
      <Linea x1="182" y1="200" x2="230" y2="200" w={6} />
    </>
  ),
  humero: (
    <>
      <Hueso d="M150 52 C150 14 214 8 232 34 C246 52 236 74 222 82 L216 230 L190 230 L184 86 C164 82 150 70 150 52 Z" />
      <Linea x1="198" y1="22" x2="203" y2="224" w={11} />
      <Linea x1="160" y1="50" x2="236" y2="58" w={6} />
      <Linea x1="182" y1="196" x2="226" y2="196" w={6} />
    </>
  ),
  maxilo: (
    <>
      <Hueso d="M120 48 C120 4 280 4 280 48 L282 112 C282 166 246 200 200 200 C154 200 118 166 118 112 Z" />
      <circle cx="166" cy="82" r="17" fill="none" stroke={T} strokeWidth="4" />
      <circle cx="234" cy="82" r="17" fill="none" stroke={T} strokeWidth="4" />
      <path d="M200 96 L192 128 L208 128" fill="none" stroke={T} strokeWidth="4" strokeLinejoin="round" />
      <Placa x={146} y={146} ancho={108} alto={14} n={6} />
      <Placa x={150} y={112} ancho={22} alto={12} n={2} vertical />
      <Placa x={238} y={112} ancho={22} alto={12} n={2} vertical />
    </>
  ),
  ficha: (
    <>
      <rect x="112" y="22" width="132" height="176" rx="10" fill="rgba(255,255,255,0.14)" stroke={T} strokeWidth="4" />
      {[56, 80, 104, 128, 152].map((y, i) => <Linea key={y} x1="134" y1={y} x2={i % 2 ? 196 : 222} y2={y} w={6} c={T} />)}
      <Tornillo x={286} y={44} largo={140} grueso={14} />
    </>
  ),
  traccion: (
    <>
      <Hueso d="M40 80 L196 80 L176 140 L40 140 C24 140 24 80 40 80 Z" />
      <Hueso d="M206 80 L360 80 C376 80 376 140 360 140 L186 140 Z" />
      <Tornillo x={140} y={62} largo={120} grueso={12} rot={-62} />
    </>
  ),
  instrumental: (
    <>
      <g transform="rotate(-28 200 110)">
        <rect x="70" y="58" width="150" height="26" rx="13" fill={T} />
        <rect x="220" y="66" width="120" height="10" rx="5" fill={IMPLANTE} />
        <rect x="70" y="130" width="70" height="30" rx="8" fill={IMPLANTE} />
        <path d="M140 145 L330 145" stroke={T} strokeWidth="8" strokeLinecap="round" strokeDasharray="12 6" />
      </g>
    </>
  ),
  tornillos: (
    <>
      <Tornillo x={130} y={36} largo={150} grueso={16} />
      <Tornillo x={200} y={56} largo={120} grueso={12} />
      <Tornillo x={262} y={76} largo={92} grueso={9} />
    </>
  ),
};

const escenaPorId = {
  1: 'gamma', 2: 'gammaCorto', 3: 'pediatrica', 4: 'dcp', 5: 'hombro', 6: 'sitio', 7: 'retrogrado', 8: 'tibia',
  9: 'maxilo', 10: 'ficha', 11: 'traccion', 12: 'instrumental', 13: 'lcp', 14: 'femurDistal', 15: 'humero', 16: 'tornillos',
};

export default function IlustracionEvaluacion({ id, titulo }) {
  const gid = useId().replace(/:/g, '');
  const foto = fotoEvaluacion[id];
  if (foto) return <img className="card-media-img" src={foto} alt={titulo} loading="lazy" />;

  return (
    <svg className="card-media-svg" viewBox="0 0 400 220" role="img" aria-label={titulo} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`f${gid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b4f96" />
          <stop offset="1" stopColor="#0a2a6b" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill={`url(#f${gid})`} />
      <ellipse cx="330" cy="40" rx="190" ry="95" fill="#0a6e8a" opacity="0.4" transform="rotate(-22 330 40)" />
      {ESCENAS[escenaPorId[id]] || ESCENAS.tornillos}
    </svg>
  );
}
