# Supabase example

A private, runnable Thread Spool integration using Supabase Auth, database RPCs
and a Markdown write Edge Function. This is example application code, not a
published adapter package or an adapter for arbitrary Supabase databases.

## Backend requirements

Deploy the companion `thread-spool-api` backend before using the live app. Its
migrations and Edge Function are maintained separately. A new empty Supabase
project does not implement this contract:

| Operation | Backend entry |
| --- | --- |
| Numbered roots and direct previews | `thread_spool_roots` RPC |
| Oldest-first direct reply slices | `thread_spool_replies` RPC |
| Viewer identity and edit/moderation policy | `thread_spool_policy` RPC |
| Create, update and delete | `comments-write` Edge Function |

Responses follow Thread Spool's models from before ADR-0027 and ADR-0028, which
[backend.ts](src/backend.ts) translates to the current ones. The write function returns
`{data: viewOrNull}` and failures use `{error:{kind,message}}`; RPC error codes
are translated by the transport. The backend owns authorization, Markdown
rendering/sanitization and deletion semantics. The current backend disables guest
writes and removes entire subtrees when deleting a comment.

Authors and the viewer policy follow the
[identity contract](../../docs/development/reference/comment-model.md#authors-and-accounts):

- An author's `id` and the policy's `viewerId`, which becomes the viewer's `id`,
  are the Auth user UUID.
- The companion backend sends no profiles yet, so every author shows a tag in
  place of a GitHub login.

## Run

From the repository root:

```sh
pnpm install --frozen-lockfile
cp examples/supabase/.env.example examples/supabase/.env.local
# Set the project URL and publishable key in the ignored .env.local.
pnpm dev:supabase
```

Open the URL printed by Vite (starting at `http://127.0.0.1:5174/`; an occupied
port automatically selects the next available one). Sign in with an existing registered Supabase Auth
account. Use a publishable key in browser configuration; never use server-only
credentials in `VITE_` variables. Configure Auth users/providers and origins through
the companion backend's deployment procedure.

The app creates one client/adapter for its lifetime and passes viewer and opaque
session-generation changes to `ThreadSpoolProvider`. Access tokens are not cache
keys. It names GitHub through `identityProviders`, ready for GitHub profiles. The
GitHub logo loads from the jsDelivr CDN.

## Source

- [adapter.ts](src/adapter.ts) implements the library's public `ThreadSpoolAdapter`
  and validates results through `@icouldbreathe/thread-spool/schema`.
- [backend.ts](src/backend.ts) translates the companion backend's older models.
- [transport.ts](src/transport.ts) handles SDK requests, cancellation, backend
  error decoding and the shared `normalizeThreadSpoolError` helper.
- [client.ts](src/client.ts) creates the configured browser client.
- [App.tsx](src/App.tsx) owns login/logout and provider wiring.
- [main.tsx](src/main.tsx) mounts the app and imports the public stylesheet.

The example imports only public library exports. The controlled
[consumer](../../apps/consumer/README.md) remains the deterministic library and
independent archive verification app.

## Verification

```sh
pnpm build
pnpm --filter @thread-spool/example-supabase check
```

This runs strict application/tooling types, SDK-backed mocked tests, lint and a
Vite build. Ordinary checks do not contact Supabase. The example is private and
has no package exports, declaration build, packing or publication checks.

Live checks are opt-in and write data. Use isolated test identities:

- Build the app with its ignored local project configuration, set
  `SMOKE_USER_0_EMAIL` and `SMOKE_USER_0_PASSWORD`, then run
  `pnpm --filter @thread-spool/example-supabase test:live` for login/create/reply/delete.
  The browser test uses a preview server on port4174.
- `test:smoke` additionally needs `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and
  `SMOKE_USER_0_*`/`SMOKE_USER_1_*` email/password/ID values. Its existing guard
  restricts writes to the approved development project. Inspect/adapt that guard
  deliberately before testing another deployment; do not use production accounts.

The example enables `skipLibCheck` to avoid an upstream Supabase Auth WebAuthn
declaration conflict with TypeScript's DOM types. Application and tooling code
remain strictly checked against dependency types. The independent controlled
consumer retains `skipLibCheck: false` to verify the library's declarations.
