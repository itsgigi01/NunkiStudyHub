import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Spinner from "../../components/atoms/Spinner/Spinner.jsx";
import Button from "../../components/atoms/Button/Button.jsx";
import Badge from "../../components/atoms/Badge/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { listSubjects, peekSubjects } from "../../services/subject.service.js";
import { listTasks, peekTasks } from "../../services/task.service.js";
import { getStats, peekStats } from "../../services/pomodoro.service.js";
import { dateKey, formatDate, formatMinutes } from "../../utils/formatters.js";
import { POMODORO_DEFAULTS, PRIORITY, subjectPill } from "../../utils/constants.js";
import "./Home.scss";

const peekHome = () => {
  const subjects = peekSubjects();
  const tasks = peekTasks();
  const stats = peekStats({ range: "7d" });
  return subjects && tasks && stats ? { subjects, tasks, stats } : null;
};

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(peekHome);
  const [error, setError] = useState("");
  const loadedOnce = useRef(!!data);

  useEffect(() => {
    let alive = true;
    Promise.all([listSubjects(), listTasks(), getStats({ range: "7d" })])
      .then(([subjects, tasks, stats]) => {
        if (!alive) return;
        loadedOnce.current = true;
        setData({ subjects, tasks, stats });
        setError("");
      })
      .catch((err) => {
        if (alive && !loadedOnce.current) setError(err.response?.data?.message || "No se pudo cargar el inicio");
      });
    return () => { alive = false; };
  }, []);

  if (error) return <div className="home-state"><p className="error-text">{error}</p></div>;
  if (!data) return <div className="home-state"><Spinner label="Cargando inicio…" /></div>;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekEnd = new Date(today);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const todayKey = dateKey(today);
  const todayLabel = today
    .toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })
    .replace(",", "")
    .replace(/^./, (letter) => letter.toUpperCase());
  const upcoming = data.tasks
    .filter((t) => t.dueDate && t.status !== "done" && new Date(t.dueDate) >= today && new Date(t.dueDate) < weekEnd)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 6);
  const cycle = data.stats.today.sessions % POMODORO_DEFAULTS.longBreakEvery;

  return (
    <div className="home-page">
      <header className="page-header home-header">
        <span className="home-date">{todayLabel}</span>
        <h1>¡Hola! Bienvenido, {user.name}.</h1>
      </header>

      <div className="home-grid">
        <section className="home-section home-week">
          <div className="home-section-header">
            <h2>Para esta semana</h2>
            <Link to="/tasks" className="home-link">Ver todas</Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="empty home-empty">No hay tareas próximas esta semana.</div>
          ) : (
            <div className="task-list">
              {upcoming.map((t) => {
                const pill = subjectPill(t.subject?.color);
                const isToday = dateKey(t.dueDate) === todayKey;
                return (
                  <div className="task-row" key={t._id}>
                    <span
                      className="task-dot"
                      style={{ backgroundColor: t.subject?.color || "var(--on-surface-variant)" }}
                      aria-hidden="true"
                    />
                    <div className="task-info">
                      <p className="task-title">{t.title}</p>
                      <span className="task-subject" style={{ background: pill.bg, color: pill.text }}>
                        {t.subject?.name || "Sin materia"}
                      </span>
                    </div>
                    <div className="task-aside">
                      <Badge tone={t.priority}>{PRIORITY[t.priority]?.label || t.priority}</Badge>
                      <span className={`task-date${isToday ? " is-today" : ""}`}>
                        {isToday ? "Hoy · " : ""}{formatDate(t.dueDate)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="home-section home-focus">
          <div className="home-section-header"><h2>Enfoque de hoy</h2></div>
          <div className="focus-card">
            <div className="focus-stats">
              <div className="focus-stat">
                <span className="focus-label">Pomodoros</span>
                <strong className="focus-value">{data.stats.today.sessions}</strong>
              </div>
              <div className="focus-stat">
                <span className="focus-label">Minutos enfocados</span>
                <strong className="focus-value">{formatMinutes(data.stats.today.minutes)}</strong>
              </div>
            </div>
            <p className="focus-note">Racha actual: {data.stats.streak ?? 0} días.</p>
            <footer className="focus-footer">
              <span className="focus-cycle">Ciclo: {cycle} / {POMODORO_DEFAULTS.longBreakEvery}</span>
              <Button onClick={() => navigate("/pomodoro")}>
                <span className="material-symbols-outlined" aria-hidden="true">play_arrow</span>
                Iniciar sesión
              </Button>
            </footer>
          </div>
        </section>
      </div>

      <section className="home-section home-subjects">
        <div className="home-section-header">
          <h2>Tus materias</h2>
          <Link to="/subjects" className="home-link">Administrar materias</Link>
        </div>
        {data.subjects.length === 0 ? (
          <div className="empty home-empty">Todavía no creaste materias.</div>
        ) : (
          <div className="subject-grid">
            {data.subjects.map((s) => (
              <Link key={s._id} to={`/subjects/${s._id}`} className="subject-card">
                <div className="subject-card-header">
                  <span
                    className="subject-dot"
                    style={{ backgroundColor: s.color || "var(--on-surface-variant)" }}
                    aria-hidden="true"
                  />
                  <h3>{s.name}</h3>
                </div>
                <div className="subject-card-bottom">
                  <div className="subject-meta">
                    <span>{s.pendingCount} pendientes</span>
                    <span className="subject-percent">{s.progress}%</span>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${s.progress}%`, backgroundColor: s.color || "var(--on-surface-variant)" }} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
