import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import type { ThreadSpoolSession } from "@/index";
import { lifecycleAdapter } from "./helpers/lifecycle";

it.each(["self-contained", "surrounding"])(
  "honors one host session object while preserving input and data in %s mode",
  async (mode) => {
    const adapter = lifecycleAdapter({}, 0);
    const onSignIn = vi.fn();
    const onSignOut = vi.fn();
    const view = (session: ThreadSpoolSession) =>
      mode === "self-contained" ? (
        <ThreadSpool adapter={adapter} session={session} discussionId="session-object" />
      ) : (
        <ThreadSpoolProvider adapter={adapter} session={session}>
          <ThreadSpool discussionId="session-object" />
        </ThreadSpoolProvider>
      );
    const guest: ThreadSpoolSession = { sessionKey: null, viewer: null, onSignIn, onSignOut };
    const { rerender } = render(view(guest));
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(onSignIn).toHaveBeenCalledOnce();
    await screen.findByText("session-object newest 1");
    const input = screen.getByRole("textbox", { name: "Comment text" });
    fireEvent.change(input, { target: { value: "Keep this through session updates" } });

    rerender(view({ ...guest, sessionKey: "alice:2", viewer: { displayName: "Alice" } }));
    expect(screen.getByText("Alice", { exact: true })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledOnce();
    await waitFor(() => expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(2));
    rerender(view(guest));
    expect(screen.getByRole("button", { name: "Sign in" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Comment text" })).toBe(input);
    expect(input).toHaveValue("Keep this through session updates");
    expect(adapter.getRootComments).toHaveBeenCalledTimes(1);
  },
);

it.each(["session", "config"])(
  "rejects misplaced %s options beneath a surrounding provider",
  (option) => {
    const adapter = lifecycleAdapter({}, 0);
    const view =
      option === "session" ? (
        // @ts-expect-error Session integration belongs to the surrounding provider.
        <ThreadSpool discussionId="invalid" session={{ sessionKey: null, viewer: null }} />
      ) : (
        // @ts-expect-error Configuration belongs to the surrounding provider.
        <ThreadSpool discussionId="invalid" config={{ allowAnonymous: true }} />
      );
    expect(() =>
      render(<ThreadSpoolProvider adapter={adapter}>{view}</ThreadSpoolProvider>),
    ).toThrow("ThreadSpool session and config require an adapter");
  },
);
