import { useEffect, useState } from "react";
import { Outlet, useLocation, matchPath } from "react-router-dom";
import Navbar from "../Navbar/Navbar.jsx";
import Sidebar from "../Sidebar/Sidebar.jsx";
import "./Layout.scss";

const TITLES = [
  ["/home", "Inicio"],
  ["/subjects/:id", "Materia"],
  ["/subjects", "Materias"],
  ["/tasks/:id", "Tarea"],
  ["/tasks", "Tareas"],
  ["/calendar", "Calendario"],
  ["/pomodoro", "Pomodoro"],
  ["/settings", "Configuración de cuenta"],
];

const getTitle = (pathname) => {
  for (const [path, title] of TITLES) {
    if (matchPath({ path, end: true }, pathname)) return title;
  }
  return "Nunki";
};

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="app-shell">
      <Navbar title={getTitle(location.pathname)} menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} />
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="page">
        <div className="route-view" key={location.pathname}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
