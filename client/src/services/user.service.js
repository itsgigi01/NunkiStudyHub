import api from "./api.js";
import { clearCache } from "./cache.js";

export const updateMe = (data) =>
  api.patch("/users/me", data).then((r) => {
    clearCache("me");
    clearCache("comments");
    return r.data;
  });
export const changePassword = (data) => api.patch("/users/me/password", data).then((r) => r.data);
export const listPlaylists = () => api.get("/users/me/playlists").then((r) => r.data);
export const addPlaylist = (data) => api.post("/users/me/playlists", data).then((r) => {
  clearCache("me");
  return r.data;
});
export const removePlaylist = (id) => api.delete(`/users/me/playlists/${id}`).then((r) => {
  clearCache("me");
  return r.data;
});
