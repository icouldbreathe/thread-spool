import { makeViewer } from "../helpers/viewer";
import { noPostedReplies } from "@/react/ui/discussion/postedReplies";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "@/react/ui/discussion/DiscussionInteractionContext";
import type {
  AuthenticatedAuthor,
  CommentView,
  ThreadSpoolAdapter,
  ThreadSpoolConfig,
} from "@/core/types";
import { rootComment } from "../fixtures/comments";

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewer: vi.fn().mockResolvedValue(makeViewer({ windowSeconds: 3600 })),
    getRoots: vi.fn(),
    getReplies: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

interface WrapperProps {
  adapter: ThreadSpoolAdapter;
  discussionOwnerId?: string;
  config?: ThreadSpoolConfig;
  children: React.ReactNode;
}

function Wrapper({ adapter, discussionOwnerId, config, children }: WrapperProps) {
  return (
    <ThreadSpoolProvider
      adapter={adapter}
      session={{ sessionKey: "test-session", user: null }}
      config={{
        allowAnonymous: true,
        maxCommentLength: 1000,
        maxDisplayNameLength: 50,
        ...config,
      }}
    >
      <DiscussionProvider
        value={{
          discussionId: "demo-post",
          discussionOwnerId,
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

// What a reader sees of a card is in behavior/appearance.test.tsx.
describe("CommentCard", () => {
  function renderAccount(
    author: Partial<AuthenticatedAuthor> = {},
    { config, discussionOwnerId }: Pick<WrapperProps, "config" | "discussionOwnerId"> = {},
  ) {
    const view: CommentView = {
      ...rootComment,
      comment: {
        ...rootComment.comment,
        author: { kind: "authenticated", id: "account-7", displayName: "Ada", ...author },
      },
    };
    return render(
      <Wrapper adapter={createFakeAdapter()} config={config} discussionOwnerId={discussionOwnerId}>
        <CommentCard node={{ kind: "comment", view, replies: null }} />
      </Wrapper>,
    );
  }

  const avatarIn = (container: HTMLElement) =>
    container.querySelector(".thread-spool-avatar")!.firstElementChild!;

  it("is a div, so that a host's article styles leave it alone", () => {
    renderAccount();

    const article = screen.getByRole("article");
    expect(article.tagName).toBe("DIV");
    expect(article).toHaveClass("thread-spool-comment");
  });

  it.each([
    ["ada", "A"],
    ["  émile ", "É"],
    ["𝒶da", "𝒶"],
  ])("shows a signed-in author without a picture the initial of %j", (displayName, initial) => {
    const { container } = renderAccount({ displayName });

    expect(avatarIn(container)).toHaveTextContent(initial);
    expect(avatarIn(container).textContent).toBe(initial);
    expect(avatarIn(container).querySelector("svg")).toBeNull();
  });

  it.each([
    ["f", "0"],
    ["a", "1"],
    ["b", "2"],
    ["c", "3"],
    ["d", "4"],
    ["e", "5"],
  ])("takes the shade of account %j from its id", (id, shade) => {
    const { container } = renderAccount({ id });

    expect(avatarIn(container)).toHaveAttribute("data-shade", shade);
  });

  it("leads a profile with the provider's logo, as a mask that asks for nothing else", () => {
    const image = vi.fn();
    vi.stubGlobal("Image", image);
    renderAccount(
      { profiles: [{ provider: "gitlab", handle: "mona.l" }] },
      {
        config: {
          identityProviders: { gitlab: { label: "GitLab", iconUrl: "/icons/gitlab.svg" } },
        },
      },
    );

    const icon = screen.getByRole("img", { name: "GitLab" });
    expect(icon).not.toHaveAttribute("title");
    expect(icon.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(icon.firstElementChild).toHaveStyle({ maskImage: 'url("/icons/gitlab.svg")' });
    expect(icon.nextElementSibling?.textContent).toBe("mona.l");
    expect(image).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });

  it("takes a provider named like an object member as unlisted", () => {
    renderAccount({ profiles: [{ provider: "constructor", handle: "morgan.dev" }] });

    expect(screen.getByRole("img", { name: "constructor" }).querySelector("svg")).not.toBeNull();
  });

  it("marks the discussion owner where nothing else stands beside the name", () => {
    renderAccount({}, { config: { showGeneratedTag: false }, discussionOwnerId: "account-7" });

    expect(screen.getByText("Author")).toBeInTheDocument();
  });
});
