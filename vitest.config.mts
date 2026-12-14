import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Front-end unit tests. Components are rendered to HTML on the server side (no browser DOM),
// and the game server keeps its own node:test suite under server/.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  esbuild: { jsx: "automatic" },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "node",
  },
});
