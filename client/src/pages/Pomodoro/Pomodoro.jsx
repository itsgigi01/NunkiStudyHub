import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import Spinner from "../../components/atoms/Spinner/Spinner.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNotify } from "../../context/NotificationContext.jsx";
import { MODE_LABEL, usePomodoro } from "../../hooks/usePomodoro.js";
import { listTasks, peekTasks } from "../../services/task.service.js";
import { createSession, getStats, peekStats } from "../../services/pomodoro.service.js";
import { addPlaylist, removePlaylist } from "../../services/user.service.js";
import { POMODORO_DEFAULTS } from "../../utils/constants.js";
import { dateKey, formatMinutes } from "../../utils/formatters.js";
import "./Pomodoro.scss";

const SessionCharts = lazy(() => import("../../components/molecules/SessionCharts/SessionCharts.jsx"));
const SPOTIFY = /spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?playlist\/[\w-]+/i;

const toEmbed = (url) => {
  const match = url?.match(/spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?(playlist|album|track|artist|episode|show)\/([a-zA-Z0-9]+)/);
  return match ? `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0` : "";
};

const RING = { size: 256, stroke: 8, r: 112 };
const CIRC = 2 * Math.PI * RING.r;

const toStatsView = (data) => {
  if (!data) return null;
  const byDay = data.byDay || [];
  const bySubject = data.bySubject || [];
  const weekSessions = data.week?.sessions ?? byDay.reduce((s, d) => s + (d.sessions || 0), 0);
  const weekMinutes = data.week?.minutes ?? byDay.reduce((s, d) => s + (d.minutes || 0), 0);
  const streak = typeof data.streak === "number" ? data.streak : (data.streak?.current ?? 0);
  const best = typeof data.streak === "number" ? data.streak : (data.streak?.best ?? 0);
  return {
    today: data.today?.sessions ?? 0,
    todayMinutes: data.today?.minutes ?? 0,
    week: weekSessions,
    weekMinutes,
    streak,
    best,
    byDay,
    bySubject,
  };
};

