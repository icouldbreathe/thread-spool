# Isolated consumer fixture

Run `pnpm build`, then `pnpm verify:consumer` to check the public CSS artifact,
declaration exports, and strict consumer types without resolving package source.

Start `pnpm dev:consumer` and open `/consumer.html` on the printed localhost URL.
This page imports the built package and its public stylesheet with a separate
Vite configuration, no source aliases, and no Tailwind or playground stylesheet.

After rebuilding the package, restart the consumer dev server before reviewing
the result. Vite can retain transformed `dist/` modules even after a browser
reload because changes to build output are ignored by its watcher.

The fixture provides independent default/night instances, viewer controls,
request delay/failure controls, reset, and selectable discussion widths. The
host stylesheet targets its shell and explicit customization classes only.
