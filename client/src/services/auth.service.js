import api from "./api.js";
import { cachedRequest } from "./cache.js";

export const login = (data) => api.post("/auth/login", data).then((r) => r.data);
export const register = (data) => api.post("/auth/register", data).then((r) => r.data);
export const me = () => cachedRequest("me", () => api.get("/auth/me").then((r) => r.data));
