"use client";

import { User } from "firebase/auth";
import {
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { subscribeToAuthChanges } from "@/lib/firebase/auth";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  configError: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  configError: null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);
  const [configError, setConfigError] = useState<string | null>(
    configured
      ? null
      : "Firebase client configuration is missing. Copy .env.example to .env.local and fill in your NEXT_PUBLIC_FIREBASE_* values."
  );

  useEffect(() => {
    if (!configured) {
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    try {
      unsubscribe = subscribeToAuthChanges((nextUser) => {
        if (!cancelled) {
          setUser(nextUser);
          setLoading(false);
        }
      });
    } catch (error) {
      queueMicrotask(() => {
        if (!cancelled) {
          setConfigError(
            error instanceof Error
              ? error.message
              : "Failed to initialize Firebase."
          );
          setLoading(false);
        }
      });
    }

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [configured]);

  return (
    <AuthContext.Provider value={{ user, loading, configError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
