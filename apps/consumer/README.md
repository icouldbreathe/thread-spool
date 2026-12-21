# Package consumer

This private app uses `@icouldbreathe/thread-spool` as a host would: through its built
exports and stylesheet, never its source. It exists to test the package. To develop
components, use [the workbench](../workbench/README.md).

## How it works

[src/adapter.ts](src/adapter.ts) has its own small adapter and data. Do not share code
with the workbench. CI copies this app out of the repository and installs the packed
library with npm, so it can depend only on public packages.

URL parameters set the viewer, the data, the width and some configuration. In browser
tests, build the URL with [`consumerUrl`](tests/browser/consumer.ts). To make the next
request fail, call `window.consumerVerification.failNext(instance, operation)`.

## How to use

From the repository root:

```bash
pnpm dev:consumer
pnpm check:consumer
pnpm --filter @thread-spool/consumer test:browser
```

The browser tests use the build that `check:consumer` creates.

| Script | Proves that |
| --- | --- |
| `typecheck` | The public types work under bundler and NodeNext resolution |
| `test:ssr` | The package renders a skeleton without browser globals or adapter calls |
| `test:entry` | The main entry does not import Zod |
| `test:adapter` | This app's own adapter works |
| `test:browser` | Discussions, contrast and thread lines work in Chromium |
