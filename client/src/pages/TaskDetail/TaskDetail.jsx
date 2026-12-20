import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Button from "../../components/atoms/Button/Button.jsx";
import Input from "../../components/atoms/Input/Input.jsx";
import Modal from "../../components/atoms/Modal/Modal.jsx";
import Select from "../../components/atoms/Select/Select.jsx";
import Breadcrumb from "../../components/molecules/Breadcrumb/Breadcrumb.jsx";
import StateBlock from "../../components/molecules/StateBlock/StateBlock.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNotify } from "../../context/NotificationContext.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useModal } from "../../hooks/useModal.js";
import { listSubjects, peekSubjects } from "../../services/subject.service.js";
import { getTask, peekTasks, updateTask, updateTaskStatus, deleteTask } from "../../services/task.service.js";
import { listComments, peekComments, createComment, deleteComment } from "../../services/comment.service.js";
import { PRIORITY, TASK_TYPE, subjectPill } from "../../utils/constants.js";
import { dateKey, formatDate, formatLongDate, formatMinutes, initials, isNotFound } from "../../utils/formatters.js";
import "./TaskDetail.scss";

const STATUS_OPTIONS = [["todo", "Por hacer"], ["in_progress", "En progreso"], ["done", "Terminado"]];
const idOf = (value) => value?._id || value || "";

