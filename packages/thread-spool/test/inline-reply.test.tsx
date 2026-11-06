import { act, fireEvent, render, screen } from "@testing-library/react";
import { Activity } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "@/react/ui/discussion/DiscussionInteractionContext";
import ReplyForm from "@/react/ui/forms/ReplyForm";
import type { ThreadSpoolAdapter } from "@/core/types";
import { replyOne } from "./fixtures/comments";

afterEach(() => vi.useRealTimers());

it.each(["unmount", "cancel"])("cancels delayed success handling after %s", async (action) => {
  vi.useFakeTimers();
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    getViewerCommentPolicy: vi.fn(),
    create: vi.fn().mockResolvedValue(replyOne),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const onSuccess = vi.fn();
  const { unmount } = render(
    <ThreadSpoolProvider
      adapter={adapter}
      session={{ sessionKey: null, viewer: null }}
      config={{ allowAnonymous: true }}
    >
      <DiscussionProvider
        value={{
          discussionId: "post-1",
        }}
      >
        <DiscussionInteractionProvider
          value={{
            onCommentCreated: vi.fn(),
            activeInlineForm: null,
            openReply: vi.fn(),
            openEdit: vi.fn(),
            closeInlineForm: vi.fn(),
            highlightedCommentId: null,
          }}
        >
          <ReplyForm parentId="root-1" onCancel={vi.fn()} onSuccess={onSuccess} />
        </DiscussionInteractionProvider>
      </DiscussionProvider>
    </ThreadSpoolProvider>,
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Reply" }), {
    target: { value: "A single reply" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  await act(async () => {
    fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
    await vi.advanceTimersByTimeAsync(1);
  });
  expect(screen.getByText("Posted!")).toBeInTheDocument();
  if (action === "unmount") unmount();
  else fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
  expect(onSuccess).not.toHaveBeenCalled();
});

it("finishes the success state when a hidden reply form becomes visible again", async () => {
  vi.useFakeTimers();
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    getViewerCommentPolicy: vi.fn(),
    create: vi.fn().mockResolvedValue(replyOne),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const onSuccess = vi.fn();
  const form = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <ThreadSpoolProvider
        adapter={adapter}
        session={{ sessionKey: null, viewer: null }}
        config={{ allowAnonymous: true }}
      >
        <DiscussionProvider
          value={{
            discussionId: "post-1",
          }}
        >
          <DiscussionInteractionProvider
            value={{
              onCommentCreated: vi.fn(),
              activeInlineForm: null,
              openReply: vi.fn(),
              openEdit: vi.fn(),
              closeInlineForm: vi.fn(),
              highlightedCommentId: null,
            }}
          >
            <ReplyForm parentId="root-1" onCancel={vi.fn()} onSuccess={onSuccess} />
          </DiscussionInteractionProvider>
        </DiscussionProvider>
      </ThreadSpoolProvider>
    </Activity>
  );
  const { rerender } = render(form("visible"));
  fireEvent.change(screen.getByRole("textbox", { name: "Reply" }), {
    target: { value: "A single reply" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  await act(async () => {
    fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
    await vi.advanceTimersByTimeAsync(1);
  });
  expect(screen.getByText("Posted!")).toBeInTheDocument();
  rerender(form("hidden"));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
  expect(onSuccess).not.toHaveBeenCalled();
  rerender(form("visible"));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
  expect(onSuccess).toHaveBeenCalledOnce();
  expect(screen.getByRole("textbox", { name: "Reply" })).toBeEnabled();
});

it("keeps the original reply completion deadline while using the latest callback", async () => {
  vi.useFakeTimers();
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    getViewerCommentPolicy: vi.fn(),
    create: vi.fn().mockResolvedValue(replyOne),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const initial = vi.fn();
  const latest = vi.fn();
  const view = (onSuccess: () => void) => (
    <ThreadSpoolProvider
      adapter={adapter}
      session={{ sessionKey: null, viewer: null }}
      config={{ allowAnonymous: true }}
    >
      <DiscussionProvider
        value={{
          discussionId: "deadline",
        }}
      >
        <DiscussionInteractionProvider
          value={{
            onCommentCreated: vi.fn(),
            activeInlineForm: null,
            openReply: vi.fn(),
            openEdit: vi.fn(),
            closeInlineForm: vi.fn(),
            highlightedCommentId: null,
          }}
        >
          <ReplyForm parentId="root-1" onCancel={vi.fn()} onSuccess={onSuccess} />
        </DiscussionInteractionProvider>
      </DiscussionProvider>
    </ThreadSpoolProvider>
  );
  const { rerender } = render(view(initial));
  fireEvent.change(screen.getByRole("textbox", { name: "Reply" }), {
    target: { value: "A reply" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  await act(async () => {
    fireEvent.submit(screen.getByRole("form"));
  });
  expect(screen.getByText("Posted!")).toBeInTheDocument();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
  rerender(view(latest));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
  expect(initial).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalledOnce();
});
