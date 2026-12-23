import {
  button,
  dialog,
  expect,
  names,
  resetData,
  row,
  search,
  SECTIONS,
  test,
  testWithOwnServers,
} from "./support";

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
  await expect(page.getByText("Organization deleted")).toBeVisible();
  await expect(row(page, "Calder Logistics")).toHaveCount(0);
  resetData(servers.database);
  await page.reload();
  await expect(row(page, "Calder Logistics")).toBeVisible();
});

testWithOwnServers("a new database has sample data, and changes last after a restart", async ({ page, servers }) => {
  await page.goto("/");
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
  await expect(page.getByText("Organization deleted")).toBeVisible();
  await expect(row(page, "Juniper Foods")).toHaveCount(0);

  await servers.stopBackend();
  await servers.startBackend();
  await page.reload();
  await expect(page.getByText("1 to 12 of 12")).toBeVisible();
  expect(await names(page)).toContain("Kept Company");
  expect(await names(page)).not.toContain("Juniper Foods");
});

testWithOwnServers("says when the backend has stopped, and recovers", async ({ page, servers, expectError }) => {
  expectError({ url: "/api/contacts", status: 502 });
  await page.goto("/organizations");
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

test("a page from another address on this computer can't read or change anything", async ({ request }) => {
  const headers = { Origin: "http://localhost:3000", "Access-Control-Request-Method": "DELETE" };
  for (const method of ["GET", "OPTIONS"]) {
    const answer = await request.fetch("/api/deals", { method, headers });
    expect(answer.headers()).not.toHaveProperty("access-control-allow-origin");
  }
});

test("a page left open overnight loads the new day's figures", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 31, 23, 50) });
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Follow-ups" })).toBeVisible();
  let loads = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/dashboard")) loads += 1;
  });
  await page.clock.runFor("05:00");
  expect(loads).toBe(0);
  await page.clock.runFor("10:00");
  await expect.poll(() => loads).toBe(1);
});
