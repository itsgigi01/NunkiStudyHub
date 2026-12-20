import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as authService from "../services/auth.service.js";
import { setUnauthorizedHandler } from "../services/api.js";
import { clearCache } from "../services/cache.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  });

  const logout = useCallback(() => {
    clearCache();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const updateUser = useCallback((next) => {
    setUser((prev) => {
      const merged = { ...prev, ...next };
      localStorage.setItem("user", JSON.stringify(merged));
      return merged;
    });
  }, []);

  const persistSession = (data) => {
    clearCache();
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const login = async (credentials) => persistSession(await authService.login(credentials));
  const register = async (payload) => persistSession(await authService.register(payload));

  return (
    <AuthContext.Provider value={{ token, user, isAuthed: !!token, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
