import type { ReactNode } from "react";
import { ThemeControls } from "./ThemeControls.tsx";
import "./page.css";

const REPO = "https://github.com/icouldbreathe/thread-spool/blob/main";

// Supabase's mark, from the Simple Icons set (CC0). The logo itself is Supabase's trademark.
const SupabaseMark = () => (
  <svg
    viewBox="0 0 24 24"
    width="0.8em"
    height="0.8em"
    fill="#3ecf8e"
    style={{ marginRight: "0.15em", verticalAlign: "-0.04em" }}
    aria-hidden="true"
  >
    <path d="M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z" />
  </svg>
);

/**
 * The page around the discussion. To drop it, delete this folder and wrap the discussion in a plain <main> instead.
 */
export function ExampleShell({ children }: { children: ReactNode }) {
  return (
    <main className="example-shell">
      <header className="example-header">
        <div className="example-titlebar">
          <div>
            <p className="example-eyebrow">Example</p>
            <h1 translate="no">
              Thread Spool + <SupabaseMark />
              Supabase
            </h1>
          </div>
          <ThemeControls />
        </div>
        <div className="example-lede">
          <p>A starting point for using Thread Spool with your own Supabase project.</p>
          <p>
            Guests post plain text under a typed name, and the database’s rules decide what is
            allowed. Try it below.
          </p>
        </div>
      </header>
      <section aria-labelledby="example-comments">
        <h2 id="example-comments">Comments</h2>
        {children}
      </section>
      <footer className="example-footer">
        <p>
          What’s next? Run this on your own Supabase project with the{" "}
          <a href={`${REPO}/examples/supabase/README.md`}>README</a>, or see{" "}
          <a href={`${REPO}/apps/site/src/content/docs/guides/extending-the-supabase-example.md`}>
            what to add
          </a>
          : sign-in, editing, moderators, Markdown and spam protection.
        </p>
      </footer>
    </main>
  );
}
