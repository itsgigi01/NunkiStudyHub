import { useTheme } from "../../../context/ThemeContext.jsx";
import "./Navbar.scss";

export default function Navbar({ title, menuOpen, onMenu }) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";

  return (
    <header className="navbar">
      <div className="nav-left">
        <button className="nav-toggle" onClick={onMenu} aria-label="Abrir menú" aria-expanded={menuOpen}>
          <span className="material-symbols-outlined">menu</span>
        </button>
        <h1 className="nav-title">{title}</h1>
      </div>
      <div className="nav-right">
        <button className="theme-switch" role="switch" aria-checked={isDark} onClick={toggle} aria-label="Cambiar tema">
          <span className="material-symbols-outlined">{isDark ? "light_mode" : "dark_mode"}</span>
          <span>{isDark ? "Claro" : "Oscuro"}</span>
        </button>
      </div>
    </header>
  );
}
