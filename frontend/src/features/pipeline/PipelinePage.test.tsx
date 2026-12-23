import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test } from "vitest";
import { deal, fakeBackend, laterAnswer, show } from "../../test-support";
import { PipelinePage } from "./PipelinePage";

const first = deal({ id: 1, name: "First", position: 0 });
const second = deal({ id: 2, name: "Second", position: 1 });

const stage = (name: string) => screen.getByRole("region", { name });
const cards = (name: string) =>
  within(stage(name))
    .queryAllByRole("article")
    .map((card) => card.getAttribute("aria-label"));

async function pressOn(name: string, keys: string) {
  (await screen.findByRole("article", { name })).focus();
  await userEvent.keyboard(keys);
}

test("a card moved by keyboard keeps the focus, and is saved when it's dropped", async () => {
  const saved = deal({ ...first, stage: "Qualified", probability: 25, expected_revenue: 250 });
  let deals = [first, second];
  const backend = fakeBackend({
    "GET /deals": () => deals,
    "POST /deals/1/move": () => (deals = [saved, { ...second, position: 0 }]),
  });
  show(<PipelinePage />);

  await pressOn("First", " {ArrowRight}");
  expect(cards("Qualified")).toEqual(["First"]);
  expect(screen.getByRole("article", { name: "First" })).toHaveFocus();
  expect(screen.getByText("Qualified, 1 of 1")).toBeInTheDocument();
  expect(within(stage("Qualified")).getByText("Expected")).toHaveTextContent("Expected $0");
  expect(backend.changes()).toEqual([]);

  await userEvent.keyboard(" ");
  expect(within(stage("Qualified")).getByText("Expected")).toHaveTextContent("Expected $250");
  await waitFor(() =>
    expect(backend.changes()).toEqual([
      { call: "POST /deals/1/move", body: { stage: "Qualified", position: 0 } },
    ]),
  );
  expect(screen.getByRole("article", { name: "First" })).toHaveFocus();
});

test("Escape puts a card back, and dropping it where it was saves nothing", async () => {
  const backend = fakeBackend({ "GET /deals": [first, second] });
  show(<PipelinePage />);
  await pressOn("First", " {ArrowRight}{ArrowRight}{Escape}");
  expect(cards("New")).toEqual(["First", "Second"]);
  expect(screen.getByRole("article", { name: "First" })).toHaveFocus();
  await userEvent.keyboard(" {ArrowDown}{ArrowUp} ");
  expect(cards("New")).toEqual(["First", "Second"]);
  expect(backend.changes()).toEqual([]);
});

test("the card and the totals go back when a save fails", async () => {
  fakeBackend({
    "GET /deals": [first, second],
    "POST /deals/1/move": new Response("no", { status: 500 }),
  });
  show(<PipelinePage />);
  await pressOn("First", " {ArrowRight} ");
  expect(await screen.findByText(/The card was put back/)).toBeInTheDocument();
  expect(cards("New")).toEqual(["First", "Second"]);
  expect(cards("Qualified")).toEqual([]);
  expect(within(stage("New")).getByText("$2,000")).toBeInTheDocument();
});

test("each column adds a deal to its own stage", async () => {
  fakeBackend({ "GET /deals": [first], "GET /organizations": [], "GET /contacts": [] });
  show(<PipelinePage />);
  await userEvent.click(await screen.findByRole("button", { name: "Add deal to Proposal" }));
  expect(screen.getByLabelText("Stage")).toHaveValue("Proposal");
  expect(screen.getByLabelText("Probability (%)")).toHaveValue("50");
});

test("when a save fails, the moves waiting behind it are taken back too", async () => {
  const saving = laterAnswer();
  const backend = fakeBackend({
    "GET /deals": [first, second],
    "POST /deals/1/move": saving.answer,
    "POST /deals/2/move": [],
  });
  show(<PipelinePage />);
  await pressOn("First", " {ArrowRight} ");
  await pressOn("First", " {ArrowRight} ");
  await pressOn("Second", " {ArrowRight} ");
  expect([cards("New"), cards("Qualified"), cards("Proposal")]).toEqual([[], ["Second"], ["First"]]);

  saving.give(new Response("no", { status: 500 }));
  expect(await screen.findByText(/Your last 3 moves were undone/)).toBeInTheDocument();
  expect([cards("New"), cards("Qualified"), cards("Proposal")]).toEqual([["First", "Second"], [], []]);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(backend.changes()).toEqual([
    { call: "POST /deals/1/move", body: { stage: "Qualified", position: 0 } },
  ]);
});

test("moves still being saved are kept when the page is left and opened again", async () => {
  const saving = laterAnswer();
  fakeBackend({ "GET /deals": [first, second], "POST /deals/1/move": saving.answer });
  function Pages() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button onClick={() => setOpen(!open)}>Leave or return</button>
        {open && <PipelinePage />}
      </>
    );
  }
  show(<Pages />);
  await pressOn("First", " {ArrowRight} ");
  await userEvent.dblClick(screen.getByRole("button", { name: "Leave or return" }));
  expect([cards("New"), cards("Qualified")]).toEqual([["Second"], ["First"]]);
  await pressOn("Second", " {ArrowRight} ");

  saving.give(new Response("no", { status: 500 }));
  expect(await screen.findByText(/Your last 2 moves were undone/)).toBeInTheDocument();
  await waitFor(() => expect([cards("New"), cards("Qualified")]).toEqual([["First", "Second"], []]));
});
