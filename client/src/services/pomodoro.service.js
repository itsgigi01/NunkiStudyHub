import api from "./api.js";
import { cachedRequest, cacheKey, peekCache, clearCache } from "./cache.js";

const statsKey = (params = {}) => cacheKey("stats", params);

export const peekStats = (params = {}) => peekCache(statsKey(params));
export const getStats = (params = {}) =>
  cachedRequest(statsKey(params), () => api.get("/pomodoros/stats", { params }).then((r) => r.data));
export const createSession = (data) =>
  api.post("/pomodoros", data).then((r) => { clearCache("stats"); clearCache("tasks"); return r.data; });
