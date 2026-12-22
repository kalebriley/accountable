import type { Page } from "@playwright/test";
import { button, dialog, expect, search, test } from "./support";

const figure = (page: Page, name: string) => page.getByRole("group", { name }).locator(".mono");
const dollars = async (page: Page, name: string) =>
  Number((await figure(page, name).textContent())!.replace(/[$,]/g, ""));

test("winning a deal changes the figures and recent activity", async ({ page }) => {
  await page.goto("/");
  await expect(figure(page, "Open pipeline")).toHaveText("$489,500");
  const won = await dollars(page, "Revenue won this month");
  const deals = await dollars(page, "Deals won this month");

  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await search(page, "warehouse scanning");
  await button(page, "Edit Warehouse scanning").click();
  await page.getByLabel("Stage").selectOption("Won");
  await button(page, "Save").click();
  await expect(dialog(page)).toHaveCount(0);

  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(figure(page, "Open pipeline")).toHaveText("$417,500");
  expect(await dollars(page, "Revenue won this month")).toBe(won + 72_000);
  expect(await dollars(page, "Deals won this month")).toBe(deals + 1);
  await expect(page.getByRole("region", { name: "Recent activity" }).getByRole("listitem").first()).toContainText(
    /Moved from Negotiation to Won.*Warehouse scanning.*Today/,
  );
});

test("a follow-up is marked done, and the charts show figures on hover", async ({ page }) => {
  await page.goto("/");
  const followUps = page.getByRole("region", { name: "Follow-ups" });
  const items = followUps.getByRole("listitem");
  await expect(items.first()).toContainText("Overdue");
  await expect(page.getByText("Three follow-ups are overdue.")).toBeVisible();
  const before = await items.count();
  await followUps.getByRole("checkbox").first().check();
  await expect(items).toHaveCount(before - 1);
  await expect(page.getByText("Two follow-ups are overdue.")).toBeVisible();

  const chart = page.getByRole("img", { name: /Revenue won by month/ });
  await chart.hover();
  await expect(chart.getByText(/^\w+ 20\d\d$/)).toBeVisible();
});
