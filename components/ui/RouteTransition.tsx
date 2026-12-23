import { ViewTransition } from "react";

// Forward drill-in and back-return slide in opposite directions; untyped navigations (TabBar tab
// switches, redirects) crossfade instead of sliding sideways. Everything else stays untouched.
const directional = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "nav-fade",
} as const;

/**
 * Wraps a page's content in a React `<ViewTransition>` mapped to Gleek's navigation classes.
 * Render it inside each `page.tsx`, never in a layout: layouts persist across navigations so
 * enter/exit would never fire. Server Component safe, no client JS.
 */
export function RouteTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={directional} exit={directional} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
