import type { Page } from "@playwright/test";
import { button, dialog, expect, row, search, test } from "./support";

const column = (page: Page, stage: string) => page.getByRole("region", { name: stage, exact: true });
const card = (page: Page, name: string) => page.getByRole("article", { name, exact: true });

async function openBoard(page: Page) {
  await page.goto("/pipeline");
  await expect(column(page, "New").getByRole("article").first()).toBeVisible();
}

function cards(page: Page, stage: string) {
  return column(page, stage)
    .getByRole("article")
    .evaluateAll((all) => all.map((each) => each.getAttribute("aria-label")));
}

/** Drags a card so the pointer ends a little inside the top or bottom of another one. */
async function drag(page: Page, name: string, onto: string, end: "top" | "bottom") {
  await card(page, name).hover();
  await page.mouse.down();
  const target = card(page, onto);
  await target.scrollIntoViewIfNeeded();
  const before = (await target.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2, { steps: 8 });
  // The cards have made room by now, so aim again
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + (end === "top" ? 4 : box.height - 4), {
    steps: 4,
  });
  await page.mouse.up();
}

test("drag a card to another column, up and down its own, and find it there later", async ({ page }) => {
  await openBoard(page);
  const proposals = await cards(page, "Proposal");
  const fresh = await cards(page, "New");
  const total = page.getByText("Expected revenue").locator("..");
  const expectedBefore = await total.textContent();

  await drag(page, fresh[0]!, proposals[1]!, "top");
  const after = [proposals[0], fresh[0], ...proposals.slice(1)];
  await expect.poll(() => cards(page, "Proposal")).toEqual(after);
  await expect(card(page, fresh[0]!)).toContainText("50%");
  await expect(total).not.toHaveText(expectedBefore!);
  await expect(column(page, "Proposal")).toContainText(`Proposal${after.length}`);

  await drag(page, after[0]!, after.at(-1)!, "bottom");
  const reordered = [...after.slice(1), after[0]];
  await expect.poll(() => cards(page, "Proposal")).toEqual(reordered);

  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(card(page, fresh[0]!)).toBeVisible();
  expect(await cards(page, "Proposal")).toEqual(reordered);
  expect(await cards(page, "New")).toEqual(fresh.slice(1));

  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await search(page, fresh[0]!);
  await expect(row(page, fresh[0]!)).toContainText("Proposal");
});

test("a card dropped outside the board, or cancelled with Escape, goes back", async ({ page }) => {
  await openBoard(page);
  const [before, qualified] = [await cards(page, "New"), await cards(page, "Qualified")];

  await card(page, before[0]!).hover();
  await page.mouse.down();
  await page.mouse.move(700, 500, { steps: 5 });
  await page.mouse.move(100, 600, { steps: 5 });
  await page.mouse.up();
  expect(await cards(page, "New")).toEqual(before);

  await card(page, before[0]!).hover();
  await page.mouse.down();
  const over = (await card(page, qualified[0]!).boundingBox())!;
  await page.mouse.move(over.x + 40, over.y + 10, { steps: 5 });
  await expect.poll(() => cards(page, "New")).toEqual(before.slice(1));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect.poll(() => cards(page, "New")).toEqual(before);
});

test("a card dropped on the sidebar goes back, even with a column scrolled behind it", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await openBoard(page);
  const won = await cards(page, "Won");
  await card(page, won[0]!).scrollIntoViewIfNeeded();
  await column(page, "Lost").scrollIntoViewIfNeeded();
  const from = (await card(page, won[0]!).boundingBox())!;
  const sidebar = (await page.getByRole("complementary").boundingBox())!;
  await page.mouse.move(from.x + 60, from.y + 60);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 60, { steps: 2 });
  await page.mouse.move(sidebar.width / 2, from.y + 60, { steps: 4 });
  await page.mouse.up();
  await page.waitForLoadState("networkidle");
  expect(await cards(page, "Won")).toEqual(won);
});

test("move a card by keyboard", async ({ page }) => {
  await openBoard(page);
  const [name] = await cards(page, "New");
  await card(page, name!).focus();
  for (const key of ["Space", "ArrowRight", "ArrowRight", "ArrowDown", "Space"]) {
    await page.keyboard.press(key);
  }
  await expect(card(page, name!)).toBeFocused();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(card(page, name!)).toBeVisible();
  expect((await cards(page, "Proposal"))[1]).toBe(name);
});

test("a card goes back when its move can't be saved", async ({ page, expectError }) => {
  await openBoard(page);
  const [before, proposals] = [await cards(page, "New"), await cards(page, "Proposal")];
  expectError({ url: "/move", status: 500 });
  await page.route("**/move", (route) => route.fulfill({ status: 500, body: "no" }));
  await drag(page, before[0]!, proposals[0]!, "top");
  await expect(page.getByText("The card was put back.")).toBeVisible();
  expect(await cards(page, "New")).toEqual(before);
});

test("a deal added from a column goes to its top, and a click opens a card's deal", async ({ page }) => {
  await page.goto("/pipeline");
  await button(page, "Add deal to Negotiation").click();
  await page.getByLabel("Name").fill("Zebra signs");
  await page.getByLabel("Value in US dollars").fill("5000");
  await page.getByLabel("Expected close date").fill("2020-01-31");
  await dialog(page).getByRole("button", { name: "Add deal" }).click();
  await expect(card(page, "Zebra signs")).toContainText("75%");
  await expect(card(page, "Zebra signs")).toContainText("Late");
  expect((await cards(page, "Negotiation"))[0]).toBe("Zebra signs");
  await page.getByRole("link", { name: "Zebra signs" }).click();
  await expect(page.getByText("Negotiation, now")).toBeVisible();
});

test("quick moves are saved one at a time, in order", async ({ page }) => {
  await openBoard(page);
  const [name] = await cards(page, "New");
  let [saving, most] = [0, 0];
  const sent: string[] = [];
  await page.route("**/move", async (route) => {
    most = Math.max(most, ++saving);
    sent.push(route.request().postDataJSON().stage);
    await new Promise((resolve) => setTimeout(resolve, 250));
    const response = await route.fetch();
    saving--;
    await route.fulfill({ response });
  });

  await card(page, name!).focus();
  for (let times = 0; times < 3; times++) {
    for (const key of ["Space", "ArrowRight", "Space"]) await page.keyboard.press(key);
  }
  await expect.poll(async () => (await cards(page, "Negotiation"))[0]).toBe(name);
  await expect.poll(() => sent).toEqual(["Qualified", "Proposal", "Negotiation"]);
  await expect.poll(() => saving).toBe(0);
  expect(most).toBe(1);

  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(card(page, name!)).toBeVisible();
  expect((await cards(page, "Negotiation"))[0]).toBe(name);
  await page.getByRole("link", { name: name! }).click();
  await expect(page.getByText(/^Moved from/)).toHaveCount(3);
});
