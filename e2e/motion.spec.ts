import type { APIRequestContext, Page } from "@playwright/test";
import { expect, test } from "./support";

/** How many animations haven't finished, whether they were started by CSS or by code. */
const moving = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter(({ playState }) => playState !== "finished").length);

/** How long the longest one takes, in milliseconds, with its delay. */
const longest = (page: Page) =>
  page.evaluate(() =>
    Math.max(0, ...document.getAnimations().map(({ effect }) => Number(effect?.getComputedTiming().endTime))),
  );

const firstFollowUp = (page: Page) =>
  page.getByRole("region", { name: "Follow-ups" }).getByRole("listitem").first();

/** Pages that move, and how to find their addresses. */
const PAGES: Record<string, (request: APIRequestContext) => string | Promise<string>> = {
  "the dashboard": () => "/",
  "the pipeline": () => "/pipeline",
  "a deal": async (request) => `/deals/${(await (await request.get("/api/deals")).json())[0].id}`,
};

for (const [name, address] of Object.entries(PAGES)) {
  test(`${name} moves when it opens, and soon settles`, async ({ page, request }) => {
    await page.goto(await address(request));
    await expect.poll(() => moving(page), { intervals: [10] }).toBeGreaterThan(0);
    await expect(page.getByRole("region").first()).toBeVisible();
    await expect.poll(() => moving(page), { timeout: 2500 }).toBe(0);
  });
}

test("the revenue line is drawn from left to right", async ({ page }) => {
  await page.goto("/");
  const line = page.locator(".recharts-area").first();
  await expect(line).toBeAttached();
  /** How much of its right side is still to come, part of the way through. */
  const hidden = (time: number) =>
    line.evaluate((element, time) => {
      const [drawing] = element.getAnimations();
      drawing.pause();
      drawing.currentTime = time;
      return Number(getComputedStyle(element).clipPath.match(/inset\(0(?:px|%)? ([\d.]+)%/)?.[1] ?? 0);
    }, time);
  const [early, later] = [await hidden(400), await hidden(650)];
  expect(early).toBeLessThan(100);
  expect(early).toBeGreaterThan(later);
  expect(later).toBeGreaterThan(0);
});

test("a follow-up is crossed out before it goes, and the others stay", async ({ page }) => {
  await page.goto("/");
  const all = page.getByRole("region", { name: "Follow-ups" }).getByRole("listitem");
  await expect(firstFollowUp(page)).toBeVisible();
  const before = await all.count();
  const name = (await firstFollowUp(page).getByRole("paragraph").textContent())!;

  await firstFollowUp(page).getByRole("checkbox").click();
  await expect(all.getByText(name)).toHaveCSS("text-decoration-line", "line-through");
  await expect(all).toHaveCount(before - 1);
  await expect(all.getByText(name)).toHaveCount(0);
});

test("two follow-ups ticked quickly both leave from where they were", async ({ page }) => {
  await page.goto("/");
  const all = page.getByRole("region", { name: "Follow-ups" }).getByRole("listitem");
  await expect(firstFollowUp(page)).toBeVisible();
  const before = await all.count();
  await all.first().locator("..").evaluate((list) => {
    const orders: string[][] = [];
    const note = () => orders.push([...list.children].map((item) => item.querySelector("p")!.textContent!));
    note();
    new MutationObserver(note).observe(list, { childList: true });
    Object.assign(window, { orders });
  });
  // An ordinary click would wait for the first one to have left
  await all.nth(0).getByRole("checkbox").dispatchEvent("click");
  await page.waitForTimeout(150);
  await all.nth(1).getByRole("checkbox").dispatchEvent("click");
  await expect(all).toHaveCount(before - 2);

  const orders = await page.evaluate(() => (window as unknown as { orders: string[][] }).orders);
  for (const order of orders) expect(order).toEqual(orders[0].filter((each) => order.includes(each)));
});

test.describe("with the computer set to reduce motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing moves", async ({ page, request }) => {
    for (const [name, address] of Object.entries(PAGES)) {
      await page.goto(await address(request));
      await expect(page.getByRole("region").first()).toBeVisible();
      expect(await longest(page), name).toBeLessThan(1);
    }
  });

  test("a dropped card is in its place at once", async ({ page }) => {
    await page.goto("/pipeline");
    const card = page.getByRole("region", { name: "New", exact: true }).getByRole("article").first();
    const target = (await page.getByRole("region", { name: "Qualified" }).getByRole("article").first().boundingBox())!;
    await card.hover();
    await page.mouse.down();
    await page.mouse.move(target.x + 40, target.y + 10, { steps: 6 });
    await page.mouse.up();
    expect(await longest(page)).toBeLessThan(1);
  });
});
