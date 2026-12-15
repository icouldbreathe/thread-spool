import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { validateThreadSpoolAdapter } from "@icouldbreathe/thread-spool/schema";
import { createSupabaseThreadSpoolAdapter } from "./adapter.ts";
import { client } from "./client.ts";
import { ExampleShell } from "./shell/ExampleShell.tsx";

// Development builds check what the adapter returns; production builds leave the check, and Zod, out.
const adapter =
  client &&
  (import.meta.env.DEV
    ? validateThreadSpoolAdapter(createSupabaseThreadSpoolAdapter({ client }))
    : createSupabaseThreadSpoolAdapter({ client }));

export default function App() {
  if (!adapter)
    return (
      <code>
        Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the example’s .env.local, then
        restart Vite.
      </code>
    );

  return (
    <ExampleShell>
      <ThreadSpoolProvider
        adapter={adapter}
        config={{
          allowAnonymous: true,
          inputMimeType: "text/plain",
          maxDisplayNameLength: 80,
          maxCommentLength: 5000,
        }}
      >
        <ThreadSpool discussionId="supabase-demo" />
      </ThreadSpoolProvider>
    </ExampleShell>
  );
}
