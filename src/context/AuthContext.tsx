import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchCurrentUser, loginUser, logoutUser, registerUser } from "../api/authApi";
import { AUTH_EXPIRED_EVENT, tokenStore } from "../api/tokenStore";
import type { UserProfile } from "../types/booking";

interface AuthContextValue {
  isAuthenticated: boolean;
  user: UserProfile | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (email: string, fullName: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(tokenStore.access));
  const [user, setUser] = useState<UserProfile | null>(null);

  // The API client fires this when a refresh fails; drop to signed-out state
  // so ProtectedRoute redirects without a full page reload.
  useEffect(() => {
    const onExpired = () => {
      setIsAuthenticated(false);
      setUser(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetchCurrentUser()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        /* profile is cosmetic; auth failures surface through AUTH_EXPIRED_EVENT */
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const login = useCallback(async (email: string, password: string) => {
    await loginUser(email, password);
    setIsAuthenticated(true);
  }, []);

  const register = useCallback(
    async (email: string, fullName: string, password: string) => {
      await registerUser(email, fullName, password);
      await login(email, password);
    },
    [login],
  );

  const logout = useCallback(() => {
    logoutUser();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const value = useMemo(
    () => ({ isAuthenticated, user, login, logout, register }),
    [isAuthenticated, user, login, logout, register],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
