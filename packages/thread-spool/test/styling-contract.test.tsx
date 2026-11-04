import { commentNode } from "./fixtures/comments";
import { rootResult } from "./fixtures/comments";
import forms from "@/react/ui/forms/forms.module.css";
import avatarStyles from "@/react/ui/comments/card/card.module.css";
import slideStyles from "@/react/ui/primitives/primitives.module.css";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { CachedDiscussion } from "./helpers/cache";
import {
  ThreadSpool,
  ThreadSpoolProvider,
  type AvatarProps,
  type CommentContentProps,
  type SignInPromptProps,
  type ThreadSpoolAdapter,
} from "@/index";
import InfoButton from "@/react/ui/primitives/InfoButton";
import { rootComment, replyOne } from "./fixtures/comments";

function fakeAdapter(): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn().mockResolvedValue({
      identity: { provider: "github", id: "root-author" },
      canModerate: true,
      editWindowSeconds: 60 * 60 * 24 * 365,
    }),
    getRootComments: vi
      .fn()
      .mockResolvedValue(
        rootResult([rootComment], 1, 1, { items: [commentNode(replyOne)], continuation: null }),
      ),
    getReplies: vi.fn().mockResolvedValue({ items: [commentNode(replyOne)], continuation: null }),
    create: vi.fn().mockResolvedValue(rootComment),
    update: vi.fn().mockResolvedValue(rootComment),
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
    const avatar = vi.fn();
    const content = vi.fn();
    const prompt = vi.fn();
    const onSignIn = vi.fn();
    function Avatar(props: AvatarProps) {
      avatar(props);
      return <span className={props.className}>Host avatar</span>;
    }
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
        sessionKey={null}
        discussionId="one"
        config={{ allowAnonymous: true }}
        classNames={classes}
        components={{ Avatar, CommentContent: Content, SignInPrompt: Prompt }}
        onSignIn={onSignIn}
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
    expect(avatar).toHaveBeenCalledWith(
      expect.objectContaining({
        author: rootComment.comment.author,
        size: 32,
        className: avatarStyles.avatar,
      }),
    );
    expect(avatar).toHaveBeenCalledWith(
      expect.objectContaining({ author: replyOne.comment.author }),
    );
    expect(content).toHaveBeenCalledWith({
      comment: rootComment.comment,
      className: expect.stringContaining("thread-spool-prose"),
    });
    expect(prompt).toHaveBeenCalledWith({ onSignIn, className: forms.signIn });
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
            sessionKey={null}
            discussionId="direct"
            config={{ allowAnonymous: true }}
            classNames={classes}
          />
          <ThreadSpoolProvider
            adapter={adapter}
            sessionKey={null}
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

  it("dismisses a root-owned tooltip when its content trigger becomes inert", async () => {
    function Content({ className }: CommentContentProps) {
      return (
        <div className={className}>
          <InfoButton>Content help</InfoButton>
        </div>
      );
    }
    const { container } = render(
      <ThreadSpool
        adapter={fakeAdapter()}
        discussionId="portal-collapse"
        components={{ CommentContent: Content }}
      />,
    );
    await screen.findByText("Root Author");
    const body = container.querySelector<HTMLElement>(".thread-spool-prose")!;
    fireEvent.click(within(body).getByRole("button", { name: "Information" }));
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip.closest(`.${slideStyles.content}`)).toBeNull();
    expect(tooltip.closest(".thread-spool-root")).toBe(
      container.querySelector(".thread-spool-root"),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  });

  it("keeps cached comments visible and announces a pending refresh", async () => {
    const adapter = fakeAdapter();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const page = rootResult([rootComment], 1);
    let finish: (value: typeof page) => void = () => {};
    const pending = new Promise<typeof page>((resolve) => {
      finish = resolve;
    });
    adapter.getRootComments = vi.fn().mockResolvedValueOnce(page).mockReturnValueOnce(pending);
    render(<CachedDiscussion adapter={adapter} queryClient={queryClient} discussionId="refresh" />);
    await screen.findByText("Root comment");
    act(() => {
      void queryClient.refetchQueries({ queryKey: ["comments", "refresh"] });
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Updating comments");
    expect(screen.getByText("Root comment")).toBeInTheDocument();
    await act(async () => {
      finish(page);
    });
    await waitFor(() => expect(screen.queryByText("Updating comments…")).not.toBeInTheDocument());
  });

  it("preserves defaults without overrides and portals each tooltip inside its own root", async () => {
    const { container } = render(
      <>
        <ThreadSpool adapter={fakeAdapter()} discussionId="default-one" onSignIn={() => {}} />
        <ThreadSpool adapter={fakeAdapter()} discussionId="default-two" />
      </>,
    );
    await waitFor(() => expect(screen.getAllByText("Root comment")).toHaveLength(2));
    const roots = Array.from(container.querySelectorAll<HTMLElement>(".thread-spool-root"));
    expect(roots[0].querySelector("img[loading=lazy]")).toHaveAttribute(
      "src",
      rootComment.comment.author.type === "authenticated"
        ? rootComment.comment.author.avatarUrl
        : "",
    );
    expect(roots[0].querySelector(".thread-spool-prose p")).toHaveTextContent("Root comment");
    expect(within(roots[0]).getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    for (const root of roots) {
      fireEvent.click(within(root).getByRole("button", { name: "Information" }));
      await waitFor(() => expect(root.querySelector('[role="tooltip"]')).not.toBeNull());
      expect(root.querySelector("[data-floating-ui-portal]")?.parentElement).toBe(root);
      await act(async () => {
        fireEvent.keyDown(document, { key: "Escape" });
      });
    }
    expect(container.innerHTML).not.toMatch(/class="[^"]*\bundefined\b/);
  });
});
