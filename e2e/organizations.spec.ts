import { button, dialog, expect, names, row, search, test } from "./support";

test("add, find, sort, edit and delete an organization", async ({ page, expectError }) => {
  await page.goto("/organizations");
  await expect(page.getByText("12 organizations")).toBeVisible();

  // Add, after getting the website wrong
  await button(page, "Add organization").click();
  await page.getByLabel("Name").fill("Zephyr Bikes");
  await page.getByLabel("Industry").fill("Cycling");
  await page.getByLabel("Website").fill("not a website");
  expectError({ url: "/api/organizations", status: 422 });
  await dialog(page).getByRole("button", { name: "Add organization" }).click();
  await expect(page.getByText("Enter a web address, such as company.com")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Zephyr Bikes");
  await page.getByLabel("Website").fill("zephyrbikes.example");
  await dialog(page).getByRole("button", { name: "Add organization" }).click();
  await expect(page.getByText("Organization added")).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);

  // Sort
  await expect(page.getByText("1 to 12 of 13")).toBeVisible();
  await page.getByRole("button", { name: "Name" }).click();
  await expect(page.getByRole("rowheader").first()).toHaveText("Zephyr Bikes");
  await page.getByRole("button", { name: "Open value" }).click();
  await page.getByRole("button", { name: "Open value" }).click();
  await expect(page.getByRole("rowheader").first()).toHaveText("Calder Logistics");

  // Find
  await search(page, "CYCLING");
  await expect.poll(() => names(page)).toEqual(["Zephyr Bikes"]);

  // Edit
  await button(page, "Edit Zephyr Bikes").click();
  await page.getByLabel("Name").fill("Zephyr Cycles");
  await button(page, "Save").click();
  await expect(row(page, "Zephyr Cycles")).toContainText("zephyrbikes.example");
  await page.reload();
  await search(page, "zephyr");
  await expect.poll(() => names(page)).toEqual(["Zephyr Cycles"]);

  // Delete, after changing our mind once
  await button(page, "Delete Zephyr Cycles").click();
  await expect(dialog(page)).toContainText("It has no contacts or deals.");
  await button(page, "Cancel").click();
  await expect(row(page, "Zephyr Cycles")).toBeVisible();
  await button(page, "Delete Zephyr Cycles").click();
  await button(page, "Delete organization").click();
  await expect(page.getByText("Nothing matches your search.")).toBeVisible();
});

test("deleting an organization keeps its contacts and deals", async ({ page }) => {
  await page.goto("/organizations");
  await button(page, "Delete Calder Logistics").click();
  await expect(dialog(page)).toContainText(
    "Its 3 contacts and 5 deals will be kept, with no organization.",
  );
  await button(page, "Delete organization").click();
  await expect(row(page, "Calder Logistics")).toHaveCount(0);

  await page.getByRole("link", { name: "Contacts" }).click();
  await search(page, "Elena");
  await expect(row(page, "Elena Sorokin")).toBeVisible();
  await expect(row(page, "Elena Sorokin")).not.toContainText("Calder");
});

test("contacts and deals added from an organization's page are linked to it", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Juniper Foods" }).click();

  await button(page, "Add contact").click();
  await expect(page.getByLabel("Organization")).toHaveValue(/\d+/);
  await page.getByLabel("Name").fill("Zoe Quill");
  await dialog(page).getByRole("button", { name: "Add contact" }).click();
  await page.getByRole("link", { name: "Zoe Quill" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Zoe Quill" })).toBeVisible();

  await button(page, "Add deal").click();
  await page.getByLabel("Name").fill("Zebra signs");
  await page.getByLabel("Value in US dollars").fill("1200");
  await dialog(page).getByRole("button", { name: "Add deal" }).click();
  await expect(row(page, "Zebra signs")).toBeVisible();

  await page.getByRole("link", { name: "Juniper Foods" }).click();
  await expect(row(page, "Zebra signs")).toContainText("$1,200");
  await expect(row(page, "Zoe Quill")).toContainText("Lead");

  // Deleting from a page goes back to the list
  await page.getByRole("link", { name: "Zebra signs" }).click();
  await button(page, "Delete").click();
  await button(page, "Delete deal").click();
  await expect(page.getByRole("heading", { level: 1, name: "Deals" })).toBeVisible();
  await expect(page.getByText("40 deals")).toBeVisible();
});

test("a record that has gone says so", async ({ page, expectError }) => {
  expectError({ url: "/api/organizations/9999", status: 404 });
  await page.goto("/organizations/9999");
  await expect(page.getByText("Nothing here")).toBeVisible();
});
