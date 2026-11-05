import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react()],
  resolve: {
    dedupe: ["react", "react-dom", "@tanstack/react-query"],
    alias: [
      {
        find: "@icouldbreathe/thread-spool/style.css",
        replacement: fileURLToPath(
          new URL("../../packages/thread-spool/src/react/ui/styles.css", import.meta.url),
        ),
      },
      {
        find: /^@icouldbreathe\/thread-spool$/,
        replacement: fileURLToPath(
          new URL("../../packages/thread-spool/src/index.ts", import.meta.url),
        ),
      },
      {
        find: "@",
        replacement: fileURLToPath(new URL("../../packages/thread-spool/src", import.meta.url)),
      },
    ],
  },
  // Source components and lazy Devtools must share one query context.
  optimizeDeps: { exclude: ["@icouldbreathe/thread-spool"], include: ["@tanstack/react-query"] },
  // Storybook owns build output; Vite preview serves that same static directory.
  build: { outDir: "production" },
});
