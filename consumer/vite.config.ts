import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// An independent browser consumer: package exports resolve dist, with no source
// aliases, Tailwind script, playground CSS, API proxy, or host internal selectors.
export default defineConfig({
  root: fileURLToPath(new URL("..", import.meta.url)),
  plugins: [react()],
  // Keep playground and built-consumer dependency optimization independent.
  cacheDir: "node_modules/.vite-consumer",
  resolve: { dedupe: ["react", "react-dom"] },
  optimizeDeps: {
    entries: ["consumer.html"],
    exclude: ["@icouldbreathe/thread-spool"],
  },
});
