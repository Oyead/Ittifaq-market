"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { bootstrapSession, logout, type CurrentUser } from "@/lib/auth";
import { setAccessToken } from "@/lib/api";

type AuthContextValue = {
  user: CurrentUser | null;
  ready: boolean;
  setSessionUser: (user: CurrentUser | null) => void;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialUser = null,
  initialAccessToken = null,
  initialReady = false,
}: {
  children: ReactNode;
  initialUser?: CurrentUser | null;
  initialAccessToken?: string | null;
  initialReady?: boolean;
}) {
  const [user, setUser] = useState<CurrentUser | null>(initialUser);
  const [ready, setReady] = useState(initialReady);

  useEffect(() => {
    if (initialAccessToken) {
      setAccessToken(initialAccessToken);
    }
  }, [initialAccessToken]);

  useEffect(() => {
    let active = true;
    bootstrapSession()
      .then((next) => {
        if (!active) return;
        // A definitive "no session" (401) returns null; clear it.
        // Transient failures throw and are handled below.
        setUser(next);
      })
      .catch(() => {
        // Keep SSR-provided user on transient refresh failure.
        if (active && initialUser === null) setUser(null);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [initialUser]);

  const setSessionUser = useCallback((next: CurrentUser | null) => {
    setUser(next);
    setReady(true);
  }, []);

  const refreshUser = useCallback(async () => {
    const next = await bootstrapSession();
    setUser(next);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } catch {
      // The session is cleared locally even if the request fails.
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, ready, setSessionUser, refreshUser, signOut }),
    [user, ready, setSessionUser, refreshUser, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
