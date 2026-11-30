import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, authStorage } from "../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authStorage.getStoredUser());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = authStorage.getToken();
    if (!token) {
      setReady(true);
      return;
    }
    // Confirm the stored token is still valid and refresh the cached user.
    api
      .get("/auth/me")
      .then((data) => {
        setUser(data);
        authStorage.setStoredUser(data);
      })
      .catch(() => {
        authStorage.setToken(null);
        authStorage.setStoredUser(null);
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.post("/auth/login", { email, password }, { auth: false });
    authStorage.setToken(data.token);
    authStorage.setStoredUser(data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.post("/auth/register", payload, { auth: false });
    authStorage.setToken(data.token);
    authStorage.setStoredUser(data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    authStorage.setToken(null);
    authStorage.setStoredUser(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((prev) => {
      const next = { ...prev, ...patch };
      authStorage.setStoredUser(next);
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, ready, isAuthenticated: !!user, login, register, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
