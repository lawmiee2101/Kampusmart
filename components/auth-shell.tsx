// Shared frame for the login, sign-up and forgot-password pages: color glows + a centered card.
import Image from "next/image";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// title/description go in the card header; children is the form (login, sign up, ...)
export function AuthShell({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-[70vh] items-center justify-center overflow-x-clip py-6">
      {/* Two blurred color glows in the background (decoration only) */}
      <div aria-hidden className="float-slow absolute left-1/4 top-10 size-64 rounded-full bg-accent/30 blur-3xl" />
      <div aria-hidden className="float-slow delay-2 absolute bottom-0 right-1/4 size-64 rounded-full bg-lagoon/25 blur-3xl" />
      {/* The card in the middle that holds the form */}
      <Card className="relative w-full max-w-md animate-in fade-in zoom-in-95 duration-500">
        <CardHeader className="items-center text-center">
          {/* Logo: maroon in light mode, marigold in dark mode */}
          <Image src="/images/kampusmart_logo.png" alt="" width={52} height={48} className="mx-auto h-auto w-13 dark:hidden" />
          <Image src="/images/kampusmart_logo_marigold.png" alt="" width={52} height={48} className="mx-auto hidden h-auto w-13 dark:block" />
          <CardTitle className="font-display text-3xl">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        {/* The page's form goes here */}
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}
