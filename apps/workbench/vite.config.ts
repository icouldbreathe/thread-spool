import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react()],
  resolve: { dedupe: ["react", "react-dom", "@tanstack/react-query"] },
  // The excluded linked package and lazy Devtools must share one query context.
  optimizeDeps: { exclude: ["@icouldbreathe/thread-spool"], include: ["@tanstack/react-query"] },
  // Storybook owns build output; Vite preview serves that same static directory.
  build: { outDir: "production" },
});
