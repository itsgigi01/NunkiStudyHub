import { useEffect, useRef, useState } from "react";
import Button from "../../components/atoms/Button/Button.jsx";
import Spinner from "../../components/atoms/Spinner/Spinner.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNotify } from "../../context/NotificationContext.jsx";
import { useForm } from "../../hooks/useForm.js";
import { me } from "../../services/auth.service.js";
import { changePassword, updateMe } from "../../services/user.service.js";
import { POMODORO_DEFAULTS } from "../../utils/constants.js";
import "./Settings.scss";

const DURATION_FIELDS = [
  ["focusMin", "Enfoque (min)"],
  ["shortBreakMin", "Descanso corto (min)"],
  ["longBreakMin", "Descanso largo (min)"],
  ["longBreakEvery", "Cada (ciclos)"],
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Settings() {
  const { user, updateUser } = useAuth();
  const notify = useNotify();
  const profile = useForm({ name: user?.name || "", email: user?.email || "" });
  const password = useForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const durations = useForm({
    focusMin: user?.settings?.pomodoro?.focusMin ?? POMODORO_DEFAULTS.focusMin,
    shortBreakMin: user?.settings?.pomodoro?.shortBreakMin ?? POMODORO_DEFAULTS.shortBreakMin,
    longBreakMin: user?.settings?.pomodoro?.longBreakMin ?? POMODORO_DEFAULTS.longBreakMin,
    longBreakEvery: user?.settings?.pomodoro?.longBreakEvery ?? POMODORO_DEFAULTS.longBreakEvery,
  });
  const setProfileValues = profile.setValues;
  const setDurationValues = durations.setValues;

  const [loading, setLoading] = useState(!user);
  const touched = useRef(false);
  const hadUser = useRef(!!user);
  const [error, setError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [durationError, setDurationError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    me()
      .then((data) => {
        if (!alive) return;
        if (!touched.current) {
          setProfileValues({ name: data.name, email: data.email });
          setDurationValues({ ...POMODORO_DEFAULTS, ...(data.settings?.pomodoro || {}) });
        }
        updateUser(data);
        setError("");
      })
      .catch((err) => {
        if (alive && !hadUser.current) setError(err.response?.data?.message || "No se pudo cargar la configuración");
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [setProfileValues, setDurationValues, updateUser]);

  const changeProfile = (e) => {
    touched.current = true;
    if (profileError) setProfileError("");
    profile.onChange(e);
  };
  const onPasswordChange = (e) => {
    if (passwordError) setPasswordError("");
    password.onChange(e);
  };
  const changeDuration = (e) => {
    touched.current = true;
    if (durationError) setDurationError("");
    durations.onChange(e);
  };

  const saveAll = async (e) => {
    e.preventDefault();
    const name = profile.values.name.trim();
    const email = profile.values.email.trim().toLowerCase();
    const pomodoro = {};
    let nextProfileError = "";
    let nextPasswordError = "";
    let nextDurationError = "";

    if (!name) nextProfileError = "El nombre es obligatorio.";
    else if (!EMAIL.test(email)) nextProfileError = "Ingresá un correo válido.";

    for (const [key] of DURATION_FIELDS) {
      const value = Number(durations.values[key]);
      if (!Number.isInteger(value) || value < 1) {
        nextDurationError = "Todas las duraciones deben ser enteros positivos.";
        break;
      }
      pomodoro[key] = value;
    }

    const { currentPassword, newPassword, confirmPassword } = password.values;
    const passwordTouched = Boolean(currentPassword || newPassword || confirmPassword);
    if (passwordTouched) {
      if (!currentPassword || !newPassword) nextPasswordError = "Completá la contraseña actual y la nueva.";
      else if (newPassword.length < 6) nextPasswordError = "La nueva contraseña debe tener al menos 6 caracteres.";
      else if (newPassword !== confirmPassword) nextPasswordError = "Las contraseñas nuevas no coinciden.";
    }

    setProfileError(nextProfileError);
    setPasswordError(nextPasswordError);
    setDurationError(nextDurationError);
    if (nextProfileError || nextPasswordError || nextDurationError) return;

    const currentPomodoro = { ...POMODORO_DEFAULTS, ...(user?.settings?.pomodoro || {}) };
    const profileChanged = name !== (user?.name || "") || email !== (user?.email || "").toLowerCase();
    const durationsChanged = DURATION_FIELDS.some(([key]) => pomodoro[key] !== Number(currentPomodoro[key]));

    if (!profileChanged && !durationsChanged && !passwordTouched) {
      notify.success("Cambios guardados");
      return;
    }

    setSaving(true);
    try {
      if (profileChanged || durationsChanged) {
        const payload = {};
        if (profileChanged) {
          payload.name = name;
          payload.email = email;
        }
        if (durationsChanged) payload.settings = { pomodoro };
        const data = await updateMe(payload);
        updateUser(data);
        if (profileChanged) notify.success("Datos actualizados");
        if (durationsChanged) notify.success("Duraciones guardadas");
      }
      if (passwordTouched) {
        try {
          // El token solo identifica al usuario, así que sigue siendo válido tras el cambio.
          await changePassword({ currentPassword, newPassword });
          password.reset({ currentPassword: "", newPassword: "", confirmPassword: "" });
          notify.success("Contraseña actualizada");
        } catch (err) {
          const message = err.response?.data?.message || "No se pudo cambiar la contraseña";
          setPasswordError(message);
          notify.error(message);
        }
      }
    } catch (err) {
      const fallback = profileChanged ? "No se pudieron guardar los datos" : "No se pudieron guardar las duraciones";
      notify.error(err.response?.data?.message || fallback);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Cargando configuración…" />;
  if (error) return <p className="error-text">{error}</p>;
  if (!user) return <div className="empty">No hay datos de cuenta disponibles.</div>;

  return (
    <div className="settings-page">
      <header className="settings-header">
        <h1>Configuración de cuenta</h1>
        <p>Administrá tus datos personales, tu contraseña y los tiempos de Pomodoro.</p>
      </header>

      <form className="settings-form" onSubmit={saveAll} noValidate>
        <section className="settings-card">
          <h2>Perfil</h2>
          <div className="settings-grid settings-grid-2">
            <label className="settings-field">
              <span>Nombre</span>
              <input
                name="name"
                type="text"
                autoComplete="name"
                value={profile.values.name}
                onChange={changeProfile}
                aria-invalid={Boolean(profileError)}
              />
            </label>
            <label className="settings-field">
              <span>Correo electrónico</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                value={profile.values.email}
                onChange={changeProfile}
                aria-invalid={Boolean(profileError)}
              />
            </label>
          </div>
          {profileError && <p className="settings-error" role="alert">{profileError}</p>}
        </section>

        <section className="settings-card">
          <h2>Cambiar contraseña</h2>
          <div className="settings-grid settings-grid-2">
            <label className="settings-field">
              <span>Contraseña actual</span>
              <input
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password.values.currentPassword}
                onChange={onPasswordChange}
                aria-invalid={Boolean(passwordError)}
              />
            </label>
            <label className="settings-field">
              <span>Nueva contraseña</span>
              <input
                name="newPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo 6 caracteres"
                value={password.values.newPassword}
                onChange={onPasswordChange}
                aria-invalid={Boolean(passwordError)}
              />
            </label>
            <label className="settings-field settings-field-wide">
              <span>Repetí la nueva contraseña</span>
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={password.values.confirmPassword}
                onChange={onPasswordChange}
                aria-invalid={Boolean(passwordError)}
              />
            </label>
          </div>
          {passwordError && <p className="settings-error" role="alert">{passwordError}</p>}
        </section>

        <section className="settings-card">
          <h2>Duraciones de Pomodoro</h2>
          <div className="settings-grid settings-grid-4">
            {DURATION_FIELDS.map(([key, label]) => (
              <label className="settings-field" key={key}>
                <span>{label}</span>
                <input
                  name={key}
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  className="settings-mono"
                  value={durations.values[key]}
                  onChange={changeDuration}
                  aria-invalid={Boolean(durationError)}
                />
              </label>
            ))}
          </div>
          {durationError && <p className="settings-error" role="alert">{durationError}</p>}
        </section>

        <div className="settings-actions">
          <Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</Button>
        </div>
      </form>
    </div>
  );
}
