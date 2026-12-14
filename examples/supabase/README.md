# Supabase example

A small, working Thread Spool comment section that stores its comments in a Supabase
database. It is a React app with no server code of its own: the browser talks to the
database directly, and the database's rules decide what is allowed. It is example code
to copy from, not a published adapter package.

## What it can do

- **Guest comments and replies.** Visitors type a name and post plain text. There is no
  sign-in.
- **Reading.** Top-level comments come in numbered pages, newest or oldest first, with
  a total count. Replies load when a comment is opened, oldest first.
- **Public by design.** Anyone with the project's public key can read and post, in any
  discussion, under any name. There is no spam protection.
- **Append-only.** No one can edit or delete a comment through the API. The owner
  moderates in the Supabase dashboard, where deleting a comment also deletes its
  replies.

The whole backend is [one migration](supabase/migrations/20261207095147_thread_spool.sql):
a `thread_spool_comments` table, a `thread_spool_feed` view that adds reply counts, and
the access rules. [adapter.ts](src/adapter.ts) implements the library's
`ThreadSpoolAdapter` over them, and [App.tsx](src/App.tsx) passes it to
`ThreadSpoolProvider`.

The page around the discussion (header, palette and theme switch, footer) lives in
[src/shell/](src/shell/). It is only dressing: to drop it, delete that folder and wrap
the discussion in a plain `<main>` in `App.tsx`.

## Run it

You need Node 24 or later, pnpm and a Supabase project without these tables, either one
on supabase.com or one on your own machine.

### 1. Create the table in your project

Either way gives the same result.

**In the dashboard.** Open your project's SQL Editor, paste the contents of
[the migration](supabase/migrations/20261207095147_thread_spool.sql) and run it.

**With the CLI.** Note your project's ref, the subdomain of its URL. From the repository
root:

```sh
cd examples/supabase
pnpm dlx supabase@3.0.0 login
pnpm dlx supabase@3.0.0 link <project-ref>
pnpm dlx supabase@3.0.0 db push --remote
```

**On your machine.** With a Docker-compatible container runtime running (Docker, Podman
and others work; see Supabase's
[local development guide](https://supabase.com/docs/guides/local-development)), start a
local project from `examples/supabase`. It applies the migration itself and prints the
local API URL and keys to use in the next step.

```sh
pnpm dlx supabase@3.0.0 start
```

### 2. Add your project's URL and key

From the repository root:

```sh
pnpm install --frozen-lockfile
cp examples/supabase/.env.example examples/supabase/.env.local
```

Set your project URL and publishable key in the ignored `.env.local`. Use a publishable
key in browser configuration; never put server-only credentials in `VITE_` variables.

### 3. Start the app

From the repository root:

```sh
pnpm dev:supabase
```

Open the URL Vite prints, normally `http://127.0.0.1:5174/`.

## Checks

From the repository root:

```sh
pnpm check:example
```

This builds the library, then runs lint, strict types and a Vite build. It does not contact Supabase.

[database.sql](test/database.sql) checks the database rules as a visitor, inside a
transaction it rolls back. It expects a database with the migration applied and no
comments in it, so use a local project or a development one. With `psql` installed, pass
the database's connection string; the one below is what a local project prints as
`DB_URL`:

```sh
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f test/database.sql
```

It prints nothing when every check passes.
