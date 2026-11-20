import { Link, NavLink } from 'react-router-dom';
import { Home, BarChart3 } from 'lucide-react';

export default function Header() {
  return (
    <header className="encabezado">
      <div className="encabezado-in">
        <Link to="/" className="marca">
          <img src="/logo.png" alt="BioSteel de Colombia" />
          <span className="marca-sep" aria-hidden="true" />
          <div className="marca-texto">
            <strong>Evaluaciones</strong>
            <span>Asesores Quirúrgicos</span>
          </div>
        </Link>
        <nav>
          <NavLink to="/" end className="nav-btn">
            <Home size={17} /> <span>Inicio</span>
          </NavLink>
          <NavLink to="/admin" className="nav-btn">
            <BarChart3 size={17} /> <span>Resultados</span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
