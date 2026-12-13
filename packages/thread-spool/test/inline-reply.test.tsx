import { noPostedReplies } from "@/react/ui/discussion/postedReplies";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Activity, type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "@/react/ui/discussion/DiscussionInteractionContext";
import ReplyForm from "@/react/ui/forms/create/ReplyForm";
import type { CreatedComment, ThreadSpoolAdapter, ThreadSpoolSession } from "@/core/types";
import { replyOne } from "./fixtures/comments";

function ReplyTestProvider({
  adapter,
  session = { sessionKey: null, viewer: null },
  children,
}: {
  adapter: ThreadSpoolAdapter;
  session?: ThreadSpoolSession;
  children: ReactNode;
}) {
  return (
    <ThreadSpoolProvider adapter={adapter} session={session} config={{ allowAnonymous: true }}>
      <DiscussionProvider
        value={{
          discussionId: "post-1",
        }}
      >
        <DiscussionInteractionProvider
          value={{
            onCommentCreated: vi.fn(),
            onHighlightShown: vi.fn(),
            onHighlightEnd: vi.fn(),
            highlightedCommentId: null,
            postedReplies: noPostedReplies,
            onCommentUpdated: vi.fn(),
            onCommentDeleted: vi.fn(),
          }}
        >
          {children}
        </DiscussionInteractionProvider>
      </DiscussionProvider>
    </ThreadSpoolProvider>
  );
}

afterEach(() => vi.useRealTimers());

function deferredReply() {
  let resolve: (created: CreatedComment) => void = () => {};
  const promise = new Promise<CreatedComment>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

it("closes the reply as soon as the write lands", async () => {
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    getViewerCommentPolicy: vi.fn(),
    create: vi.fn().mockResolvedValue({ comment: replyOne.comment }),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const onSuccess = vi.fn();
  render(
    <ReplyTestProvider adapter={adapter}>
      <ReplyForm parentId="root-1" onCancel={vi.fn()} onSuccess={onSuccess} />
    </ReplyTestProvider>,
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Reply" }), {
    target: { value: "A single reply" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  await act(async () => {
    fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
  });
  expect(onSuccess).toHaveBeenCalledOnce();
  // The change is the confirmation: no success row and no pending row survive.
  expect(screen.queryByText("Posted!")).toBeNull();
  expect(screen.queryByRole("status")).toBeNull();
});

it("completes a reply written while Activity hides the form", async () => {
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    getViewerCommentPolicy: vi.fn(),
    create: vi.fn().mockResolvedValue({ comment: replyOne.comment }),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const onSuccess = vi.fn();
  const form = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <ReplyTestProvider adapter={adapter}>
        <ReplyForm parentId="root-1" onCancel={vi.fn()} onSuccess={onSuccess} />
      </ReplyTestProvider>
    </Activity>
  );
  const { rerender } = render(form("visible"));
  fireEvent.change(screen.getByRole("textbox", { name: "Reply" }), {
    target: { value: "A single reply" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  await act(async () => {
    fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
  });
  expect(onSuccess).toHaveBeenCalledOnce();
  rerender(form("hidden"));
  rerender(form("visible"));
  expect(onSuccess).toHaveBeenCalledOnce();
  expect(screen.getByRole("textbox", { name: "Reply" })).toBeEnabled();
});

it("closes through the callback the parent last rendered", async () => {
  const pending = deferredReply();
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    getViewerCommentPolicy: vi.fn(),
    create: vi.fn().mockReturnValue(pending.promise),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const initial = vi.fn();
  const latest = vi.fn();
  const view = (onSuccess: () => void) => (
    <ReplyTestProvider adapter={adapter}>
      <ReplyForm parentId="root-1" onCancel={vi.fn()} onSuccess={onSuccess} />
    </ReplyTestProvider>
  );
  const { rerender } = render(view(initial));
  fireEvent.change(screen.getByRole("textbox", { name: "Reply" }), {
    target: { value: "A reply" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  await act(async () => {
    fireEvent.submit(screen.getByRole("form"));
  });
  rerender(view(latest));
  await act(async () => {
    pending.resolve({ comment: replyOne.comment });
    await pending.promise;
  });
  expect(initial).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalledOnce();
});

it("describes a missing guest name with the reply validation status", async () => {
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    getViewerCommentPolicy: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  render(
    <ReplyTestProvider adapter={adapter}>
      <ReplyForm parentId="root-1" onCancel={vi.fn()} />
    </ReplyTestProvider>,
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Reply" }), {
    target: { value: "A reply" },
  });
  fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Name cannot be empty");
  const name = screen.getByRole("textbox", { name: "Name" });
  expect(name).toHaveAccessibleDescription("Name cannot be empty");
  expect(name).toHaveAttribute("aria-invalid", "true");
  expect(screen.getByRole("textbox", { name: "Reply" })).not.toHaveAttribute("aria-invalid");
  expect(adapter.create).not.toHaveBeenCalled();
  fireEvent.change(name, { target: { value: "G" } });
  expect(name).not.toHaveAttribute("aria-invalid");
});

it.each([
  { body: "", name: "", closes: true },
  { body: "  \n", name: "", closes: true },
  { body: "A reply", name: "", closes: false },
  { body: "", name: "Guest", closes: false },
])("closes on Escape only with nothing written: %o", ({ body, name, closes }) => {
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    getViewerCommentPolicy: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const onCancel = vi.fn();
  render(
    <ReplyTestProvider adapter={adapter}>
      <ReplyForm parentId="root-1" onCancel={onCancel} />
    </ReplyTestProvider>,
  );
  const reply = screen.getByRole("textbox", { name: "Reply" });
  expect(reply).toHaveAttribute("placeholder", "Write a reply…");
  fireEvent.change(reply, { target: { value: body } });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: name } });
  fireEvent.keyDown(reply, { key: "Escape" });
  expect(onCancel).toHaveBeenCalledTimes(closes ? 1 : 0);
});

it("closes on Escape once sign-in has hidden a typed guest name", () => {
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    getViewerCommentPolicy: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const onCancel = vi.fn();
  const view = (session?: ThreadSpoolSession) => (
    <ReplyTestProvider adapter={adapter} session={session}>
      <ReplyForm parentId="root-1" onCancel={onCancel} />
    </ReplyTestProvider>
  );
  const { rerender } = render(view());
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  rerender(view({ sessionKey: "alice", viewer: { displayName: "Alice" } }));
  expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Reply" }), { key: "Escape" });
  expect(onCancel).toHaveBeenCalledOnce();
});
