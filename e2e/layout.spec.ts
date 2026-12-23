import type { Page } from "@playwright/test";
import { layoutProblems } from "./layoutProblems";
import { button, dialog, expect, SECTIONS, test } from "./support";

// The narrowest window the app is made for, both sides of 1150px, where the sidebar shrinks,
// and enough in between to catch a panel that runs out of room
const WIDTHS = [480, 540, 600, 680, 767, 768, 850, 960, 1024, 1149, 1150, 1280, 1440, 1920];

/** Fails with every problem at every width, not just the first. */
async function expectToFit(page: Page) {
  const problems: Record<string, string[]> = {};
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    // The charts are redrawn a moment after the window changes size
    const end = Date.now() + 1000;
    let found = await layoutProblems(page);
    while (found.length && Date.now() < end) found = await layoutProblems(page);
    if (found.length) problems[width] = found;
  }
  expect.soft(problems, `layout problems on ${page.url()} at each window width`).toEqual({});
}

for (const section of SECTIONS) {
  test(`${section} fits at every width`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation").getByRole("link", { name: section }).click();
    await expect(page.getByRole("heading", { level: 1, name: section })).toBeVisible();
    await expect(page.getByText("Calder Logistics").or(page.getByText("Recent activity")).first()).toBeVisible();
    await expectToFit(page);
  });
}

for (const [list, name] of [
  ["organizations", "Calder Logistics"],
  ["contacts", "Elena Sorokin"],
  ["deals", "Warehouse scanning"],
  // Late, which adds a line
  ["deals", "Winter menu boards"],
]) {
  test(`the page of ${name} fits at every width`, async ({ page }) => {
    await page.goto(`/${list}`);
    await page.getByRole("searchbox").fill(name);
    await page.getByRole("rowheader", { name }).getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expectToFit(page);
  });
}

test("a form with errors fits at every width", async ({ page }) => {
  await page.goto("/deals");
  await button(page, "Add deal").click();
  await dialog(page).getByRole("button", { name: "Add deal" }).click();
  await expect(dialog(page).getByText("Enter a name for the deal")).toBeVisible();
  await expectToFit(page);
});

// The last one is the most a deal can be worth
for (const value of [1_400_000, 12_000_000, 900_000_000, 1_000_000_000_000]) {
  test(`a deal worth ${value.toLocaleString("en-US")} fits at every width`, async ({ page, request }) => {
    const deal = { name: "Large deal", value, stage: "Negotiation", close_date: "2020-01-31" };
    const { id } = await (await request.post("/api/deals", { data: deal })).json();
    for (const address of ["/", "/pipeline", "/deals", `/deals/${id}`]) {
      await page.goto(address);
      await expect(page.getByRole("region").first()).toBeVisible();
      await expectToFit(page);
    }
  });
}
