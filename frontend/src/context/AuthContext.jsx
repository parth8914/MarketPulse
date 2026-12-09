import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, clearCsrfToken, setCsrfToken } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest("/api/auth/me")
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user);
        setCsrfToken(data.csrfToken);
      })
      .catch(() => { if (active) { setUser(null); clearCsrfToken(); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const value = useMemo(() => ({
    user, loading,
    async login(credentials) {
      const { data } = await apiRequest("/api/auth/login", { method: "POST", body: JSON.stringify(credentials) });
      setUser(data.user);
    },
    async register(details) {
      return apiRequest("/api/auth/register", { method: "POST", body: JSON.stringify(details) });
    },
    async logout() {
      try { await apiRequest("/api/auth/logout", { method: "POST" }); }
      finally { setUser(null); clearCsrfToken(); }
    },
    async updateProfile(details) {
      const { data } = await apiRequest("/api/auth/profile", { method: "PATCH", body: JSON.stringify(details) });
      setUser(data.user);
    },
    async changePassword(details) {
      await apiRequest("/api/auth/password", { method: "PATCH", body: JSON.stringify(details) });
      setUser(null); clearCsrfToken();
    }
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
