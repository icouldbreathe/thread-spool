# Built-package consumer

This private app is the sole interactive development application. It imports
`@icouldbreathe/thread-spool` and its public stylesheet from built output, with
no private library imports or source aliases.

From the repository root, use `pnpm dev`. The library builds first, then pnpm
runs tsdown watch and Vite in parallel. Vite tracks the linked package's built
modules, so TypeScript and CSS changes refresh the browser. Ctrl-C stops both.
The application is served at `/`.

The gallery covers independent default/night themes, viewer/guest controls,
request delays and one-shot failures, reset, empty discussions, replies,
pagination, semantic prose, widths and public Avatar/class overrides. Devtools
use the default discussion's QueryClient and load only during development.
The retired live-backend proxy belongs to the future host integration example.

## Checks

Root `pnpm check` builds the library, then runs this project's checks:

- `typecheck`: strict bundler, NodeNext and tooling/browser-test configurations.
  The editor extends the bundler config. Browser stylesheet declarations stay
  out of the NodeNext checks; `skipLibCheck` is false.
- `test:ssr`: loading and seeded rendering, public stylesheet resolution,
  host-created QueryClient, provider modes and no browser globals/CSS loaders.
- `test:adapter`: paging, batched replies, mutations, escaping, failures and reset.
- `build`: the ordinary Vite production build, written to `production/`.
- `test:browser`: Playwright serves that production build and checks replies,
  collapse, read/mutation recovery, themes, narrow layout, viewer controls,
  loading/empty states and reduced motion.

To run only this app's non-browser checks after a library build:

```bash
pnpm --filter @thread-spool/consumer check
```

Install the browser once with
`pnpm --filter @thread-spool/consumer exec playwright install chromium`.

## Archive installation

Root `pnpm check:package` builds/packs the library and runs publint and attw on
`/tmp/thread-spool.tgz`. The [CI workflow](../../.github/workflows/check.yml) copies
this app outside the repository, replaces `workspace:*` with that archive,
installs dependencies with npm and runs the same non-browser checks. Direct
consumer dependency versions are pinned; npm resolves transitive dependencies
normally. No custom dependency graph or emitted-artifact parsers are involved.
The workspace browser suite runs once, and the archive's SSR test additionally
runs on Node 22.0.0. All development/tooling checks use Node 24.15+.
