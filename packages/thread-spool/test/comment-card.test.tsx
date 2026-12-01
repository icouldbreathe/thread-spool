import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "@/react/ui/discussion/DiscussionInteractionContext";
import type {
  CommentView,
  ThreadSpoolAdapter,
  ThreadSpoolConfig,
  DiscussionOwner,
} from "@/core/types";
import { rootComment } from "./fixtures/comments";

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn().mockResolvedValue({
      identity: null,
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
  discussionOwner?: DiscussionOwner;
  config?: ThreadSpoolConfig;
  children: React.ReactNode;
}

function Wrapper({ adapter, discussionOwner, config, children }: WrapperProps) {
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
          discussionOwner,
        }}
      >
        <DiscussionInteractionProvider
          value={{
            onCommentCreated: vi.fn(),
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
  it("renders Edit and Delete buttons when viewer has canModerate policy", async () => {
    const adapter = createFakeAdapter({
      getViewerCommentPolicy: vi.fn().mockResolvedValue({
        identity: null,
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
        identity: { provider: "github", id: "root-author" },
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
        identity: { provider: "github", id: "root-author" },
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
        identity: { provider: "github", id: "other-user" },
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
        identity: null,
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
          identity: null,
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
        identity: null,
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

  it("renders Author badge when author identity matches discussionOwner", async () => {
    const adapter = createFakeAdapter();

    render(
      <Wrapper adapter={adapter} discussionOwner={{ provider: "github", id: "root-author" }}>
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.getByText("Author")).toBeInTheDocument();
  });

  it("does not render Author badge when discussionOwner does not match", async () => {
    const adapter = createFakeAdapter();

    render(
      <Wrapper adapter={adapter} discussionOwner={{ provider: "github", id: "someone-else" }}>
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
      <Wrapper adapter={adapter} discussionOwner={{ provider: "github", id: "root-author" }}>
        <CommentCard node={{ kind: "comment", view: guestComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.queryByText("Author")).not.toBeInTheDocument();
  });

  it("renders generic authenticated indicator for authenticated users not from github", async () => {
    const adapter = createFakeAdapter();
    const gitlabComment: CommentView = {
      comment: {
        id: "gitlab-1",
        parentId: null,
        author: {
          type: "authenticated",
          displayName: "GitLab User",
          identity: {
            provider: "gitlab",
            id: "gl-user",
          },
        },
        body: {
          source: { value: "From gitlab", mimeType: "text/markdown" },
        },
        timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
      },
      directReplyCount: 0,
    };

    render(
      <Wrapper adapter={adapter}>
        <CommentCard node={{ kind: "comment", view: gitlabComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.getByText("(Authenticated)")).toBeInTheDocument();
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
          identity: { provider: "github", id: "octocat" },
        },
        body: { source: { value: "From github", mimeType: "text/markdown" } },
        timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
      },
      directReplyCount: 0,
    };

    render(
      <Wrapper adapter={adapter}>
        <CommentCard node={{ kind: "comment", view: comment, replies: null }} />
      </Wrapper>,
    );

    const link = screen.getByRole("link", { name: "octocat" });
    expect(link).toHaveAttribute("href", "https://github.com/octocat");
    // Just before the handle, and nothing over the avatar.
    expect(link.previousElementSibling).toContainElement(
      screen.getByRole("img", { name: "GitHub logo" }),
    );
    expect(document.querySelector(".thread-spool-avatar [aria-label='GitHub logo']")).toBeNull();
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

    expect(screen.queryByRole("img", { name: "GitHub logo" })).not.toBeInTheDocument();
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
          identity: { provider: "github", id: "octocat" },
        },
        body: { source: { value: "By the owner", mimeType: "text/markdown" } },
        timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
      },
      directReplyCount: 0,
    };

    render(
      <Wrapper
        adapter={createFakeAdapter()}
        discussionOwner={{ provider: "github", id: "octocat" }}
        config={config}
      >
        <CommentCard node={{ kind: "comment", view: comment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.getByText("Mona Lisa")).toBeInTheDocument();
    expect(screen.getByRole("article")).toHaveAccessibleName("Mona Lisa");
    expect(screen.queryByRole("img", { name: "GitHub logo" }) !== null).toBe(shown.provider);
    expect(screen.queryByRole("link", { name: "octocat" }) !== null).toBe(shown.handle);
    expect(screen.queryByText("Author") !== null).toBe(shown.author);
  });
});
