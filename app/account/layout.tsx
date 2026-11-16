// Sets the browser tab title for this page.
import type { Metadata } from "next";
import { LoginGuard } from "@/components/login-guard";

export const metadata: Metadata = { title: "My account" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LoginGuard>{children}</LoginGuard>;
}
