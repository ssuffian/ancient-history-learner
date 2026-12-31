import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    // Many tests load all the content: a second or two alone, and much more on a busy computer.
    testTimeout: 20_000, hookTimeout: 20_000, environment: "node", include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"] },
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
});
