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

test("each stage's usual probability is the same in the form and in what's saved", async ({ page }) => {
  for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]) {
    await page.goto("/deals");
    await button(page, "Add deal").click();
    await page.getByLabel("Name").fill(`Zebra ${stage}`);
    await page.getByLabel("Value in US dollars").fill("1000");
    await page.getByLabel("Stage").selectOption(stage);
    const shown = await page.getByLabel("Probability (%)").inputValue();
    await dialog(page).getByRole("button", { name: "Add deal" }).click();
    await expect(page.getByText("Deal added")).toBeVisible();
    await search(page, `Zebra ${stage}`);
    await expect(row(page, `Zebra ${stage}`)).toContainText(`${shown}%`);
  }
});

test("a late deal's page shows its date in the late color", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("row", { name: "Late" }).first().getByRole("rowheader").getByRole("link").click();
  await expect(page.getByText("This deal is late")).toBeVisible();
  const date = page.getByRole("region", { name: "Stage" }).getByText(/^[A-Z][a-z]{2} \d+, \d{4}$/);
  await expect(date).toHaveCSS("color", "rgb(184, 28, 69)");
});
