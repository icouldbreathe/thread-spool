import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createLegacyThreadSpoolAdapter as createAdapter,
  type CreateLegacyThreadSpoolAdapterOptions,
} from "@/adapters/fetch";
import { OperationError } from "@/core/errors";
import { rootComment, replyOne, replyTwo } from "../fixtures/legacyComments";

// jsdom uses Node's Request implementation, which requires absolute URLs.
function createLegacyThreadSpoolAdapter(options: CreateLegacyThreadSpoolAdapterOptions = {}) {
  return createAdapter({ endpoint: "https://example.com/api/comments", ...options });
}

function sentRequest(): Request {
  expect(fetch).toHaveBeenCalledTimes(1);
  const input = vi.mocked(fetch).mock.calls[0]?.[0];
  if (!(input instanceof Request)) throw new Error("Expected a validated request");
  return input;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("createLegacyThreadSpoolAdapter", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("lists a page of root comments against the legacy route and maps to CommentPage", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ comments: [rootComment], total_pages: 3 }));
    const api = createLegacyThreadSpoolAdapter();

    const page = await api.list({
      discussionId: "post-1",
      sortBy: "newest",
      page: 2,
      limit: 5,
    });

    const request = sentRequest();
    expect(request.url).toBe(
      "https://example.com/api/comments?post_slug=post-1&order=desc&page=2&limit=5",
    );
    expect(request.method).toBe("GET");
    expect(page).toEqual({
      comments: [
        expect.objectContaining({
          comment: expect.objectContaining({
            id: "root-1",
            body: expect.objectContaining({
              source: { value: "Root comment", mimeType: "text/markdown" },
              rendered: { value: "<p>Root comment</p>", mimeType: "text/html" },
            }),
          }),
          directReplyCount: 2,
        }),
      ],
      page: 2,
      totalPages: 3,
    });
  });

  it("groups a first-replies batch response by parent id and maps to CommentPage", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ comments: [replyOne, replyTwo], total_pages: 1 }),
    );
    const api = createLegacyThreadSpoolAdapter();

    const results = await api.listFirstRepliesBatch({
      discussionId: "post-1",
      parentIds: ["root-1", "root-2"],
      limit: 10,
    });

    const request = sentRequest();
    expect(request.url).toContain("parent_ids=root-1%2Croot-2");
    expect(request.method).toBe("GET");
    expect(results["root-1"]?.comments).toEqual([
      expect.objectContaining({
        comment: expect.objectContaining({ id: "reply-1" }),
        directReplyCount: 0,
      }),
      expect.objectContaining({
        comment: expect.objectContaining({ id: "reply-2" }),
      }),
    ]);
    expect(results["root-1"]?.page).toBe(1);
    expect(results["root-1"]?.totalPages).toBe(1);
    expect(results["root-2"]?.comments).toEqual([]);
  });

  it("creates a comment and maps the returned legacy DTO to CommentView", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ comment: rootComment }));
    const api = createLegacyThreadSpoolAdapter();

    const commentView = await api.create({
      discussionId: "post-1",
      draft: {
        author: { type: "guest", displayName: " Guest " },
        body: {
          source: {
            value: " Hello ",
            mimeType: "text/markdown",
          },
        },
        parentId: null,
      },
    });

    const request = sentRequest();
    expect(request.url).toBe("https://example.com/api/comments");
    expect(request.method).toBe("POST");
    expect(await request.json()).toEqual({
      post_slug: "post-1",
      content_markdown: "Hello",
      display_name: "Guest",
      parent_id: null,
    });
    expect(commentView.comment.id).toBe("root-1");
    expect(commentView.directReplyCount).toBe(2);
    expect(commentView.comment.body.source.value).toBe("Root comment");
    expect(commentView.comment.body.rendered?.value).toBe("<p>Root comment</p>");
  });

  it("updates a comment via PUT sending extracted draft value", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ comment: rootComment }));
    const api = createLegacyThreadSpoolAdapter();

    const commentView = await api.update({
      commentId: "root-1",
      draft: {
        body: {
          source: {
            value: " Edited ",
            mimeType: "text/markdown",
          },
        },
      },
    });

    const request = sentRequest();
    expect(request.url).toBe("https://example.com/api/comments");
    expect(request.method).toBe("PUT");
    expect(await request.json()).toEqual({ id: "root-1", content_markdown: "Edited" });
    expect(commentView.comment.id).toBe("root-1");
  });

  it("deletes a comment via DELETE", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({}));
    const api = createLegacyThreadSpoolAdapter();

    await api.delete({ commentId: "root-1" });

    const request = sentRequest();
    expect(request.method).toBe("DELETE");
    expect(await request.json()).toEqual({ id: "root-1" });
  });

  it("forwards auth headers from getAuthHeaders", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ comment: rootComment }));
    const api = createLegacyThreadSpoolAdapter({
      getAuthHeaders: () => ({ Authorization: "Bearer token-123" }),
    });

    await api.update({
      commentId: "root-1",
      draft: {
        body: {
          source: {
            value: "Edited",
            mimeType: "text/markdown",
          },
        },
      },
    });

    expect(sentRequest().headers.get("Authorization")).toBe("Bearer token-123");
  });

  it("maps a 401 response to an unauthenticated error", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ error: "Unauthorized" }, 401));
    const api = createLegacyThreadSpoolAdapter();

    await expect(
      api.update({
        commentId: "root-1",
        draft: {
          body: {
            source: {
              value: "Edited",
              mimeType: "text/markdown",
            },
          },
        },
      }),
    ).rejects.toMatchObject({ kind: "unauthenticated" });
  });

  it("maps a 400 response to an invalid-input error", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ error: "Comment cannot be empty" }, 400));
    const api = createLegacyThreadSpoolAdapter();

    await expect(
      api.create({
        discussionId: "post-1",
        draft: {
          parentId: null,
          author: { type: "guest", displayName: "Guest" },
          body: {
            source: {
              value: "",
              mimeType: "text/markdown",
            },
          },
        },
      }),
    ).rejects.toMatchObject({ kind: "invalid-input", userMessage: "Comment cannot be empty" });
  });
});

