import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import { ThreadSpoolProvider } from "@/react/client/context/ThreadSpoolContext";
import { CommentActionProvider } from "@/react/client/context/CommentActionContext";
import type { CommentView, ThreadSpoolAdapter, DiscussionAuthorIdentity } from "@/core/types";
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
  discussionAuthorIdentity?: DiscussionAuthorIdentity;
  children: React.ReactNode;
}

function Wrapper({ adapter, discussionAuthorIdentity, children }: WrapperProps) {
  return (
    <ThreadSpoolProvider
      adapter={adapter}
      sessionKey="test-session"
      config={{
        allowAnonymous: true,
        maxCommentLength: 1000,
        maxDisplayNameLength: 50,
      }}
    >
      <CommentActionProvider
        value={{
          discussionId: "demo-post",
          discussionAuthorIdentity,
          onNewComment: vi.fn(),
          activeAction: null,
          setActiveAction: vi.fn(),
          highlightedCommentId: null,
        }}
      >
        {children}
      </CommentActionProvider>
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

  it("invokes adapter delete when Delete button is clicked", async () => {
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

    await waitFor(() => {
      expect(adapter.delete).toHaveBeenCalledWith({ commentId: rootComment.comment.id });
    });
  });

  it("triggers onDeleteClick prop when provided", async () => {
    const adapter = createFakeAdapter({
      getViewerCommentPolicy: vi.fn().mockResolvedValue({
        identity: null,
        canModerate: true,
        editWindowSeconds: 3600,
      }),
    });
    const onDeleteClick = vi.fn();

    render(
      <Wrapper adapter={adapter}>
        <CommentCard
          node={{ kind: "comment", view: rootComment, replies: null }}
          onDeleteClick={onDeleteClick}
        />
      </Wrapper>,
    );

    const deleteButton = await screen.findByRole("button", { name: "Delete" });
    fireEvent.click(deleteButton);

    expect(onDeleteClick).toHaveBeenCalled();
  });

  it("renders Author badge when author identity matches discussionAuthorIdentity", async () => {
    const adapter = createFakeAdapter();

    render(
      <Wrapper
        adapter={adapter}
        discussionAuthorIdentity={{ provider: "github", id: "root-author" }}
      >
        <CommentCard node={{ kind: "comment", view: rootComment, replies: null }} />
      </Wrapper>,
    );

    expect(screen.getByText("Author")).toBeInTheDocument();
  });

  it("does not render Author badge when discussionAuthorIdentity does not match", async () => {
    const adapter = createFakeAdapter();

    render(
      <Wrapper
        adapter={adapter}
        discussionAuthorIdentity={{ provider: "github", id: "someone-else" }}
      >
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
      <Wrapper
        adapter={adapter}
        discussionAuthorIdentity={{ provider: "github", id: "root-author" }}
      >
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
});
