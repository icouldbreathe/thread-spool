---
title: Host integration
type: reference
---

# Host integration

This reference describes the contract between the library and its host: the adapter,
failures, the provider, the session and configuration. For a tutorial, see the user
guide to [writing an
adapter](../../../apps/site/src/content/docs/guides/writing-an-adapter.md).
[ADR-0014](../decisions/0014-host-integration-and-layering.md) records the host
boundary.

The library ships no concrete backend adapter. The [Supabase
example](../../../examples/supabase/README.md) is a complete integration, and the [mock
adapter](../../../packages/mock-adapter/README.md) implements the contract in memory.

## Key source modules

Library tests are in
[packages/thread-spool/test/](../../../packages/thread-spool/test/).

| Subject | Source | Tests |
| --- | --- | --- |
| Adapter contract | [adapter.ts](../../../packages/thread-spool/src/core/adapter.ts) | `internals/write-results` |
| Runtime validation | [validateAdapter.ts](../../../packages/thread-spool/src/core/validateAdapter.ts), [schema.ts](../../../packages/thread-spool/src/schema.ts) | `rules/validate-adapter`, `rules/schemas` |
| Error codes and HTTP mapping | [errors.ts](../../../packages/thread-spool/src/core/errors.ts), [httpErrors.ts](../../../packages/thread-spool/src/transport/httpErrors.ts) | `rules/errors` |
| Error wording | [errorMessages.ts](../../../packages/thread-spool/src/react/ui/feedback/errorMessages.ts) | `rules/errors` |
| Retries | [QueryProvider.tsx](../../../packages/thread-spool/src/react/client/context/QueryProvider.tsx) | `behavior/discussion` |
| Provider and its lifetime | [ThreadSpoolProvider.tsx](../../../packages/thread-spool/src/react/ThreadSpoolProvider.tsx), [ThreadSpool.tsx](../../../packages/thread-spool/src/react/ThreadSpool.tsx) | `behavior/discussion`, `internals/provider-lifetime` |
| Session and sign-in | [session.ts](../../../packages/thread-spool/src/core/session.ts), [SessionControls.tsx](../../../packages/thread-spool/src/react/ui/session/SessionControls.tsx) | `behavior/session` |
| Config options | [config.ts](../../../packages/thread-spool/src/core/config.ts), [defaults.ts](../../../packages/thread-spool/src/core/defaults.ts), [ThreadSpoolConfigContext.tsx](../../../packages/thread-spool/src/react/client/context/ThreadSpoolConfigContext.tsx) | `rules/provider-config`, `rules/sort-options` |

## Thread Spool Adapter

| Method | Returns | Called when |
| --- | --- | --- |
| `getRoots` | One page of roots, with previews | A page or sort order first shows, or its data is stale |
| `getReplies` | One slice of a comment's replies | The reader loads more replies |
| `create`, `update` | The saved comment | The reader submits a form |
| `delete` | Nothing | The reader confirms |
| `getViewer` | Permissions and time limits | A discussion shows, or `sessionKey` changes |

[adapter.ts](../../../packages/thread-spool/src/core/adapter.ts) has the parameters. The
types cannot express the rules in this section, so an adapter can compile and still
break them.

### Reads

- A read succeeds completely or rejects. Never return a failed preview as an empty
  result.
- Reject a sort that you do not support. Do not map it to another order.
- A continuation belongs to its discussion, parent and order. A read without one starts
  again from the beginning.
- A repeated read with a valid continuation is safe, and a change of `limit` keeps the
  position.
- Document what happens to pages when comments change between reads. The library does
  not detect shifted offsets.
- Forward the abort signal where the transport supports it, and rethrow a cancellation
  unchanged.

`getViewer` receives the discussion ID because a person can moderate one discussion and
not another. An adapter that already knows the answer, for example from a session token,
can resolve it without a request.

