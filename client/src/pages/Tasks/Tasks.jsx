import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/atoms/Button/Button.jsx";
import Spinner from "../../components/atoms/Spinner/Spinner.jsx";
import SearchBar from "../../components/molecules/SearchBar/SearchBar.jsx";
import TaskFormModal from "../../components/molecules/TaskFormModal/TaskFormModal.jsx";
import { useNotify } from "../../context/NotificationContext.jsx";
import { useModal } from "../../hooks/useModal.js";
import { listSubjects, peekSubjects } from "../../services/subject.service.js";
import { listTasks, peekTasks, updateTaskStatus } from "../../services/task.service.js";
import { subjectPill } from "../../utils/constants.js";
import { dateKey, formatDate } from "../../utils/formatters.js";
import "./Tasks.scss";

const EMPTY_FILTERS = { subject: "", status: "", due: "" };

const FOLDERS = [
  { key: "week", title: "Esta semana", empty: "No hay tareas para esta semana." },
  { key: "upcoming", title: "Próximas", empty: "No hay tareas próximas." },
  { key: "nodate", title: "Sin fecha", empty: "No hay tareas sin fecha." },
  { key: "done", title: "Terminadas", empty: "Todavía no terminaste ninguna tarea." },
];
const DEFAULT_OPEN = { week: true, upcoming: true, nodate: false, done: false };

// Fin de la semana en curso (domingo) como clave AAAA-MM-DD local.
const weekEndKey = () => {
  const now = new Date();
  const end = new Date(now);
  end.setDate(now.getDate() + 6 - ((now.getDay() + 6) % 7));
  return dateKey(end);
};

const horizonOf = (task, weekEnd) => {
  if (task.status === "done") return "done";
  const key = dateKey(task.dueDate);
  if (!key) return "nodate";
  return key <= weekEnd ? "week" : "upcoming";
};

const matchesDue = (task, due, todayKey, weekEnd) => {
  if (!due) return true;
  const key = dateKey(task.dueDate);
  if (due === "none") return !key;
  if (!key) return false;
  if (due === "today") return key === todayKey;
  if (due === "week") return key <= weekEnd;
  return key > weekEnd; // upcoming
};

const STATUS_OPTIONS = [["todo", "Por hacer"], ["in_progress", "En progreso"], ["done", "Terminado"]];

const peekTasksPage = () => {
  const cachedSubjects = peekSubjects();
  const cachedTasks = peekTasks();
  return cachedSubjects && cachedTasks ? { subjects: cachedSubjects, tasks: cachedTasks } : null;
};

