import { defineConfig } from "@playwright/test";

// The tests start their own copies of the app. See e2e/support.ts and e2e/servers.ts.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  use: { channel: "chrome" },
});
