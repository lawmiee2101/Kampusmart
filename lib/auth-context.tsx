// lib/auth-context.tsx
// Remembers who is logged in and shares it with every page.
// Supports Supabase Auth sessions in online mode and km:session + seed users in local offline mode.
"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { load, save } from "./storage";
import { supabase, isLocalMode } from "./supabase";
import { getUsers, getCurrentProfile, signOutUser } from "./api";
import type { User } from "./types";

type Auth = {
  user: User | null;
  ready: boolean;
  login: (email: string) => Promise<User | null>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const syncSession = useCallback(async () => {
    if (isLocalMode) {
      setUser(load<User | null>("session", null));
      setReady(true);
      return null;
    }

    const profile = await getCurrentProfile();
    setUser(profile);
    save("session", profile);
    setReady(true);
    return profile;
  }, []);

  useEffect(() => {
    if (isLocalMode) {
      const restore = () => {
        setUser(load<User | null>("session", null));
        setReady(true);
      };
      restore();
      const onStorage = (e: StorageEvent) => {
        if (e.key === "km:session") restore();
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    }

    syncSession();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await syncSession();
      } else {
        setUser(null);
        save("session", null);
        setReady(true);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [syncSession]);

  // Local demo: log in by email (no real passwords).
  // Supabase: the typed email is ignored. Only a real Google session counts, so nobody can
  // "log in" as someone else (or as an admin) just by typing their email.
  async function login(email: string) {
    if (!isLocalMode) return syncSession();
    const normalized = email.trim().toLowerCase();
    const found = (await getUsers()).find((u) => u.email.toLowerCase() === normalized);
    if (!found) return null;
    setUser(found);
    save("session", found);
    return found;
  }

  async function logout() {
    if (!isLocalMode) {
      await signOutUser();
    }
    setUser(null);
    save("session", null);
  }

  return (
    <AuthContext.Provider value={{ user, ready, login, logout, refreshUser: syncSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}