import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { toPlainDate } from "../../lib/format";
import { activity, fakeBackend, show } from "../../test-support";
import { shorten } from "./ActivityForm";
import { Timeline } from "./Timeline";

const entries = () => screen.getAllByRole("listitem");

test("stage changes can't be edited, and a contact's entries say which deal they're from", () => {
  show(
    <Timeline
      about={{ contact_id: 5 }}
      activities={[
        activity({ id: 1, kind: "stage_change", description: "Moved from New to Won" }),
        activity({ id: 2, kind: "email", deal_id: null, deal_name: null, contact_id: 5 }),
      ]}
    />,
  );
  const [change, email] = entries();
  expect(within(change).queryByRole("button")).toBeNull();
  expect(within(change).getByRole("link", { name: "Website" })).toHaveAttribute("href", "/deals/1");
  expect(email).toHaveTextContent("Email, ");
  expect(within(email).queryByRole("link")).toBeNull();
  expect(within(email).getByRole("button", { name: "Edit activity" })).toBeInTheDocument();
});

test("a new activity is about this record, and happened at this moment", async () => {
  const backend = fakeBackend({ "POST /activities": activity() });
  show(<Timeline about={{ deal_id: 1 }} activities={[]} />);

  await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
  const form = within(screen.getByRole("dialog"));
  await userEvent.click(form.getByRole("button", { name: "Log activity" }));
  expect(form.getByLabelText("What happened")).toHaveAccessibleDescription("Enter what happened");

  await userEvent.click(form.getByRole("button", { name: "Call" }));
  await userEvent.type(form.getByLabelText("What happened"), "Said yes");
  const before = Date.now();
  await userEvent.click(form.getByRole("button", { name: "Log activity" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const body = backend.changes()[0].body as Record<string, string>;
  expect(body).toMatchObject({
    kind: "call",
    description: "Said yes",
    deal_id: 1,
    follow_up_date: null,
  });
  expect(new Date(body.happened_at).getTime()).toBeGreaterThanOrEqual(before);
});

test("an edit sends only what changed, with the time in UTC", async () => {
  const backend = fakeBackend({ "PATCH /activities/1": activity() });
  show(<Timeline about={{ deal_id: 1 }} activities={[activity()]} />);

  await userEvent.click(screen.getByRole("button", { name: "Edit activity" }));
  const when = screen.getByLabelText("When");
  fireEvent.change(when, { target: { value: "2999-01-01T10:00" } });
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(when).toHaveAccessibleDescription("Enter a time that isn't in the future");

  fireEvent.change(when, { target: { value: "2026-05-06T10:30" } });
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(backend.changes()).toHaveLength(1));
  expect(backend.changes()[0].body).toEqual({
    happened_at: new Date(2026, 4, 6, 10, 30).toISOString(),
  });
});

test("a follow-up can be marked done, and goes back if that fails", async () => {
  const backend = fakeBackend({ "PATCH /activities/1": new Response("no", { status: 500 }) });
  show(
    <Timeline
      about={{ deal_id: 1 }}
      activities={[
        activity({ follow_up_date: "2020-01-02", overdue: true }),
        activity({ id: 2, follow_up_date: toPlainDate(new Date()) }),
      ]}
    />,
  );
  expect(screen.getByRole("checkbox", { name: "Follow up today" })).not.toBeChecked();

  const late = screen.getByRole("checkbox", { name: /overdue/ });
  await userEvent.click(late);
  expect(backend.changes()[0].body).toEqual({ done: true });
  expect(await screen.findByText(/nothing was changed/)).toBeInTheDocument();
  expect(late).not.toBeChecked();
});

test("a long description is shortened in the delete dialog", () => {
  expect(shorten("Called Sam\nabout signs")).toBe("Called Sam about signs");
  expect(shorten("Asked about the start date, and whether the two older sites can move")).toBe(
    "Asked about the start date, and whether the two older sites…",
  );
  expect(shorten("x".repeat(80))).toBe(`${"x".repeat(60)}…`);
});
