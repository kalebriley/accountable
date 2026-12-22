import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The end-to-end tests point this at their own backend.
const backendUrl = process.env.ACCOUNTABLE_BACKEND_URL ?? "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: { "/api": backendUrl },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test-setup.ts",
  },
});
