"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Language, User, WorkerProfile } from "@/types";
import { t as translate } from "@/lib/i18n";

interface AppContextValue {
  user: User | null;
  workerProfile: WorkerProfile | null;
  loadingAuth: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  unreadCount: number;
  refreshAuth: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [language, setLanguageState] = useState<Language>("en");
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { unreadCount?: number };
        setUnreadCount(data.unreadCount || 0);
      } else {
        setUnreadCount(0);
      }
    } catch {
      setUnreadCount(0);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          user: User | null;
          workerProfile: WorkerProfile | null;
        };
        setUser(data.user);
        setWorkerProfile(data.workerProfile);
        if (data.user?.preferred_language) {
          setLanguageState(data.user.preferred_language);
        }
        if (data.user) {
          await refreshNotifications();
        } else {
          setUnreadCount(0);
        }
      }
    } catch {
      setUser(null);
      setWorkerProfile(null);
    } finally {
      setLoadingAuth(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    const savedLang = typeof window !== "undefined" ? localStorage.getItem("kaamsetu_lang") : null;
    if (savedLang === "en" || savedLang === "hi" || savedLang === "mr") {
      setLanguageState(savedLang);
    }
    void refreshAuth();
  }, [refreshAuth]);

  const setLanguage = useCallback(
    (lang: Language) => {
      setLanguageState(lang);
      if (typeof window !== "undefined") {
        localStorage.setItem("kaamsetu_lang", lang);
      }
      if (user) {
        void fetch("/api/auth/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferred_language: lang }),
        });
      }
    },
    [user]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setWorkerProfile(null);
    setUnreadCount(0);
  }, []);

  const t = useCallback((key: string) => translate(language, key), [language]);

  return (
    <AppContext.Provider
      value={{
        user,
        workerProfile,
        loadingAuth,
        language,
        setLanguage,
        t,
        unreadCount,
        refreshAuth,
        refreshNotifications,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