export default function Pomodoro() {
  const { user, updateUser } = useAuth();
  const notify = useNotify();
  const location = useLocation();
  const [tasks, setTasks] = useState(() => (peekTasks() || []).filter((t) => t.status !== "done"));
  const [taskId, setTaskId] = useState(location.state?.taskId || "");
  const settings = useMemo(() => {
    const p = user?.settings?.pomodoro;
    return p ? { focusMin: p.focusMin, shortBreakMin: p.shortBreakMin, longBreakMin: p.longBreakMin, longBreakEvery: p.longBreakEvery } : POMODORO_DEFAULTS;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- primitive deps keep the object stable so usePomodoro's reset effect doesn't fire every render
  }, [user?.settings?.pomodoro?.focusMin, user?.settings?.pomodoro?.shortBreakMin, user?.settings?.pomodoro?.longBreakMin, user?.settings?.pomodoro?.longBreakEvery]);
  const [range, setRange] = useState("7d");
  const [weekStats, setWeekStats] = useState(() => peekStats({ range: "7d" }) || null);
  const [monthStats, setMonthStats] = useState(() => peekStats({ range: "30d" }) || null);
  const today = dateKey(new Date());
  const playlists = user?.playlists || [];
  const [playlistName, setPlaylistName] = useState("");
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [pickedPlaylist, setPickedPlaylist] = useState("");
  const activePlaylist = playlists.find((playlist) => playlist._id === pickedPlaylist) || playlists[0];
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let alive = true;
    listTasks()
      .then((data) => { if (alive) setTasks((data || []).filter((t) => t.status !== "done")); })
      .catch((err) => { if (alive) notify.error(err.response?.data?.message || "No se pudieron cargar las tareas"); });
    return () => { alive = false; };
  }, [notify]);

  useEffect(() => {
    let alive = true;
    Promise.all([getStats({ range: "7d" }), getStats({ range: "30d" })])
      .then(([week, month]) => {
        if (!alive) return;
        setWeekStats(week);
        setMonthStats(month);
      })
      .catch(() => { if (alive) notify.error("No se pudieron cargar las estadísticas") });
    return () => { alive = false; };
  }, [refresh, notify]);

  const recordSession = async (session) => {
    try {
      await createSession({ ...session, completed: true, task: taskId || null });
      notify.success("Sesión de enfoque guardada.");
      setRefresh((n) => n + 1);
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo guardar la sesión");
    }
  };

  const pomodoro = usePomodoro({ settings, onComplete: recordSession });
  const activeTask = tasks.find((task) => task._id === taskId);
  const total = (settings[{ focus: "focusMin", short_break: "shortBreakMin", long_break: "longBreakMin" }[pomodoro.mode]] || 25) * 60;

  useEffect(() => {
    document.title = `${pomodoro.formatted} - ${MODE_LABEL[pomodoro.mode]} | Nunki`;
    return () => { document.title = "Nunki"; };
  }, [pomodoro.formatted, pomodoro.mode]);

  const handleAddPlaylist = async (e) => {
    e.preventDefault();
    const name = playlistName.trim();
    const url = playlistUrl.trim();
    if (!name) return notify.error("Ingresá un nombre para la playlist");
    if (!SPOTIFY.test(url)) return notify.error("Pegá una URL válida de Spotify");
    try {
      const next = await addPlaylist({ name, spotifyUrl: url });
      updateUser({ playlists: next });
      setPickedPlaylist(next[next.length - 1]?._id || "");
      setPlaylistName("");
      setPlaylistUrl("");
      notify.success("Playlist guardada.");
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo guardar la playlist");
    }
  };

  const handleRemovePlaylist = async (id) => {
    try {
      const next = await removePlaylist(id);
      updateUser({ playlists: next });
      setPickedPlaylist((current) => (current === id ? "" : current));
    } catch (err) {
      notify.error(err.response?.data?.message || "No se pudo quitar la playlist");
    }
  };

  const weekView = toStatsView(weekStats);
  const chartView = range === "7d" ? weekView : toStatsView(monthStats);
  const embed = toEmbed(activePlaylist?.spotifyUrl);
  const cyclePos = pomodoro.completedFocus % POMODORO_DEFAULTS.longBreakEvery;
  const progress = total > 0 ? (total - pomodoro.remaining) / total : 0;
  const dashOffset = CIRC * (1 - progress);
  const subjectTotal = Math.max(1, (weekView?.bySubject || []).reduce((sum, s) => sum + s.minutes, 0));

  return (
    <div className="pomodoro-page">
      <header className="pomodoro-header">
        <h1>Pomodoro</h1>
        <p>Trabajá en bloques profundos con pausas breves.</p>
      </header>

      <div className="pomodoro-grid">
        <section className="timer-card" aria-label="Temporizador pomodoro">
          <div className="mode-tabs" role="tablist" aria-label="Modo de temporizador">
            {Object.entries(MODE_LABEL).map(([key, label]) => (
              <button
                type="button"
                role="tab"
                aria-selected={pomodoro.mode === key}
                key={key}
                className={pomodoro.mode === key ? "active" : ""}
                onClick={() => pomodoro.selectMode(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="timer-ring-wrap">
            <svg className="timer-ring" viewBox={`0 0 ${RING.size} ${RING.size}`} aria-hidden="true">
              <circle cx={RING.size / 2} cy={RING.size / 2} r={RING.r} fill="none" stroke="var(--surface-container)" strokeWidth={RING.stroke} />
              <circle
                cx={RING.size / 2}
                cy={RING.size / 2}
                r={RING.r}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={RING.stroke}
                strokeLinecap="round"
                strokeDasharray={CIRC}
                strokeDashoffset={dashOffset}
                className="timer-ring-progress"
              />
            </svg>
            <div className="timer-center">
              <p className={`timer-display ${pomodoro.running ? "is-running" : ""}`} aria-live="off">{pomodoro.formatted}</p>
              <p className="timer-session">Sesión {cyclePos + 1} de {POMODORO_DEFAULTS.longBreakEvery}</p>
            </div>
          </div>
          <p className="sr-only" aria-live="polite">{`Quedan ${pomodoro.formatted} de ${MODE_LABEL[pomodoro.mode].toLowerCase()}`}</p>

          <div className="cycle-dots" aria-label={`Ciclo: ${cyclePos} de ${POMODORO_DEFAULTS.longBreakEvery} completados`}>
            {Array.from({ length: POMODORO_DEFAULTS.longBreakEvery }, (_, i) => (
              <span key={i} className={i < cyclePos ? "filled" : i === cyclePos ? "current" : ""} />
            ))}
          </div>

          <div className="timer-actions">
            <button type="button" className="btn-primary-pomo" onClick={() => (pomodoro.running ? pomodoro.pause() : pomodoro.start())}>
              <span className="material-symbols-outlined" aria-hidden="true">{pomodoro.running ? "pause" : "play_arrow"}</span>
              {pomodoro.running ? "Pausar" : "Iniciar"}
            </button>
            <button type="button" className="btn-outline-pomo" onClick={pomodoro.reset}>
              <span className="material-symbols-outlined" aria-hidden="true">refresh</span>
              Reiniciar
            </button>
          </div>

          <div className="task-focus">
            <label className="field" htmlFor="pomo-task">
              <span className="field-label">Tarea en foco</span>
              <select id="pomo-task" className="pomo-select" value={taskId} onChange={(e) => setTaskId(e.target.value)}>
                <option value="">Sin tarea asignada</option>
                {tasks.map((task) => (
                  <option key={task._id} value={task._id}>{task.title}{task.subject?.name ? ` · ${task.subject.name}` : ""}</option>
                ))}
              </select>
            </label>
            <p className="muted task-focus-meta">
              {activeTask ? `Vinculada a: ${activeTask.title}` : "Podés iniciar igual y registrar solo el tiempo."}
            </p>
          </div>
        </section>

        <aside className="music-card">
          <div className="music-header">
            <div className="music-title-wrap">
              <span className="material-symbols-outlined music-icon" aria-hidden="true">music_note</span>
              <h2>Música para estudiar</h2>
            </div>
            <span className="spotify-pill">Spotify</span>
          </div>

          <form className="playlist-add" onSubmit={handleAddPlaylist}>
            <label className="sr-only" htmlFor="playlist-name">Nombre de la playlist</label>
            <input id="playlist-name" className="pomo-input" value={playlistName} onChange={(e) => setPlaylistName(e.target.value)} placeholder="Nombre" />
            <label className="sr-only" htmlFor="playlist-url">URL de playlist de Spotify</label>
            <input id="playlist-url" className="pomo-input" value={playlistUrl} onChange={(e) => setPlaylistUrl(e.target.value)} placeholder="Link de Spotify" />
            <button type="submit" className="btn-outline-pomo btn-small">Cargar</button>
          </form>

          <div className="player-area">
            {embed ? (
              <iframe
                title="Reproductor de Spotify"
                src={embed}
                width="100%"
                height="152"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            ) : (
              <div className="player-empty">
                <span className="material-symbols-outlined" aria-hidden="true">headphones</span>
                <span>Pegá una URL de Spotify y cargala para escuchar acá.</span>
              </div>
            )}
          </div>

          <div className="saved-playlists">
            <h3>Playlists guardadas</h3>
            {playlists.length === 0 ? (
              <p className="muted">No tenés playlists guardadas.</p>
            ) : (
              <div className="playlist-list">
                {playlists.map((playlist) => (
                  <div key={playlist._id} className={`playlist-row ${activePlaylist?._id === playlist._id ? "active" : ""}`}>
                    <button type="button" className="playlist-pick" onClick={() => setPickedPlaylist(playlist._id)}>
                      <span className="playlist-name">{playlist.name || "Playlist de Spotify"}</span>
                    </button>
                    <button type="button" className="playlist-remove" aria-label={`Quitar playlist ${playlist.name || ""}`.trim()} onClick={() => handleRemovePlaylist(playlist._id)}>
                      <span className="material-symbols-outlined" aria-hidden="true">close</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <section className="stats-section" aria-label="Estadísticas de estudio">
        <header className="stats-header">
          <h2>Tus sesiones</h2>
          <p className="muted">Resumen de tu ritmo de estudio y distribución por materia.</p>
        </header>

        <div className="stat-cards">
          <article className="stat-card">
            <span className="stat-label">Pomodoros hoy</span>
            <strong className="stat-value">{weekView?.today ?? "—"}</strong>
            <span className="stat-caption stat-caption--green">
              {weekView ? `${weekView.todayMinutes} min acumulado${weekView.todayMinutes === 1 ? "" : "s"}` : "—"}
            </span>
          </article>
          <article className="stat-card">
            <span className="stat-label">Esta semana</span>
            <strong className="stat-value">{weekView?.week ?? "—"}</strong>
            <span className="stat-caption">Últimos 7 días</span>
          </article>
          <article className="stat-card">
            <span className="stat-label">Minutos de foco</span>
            <strong className="stat-value">{weekView ? `${weekView.weekMinutes} min` : "—"}</strong>
            <span className="stat-caption">{weekView ? `${formatMinutes(weekView.weekMinutes)} esta semana` : "—"}</span>
          </article>
          <article className="stat-card">
            <span className="stat-label">Racha de días</span>
            <strong className="stat-value stat-value--accent">
              {weekView ? `${weekView.streak} ${weekView.streak === 1 ? "día" : "días"}` : "—"}
            </strong>
            <span className="stat-caption">
              {weekView ? `Mejor marca: ${weekView.best} ${weekView.best === 1 ? "día" : "días"}` : "—"}
            </span>
          </article>
        </div>

        <div className="charts-row">
          <article className="chart-card">
            <header className="chart-card-header">
              <h3>Pomodoros por día</h3>
              <div className="range-toggle" aria-label="Rango">
                <button type="button" className={range === "7d" ? "active" : ""} onClick={() => setRange("7d")}>7d</button>
                <button type="button" className={range === "30d" ? "active" : ""} onClick={() => setRange("30d")}>30d</button>
              </div>
            </header>
            {chartView ? (
              <Suspense fallback={<Spinner label="Cargando gráfico." />}>
                <SessionCharts byDay={chartView.byDay} range={range} todayKey={today} />
              </Suspense>
            ) : (
              <Spinner label="Cargando estadísticas." />
            )}
          </article>

          <article className="chart-card">
            <header className="chart-card-header">
              <h3>Tiempo por materia</h3>
              <span className="chart-total">{weekView ? `${weekView.weekMinutes} min` : "—"}</span>
            </header>
            {!weekView ? (
              <Spinner label="Cargando estadísticas." />
            ) : weekView.bySubject.length === 0 ? (
              <div className="empty">Sin tiempos por materia todavía.</div>
            ) : (
              <div className="subject-bars">
                {weekView.bySubject.map((s) => (
                  <div className="subject-bar-row" key={s.subject}>
                    <div className="subject-bar-meta">
                      <span className="subject-bar-name">
                        <span className="subject-dot" style={{ background: s.color }} aria-hidden="true" />
                        {s.subject}
                      </span>
                      <span className="subject-bar-min">{s.minutes} min</span>
                    </div>
                    <div className="subject-bar-track" aria-hidden="true">
                      <div className="subject-bar-fill" style={{ width: `${(s.minutes / subjectTotal) * 100}%`, background: s.color }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}
