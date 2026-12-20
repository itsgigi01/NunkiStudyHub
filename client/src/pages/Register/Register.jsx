import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Input from "../../components/atoms/Input/Input.jsx";
import Button from "../../components/atoms/Button/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useForm } from "../../hooks/useForm.js";
import "../Login/Login.scss";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mismos campos y reglas que el modelo User: name, email y password (mínimo 6).
export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { values, onChange } = useForm({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!values.name.trim()) next.name = "Ingresá tu nombre.";
    if (!values.email.trim()) next.email = "Ingresá tu correo.";
    else if (!EMAIL.test(values.email.trim())) next.email = "Ingresá un correo válido.";
    if (!values.password) next.password = "Ingresá una contraseña.";
    else if (values.password.length < 6) next.password = "La contraseña debe tener al menos 6 caracteres.";
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      navigate("/home", { replace: true });
    } catch (err) {
      setFormError(err.response?.data?.message || "No se pudo crear la cuenta. Intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="login-brand-top">
          <span className="login-mark" aria-hidden="true" />
          <span className="login-brand-label">Cuaderno de estudio</span>
        </div>
        <div className="login-brand-center">
          <h1>Nunki</h1>
          <p>Estudiá con intención.</p>
        </div>
        <div className="login-brand-bottom">
          <span>Materias, tareas, calendario y Pomodoro en un solo lugar.</span>
        </div>
      </section>
      <section className="login-form-side">
        <form className="login-form" onSubmit={submit} noValidate>
          <header className="login-form-header">
            <h2>Creá tu cuenta</h2>
            <p className="login-hint">Completá tus datos para empezar a organizar tu cursada.</p>
          </header>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="login-fields">
            <Input variant="underline" label="Nombre" name="name" autoComplete="name" placeholder="Tu nombre" value={values.name} onChange={onChange} error={errors.name} />
            <Input variant="underline" label="Correo electrónico" name="email" type="email" autoComplete="email" placeholder="tu@correo.com" value={values.email} onChange={onChange} error={errors.email} />
            <Input variant="underline" label="Contraseña" name="password" type="password" autoComplete="new-password" placeholder="Mínimo 6 caracteres" value={values.password} onChange={onChange} error={errors.password} />
            <Button type="submit" className="full-width" disabled={loading}>
              {loading ? "Creando cuenta…" : "Crear cuenta"}
            </Button>
          </div>
          <p className="login-switch">¿Ya tenés cuenta? <Link to="/login">Ingresá</Link></p>
        </form>
      </section>
    </main>
  );
}
