import { createContext, useContext, useMemo, useState } from "react";
import { useAuth } from "./AuthContext.jsx";

const MusicContext = createContext(null);

const toEmbed = (url) => {
  const match = url?.match(/spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?(playlist|album|track|artist|episode|show)\/([a-zA-Z0-9]+)/);
  return match ? `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0` : "";
};

// Guarda qué playlist está sonando. El <iframe> vive en MiniPlayer (dentro del layout), así que
// la música no se corta al cambiar de pantalla.
export function MusicProvider({ children }) {
  const { user } = useAuth();
  const [playlistId, setPlaylistId] = useState("");
  const [collapsed, setCollapsed] = useState(false);

  const playlist = useMemo(
    () => (user?.playlists || []).find((p) => p._id === playlistId) || null,
    [user?.playlists, playlistId],
  );
  const embed = toEmbed(playlist?.spotifyUrl);

  const play = (id) => { setPlaylistId(id); setCollapsed(false); };
  const stop = () => setPlaylistId("");

  return (
    <MusicContext.Provider value={{ playlist, embed, playlistId, play, stop, collapsed, toggleCollapsed: () => setCollapsed((c) => !c) }}>
      {children}
    </MusicContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useMusic = () => useContext(MusicContext);
