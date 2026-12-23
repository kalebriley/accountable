import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { test as base, expect, type Page } from "@playwright/test";
import { Servers } from "./servers";

export { expect };

export const SECTIONS = ["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"];

/** Puts the test database back to the sample data, with the same command a user would run. */
export function resetData(database: string) {
  // Without a path, the command would reset the user's own data
  if (!database.startsWith(tmpdir())) throw new Error(`"${database}" isn't a test database`);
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
const watched = base.extend<{ expectError: (error: ExpectedError) => void }>({
  expectError: [
    async ({ page }, use) => {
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

async function withServers(number: number, use: (servers: Servers) => Promise<void>) {
  const servers = new Servers(number);
  try {
    await servers.start();
    await use(servers);
  } finally {
    await servers.stop();
  }
}

/** For most tests. They share a copy of the app, which has the sample data at the start of each. */
export const test = watched.extend<{ sampleData: void }, { servers: Servers }>({
  // Each worker has its own, so tests can run side by side
  servers: [({}, use, { parallelIndex }) => withServers(parallelIndex, use), { scope: "worker" }],
  baseURL: ({ servers }, use) => use(servers.url),
  sampleData: [
    async ({ servers }, use) => {
      resetData(servers.database);
      await use();
    },
    { auto: true },
  ],
});

/** For tests that need a new database, or that stop the backend. */
export const testWithOwnServers = watched.extend<{ servers: Servers }>({
  servers: ({}, use, { parallelIndex }) => withServers(50 + parallelIndex, use),
  baseURL: ({ servers }, use) => use(servers.url),
});

export const row = (page: Page, name: string) => page.getByRole("row", { name });
export const dialog = (page: Page) => page.getByRole("dialog");
export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** The names down the first column of the list on screen. */
export const names = (page: Page) => page.getByRole("rowheader").allTextContents();

export async function search(page: Page, text: string) {
  await page.getByRole("searchbox").fill(text);
}
