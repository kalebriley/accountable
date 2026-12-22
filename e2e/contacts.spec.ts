import { button, dialog, expect, names, row, search, test } from "./support";

test("add, find, sort, edit and delete a contact", async ({ page }) => {
  await page.goto("/contacts");
  await button(page, "Add contact").click();
  await page.getByLabel("Name").fill("Zoe Quill");
  await page.getByLabel("Organization").selectOption("Juniper Foods");
  await page.getByLabel("Email").fill("zoe@juniperfoods.example");
  await dialog(page).getByRole("button", { name: "Add contact" }).click();
  await expect(page.getByText("Contact added")).toBeVisible();

  await page.getByRole("button", { name: "Name" }).click();
  await expect(page.getByRole("rowheader").first()).toHaveText("Zoe Quill");
  await expect(row(page, "Zoe Quill")).toContainText("Lead");

  await search(page, "zoe@");
  await button(page, "Edit Zoe Quill").click();
  await page.getByLabel("Status", { exact: true }).selectOption("Customer");
  await page.getByLabel("Job title").fill("Buyer");
  await button(page, "Save").click();
  await expect(row(page, "Zoe Quill")).toContainText("Customer");
  await page.reload();
  await search(page, "buyer");
  await expect(row(page, "Zoe Quill")).toContainText("Juniper Foods");

  await button(page, "Delete Zoe Quill").click();
  await button(page, "Cancel").click();
  await expect(row(page, "Zoe Quill")).toBeVisible();
  await button(page, "Delete Zoe Quill").click();
  await button(page, "Delete contact").click();
  await expect(row(page, "Zoe Quill")).toHaveCount(0);
});

test("filter by status, together with a search", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: /^Lead \d+$/ }).click();
  await expect(page.getByRole("rowheader").first()).toHaveText("Ben Adeyemi");
  const leads = await names(page);
  expect(leads.length).toBeGreaterThan(3);
  expect(leads).toContain("Rosa Delgado");
  expect(leads).not.toContain("Diego Ramos");

  await search(page, "juniper");
  await expect.poll(() => names(page)).toEqual(["Rosa Delgado"]);
  await page.getByRole("button", { name: /^All \d+$/ }).click();
  await expect.poll(() => names(page)).toEqual(["Diego Ramos", "Rosa Delgado"]);
});
