import { button, dialog, expect, row, search, test } from "./support";

test("a record can be edited and deleted by keyboard, without losing the focus", async ({ page }) => {
  await page.goto("/contacts");
  await search(page, "grace liu");
  await button(page, "Edit Grace Liu").focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeVisible();

  // The focus stays in the dialog, however far it goes
  for (let times = 0; times < 12; times++) {
    await page.keyboard.press("Tab");
    await expect(dialog(page).locator(":focus")).toHaveCount(1);
  }
  await page.keyboard.press("Escape");
  await expect(button(page, "Edit Grace Liu")).toBeFocused();

  await page.keyboard.press("Enter");
  await page.getByLabel("Job title").fill("Bursar");
  await page.keyboard.press("Enter");
  await expect(row(page, "Grace Liu")).toContainText("Bursar");
  await expect(button(page, "Edit Grace Liu")).toBeFocused();

  // The button that opened this one goes with its row
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await button(page, "Delete contact").press("Enter");
  await expect(row(page, "Grace Liu")).toHaveCount(0);
  await expect(page.getByRole("main")).toBeFocused();
});
