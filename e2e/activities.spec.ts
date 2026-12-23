import { button, dialog, expect, search, test } from "./support";

test("an activity logged on a deal shows on its main contact, and its follow-up can be done", async ({
  page,
}) => {
  await page.goto("/deals");
  await search(page, "warehouse scanning");
  await page.getByRole("link", { name: "Warehouse scanning" }).click();
  await expect(page.getByText("Negotiation, now")).toBeVisible();

  await button(page, "Log activity").click();
  await dialog(page).getByRole("button", { name: "Call" }).click();
  await page.getByLabel("What happened").fill("Legal signed it off.");
  await page.getByLabel("Follow-up date (optional)").fill("2020-01-31");
  await dialog(page).getByRole("button", { name: "Log activity" }).click();
  await expect(page.getByText("Activity logged")).toBeVisible();
  await expect(page.getByRole("list", { name: "Timeline" }).getByRole("listitem").first()).toContainText(
    "Legal signed it off.",
  );

  // On the contact
  await page.getByRole("link", { name: "Elena Sorokin" }).click();
  const entry = page.getByRole("listitem").filter({ hasText: "Legal signed it off." });
  await expect(entry.getByRole("link", { name: "Warehouse scanning" })).toBeVisible();
  const followUp = entry.getByRole("checkbox", { name: "Follow up Jan 31, 2020, overdue" });
  await followUp.check();
  await page.reload();
  await expect(entry.getByRole("checkbox", { name: "Follow up Jan 31, 2020" })).toBeChecked();

  // Edit, then delete
  await entry.getByRole("button", { name: "Edit activity" }).click();
  await page.getByLabel("What happened").fill("Legal want one more change.");
  await button(page, "Save").click();
  const edited = page.getByRole("listitem").filter({ hasText: "Legal want one more change." });
  await expect(edited).toBeVisible();
  await edited.getByRole("button", { name: "Delete activity" }).click();
  await expect(page.getByRole("dialog", { name: "Delete “Legal want one more change.”?" })).toContainText(
    "Its follow-up will be deleted too. Warehouse scanning will be kept.",
  );
  await button(page, "Delete activity").last().click();
  await expect(edited).toHaveCount(0);
});

test("changing a deal's stage on its page adds to its timeline", async ({ page }) => {
  await page.goto("/deals");
  await search(page, "booking system");
  await page.getByRole("link", { name: "Booking system" }).click();
  await button(page, "Edit").click();
  await dialog(page).getByLabel("Stage").selectOption("Lost");
  await button(page, "Save").click();
  await expect(page.getByText("Lost, now")).toBeVisible();
  await expect(page.getByText("Moved from Proposal to Lost")).toBeVisible();
});

test("log, edit and delete an activity on a contact", async ({ page }) => {
  await page.goto("/contacts");
  await search(page, "diego");
  await page.getByRole("link", { name: "Diego Ramos" }).click();
  await button(page, "Log activity").click();
  await page.getByLabel("What happened").fill("Met at the market.");
  await dialog(page).getByRole("button", { name: "Log activity" }).click();

  const entry = page.getByRole("listitem").filter({ hasText: "Met at the market." });
  await expect(entry).toContainText("Note, ");
  await entry.getByRole("button", { name: "Edit activity" }).click();
  await dialog(page).getByRole("button", { name: "Email" }).click();
  await button(page, "Save").click();
  await expect(entry).toContainText("Email, ");

  await entry.getByRole("button", { name: "Delete activity" }).click();
  await button(page, "Cancel").click();
  await expect(entry).toBeVisible();
  await entry.getByRole("button", { name: "Delete activity" }).click();
  await dialog(page).getByRole("button", { name: "Delete activity" }).click();
  await expect(entry).toHaveCount(0);
});
