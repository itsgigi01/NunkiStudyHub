import api from "./api.js";
import { cachedRequest, cacheKey, peekCache, clearCache } from "./cache.js";

const KEY = "tasks";
const keyFor = (filters = {}) => cacheKey(KEY, filters);

export const peekTasks = (filters = {}) => peekCache(keyFor(filters));
export const listTasks = (filters = {}) =>
  cachedRequest(keyFor(filters), () => api.get("/tasks", { params: filters }).then((r) => r.data));
export const getTask = (id) => api.get(`/tasks/${id}`).then((r) => r.data);

const clearRelated = () => {
  clearCache(KEY);
  clearCache("subjects");
  clearCache("stats");
};

export const createTask = (data) =>
  api.post("/tasks", data).then((r) => { clearRelated(); return r.data; });
export const updateTask = (id, data) =>
  api.put(`/tasks/${id}`, data).then((r) => { clearRelated(); return r.data; });
export const updateTaskStatus = (id, status) =>
  api.patch(`/tasks/${id}/status`, { status }).then((r) => { clearRelated(); return r.data; });
export const deleteTask = (id) =>
  api.delete(`/tasks/${id}`).then((r) => {
    clearRelated();
    clearCache("comments");
    return r.data;
  });
