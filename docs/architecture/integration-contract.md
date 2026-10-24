---
title: Integration Contract
type: architecture
status: target
updated: "2026-10-24"
---

# Integration Contract

## Status

Current normative contract for the host-to-library integration.

## Authority

This document is the sole source of truth for `ThreadSpoolAdapter`,
`ThreadSpoolProvider` integration props, and the first-page reply bulk-read
behavior. REST routes, authentication tokens, and backend DTOs are adapter
implementation details.

## Depends on

- [ADR-0002: Comment domain and content](../decisions/0002-comment-domain-and-content.md)
- [ADR-0003: Viewer policy and authority](../decisions/0003-viewer-policy-and-authority.md)
- [ADR-0004: Pagination, replies and mutations](../decisions/0004-pagination-replies-and-mutations.md)
- [Comment model and behavior contract](comment-model.md)
- [ADR-0005: Host integration and layering](../decisions/0005-host-integration-and-layering.md)
- [ADR-0006: Prefetch and initial state](../decisions/0006-prefetch-and-initial-state.md) (implementation pending)
- [Target Library Architecture](target-library.md)

## Thread Spool Adapter

```ts
export interface ThreadSpoolAdapter {
  list(input: {
    discussionId: string;
    parentId?: string;
    /** Sort mode for the returned page. "newest" and "oldest" are required.
     *  Additional server-computed modes (e.g. "top", "controversial") may be
     *  passed using the open string type; adapters that do not support a mode
     *  should fall back to "newest". */
    sortBy: "newest" | "oldest" | (string & {});
    page: number;
    limit: number;
    signal?: AbortSignal;
  }): Promise<CommentPage>;

  listFirstRepliesBatch(input: {
    discussionId: string;
    parentIds: readonly string[];
    limit: number;
    signal?: AbortSignal;
  }): Promise<Readonly<Record<string, CommentPage>>>;

  create(input: {
    discussionId: string;
    draft: CommentCreateDraft;
    signal?: AbortSignal;
  }): Promise<CommentView>;

  update(input: {
    commentId: string;
    draft: CommentUpdateDraft;
    signal?: AbortSignal;
  }): Promise<CommentView>;

  delete(input: {
    commentId: string;
    signal?: AbortSignal;
  }): Promise<void>;

  getViewerCommentPolicy(signal?: AbortSignal): Promise<ViewerCommentPolicy>;
}
```

`list` returns a one-based `CommentPage` for root comments when `parentId` is
omitted and for one parent's replies when it is supplied. `totalPages` applies
only to the ordered query context that produced the page.

`listFirstRepliesBatch` fetches page one for several root-comment parents. It
must return a `CommentPage` for every requested parent ID, including empty
pages. It is bounded by an adapter-defined maximum batch size. Later reply
pages always use `list`.

Create and update return canonical server `CommentView` values. Mutations
invalidate and refetch affected query families; v2 does not use optimistic
rows or client-side mutation correlation. Delete may reject according to the
server's thread, validation, or authorization rules.

The API implementation throws the package `AppError` hierarchy for expected
authentication, validation, and transport failures. It must not expose
backend-specific error shapes to client/UI code.

## Provider and section props

These are the shipped props. Approved
[ADR-0006](../decisions/0006-prefetch-and-initial-state.md) requires a follow-up
that replaces the public `queryClient` prop and QueryClient-based prefetch helper
with a Thread Spool-owned initial-state interface. Implementation is pending;
this document continues to specify the currently usable integration.

```ts
export interface ThreadSpoolProviderProps {
  children?: ReactNode;
  adapter: ThreadSpoolAdapter;
  sessionKey: string | null;
  viewer?: ThreadSpoolViewer | null;
  onSignIn?: () => void | Promise<void>;
  onSignOut?: () => void | Promise<void>;
  config?: ThreadSpoolConfig;
  queryClient?: QueryClient;
}

export interface ThreadSpoolProps
  extends Partial<Omit<ThreadSpoolProviderProps, "children">> {
  discussionId: string;
  discussionAuthorIdentity?: DiscussionAuthorIdentity;
  classNames?: ThreadSpoolClassNames;
  components?: ThreadSpoolComponents;
}
```

`classNames` and `components` are presentation props available in both integration
modes. Their types belong to the UI layer and are exported by the package; they
do not extend `ThreadSpoolConfig` or `ThreadSpoolProviderProps`. See the
[styling contract](target-library.md#theme-and-customization) for their ownership
and forwarding requirements.

`sessionKey` changes when the host session changes, including sign-in,
sign-out, refresh, or capability changes. It only refreshes
`ViewerCommentPolicy`; comments remain viewer-independent.

`onSignIn` is a generic UI callback. OAuth, OTP, redirects, session types, and
tokens remain host or adapter concerns.

`allowAnonymous` remains a required `ThreadSpoolConfig` UI decision. The
backend remains authoritative for every submission and may reject an otherwise
visible guest form.

## Adapter boundary

The optional fetch adapter may translate these operations to the legacy REST
profile:

| Contract operation | Legacy transport detail |
|---|---|
| `list` roots | `GET /api/comments?post_slug&order&page&limit` |
| `list` replies | `GET /api/comments?post_slug&parent_id&order=asc&page&limit` |
| `listFirstRepliesBatch` | `GET /api/comments?post_slug&parent_ids=...&order=asc&limit` |
| `create`, `update`, `delete` | `POST`, `PUT`, and `DELETE /api/comments` |

Legacy snake_case payloads and fields remain inside the adapter. They are
converted to camelCase v2 values before data enters React Query or UI code.
