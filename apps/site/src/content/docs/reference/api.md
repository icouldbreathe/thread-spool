---
title: API
description: Every export of the package, by entry point, with its kind and signature.
---

:::caution[Work in progress]
This page is a work in progress.
:::

`@icouldbreathe/thread-spool` is ESM only, typed throughout, and needs React and React
DOM 19.2 or later. It has three entry points:

| Import                                  | Holds                                                              | Loads Zod |
| --------------------------------------- | ------------------------------------------------------------------ | --------- |
| `@icouldbreathe/thread-spool`           | The components, hooks, error helpers and types                     | No        |
| `@icouldbreathe/thread-spool/schema`    | Zod schemas, `validateThreadSpoolAdapter`, `getCommentAffordances` | Yes       |
| `@icouldbreathe/thread-spool/style.css` | The stylesheet                                                     | No        |

There is no CommonJS build. This page lists each entry's exports and links to the
page that explains each one.

## The root entry

```ts
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
```

The root entry never imports Zod, so a page that only shows a discussion does not
bundle it. The package still installs Zod as a dependency. Its type declarations
refer to Zod types, because the data types are inferred from the schemas. Importing
a type adds nothing to your bundle.

### Components

| Export                       | Signature                                          | What it is for                                                                           |
| ---------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `ThreadSpool`                | `(props: ThreadSpoolProps) => JSX.Element`         | Draws one discussion. Give it an `adapter` to mount alone, or place it under a provider. |
| `ThreadSpoolProvider`        | `(props: ThreadSpoolProviderProps) => JSX.Element` | Shares one adapter, session and configuration with the discussions inside it.            |
| `ThreadSpoolAdapterProvider` | `({ adapter, children }) => JSX.Element`           | Supplies only the adapter to `useThreadSpoolAdapter`. A low-level piece.                 |

[Configuration](/reference/configuration/) lists the props and the two ways to mount.
You do not need `ThreadSpoolAdapterProvider` to show a discussion, because
`ThreadSpoolProvider` already includes it. Like the full provider, it throws if its
`adapter` changes while it is mounted.

```ts
type ThreadSpoolProps = {
  discussionId: string;
  discussionOwnerId?: string;
  locked?: boolean;
  classNames?: ThreadSpoolClassNames;
  components?: ThreadSpoolComponents;
} & (
  | { adapter: ThreadSpoolAdapter; session?: ThreadSpoolSession; config?: ThreadSpoolConfig }
  | { adapter?: never; session?: never; config?: never }
);

interface ThreadSpoolProviderProps {
  children?: ReactNode;
  adapter: ThreadSpoolAdapter;
  session?: ThreadSpoolSession;
  config?: ThreadSpoolConfig;
}
```

### Hooks

Call these in your own components, such as one you pass in `components`. Each throws
an `Error` when no `ThreadSpoolProvider` is above it. A `ThreadSpool` that you give an
`adapter` creates that provider itself.

| Hook                      | Returns                       | What it gives you                                                                                                                        |
| ------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `useThreadSpoolConfig()`  | `Required<ThreadSpoolConfig>` | Every option, with defaults filled in. See [Configuration](/reference/configuration/).                                                   |
| `useThreadSpoolAdapter()` | `ThreadSpoolAdapter`          | The exact adapter object the provider holds. See [Writing an adapter](/guides/writing-an-adapter/).                                      |
| `useThreadSpoolSession()` | `ThreadSpoolSession`          | The current session. Without one, `{ sessionKey: null, user: null }`. See [Authors and permissions](/concepts/authors-and-permissions/). |

None of them exposes the viewer or the comment cache. [Reading and
writing](/concepts/reading-and-writing/) describes the cache.

### Errors

| Export                      | Kind     | Signature                                                                             |
| --------------------------- | -------- | ------------------------------------------------------------------------------------- |
| `ThreadSpoolError`          | class    | `new ThreadSpoolError(code: ThreadSpoolErrorCode, options?: ThreadSpoolErrorOptions)` |
| `isThreadSpoolErrorCode`    | function | `(value: unknown) => value is ThreadSpoolErrorCode`                                   |
| `normalizeThreadSpoolError` | function | `(cause: unknown, options?: NormalizeThreadSpoolErrorOptions) => Error`               |

`ThreadSpoolError` extends `Error`. It has a read-only `code` and an optional
read-only `userMessage`, and its `name` is `"ThreadSpoolError"`. Its message is
`Operation failed: <code>`.

