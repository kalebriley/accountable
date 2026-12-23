import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The end-to-end tests run several copies, each with its own backend and cache.
const backendUrl = process.env.ACCOUNTABLE_BACKEND_URL ?? "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  cacheDir: process.env.ACCOUNTABLE_VITE_CACHE,
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    // Or a page from anything else running on this computer could read and change the data
    cors: false,
    proxy: { "/api": backendUrl },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test-setup.ts",
  },
});
