// Sets the browser tab title for this page.
import type { Metadata } from "next";
import { LoginGuard } from "@/components/login-guard";

// Browser tab title for this section
export const metadata: Metadata = { title: "My account" };

// Members only: LoginGuard sends logged-out visitors to the login page
export default function Layout({ children }: { children: React.ReactNode }) {
  return <LoginGuard>{children}</LoginGuard>;
}
