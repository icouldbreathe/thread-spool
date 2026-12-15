# Public-package verification consumer

This private Vite application verifies `@icouldbreathe/thread-spool` through its
built public exports and stylesheet. It has no source aliases, Storybook dependency,
workbench imports or backend credentials. Source component development belongs to
[the workbench](../workbench/README.md).

Run `pnpm dev:consumer` from the workspace root to build/watch the library and
start this app at http://127.0.0.1:5175. The page mounts a discussion directly.

## Verification setup

[src/adapter.ts](src/adapter.ts) owns explicit verification data and a small adapter.
It is independent from the workbench fixture. URL parameters initialize the test
page's viewer, data counts, latency, root-total inclusion, width and selected public
configuration values; [browser URLs](tests/browser/consumer.ts) construct these.
`independent=true` also mounts a guest discussion with a night theme. There is no
control panel or persisted setup. Reloading creates new adapters and clears input.

`window.consumerVerification.failNext(instance, operation)` lets browser tests
reject the next create or root-read call of one instance. The hook is part of this
private verification app, not a library export.

## Checks

Build the library first, then use:

```bash
pnpm --filter @thread-spool/consumer check
pnpm --filter @thread-spool/consumer exec playwright install chromium
pnpm --filter @thread-spool/consumer test:browser
```

- `typecheck`: strict bundler and NodeNext public contracts, browser source, and tooling.
- `lint`: source, config and type/browser fixtures using the workspace's root ESLint setup.
- `test`: SSR, adapter and main-entry import tests; each also has a focused command below.
- `test:ssr`: public exports, stylesheet resolution and skeleton SSR in both provider modes, without browser globals or adapter calls.
- `test:entry`: the built root entry and its chunks import no Zod.
- `test:adapter`: verification setup, writes, failure isolation and cancellation.
- `build`: Vite production output in `production/`.
- `test:browser`: public package behavior against that production output on port 4175.

CI also copies this app outside the repository, substitutes the library archive
for `workspace:*`, installs with npm and runs the non-browser checks with
`npm run check`. The copied app needs no pnpm installation to run these checks.
Archive SSR additionally runs on Node 22.0.0; tooling uses Node 24.15+.
Workspace `check:consumer` and `check:projects` run lint before the portable
consumer `check`. The isolated archive check does not need the workspace ESLint setup.
