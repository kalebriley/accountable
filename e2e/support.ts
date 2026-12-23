import { execFileSync } from "node:child_process";
import { test as base, expect, type Page } from "@playwright/test";
import { Servers } from "./servers";

export { expect };

/** Puts the test database back to the sample data, with the same command a user would run. */
export function resetData(database: string) {
  execFileSync("uv", ["run", "python", "-m", "backend.sample_data.seed"], {
    env: { ...process.env, ACCOUNTABLE_DB: database },
  });
}

interface ExpectedError {
  /** Part of the address that failed. */
  url: string;
  /** The status it answers with. */
  status: number;
}

/**
 * Fails any test that leaves an error in the browser's console, unless the test said to expect it,
 * or that asks another computer for anything.
 */
export const test = base.extend<
  { expectError: (error: ExpectedError) => void },
  { servers: Servers }
>({
  // Each worker has its own copy of the app, so tests can run side by side
  servers: [
    async ({}, use, { parallelIndex }) => {
      const servers = new Servers(parallelIndex);
      try {
        await servers.start();
        await use(servers);
      } finally {
        await servers.stop();
      }
    },
    { scope: "worker" },
  ],
  baseURL: ({ servers }, use) => use(servers.url),

  expectError: [
    async ({ page, servers }, use) => {
      resetData(servers.database);
      const expected: ExpectedError[] = [];
      const found: { text: string; url: string }[] = [];
      page.on("console", (message) => {
        if (message.type() !== "error") return;
        found.push({ text: message.text(), url: message.location().url });
      });
      page.on("pageerror", (error) => found.push({ text: String(error), url: "" }));
      const outside: string[] = [];
      page.on("request", (request) => {
        const { protocol, hostname } = new URL(request.url());
        if (protocol.startsWith("http") && hostname !== "127.0.0.1") outside.push(request.url());
      });

      await use((error) => expected.push(error));

      const unexpected = found.filter(
        ({ text, url }) =>
          !expected.some((error) => url.includes(error.url) && text.includes(`status of ${error.status}`)),
      );
      expect(unexpected, "errors in the browser's console").toEqual([]);
      expect(outside, "requests to other computers").toEqual([]);
    },
    { auto: true },
  ],
});

export const row = (page: Page, name: string) => page.getByRole("row", { name });
export const dialog = (page: Page) => page.getByRole("dialog");
export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** The names down the first column of the list on screen. */
export const names = (page: Page) => page.getByRole("rowheader").allTextContents();

export async function search(page: Page, text: string) {
  await page.getByRole("searchbox").fill(text);
}
