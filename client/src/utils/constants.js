// Producción sin variable: se usa /api, que Vercel reenvía al servidor (ver client/vercel.json).
export const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "/api" : "http://localhost:4000/api");

export const STATUS = {
  todo: { label: "Por hacer", color: "#8A6A5B" },
  in_progress: { label: "En progreso", color: "#8A6A2F" },
  done: { label: "Terminado", color: "#5B7F6B" },
};

export const PRIORITY = {
  low: { label: "Baja", color: "#5B7F6B" },
  medium: { label: "Media", color: "#8A6A2F" },
  high: { label: "Alta", color: "#D9573B" },
};

export const TASK_TYPE = {
  tp: "Trabajo práctico",
  parcial: "Parcial",
  lectura: "Lectura",
  estudio: "Estudio",
};

export const SUBJECT_COLORS = [
  "#D9573B", "#5B7F6B", "#C48B28", "#6B5E7A",
  "#3F7C8C", "#A05570", "#7A8B3F", "#9A6A3A",
];

const SUBJECT_PILL_TOKENS = {
  "#D9573B": ["--subject-web-bg", "--subject-web-text"],
  "#5B7F6B": ["--subject-green-bg", "--subject-green-text"],
  "#C48B28": ["--subject-ochre-bg", "--subject-ochre-text"],
  "#6B5E7A": ["--subject-violet-bg", "--subject-violet-text"],
};

// Los tríos conocidos usan tokens; cualquier otro hex se mezcla sobre el tema activo.
export const subjectPill = (color) => {
  const tokens = SUBJECT_PILL_TOKENS[String(color || "").toUpperCase()];
  if (tokens) return { bg: `var(${tokens[0]})`, text: `var(${tokens[1]})` };
  const base = color || "var(--on-surface-variant)";
  return {
    bg: `color-mix(in srgb, ${base} 12%, var(--surface))`,
    text: `color-mix(in srgb, ${base} 45%, var(--on-surface))`,
  };
};

export const POMODORO_DEFAULTS = {
  focusMin: 25,
  shortBreakMin: 5,
  longBreakMin: 15,
  longBreakEvery: 4,
};
