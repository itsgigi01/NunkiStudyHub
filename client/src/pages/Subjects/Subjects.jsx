import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/atoms/Button/Button.jsx";
import Modal from "../../components/atoms/Modal/Modal.jsx";
import Spinner from "../../components/atoms/Spinner/Spinner.jsx";
import SubjectForm from "../../components/molecules/SubjectForm/SubjectForm.jsx";
import { useNotify } from "../../context/NotificationContext.jsx";
import { useModal } from "../../hooks/useModal.js";
import { listSubjects, peekSubjects, createSubject } from "../../services/subject.service.js";
import { subjectPill } from "../../utils/constants.js";
import "./Subjects.scss";

export default function Subjects() {
  const [initial] = useState(peekSubjects);
  const [subjects, setSubjects] = useState(() => initial || []);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const modal = useModal();
  const notify = useNotify();
  const loadedOnce = useRef(!!initial);

  useEffect(() => {
    let alive = true;
    listSubjects()
      .then((data) => {
        if (!alive) return;
        loadedOnce.current = true;
        setSubjects(data);
        setError("");
      })
      .catch((err) => {
        if (!alive) return;
        const message = err.response?.data?.message || "No se pudieron cargar las materias";
        if (loadedOnce.current) notify.error(message);
        else setError(message);
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [refresh, notify]);

  const submit = async (payload) => {
    setSaving(true);
    try {
      await createSubject(payload);
      notify.success("Materia creada");
      modal.hide();
      setRefresh((n) => n + 1);
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo guardar la materia");
    } finally {
      setSaving(false);
    }
  };

  const subtitle = subjects.length
    ? `${subjects.find((s) => s.term)?.term || "Sin cuatrimestre"} · ${subjects.length} ${subjects.length === 1 ? "materia en curso" : "materias en curso"}`
    : "Todavía no hay materias en curso";

  return (
    <div className="subjects-page">
      <header className="subjects-header">
        <div>
          <h1>Materias</h1>
          <p className="subjects-subtitle">{subtitle}</p>
        </div>
        <Button onClick={() => modal.show()}>
          <span className="material-symbols-outlined" aria-hidden="true">add</span>
          Nueva materia
        </Button>
      </header>

      {loading && <div className="subjects-state"><Spinner label="Cargando materias…" /></div>}
      {error && (
        <div className="subjects-state" role="alert">
          <div>
            <p className="error-text">{error}</p>
            <Button variant="secondary" onClick={() => { setError(""); setLoading(true); setRefresh((n) => n + 1); }}>Reintentar</Button>
          </div>
        </div>
      )}
      {!loading && !error && subjects.length === 0 && (
        <div className="empty subjects-empty">Todavía no creaste materias. Empezá con una nueva materia.</div>
      )}

      {!loading && !error && subjects.length > 0 && (
        <section aria-label="Listado de materias" className="subjects-grid">
          {subjects.map((s) => {
            const pill = subjectPill(s.color);
            return (
              <Link to={`/subjects/${s._id}`} key={s._id} className="subject-card">
                <div className="subject-card-top">
                  <span className="subject-card-dot" style={{ backgroundColor: s.color }} aria-hidden="true" />
                  <span
                    className={`subject-card-pending ${s.pendingCount ? "has-pending" : ""}`}
                    style={s.pendingCount ? { background: pill.bg, color: pill.text } : undefined}
                  >
                    {s.pendingCount} {s.pendingCount === 1 ? "pendiente" : "pendientes"}
                  </span>
                </div>
                <h2>{s.name}</h2>
                <p className="subject-card-meta">{s.schedule || s.professor || "Sin horario cargado"}</p>
                <div className="subject-card-progress">
                  <span>Progreso</span>
                  <span className="subject-card-percent">{s.progress}%</span>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${s.progress}%`, backgroundColor: s.color }} />
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {modal.open && (
        <Modal open title="Nueva materia" onClose={modal.hide}>
          <SubjectForm onSubmit={submit} onCancel={modal.hide} saving={saving} />
        </Modal>
      )}
    </div>
  );
}
