# Isolated consumer fixture

Run `pnpm build`, then `pnpm verify:consumer`. The latter packs with pnpm,
validates with publint and attw, installs the archive with explicit peers into
a temporary directory outside the repository, checks loading/seeded SSR and
strict NodeNext/bundler types, and builds production browser assets. It requires
registry access or the temporary npm cache. No source alias or symlink supplies
the library. `node-next.mts` and `contract.tsx` exercise public types;
`package-ssr.mjs` exercises public runtime exports and provider modes.
`browser.d.ts` declares stylesheet imports for the bundler fixture only; it is
excluded from the NodeNext and SSR checks, which need no CSS declarations or loaders.

Use `THREAD_SPOOL_KEEP_CONSUMER=1 pnpm verify:consumer` to retain the isolated
consumer and print its production HTML path. Serve that `production` directory
with a static localhost server and open `/consumer.html` for production review.
Use `THREAD_SPOOL_SSR_NODE=/absolute/path/to/node22` to repeat runtime checks on
the tested Node 22.0.0 minimum as well as the development runtime.

Start `pnpm dev:consumer` and open `/consumer.html` on the printed localhost URL.
This page imports the built package and its public stylesheet with a separate
Vite configuration, no source aliases, and no Tailwind or playground stylesheet.

After rebuilding the package, restart the consumer dev server before reviewing
the result. Vite can retain transformed `dist/` modules even after a browser
reload because changes to build output are ignored by its watcher.

The fixture provides independent default/night instances, viewer controls,
request delay/failure controls, reset, and selectable discussion widths. The
host stylesheet targets its shell and explicit customization classes only.
