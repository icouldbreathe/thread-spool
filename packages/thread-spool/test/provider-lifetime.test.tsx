import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider, type ThreadSpoolAdapter } from "@/index";
import { rootComment } from "./fixtures/comments";

function adapter(text: string, canModerate = false): ThreadSpoolAdapter {
  return {
    list: vi.fn().mockResolvedValue({ comments: [{ ...rootComment, directReplyCount: 0, comment: { ...rootComment.comment, body: { source: { value: text, mimeType: "text/plain" } } } }], page: 1, totalPages: 1 }),
    getViewerCommentPolicy: vi.fn().mockResolvedValue({ identity: null, canModerate, editWindowSeconds: 300 }),
    listFirstRepliesBatch: vi.fn().mockResolvedValue({}),
    create: vi.fn(), update: vi.fn(), delete: vi.fn(),
  };
}

describe("provider cache lifetime", () => {
  it("isolates identical discussion and session keys across providers and ignores a host cache", async () => {
    const hostClient = new QueryClient({ defaultOptions: { queries: { enabled: false } } });
    hostClient.setQueryData(["comments", "same", "newest", 1, 10], { comments: [rootComment], page: 1, totalPages: 1 });
    const { container } = render(<QueryClientProvider client={hostClient}>
      <ThreadSpool adapter={adapter("Backend A", true)} discussionId="same" />
      <ThreadSpoolProvider adapter={adapter("Backend B")} sessionKey={null}><ThreadSpool discussionId="same" /></ThreadSpoolProvider>
    </QueryClientProvider>);
    await screen.findByText("Backend A");
    await screen.findByText("Backend B");
    const sections = container.querySelectorAll("section");
    expect(await within(sections[0]).findByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(within(sections[1]).queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByText("Root comment")).toBeNull();
    hostClient.clear();
  });

  it("shares policy under one provider and changes sessions without rereading comments", async () => {
    const backend = adapter("Shared content");
    const policy = vi.mocked(backend.getViewerCommentPolicy);
    const guest = { identity: null, canModerate: false, editWindowSeconds: 300 };
    policy.mockResolvedValueOnce(guest).mockResolvedValueOnce({ ...guest, canModerate: true });
    const view = (sessionKey: string | null) => <ThreadSpoolProvider adapter={backend} sessionKey={sessionKey}>
      <ThreadSpool discussionId="one" /><ThreadSpool discussionId="two" />
    </ThreadSpoolProvider>;
    const { rerender } = render(view(null));
    await waitFor(() => expect(screen.getAllByText("Shared content")).toHaveLength(2));
    expect(policy).toHaveBeenCalledTimes(1);
    rerender(view("signed-in"));
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(2));
    expect(policy).toHaveBeenCalledTimes(2);
    expect(backend.list).toHaveBeenCalledTimes(2);
    rerender(view(null));
    await waitFor(() => expect(screen.queryAllByRole("button", { name: "Edit" })).toHaveLength(0));
    expect(policy).toHaveBeenCalledTimes(2);
    expect(backend.list).toHaveBeenCalledTimes(2);
  });

  it.each(["self-contained", "surrounding"])("retains data across adapter rerenders and resets on a keyed backend remount in %s mode", async mode => {
    const first = adapter("Backend A");
    const replacement = adapter("Backend B");
    const view = (backend: ThreadSpoolAdapter, key: string) => mode === "self-contained"
      ? <ThreadSpool key={key} adapter={backend} discussionId="same" />
      : <ThreadSpoolProvider key={key} adapter={backend} sessionKey={null}><ThreadSpool discussionId="same" /></ThreadSpoolProvider>;
    const { rerender } = render(view(first, "a"));
    await screen.findByText("Backend A");
    rerender(view({ ...first }, "a"));
    expect(screen.getByText("Backend A")).toBeInTheDocument();
    expect(first.list).toHaveBeenCalledTimes(1);
    rerender(view(replacement, "b"));
    await screen.findByText("Backend B");
    expect(screen.queryByText("Backend A")).toBeNull();
    expect(replacement.getViewerCommentPolicy).toHaveBeenCalledTimes(1);
    expect(replacement.list).toHaveBeenCalledTimes(1);
  });
});
