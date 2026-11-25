// Password box with a show/hide eye button.
"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";

// Takes the same props as a normal Input (id, value, onChange...), except type, which the eye button controls
export function PasswordInput(props: Omit<React.ComponentProps<typeof Input>, "type">) {
  // true = show the password as normal text
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      {/* The actual password box */}
      <Input {...props} type={show ? "text" : "password"} className="h-11 pr-11" />
      {/* Eye button sitting inside the box on the right */}
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition hover:text-foreground">
        {show ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
      </button>
    </div>
  );
}
