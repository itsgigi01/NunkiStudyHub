import { Link } from "react-router-dom";
import Button from "../../atoms/Button/Button.jsx";
import Spinner from "../../atoms/Spinner/Spinner.jsx";

// Estados de pantalla completa: cargando, no encontrado (404) y error con reintento.
export default function StateBlock({ kind, label, title, message, backTo, backLabel, onRetry }) {
  if (kind === "loading") {
    return <div className="state-block"><Spinner label={label || "Cargando…"} /></div>;
  }
  return (
    <div className="state-block" role="alert">
      <h2>{title}</h2>
      <p>{message}</p>
      {kind === "error" && onRetry && <Button variant="secondary" onClick={onRetry}>Reintentar</Button>}
      {backTo && <Link className="btn btn-primary" to={backTo}>{backLabel}</Link>}
    </div>
  );
}
