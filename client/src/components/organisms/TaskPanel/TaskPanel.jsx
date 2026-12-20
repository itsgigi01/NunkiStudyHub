import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import Button from "../../atoms/Button/Button.jsx";
import Badge from "../../atoms/Badge/Badge.jsx";
import Input from "../../atoms/Input/Input.jsx";
import Select from "../../atoms/Select/Select.jsx";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useNotify } from "../../../context/NotificationContext.jsx";
import { useDialog } from "../../../hooks/useDialog.js";
import { useForm } from "../../../hooks/useForm.js";
import { deleteTask, updateTask, updateTaskStatus } from "../../../services/task.service.js";
import { listSubjects } from "../../../services/subject.service.js";
import { listComments, createComment, deleteComment } from "../../../services/comment.service.js";
import { STATUS, PRIORITY, TASK_TYPE } from "../../../utils/constants.js";
import { dateKey, formatDate, shortName } from "../../../utils/formatters.js";
import "./TaskPanel.scss";

const STATUS_OPTIONS = [
  ["todo", "Por hacer"],
  ["in_progress", "En progreso"],
  ["done", "Terminado"],
];

const idOf = (subject) => subject?._id || subject || "";

export default function TaskPanel({ task: initialTask, onClose, onChanged, onDeleted }) {
  const [task, setTask] = useState(initialTask);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [subjects, setSubjects] = useState([]);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editError, setEditError] = useState("");
  const { values, onChange, setValues, reset } = useForm({
    text: "",
    subtask: "",
    title: "",
    description: "",
    priority: "medium",
    type: "estudio",
    dueDate: "",
    subject: "",
  });
  const { user } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  const dialogRef = useDialog(onClose);

  useEffect(() => {
    let alive = true;
    listComments(task._id)
      .then((data) => { if (alive) setComments(data); })
      .catch(() => { if (alive) notify.error("No se pudieron cargar los comentarios"); })
      .finally(() => { if (alive) setLoadingComments(false); });
    return () => { alive = false; };
  }, [task._id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let alive = true;
    listSubjects()
      .then((data) => { if (alive) setSubjects(data); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const saveTask = async (patch) => {
    try {
      const updated = await updateTask(task._id, patch);
      const merged = { ...updated, subject: task.subject };
      setTask(merged);
      onChanged?.(merged);
      return merged;
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo actualizar la tarea");
      return null;
    }
  };

  const changeStatus = async (e) => {
    try {
      const updated = await updateTaskStatus(task._id, e.target.value);
      const merged = { ...updated, subject: task.subject };
      setTask(merged);
      onChanged?.(merged);
      notify.success("Estado actualizado");
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo actualizar el estado");
    }
  };

  const startEdit = () => {
    setValues({
      text: values.text,
      subtask: values.subtask,
      title: task.title || "",
      description: task.description || "",
      priority: task.priority || "medium",
      type: task.type || "estudio",
      dueDate: dateKey(task.dueDate) || "",
      subject: idOf(task.subject),
    });
    setEditError("");
    setEditing(true);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!values.title.trim()) { setEditError("El título es obligatorio."); return; }
    setEditError("");
    setBusy(true);
    try {
      const updated = await updateTask(task._id, {
        title: values.title.trim(),
        description: values.description,
        priority: values.priority,
        type: values.type,
        dueDate: values.dueDate ? `${values.dueDate}T12:00:00` : null,
        ...(values.subject ? { subject: values.subject } : {}),
      });
      const subject = subjects.find((s) => s._id === values.subject) || task.subject;
      const merged = { ...updated, subject };
      setTask(merged);
      onChanged?.(merged);
      setEditing(false);
      notify.success("Tarea actualizada");
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo actualizar la tarea");
    } finally {
      setBusy(false);
    }
  };

  const removeTask = async () => {
    setBusy(true);
    try {
      await deleteTask(task._id);
      notify.success("Tarea eliminada");
      onDeleted?.(task._id);
      onClose();
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo eliminar la tarea");
      setConfirmDelete(false);
      setBusy(false);
    }
  };

  const toggleSubtask = async (subtask) => {
    const subtasks = task.subtasks.map((s) => s._id === subtask._id ? { title: s.title, done: !s.done } : { title: s.title, done: s.done });
    await saveTask({ subtasks });
  };

  const addSubtask = async (e) => {
    e.preventDefault();
    const title = values.subtask.trim();
    if (!title) return;
    const subtasks = [...(task.subtasks || []).map((s) => ({ title: s.title, done: s.done })), { title, done: false }];
    const updated = await saveTask({ subtasks });
    if (updated) reset();
  };

  const submitComment = async (e) => {
    e.preventDefault();
    const text = values.text.trim();
    if (!text) return;
    try {
      await createComment(task._id, text);
      setComments(await listComments(task._id));
      setValues((v) => ({ ...v, text: "" }));
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo publicar el comentario");
    }
  };

  const removeComment = async (id) => {
    try {
      await deleteComment(id);
      setComments((prev) => prev.filter((c) => c._id !== id));
      notify.success("Comentario eliminado");
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo eliminar el comentario");
    }
  };

  const goToPomodoro = () => {
    navigate("/pomodoro", { state: { taskId: task._id } });
    onClose();
  };

  const subtasks = task.subtasks || [];

  return createPortal(
    <div className="task-panel-backdrop" onClick={onClose}>
      <aside ref={dialogRef} className="task-panel" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} aria-label="Detalle de la tarea">
        <div className="panel-header">
          <div>
            <span className="panel-subject" style={{ color: task.subject?.color || "var(--on-surface-variant)" }}>
              <span className="panel-subject-dot" style={{ background: task.subject?.color || "var(--on-surface-variant)" }} aria-hidden="true" />
              {task.subject?.name || "Sin materia"}
            </span>
            <h2>{task.title}</h2>
            <Link className="panel-detail-link" to={`/tasks/${task._id}`} onClick={onClose}>Ver detalle completo</Link>
          </div>
          <button className="panel-close" onClick={onClose} aria-label="Cerrar panel">×</button>
        </div>

        <div className="panel-body">
          <div className="panel-tags">
            <Badge tone={task.status}>{STATUS[task.status]?.label || task.status}</Badge>
            <Badge tone={task.priority}>{PRIORITY[task.priority]?.label || task.priority}</Badge>
            <span className="muted">{TASK_TYPE[task.type] || task.type}</span>
            <span className="muted">Entrega: {formatDate(task.dueDate)}</span>
          </div>

          <div className="panel-controls">
            <label className="panel-status">
              <span>Estado</span>
              <select value={task.status} onChange={changeStatus} aria-label="Estado de la tarea">
                {STATUS_OPTIONS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <Button variant="secondary" size="sm" onClick={startEdit}>Editar</Button>
          </div>

          {editing ? (
            <section className="panel-section">
              <h3>Editar tarea</h3>
              <form className="panel-edit-form" onSubmit={saveEdit} noValidate>
                <Input label="Título" name="title" value={values.title} onChange={onChange} error={editError} />
                <Select label="Materia" name="subject" value={values.subject} onChange={onChange}>
                  <option value="">Seleccioná una materia</option>
                  {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </Select>
                <div className="form-row">
                  <Select label="Prioridad" name="priority" value={values.priority} onChange={onChange}>
                    {Object.entries(PRIORITY).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
                  </Select>
                  <Select label="Tipo" name="type" value={values.type} onChange={onChange}>
                    {Object.entries(TASK_TYPE).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
                  </Select>
                </div>
                <Input label="Vencimiento" name="dueDate" type="date" value={values.dueDate} onChange={onChange} />
                <div className="field">
                  <label htmlFor="panel-description">Descripción</label>
                  <textarea id="panel-description" name="description" value={values.description} onChange={onChange} />
                </div>
                <div className="panel-edit-actions">
                  <Button variant="secondary" onClick={() => setEditing(false)}>Cancelar</Button>
                  <Button type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</Button>
                </div>
              </form>
            </section>
          ) : (
            <section className="panel-section">
              <h3>Descripción</h3>
              <p className="muted">{task.description || "Sin descripción."}</p>
            </section>
          )}

          <section className="panel-section">
            <h3>Subtareas</h3>
            <div className="subtask-list">
              {subtasks.length === 0 && <p className="muted">Sin subtareas.</p>}
              {subtasks.map((s) => (
                <label className={`subtask ${s.done ? "is-done" : ""}`} key={s._id}>
                  <input type="checkbox" checked={!!s.done} onChange={() => toggleSubtask(s)} />
                  <span>{s.title}</span>
                </label>
              ))}
            </div>
            <form className="subtask-form" onSubmit={addSubtask}>
              <input name="subtask" value={values.subtask} onChange={onChange} placeholder="Agregar subtarea..." aria-label="Nueva subtarea" />
              <Button type="submit" variant="secondary" size="sm">Agregar</Button>
            </form>
          </section>

          <section className="panel-section">
            <div className="panel-row">
              <h3>Pomodoros</h3>
              <Button variant="secondary" size="sm" onClick={goToPomodoro}>Ir al pomodoro</Button>
            </div>
            <p className="muted">Sesiones completadas para esta tarea: <strong>{task.pomodorosDone || 0}</strong></p>
          </section>

          <section className="panel-section">
            <h3>Comentarios</h3>
            {loadingComments ? <p className="muted">Cargando comentarios…</p> : (
              <div className="comment-list">
                {comments.length === 0 && <p className="muted">Todavía no hay comentarios.</p>}
                {comments.map((c) => (
                  <div className="comment" key={c._id}>
                    <div className="comment-head">
                      <span className="comment-author">{shortName(c.author)}</span>
                      {idOf(c.author) === user?.id && (
                        <button className="comment-delete" onClick={() => removeComment(c._id)} aria-label="Eliminar comentario">Eliminar</button>
                      )}
                    </div>
                    <p className="comment-text">{c.text}</p>
                    <span className="comment-date">{formatDate(c.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
            <form className="comment-form" onSubmit={submitComment}>
              <input name="text" value={values.text} onChange={onChange} placeholder="Escribí un comentario..." aria-label="Comentario" />
              <Button type="submit" size="sm">Enviar</Button>
            </form>
          </section>

          {confirmDelete ? (
            <div className="panel-delete-confirm">
              <p>¿Eliminar esta tarea y sus comentarios?</p>
              <div className="panel-edit-actions">
                <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Cancelar</Button>
                <Button variant="danger" onClick={removeTask} disabled={busy}>Eliminar</Button>
              </div>
            </div>
          ) : (
            <div className="panel-delete-row">
              <Button variant="secondary" className="panel-delete-btn" onClick={() => setConfirmDelete(true)}>Eliminar tarea</Button>
            </div>
          )}
        </div>
      </aside>
    </div>,
    document.body,
  );
}