const listInput = { discussionId: "post-1", sortBy: "newest", page: 1, limit: 10 };
describe("legacy failure normalization", () => {
  it.each([
    [401, "unauthenticated"],
    [403, "forbidden"],
    [404, "not-found"],
    [400, "invalid-input"],
    [422, "invalid-input"],
    [429, "rate-limited"],
    [500, "unavailable"],
    [502, "unavailable"],
    [503, "unavailable"],
    [504, "unavailable"],
  ])("maps HTTP %i and retains response diagnostics", async (status, kind) => {
    const body = { error: "Character limit is 100", code: "max_length" };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(body, status)));
    await expect(createLegacyThreadSpoolAdapter().list(listInput)).rejects.toMatchObject({
      kind,
      cause: { status, data: body },
      userMessage: kind === "invalid-input" ? body.error : undefined,
    });
  });
  it.each([undefined, 42, "   "])(
    "ignores unsafe/empty validation overrides: %s",
    async (error) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error }, 422)));
      await expect(createLegacyThreadSpoolAdapter().list(listInput)).rejects.toMatchObject({
        kind: "invalid-input",
        userMessage: undefined,
      });
    },
  );
  it("keeps an unknown status diagnostic-only", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: "private detail" }, 409)),
    );
    await expect(createLegacyThreadSpoolAdapter().list(listInput)).rejects.not.toBeInstanceOf(
      OperationError,
    );
  });
  it("uses the status even when the error body is malformed JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response("invalid", { status: 401, headers: { "content-type": "application/json" } }),
        ),
    );
    await expect(createLegacyThreadSpoolAdapter().list(listInput)).rejects.toMatchObject({
      kind: "unauthenticated",
      cause: { status: 401 },
    });
  });
  it.each(["fetch", "body"])(
    "preserves the supplied signal's cancellation reason during %s",
    async (stage) => {
      const controller = new AbortController();
      const error = new TypeError("caller cancellation reason");
      const response = jsonResponse({}, 401);
      vi.spyOn(response, "json").mockImplementation(async () => {
        controller.abort(error);
        throw error;
      });
      vi.stubGlobal(
        "fetch",
        stage === "fetch"
          ? vi.fn().mockImplementation(async () => {
              controller.abort(error);
              throw error;
            })
          : vi.fn().mockResolvedValue(response),
      );
      await expect(
        createLegacyThreadSpoolAdapter().list({ ...listInput, signal: controller.signal }),
      ).rejects.toBe(error);
    },
  );
  it("preserves connectivity diagnostics without classifying arbitrary exceptions", async () => {
    const error = new TypeError("Failed to fetch");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(error));
    await expect(createLegacyThreadSpoolAdapter().list(listInput)).rejects.toMatchObject({
      kind: "unavailable",
      cause: error,
    });
    const bug = new Error("integration bug");
    vi.mocked(fetch).mockRejectedValue(bug);
    await expect(createLegacyThreadSpoolAdapter().list(listInput)).rejects.toBe(bug);
  });
});

