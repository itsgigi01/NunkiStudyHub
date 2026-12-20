import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Modal from "../../components/atoms/Modal/Modal.jsx";
import Spinner from "../../components/atoms/Spinner/Spinner.jsx";
import TaskFormModal from "../../components/molecules/TaskFormModal/TaskFormModal.jsx";
import TaskPanel from "../../components/organisms/TaskPanel/TaskPanel.jsx";
import { useNotify } from "../../context/NotificationContext.jsx";
import { listSubjects, peekSubjects } from "../../services/subject.service.js";
import { listTasks, peekTasks } from "../../services/task.service.js";
import { subjectPill } from "../../utils/constants.js";
import { dateKey, formatDate } from "../../utils/formatters.js";
import "./Calendar.scss";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const startOfWeek = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};

const addDays = (date, amount) => {
  const d = new Date(date);
  d.setDate(d.getDate() + amount);
  return d;
};

const keyOf = (date) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const longDate = (key) =>
  new Date(`${key}T12:00:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });

function TaskPill({ task, onClick }) {
  const pill = subjectPill(task.subject?.color);
  const done = task.status === "done";
  return (
    <button
      type="button"
      className={`day-pill ${done ? "is-done" : ""}`}
      style={done ? undefined : { background: pill.bg, color: pill.text }}
      onClick={(e) => { e.stopPropagation(); onClick(task); }}
      title={task.title}
    >
      <span className="pill-title">{task.title}</span>
    </button>
  );
}

// Deben coincidir con .day-pill (20px), .day-tasks gap (3px) y .more-tasks (16px) en Calendar.scss.
const PILL_H = 20;
const PILL_GAP = 3;
const MORE_H = 16;

function DayCell({ day, index, tasks, outside, isToday, onOpenForm, onSelectTask, onOpenDay }) {
  const key = keyOf(day);
  const tasksRef = useRef(null);
  const [tasksHeight, setTasksHeight] = useState(null);

  useLayoutEffect(() => {
    const el = tasksRef.current;
    if (!el) return undefined;
    const measure = () => {
      const next = el.clientHeight;
      setTasksHeight((prev) => (prev === next ? prev : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  let shown = tasks.length;
  let hidden = 0;
  if (tasksHeight == null) {
    if (tasks.length > 3) { shown = 3; hidden = tasks.length - 3; }
  } else {
    const fullFit = Math.max(1, Math.floor((tasksHeight + PILL_GAP) / (PILL_H + PILL_GAP)));
    if (tasks.length > fullFit) {
      const withMore = Math.max(1, Math.floor((tasksHeight - MORE_H) / (PILL_H + PILL_GAP)));
      shown = Math.min(tasks.length, withMore);
      hidden = tasks.length - shown;
    }
  }

  return (
    <div
      data-day-index={index}
      className={`day-cell ${outside ? "outside" : ""} ${isToday ? "today" : ""}`}
      role="button"
      tabIndex={0}
      onClick={() => onOpenForm(key)}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        if (step) {
          e.preventDefault();
          e.currentTarget.parentElement.querySelector(`[data-day-index="${index + step}"]`)?.focus();
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpenForm(key);
        }
      }}
      aria-label={`${longDate(key)}, ${tasks.length} tareas`}
    >
      <div className="day-cell-top">
        <span className={`day-number ${isToday ? "is-today" : ""}`}>{day.getDate()}</span>
        {isToday && <span className="day-today-label">Hoy</span>}
      </div>
      <div className="day-tasks" ref={tasksRef}>
        {tasks.slice(0, shown).map((task) => (
          <TaskPill key={task._id} task={task} onClick={onSelectTask} />
        ))}
        {hidden > 0 && (
          <button type="button" className="more-tasks" onClick={(e) => { e.stopPropagation(); onOpenDay(key); }}>
            +{hidden} más
          </button>
        )}
      </div>
    </div>
  );
}

const peekCalendar = () => {
  const subjects = peekSubjects();
  const tasks = peekTasks();
  return subjects && tasks ? { subjects, tasks } : null;
};

export default function Calendar() {
  const [view, setView] = useState(() =>
    (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches ? "week" : "month"));
  const [anchor, setAnchor] = useState(() => new Date());
  const [subjectFilter, setSubjectFilter] = useState("");
  const [initial] = useState(peekCalendar);
  const [subjects, setSubjects] = useState(() => initial?.subjects || []);
  const [tasks, setTasks] = useState(() => initial?.tasks || []);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [selectedTask, setSelectedTask] = useState(null);
  const [openDay, setOpenDay] = useState("");
  const [formDate, setFormDate] = useState(null);
  const notify = useNotify();
  const loadedOnce = useRef(!!initial);

  useEffect(() => {
    let alive = true;
    Promise.all([listSubjects(), listTasks()])
      .then(([subjectData, taskData]) => {
        if (!alive) return;
        setSubjects(subjectData);
        setTasks(taskData);
        setError("");
        loadedOnce.current = true;
      })
      .catch((err) => {
        const message = err.response?.data?.message || "No se pudo cargar el calendario";
        if (alive) {
          notify.error(message);
          if (!loadedOnce.current) setError(message);
        }
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [refresh, notify]);

  const visible = useMemo(
    () => subjectFilter ? tasks.filter((t) => String(t.subject?._id || t.subject) === subjectFilter) : tasks,
    [tasks, subjectFilter]
  );

  const byDate = useMemo(() => {
    const map = new Map();
    for (const task of visible) {
      const key = dateKey(task.dueDate);
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(task);
      map.set(key, list);
    }
    for (const list of map.values()) list.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    return map;
  }, [visible]);

  const withoutDate = useMemo(() => visible.filter((t) => !dateKey(t.dueDate)), [visible]);

  const days = useMemo(() => {
    if (view === "week") {
      const first = startOfWeek(anchor);
      return Array.from({ length: 7 }, (_, i) => addDays(first, i));
    }
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
    const end = addDays(startOfWeek(last), 6);
    const result = [];
    for (let day = startOfWeek(first); day <= end; day = addDays(day, 1)) result.push(new Date(day));
    return result;
  }, [view, anchor]);

  const todayKey = keyOf(new Date());
  const weekStart = startOfWeek(anchor);
  const title = view === "month"
    ? `${MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}`
    : `Semana del ${weekStart.toLocaleDateString("es-AR", { day: "numeric", month: "long" })}`;

  const shift = (delta) => setAnchor((prev) => view === "month"
    ? new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    : addDays(prev, delta * 7));

  const dayTasks = (key) => byDate.get(key) || [];

  const openForm = (key) => setFormDate(key);
  const reload = () => { setRefresh((n) => n + 1); };

  if (loading) return <Spinner label="Cargando calendario…" />;
  if (error) return <p className="error-text">{error}</p>;

  return (
    <div className="calendar-page">
      <header className="calendar-header">
        <div className="calendar-header-left">
          <h1 className="calendar-title">{title}</h1>
          <div className="month-nav">
            <button type="button" className="cal-icon-btn" onClick={() => shift(-1)} aria-label={view === "month" ? "Mes anterior" : "Semana anterior"}>
              <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
            </button>
            <button type="button" className="cal-today-btn" onClick={() => setAnchor(new Date())}>Hoy</button>
            <button type="button" className="cal-icon-btn" onClick={() => shift(1)} aria-label={view === "month" ? "Mes siguiente" : "Semana siguiente"}>
              <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
            </button>
          </div>
        </div>

        <div className="calendar-header-right">
          <select
            className="cal-subject-select"
            aria-label="Filtrar por materia"
            name="subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option value="">Todas las materias</option>
            {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>

          <div className="view-toggle" role="group" aria-label="Vista del calendario">
            <button type="button" className={view === "month" ? "active" : ""} onClick={() => setView("month")}>Mes</button>
            <button type="button" className={view === "week" ? "active" : ""} onClick={() => setView("week")}>Semana</button>
          </div>
        </div>
      </header>

      {visible.length === 0 && (
        <div className="empty">Todavía no hay tareas. Hacé clic en un día para crear una.</div>
      )}

      <div className="calendar-layout">
        <section
          className={`calendar-grid ${view === "week" ? "week-strip" : ""}`}
          style={{ "--cal-rows": Math.max(1, days.length / 7) }}
          aria-label={view === "month" ? "Calendario mensual" : "Calendario semanal"}
        >
          <div className="weekday-header">
            {WEEKDAYS.map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="days-grid">
            {days.map((day, index) => {
              const key = keyOf(day);
              return (
                <DayCell
                  key={key}
                  day={day}
                  index={index}
                  tasks={dayTasks(key)}
                  outside={view === "month" && day.getMonth() !== anchor.getMonth()}
                  isToday={key === todayKey}
                  onOpenForm={openForm}
                  onSelectTask={setSelectedTask}
                  onOpenDay={setOpenDay}
                />
              );
            })}
          </div>
        </section>

        <aside className="calendar-side" aria-label="Tareas sin fecha">
          <h2 className="calendar-side-title">Sin fecha</h2>
          {withoutDate.length === 0 ? (
            <p className="muted">Todas las tareas tienen fecha.</p>
          ) : (
            <div className="undated-list">
              {withoutDate.map((task) => (
                <button type="button" className="undated-card" key={task._id} onClick={() => setSelectedTask(task)}>
                  <span className="undated-title">{task.title}</span>
                  <span className="undated-subject">
                    <span className="pill-dot" style={{ background: task.subject?.color || "var(--on-surface-variant)" }} aria-hidden="true" />
                    {task.subject?.name || "Sin materia"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>

      <Modal open={!!openDay} title={openDay ? longDate(openDay) : ""} onClose={() => setOpenDay("")}>
        <div className="day-list">
          {dayTasks(openDay).map((task) => (
            <button className="day-list-item" key={task._id} onClick={() => { setOpenDay(""); setSelectedTask(task); }}>
              <span className="pill-dot" style={{ background: task.subject?.color || "var(--ink-muted)" }} />
              <span>{task.title}</span>
              <span className="muted">{formatDate(task.dueDate)}</span>
            </button>
          ))}
        </div>
      </Modal>

      {formDate && (
        <TaskFormModal
          subjects={subjects}
          initial={{ dueDate: formDate }}
          onClose={() => setFormDate(null)}
          onCreated={(created) => {
            setTasks((prev) => prev.some((t) => t._id === created._id) ? prev.map((t) => (t._id === created._id ? created : t)) : [...prev, created]);
            reload();
          }}
        />
      )}
      {selectedTask && (
        <TaskPanel
          key={selectedTask._id}
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onChanged={(updated) => {
            setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
            setSelectedTask(updated);
            reload();
          }}
          onDeleted={() => { setSelectedTask(null); reload(); }}
        />
      )}
    </div>
  );
}
