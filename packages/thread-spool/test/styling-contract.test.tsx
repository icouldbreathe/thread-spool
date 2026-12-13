import { makeViewer } from "./helpers/viewer";
import { commentNode } from "./fixtures/comments";
import { rootResult } from "./fixtures/comments";
import forms from "@/react/ui/forms/forms.module.css";
import session from "@/react/ui/session/session.module.css";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { CachedDiscussion } from "./helpers/cache";
import {
  ThreadSpool,
  ThreadSpoolProvider,
  type CommentContentProps,
  type SignInPromptProps,
  type ThreadSpoolAdapter,
} from "@/index";
import { rootComment, replyOne } from "./fixtures/comments";

function fakeAdapter(): ThreadSpoolAdapter {
  return {
    getViewer: vi
      .fn()
      .mockResolvedValue(
        makeViewer({ id: "root-author", moderator: true, windowSeconds: 60 * 60 * 24 * 365 }),
      ),
    getRootComments: vi
      .fn()
      .mockResolvedValue(
        rootResult([rootComment], 1, 1, { items: [commentNode(replyOne)], continuation: null }),
      ),
    getReplies: vi.fn().mockResolvedValue({ items: [commentNode(replyOne)], continuation: null }),
    create: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
    update: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
    delete: vi.fn(),
  };
}

const classes = {
  root: "host-root",
  comment: "host-comment",
  form: "host-form",
  reply: "host-reply",
};

function expectLocalReferences(root: HTMLElement) {
  const allIds = Array.from(document.querySelectorAll("[id]")).map((e) => e.id);
  expect(new Set(allIds).size).toBe(allIds.length);

  for (const element of root.querySelectorAll(
    "[aria-describedby], [aria-labelledby], label[for]",
  )) {
    const ids = [
      element.getAttribute("aria-describedby"),
      element.getAttribute("aria-labelledby"),
      element.getAttribute("for"),
    ]
      .filter(Boolean)
      .join(" ")
      .split(/\s+/);
    for (const id of ids) {
      const target = document.getElementById(id);
      expect(target, `Missing reference ${id}`).not.toBeNull();
      expect(root.contains(target), `Reference ${id} escaped its instance`).toBe(true);
    }
  }
}

// These integration cases render multiple full discussions. Concurrent jsdom
// workers can exceed Vitest's 5s unit-test budget on the supported local setup.
vi.setConfig({ testTimeout: 15000 });