```ts
type ThreadSpoolErrorCode =
  | "unauthenticated"
  | "forbidden"
  | "invalid-input"
  | "not-found"
  | "rate-limited"
  | "unavailable"
  | "invalid-continuation";

interface ThreadSpoolErrorOptions extends ErrorOptions {
  /** Text that is safe to show, already translated. */
  userMessage?: string;
}

interface NormalizeThreadSpoolErrorOptions {
  code?: ThreadSpoolErrorCode;
  /** The HTTP status, or 0 when no response arrived. */
  status?: number;
  userMessage?: string;
}
```

`isThreadSpoolErrorCode` is true only for the seven strings above. It does not
translate a backend's own codes. `normalizeThreadSpoolError` turns an HTTP failure
into a `ThreadSpoolError`. It uses `code` if you give a valid one, and `status`
otherwise. A `ThreadSpoolError` passes through unchanged. If it finds no code, it
returns the cause when that is an `Error`, and wraps it in a plain `Error` when not.

What each code means, the status table and when the library retries are in
[Writing an adapter](/guides/writing-an-adapter/#errors).

### Types

These are type-only exports. Import them with `import type` or the `type` modifier.

**Adapter**, from [Writing an adapter](/guides/writing-an-adapter/):

| Type                               | Shape                                                                                   |
| ---------------------------------- | --------------------------------------------------------------------------------------- |
| `ThreadSpoolAdapter`               | The six methods: `getRoots`, `getReplies`, `create`, `update`, `delete` and `getViewer` |
| `RootsParams`                      | `{ discussionId, sortBy, page, limit, previewLimit, signal? }`                          |
| `RepliesParams`                    | `{ discussionId, parentId, continuation?, limit, signal? }`                             |
| `CreateCommentParams`              | `{ discussionId, draft: CommentCreateDraft, signal? }`                                  |
| `UpdateCommentParams`              | `{ discussionId, commentId, draft: CommentUpdateDraft, signal? }`                       |
| `DeleteCommentParams`              | `{ discussionId, commentId, signal? }`                                                  |
| `ViewerParams`                     | `{ discussionId, signal? }`                                                             |
| `CreatedComment`, `UpdatedComment` | `{ comment: Comment }`, what `create` and `update` resolve with                         |
| `CommentSortBy`                    | `"newest" \| "oldest" \| (string & {})`, the `sortBy` an adapter receives               |

**Comments and the thread**, from [Writing an adapter](/guides/writing-an-adapter/)
and [Comments and replies](/concepts/comments-and-replies/):

| Type                 | Shape                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Comment`            | `{ id, parentId, author, body, timestamps }`                                                                                                      |
| `CommentAuthor`      | A guest, `{ kind: "guest", displayName, avatarUrl? }`, or an account, `{ kind: "authenticated", id, displayName, avatarUrl?, profiles?, tag? }`   |
| `CommentBody`        | `{ source, rendered? }`, each `{ value, mimeType }`. See [Markdown](/guides/markdown/).                                                           |
| `CommentTimestamps`  | `{ createdAt, updatedAt? }`, as strings. A comment shows as edited when the two times differ                                                      |
| `CommentView`        | `{ comment, directReplyCount }`                                                                                                                   |
| `Tombstone`          | `{ id, parentId }`, a removed comment that keeps its place                                                                                        |
| `TombstoneView`      | `{ tombstone, directReplyCount }`                                                                                                                 |
| `CommentNode`        | `{ kind: "comment", view: CommentView, replies }` or `{ kind: "tombstone", view: TombstoneView, replies }`; `replies` is a `ReplySlice` or `null` |
| `ReplySlice`         | `{ items: readonly CommentNode[], continuation: string \| null }`                                                                                 |
| `RootPage`           | `{ items: readonly CommentNode[], hasNextPage, totalRootCount? }`                                                                                 |
| `CommentCreateDraft` | `{ parentId, guestName?, body }`, what `create` receives                                                                                          |
| `CommentUpdateDraft` | `{ body }`, what `update` receives                                                                                                                |

**The viewer and the session**, from [Authors and
permissions](/concepts/authors-and-permissions/):

| Type                 | Shape                                                                                                      |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `Viewer`             | `{ id, permissions, limits? }`. See [the viewer](/guides/writing-an-adapter/#the-viewer).                  |
| `ThreadSpoolSession` | `{ sessionKey, user, onSignIn?, onSignOut? }`. See [the session](/guides/writing-an-adapter/#the-session). |
| `ThreadSpoolUser`    | `{ displayName, avatarUrl? }`                                                                              |

**Configuration and presentation**, from [Configuration](/reference/configuration/):

| Type                                                                      | Shape                                                                                           |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `ThreadSpoolConfig`                                                       | Every option of the provider's `config`, all optional                                           |
| `CommentSortOption`                                                       | `{ value: CommentSortBy, label: string }`                                                       |
| `FormHelp`, `FormHelpFormatting`, `FormHelpFormat`, `FormHelpInformation` | The `formHelp` option and its parts                                                             |
| `IdentityProviderDetails`                                                 | `{ label, iconUrl? }`, an entry of `identityProviders`                                          |
| `ShownProfiles`                                                           | `"all" \| "first" \| "none"`                                                                    |
| `ThreadSpoolClassNames`                                                   | `{ root?, comment?, form?, reply? }`. See [Customizing](/reference/configuration/#customizing). |
| `ThreadSpoolComponents`                                                   | `{ CommentContent?, SignInPrompt? }`                                                            |
| `CommentContentProps`                                                     | `{ comment: Comment, className? }`. See [Markdown](/guides/markdown/).                          |
| `SignInPromptProps`                                                       | `{ onSignIn, className? }`                                                                      |
| `ThreadSpoolProps`, `ThreadSpoolProviderProps`                            | The component props, shown [above](#components)                                                 |

**Errors**: `ThreadSpoolErrorCode`, `ThreadSpoolErrorOptions` and
`NormalizeThreadSpoolErrorOptions`, shown [above](#errors).

## The `/schema` entry

```ts
import {
  validateThreadSpoolAdapter,
  getCommentAffordances,
  rootPageSchema,
} from "@icouldbreathe/thread-spool/schema";
```

This entry imports Zod. Use it on your server, in tests and in development builds.
Keep it out of the code you ship to the browser in production.

### Functions

| Export                       | Signature                                                                  | What it is for                                                                    |
| ---------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `validateThreadSpoolAdapter` | `(adapter: ThreadSpoolAdapter) => ThreadSpoolAdapter`                      | Wraps an adapter so its results are checked while you build it. Development only. |
| `getCommentAffordances`      | `(comment, viewer: Viewer \| undefined, now?: Date) => CommentAffordances` | The rule that decides which of edit, delete and reply a viewer is offered.        |

`validateThreadSpoolAdapter` checks the results of `getRoots`, `getReplies`,
`getViewer`, `create` and `update`, and removes unknown fields from well-formed ones.
A malformed read rejects. A malformed `create` or `update` result is logged and passed
on, because the write is already saved. See [Writing an
adapter](/guides/writing-an-adapter/).

`getCommentAffordances` accepts any object with an `author` and `timestamps.createdAt`,
so a `Comment` works. `now` defaults to the current time. Without a `viewer`, it
returns `canReply: true`, and `false` for edit and delete. [Permissions and
moderation](/guides/permissions-and-moderation/) shows how to apply the rule on a
server, and [Authors and permissions](/concepts/authors-and-permissions/) explains it.

```ts
interface CommentAffordances {
  canEdit: boolean;
  canDelete: boolean;
  canReply: boolean;
}
```

`CommentAffordances` is exported from this entry as a type.

### Schemas

Each is a Zod schema, so call `.parse()` or `.safeParse()` on it. The matching type
from the root entry is its output type.

| Schema                     | Checks                                        | Type                 |
| -------------------------- | --------------------------------------------- | -------------------- |
| `commentSchema`            | One comment                                   | `Comment`            |
| `commentViewSchema`        | A comment with its `directReplyCount`         | `CommentView`        |
| `tombstoneSchema`          | A removed comment's place                     | `Tombstone`          |
| `tombstoneViewSchema`      | A tombstone with its `directReplyCount`       | `TombstoneView`      |
| `commentNodeSchema`        | A comment or tombstone node, with its replies | `CommentNode`        |
| `replySliceSchema`         | What `getReplies` resolves with               | `ReplySlice`         |
| `rootPageSchema`           | What `getRoots` resolves with                 | `RootPage`           |
| `viewerSchema`             | What `getViewer` resolves with                | `Viewer`             |
| `commentCreateDraftSchema` | The draft `create` receives                   | `CommentCreateDraft` |
| `commentUpdateDraftSchema` | The draft `update` receives                   | `CommentUpdateDraft` |

The schemas check that strings are not empty, timestamps parse and counts are whole
numbers. They do not check permissions, length limits or the order of comments. The
node schemas are recursive and set no limit on nesting.

## The `/style.css` entry

```ts
import "@icouldbreathe/thread-spool/style.css";
```

The complete stylesheet, in one file. It exports nothing, and the JavaScript does not
import it, so import it once yourself. See
[Theming](/styling/theming/) for its scope, cascade layers and colours,
[CSS properties](/reference/css-properties/) for every custom property, and
[Server rendering](/guides/server-rendering/) for loading it in a server-rendered app.
