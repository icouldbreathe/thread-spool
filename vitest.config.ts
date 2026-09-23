import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@/lib/supabaseClient": resolve(
        import.meta.dirname,
        "test/support/supabaseClient.ts"
      ),
      "@/stores/authStore": resolve(
        import.meta.dirname,
        "test/support/authStore.ts"
      ),
      "@": resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    clearMocks: true,
    restoreMocks: true,
  },
});