describe("presentation customization through the public entry", () => {
  it("composes hooks and all replacement props in self-contained mode", async () => {
    const content = vi.fn();
    const prompt = vi.fn();
    const onSignIn = vi.fn();
    function Content(props: CommentContentProps) {
      content(props);
      return <div className={props.className}>{props.comment.body.source.value}</div>;
    }
    function Prompt(props: SignInPromptProps) {
      prompt(props);
      return (
        <aside className={props.className}>
          <button onClick={props.onSignIn}>Host sign in</button>
        </aside>
      );
    }
    const { container } = render(
      <ThreadSpool
        adapter={fakeAdapter()}
        session={{ sessionKey: null, user: null, onSignIn }}
        discussionId="one"
        config={{ allowAnonymous: true }}
        classNames={classes}
        components={{ CommentContent: Content, SignInPrompt: Prompt }}
      />,
    );

    // Root and batched-reply loading are separate readiness stages; each keeps
    // its normal condition timeout under concurrent jsdom workers.
    await screen.findByText("Root comment");
    await screen.findByText("First reply");
    expect(container.querySelector("section")).toHaveClass("thread-spool-root", "host-root");
    expect(container.querySelectorAll(".thread-spool-comment.host-comment")).toHaveLength(2);
    expect(container.querySelector("li.thread-spool-reply")).toHaveClass("host-reply");
    expect(container.querySelector("form")).toHaveClass("thread-spool-form", "host-form");
    expect(container.querySelector(`.${forms.region}`)).not.toHaveClass("host-form");
    expect(content).toHaveBeenCalledWith({
      comment: rootComment.comment,
      className: expect.stringContaining("thread-spool-prose"),
    });
    expect(prompt).toHaveBeenCalledWith({ onSignIn, className: session.signIn });
    fireEvent.click(screen.getByRole("button", { name: "Host sign in" }));
    expect(onSignIn).toHaveBeenCalledOnce();
  });

  it.each([
    [0, "edit"],
    [0, "reply"],
    [1, "edit"],
    [1, "reply"],
  ] as const)(
    "keeps labels and descriptions local in mode %s through %s forms",
    async (index, operation) => {
      const adapter = fakeAdapter();
      const { container } = render(
        <>
          <ThreadSpool
            adapter={adapter}
            session={{ sessionKey: null, user: null }}
            discussionId="direct"
            config={{ allowAnonymous: true }}
            classNames={classes}
          />
          <ThreadSpoolProvider
            adapter={adapter}
            session={{ sessionKey: null, user: null }}
            config={{ allowAnonymous: true }}
          >
            <ThreadSpool discussionId="external" classNames={classes} />
          </ThreadSpoolProvider>
        </>,
      );
      await waitFor(() => expect(screen.getAllByText("Root comment")).toHaveLength(2));
      await waitFor(() => expect(screen.getAllByText("First reply")).toHaveLength(2));
      const roots = Array.from(container.querySelectorAll<HTMLElement>(".thread-spool-root"));
      roots.forEach(expectLocalReferences);
      const root = roots[index];
      expectLocalReferences(root);
      const buttons = within(root);
      if (operation === "edit") {
        fireEvent.click(buttons.getAllByRole("button", { name: "Edit" })[0]);
        const form = await buttons.findByRole("form", { name: "Edit form" });
        expect(form).toHaveClass("thread-spool-form", "host-form");
        expectLocalReferences(root);
        fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
      } else {
        fireEvent.click(buttons.getAllByRole("button", { name: "Reply" })[0]);
        const replyForm = await buttons.findByRole("form", { name: "Reply form" });
        expect(replyForm).toHaveClass("thread-spool-form", "host-form");
        expectLocalReferences(root);
        fireEvent.click(within(replyForm).getByRole("button", { name: "Reply" }));
        fireEvent.change(within(replyForm).getByLabelText("Reply"), {
          target: { value: "Reply content" },
        });
        fireEvent.click(within(replyForm).getByRole("button", { name: "Reply" }));
        await buttons.findByRole("alert");
      }
      expectLocalReferences(root);
      roots.forEach(expectLocalReferences);
    },
  );

  // The feed's own list comes first; replies nest their own lists inside it.
  const feedList = () => screen.getAllByRole("list")[0];

  it("keeps cached comments visible and stays quiet during a background refresh", async () => {
    const adapter = fakeAdapter();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const page = rootResult([rootComment], 1);
    let finish: (value: typeof page) => void = () => {};
    const pending = new Promise<typeof page>((resolve) => {
      finish = resolve;
    });
    const getRootComments = vi.fn().mockResolvedValueOnce(page).mockReturnValueOnce(pending);
    adapter.getRootComments = getRootComments;
    render(<CachedDiscussion adapter={adapter} queryClient={queryClient} discussionId="refresh" />);
    await screen.findByText("Root comment");
    act(() => {
      void queryClient.refetchQueries({ queryKey: ["comments", "refresh"] });
    });
    await waitFor(() => expect(getRootComments).toHaveBeenCalledTimes(2));
    // The comments shown are already current, so a refetch of them is not a wait.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(feedList()).not.toHaveAttribute("aria-busy");
    expect(screen.getByText("Root comment")).toBeInTheDocument();
    await act(async () => {
      finish(page);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it.each(["page", "sort"] as const)(
    "carries a %s change on the control that asked for it",
    async (change) => {
      const adapter = fakeAdapter();
      const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const first = rootResult([rootComment], 1, 20);
      let finish: (value: typeof first) => void = () => {};
      const pending = new Promise<typeof first>((resolve) => {
        finish = resolve;
      });
      adapter.getRootComments = vi.fn().mockResolvedValueOnce(first).mockReturnValueOnce(pending);
      render(
        <CachedDiscussion adapter={adapter} queryClient={queryClient} discussionId="navigate" />,
      );
      await screen.findByText("Root comment");
      const nav = screen.getByRole("navigation", { name: "Comment navigation" });
      const sort = within(nav).getByRole("combobox", { name: "Sort comments" });
      const pageButton = (name: string) => within(nav).getByRole("button", { name });
      // The sort mark sits on the icon beside the select that asked for it.
      const sortMark = () => sort.parentElement!.querySelector("[data-busy]");
      if (change === "page") fireEvent.click(pageButton("2"));
      else fireEvent.change(sort, { target: { value: "oldest" } });

      // Only the control that asked carries the mark: a sort change also resets
      // the page, but page 1 is not what the reader picked.
      if (change === "page") {
        await waitFor(() => expect(pageButton("2")).toHaveAttribute("data-busy"));
        expect(sortMark()).toBeNull();
      } else {
        await waitFor(() => expect(sortMark()).not.toBeNull());
        expect(pageButton("1")).not.toHaveAttribute("data-busy");
      }
      expect(screen.getByRole("status")).toHaveTextContent("Updating comments");
      expect(feedList()).toHaveAttribute("aria-busy", "true");
      // The previous page stays readable until the new one arrives.
      expect(screen.getByText("Root comment")).toBeInTheDocument();

      await act(async () => {
        finish(rootResult([rootComment], change === "page" ? 2 : 1, 20));
      });
      await waitFor(() => expect(screen.getByRole("status")).toBeEmptyDOMElement());
      expect(nav.querySelector("[data-busy]")).toBeNull();
      expect(feedList()).not.toHaveAttribute("aria-busy");
    },
  );

  it("preserves defaults without overrides in independent roots", async () => {
    const { container } = render(
      <>
        <ThreadSpool
          adapter={fakeAdapter()}
          discussionId="default-one"
          session={{ sessionKey: null, user: null, onSignIn: () => {} }}
        />
        <ThreadSpool adapter={fakeAdapter()} discussionId="default-two" />
      </>,
    );
    await waitFor(() => expect(screen.getAllByText("Root comment")).toHaveLength(2));
    const roots = Array.from(container.querySelectorAll<HTMLElement>(".thread-spool-root"));
    expect(roots[0].querySelector("img[loading=lazy]")).toHaveAttribute(
      "src",
      rootComment.comment.author.kind === "authenticated"
        ? rootComment.comment.author.avatarUrl
        : "",
    );
    expect(roots[0].querySelector(".thread-spool-prose p")).toHaveTextContent("Root comment");
    expect(within(roots[0]).getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    roots.forEach(expectLocalReferences);
    expect(container.innerHTML).not.toMatch(/class="[^"]*\bundefined\b/);
  });
});
