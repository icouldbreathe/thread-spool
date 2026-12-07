import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "@/react/ui/discussion/DiscussionInteractionContext";
import type {
  AuthorSignIn,
  CommentView,
  ThreadSpoolAdapter,
  ThreadSpoolConfig,
} from "@/core/types";
import { rootComment } from "./fixtures/comments";

const namedGithub = { github: { label: "GitHub" } };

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
      expect(adapter.delete).toHaveBeenCalledWith({ commentId: rootComment.comment.id });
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

  it("shows the provider and handle for authenticated users not from github", async () => {
    const adapter = createFakeAdapter();
    const gitlabComment: CommentView = {
      comment: {
        id: "gitlab-1",
        parentId: null,
        author: {
          type: "authenticated",
          displayName: "GitLab User",
          id: "gl-user",
          signIn: { provider: "gitlab", handle: "gl-user" },
        },
        body: {
          source: { value: "From gitlab", mimeType: "text/markdown" },
        },
        timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
      },
      directReplyCount: 0,
    };

    render(
      <Wrapper adapter={adapter} config={{ identityProviders: { gitlab: { label: "GitLab" } } }}>
        <CommentCard node={{ kind: "comment", view: gitlabComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.getByRole("img", { name: "GitLab" })).toBeInTheDocument();
    expect(screen.getByText("gl-user")).toBeInTheDocument();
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

  it("labels the provider beside the handle and links the handle to the profile", async () => {
    const adapter = createFakeAdapter();
    const comment: CommentView = {
      comment: {
        id: "gh-1",
        parentId: null,
        author: {
          type: "authenticated",
          displayName: "Mona Lisa",
          id: "octocat",
          signIn: {
            provider: "github",
            handle: "octocat",
            profileUrl: "https://github.com/octocat",
          },
        },
        body: { source: { value: "From github", mimeType: "text/markdown" } },
        timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
      },
      directReplyCount: 0,
    };

    render(
      <Wrapper
        adapter={adapter}
        config={{ identityProviders: namedGithub, providerBadgePlacement: "handle" }}
      >
        <CommentCard node={{ kind: "comment", view: comment, replies: null }} />
      </Wrapper>,
    );

    // The mark is part of the link, ahead of the handle, so the link names both. The
    // stylesheet is not loaded here, so nothing yet sets the two words apart.
    const link = screen.getByRole("link", { name: /^GitHub\s*octocat$/ });
    expect(link).toHaveAttribute("href", "https://github.com/octocat");
    expect(link).toHaveAttribute("title", "octocat on GitHub");
    expect(link.firstElementChild).toBe(screen.getByRole("img", { name: "GitHub" }));
    expect(screen.getByRole("img", { name: "GitHub" })).not.toHaveAttribute("title");
    expect(document.querySelector(".thread-spool-avatar [aria-label='GitHub']")).toBeNull();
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
                signIn: { provider: "github", handle: "ada" },
                avatarUrl,
              }
            : { type: "guest", displayName: "Ada" },
        },
      };

      const { container } = render(
        <Wrapper adapter={createFakeAdapter()} config={{ showProviderBadge: false }}>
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
        signIn: { provider: "github", handle: "ada" },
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
    ["Priya Raman", "0"],
    ["Ada Lovelace", "1"],
    [" Ada Lovelace ", "1"],
    ["Lena Fischer", "2"],
    ["Jonas Wirth", "3"],
    ["Morgan deVries", "4"],
    ["Zoe Martin", "5"],
  ])("takes the shade of %j from the name", (displayName, shade) => {
    const { container } = render(card(signedInView(displayName), createFakeAdapter()));

    expect(avatarIn(container)).toHaveAttribute("data-shade", shade);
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

  it("keeps the handle left to right whatever surrounds it", () => {
    render(
      <div dir="rtl">
        <Wrapper adapter={createFakeAdapter()}>
          <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
        </Wrapper>
      </div>,
    );

    expect(screen.getByText("root-author")).toHaveAttribute("dir", "ltr");
  });

  it("leaves a handle without a profile URL unlinked", () => {
    render(card(signedInView("Ada"), createFakeAdapter()));

    expect(screen.getByText("ada")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "ada" })).not.toBeInTheDocument();
  });

  it("shows no provider or handle for guests", async () => {
    const adapter = createFakeAdapter();
    const guest: CommentView = {
      comment: {
        id: "guest-2",
        parentId: null,
        author: { type: "guest", displayName: "Visitor" },
        body: { source: { value: "Guest msg", mimeType: "text/markdown" } },
        timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
      },
      directReplyCount: 0,
    };

    render(
      <Wrapper adapter={adapter}>
        <CommentCard node={{ kind: "comment", view: guest, replies: null }} />
      </Wrapper>,
    );

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByText("anonymous")).not.toBeInTheDocument();
  });

  it.each([
    [{}, { provider: true, handle: true, author: true }],
    [{ showProviderBadge: false }, { provider: false, handle: true, author: true }],
    [{ showHandle: false }, { provider: true, handle: false, author: true }],
    [{ showAuthorBadge: false }, { provider: true, handle: true, author: false }],
  ])("shows the header details that %o leaves on", (config, shown) => {
    const comment: CommentView = {
      comment: {
        id: "owner-1",
        parentId: null,
        author: {
          type: "authenticated",
          displayName: "Mona Lisa",
          id: "account-7",
          signIn: {
            provider: "github",
            handle: "octocat",
            profileUrl: "https://github.com/octocat",
          },
        },
        body: { source: { value: "By the owner", mimeType: "text/markdown" } },
        timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
      },
      directReplyCount: 0,
    };

    render(
      <Wrapper
        adapter={createFakeAdapter()}
        discussionOwnerId="account-7"
        config={{ identityProviders: namedGithub, ...config }}
      >
        <CommentCard node={{ kind: "comment", view: comment, replies: null }} />
      </Wrapper>,
    );

    const name = screen.getByText("Mona Lisa");
    // With no handle to lead, the mark follows the name without joining it.
    if (shown.provider && !shown.handle) {
      expect(name.nextElementSibling).toBe(screen.getByRole("img", { name: "GitHub" }));
    }
    expect(screen.getByRole("article")).toHaveAccessibleName("Mona Lisa");
    expect(screen.queryByRole("img", { name: "GitHub" }) !== null).toBe(shown.provider);
    expect(screen.queryByRole("link", { name: /octocat/ }) !== null).toBe(shown.handle);
    expect(screen.queryByText("Author") !== null).toBe(shown.author);
    expect(screen.queryByText("account-7")).toBeNull();
    // Hiding the mark leaves the tooltip naming the service the handle belongs to.
    if (shown.handle) {
      expect(screen.getByRole("link")).toHaveAttribute("title", "octocat on GitHub");
    }
  });

  it.each([
    ["handle", true],
    ["name", false],
  ] as const)("places the provider mark by the %s", (providerBadgePlacement, leadsHandle) => {
    render(
      <Wrapper
        adapter={createFakeAdapter()}
        config={{ identityProviders: namedGithub, providerBadgePlacement }}
      >
        <CommentCard
          node={{
            kind: "comment",
            replies: null,
            view: {
              comment: {
                id: "placement-1",
                parentId: null,
                author: {
                  type: "authenticated",
                  displayName: "Mona Lisa",
                  id: "octocat",
                  signIn: { provider: "github", handle: "octocat" },
                },
                body: { source: { value: "Hi", mimeType: "text/markdown" } },
                timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
              },
              directReplyCount: 0,
            },
          }}
        />
      </Wrapper>,
    );

    const mark = screen.getByRole("img", { name: "GitHub" });
    // Leading the handle, the mark stands in for its "@"; after the name, the "@" stays.
    expect(screen.getByText("Mona Lisa").nextElementSibling === mark).toBe(!leadsHandle);
    expect(mark.nextElementSibling?.textContent).toBe(leadsHandle ? "octocat" : undefined);
    expect(screen.getByText("octocat").className.includes("handleText")).toBe(!leadsHandle);
  });

  const accountView = (signIn?: AuthorSignIn): CommentView => ({
    ...rootComment,
    comment: {
      ...rootComment.comment,
      author: { type: "authenticated", id: "account-7", displayName: "Ada", signIn },
    },
  });

  it.each([
    ["no sign-in details", undefined, null],
    ["a provider and no handle", { provider: "email" }, "email"],
    [
      "a profile URL and no handle",
      { provider: "email", profileUrl: "https://example.com/ada" },
      "email",
    ],
  ])("shows no account id, handle or link for %s", (_name, signIn, mark) => {
    render(
      <Wrapper adapter={createFakeAdapter()} discussionOwnerId="account-7">
        <CommentCard node={{ kind: "comment", view: accountView(signIn), replies: null }} />
      </Wrapper>,
    );

    expect(screen.queryByRole("img")?.getAttribute("aria-label") ?? null).toBe(mark);
    expect(screen.queryByText("account-7")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Author")).toBeInTheDocument();
  });

  it("matches the discussion owner by account id, not by handle", () => {
    render(
      <Wrapper adapter={createFakeAdapter()} discussionOwnerId="ada">
        <CommentCard
          node={{
            kind: "comment",
            view: accountView({ provider: "github", handle: "ada" }),
            replies: null,
          }}
        />
      </Wrapper>,
    );

    expect(screen.queryByText("Author")).toBeNull();
  });

  function drawMark(provider: string, identityProviders: ThreadSpoolConfig["identityProviders"]) {
    render(
      <Wrapper adapter={createFakeAdapter()} config={{ identityProviders }}>
        <CommentCard
          node={{
            kind: "comment",
            replies: null,
            view: {
              comment: {
                id: "logo-1",
                parentId: null,
                author: {
                  type: "authenticated",
                  displayName: "Morgan",
                  id: "morgan.dev",
                  signIn: { provider, handle: "morgan.dev" },
                },
                body: { source: { value: "Hi", mimeType: "text/markdown" } },
                timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
              },
              directReplyCount: 0,
            },
          }}
        />
      </Wrapper>,
    );
    return screen.getByRole("article").querySelector('[role="img"]')!;
  }

  const gitlabWithLogo = (iconUrl: string) => ({ gitlab: { label: "GitLab", iconUrl } });

  it("draws the host's logo for a provider it names, as a mask that asks for nothing else", () => {
    const image = vi.fn();
    vi.stubGlobal("Image", image);
    const mark = drawMark("gitlab", gitlabWithLogo("/icons/gitlab.svg"));
    expect(mark).toHaveAccessibleName("GitLab");
    expect(mark.querySelector("svg")).toBeNull();
    expect(mark.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(mark.firstElementChild).toHaveStyle({ maskImage: 'url("/icons/gitlab.svg")' });
    expect(image).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it.each(["acme", "constructor"])("marks %s, which has no logo, with the library's", (name) => {
    const mark = drawMark(name, gitlabWithLogo("/icons/gitlab.svg"));
    // Unlisted, so named by its id.
    expect(mark).toHaveAccessibleName(name);
    expect(mark.querySelector("svg")).not.toBeNull();
  });
});
