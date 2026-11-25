// Remembers who is logged in and shares it with every page.
// Supports Supabase Auth sessions in online mode and km:session + seed users in local offline mode.
"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { load, save } from "./storage";
import { supabase, isLocalMode } from "./supabase";
import { getUsers, getCurrentProfile, signOutUser } from "./api";
import type { User } from "./types";

// Everything useAuth() gives a page:
// user = who is logged in (null = nobody), ready = false while we're still checking,
// login/logout = switch accounts, refreshUser = reload the profile after it changes (e.g. after sign up)
type Auth = {
  user: User | null;
  ready: boolean;
  login: (email: string) => Promise<User | null>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
};

// The shared "box" that holds the login info so any page can open it with useAuth()
const AuthContext = createContext<Auth | null>(null);

// Wraps the whole app (in app/layout.tsx) so every page knows who is logged in
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  // Reads who is logged in right now and saves it in state.
  // Offline mode: the saved km:session. Online mode: the KampusMart profile tied to the Supabase (Google) login.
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

  // Runs once when the site opens: restore the login so a page refresh doesn't log you out
  useEffect(() => {
    // Offline mode: load the saved session, and follow logins/logouts done in another tab of this browser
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

    // Online mode: check the current Supabase session right away
    syncSession();

    // ...and again whenever Supabase says the login changed (signed in, signed out, token refreshed)
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await syncSession();
      } else {
        setUser(null);
        save("session", null);
        setReady(true);
      }
    });

    // Stop listening when the app closes
    return () => {
      listener.subscription.unsubscribe();
    };
  }, [syncSession]);

  // Log in by email (prototype: no real password check, so the demo accounts work in both modes)
  async function login(email: string) {
    // Find the account with this email (case doesn't matter); null means no such account
    const normalized = email.trim().toLowerCase();
    const found = (await getUsers()).find((u) => u.email.toLowerCase() === normalized);
    if (!found) return null;
    setUser(found);
    save("session", found);
    return found;
  }

  // Log out: end the Supabase session in online mode, then forget the user on this browser
  async function logout() {
    if (!isLocalMode) {
      await signOutUser();
    }
    setUser(null);
    save("session", null);
  }

  // Share the login info and functions with every page inside
  return (
    <AuthContext.Provider value={{ user, ready, login, logout, refreshUser: syncSession }}>
      {children}
    </AuthContext.Provider>
  );
}

// The hook pages use: const { user, login, logout } = useAuth();
// Throws a clear error if a page forgets to be inside AuthProvider
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}