import { screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { deal, fakeBackend, show } from "../../test-support";
import { DealPage } from "./DealPage";

function open(changes: Parameters<typeof deal>[0]) {
  fakeBackend({ "GET /deals/1": { ...deal(changes), timeline: [] } });
  show(<DealPage />, "/deals/1", "/deals/:id");
}

const barColors = async () =>
  (await screen.findAllByRole("listitem")).map(
    (step) => (step.firstElementChild as HTMLElement).style.background,
  );

test("the progress bar keeps the stages an open deal has been through", async () => {
  open({ stage: "Qualified", furthest_stage: "Proposal", expected_revenue: 250 });
  expect(await barColors()).toEqual([
    "var(--sea-green)",
    "var(--marigold)",
    "var(--coral)",
    "var(--line)",
    "var(--line)",
  ]);
  expect(screen.getByText("Qualified, now")).toHaveAttribute("aria-current", "step");
  expect(screen.getByText("$250")).toBeInTheDocument();
});

test("a lost deal shows how far it got, and has no expected revenue", async () => {
  open({ stage: "Lost", furthest_stage: "New", expected_revenue: null, close_date: "2026-05-06" });
  expect(await barColors()).toEqual([
    "var(--sea-green)",
    "var(--line)",
    "var(--line)",
    "var(--line)",
    "var(--gray)",
  ]);
  expect(screen.getByText("Lost, now")).toBeInTheDocument();
  expect(screen.getByText("Closed")).toBeInTheDocument();
});

test("a deal that isn't there says so, without trying again", async () => {
  fakeBackend({
    "GET /deals/1": Response.json({ message: "That deal doesn't exist" }, { status: 404 }),
  });
  show(<DealPage />, "/deals/1", "/deals/:id");
  expect(await screen.findByText("That deal doesn't exist")).toBeInTheDocument();
});
