// A template re-mounts on every page change (unlike layout.tsx), so this is where
// the page-to-page animation lives: the old page fades out, the new one rises in.
import { ViewTransition } from "react";

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    // page-in / page-out animations are defined in globals.css
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {/* The wrapper div is what gets animated */}
      <div>{children}</div>
    </ViewTransition>
  );
}
