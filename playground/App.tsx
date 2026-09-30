import { useState, useMemo, useCallback } from "react";
import { QueryClient } from "@tanstack/react-query";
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
    avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=Alice",
  },
  bob: {
    displayName: "Bob Developer",
    username: "bob",
    avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=Bob",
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
      editWindowMinutes: 60,
      adminUsernames: ["alice", "admin"],
    }),
    [allowAnonymous]
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased">
      {/* Playground Header / Controls Toolbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur shadow-sm">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-lg text-white font-bold">
              🧵
            </span>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                Thread Spool Playground
              </h1>
              <p className="text-xs text-slate-500">
                Preview ThreadSpool against a mock or live API
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* Viewer selection */}
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1">
              <span className="px-2 font-medium text-slate-600">Viewer:</span>
              <button
                type="button"
                onClick={() => setActiveUserKey("alice")}
                className={`rounded px-2.5 py-1 font-medium transition ${activeUserKey === "alice"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                Alice (Author)
              </button>
              <button
                type="button"
                onClick={() => setActiveUserKey("bob")}
                className={`rounded px-2.5 py-1 font-medium transition ${activeUserKey === "bob"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                Bob (User)
              </button>
              <button
                type="button"
                onClick={() => setActiveUserKey("anonymous")}
                className={`rounded px-2.5 py-1 font-medium transition ${activeUserKey === "anonymous"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                Anonymous
              </button>
            </div>

            {/* Allow Anonymous toggle */}
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">
              <input
                type="checkbox"
                checked={allowAnonymous}
                onChange={e => setAllowAnonymous(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Allow Anon</span>
            </label>

            {/* API source toggle */}
            <div
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1"
              title={
                apiMode === "live"
                  ? "Talks to the host /api/comments via the Vite proxy. Start the host dev server first."
                  : "In-memory comments; no backend needed."
              }
            >
              <span className="px-2 font-medium text-slate-600">API:</span>
              <button
                type="button"
                onClick={() => handleApiModeChange("mock")}
                className={`rounded px-2.5 py-1 font-medium transition ${apiMode === "mock"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                Mock
              </button>
              <button
                type="button"
                onClick={() => handleApiModeChange("live")}
                className={`rounded px-2.5 py-1 font-medium transition ${apiMode === "live"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                Live
              </button>
            </div>

            {/* Reset mock data */}
            <button
              type="button"
              onClick={handleResetData}
              disabled={apiMode !== "mock"}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              title={
                apiMode === "mock"
                  ? "Reset comments to default mock state"
                  : "Reset only applies to Mock mode"
              }
            >
              Reset Data
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-3xl px-4 py-8">
        {/* Sample Blog Post Card */}
        <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <span>Engineering Blog</span>
            <span>•</span>
            <time>September 23, 2026</time>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Introducing Thread Spool: Modular React Comments
          </h2>
          <p className="mt-3 leading-relaxed text-slate-600">
            Thread Spool is an extracted React comments library designed for clean
            architectural boundaries, host-provided backends, and headless or styled
            presentation. It supports nested threaded replies, optimistic interactions,
            markdown rendering, and flexible authentication models.
          </p>

          <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Author: Alice</span>
            <span>•</span>
            <span>Discussion ID: <code className="rounded bg-slate-100 px-1 py-0.5">demo-post</code></span>
          </div>
        </article>

        {/* ThreadSpool inside ThreadSpoolProvider */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <ThreadSpoolProvider
            key={sessionKey}
            adapter={adapter}
            sessionKey={sessionKey}
            viewer={viewer}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            config={config}
            queryClient={queryClient}
          >
            <ThreadSpool
              discussionId="demo-post"
              discussionAuthorIdentity={{ provider: "github", id: "alice" }}
            />
          </ThreadSpoolProvider>
        </div>
      </main>
    </div>
  );
}