See [collections](comment-model.md#bounded-collections-and-navigation) for how the
library uses the results.

### Write results

- Resolve when the backend has saved the write. A failed follow-up read must not look
  like a failed write.
- Build the returned comment from the write's own response, not from a second read.
- Check on the server that the comment belongs to the discussion. Both IDs come from the
  browser.

The library uses the returned comment only until the discussion refetches. If a result
has no comment, the write still succeeds.

## Runtime response validation

The library trusts the types of what an adapter returns and draws what it can. The
optional `./schema` entry checks results at runtime. It loads Zod. Unless you need these
checks in production, do not include the entry in the production bundle.

`validateThreadSpoolAdapter` wraps a whole adapter during development:

```ts
import { validateThreadSpoolAdapter } from "@icouldbreathe/thread-spool/schema";

const backend = createBackendAdapter();
const adapter = import.meta.env.DEV ? validateThreadSpoolAdapter(backend) : backend;
```

- A malformed **read** rejects, and the library does not retry it.
- The wrapper logs a malformed **write** result and still returns it. The comment is
  already saved, so a failure would mislead the reader.

The entry also exports the schemas for use one at a time. They check shape only, not
permissions, content limits, ordering or preview size.

## Server checks

A server can use the same entry to check the writes that it receives. In this example,
your server supplies `readRequestBody`, `storedComment` and `viewerForRequester`:

```ts
import { commentUpdateDraftSchema, getCommentAffordances } from "@icouldbreathe/thread-spool/schema";

const draft = commentUpdateDraftSchema.parse(await readRequestBody());
if (!getCommentAffordances(storedComment, viewerForRequester).canEdit) {
  return new Response(null, { status: 403 });
}
```

Build the viewer from the server's own session, never from the request. The server must
also check the length, text that is only whitespace, the MIME type and whether guests
can write.

## Operation failures

Adapters translate backend failures into a `ThreadSpoolError` with a shared code. The
user guide lists the [codes and HTTP status
defaults](../../../apps/site/src/content/docs/guides/writing-an-adapter.md#errors).

- `userMessage` is the only text that reaches a reader, so it must be safe to show.
  Without it, the UI uses its own wording for the code.
- `cause` keeps the original failure for diagnostics. The UI never shows it.
- Any other error gets a generic message, and the library logs the original.
- Keep distinctions that are specific to a backend in the adapter. Do not add a shared
  code for each one. Leave unexpected bugs as ordinary errors.

`normalizeThreadSpoolError` maps an HTTP status to a code. It never reads the failure's
own `message` or `code`, and does not guess that a `TypeError` means a lost connection.
If no response arrived, pass status `0`.

The library retries only reads that fail with `unavailable`, at most twice. It never
retries writes. Failures stay local to the list, form or action that started them. A
failed viewer read shows no message, and leaves the UI [as it is while the viewer
loads](comment-model.md#viewer-permissions-and-affordances).

## Provider modes

```tsx
<ThreadSpool adapter={adapter} session={session} discussionId={slug} />

<ThreadSpoolProvider adapter={adapter} session={session}>
  <ThreadSpool discussionId={slug} />
</ThreadSpoolProvider>
```

With an `adapter` prop, `ThreadSpool` creates its own provider. Without one, it uses the
surrounding provider, which then owns `session` and `config`. If you pass either one to
`ThreadSpool` without an `adapter`, it throws. Presentation props belong to each
`ThreadSpool` in both modes.

Each provider owns one adapter and one internal query client. Sections under it share
the cache, and separate providers never do. Hosts do not supply or see the client.

| Change | Effect |
| --- | --- |
| `session` | Keeps the UI and cache. A new `sessionKey` selects another viewer |
| `config` | Keeps the UI and cache. A new page or preview size reads the roots again. A new `replyFetchSize` reads replies again and resets how many are shown |
| `discussionId` | Starts a fresh UI and keeps the cache |
| `adapter` | Throws, even for a copy that serves the same backend. Remount with a new `key` for a fresh UI and cache |

The adapter is fixed so that shared reads and pending writes stay with the backend that
they started on. Create it once, at module level or with a lazy `useState`. Reuse the
session object while its values are unchanged, because a new object rerenders everything
that reads it.

## Public context access

Host components under a provider can call `useThreadSpoolConfig`,
`useThreadSpoolAdapter` and `useThreadSpoolSession`. These hooks do not expose the query
client or the viewer.

`ThreadSpoolAdapterProvider` supplies only the adapter context. It cannot replace
`ThreadSpoolProvider` around a discussion.

## Authentication

The host owns OAuth, one-time codes, redirects and tokens. `session.user` and
`allowAnonymous` select one of three states:

| State | UI |
| --- | --- |
| Signed in | Shows who is commenting, and a sign-out button with `onSignOut` |
| Guests allowed | Asks for a name |
| Sign-in required | Shuts the form, and shows a sign-in button with `onSignIn` |

The session only decides what the UI shows. What the person can do comes from the
[viewer](comment-model.md#viewer-permissions-and-affordances). The backend can still
refuse a guest whose form is open.

## Configuration

[config.ts](../../../packages/thread-spool/src/core/config.ts) documents every option,
and [defaults.ts](../../../packages/thread-spool/src/core/defaults.ts) has the defaults.
To add an option, see [Add a config
option](../guides/common-changes.md#add-a-config-option). These rules apply to every
option:

- `ThreadSpoolConfig` stays free of React and presentation types. `classNames` and
  `components` are props of `ThreadSpool`.
- Omitted and `undefined` values use the default.
- If the provider checks an option, an invalid value throws an error that names it. The
  provider never clamps a value.

These options have reasons or limits that their types do not show:

- **`sortOptions`** must contain `newest`, because a new root comment returns the reader
  to it. The adapter must implement every value listed.
- **`formHelp`** has no default wording. The library does not render the source, so only
  the host knows which syntax works.
- **`identityProviders`** is empty by default. The library knows no provider, not even
  GitHub.
- **Logo and mark images** are drawn as masks, which report no failure. A URL that
  cannot load, or that lacks CORS headers, leaves an empty space.
- **Generated tags** are the same everywhere for one account, but are not unique. The
  word lists change only in a breaking release.
- **`collapseLongComments`** measures the rendered height, not the characters. The
  library cuts nothing before the browser measures, so the server render has the full
  text.
- **`commentsStaleTimeMs`** does not start polling.

## Avatars

The host supplies pictures as data: `author.avatarUrl` on every comment that the adapter
returns, and `session.user.avatarUrl` for the composer. Build both URLs by the same
rule. Without a working picture, the UI uses the configured default for that kind of
person, then its [own drawing](styling.md#avatars).

Guests cannot submit a picture. If the host gives guests different pictures, do not put
a session identifier in the URL. A picture on another site makes each reader's browser
contact that site.
