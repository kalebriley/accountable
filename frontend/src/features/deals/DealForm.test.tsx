import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { toPlainDate } from "../../lib/format";
import { contact, deal, fakeBackend, organization, refuse, show } from "../../test-support";
import { DealForm, DeleteDeal } from "./DealForm";

const onClose = vi.fn();
const lists = { "GET /organizations": [organization()], "GET /contacts": [contact()] };
const today = toPlainDate(new Date());
const field = (label: string) => screen.getByLabelText(label);
const save = (label: string) => userEvent.click(screen.getByRole("button", { name: label }));

beforeEach(() => onClose.mockClear());

test("an edit sends only what was changed", async () => {
  const backend = fakeBackend({ ...lists, "PATCH /deals/1": deal() });
  show(<DealForm deal={deal({ probability: 33 })} onClose={onClose} />);

  await userEvent.clear(field("Value in US dollars"));
  await userEvent.type(field("Value in US dollars"), "$18,500");
  await save("Save");

  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(backend.changes()).toEqual([{ call: "PATCH /deals/1", body: { value: 18500 } }]);
  expect(await screen.findByText("Deal saved")).toBeInTheDocument();
});

test("choosing a stage shows the probability and date it will set, without sending them", async () => {
  const backend = fakeBackend({ ...lists, "PATCH /deals/1": deal() });
  show(<DealForm deal={deal({ probability: 33, close_date: "2026-09-01" })} onClose={onClose} />);

  await userEvent.selectOptions(field("Stage"), "Proposal");
  expect(field("Probability (%)")).toHaveValue("50");
  expect(field("Expected close date")).toHaveValue("2026-09-01");

  await userEvent.selectOptions(field("Stage"), "Won");
  expect(field("Probability (%)")).toHaveValue("100");
  expect(field("Close date")).toHaveValue(today);

  await userEvent.selectOptions(field("Stage"), "New");
  expect(field("Probability (%)")).toHaveValue("33");
  expect(field("Expected close date")).toHaveValue("2026-09-01");

  await userEvent.selectOptions(field("Stage"), "Lost");
  await save("Save");
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(backend.changes()[0].body).toEqual({ stage: "Lost" });
});

test("a probability or date set by hand after the stage is sent with it", async () => {
  const backend = fakeBackend({ ...lists, "PATCH /deals/1": deal() });
  show(<DealForm deal={deal({ probability: 33 })} onClose={onClose} />);

  await userEvent.selectOptions(field("Stage"), "Won");
  await userEvent.clear(field("Probability (%)"));
  await userEvent.type(field("Probability (%)"), "33");
  fireEvent.change(field("Close date"), { target: { value: "2026-01-05" } });
  await save("Save");

  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(backend.changes()[0].body).toEqual({
    stage: "Won",
    probability: 33,
    close_date: "2026-01-05",
  });
});

test("a new deal starts with what its page fills in", async () => {
  const backend = fakeBackend({ ...lists, "POST /deals": deal() });
  const start = { stage: "Proposal" as const, organization: { id: 1, name: "Acme" } };
  show(<DealForm start={start} onClose={onClose} />);

  expect(field("Probability (%)")).toHaveValue("50");
  await userEvent.type(field("Name"), "Website");
  await userEvent.type(field("Value in US dollars"), "900");
  await save("Add deal");

  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(backend.changes()[0].body).toEqual({
    name: "Website",
    value: 900,
    stage: "Proposal",
    organization_id: 1,
    contact_id: null,
  });
});

test("a new deal saves the close date on screen when its stage changes", async () => {
  const backend = fakeBackend({ ...lists, "POST /deals": deal() });
  show(<DealForm start={{ stage: "Won" }} onClose={onClose} />);
  await userEvent.type(field("Name"), "Website");
  await userEvent.type(field("Value in US dollars"), "900");
  expect(field("Close date")).toHaveValue(today);

  await userEvent.selectOptions(field("Stage"), "New");
  expect(field("Expected close date")).toHaveValue("");
  await userEvent.selectOptions(field("Stage"), "Lost");
  expect(field("Close date")).toHaveValue(today);
  await userEvent.selectOptions(field("Stage"), "Won");
  expect(field("Close date")).toHaveValue(today);

  await userEvent.selectOptions(field("Stage"), "New");
  await save("Add deal");
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(backend.changes()[0].body).not.toHaveProperty("close_date");
});

test("a save that finishes after its form was closed doesn't close another one", async () => {
  let finish = () => {};
  const saved = new Promise<Response>((resolve) => {
    finish = () => resolve(Response.json(deal()));
  });
  fakeBackend({ ...lists, "PATCH /deals/1": () => saved });
  function Page() {
    const [open, setOpen] = useState(true);
    return open ? <DealForm deal={deal()} onClose={() => (onClose(), setOpen(false))} /> : <p>Closed</p>;
  }
  show(<Page />);
  await userEvent.type(field("Name"), " two");
  await save("Save");
  await userEvent.keyboard("{Escape}");
  expect(onClose).toHaveBeenCalledTimes(1);
  finish();
  expect(await screen.findByText("Deal saved")).toBeInTheDocument();
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("problems show beside their fields, and nothing typed is lost", async () => {
  const backend = fakeBackend({
    ...lists,
    "POST /deals": refuse("name", "Use 200 characters or fewer"),
  });
  show(<DealForm onClose={onClose} />);

  await userEvent.type(field("Value in US dollars"), "lots");
  await save("Add deal");
  expect(field("Name")).toHaveAccessibleDescription("Enter a name for the deal");
  expect(field("Name")).toHaveFocus();
  expect(field("Value in US dollars")).toHaveAccessibleDescription(/whole dollars/);
  expect(field("Value in US dollars")).toHaveValue("lots");
  expect(backend.changes()).toEqual([]);

  await userEvent.clear(field("Value in US dollars"));
  await userEvent.type(field("Value in US dollars"), "900");
  await userEvent.type(field("Name"), "Website");
  await save("Add deal");
  await waitFor(() =>
    expect(field("Name")).toHaveAccessibleDescription("Use 200 characters or fewer"),
  );
  expect(field("Name")).toHaveValue("Website");
  expect(onClose).not.toHaveBeenCalled();
});

test("says when the backend can't be reached, and keeps the form open", async () => {
  fakeBackend({ ...lists, "PATCH /deals/1": new Response("", { status: 500 }) });
  show(<DealForm deal={deal()} onClose={onClose} />);
  await userEvent.type(field("Name"), " two");
  await save("Save");
  expect(await screen.findByRole("alert")).toHaveTextContent("can't reach its backend");
  expect(field("Name")).toHaveValue("Website two");
  expect(onClose).not.toHaveBeenCalled();
});

test("deleting a deal says what goes and what stays", () => {
  const full = deal({
    activity_count: 3,
    stage_change_count: 1,
    organization_name: "Acme",
    contact_name: "Sam",
  });
  show(<DeleteDeal deal={full} onClose={onClose} />);
  expect(screen.getByRole("dialog", { name: "Delete Website?" })).toHaveTextContent(
    "Its 3 activities and 1 stage change will be deleted too. Acme and Sam will be kept.",
  );
});
