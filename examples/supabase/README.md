# Supabase example

This React app is a working comment section that stores its comments in a Supabase
database. It has no server code: the browser talks to the database, and the database's
rules decide what is allowed. Copy from it to start your own.

## What it does

- **Guests only.** Visitors type a name and post plain text. There is no sign-in.
- **Public.** Anyone with the project's public key can read and post, in any discussion,
  under any name. There is no spam protection.
- **No editing or deleting through the API.** The owner moderates in the Supabase
  dashboard. Deleting a comment there also deletes its replies.

To add sign-in, editing, moderation or Markdown, see [Extending the Supabase
example](../../apps/site/src/content/docs/guides/extending-the-supabase-example.md).

| File | Contents |
| --- | --- |
| [The migration](supabase/migrations/20261207095147_thread_spool.sql) | The whole backend: a table, a view that adds reply counts, and the access rules |
| [src/adapter.ts](src/adapter.ts) | The `ThreadSpoolAdapter` for that database |
| [src/App.tsx](src/App.tsx) | The provider and the discussion |
| [src/shell/](src/shell/) | The page around the discussion. To drop it, wrap the discussion in a plain `<main>` |

## Run it

First, install the repository's dependencies, as the [development
guide](../../DEVELOPMENT.md#prerequisites) describes. You also need a Supabase project
that does not have these tables.

### 1. Create the table

Use one of these ways:

- **Dashboard:** paste [the
  migration](supabase/migrations/20261207095147_thread_spool.sql) into the SQL Editor,
  and run it.
- **CLI, hosted project:** in `examples/supabase`, run these commands. The project ref
  is the subdomain of the project's URL.

  ```bash
  pnpm dlx supabase@3.0.0 login
  pnpm dlx supabase@3.0.0 link --project-ref <project-ref>
  pnpm dlx supabase@3.0.0 db push
  ```

- **CLI, local project:** start a Docker-compatible container runtime. Then, in
  `examples/supabase`, run this command. It applies the migration, and prints the URL
  and keys for the next step.

  ```bash
  pnpm dlx supabase@3.0.0 start
  ```

### 2. Add the project's URL and key

From the repository root:

```bash
cp examples/supabase/.env.example examples/supabase/.env.local
```

Set the project URL and the publishable key in `.env.local`. Never put a secret key in a
`VITE_` variable, because Vite sends those to the browser.

### 3. Start the app

From the repository root:

```bash
pnpm dev:supabase
```

## Check it

`pnpm check:example` runs lint, types and a build. It does not contact Supabase.

[database.sql](test/database.sql) tests the access rules. It needs a database with the
migration, and it rolls back its own changes. This command, from `examples/supabase`,
uses the connection string of a local project:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -q -v ON_ERROR_STOP=1 -f test/database.sql
```

If every check passes, it prints nothing.
