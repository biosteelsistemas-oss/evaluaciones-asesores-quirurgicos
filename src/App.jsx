import { Routes, Route, Navigate, Link, useParams } from 'react-router-dom';
import Header from './components/Header.jsx';
import Inicio from './pages/Inicio.jsx';
import Evaluacion from './pages/Evaluacion.jsx';
import Admin from './pages/Admin.jsx';
import Creditos from './pages/Creditos.jsx';

export default function App() {
  return (
    <div className="app">
      <Header />
      <main className="contenedor">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/evaluacion/:id" element={<Evaluacion />} />
          <Route path="/evaluacion/:id/:etapa" element={<IrAlModulo />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/creditos" element={<Creditos />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="pie">
        <span>© {new Date().getFullYear()} BioSteel de Colombia · Evaluaciones de capacitación</span>
        <Link to="/creditos">Créditos de imágenes</Link>
      </footer>
    </div>
  );
}

// Enlaces antiguos con etapa (/evaluacion/3/pre): abren el módulo, que sigue en la etapa pendiente
function IrAlModulo() {
  const { id } = useParams();
  return <Navigate to={`/evaluacion/${id}`} replace />;
}
