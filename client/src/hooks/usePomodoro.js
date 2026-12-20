import { useEffect, useMemo, useRef, useState } from "react";
import { POMODORO_DEFAULTS } from "../utils/constants.js";

export const MODE_LABEL = {
  focus: "Enfoque",
  short_break: "Descanso corto",
  long_break: "Descanso largo",
};

const MODE_MINUTES = { focus: "focusMin", short_break: "shortBreakMin", long_break: "longBreakMin" };

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const beep = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 660;
    gain.gain.value = 0.08;
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
    osc.onended = () => ctx.close();
  } catch {
    // Audio can be blocked by the browser; the visual phase change still happens.
  }
};

export function usePomodoro({ settings, onComplete }) {
  const durations = useMemo(() => ({ ...POMODORO_DEFAULTS, ...(settings || {}) }), [settings]);
  const [mode, setMode] = useState("focus");
  const [remaining, setRemaining] = useState(durations.focusMin * 60);
  const [running, setRunning] = useState(false);
  const [completedFocus, setCompletedFocus] = useState(0);

  // Ahora el hook persiste entre pantallas: si se cambian las duraciones en Configuración y el
  // temporizador está detenido, el tiempo mostrado se ajusta a la nueva duración.
  const [seenDurations, setSeenDurations] = useState(durations);
  if (seenDurations !== durations) {
    setSeenDurations(durations);
    if (!running) setRemaining(durations[MODE_MINUTES[mode]] * 60);
  }

  const endAtRef = useRef(0);
  const startedAtRef = useRef(null);
  const finishedRef = useRef(false);
  const modeRef = useRef(mode);
  const cycleRef = useRef(completedFocus);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    modeRef.current = mode;
    cycleRef.current = completedFocus;
    onCompleteRef.current = onComplete;
  }, [mode, completedFocus, onComplete]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left > 0 || finishedRef.current) return;
      finishedRef.current = true;

      const finished = modeRef.current;
      const durationMin = durations[MODE_MINUTES[finished]];
      const startedAt = startedAtRef.current || new Date(Date.now() - durationMin * 60000).toISOString();
      const nextFocus = finished === "focus" ? cycleRef.current + 1 : cycleRef.current;
      const every = durations.longBreakEvery || 4;
      const nextMode = finished === "focus"
        ? (nextFocus % every === 0 ? "long_break" : "short_break")
        : "focus";

      onCompleteRef.current?.({ type: finished, durationMin, startedAt });
      beep();
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Nunki", { body: `${MODE_LABEL[finished]} terminado.` });
      }
      setCompletedFocus(nextFocus);
      setMode(nextMode);
      setRemaining(durations[MODE_MINUTES[nextMode]] * 60);
      setRunning(false);
      startedAtRef.current = null;
    }, 250);
    return () => clearInterval(timer);
  }, [running, durations]);

  useEffect(() => {
    document.title = running ? `${formatTime(remaining)} · ${MODE_LABEL[mode]} — Nunki` : "Nunki";
    return () => { document.title = "Nunki"; };
  }, [running, remaining, mode]);

  const start = () => {
    if (running) return;
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    finishedRef.current = false;
    const now = Date.now();
    if (!startedAtRef.current) startedAtRef.current = new Date(now).toISOString();
    endAtRef.current = now + remaining * 1000;
    setRunning(true);
  };

  const pause = () => {
    if (!running) return;
    setRemaining(Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000)));
    setRunning(false);
  };

  const reset = () => {
    setRunning(false);
    setRemaining(durations[MODE_MINUTES[mode]] * 60);
    startedAtRef.current = null;
    finishedRef.current = false;
  };

  const selectMode = (next) => {
    setRunning(false);
    setMode(next);
    setRemaining(durations[MODE_MINUTES[next]] * 60);
    startedAtRef.current = null;
    finishedRef.current = false;
  };

  return { mode, selectMode, remaining, running, completedFocus, start, pause, reset, formatted: formatTime(remaining) };
}