function EditTaskModal({ task, subjects, onClose, onSaved }) {
  const notify = useNotify();
  const { values, onChange } = useForm({
    title: task.title || "",
    description: task.description || "",
    subject: idOf(task.subject),
    priority: task.priority || "medium",
    type: task.type || "estudio",
    dueDate: dateKey(task.dueDate) || "",
    estimatedMin: task.estimatedMin ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!values.title.trim()) { setError("El título es obligatorio."); return; }
    setError("");
    setSaving(true);
    try {
      const updated = await updateTask(task._id, {
        title: values.title.trim(),
        description: values.description,
        priority: values.priority,
        type: values.type,
        dueDate: values.dueDate ? `${values.dueDate}T12:00:00` : null,
        estimatedMin: values.estimatedMin === "" ? 0 : Number(values.estimatedMin),
        ...(values.subject ? { subject: values.subject } : {}),
      });
      const subject = subjects.find((s) => s._id === values.subject) || task.subject;
      notify.success("Tarea actualizada");
      onSaved({ ...updated, subject });
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo actualizar la tarea");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title="Editar tarea" onClose={onClose}>
      <form className="task-edit-form" onSubmit={submit} noValidate>
        <Input label="Título" name="title" value={values.title} onChange={onChange} error={error} />
        <Select label="Materia" name="subject" value={values.subject} onChange={onChange}>
          <option value="">Seleccioná una materia</option>
          {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </Select>
        <div className="task-edit-row">
          <Select label="Prioridad" name="priority" value={values.priority} onChange={onChange}>
            {Object.entries(PRIORITY).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
          </Select>
          <Select label="Tipo" name="type" value={values.type} onChange={onChange}>
            {Object.entries(TASK_TYPE).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
          </Select>
        </div>
        <div className="task-edit-row">
          <Input label="Fecha de entrega" name="dueDate" type="date" value={values.dueDate} onChange={onChange} />
          <Input label="Tiempo estimado (min)" name="estimatedMin" type="number" min="0" step="5" value={values.estimatedMin} onChange={onChange} />
        </div>
        <div className="field">
          <label htmlFor="edit-description">Descripción</label>
          <textarea id="edit-description" name="description" value={values.description} onChange={onChange} />
        </div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const notify = useNotify();
  const editModal = useModal();
  const deleteModal = useModal();
  // Si la tarea ya está en la lista cargada, la pantalla se arma al instante y luego se actualiza.
  const [cachedTask] = useState(() => peekTasks()?.find((t) => t._id === id) || null);
  const [task, setTask] = useState(cachedTask);
  const [subjects, setSubjects] = useState(() => peekSubjects() || []);
  const [comments, setComments] = useState(() => peekComments(id) || []);
  const [commentsReady, setCommentsReady] = useState(() => !!peekComments(id));
  const [status, setStatus] = useState(cachedTask ? "ready" : "loading"); // loading | ready | notfound | error
  const loadedOnce = useRef(!!cachedTask);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const { values, onChange, setValues } = useForm({ comment: "", subtask: "" });

  useEffect(() => {
    let alive = true;
    Promise.all([getTask(id), listComments(id), listSubjects().catch(() => [])])
      .then(([taskData, commentData, subjectData]) => {
        if (!alive) return;
        loadedOnce.current = true;
        setTask(taskData);
        setComments(commentData);
        setCommentsReady(true);
        setSubjects(subjectData);
        setStatus("ready");
      })
      .catch((err) => {
        if (!alive) return;
        if (isNotFound(err)) setStatus("notfound");
        else if (loadedOnce.current) notify.error("No se pudo actualizar la tarea");
        else setStatus("error");
      });
    return () => { alive = false; };
  }, [id, refresh, notify]);

  const merge = (updated) => setTask((prev) => ({ ...prev, ...updated, subject: updated.subject && typeof updated.subject === "object" ? updated.subject : prev.subject }));

  const changeStatus = async (next) => {
    try {
      merge(await updateTaskStatus(task._id, next));
      notify.success("Estado actualizado");
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo actualizar el estado");
    }
  };

  const toggleTaskDone = () => changeStatus(task.status === "done" ? "todo" : "done");

  const saveSubtasks = async (subtasks) => {
    try {
      merge(await updateTask(task._id, { subtasks }));
      return true;
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo actualizar la tarea");
      return false;
    }
  };

  const plain = (list) => list.map((s) => ({ _id: s._id, title: s.title, done: !!s.done }));
  const toggleSubtask = (sub) => saveSubtasks(plain(task.subtasks).map((s) => (s._id === sub._id ? { ...s, done: !s.done } : s)));
  const addSubtask = async (e) => {
    e.preventDefault();
    const title = values.subtask.trim();
    if (!title) return;
    const ok = await saveSubtasks([...plain(task.subtasks || []), { title, done: false }]);
    if (ok) setValues((v) => ({ ...v, subtask: "" }));
  };

  const addComment = async (e) => {
    e.preventDefault();
    const text = values.comment.trim();
    if (!text) return;
    try {
      await createComment(task._id, text);
      setComments(await listComments(task._id));
      setValues((v) => ({ ...v, comment: "" }));
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo publicar el comentario");
    }
  };

  const removeComment = async (commentId) => {
    try {
      await deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      notify.success("Comentario eliminado");
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo eliminar el comentario");
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteTask(task._id);
      notify.success("Tarea eliminada");
      navigate("/tasks", { replace: true });
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo eliminar la tarea");
      setBusy(false);
    }
  };

  const startPomodoro = () => navigate("/pomodoro", { state: { taskId: task._id } });

  if (status === "loading") return <StateBlock kind="loading" label="Cargando tarea…" />;
  if (status === "notfound") {
    return <StateBlock kind="notfound" title="Tarea no encontrada" message="La tarea que buscás no existe o ya no tenés acceso a ella." backTo="/tasks" backLabel="Volver a Tareas" />;
  }
  if (status === "error") {
    return (
      <StateBlock
        kind="error"
        title="No pudimos cargar la tarea"
        message="Revisá tu conexión e intentá de nuevo."
        onRetry={() => { setStatus("loading"); setRefresh((n) => n + 1); }}
        backTo="/tasks"
        backLabel="Volver a Tareas"
      />
    );
  }

  const done = task.status === "done";
  const subtasks = task.subtasks || [];
  const subtasksDone = subtasks.filter((s) => s.done).length;
  const pill = subjectPill(task.subject?.color);

  return (
    <div className="detail-page task-detail-page">
      <header className="detail-head">
        <Breadcrumb to="/tasks" label="Tareas" current={task.title} />
        <div className="detail-head-row">
          <div className="task-identity">
            {task.subject ? (
              <Link to={`/subjects/${task.subject._id}`} className="pill" style={{ background: pill.bg, color: pill.text }}>
                <span className="pill-dot" style={{ background: task.subject.color }} aria-hidden="true" />
                {task.subject.name}
              </Link>
            ) : (
              <span className="pill">Sin materia</span>
            )}
            <h1>{task.title}</h1>
          </div>
          <div className="detail-actions">
            <Button variant="secondary" onClick={toggleTaskDone}>
              <span className="material-symbols-outlined" aria-hidden="true">{done ? "undo" : "check_circle"}</span>
              {done ? "Reabrir tarea" : "Marcar terminada"}
            </Button>
            <Button variant="secondary" onClick={() => editModal.show()} aria-label="Editar tarea" title="Editar tarea">
              <span className="material-symbols-outlined" aria-hidden="true">edit</span>
            </Button>
            <Button variant="secondary" onClick={() => deleteModal.show()} aria-label="Eliminar tarea" title="Eliminar tarea">
              <span className="material-symbols-outlined" aria-hidden="true">delete</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="detail-grid">
        <div className="detail-main">
          <section aria-label="Descripción de la tarea" className="surface-card">
            <h2>Descripción</h2>
            <p className="task-description">{task.description?.trim() || "Esta tarea no tiene descripción."}</p>
          </section>

          <section aria-label="Subtareas" className="surface-card">
            <div className="surface-card-head">
              <h2>Subtareas</h2>
              {subtasks.length > 0 && <span className="mono-sm">{subtasksDone} de {subtasks.length}</span>}
            </div>
            {subtasks.length === 0 && <p className="task-muted">Todavía no hay subtareas.</p>}
            <div className="subtask-rows">
              {subtasks.map((s) => (
                <label className="subtask-row" key={s._id}>
                  <input type="checkbox" checked={!!s.done} onChange={() => toggleSubtask(s)} />
                  <span className={s.done ? "is-done-text" : ""}>{s.title}</span>
                </label>
              ))}
            </div>
            <form className="inline-form" onSubmit={addSubtask}>
              <input name="subtask" value={values.subtask} onChange={onChange} placeholder="Agregar subtarea..." aria-label="Nueva subtarea" />
              <Button type="submit" variant="secondary">Agregar</Button>
            </form>
          </section>

          <section aria-label="Comentarios" className="surface-card">
            <h2>Comentarios</h2>
            <div className="comment-rows">
              {!commentsReady && <p className="task-muted">Cargando comentarios…</p>}
              {commentsReady && comments.length === 0 && <p className="task-muted">Todavía no hay comentarios.</p>}
              {comments.map((c) => (
                <div className="comment-row" key={c._id}>
                  <span className="comment-avatar" aria-hidden="true">{initials(c.author)}</span>
                  <div className="comment-body">
                    <div className="comment-meta">
                      <span className="comment-name">{c.author?.name || "Usuario"}</span>
                      <span className="mono-sm">{formatDate(c.createdAt)}</span>
                      {idOf(c.author) === user?.id && (
                        <button type="button" className="comment-delete" onClick={() => removeComment(c._id)}>Eliminar</button>
                      )}
                    </div>
                    <p>{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <form className="inline-form has-divider" onSubmit={addComment}>
              <input name="comment" value={values.comment} onChange={onChange} placeholder="Escribí un comentario..." aria-label="Comentario" />
              <Button type="submit" variant="secondary" aria-label="Enviar comentario">
                <span className="material-symbols-outlined" aria-hidden="true">send</span>
                Enviar
              </Button>
            </form>
          </section>
        </div>

        <aside className="detail-aside">
          <section aria-label="Detalles de la tarea" className="surface-card is-low">
            <h2>Detalles</h2>
            <dl className="info-list is-stacked">
              <div className="info-block">
                <dt>Estado</dt>
                <dd>
                  <select className="quick-select is-block" aria-label="Estado de la tarea" value={task.status} onChange={(e) => changeStatus(e.target.value)}>
                    {STATUS_OPTIONS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </dd>
              </div>
              <div className="info-row"><dt>Fecha de entrega</dt><dd className="mono-sm">{formatLongDate(task.dueDate)}</dd></div>
              <div className="info-row">
                <dt>Prioridad</dt>
                <dd><span className={`pill pill-${task.priority}`}>{PRIORITY[task.priority]?.label || task.priority}</span></dd>
              </div>
              <div className="info-row">
                <dt>Tiempo estimado</dt>
                <dd className="mono-sm">{task.estimatedMin ? formatMinutes(task.estimatedMin) : "Sin estimar"}</dd>
              </div>
              <div className="info-row"><dt>Tipo</dt><dd>{TASK_TYPE[task.type] || task.type}</dd></div>
              <div className="info-row"><dt>Pomodoros hechos</dt><dd className="mono-sm">{task.pomodorosDone || 0}</dd></div>
            </dl>
            <Button className="full-width" onClick={startPomodoro}>
              <span className="material-symbols-outlined" aria-hidden="true">timer</span>
              Iniciar pomodoro
            </Button>
          </section>
        </aside>
      </div>

      {editModal.open && (
        <EditTaskModal
          task={task}
          subjects={subjects}
          onClose={editModal.hide}
          onSaved={(updated) => { merge(updated); editModal.hide(); }}
        />
      )}
      {deleteModal.open && (
        <Modal open title="Eliminar tarea" onClose={deleteModal.hide}>
          <div className="confirm-delete">
            <p>¿Eliminar <strong>{task.title}</strong> y sus comentarios? Esta acción no se puede deshacer.</p>
            <div className="modal-actions">
              <Button variant="secondary" onClick={deleteModal.hide}>Cancelar</Button>
              <Button variant="danger" onClick={remove} disabled={busy}>Eliminar</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
