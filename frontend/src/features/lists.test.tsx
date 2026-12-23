import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { contact, deal, fakeBackend, organization, show } from "../test-support";
import { ContactsPage } from "./contacts/ContactsPage";
import { DealsPage } from "./deals/DealsPage";
import { OrganizationsPage } from "./organizations/OrganizationsPage";

const names = () => screen.getAllByRole("rowheader").map((cell) => cell.textContent);

test("an empty list offers the next step", async () => {
  fakeBackend({ "GET /deals": [], "GET /organizations": [], "GET /contacts": [] });
  show(<DealsPage />);
  expect(await screen.findByText("No deals yet")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Add deal" }));
  expect(screen.getByRole("dialog", { name: "Add deal" })).toBeInTheDocument();
});

test("contacts can be filtered by status and searched together", async () => {
  fakeBackend({
    "GET /contacts": [
      contact({ id: 1, name: "Ann" }),
      contact({ id: 2, name: "Bob", status: "customer" }),
      contact({ id: 3, name: "Bea", status: "customer" }),
    ],
  });
  show(<ContactsPage />);
  const filter = await screen.findByRole("group", { name: "Filter by status" });
  expect(within(filter).getAllByRole("button").map((button) => button.textContent)).toEqual([
    "All 3",
    "Lead 1",
    "Qualified 0",
    "Customer 2",
  ]);

  await userEvent.click(within(filter).getByRole("button", { name: "Customer 2" }));
  expect(names()).toEqual(["Bea", "Bob"]);
  await userEvent.type(screen.getByRole("searchbox"), "bo");
  expect(names()).toEqual(["Bob"]);
});

test("choosing a status goes back to the first page", async () => {
  fakeBackend({
    "GET /contacts": Array.from({ length: 40 }, (_, index) =>
      contact({ id: index + 1, name: `Person ${index + 1}`, status: index < 30 ? "customer" : "lead" }),
    ),
  });
  show(<ContactsPage />);
  const next = await screen.findByRole("button", { name: "Next" });
  await userEvent.click(next);
  await userEvent.click(next);
  expect(screen.getByText("25 to 36 of 40")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Customer 30" }));
  expect(screen.getByText("1 to 12 of 30")).toBeInTheDocument();
});

test("deals are listed with the latest close date first, and late ones marked", async () => {
  fakeBackend({
    "GET /deals": [
      deal({ id: 1, name: "No date" }),
      deal({ id: 2, name: "Old", close_date: "2026-01-02", late: true }),
      deal({ id: 3, name: "New", close_date: "2026-03-04" }),
    ],
  });
  show(<DealsPage />);
  await waitFor(() => expect(names()).toEqual(["New", "Old", "No date"]));
  expect(screen.getByRole("row", { name: /Old/ })).toHaveTextContent("Jan 2, 2026Late");
  expect(screen.getAllByText("Late")).toHaveLength(1);
});

test("deleting an organization or a contact says what happens to what's linked", async () => {
  fakeBackend({
    "GET /organizations": [organization({ contact_count: 2, deal_count: 1 })],
    "GET /contacts": [contact({ deal_count: 1, activity_count: 2 })],
  });
  show(
    <>
      <OrganizationsPage />
      <ContactsPage />
    </>,
  );
  await userEvent.click(await screen.findByRole("button", { name: "Delete Acme" }));
  expect(screen.getByRole("dialog")).toHaveTextContent(
    "Its 2 contacts and 1 deal will be kept, with no organization.",
  );
  await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await userEvent.click(await screen.findByRole("button", { name: "Delete Sam" }));
  expect(screen.getByRole("dialog")).toHaveTextContent(
    "Their 1 deal will be kept, with no main contact. Their 2 activities will be deleted too.",
  );
});
