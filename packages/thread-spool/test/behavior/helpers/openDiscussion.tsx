import { render, screen, waitFor, within } from "@testing-library/react";
import {
  buildTree,
  createMockAdapter,
  type MockViewer,
  type ThreadSpec,
} from "@thread-spool/mock-adapter";
import { ThreadSpool, type ThreadSpoolAdapter, type ThreadSpoolConfig, type Viewer } from "@/index";

export const alice = { kind: "authenticated", id: "alice", displayName: "Alice" } as const;
export const bob = { kind: "authenticated", id: "bob", displayName: "Bob" } as const;

interface Options {
  /** Top-level comments by key, with their replies inside them. */
  comments: Record<string, ThreadSpec>;
  /** Null, the default, is a guest. */
  viewer?: MockViewer;
  /** Replaces some of the permissions that the mock adapter gives the viewer. */
  permissions?: Partial<Viewer["permissions"]>;
  config?: ThreadSpoolConfig;
  locked?: boolean;
  /** Runs before each request. Return a promise to hold the request, or throw to fail it. */
  onRequest?: (operation: keyof ThreadSpoolAdapter) => void | Promise<void>;
}

/** Renders a discussion and waits until its comments and the viewer's permissions are on screen. */
export async function openDiscussion({
  comments,
  viewer = null,
  permissions,
  config,
  locked,
  onRequest,
}: Options) {
  const createdAt = Date.now();
  const answered = new Set<keyof ThreadSpoolAdapter>();

  const mock = createMockAdapter({
    seed: () => buildTree("comment", comments, createdAt),
    viewer: () => viewer,
    run: async (operation, { signal }, work) => {
      await onRequest?.(operation);
      signal?.throwIfAborted();
      const result = work();
      answered.add(operation);
      return result;
    },
  });

  const adapter: ThreadSpoolAdapter = {
    ...mock,
    getViewer: async (params) => {
      const answer = await mock.getViewer(params);
      return { ...answer, permissions: { ...answer.permissions, ...permissions } };
    },
  };

  render(
    <ThreadSpool
      adapter={adapter}
      discussionId="discussion"
      session={{
        sessionKey: viewer?.account.id ?? null,
        user: viewer && { displayName: viewer.account.displayName },
      }}
      config={config}
      locked={locked}
    />,
  );

  await waitFor(() => {
    for (const operation of ["getRoots", "getViewer"] as const)
      if (!answered.has(operation)) throw new Error(`${operation} has not answered`);
  });

  return {
    adapter,

    /** The comment with this text. */
    comment(text: string) {
      const card = within(screen.getByText(text).closest<HTMLElement>('[role="article"]')!);

      return {
        /** The actions offered under the comment. */
        actions: () =>
          ["Reply", "Edit", "Delete"].filter((name) => card.queryByRole("button", { name })),
      };
    },
  };
}
