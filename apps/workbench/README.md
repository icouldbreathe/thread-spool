# Storybook workbench

This private app is a Storybook for developing the library from source, with
component stories and discussions backed by an in-memory fixture. Public-package
verification belongs to [the consumer](../consumer/README.md), and live backend
configuration to the [Supabase example](../../examples/supabase/README.md).

## How it works

Vite and TypeScript resolve the library entry, stylesheet and internal paths to
source, so library changes show up without a build.

- [.storybook/](.storybook/) holds the Storybook configuration and imports the
  library's public stylesheet.
- [src/components/](src/components/) holds stories for single components that
  render from props, in a folder for each sidebar group, which may import private
  library modules.
- [src/connected/](src/connected/) holds the stories of components that run
  against the fixture, with the helpers they share.
- [src/discussion/](src/discussion/) holds the full discussion, its controls and
  its stories.
- [src/fixture/](src/fixture/) holds the adapter, with sample data and
  controllable latency and failures.
- [tests/](tests/) holds fixture tests and browser checks of the built Storybook.

Most controls apply to the running discussion and keep its data. Data setup
controls rebuild the fixture, clearing writes, navigation and cached reads.
**Reset data** rebuilds it with the current settings.

## How to use

From the repository root, start Storybook at
[127.0.0.1:5173](http://127.0.0.1:5173):

```bash
pnpm dev
```

The **Actions** panel logs fixture requests, **Fixture** arms failures and holds
requests in the running discussion, **Interactions** steps through scripted
stories, and **Accessibility** checks the open story. The
[Workbench guide](src/Workbench.mdx), the first page in the sidebar, explains
the controls and the story groups.

To add a story, create a `*.stories.tsx` file in a group folder under
`src/components/`, which titles it from its path, or in `src/connected/` or
`src/discussion/`. Stories use the CSF 4 factories: make the meta with `preview`
from `#.storybook/preview` and each story with `meta.story`.
A component rendered outside a discussion needs the
[root decorator](src/components/withThreadSpoolRoot.tsx) to be styled. In play
functions, fill text fields with [enterText](src/storyInput.ts) instead of
`userEvent.type`.

Run the workbench checks, then the browser checks:

```bash
pnpm check:workbench
```

```bash
pnpm --filter @thread-spool/workbench test:browser
```

The [development guide](../../DEVELOPMENT.md) covers browser installation and
which checks a change needs.
