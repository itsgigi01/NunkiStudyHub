import { useState } from "react";
import Button from "../../atoms/Button/Button.jsx";
import Input from "../../atoms/Input/Input.jsx";
import { useForm } from "../../../hooks/useForm.js";
import { SUBJECT_COLORS } from "../../../utils/constants.js";
import "./SubjectForm.scss";

export default function SubjectForm({ initial, onSubmit, onCancel, saving }) {
  const { values, onChange, setValues } = useForm({
    name: initial?.name || "",
    color: initial?.color || SUBJECT_COLORS[0],
    professor: initial?.professor || "",
    term: initial?.term || "",
    schedule: initial?.schedule || "",
    room: initial?.room || "",
  });
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!values.name.trim()) { setError("El nombre es obligatorio."); return; }
    onSubmit({ ...values, name: values.name.trim() });
  };

  return (
    <form className="subject-form" onSubmit={submit} noValidate>
      <Input label="Nombre" name="name" value={values.name} onChange={onChange} error={error} />
      <Input label="Docente" name="professor" value={values.professor} onChange={onChange} />
      <Input label="Cuatrimestre" name="term" value={values.term} onChange={onChange} placeholder="Ej: 1er cuatrimestre" />
      <div className="subject-form-row">
        <Input label="Horario" name="schedule" value={values.schedule} onChange={onChange} placeholder="Ej: Martes y jueves · 18:00" />
        <Input label="Aula" name="room" value={values.room} onChange={onChange} placeholder="Ej: Aula 204" />
      </div>
      <div className="field">
        <label>Color</label>
        <div className="color-palette">
          {SUBJECT_COLORS.map((color) => (
            <button
              type="button"
              key={color}
              className={`color-swatch ${values.color === color ? "selected" : ""}`}
              style={{ background: color }}
              onClick={() => setValues((v) => ({ ...v, color }))}
              aria-label={`Color ${color}`}
              aria-pressed={values.color === color}
            />
          ))}
        </div>
      </div>
      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</Button>
      </div>
    </form>
  );
}
