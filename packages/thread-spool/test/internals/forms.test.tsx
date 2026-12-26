import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import type { CommentView, CreatedComment, ThreadSpoolAdapter } from "@/core/types";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "@/react/ui/discussion/DiscussionInteractionContext";
import { noPostedReplies } from "@/react/ui/discussion/postedReplies";
import ReplyForm from "@/react/ui/forms/create/ReplyForm";
import { CommentFormLayout } from "@/react/ui/forms/layout/CommentFormLayout";
import { useCommentInput } from "@/react/ui/forms/layout/useCommentInput";
import { replyOne, rootComment, rootResult } from "../fixtures/comments";
import { deferred, lifecycleAdapter } from "../helpers/lifecycle";

const guest = { sessionKey: null, user: null };

it("only a form that the reader opened is marked as one that can be dismissed", async () => {
  render(
    <ThreadSpool
      adapter={lifecycleAdapter({}, 0)}
      discussionId="A"
      config={{ allowAnonymous: true }}
    />,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Reply" }));

  // The stylesheet rests the comment form as one line by this.
  expect(screen.getByRole("form", { name: "Comment form" })).not.toHaveAttribute(
    "data-dismissible",
  );
  expect(screen.getByRole("form", { name: "Reply form" })).toHaveAttribute("data-dismissible");
});

// A form that is sending has text, which keeps it open by itself. This is the check behind that.
it.each([
  [false, 1],
  [true, 0],
])("Escape in a form with nothing to lose, while sending: %s", (loading, closes) => {
  const onCancel = vi.fn();
  render(
    <CommentFormLayout
      label="Form"
      bodyLabel="Body"
      body=""
      onBodyChange={vi.fn()}
      maxCommentLength={100}
      actions={null}
      loading={loading}
      errorMsg={null}
      onSubmit={vi.fn()}
      onCancel={onCancel}
      pristine
    />,
  );
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Body" }), { key: "Escape" });
  expect(onCancel).toHaveBeenCalledTimes(closes);
});

describe("a press that starts while the comment form has focus", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const press = (button = 0) => fireEvent.mouseDown(document.body, { button });
  const settle = () => act(() => vi.runAllTimers());

  function focusForm(onCancel?: () => void) {
    render(
      <CommentFormLayout
        label="Form"
        bodyLabel="Body"
        body=""
        onBodyChange={vi.fn()}
        maxCommentLength={100}
        actions={null}
        loading={false}
        errorMsg={null}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );
    act(() => screen.getByRole("textbox").focus());
    return screen.getByRole("form");
  }

  it("holds it open until the click has landed", () => {
    const form = focusForm();
    press();
    act(() => screen.getByRole("textbox").blur());
    settle();
    expect(form).toHaveAttribute("data-held-open");

    fireEvent.mouseUp(document.body);
    fireEvent.click(document.body);
    expect(form).toHaveAttribute("data-held-open");

    settle();
    expect(form).not.toHaveAttribute("data-held-open");
  });

  it.each([
    ["the pointer moves with no button down", () => fireEvent.mouseMove(document, { buttons: 0 })],
    ["the press is cancelled", () => fireEvent(document, new Event("pointercancel"))],
    ["the window loses focus", () => fireEvent.blur(window)],
  ])("lets go without a release when %s", (_, end) => {
    const form = focusForm();
    press();
    fireEvent.mouseMove(document, { buttons: 1 });
    settle();
    expect(form).toHaveAttribute("data-held-open");

    end();
    settle();
    expect(form).not.toHaveAttribute("data-held-open");
  });

  it("does not hold it open for another button", () => {
    const form = focusForm();
    press(2);
    expect(form).not.toHaveAttribute("data-held-open");
  });

  it("does not open it from rest", () => {
    const form = focusForm();
    act(() => screen.getByRole("textbox").blur());
    press();
    expect(form).not.toHaveAttribute("data-held-open");
  });

  it("does nothing to a form with Cancel", () => {
    const form = focusForm(vi.fn());
    press();
    expect(form).not.toHaveAttribute("data-held-open");
  });
});

// The form is shut to a guest too, so a reader never meets this second check.
it.each([undefined, {}, { allowAnonymous: false }])(
  "a guest's comment is refused with config %j",
  (config) => {
    const { result } = renderHook(
      () => useCommentInput({ initialInput: "Hello", defaultDisplayName: "Guest" }),
      {
        wrapper: ({ children }) => (
          <ThreadSpoolProvider adapter={lifecycleAdapter()} session={guest} config={config}>
            {children}
          </ThreadSpoolProvider>
        ),
      },
    );

    act(() => {
      expect(result.current.validateAll()).toBe(false);
    });
    expect(result.current.errorMsg).toBe("You must sign in to post a comment");
  },
);

it("a reply form closes through the callback its parent last gave it", async () => {
  const pending = deferred<CreatedComment>();
  const adapter: ThreadSpoolAdapter = lifecycleAdapter({ create: vi.fn(() => pending.promise) });
  const initial = vi.fn();
  const latest = vi.fn();

  const view = (onSuccess: () => void) => (
    <ThreadSpoolProvider adapter={adapter} session={guest} config={{ allowAnonymous: true }}>
      <DiscussionProvider value={{ discussionId: "A" }}>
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
          <ReplyForm parentId="root-1" onCancel={vi.fn()} onSuccess={onSuccess} />
        </DiscussionInteractionProvider>
      </DiscussionProvider>
    </ThreadSpoolProvider>
  );

  const { rerender } = render(view(initial));
  fireEvent.change(screen.getByRole("textbox", { name: "Reply" }), { target: { value: "Hello" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Sam" } });
  await act(async () => {
    fireEvent.submit(screen.getByRole("form"));
  });
  rerender(view(latest));
  await act(async () => pending.resolve({ comment: replyOne.comment }));

  expect(initial).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalledOnce();
});

function comment(id: string, text: string): CommentView {
  return {
    ...rootComment,
    directReplyCount: 0,
    comment: {
      ...rootComment.comment,
      id,
      body: { source: { value: text, mimeType: "text/plain" } },
    },
  };
}

it("opening or closing a form does not draw another comment's text again", async () => {
  const views = [comment("a", "Comment A"), comment("b", "Comment B")];
  const drawn: string[] = [];

  function Content({ comment }: { comment: CommentView["comment"] }) {
    drawn.push(comment.id);
    return <p>{comment.body.source.value}</p>;
  }

  render(
    <ThreadSpool
      adapter={lifecycleAdapter({ getRoots: async () => rootResult(views) })}
      discussionId="A"
      config={{ allowAnonymous: true }}
      components={{ CommentContent: Content }}
    />,
  );
  // The viewer's permissions have arrived once Edit shows.
  await screen.findAllByRole("button", { name: "Edit" });
  drawn.length = 0;

  fireEvent.click(screen.getAllByRole("button", { name: "Reply" })[0]!);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  // The opened comment's own text is drawn again, so an empty record cannot pass this.
  expect(drawn).toContain("a");
  expect(drawn).not.toContain("b");
});
