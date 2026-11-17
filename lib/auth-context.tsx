// lib/auth-context.tsx
// Remembers who is logged in and shares it with every page.
// Prototype only: login picks a user by email, no real password check yet.
"use client"; // runs in the browser, because it uses state and localStorage

import { createContext, useContext, useEffect, useState } from "react";
import { load, save } from "./storage";
import { getUsers } from "./api";
import type { User } from "./types";

// What every page can get from useAuth().
type Auth = {
  user: User | null;     // the logged-in user, or null if nobody
  ready: boolean;        // true once we've checked for a saved login
  login: (email: string) => Promise<User | null>; // the user, or null if no account
  logout: () => void;
};

// The shared "box" that holds the login info.
const AuthContext = createContext<Auth | null>(null);

// Wrap the whole app in this (in app/layout.tsx) so every page can read the login.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  // user = who's logged in, ready = finished checking for a saved login
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  // When the site opens, restore the saved login so a refresh doesn't log you out.
  // Also follow logins/logouts made in another tab of the same browser.
  useEffect(() => {
    const restore = () => { setUser(load<User | null>("session", null)); setReady(true); };
    restore();
    const onStorage = (e: StorageEvent) => { if (e.key === "km:session") restore(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Log in: find the account with this email and remember it.
  async function login(email: string) {
    const found = (await getUsers()).find((u) => u.email === email);
    if (!found) return null; // no account with that email
    setUser(found);
    save("session", found);
    return found;
  }

  // Log out: forget the current user.
  function logout() {
    setUser(null);
    save("session", null);
  }

  // Share user/login/logout with everything inside
  return <AuthContext.Provider value={{ user, ready, login, logout }}>{children}</AuthContext.Provider>;
}

// The hook pages use: const { user, login, logout } = useAuth();
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}