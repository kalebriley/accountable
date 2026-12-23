import { describe, expect, test } from "vitest";
import type { Deal } from "../../api/types";
import { deal } from "../../test-support";
import { applyMove, arrowMove, changesNothing, column, totals } from "./cardOrder";

const TODAY = "2026-06-15";

const board = [
  deal({ id: 1, stage: "New", position: 0, value: 1000, probability: 33, expected_revenue: 330 }),
  deal({ id: 2, stage: "New", position: 1, value: 2000, expected_revenue: 200 }),
  deal({ id: 3, stage: "New", position: 2, value: 4000, expected_revenue: 400 }),
  deal({ id: 4, stage: "Won", position: 0, close_date: "2026-01-02", expected_revenue: null }),
  deal({ id: 5, stage: "Won", position: 1, close_date: "2026-01-03", expected_revenue: null }),
];

const ids = (deals: Deal[], stage: Deal["stage"]) => column(deals, stage).map(({ id }) => id);
const places = (deals: Deal[], stage: Deal["stage"]) =>
  column(deals, stage).map(({ position }) => position);
const find = (deals: Deal[], id: number) => deals.find((each) => each.id === id)!;

describe("moving within a column", () => {
  test.each([
    { dealId: 1, position: 2, order: [2, 3, 1] },
    { dealId: 1, position: 1, order: [2, 1, 3] },
    { dealId: 3, position: 0, order: [3, 1, 2] },
    { dealId: 2, position: 1, order: [1, 2, 3] },
    { dealId: 1, position: 99, order: [2, 3, 1] },
  ])("deal $dealId to $position", ({ dealId, position, order }) => {
    const after = applyMove(board, { dealId, stage: "New", position }, TODAY);
    expect(ids(after, "New")).toEqual(order);
    expect(places(after, "New")).toEqual([0, 1, 2]);
    expect(ids(after, "Won")).toEqual([4, 5]);
  });

  test("changes only its place", () => {
    const after = applyMove(board, { dealId: 1, stage: "New", position: 2 }, TODAY);
    expect(find(after, 1)).toEqual({ ...board[0], position: 2 });
  });
});

describe("moving to another column", () => {
  test("closes the gap it leaves, and takes its place", () => {
    const after = applyMove(board, { dealId: 1, stage: "Won", position: 1 }, TODAY);
    expect(ids(after, "New")).toEqual([2, 3]);
    expect(places(after, "New")).toEqual([0, 1]);
    expect(ids(after, "Won")).toEqual([4, 1, 5]);
    expect(places(after, "Won")).toEqual([0, 1, 2]);
  });

  test("works for an empty column", () => {
    const after = applyMove(board, { dealId: 2, stage: "Proposal", position: 0 }, TODAY);
    expect(ids(after, "Proposal")).toEqual([2]);
    expect(find(after, 2)).toMatchObject({ probability: 50, expected_revenue: 1000 });
  });

  test("winning a deal sets its probability and today's date", () => {
    const after = applyMove(board, { dealId: 1, stage: "Won", position: 0 }, TODAY);
    expect(find(after, 1)).toMatchObject({
      probability: 100,
      expected_revenue: null,
      close_date: TODAY,
      late: false,
    });
  });

  test("opening a won deal again keeps its date, which can make it late", () => {
    const after = applyMove(board, { dealId: 4, stage: "New", position: 0 }, TODAY);
    expect(find(after, 4)).toMatchObject({ close_date: "2026-01-02", late: true, probability: 10 });
  });
});

test("totals follow every move", () => {
  expect(totals(column(board, "New"))).toEqual({ count: 3, value: 7000, expected: 930 });
  const after = applyMove(board, { dealId: 3, stage: "Won", position: 0 }, TODAY);
  expect(totals(column(after, "New"))).toEqual({ count: 2, value: 3000, expected: 530 });
  expect(totals(column(after, "Won"))).toEqual({ count: 3, value: 6000, expected: 0 });
});

test("the board it started from isn't changed, so a failed move can go back", () => {
  const before = structuredClone(board);
  applyMove(board, { dealId: 1, stage: "Won", position: 1 }, TODAY);
  expect(board).toEqual(before);
});

test("a deal that has gone is ignored", () => {
  const move = { dealId: 99, stage: "Won" as const, position: 0 };
  expect(applyMove(board, move, TODAY)).toBe(board);
  expect(changesNothing(board, move)).toBe(true);
});

test("knows when a card is dropped where it was", () => {
  expect(changesNothing(board, { dealId: 3, stage: "New", position: 2 })).toBe(true);
  expect(changesNothing(board, { dealId: 3, stage: "New", position: 9 })).toBe(true);
  expect(changesNothing(board, { dealId: 3, stage: "New", position: 1 })).toBe(false);
  expect(changesNothing(board, { dealId: 3, stage: "Won", position: 2 })).toBe(false);
});

test("arrow keys stop at the edges, and fit shorter columns", () => {
  const at = { dealId: 3, stage: "New" as const, position: 2 };
  expect(arrowMove(board, at, "ArrowDown")).toBeUndefined();
  expect(arrowMove(board, at, "ArrowLeft")).toBeUndefined();
  expect(arrowMove(board, at, "ArrowUp")).toEqual({ ...at, position: 1 });
  expect(arrowMove(board, at, "ArrowRight")).toEqual({ ...at, stage: "Qualified", position: 0 });
  expect(arrowMove(board, at, "x")).toBeUndefined();
});

test("expected revenue adds up the same in any order", () => {
  const [a, b, c] = [101, 102, 102].map((value) => deal({ value, expected_revenue: value / 10 }));
  for (const cards of [[a, b, c], [b, a, c], [b, c, a]]) expect(totals(cards).expected).toBe(30.5);
});
