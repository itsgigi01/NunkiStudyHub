import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Button from "../../components/atoms/Button/Button.jsx";
import Modal from "../../components/atoms/Modal/Modal.jsx";
import Breadcrumb from "../../components/molecules/Breadcrumb/Breadcrumb.jsx";
import StateBlock from "../../components/molecules/StateBlock/StateBlock.jsx";
import SubjectForm from "../../components/molecules/SubjectForm/SubjectForm.jsx";
import TaskFormModal from "../../components/molecules/TaskFormModal/TaskFormModal.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNotify } from "../../context/NotificationContext.jsx";
import { useModal } from "../../hooks/useModal.js";
import { getSubject, peekSubjects, updateSubject, deleteSubject } from "../../services/subject.service.js";
import { listTasks, peekTasks, updateTaskStatus } from "../../services/task.service.js";
import { STATUS, POMODORO_DEFAULTS, subjectPill } from "../../utils/constants.js";
import { dateKey, formatDate, isNotFound } from "../../utils/formatters.js";
import "./SubjectDetail.scss";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Si la lista de materias y tareas ya se cargó, el detalle se arma al instante y luego se actualiza.
const peekSubjectPage = (id) => {
  const subject = peekSubjects()?.find((s) => s._id === id);
  const allTasks = peekTasks();
  if (!subject || !allTasks) return null;
  return { subject, tasks: allTasks.filter((t) => String(t.subject?._id || t.subject) === id) };
};

