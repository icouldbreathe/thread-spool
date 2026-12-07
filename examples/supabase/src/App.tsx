import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { createSupabaseThreadSpoolAdapter } from "./adapter.ts";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { client } from "./client.ts";

const adapter = client ? createSupabaseThreadSpoolAdapter({ client }) : null;

// The sign-in providers this app offers, as the backend names them on authors.
const identityProviders = {
  github: {
    label: "GitHub",
    iconUrl: "https://cdn.jsdelivr.net/npm/simple-icons@15.22.0/icons/github.svg",
  },
  email: { label: "Email" },
};

export default function App() {
  const [auth, setAuth] = useState<{ session: Session | null; generation: number } | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, session) =>
      setAuth((previous) => ({ session, generation: (previous?.generation ?? 0) + 1 })),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    if (!client || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await client.auth.signInWithPassword({ email, password });
      if (result.error) setError(result.error.message);
      else setPassword("");
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function loginWithGithub() {
    if (!client || busy) return;
    setBusy(true);
    setError(null);
    try {
      // Supabase creates the account on first GitHub sign-in, so this covers sign-up too.
      const result = await client.auth.signInWithOAuth({
        provider: "github",
        options: { redirectTo: window.location.origin },
      });
      if (result.error) setError(result.error.message);
    } catch {
      setError("Unable to sign in with GitHub. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (!client) return;
    const result = await client.auth.signOut();
    if (result.error) setError(result.error.message);
  }

  if (!client || !adapter)
    return (
      <main className="example-shell">
        <h1>Live discussion</h1>
        <p>
          Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the example’s .env.local, then
          restart Vite.
        </p>
      </main>
    );

  if (auth === null)
    return (
      <main className="example-shell">
        <p role="status">Loading session…</p>
      </main>
    );

  const viewer = auth.session
    ? {
        displayName:
          typeof auth.session.user.user_metadata.full_name === "string"
            ? auth.session.user.user_metadata.full_name
            : "User",
      }
    : null;

  return (
    <main className="example-shell">
      <h1>Live discussion</h1>
      {!viewer && (
        <form
          className="example-controls"
          onSubmit={(event) => void login(event)}
          aria-label="Sign in"
        >
          <label>
            Email{" "}
            <input
              ref={emailRef}
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Password{" "}
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <button type="button" disabled={busy} onClick={() => void loginWithGithub()}>
            Sign up with GitHub
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      <ThreadSpoolProvider
        adapter={adapter}
        session={{
          sessionKey: auth.session ? `${auth.session.user.id}:${auth.generation}` : null,
          viewer,
          onSignIn: () => emailRef.current?.focus(),
          onSignOut: logout,
        }}
        config={{ allowAnonymous: false, identityProviders }}
      >
        <ThreadSpool discussionId="supabase-demo" />
      </ThreadSpoolProvider>
    </main>
  );
}
