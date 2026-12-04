"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { TRANSLATIONS, type AppLocale } from "@/lib/i18n/translations";
import type { PublicProfileDTO } from "@/lib/auth/session";

type ThemeMode = "dark" | "light" | "system";

interface AuthState {
  loading: boolean;
  authenticated: boolean;
  role: string;
  permissions: string[];
  emailVerified: boolean;
  profile: PublicProfileDTO | null;
  unreadNotifications: number;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

interface AppContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
  t: (typeof TRANSLATIONS)["en"] | (typeof TRANSLATIONS)["bn"];
  auth: AuthState;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [locale, setLocaleState] = useState<AppLocale>("en");
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [role, setRole] = useState("MEMBER");
  const [permissions, setPermissions] = useState<string[]>([]);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<PublicProfileDTO | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const applyTheme = useCallback((mode: ThemeMode) => {
    const root = document.documentElement;
    const resolvedDark =
      mode === "dark" ||
      (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.classList.toggle("dark", resolvedDark);
  }, []);

  useEffect(() => {
    const savedTheme = (localStorage.getItem("ab_theme") as ThemeMode) || "dark";
    const savedLocale = (localStorage.getItem("ab_locale") as AppLocale) || "en";
    setThemeState(savedTheme);
    setLocaleState(savedLocale);
    applyTheme(savedTheme);
  }, [applyTheme]);

  const setTheme = useCallback(
    (mode: ThemeMode) => {
      setThemeState(mode);
      localStorage.setItem("ab_theme", mode);
      applyTheme(mode);
    },
    [applyTheme]
  );

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    localStorage.setItem("ab_locale", next);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setAuthenticated(false);
        setProfile(null);
        return;
      }
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setRole(data.role || "MEMBER");
      setPermissions(data.permissions || []);
      setEmailVerified(Boolean(data.emailVerified));
      setProfile(data.profile || null);
      setUnreadNotifications(data.unreadNotifications || 0);
    } catch {
      setAuthenticated(false);
      setProfile(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setProfile(null);
    setRole("MEMBER");
    setPermissions([]);
    setUnreadNotifications(0);
  }, []);

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        locale,
        setLocale,
        t: TRANSLATIONS[locale],
        auth: {
          loading: authLoading,
          authenticated,
          role,
          permissions,
          emailVerified,
          profile,
          unreadNotifications,
          refreshSession,
          logout
        }
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProviders");
  return ctx;
}
