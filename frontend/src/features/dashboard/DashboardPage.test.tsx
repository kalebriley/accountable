import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import type { Dashboard } from "../../api/types";
import { activity, fakeBackend, show } from "../../test-support";
import { DashboardPage, summary } from "./DashboardPage";
import { funnelPath } from "./Funnel";

const stages = ["New", "Qualified", "Proposal", "Negotiation"] as const;

function dashboard(changes: Partial<Dashboard> = {}): Dashboard {
  return {
    today: "2026-12-22",
    months: Array.from({ length: 12 }, (_, index) => ({
      month: `2026-${String(index + 1).padStart(2, "0")}-01`,
      revenue: index * 1000,
      deals: index,
    })),
    open_pipeline: {
      deals: 1,
      late: 0,
      value: 5000,
      expected_revenue: 500,
      stages: stages.map((stage) => ({ stage, value: 5000, expected_revenue: 500 })),
    },
    funnel: [...stages, "Won" as const].map((stage) => ({ stage, value: 5000, share: 0.415 })),
    follow_ups: [],
    recent_activity: [],
    ...changes,
  };
}

const figure = (name: string) => screen.getByRole("group", { name });

test("shows the four figures, and every month to screen readers", async () => {
  fakeBackend({ "GET /dashboard": dashboard() });
  show(<DashboardPage />);
  expect(await screen.findByText("Tuesday, December 22. No follow-ups are overdue.")).toBeInTheDocument();
  expect(figure("Revenue won this month")).toHaveTextContent("$11,000$10,000 in November");
  expect(figure("Deals won this month")).toHaveTextContent("1110 in November");
  expect(figure("Open pipeline")).toHaveTextContent("$5,0001 open deal, 0 late");
  expect(figure("Expected revenue")).toHaveTextContent("$500");
  expect(screen.getByRole("img", { name: /Revenue won by month/ })).toHaveAccessibleName(
    /January: \$0, February: \$1,000, .*December: \$11,000\.$/,
  );
  expect(screen.getByRole("img", { name: /Deals won by month. January: 0 deals, February: 1 deal,/ })).toBeInTheDocument();
  expect(screen.getAllByText("42% of value")).toHaveLength(5);
  expect(screen.getByText(/^Nothing to follow up\. To plan one,/)).toBeInTheDocument();
});

test("a database with nothing in it still shows", async () => {
  const empty = dashboard();
  fakeBackend({
    "GET /dashboard": {
      ...empty,
      months: empty.months.map((month) => ({ ...month, revenue: 0, deals: 0 })),
      open_pipeline: {
        deals: 0,
        late: 0,
        value: 0,
        expected_revenue: 0,
        stages: stages.map((stage) => ({ stage, value: 0, expected_revenue: 0 })),
      },
      funnel: empty.funnel.map((stage) => ({ ...stage, value: 0, share: 0 })),
    },
  });
  show(<DashboardPage />);
  expect(await screen.findByText(/^Nothing yet\. What you log/)).toBeInTheDocument();
  expect(document.body.innerHTML).not.toContain("NaN");
});

test("a follow-up is marked done from here", async () => {
  const waiting = activity({ follow_up_date: "2026-12-16", overdue: true });
  let done = false;
  const backend = fakeBackend({
    "GET /dashboard": () => dashboard({ follow_ups: done ? [] : [waiting] }),
    "PATCH /activities/1": () => {
      done = true;
      return waiting;
    },
  });
  show(<DashboardPage />);
  const box = await screen.findByRole("checkbox", { name: "Mark done: Spoke to Sam" });
  const item = within(box.closest("li")!);
  expect(item.getByText("Overdue, Dec 16")).toBeInTheDocument();
  expect(item.getByRole("link", { name: "Website" })).toHaveAttribute("href", "/deals/1");
  await userEvent.click(box);
  expect(await screen.findByText(/^Nothing to follow up\. To plan one,/)).toBeInTheDocument();
  expect(backend.changes()[0].body).toEqual({ done: true });
});

test("the line under the heading counts what's overdue", () => {
  const overdue = activity({ overdue: true });
  const line = (number: number) =>
    summary({ today: "2026-12-22", follow_ups: [activity(), ...Array(number).fill(overdue)] });
  expect(line(1)).toBe("Tuesday, December 22. One follow-up is overdue.");
  expect(line(12)).toBe("Tuesday, December 22. 12 follow-ups are overdue.");
});

test("a funnel stage goes from its own share to the next one's", () => {
  expect(funnelPath(1, 0.92, 0.5)).toMatch(/^M146 8 C211 8 211 50 286 50 L286 150 .* 146 192 Z$/);
  expect(funnelPath(0, 0, 0)).toContain("M2 99");
});

test("a follow-up marked done can be undone", async () => {
  const waiting = activity({ follow_up_date: "2026-12-16", overdue: true });
  let done = false;
  const backend = fakeBackend({
    "GET /dashboard": () => dashboard({ follow_ups: done ? [] : [waiting] }),
    "PATCH /activities/1": () => {
      done = !done;
      return { ...waiting, done };
    },
  });
  show(<DashboardPage />);
  await userEvent.click(await screen.findByRole("checkbox", { name: "Mark done: Spoke to Sam" }));
  await screen.findByText(/^Nothing to follow up/);
  expect(screen.getByText("“Spoke to Sam” is done")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Undo" }));

  expect(await screen.findByRole("checkbox", { name: "Mark done: Spoke to Sam" })).not.toBeChecked();
  expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
  expect(backend.changes().map(({ body }) => body)).toEqual([{ done: true }, { done: false }]);
});
