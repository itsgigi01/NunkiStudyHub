import { Component } from "react";
import "./ErrorBoundary.scss";

// Sin esto, cualquier error al renderizar desmonta toda la app y queda la pantalla vacía.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Error de la interfaz:", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="error-boundary" role="alert">
        <h1>Algo salió mal</h1>
        <p>La pantalla tuvo un problema inesperado. Recargá la página para seguir.</p>
        <pre>{String(this.state.error?.message || this.state.error)}</pre>
        <button type="button" onClick={() => window.location.reload()}>Recargar</button>
      </div>
    );
  }
}
