import { useState } from "react";
import Modal from "../../atoms/Modal/Modal.jsx";
import Input from "../../atoms/Input/Input.jsx";
import Select from "../../atoms/Select/Select.jsx";
import Button from "../../atoms/Button/Button.jsx";
import { useForm } from "../../../hooks/useForm.js";
import { useNotify } from "../../../context/NotificationContext.jsx";
import { createTask } from "../../../services/task.service.js";
import { PRIORITY, TASK_TYPE } from "../../../utils/constants.js";
import { dateKey } from "../../../utils/formatters.js";
import "./TaskFormModal.scss";

export default function TaskFormModal({ subjects, initial = {}, onClose, onCreated }) {
  const notify = useNotify();
  const { values, onChange } = useForm({
    title: "",
    description: "",
    subject: initial.subject || subjects[0]?._id || "",
    priority: "medium",
    type: "estudio",
    dueDate: dateKey(initial.dueDate) || "",
    estimatedMin: "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!values.title.trim()) next.title = "El título es obligatorio.";
    if (!values.subject) next.subject = "Elegí una materia.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const data = await createTask({
        title: values.title.trim(),
        description: values.description,
        subject: values.subject,
        priority: values.priority,
        type: values.type,
        dueDate: values.dueDate ? `${values.dueDate}T12:00:00` : null,
        ...(values.estimatedMin !== "" ? { estimatedMin: Number(values.estimatedMin) } : {}),
      });
      notify.success("Tarea creada");
      onCreated(data);
      onClose();
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo crear la tarea");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title="Nueva tarea" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Input label="Título" name="title" value={values.title} onChange={onChange} error={errors.title} />
        <Select label="Materia" name="subject" value={values.subject} onChange={onChange} error={errors.subject}>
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
        <div className="form-row">
          <Input label="Vencimiento" name="dueDate" type="date" value={values.dueDate} onChange={onChange} />
          <Input label="Tiempo estimado (min)" name="estimatedMin" type="number" min="0" step="5" value={values.estimatedMin} onChange={onChange} />
        </div>
        <div className="field">
          <label htmlFor="task-description">Descripción</label>
          <textarea id="task-description" name="description" value={values.description} onChange={onChange} />
        </div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Crear tarea"}</Button>
        </div>
      </form>
    </Modal>
  );
}
