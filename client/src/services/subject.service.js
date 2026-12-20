import api from "./api.js";
import { cachedRequest, peekCache, clearCache } from "./cache.js";

const KEY = "subjects";

export const peekSubjects = () => peekCache(KEY);
export const listSubjects = () => cachedRequest(KEY, () => api.get("/subjects").then((r) => r.data));
export const getSubject = (id) => api.get(`/subjects/${id}`).then((r) => r.data);

const clearRelated = () => {
  clearCache(KEY);
  clearCache("tasks");
  clearCache("stats");
};

export const createSubject = (data) =>
  api.post("/subjects", data).then((r) => { clearRelated(); return r.data; });
export const updateSubject = (id, data) =>
  api.put(`/subjects/${id}`, data).then((r) => { clearRelated(); return r.data; });
export const deleteSubject = (id) =>
  api.delete(`/subjects/${id}`).then((r) => { clearRelated(); return r.data; });
