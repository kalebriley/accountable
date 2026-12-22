import { test as withServers } from "@playwright/test";
import { Servers } from "./servers";
import { button, dialog, expect, names, resetData, row, search, test } from "./support";

const SECTIONS = ["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"];

test("every section opens from the sidebar, with an address of its own", async ({ page }) => {
  await page.goto("/");
  for (const section of SECTIONS) {
    await page.getByRole("navigation").getByRole("link", { name: section }).click();
    await expect(page.getByRole("heading", { level: 1, name: section })).toBeVisible();
    await expect(page.getByRole("link", { name: section, exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: section })).toBeVisible();
  }
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Deals" })).toBeVisible();
});

test("an address that doesn't exist says so", async ({ page }) => {
  await page.goto("/nowhere");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("the reset command brings back the sample data while the app is open", async ({ page, servers }) => {
  await page.goto("/organizations");
  await button(page, "Delete Calder Logistics").click();
  await button(page, "Delete organization").click();
  await expect(row(page, "Calder Logistics")).toHaveCount(0);
  resetData(servers.database);
  await page.reload();
  await expect(row(page, "Calder Logistics")).toBeVisible();
});

const ownServers = withServers.extend<{ servers: Servers }>({
  servers: async ({}, use, { parallelIndex }) => {
    const servers = new Servers(50 + parallelIndex);
    try {
      await servers.start();
      await use(servers);
    } finally {
      await servers.stop();
    }
  },
});

ownServers("a new database has sample data, and changes last after a restart", async ({ page, servers }) => {
  await page.goto(servers.url);
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Recent activity" }).getByRole("listitem")).toHaveCount(5);
  await page.getByRole("link", { name: "Pipeline" }).click();
  await expect(page.getByRole("article")).toHaveCount(40);
  await page.getByRole("link", { name: "Deals" }).click();
  await expect(page.getByText("1 to 12 of 40")).toBeVisible();
  await page.getByRole("link", { name: "Contacts" }).click();
  await expect(page.getByText("1 to 12 of 24")).toBeVisible();
  await page.getByRole("link", { name: "Organizations" }).click();
  await expect(page.getByText("1 to 12 of 12")).toBeVisible();

  await button(page, "Add organization").click();
  await page.getByLabel("Name").fill("Kept Company");
  await dialog(page).getByRole("button", { name: "Add organization" }).click();
  await expect(page.getByText("Organization added")).toBeVisible();
  await button(page, "Delete Juniper Foods").click();
  await button(page, "Delete organization").click();
  await expect(row(page, "Juniper Foods")).toHaveCount(0);

  await servers.stopBackend();
  await servers.startBackend();
  await page.reload();
  await expect(page.getByText("1 to 12 of 12")).toBeVisible();
  expect(await names(page)).toContain("Kept Company");
  expect(await names(page)).not.toContain("Juniper Foods");
});

ownServers("says when the backend has stopped, and recovers", async ({ page, servers }) => {
  await page.goto(`${servers.url}/organizations`);
  await expect(page.getByText("1 to 12 of 12")).toBeVisible();
  await servers.stopBackend();

  await page.getByRole("link", { name: "Contacts" }).click();
  await expect(page.getByText("This page couldn’t be loaded")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText("can't reach its backend")).toBeVisible();

  await servers.startBackend();
  await button(page, "Try again").click();
  await expect(page.getByText("1 to 12 of 24")).toBeVisible();
  await search(page, "elena");
  expect(await names(page)).toEqual(["Elena Sorokin"]);
});
