import api from "./api.js";
import { cachedRequest, peekCache, clearCache } from "./cache.js";

const keyFor = (taskId) => `comments:${taskId}`;

export const peekComments = (taskId) => peekCache(keyFor(taskId));
export const listComments = (taskId) =>
  cachedRequest(keyFor(taskId), () => api.get(`/tasks/${taskId}/comments`).then((r) => r.data));
export const createComment = (taskId, text) =>
  api.post(`/tasks/${taskId}/comments`, { text }).then((r) => { clearCache("comments"); return r.data; });
export const deleteComment = (id) =>
  api.delete(`/comments/${id}`).then((r) => { clearCache("comments"); return r.data; });
