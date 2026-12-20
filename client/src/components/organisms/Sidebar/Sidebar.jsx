import { NavLink } from "react-router-dom";
import Avatar from "../../atoms/Avatar/Avatar.jsx";
import { useAuth } from "../../../context/AuthContext.jsx";
import { shortName } from "../../../utils/formatters.js";
import "./Sidebar.scss";

const links = [
  { to: "/home", label: "Inicio", icon: "home" },
  { to: "/subjects", label: "Materias", icon: "menu_book" },
  { to: "/tasks", label: "Tareas", icon: "check_box" },
  { to: "/calendar", label: "Calendario", icon: "calendar_month" },
  { to: "/pomodoro", label: "Pomodoro", icon: "timer" },
  { to: "/settings", label: "Configuración", title: "Configuración de cuenta", icon: "settings" },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  return (
    <>
      <div className={`sidebar-overlay ${open ? "show" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          <span className="sidebar-mark" aria-hidden="true" />
          <span className="sidebar-logo-text">Nunki</span>
          <button className="sidebar-close" onClick={onClose} aria-label="Cerrar menú">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <nav className="sidebar-nav" aria-label="Navegación principal">
          {links.map((l) => {
            const name = l.title || l.label;
            return (
              <NavLink
                key={l.to}
                to={l.to}
                title={name}
                aria-label={name}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                onClick={onClose}
              >
                <span className="material-symbols-outlined" aria-hidden="true">{l.icon}</span>
                <span>{l.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <Avatar user={user} size={32} />
            <span className="sidebar-user-name">{shortName(user)}</span>
          </div>
          <button className="sidebar-logout" onClick={logout} title="Salir" aria-label="Salir">
            <span className="material-symbols-outlined" aria-hidden="true">logout</span>
            <span>Salir</span>
          </button>
        </div>
      </aside>
    </>
  );
}