export default function SubjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const notify = useNotify();
  const editModal = useModal();
  const deleteModal = useModal();
  const taskModal = useModal();
  const [initial] = useState(() => peekSubjectPage(id));
  const [subject, setSubject] = useState(() => initial?.subject || null);
  const [tasks, setTasks] = useState(() => initial?.tasks || []);
  const [status, setStatus] = useState(initial ? "ready" : "loading"); // loading | ready | notfound | error
  const loadedOnce = useRef(!!initial);
  const [saving, setSaving] = useState(false);
  const [now] = useState(() => Date.now());
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let alive = true;
    Promise.all([getSubject(id), listTasks({ subject: id })])
      .then(([subjectData, taskData]) => {
        if (!alive) return;
        loadedOnce.current = true;
        setSubject(subjectData);
        setTasks(taskData);
        setStatus("ready");
      })
      .catch((err) => {
        if (!alive) return;
        if (isNotFound(err)) setStatus("notfound");
        else if (loadedOnce.current) notify.error("No se pudo actualizar la materia");
        else setStatus("error");
      });
    return () => { alive = false; };
  }, [id, refresh, notify]);

  const reload = () => setRefresh((n) => n + 1);

  const stats = useMemo(() => {
    const focusMin = user?.settings?.pomodoro?.focusMin || POMODORO_DEFAULTS.focusMin;
    const pending = tasks.filter((t) => t.status !== "done");
    const pomodoros = tasks.reduce((sum, t) => sum + (t.pomodorosDone || 0), 0);
    const doneThisWeek = tasks.filter((t) => t.status === "done" && now - new Date(t.updatedAt).getTime() < WEEK_MS).length;
    const next = pending.filter((t) => t.dueDate).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0];
    return { pending, pomodoros, doneThisWeek, focusMin: pomodoros * focusMin, next };
  }, [tasks, user, now]);

  const changeStatus = async (task, nextStatus) => {
    try {
      const updated = await updateTaskStatus(task._id, nextStatus);
      setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, ...updated, subject: t.subject } : t)));
      notify.success("Estado actualizado");
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo actualizar el estado");
    }
  };

  const submitEdit = async (payload) => {
    setSaving(true);
    try {
      await updateSubject(id, payload);
      notify.success("Materia actualizada");
      editModal.hide();
      reload();
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo guardar la materia");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await deleteSubject(id);
      notify.success("Materia eliminada");
      navigate("/subjects", { replace: true });
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo eliminar la materia");
      setSaving(false);
    }
  };

  const studySubject = () => navigate("/pomodoro", { state: { taskId: stats.next?._id || stats.pending[0]?._id || "" } });

  if (status === "loading") return <StateBlock kind="loading" label="Cargando materia…" />;
  if (status === "notfound") {
    return (
      <StateBlock
        kind="notfound"
        title="Materia no encontrada"
        message="La materia que buscás no existe o ya no tenés acceso a ella."
        backTo="/subjects"
        backLabel="Volver a Materias"
      />
    );
  }
  if (status === "error") {
    return (
      <StateBlock
        kind="error"
        title="No pudimos cargar la materia"
        message="Revisá tu conexión e intentá de nuevo."
        onRetry={() => { setStatus("loading"); reload(); }}
        backTo="/subjects"
        backLabel="Volver a Materias"
      />
    );
  }

  const pill = subjectPill(subject.color);
  const subtitle = [subject.professor && `Cátedra ${subject.professor}`, subject.schedule].filter(Boolean).join(" · ");

  return (
    <div className="detail-page subject-detail-page">
      <header className="detail-head">
        <Breadcrumb to="/subjects" label="Materias" current={subject.name} />
        <div className="detail-head-row">
          <div className="subject-identity">
            <span className="subject-identity-dot" style={{ backgroundColor: subject.color }} aria-hidden="true" />
            <div>
              <div className="subject-identity-title">
                <h1>{subject.name}</h1>
                <span className="pill" style={{ background: pill.bg, color: pill.text }}>{subject.term || "En curso"}</span>
              </div>
              {subtitle && <p className="subject-identity-subtitle">{subtitle}</p>}
            </div>
          </div>
          <div className="detail-actions">
            <Button onClick={() => taskModal.show()}>
              <span className="material-symbols-outlined" aria-hidden="true">add</span>
              Nueva tarea
            </Button>
            <Button variant="secondary" onClick={() => editModal.show()} aria-label="Editar materia" title="Editar materia">
              <span className="material-symbols-outlined" aria-hidden="true">edit</span>
            </Button>
            <Button variant="secondary" onClick={() => deleteModal.show()} aria-label="Eliminar materia" title="Eliminar materia">
              <span className="material-symbols-outlined" aria-hidden="true">delete</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="detail-grid">
        <div className="detail-main">
          <section aria-label="Resumen de progreso" className="metric-grid">
            <div className="metric-card">
              <span className="card-aside-label">Tareas pendientes</span>
              <span className="metric-value">{stats.pending.length}</span>
              <span className="metric-note">
                {stats.doneThisWeek} {stats.doneThisWeek === 1 ? "terminada" : "terminadas"} esta semana
              </span>
            </div>
            <div className="metric-card">
              <span className="card-aside-label">Tiempo enfocado</span>
              <span className="metric-value">{stats.focusMin} min</span>
              <span className="metric-note">
                {stats.pomodoros} {stats.pomodoros === 1 ? "pomodoro acumulado" : "pomodoros acumulados"}
              </span>
            </div>
          </section>

          <section aria-label="Tareas de la materia" className="surface-card is-flush">
            <header className="surface-card-head">
              <h2>Tareas de la materia</h2>
              <span className="mono-sm">{tasks.length} {tasks.length === 1 ? "tarea" : "tareas"}</span>
            </header>
            {tasks.length === 0 ? (
              <p className="subject-tasks-empty">Esta materia no tiene tareas todavía.</p>
            ) : (
              <ul className="subject-task-list">
                {tasks.map((t) => {
                  const done = t.status === "done";
                  return (
                    <li className="subject-task-row" key={t._id}>
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={(e) => changeStatus(t, e.target.checked ? "done" : "todo")}
                        aria-label={`Marcar "${t.title}" como terminada`}
                      />
                      <Link to={`/tasks/${t._id}`} className="subject-task-link">
                        <span className={`subject-task-title ${done ? "is-done-text" : ""}`}>{t.title}</span>
                        <span className="subject-task-meta">
                          <span className={`pill pill-${t.status}`}>{STATUS[t.status]?.label || t.status}</span>
                          <span className="mono-sm">{formatDate(t.dueDate)}</span>
                          <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

        </div>

        <aside className="detail-aside">
          <section aria-label="Datos de la materia" className="surface-card is-low">
            <h2>Información de cursada</h2>
            <dl className="info-list">
              <div className="info-row"><dt>Docente</dt><dd>{subject.professor || "Sin definir"}</dd></div>
              <div className="info-row"><dt>Horario</dt><dd>{subject.schedule || "Sin definir"}</dd></div>
              <div className="info-row"><dt>Aula</dt><dd>{subject.room || "Sin definir"}</dd></div>
              <div className="info-row">
                <dt>Próxima entrega</dt>
                <dd className="mono-sm is-accent">{stats.next ? formatDate(dateKey(stats.next.dueDate)) : "Sin entregas"}</dd>
              </div>
            </dl>
            <Button className="full-width" onClick={studySubject}>
              <span className="material-symbols-outlined" aria-hidden="true">timer</span>
              Estudiar esta materia
            </Button>
          </section>
        </aside>
      </div>

      {editModal.open && (
        <Modal open title="Editar materia" onClose={editModal.hide}>
          <SubjectForm initial={subject} onSubmit={submitEdit} onCancel={editModal.hide} saving={saving} />
        </Modal>
      )}
      {deleteModal.open && (
        <Modal open title="Eliminar materia" onClose={deleteModal.hide}>
          <div className="confirm-delete">
            <p>¿Eliminar la materia <strong>{subject.name}</strong>? Sus tareas también se eliminarán.</p>
            <div className="modal-actions">
              <Button variant="secondary" onClick={deleteModal.hide}>Cancelar</Button>
              <Button variant="danger" onClick={remove} disabled={saving}>Eliminar</Button>
            </div>
          </div>
        </Modal>
      )}
      {taskModal.open && (
        <TaskFormModal subjects={[subject]} initial={{ subject: subject._id }} onClose={taskModal.hide} onCreated={reload} />
      )}
    </div>
  );
}
