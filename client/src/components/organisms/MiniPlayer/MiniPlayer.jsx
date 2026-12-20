import { useMusic } from "../../../context/MusicContext.jsx";
import "./MiniPlayer.scss";

// El iframe nunca se mueve ni se desmonta al navegar: al minimizar solo se le recorta la altura
// (sin display:none, porque algunos navegadores pausan el audio de un iframe oculto).
export default function MiniPlayer() {
  const { playlist, embed, stop, collapsed, toggleCollapsed } = useMusic();
  if (!embed) return null;

  return (
    <aside className={`mini-player ${collapsed ? "is-collapsed" : ""}`} aria-label="Reproductor de música">
      <header className="mini-player-bar">
        <span className="material-symbols-outlined" aria-hidden="true">headphones</span>
        <span className="mini-player-name">{playlist?.name || "Spotify"}</span>
        <button type="button" className="mini-player-btn" onClick={toggleCollapsed} aria-expanded={!collapsed}
          aria-label={collapsed ? "Mostrar reproductor" : "Minimizar reproductor"}>
          <span className="material-symbols-outlined" aria-hidden="true">{collapsed ? "expand_less" : "expand_more"}</span>
        </button>
        <button type="button" className="mini-player-btn" onClick={stop} aria-label="Detener y cerrar la música">
          <span className="material-symbols-outlined" aria-hidden="true">close</span>
        </button>
      </header>
      <div className="mini-player-body">
        <iframe
          title="Reproductor de Spotify"
          src={embed}
          width="100%"
          height="152"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        />
      </div>
    </aside>
  );
}
