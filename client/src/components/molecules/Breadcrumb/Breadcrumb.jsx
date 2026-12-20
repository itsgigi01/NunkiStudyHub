import { Link } from "react-router-dom";

// Ruta de navegación: un tramo enlazado (con flecha) y el nombre actual.
export default function Breadcrumb({ to, label, current }) {
  return (
    <nav className="breadcrumb" aria-label="Ruta de navegación">
      <Link to={to}>
        <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
        <span>{label}</span>
      </Link>
      <span className="breadcrumb-sep" aria-hidden="true">/</span>
      <span className="breadcrumb-current" aria-current="page">{current}</span>
    </nav>
  );
}
