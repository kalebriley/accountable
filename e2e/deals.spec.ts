import { button, dialog, expect, names, row, search, test } from "./support";

test("add, find, sort, edit and delete a deal", async ({ page }) => {
  await page.goto("/deals");
  await expect(page.getByText("40 deals")).toBeVisible();

  await button(page, "Add deal").click();
  await page.getByLabel("Name").fill("Zebra signs");
  await page.getByLabel("Organization").selectOption("Juniper Foods");
  await page.getByLabel("Main contact").selectOption("Diego Ramos");
  await page.getByLabel("Stage").selectOption("Proposal");
  await expect(page.getByLabel("Probability (%)")).toHaveValue("50");
  await page.getByLabel("Value in US dollars").fill("950,000");
  await page.getByLabel("Expected close date").fill("2020-01-31");
  await dialog(page).getByRole("button", { name: "Add deal" }).click();
  await expect(page.getByText("Deal added")).toBeVisible();

  await page.getByRole("button", { name: "Value" }).click();
  await page.getByRole("button", { name: "Value" }).click();
  await expect(page.getByRole("rowheader").first()).toHaveText("Zebra signs");
  const added = row(page, "Zebra signs");
  await expect(added).toContainText("Diego Ramos");
  await expect(added).toContainText("$950,000");
  await expect(added).toContainText("Jan 31, 2020Late");

  await search(page, "zebra");
  await button(page, "Edit Zebra signs").click();
  await page.getByLabel("Stage").selectOption("Won");
  await button(page, "Save").click();
  await expect(added).toContainText("Won");
  await expect(added).toContainText("100%");
  await expect(added).not.toContainText("Late");
  await page.reload();
  await search(page, "zebra");
  await expect(added).toContainText("Won");

  await button(page, "Delete Zebra signs").click();
  await expect(dialog(page)).toContainText(
    "Its 1 stage change will be deleted too. Juniper Foods and Diego Ramos will be kept.",
  );
  await button(page, "Cancel").click();
  await expect(added).toBeVisible();
  await button(page, "Delete Zebra signs").click();
  await button(page, "Delete deal").click();
  await expect(page.getByText("Nothing matches your search.")).toBeVisible();
  expect(await names(page)).toEqual([]);
});
