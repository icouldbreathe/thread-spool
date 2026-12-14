import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { validateThreadSpoolAdapter } from "@icouldbreathe/thread-spool/schema";
import { createSupabaseThreadSpoolAdapter } from "./adapter.ts";
import { Appearance } from "./Appearance.tsx";
import { client } from "./client.ts";

// Supabase's mark, from the Simple Icons set (CC0). The logo itself is Supabase's trademark.
const SupabaseMark = () => (
  <svg className="example-mark" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z" />
  </svg>
);

const REPO = "https://github.com/icouldbreathe/thread-spool/blob/main";

const adapter = client
  ? validateThreadSpoolAdapter(createSupabaseThreadSpoolAdapter({ client }))
  : null;

// Visitors are guests, so there is no session.
const session = { sessionKey: null, user: null };

export default function App() {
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
          <Appearance />
        </div>
        <p className="example-lede">
          A starting point for using Thread Spool with your own Supabase project.
        </p>
        <p className="example-lede">
          Guests post plain text under a typed name, and the database’s rules decide what is
          allowed. Try it below.
        </p>
      </header>
      <section aria-labelledby="example-comments">
        <h2 id="example-comments">Comments</h2>
        {adapter ? (
          <ThreadSpoolProvider
            adapter={adapter}
            session={session}
            // The limits match the database's checks.
            config={{
              allowAnonymous: true,
              inputMimeType: "text/plain",
              maxDisplayNameLength: 80,
              maxCommentLength: 5000,
            }}
          >
            <ThreadSpool discussionId="supabase-demo" />
          </ThreadSpoolProvider>
        ) : (
          <p className="example-missing">
            Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in the
            example’s <code>.env.local</code>, then restart Vite.
          </p>
        )}
      </section>
      <footer className="example-footer">
        <p>
          What’s next? Run this on your own Supabase project with the{" "}
          <a href={`${REPO}/examples/supabase/README.md`}>README</a>, or see{" "}
          <a href={`${REPO}/docs/user/supabase-example-additions.md`}>what to add</a>: sign-in,
          editing, moderators, Markdown and spam protection.
        </p>
      </footer>
    </main>
  );
}