it.each([
  { endpoint: "http://[" },
  { getAuthHeaders: () => ({ "bad header": "value" }) },
  { endpoint: "ftp://example.com/comments" },
  { endpoint: "https://user:pass@example.com/comments" },
])("does not classify invalid request configuration as unavailable: %s", async (options) => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
  const error = await createLegacyThreadSpoolAdapter(options)
    .list(listInput)
    .catch((error) => error);
  expect(error).toBeInstanceOf(Error);
  expect(error).not.toBeInstanceOf(OperationError);
  expect(fetch).not.toHaveBeenCalled();
});

describe("legacy success payload validation", () => {
  async function listResponse(body: unknown) {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(body)));
    return createLegacyThreadSpoolAdapter().list(listInput);
  }

  it.each([{ wrong: "schema" }, { comments: null }, { comments: {} }])(
    "rejects malformed list containers %s",
    async (body) => {
      const error = await listResponse(body).catch((error) => error);
      expect(error).toBeInstanceOf(Error);
      expect(error).not.toBeInstanceOf(OperationError);
    },
  );
  it.each(["id", "content_markdown", "content_html", "created_at", "display_name"])(
    "rejects a nonstring %s before exposing a comment",
    async (field) => {
      await expect(listResponse({ comments: [{ ...rootComment, [field]: {} }] })).rejects.toThrow(
        "Invalid response format",
      );
    },
  );
  it.each([
    ["parent_id", 1],
    ["updated_at", {}],
    ["avatar_url", 42],
    ["user_name", {}],
    ["authenticated", true],
    ["total_replies", -1],
    ["total_replies", 1.5],
  ])("rejects malformed optional comment field %s=%s", async (field, value) => {
    await expect(listResponse({ comments: [{ ...rootComment, [field]: value }] })).rejects.toThrow(
      "Invalid response format",
    );
  });
  it.each([{ total_pages: "2" }, { total: -1 }])(
    "rejects malformed pagination %s",
    async (pagination) => {
      await expect(listResponse({ comments: [], ...pagination })).rejects.toThrow(
        "Invalid response format",
      );
    },
  );
  it("accepts an explicit empty page and omitted optional fields", async () => {
    await expect(listResponse({ comments: [] })).resolves.toEqual({
      comments: [],
      page: 1,
      totalPages: 1,
    });
    const comment = {
      id: "minimal",
      content_markdown: "text",
      content_html: "<p>text</p>",
      created_at: "2026-01-01",
      display_name: "Guest",
      parent_id: null,
    };
    await expect(listResponse({ comments: [comment] })).resolves.toMatchObject({
      comments: [{ directReplyCount: 0, comment: { id: "minimal", parentId: null } }],
    });
  });
  it("rejects malformed mutation payloads before returning a CommentView", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ comment: { ...rootComment, display_name: {} } })),
    );
    await expect(
      createLegacyThreadSpoolAdapter().update({
        commentId: "root-1",
        draft: { body: { source: { value: "edit", mimeType: "text/plain" } } },
      }),
    ).rejects.toThrow("Invalid API response format");
  });
});
