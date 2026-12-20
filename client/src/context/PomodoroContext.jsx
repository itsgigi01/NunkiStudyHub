import { createContext, useContext, useMemo, useState } from "react";
import { usePomodoro } from "../hooks/usePomodoro.js";
import { createSession } from "../services/pomodoro.service.js";
import { POMODORO_DEFAULTS } from "../utils/constants.js";
import { useAuth } from "./AuthContext.jsx";
import { useNotify } from "./NotificationContext.jsx";

const PomodoroContext = createContext(null);

// El temporizador vive acá (y no dentro de la pantalla de Pomodoro) para que siga corriendo,
// y guarde la sesión al terminar, aunque el usuario navegue a otra pantalla.
export function PomodoroProvider({ children }) {
  const { user } = useAuth();
  const notify = useNotify();
  const [taskId, setTaskId] = useState("");
  const [sessionsVersion, setSessionsVersion] = useState(0);

  const focusMin = user?.settings?.pomodoro?.focusMin;
  const shortBreakMin = user?.settings?.pomodoro?.shortBreakMin;
  const longBreakMin = user?.settings?.pomodoro?.longBreakMin;
  const longBreakEvery = user?.settings?.pomodoro?.longBreakEvery;
  const settings = useMemo(() => ({
    focusMin: focusMin ?? POMODORO_DEFAULTS.focusMin,
    shortBreakMin: shortBreakMin ?? POMODORO_DEFAULTS.shortBreakMin,
    longBreakMin: longBreakMin ?? POMODORO_DEFAULTS.longBreakMin,
    longBreakEvery: longBreakEvery ?? POMODORO_DEFAULTS.longBreakEvery,
  }), [focusMin, shortBreakMin, longBreakMin, longBreakEvery]);

  const recordSession = async (session) => {
    try {
      await createSession({ ...session, completed: true, task: taskId || null });
      notify.success("Sesión de enfoque guardada.");
      setSessionsVersion((n) => n + 1); // la pantalla de Pomodoro vuelve a pedir las estadísticas
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo guardar la sesión");
    }
  };

  const timer = usePomodoro({ settings, onComplete: recordSession });

  return (
    <PomodoroContext.Provider value={{ ...timer, settings, taskId, setTaskId, sessionsVersion }}>
      {children}
    </PomodoroContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const usePomodoroTimer = () => useContext(PomodoroContext);
