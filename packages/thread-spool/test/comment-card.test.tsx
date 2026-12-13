import { noPostedReplies } from "@/react/ui/discussion/postedReplies";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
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
import { rootComment } from "./fixtures/comments";

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn().mockResolvedValue({
      viewerId: null,
      canModerate: false,
      editWindowSeconds: 3600,
    }),
    getRootComments: vi.fn(),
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
      session={{ sessionKey: "test-session", viewer: null }}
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

describe("CommentCard affordances & UI wiring", () => {
  it("gives the time element a machine-readable datetime whatever form the adapter's timestamp takes", () => {
    const view: CommentView = {
      ...rootComment,
      comment: {
        ...rootComment.comment,
        timestamps: { createdAt: "July 4, 2026 10:30 UTC" },
      },
    };
    const { container } = render(
      <Wrapper adapter={createFakeAdapter()}>
        <CommentCard node={{ kind: "comment", view, replies: null }} />
      </Wrapper>,
    );
    expect(container.querySelector("time")).toHaveAttribute("datetime", "2026-07-04T10:30:00.000Z");
  });

  it("renders Edit and Delete buttons when viewer has canModerate policy", async () => {
    const adapter = createFakeAdapter({
      getViewerCommentPolicy: vi.fn().mockResolvedValue({
        viewerId: null,
        canModerate: true,
        editWindowSeconds: 3600,
      }),
    });

    render(
      <Wrapper adapter={adapter}>
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    expect(await screen.findByRole("button", { name: "Edit" })).toBeInTheDocument();
    const deleteButton = await screen.findByRole("button", { name: "Delete" });
    expect(deleteButton).toBeInTheDocument();
  });

  it("renders Edit and Delete buttons when viewer is the comment author within edit window", async () => {
    const recentComment: CommentView = {
      ...rootComment,
      comment: {
        ...rootComment.comment,
        timestamps: {
          createdAt: new Date().toISOString(),
        },
      },
    };

    const adapter = createFakeAdapter({
      getViewerCommentPolicy: vi.fn().mockResolvedValue({
        viewerId: "root-author",
        canModerate: false,
        editWindowSeconds: 3600,
      }),
    });

    render(
      <Wrapper adapter={adapter}>
        <CommentCard node={{ kind: "comment", view: recentComment, replies: null }} />
      </Wrapper>,
    );

    expect(await screen.findByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("does not render Edit or Delete buttons for the author outside the edit window", async () => {
    const expiredComment: CommentView = {
      ...rootComment,
      comment: {
        ...rootComment.comment,
        timestamps: {
          createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        },
      },
    };

    const adapter = createFakeAdapter({
      getViewerCommentPolicy: vi.fn().mockResolvedValue({
        viewerId: "root-author",
        canModerate: false,
        editWindowSeconds: 3600,
      }),
    });

    render(
      <Wrapper adapter={adapter}>
        <CommentCard node={{ kind: "comment", view: expiredComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("does not render Edit or Delete buttons for unauthorized viewer", async () => {
    const adapter = createFakeAdapter({
      getViewerCommentPolicy: vi.fn().mockResolvedValue({
        viewerId: "other-user",
        canModerate: false,
        editWindowSeconds: 3600,
      }),
    });

    render(
      <Wrapper adapter={adapter}>
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    await waitFor(() => expect(adapter.getViewerCommentPolicy).toHaveBeenCalled());

    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("invokes adapter delete once the deletion is confirmed", async () => {
    const adapter = createFakeAdapter({
      getViewerCommentPolicy: vi.fn().mockResolvedValue({
        viewerId: null,
        canModerate: true,
        editWindowSeconds: 3600,
      }),
      delete: vi.fn().mockResolvedValue(undefined),
    });

    render(
      <Wrapper adapter={adapter}>
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    const deleteButton = await screen.findByRole("button", { name: "Delete" });
    fireEvent.click(deleteButton);

    const confirm = within(screen.getByRole("form", { name: "Delete comment" }));
    expect(confirm.getByText("Delete this comment?")).toBeInTheDocument();
    expect(adapter.delete).not.toHaveBeenCalled();
    fireEvent.click(confirm.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(adapter.delete).toHaveBeenCalledWith({
        discussionId: "demo-post",
        commentId: rootComment.comment.id,
      });
    });
  });

  it.each(["Cancel", "Escape"])(
    "leaves the comment alone and returns focus after %s",
    async (way) => {
      const adapter = createFakeAdapter({
        getViewerCommentPolicy: vi.fn().mockResolvedValue({
          viewerId: null,
          canModerate: true,
          editWindowSeconds: 3600,
        }),
      });

      render(
        <Wrapper adapter={adapter}>
          <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
        </Wrapper>,
      );

      fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
      const form = screen.getByRole("form", { name: "Delete comment" });
      const cancel = within(form).getByRole("button", { name: "Cancel" });
      // The safe choice has focus, and says what it is answering.
      expect(cancel).toHaveFocus();
      expect(cancel).toHaveAccessibleDescription("Delete this comment?");

      if (way === "Cancel") fireEvent.click(cancel);
      // Cancelled: a dialog around the discussion stays open.
      else expect(fireEvent.keyDown(cancel, { key: "Escape" })).toBe(false);

      expect(screen.queryByRole("form", { name: "Delete comment" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
      expect(adapter.delete).not.toHaveBeenCalled();
    },
  );

  it("shows a failed deletion in the confirmation and drops it on Cancel", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = createFakeAdapter({
      getViewerCommentPolicy: vi.fn().mockResolvedValue({
        viewerId: null,
        canModerate: true,
        editWindowSeconds: 3600,
      }),
      delete: vi.fn().mockRejectedValue(new Error("private detail")),
    });

    render(
      <Wrapper adapter={adapter}>
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    const form = screen.getByRole("form", { name: "Delete comment" });
    fireEvent.click(within(form).getByRole("button", { name: "Delete" }));

    expect(await within(form).findByRole("alert")).toHaveTextContent(
      "Something went wrong while deleting the comment.",
    );
    // The question stays, and the buttons are described by it and by the failure.
    expect(within(form).getByText("Delete this comment?")).toBeInTheDocument();
    expect(within(form).getByRole("button", { name: "Cancel" })).toHaveAccessibleDescription(
      /^Delete this comment\? Something went wrong while deleting the comment\./,
    );
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    // The same button tries again.
    await waitFor(() => expect(within(form).getByRole("button", { name: "Delete" })).toBeEnabled());

    fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("renders Author badge when author identity matches discussionOwnerId", async () => {
    const adapter = createFakeAdapter();

    render(
      <Wrapper adapter={adapter} discussionOwnerId="root-author">
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.getByText("Author")).toBeInTheDocument();
  });

  it("does not render Author badge when discussionOwnerId does not match", async () => {
    const adapter = createFakeAdapter();

    render(
      <Wrapper adapter={adapter} discussionOwnerId="someone-else">
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.queryByText("Author")).not.toBeInTheDocument();
  });

  it("does not render Author badge for guest users even if name matches", async () => {
    const adapter = createFakeAdapter();
    const guestComment: CommentView = {
      comment: {
        id: "guest-1",
        parentId: null,
        author: {
          type: "guest",
          displayName: "root-author",
        },
        body: {
          source: { value: "Guest msg", mimeType: "text/markdown" },
        },
        timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
      },
      directReplyCount: 0,
    };

    render(
      <Wrapper adapter={adapter} discussionOwnerId="root-author">
        <CommentCard node={{ kind: "comment", view: guestComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.queryByText("Author")).not.toBeInTheDocument();
  });

  it("is an article named by its author, whose name describes the actions", () => {
    render(
      <Wrapper adapter={createFakeAdapter()}>
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    const article = screen.getByRole("article", { name: "Root Author" });
    expect(article.tagName).toBe("DIV");
    expect(article).toHaveClass("thread-spool-comment");
    expect(screen.getByRole("button", { name: "Reply" })).toHaveAccessibleDescription(
      "Root Author",
    );
  });

  it("offers no Reply to a signed-out reader when guests cannot post", () => {
    render(
      <Wrapper adapter={createFakeAdapter()} config={{ allowAnonymous: false }}>
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.queryByRole("button", { name: "Reply" })).toBeNull();
  });

  it("names a deleted comment's article for what stands in its place", () => {
    render(
      <Wrapper adapter={createFakeAdapter()}>
        <CommentCard
          node={{
            kind: "tombstone",
            id: "gone",
            parentId: null,
            directReplyCount: 0,
            replies: null,
          }}
        />
      </Wrapper>,
    );

    expect(screen.getByRole("article", { name: "Deleted comment" })).toBeInTheDocument();
  });

  it.each([undefined, "https://example.com/avatar.png"])(
    "leaves the default avatar (image %s) to the name beside it",
    (avatarUrl) => {
      const view: CommentView = {
        ...rootComment,
        comment: {
          ...rootComment.comment,
          author: avatarUrl
            ? {
                type: "authenticated",
                displayName: "Ada",
                id: "ada",
                profiles: [{ provider: "github", handle: "ada" }],
                avatarUrl,
              }
            : { type: "guest", displayName: "Ada" },
        },
      };

      const { container } = render(
        <Wrapper
          adapter={createFakeAdapter()}
          config={{ showSignedInMark: false, profiles: "none" }}
        >
          <CommentCard node={{ kind: "comment", view, replies: null }} />
        </Wrapper>,
      );

      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      const avatar = container.querySelector(".thread-spool-avatar")?.firstElementChild;
      if (avatarUrl) expect(avatar).toHaveAttribute("alt", "");
      else expect(avatar).toHaveAttribute("aria-hidden", "true");
    },
  );

  const signedInView = (displayName: string, avatarUrl?: string): CommentView => ({
    ...rootComment,
    comment: {
      ...rootComment.comment,
      author: {
        type: "authenticated",
        displayName,
        id: "ada",
        profiles: [{ provider: "github", handle: "ada" }],
        avatarUrl,
      },
    },
  });
  const card = (view: CommentView, adapter: ThreadSpoolAdapter) => (
    <Wrapper adapter={adapter}>
      <CommentCard node={{ kind: "comment", view, replies: null }} />
    </Wrapper>
  );
  const avatarIn = (container: HTMLElement) =>
    container.querySelector(".thread-spool-avatar")!.firstElementChild!;

  it.each([
    ["ada", "A"],
    ["  émile ", "É"],
    ["𝒶da", "𝒶"],
  ])("shows a signed-in author without a picture the initial of %j", (displayName, initial) => {
    const { container } = render(card(signedInView(displayName), createFakeAdapter()));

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

  it.each(["Ada Lovelace", "Ada King"])("keeps the shade of an account named %s", (displayName) => {
    const { container } = renderAccount({ id: "b", displayName });

    expect(avatarIn(container)).toHaveAttribute("data-shade", "2");
  });

  it("shows a guest the guest mark rather than an initial", () => {
    const view: CommentView = {
      ...rootComment,
      comment: { ...rootComment.comment, author: { type: "guest", displayName: "Ada" } },
    };

    const { container } = render(card(view, createFakeAdapter()));

    expect(avatarIn(container).querySelector("svg")).not.toBeNull();
    expect(avatarIn(container).textContent).toBe("");
    // Guests share the plain accent.
    expect(avatarIn(container)).not.toHaveAttribute("data-shade");
  });

  it("falls back to the initial when a picture fails, and tries a new picture", () => {
    const adapter = createFakeAdapter();
    const { container, rerender } = render(
      card(signedInView("Ada", "https://example.com/gone.png"), adapter),
    );

    fireEvent.error(avatarIn(container));

    expect(avatarIn(container).tagName).not.toBe("IMG");
    expect(avatarIn(container)).toHaveTextContent("A");

    rerender(card(signedInView("Ada", "https://example.com/new.png"), adapter));

    expect(avatarIn(container)).toHaveAttribute("src", "https://example.com/new.png");
  });

  const guestView = (avatarUrl?: string): CommentView => ({
    ...rootComment,
    comment: {
      ...rootComment.comment,
      author: { type: "guest", displayName: "Ada", avatarUrl },
    },
  });
  const own = "https://example.com/own.png";
  const stand = {
    defaultAuthenticatedAvatarUrl: "https://example.com/member.png",
    defaultGuestAvatarUrl: "https://example.com/guest.png",
  };
  const kinds = [
    [
      "authenticated",
      (url?: string) => signedInView("Ada", url),
      stand.defaultAuthenticatedAvatarUrl,
    ],
    ["guest", guestView, stand.defaultGuestAvatarUrl],
  ] as const;

  it.each(kinds)(
    "shows %s authors their picture, then the host's default, then the library's",
    (_kind, view, fallback) => {
      const { container } = render(
        <Wrapper adapter={createFakeAdapter()} config={stand}>
          <CommentCard node={{ kind: "comment", view: view(own), replies: null }} />
        </Wrapper>,
      );

      expect(avatarIn(container)).toHaveAttribute("src", own);
      fireEvent.error(avatarIn(container));
      expect(avatarIn(container)).toHaveAttribute("src", fallback);
      fireEvent.error(avatarIn(container));
      expect(avatarIn(container).tagName).toBe("SPAN");
    },
  );

  it.each(kinds)(
    "gives %s authors without a picture the host's default",
    (_kind, view, fallback) => {
      const { container } = render(
        <Wrapper adapter={createFakeAdapter()} config={stand}>
          <CommentCard node={{ kind: "comment", view: view(), replies: null }} />
        </Wrapper>,
      );

      expect(avatarIn(container)).toHaveAttribute("src", fallback);
    },
  );

  it("shows a guest's picture without any default set", () => {
    const { container } = render(card(guestView(own), createFakeAdapter()));

    expect(avatarIn(container)).toHaveAttribute("src", own);
    fireEvent.error(avatarIn(container));
    expect(avatarIn(container).querySelector("svg")).not.toBeNull();
  });

  const github = { provider: "github", handle: "octocat", url: "https://github.com/octocat" };
  const gitlab = { provider: "gitlab", handle: "mona.l" };
  const withLogos = {
    github: { label: "GitHub", iconUrl: "/icons/github.svg" },
    gitlab: { label: "GitLab", iconUrl: "/icons/gitlab.svg" },
  };

  function renderAccount(
    author: Partial<AuthenticatedAuthor> = {},
    { config, discussionOwnerId }: Pick<WrapperProps, "config" | "discussionOwnerId"> = {},
  ) {
    const view: CommentView = {
      ...rootComment,
      comment: {
        ...rootComment.comment,
        author: { type: "authenticated", id: "account-7", displayName: "Ada", ...author },
      },
    };
    return render(
      <Wrapper adapter={createFakeAdapter()} config={config} discussionOwnerId={discussionOwnerId}>
        <CommentCard node={{ kind: "comment", view, replies: null }} />
      </Wrapper>,
    );
  }

  it.each([
    ["no profiles", {}],
    ["profiles", { profiles: [github, gitlab] }],
  ])("marks an account with %s as signed in, after its name", (_name, author) => {
    renderAccount(author);

    const mark = screen.getByRole("img", { name: "Signed in" });
    expect(mark).toHaveAttribute("title", "Signed in");
    expect(mark.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("Ada").nextElementSibling).toBe(mark);
    expect(screen.getByRole("article")).toHaveAccessibleName("Ada");
  });

  it("draws the host's own signed-in mark as a mask", () => {
    renderAccount({}, { config: { signedInMarkUrl: "/icons/member.svg" } });

    const mark = screen.getByRole("img", { name: "Signed in" });
    expect(mark.querySelector("svg")).toBeNull();
    expect(mark.firstElementChild).toHaveStyle({ maskImage: 'url("/icons/member.svg")' });
  });

  it("hides the signed-in mark when asked", () => {
    renderAccount({ profiles: [github] }, { config: { showSignedInMark: false } });

    expect(screen.queryByRole("img", { name: "Signed in" })).toBeNull();
    expect(screen.getByText("octocat")).toBeInTheDocument();
  });

  it("shows every profile in the order sent, linking those with a URL", () => {
    const { container } = renderAccount(
      { profiles: [gitlab, github] },
      { config: { identityProviders: withLogos } },
    );

    expect(container.textContent).toMatch(/mona\.l.*octocat/);
    // The stylesheet is not loaded here, so nothing yet sets the two words apart.
    const link = screen.getByRole("link", { name: /^GitHub\s*octocat$/ });
    expect(link).toHaveAttribute("href", "https://github.com/octocat");
    expect(link).toHaveAttribute("title", "octocat on GitHub");
    expect(screen.getByText("mona.l").closest("a")).toBeNull();
    expect(screen.queryByText(/^#/)).toBeNull();
  });

  it("leads a profile with the provider's logo, as a mask that asks for nothing else", () => {
    const image = vi.fn();
    vi.stubGlobal("Image", image);
    renderAccount({ profiles: [gitlab] }, { config: { identityProviders: withLogos } });

    const icon = screen.getByRole("img", { name: "GitLab" });
    expect(icon).not.toHaveAttribute("title");
    expect(icon.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(icon.firstElementChild).toHaveStyle({ maskImage: 'url("/icons/gitlab.svg")' });
    expect(icon.nextElementSibling?.textContent).toBe("mona.l");
    expect(image).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it.each([
    ["an unlisted provider", "acme", {}, "acme"],
    ["a provider named like an object member", "constructor", {}, "constructor"],
    [
      "a provider listed without a logo",
      "gitlab",
      { identityProviders: { gitlab: { label: "GitLab" } } },
      "GitLab",
    ],
  ])("leads the profile of %s with a globe", (_name, provider, config, label) => {
    renderAccount({ profiles: [{ provider, handle: "morgan.dev" }] }, { config });

    const icon = screen.getByRole("img", { name: label });
    expect(icon.querySelector("svg")).not.toBeNull();
    expect(icon.nextElementSibling?.textContent).toBe("morgan.dev");
    expect(icon.parentElement).toHaveAttribute("title", `morgan.dev on ${label}`);
  });

  it("shows only the first profile when asked", () => {
    renderAccount({ profiles: [gitlab, github] }, { config: { profiles: "first" } });

    expect(screen.getByText("mona.l")).toBeInTheDocument();
    expect(screen.queryByText("octocat")).toBeNull();
    expect(screen.queryByTitle("Automatic nickname")).toBeNull();
  });

  it.each([
    ["an account without profiles", {}, {}],
    ["an empty profile list", { profiles: [] }, {}],
    ["hidden profiles", { profiles: [github] }, { profiles: "none" as const }],
  ])("gives %s a generated tag", (_name, author, config) => {
    renderAccount(author, { config });

    const tag = screen.getByTitle("Automatic nickname");
    expect(tag.textContent).toMatch(/^#[a-z]{3,5}-[a-z]{3,5}$/);
    expect(tag).toHaveAttribute("dir", "ltr");
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText("octocat")).toBeNull();
    expect(screen.queryByText("account-7")).toBeNull();
  });

  it.each([true, false])(
    "shows the backend's tag as sent, whether or not tags are generated (%s)",
    (showGeneratedTag) => {
      renderAccount({ tag: "Member since 2019" }, { config: { showGeneratedTag } });

      expect(screen.getByText("Member since 2019")).toBeInTheDocument();
      expect(screen.queryByTitle("Automatic nickname")).toBeNull();
    },
  );

  it("shows a profile rather than the backend's tag", () => {
    renderAccount({ profiles: [github], tag: "Member since 2019" });

    expect(screen.getByText("octocat")).toBeInTheDocument();
    expect(screen.queryByText("Member since 2019")).toBeNull();
  });

  it("shows no tag when the host turns the generated one off", () => {
    renderAccount({}, { config: { showGeneratedTag: false }, discussionOwnerId: "account-7" });

    expect(screen.queryByTitle("Automatic nickname")).toBeNull();
    expect(screen.getByText("Author")).toBeInTheDocument();
  });

  it("keeps a handle left to right whatever surrounds it", () => {
    render(
      <div dir="rtl">
        <Wrapper adapter={createFakeAdapter()}>
          <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
        </Wrapper>
      </div>,
    );

    expect(screen.getByText("root-author")).toHaveAttribute("dir", "ltr");
  });

  it("shows a guest no mark, profile or tag", () => {
    render(
      <Wrapper adapter={createFakeAdapter()}>
        <CommentCard
          node={{
            kind: "comment",
            replies: null,
            view: {
              ...rootComment,
              comment: {
                ...rootComment.comment,
                author: { type: "guest", displayName: "Visitor" },
              },
            },
          }}
        />
      </Wrapper>,
    );

    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByTitle("Automatic nickname")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("marks the discussion owner by account id, not by handle", () => {
    renderAccount({ profiles: [github] }, { discussionOwnerId: "octocat" });
    expect(screen.queryByText("Author")).toBeNull();
  });

  it.each([true, false])("shows the Author mark as the host asks (%s)", (showAuthorBadge) => {
    renderAccount(
      { profiles: [github] },
      { config: { showAuthorBadge }, discussionOwnerId: "account-7" },
    );

    expect(screen.queryByText("Author") !== null).toBe(showAuthorBadge);
  });
});
