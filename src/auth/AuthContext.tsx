import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { api, AUTHORIZATION_EVENT, ApiError } from "../api/client";
import type { AuthSession, AuthStatus } from "../api/types";

type BootstrapState = "loading" | "authenticated" | "unauthenticated" | "disabled" | "error";

interface AuthContextValue {
  state: BootstrapState;
  status: AuthStatus | null;
  session: AuthSession | null;
  failure: 401 | 403 | null;
  retry: () => Promise<void>;
  logout: () => Promise<void>;
  clearFailure: () => void;
  can: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function cookie(name: string): string | null {
  const item = document.cookie.split(";").map((value) => value.trim()).find((value) => value.startsWith(`${name}=`));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BootstrapState>("loading");
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [failure, setFailure] = useState<401 | 403 | null>(null);

  const bootstrap = useCallback(async () => {
    setState("loading");
    setFailure(null);
    try {
      const authStatus = await api.authStatus();
      setStatus(authStatus);
      if (!authStatus.enabled) {
        setSession(null);
        setState("disabled");
        return;
      }
      try {
        setSession(await api.authSession());
        setState("authenticated");
      } catch (error) {
        setSession(null);
        setState(error instanceof ApiError && error.status === 401 ? "unauthenticated" : "error");
      }
    } catch {
      setStatus(null);
      setSession(null);
      setState("error");
    }
  }, []);

  useEffect(() => {
    const task = window.setTimeout(() => { void bootstrap(); }, 0);
    return () => window.clearTimeout(task);
  }, [bootstrap]);
  useEffect(() => {
    const handleAuthorization = (event: Event) => {
      const statusCode = (event as CustomEvent<{ status: 401 | 403 }>).detail.status;
      setFailure(statusCode);
      if (statusCode === 401) {
        setSession(null);
        setState("unauthenticated");
      }
    };
    window.addEventListener(AUTHORIZATION_EVENT, handleAuthorization);
    return () => window.removeEventListener(AUTHORIZATION_EVENT, handleAuthorization);
  }, []);

  const logout = useCallback(async () => {
    const csrfToken = cookie("orvion_csrf");
    if (csrfToken) await api.logout(csrfToken);
    setSession(null);
    setFailure(null);
    setState("unauthenticated");
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    state,
    status,
    session,
    failure,
    retry: bootstrap,
    logout,
    clearFailure: () => setFailure(null),
    can: (permission) => Boolean(
      session?.roles.includes("organization_owner")
      || session?.permissions.includes(permission)
    ),
  }), [bootstrap, failure, logout, session, state, status]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
