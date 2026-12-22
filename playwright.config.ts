import { defineConfig } from "@playwright/test";

// Different ports from `npm run dev`, so the tests never touch an app that's already running.
const backendUrl = "http://127.0.0.1:8100";
const frontendUrl = "http://127.0.0.1:5273";

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  use: {
    baseURL: frontendUrl,
    channel: "chrome",
  },
  webServer: [
    {
      command: "uv run uvicorn backend.main:app --host 127.0.0.1 --port 8100",
      url: `${backendUrl}/api/health`,
      reuseExistingServer: false,
    },
    {
      command: "npm run dev --workspace frontend -- --port 5273",
      url: frontendUrl,
      env: { ACCOUNTABLE_BACKEND_URL: backendUrl },
      reuseExistingServer: false,
    },
  ],
});
