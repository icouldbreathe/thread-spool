import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { validateThreadSpoolAdapter } from "@icouldbreathe/thread-spool/schema";
import { createSupabaseThreadSpoolAdapter } from "./adapter.ts";
import { client } from "./client.ts";

const adapter = client
  ? validateThreadSpoolAdapter(createSupabaseThreadSpoolAdapter({ client }))
  : null;

// Visitors are guests, so there is no session.
const session = { sessionKey: null, user: null };

export default function App() {
  return (
    <main className="example-shell">
      <h1>Live discussion</h1>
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
        <p>
          Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the example’s .env.local, then
          restart Vite.
        </p>
      )}
    </main>
  );
}
