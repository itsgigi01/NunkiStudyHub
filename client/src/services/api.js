import axios from "axios";
import { API_URL } from "../utils/constants.js";

const api = axios.create({ baseURL: API_URL });

let onUnauthorized = null;

export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Unwrap server envelope { success, data }
api.interceptors.response.use(
  (res) => {
    if (res.data && typeof res.data === "object" && "success" in res.data && "data" in res.data) {
      res.data = res.data.data;
    }
    return res;
  },
  (err) => {
    // Failed login is handled by the form, not as an expired session.
    const isLogin = String(err.config?.url || "").includes("/auth/login");
    if (err.response?.status === 401 && !isLogin) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      onUnauthorized?.();
    }
    return Promise.reject(err);
  }
);

export default api;