export default function Tasks() {
  const [initial] = useState(peekTasksPage);
  const [subjects, setSubjects] = useState(() => initial?.subjects || []);
  const [tasks, setTasks] = useState(() => initial?.tasks || []);
  const [loading, setLoading] = useState(!initial);
  const loadedOnce = useRef(!!initial);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(DEFAULT_OPEN);
  const [refresh, setRefresh] = useState(0);
  const taskModal = useModal();
  const notify = useNotify();

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let alive = true;
    const params = {};
    if (filters.subject) params.subject = filters.subject;
    if (filters.status) params.status = filters.status;
    if (query.trim()) params.q = query.trim();

    Promise.all([listSubjects(), listTasks(params)])
      .then(([subjectData, taskData]) => { if (alive) { loadedOnce.current = true; setSubjects(subjectData); setTasks(taskData); setError(""); } })
      .catch((err) => {
        if (!alive) return;
        const message = err.response?.data?.message || "No se pudieron cargar las tareas";
        if (loadedOnce.current) notify.error(message);
        else setError(message);
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [filters.subject, filters.status, query, refresh, notify]);

  const grouped = useMemo(() => {
    const todayKey = dateKey(new Date());
    const weekEnd = weekEndKey();
    const groups = { week: [], upcoming: [], nodate: [], done: [] };
    tasks
      .filter((t) => matchesDue(t, filters.due, todayKey, weekEnd))
      .forEach((t) => groups[horizonOf(t, weekEnd)].push(t));
    return { groups, todayKey };
  }, [tasks, filters.due]);

  const toggleFolder = (key) => setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  const setFilter = (name, value) => setFilters((prev) => ({ ...prev, [name]: value }));
  const reload = () => setRefresh((n) => n + 1);

  // toggleTaskDone y selector rápido comparten la misma actualización de estado.
  const changeStatus = async (task, status) => {
    try {
      const updated = await updateTaskStatus(task._id, status);
      setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, ...updated, subject: t.subject } : t)));
      notify.success("Estado actualizado");
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo actualizar el estado");
    }
  };

  const total = Object.values(grouped.groups).reduce((n, list) => n + list.length, 0);

  return (
    <div className="tasks-page">
      <header className="page-header">
        <h1>Tareas</h1>
        <Button onClick={() => taskModal.show()}>
          <span className="material-symbols-outlined" aria-hidden="true">add</span>
          Nueva tarea
        </Button>
      </header>

      <section className="task-filters" aria-label="Filtros de tareas">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar tarea..." />
        <select className="quick-select" aria-label="Filtrar por materia" value={filters.subject} onChange={(e) => setFilter("subject", e.target.value)}>
          <option value="">Materia: Todas</option>
          {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <select className="quick-select" aria-label="Filtrar por estado" value={filters.status} onChange={(e) => setFilter("status", e.target.value)}>
          <option value="">Estado: Todos</option>
          {STATUS_OPTIONS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select className="quick-select" aria-label="Filtrar por fecha de entrega" value={filters.due} onChange={(e) => setFilter("due", e.target.value)}>
          <option value="">Entrega: Todas</option>
          <option value="today">Hoy</option>
          <option value="week">Esta semana</option>
          <option value="upcoming">Próximas</option>
          <option value="none">Sin fecha</option>
        </select>
      </section>

      {loading && <div className="tasks-state"><Spinner label="Cargando tareas…" /></div>}
      {error && (
        <div className="tasks-state" role="alert">
          <div>
            <p className="error-text">{error}</p>
            <Button variant="secondary" onClick={() => { setError(""); setLoading(true); reload(); }}>Reintentar</Button>
          </div>
        </div>
      )}

      {!loading && !error && (
        <section className="task-folders" aria-label="Carpetas de tareas">
          {total === 0 && <div className="empty">No hay tareas con estos filtros.</div>}
          {FOLDERS.map(({ key, title, empty }) => {
            const list = grouped.groups[key];
            const isOpen = open[key];
            return (
              <div className="task-folder" key={key}>
                <button
                  type="button"
                  className={`task-folder-head ${isOpen ? "is-open" : ""}`}
                  onClick={() => toggleFolder(key)}
                  aria-expanded={isOpen}
                  aria-controls={`folder-${key}`}
                >
                  <span className="task-folder-title">
                    <span className={`material-symbols-outlined folder-icon ${key === "week" ? "is-accent" : ""}`} aria-hidden="true">
                      {isOpen ? "folder_open" : "folder"}
                    </span>
                    <span>{title}</span>
                  </span>
                  <span className="task-folder-info">
                    <span className={`pill ${key === "week" ? "pill-in_progress" : ""}`}>
                      {list.length} {list.length === 1 ? "tarea" : "tareas"}
                    </span>
                    <span className="material-symbols-outlined" aria-hidden="true">{isOpen ? "expand_less" : "expand_more"}</span>
                  </span>
                </button>

                {isOpen && (
                  <div id={`folder-${key}`} className="task-folder-body">
                    {list.length === 0 && <p className="task-folder-empty">{empty}</p>}
                    {list.map((t) => {
                      const done = t.status === "done";
                      const pill = subjectPill(t.subject?.color);
                      const dueKey = dateKey(t.dueDate);
                      const urgent = !done && dueKey && dueKey <= grouped.todayKey;
                      return (
                        <div className={`folder-row ${t.status === "in_progress" ? "is-active" : ""}`} key={t._id}>
                          <div className="folder-row-main">
                            <input
                              type="checkbox"
                              checked={done}
                              onChange={(e) => changeStatus(t, e.target.checked ? "done" : "todo")}
                              aria-label={`Marcar "${t.title}" como terminada`}
                            />
                            <Link to={`/tasks/${t._id}`} className={`folder-row-title ${done ? "is-done-text" : ""}`}>{t.title}</Link>
                          </div>
                          <div className="folder-row-side">
                            <span className="pill pill-subject" style={{ background: pill.bg, color: pill.text }}>
                              {t.subject?.name || "Sin materia"}
                            </span>
                            <span className={`mono-sm ${urgent ? "is-accent" : ""}`}>{formatDate(t.dueDate)}</span>
                            <select
                              className="quick-select"
                              value={t.status}
                              onChange={(e) => changeStatus(t, e.target.value)}
                              aria-label={`Estado de "${t.title}"`}
                            >
                              {STATUS_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {taskModal.open && <TaskFormModal subjects={subjects} onClose={taskModal.hide} onCreated={reload} />}
    </div>
  );
}
