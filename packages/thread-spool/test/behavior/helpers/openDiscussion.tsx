import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import {
  buildTree,
  createMockAdapter,
  type MockViewer,
  type ThreadSpec,
} from "@thread-spool/mock-adapter";
import {
  ThreadSpool,
  type ThreadSpoolAdapter,
  type ThreadSpoolConfig,
  type ThreadSpoolProps,
  type ThreadSpoolSession,
  type Viewer,
} from "@/index";

export type { ThreadSpec };

type Operation = keyof ThreadSpoolAdapter;

export const alice = { kind: "authenticated", id: "alice", displayName: "Alice" } as const;
export const bob = { kind: "authenticated", id: "bob", displayName: "Bob" } as const;

const forms = {
  comment: { label: "Comment form", role: "textbox", control: "Comment text" },
  reply: { label: "Reply form", role: "textbox", control: "Reply" },
  edit: { label: "Edit form", role: "textbox", control: "Edit your comment" },
  delete: { label: "Delete comment", role: "button", control: /^Delet(e|ing)$/ },
} as const;

/** What a test can change while the discussion is open. */
interface Circumstances
  extends Pick<ThreadSpoolProps, "classNames" | "components">,
    Pick<ThreadSpoolSession, "onSignIn" | "onSignOut"> {
  discussionId?: string;
  /** Null, the default, is a guest. */
  viewer?: MockViewer;
  /** Replaces some of the permissions that the mock adapter gives the viewer. */
  permissions?: Partial<Viewer["permissions"]>;
  /** The picture that the host gives for the signed-in reader. */
  picture?: string;
  locked?: boolean;
  config?: ThreadSpoolConfig;
}

interface Options extends Circumstances, Pick<ThreadSpoolProps, "discussionOwnerId"> {
  /** Top-level comments by key, with their replies inside them. */
  comments: Record<string, ThreadSpec>;
  /** The comments of any discussion other than the one opened first. */
  elsewhere?: Record<string, ThreadSpec>;
  /**
   * Runs before each request, with every request so far. Return a promise to hold the request, or
   * throw to fail it.
   */
  onRequest?: (operation: Operation, requests: readonly Operation[]) => void | Promise<void>;
  /** False leaves out how many top-level comments there are, which a backend may do. */
  withTotal?: boolean;
  /** False returns once the comments show, for a test that holds the viewer's request. */
  waitForViewer?: boolean;
  /** False returns at once, for a test that holds the first read of the comments. */
  waitForComments?: boolean;
}

/**
 * Renders a discussion and waits until its comments and the viewer's permissions are on screen.
 * A signed-in viewer may change their own comments for one hour after posting.
 */
export async function openDiscussion({
  comments,
  elsewhere = {},
  onRequest,
  withTotal = true,
  waitForViewer = true,
  waitForComments = true,
  discussionOwnerId,
  ...initial
}: Options) {
  const createdAt = Date.now();
  const settled = new Set<Operation>();
  const requests: Operation[] = [];
  let now: Circumstances = initial;
  let session = 1;

  const mock = createMockAdapter({
    seed: (id) => buildTree("comment", id === "discussion" ? comments : elsewhere, createdAt),
    viewer: () => now.viewer ?? null,
    run: async (operation, { signal }, work) => {
      requests.push(operation);
      try {
        await onRequest?.(operation, requests);
        signal?.throwIfAborted();
        return work();
      } finally {
        settled.add(operation);
      }
    },
  });

  const adapter: ThreadSpoolAdapter = {
    ...mock,
    getRoots: async (params) => {
      const { totalRootCount, ...page } = await mock.getRoots(params);
      return withTotal ? { ...page, totalRootCount } : page;
    },
    getViewer: async (params) => {
      const answer = await mock.getViewer(params);
      return { ...answer, permissions: { ...answer.permissions, ...now.permissions } };
    },
  };

  const view = () => (
    <ThreadSpool
      adapter={adapter}
      discussionId={now.discussionId ?? "discussion"}
      session={{
        sessionKey: `session-${session}`,
        user: now.viewer
          ? { displayName: now.viewer.account.displayName, avatarUrl: now.picture }
          : null,
        onSignIn: now.onSignIn,
        onSignOut: now.onSignOut,
      }}
      config={now.config}
      locked={now.locked}
      discussionOwnerId={discussionOwnerId}
      classNames={now.classNames}
      components={now.components}
    />
  );

  const settle = (...operations: Operation[]) =>
    waitFor(() => {
      for (const operation of operations)
        if (!settled.has(operation)) throw new Error(`${operation} has not settled`);
    });

  const { rerender } = render(view());
  if (waitForComments) await settle("getRoots");
  if (waitForViewer) await settle("getViewer");

  return {
    adapter,
    /** Every request so far, in order. */
    requests,

    /** Changes only what is given. A new viewer or new permissions start a new session. */
    async change(next: Circumstances) {
      now = { ...now, ...next };
      const newSession = "viewer" in next || "permissions" in next;
      if (newSession) {
        session += 1;
        settled.delete("getViewer");
      }

      rerender(view());
      if (newSession) await settle("getViewer");
    },

    /** The comment with this text. */
    comment(text: string) {
      const card = within(screen.getByText(text).closest<HTMLElement>('[role="article"]')!);

      return {
        /** The actions offered under the comment. */
        actions: () =>
          ["Reply", "Edit", "Delete"].filter((name) => card.queryByRole("button", { name })),
        press: (action: "Reply" | "Edit" | "Delete") =>
          fireEvent.click(card.getByRole("button", { name: action })),
      };
    },

    /** What a screen reader hears, or an empty string. */
    announcement: () =>
      screen
        .queryAllByRole("status")
        .map((status) => status.textContent)
        .join(""),

    isOpen: (kind: keyof typeof forms) =>
      screen.queryByRole("form", { name: forms[kind].label }) !== null,

    form(kind: keyof typeof forms) {
      const { label, role, control: name } = forms[kind];
      const element = screen.getByRole("form", { name: label });
      const control = () =>
        within(element).getByRole<HTMLTextAreaElement | HTMLButtonElement>(role, { name });
      const nameField = () =>
        within(element).queryByRole<HTMLInputElement>("textbox", { name: "Name" });

      return {
        text: () => control().value,
        write: (value: string) => fireEvent.change(control(), { target: { value } }),
        /** The guest's name, or null where the form does not ask for one. */
        guestName: () => nameField()?.value ?? null,
        writeGuestName: (value: string) => fireEvent.change(nameField()!, { target: { value } }),
        /** The button that sends the form can be pressed. */
        canSend: () => !element.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled,
        isSending: () => element.getAttribute("aria-busy") === "true" && control().disabled,
        error: () => within(element).queryByRole("alert")?.textContent ?? null,
        pressEscape: () => fireEvent.keyDown(control(), { key: "Escape" }),
        /** Submits as the browser would, and waits until any request has gone out. */
        submit: () =>
          act(async () => {
            fireEvent.submit(element);
          }),
        cancel: () => fireEvent.click(within(element).getByRole("button", { name: "Cancel" })),
        /** Why the form is shut, as the reader sees it, or null while it can be used. */
        shutReason() {
          if (!control().disabled) return null;
          const notice = element.querySelector('[data-status="notice"]');
          return notice?.textContent ?? control().getAttribute("placeholder");
        },
      };
    },
  };
}
