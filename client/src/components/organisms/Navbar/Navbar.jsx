import { Link, useLocation } from "react-router-dom";
import { usePomodoroTimer } from "../../../context/PomodoroContext.jsx";
import { useTheme } from "../../../context/ThemeContext.jsx";
import { MODE_LABEL } from "../../../hooks/usePomodoro.js";
import "./Navbar.scss";

export default function Navbar({ title, menuOpen, onMenu }) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  const { running, formatted, mode } = usePomodoroTimer();
  const { pathname } = useLocation();

  return (
    <header className="navbar">
      <div className="nav-left">
        <button className="nav-toggle" onClick={onMenu} aria-label="Abrir menú" aria-expanded={menuOpen}>
          <span className="material-symbols-outlined">menu</span>
        </button>
        <h1 className="nav-title">{title}</h1>
      </div>
      <div className="nav-right">
        {running && pathname !== "/pomodoro" && (
          <Link to="/pomodoro" className="nav-timer" aria-label={`${MODE_LABEL[mode]}: quedan ${formatted}. Ir a Pomodoro`}>
            <span className="material-symbols-outlined" aria-hidden="true">timer</span>
            <span className="nav-timer-time">{formatted}</span>
            <span className="nav-timer-mode">{MODE_LABEL[mode]}</span>
          </Link>
        )}
        <button className="theme-switch" role="switch" aria-checked={isDark} onClick={toggle} aria-label="Cambiar tema">
          <span className="material-symbols-outlined">{isDark ? "light_mode" : "dark_mode"}</span>
          <span>{isDark ? "Claro" : "Oscuro"}</span>
        </button>
      </div>
    </header>
  );
}
