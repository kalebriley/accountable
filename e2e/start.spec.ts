import { expect, test } from "./support";

test("the app opens and reaches its backend", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Accountable" })).toBeVisible();
  await expect(page.getByText("Backend: ok")).toBeVisible();
});
