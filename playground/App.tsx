import { playgroundAvatar } from "./avatars";
import { useState, useMemo, useCallback } from "react";
import { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ThreadSpoolProvider } from "../src/react/client/context/ThreadSpoolContext";
import ThreadSpool from "../src/react/ThreadSpool";
import type { ThreadSpoolViewer, ThreadSpoolConfig } from "../src/core/types";
import { createLegacyThreadSpoolAdapter } from "../src/adapters/fetch";
import { createMockThreadSpoolAdapter } from "./mockThreadSpoolAdapter";

type ApiMode = "mock" | "live";

const PRESET_VIEWERS = {
  alice: {
    displayName: "Alice (Author)",
    username: "alice",
    avatarUrl: playgroundAvatar("A"),
  },
  bob: {
    displayName: "Bob Developer",
    username: "bob",
    avatarUrl: playgroundAvatar("B"),
  },
} as const;

export default function App() {
  const [activeUserKey, setActiveUserKey] = useState<"alice" | "bob" | "anonymous">("alice");
  const [allowAnonymous, setAllowAnonymous] = useState(true);
  const [apiMode, setApiMode] = useState<ApiMode>("mock");
  const [resetCount, setResetCount] = useState(0);

  const mockAdapter = useMemo(() => createMockThreadSpoolAdapter(), []);
  // Live mode talks to the host app's /api/comments route via the Vite
  // dev-server proxy (see vite.config.ts server.proxy). Requires the host
  // backend to be running; auth headers are host-owned and empty here.
  const apiAdapter = useMemo(
    () =>
      createLegacyThreadSpoolAdapter({
        endpoint: "/api/comments",
        getAuthHeaders: async () => ({}),
      }),
    []
  );

  const adapter = apiMode === "mock" ? mockAdapter : apiAdapter;
  const queryClient = useMemo(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5000,
        retry: false,
      },
    },
  }), []);

  const viewer: ThreadSpoolViewer | null = useMemo(() => {
    if (activeUserKey === "anonymous") return null;
    return PRESET_VIEWERS[activeUserKey];
  }, [activeUserKey]);

  const sessionKey = useMemo(() => {
    return `session-${activeUserKey}-${resetCount}`;
  }, [activeUserKey, resetCount]);

  const handleSignIn = useCallback(() => {
    setActiveUserKey("alice");
  }, []);

  const handleSignOut = useCallback(() => {
    setActiveUserKey("anonymous");
  }, []);

  const handleResetData = useCallback(() => {
    if (apiMode !== "mock") return;
    mockAdapter.reset();
    queryClient.clear();
    setResetCount(c => c + 1);
  }, [apiMode, mockAdapter, queryClient]);

  const handleApiModeChange = useCallback(
    (mode: ApiMode) => {
      setApiMode(mode);
      // Drop stale query cache when switching backends so cached data from
      // the previous source is not rendered against the new one.
      queryClient.clear();
      setResetCount(c => c + 1);
    },
    [queryClient]
  );

  const config: ThreadSpoolConfig = useMemo(
    () => ({
      allowAnonymous,
      commentsPerPage: 5,
      repliesPerPage: 3,
      maxCommentLength: 2000,
      maxDisplayNameLength: 50,
    }),
    [allowAnonymous]
  );

  return (
    <div className="playground-shell">
      {/* Playground Header / Controls Toolbar */}
      <header className="playground-header">
        <div className="playground-toolbar">
          <div className="playground-brand"><span aria-hidden="true">🧵</span><div>
            <h1>Thread Spool Playground</h1>
            <p>Preview ThreadSpool against a mock or live API</p>
          </div></div>
          <div className="playground-controls">
            {/* Viewer selection */}
            <div className="playground-control-group" aria-label="Viewer selection">
              <span>Viewer:</span>
              <button type="button" aria-pressed={activeUserKey === "alice"} onClick={() => setActiveUserKey("alice")}>Alice (Author)</button>
              <button type="button" aria-pressed={activeUserKey === "bob"} onClick={() => setActiveUserKey("bob")}>Bob (User)</button>
              <button type="button" aria-pressed={activeUserKey === "anonymous"} onClick={() => setActiveUserKey("anonymous")}>Anonymous</button>
            </div>
            {/* Allow Anonymous toggle */}
            <label className="playground-checkbox"><input type="checkbox" checked={allowAnonymous} onChange={e => setAllowAnonymous(e.target.checked)} /> Allow Anon</label>
            {/* API source toggle */}
            <div className="playground-control-group" title={apiMode === "live" ? "Talks to the host /api/comments via the Vite proxy. Start the host dev server first." : "In-memory comments; no backend needed."}>
              <span>API:</span>
              <button type="button" aria-pressed={apiMode === "mock"} onClick={() => handleApiModeChange("mock")}>Mock</button>
              <button type="button" aria-pressed={apiMode === "live"} onClick={() => handleApiModeChange("live")}>Live</button>
            </div>
            {/* Reset mock data */}
            <button className="playground-reset" type="button" onClick={handleResetData} disabled={apiMode !== "mock"} title={apiMode === "mock" ? "Reset comments to default mock state" : "Reset only applies to Mock mode"}>Reset Data</button>
          </div>
        </div>
      </header>
      {/* Main Content Area */}
      <main className="playground-main">
        {/* Sample Blog Post Card */}
        <article className="playground-article">
          <div className="playground-article-meta"><span>Engineering Blog</span><span>•</span><time>September 23, 2026</time></div>
          <h2>Introducing Thread Spool: Modular React Comments</h2>
          <p>Thread Spool is an extracted React comments library designed for clean
            architectural boundaries, host-provided backends, and headless or styled
            presentation. It supports threaded replies, markdown rendering, and flexible authentication models.</p>
          <div className="playground-article-footer"><span>Author: Alice</span><span>•</span><span>Discussion ID: <code>demo-post</code></span></div>
        </article>
        {/* ThreadSpool inside ThreadSpoolProvider */}
        <div className="playground-discussion">
          <ThreadSpoolProvider key={sessionKey} adapter={adapter} sessionKey={sessionKey} viewer={viewer} onSignIn={handleSignIn} onSignOut={handleSignOut} config={config} queryClient={queryClient}>
            <ThreadSpool discussionId="demo-post" discussionAuthorIdentity={{ provider: "github", id: "alice" }} />
          </ThreadSpoolProvider>
        </div>
      </main>
      {import.meta.env.DEV && <ReactQueryDevtools client={queryClient} initialIsOpen={false} />}
    </div>
  );
}
