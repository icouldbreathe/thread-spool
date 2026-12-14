# Supabase example

A small, working Thread Spool integration: a React app that reads and writes
comments in a Supabase database, with no server code of its own. It is example
application code to copy from, not a published adapter package.

## What it covers

Visitors are guests: they type a name and post plain text, as a comment or a reply.
Top-level comments are numbered pages, newest or oldest first, and replies load when
opened. The whole backend is [one migration](supabase/migrations/20261207095147_thread_spool.sql):
a table, a view with reply counts, and database rules that decide what a visitor may
do. [adapter.ts](src/adapter.ts) implements `ThreadSpoolAdapter` over them and
[App.tsx](src/App.tsx) passes it to `ThreadSpoolProvider`.

It leaves out sign-in, editing and deleting, moderators, Markdown and spam
protection. Each needs accounts or server code, which would grow the setup. The
[user documentation](../../docs/user/supabase-example-additions.md) says what to add
and where.

## Set up

You need Node 24 or later, pnpm and a Supabase project without these tables. Note
its project ref, the subdomain of its URL.

From the repository root:

```sh
pnpm install --frozen-lockfile
cd examples/supabase
pnpm dlx supabase@3.0.0 login
pnpm dlx supabase@3.0.0 link <project-ref>
pnpm dlx supabase@3.0.0 db push --remote
cp .env.example .env.local
```

[.env.development](.env.development) holds the maintainer's project URL and publishable
key. To use your own project, set yours in the ignored `.env.local`, which takes
precedence. Then, from the repository root:

```sh
pnpm dev:supabase
```

Open the URL Vite prints, normally `http://127.0.0.1:5174/`. Use a publishable key
in browser configuration; never put server-only credentials in `VITE_` variables.

## What to know before using it for real

- **There is no spam protection.** Anyone with the public key can post, in any
  discussion, under any name.
- **No one can edit or delete through the API.** The database has no rule that allows
  it, so the owner moderates in the Supabase dashboard. Deleting a comment there
  also deletes its replies.
- **Names are not identities.** Anyone can type any name.
- **A locked discussion only closes the interface.** The `locked` prop is the
  host's, so the database cannot enforce it.

## Verification

From the repository root:

```sh
pnpm check:example
```

This builds the library, then runs strict types, lint, the adapter tests and a Vite
build. It does not contact Supabase.

[database.sql](test/database.sql) checks the database rules as `anon` and
`authenticated`, inside a transaction it rolls back. Run it from this directory
against a local stack, which needs Docker:

```sh
pnpm dlx supabase@3.0.0 start
pnpm dlx supabase@3.0.0 db query --file test/database.sql
```

Adding `--remote` runs it on the linked project instead; use a development one.

The example enables `skipLibCheck` to avoid an upstream Supabase Auth WebAuthn
declaration conflict with TypeScript's DOM types. Application and tooling code
remain strictly checked against dependency types.
