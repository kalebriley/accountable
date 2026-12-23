import type { Deal, Stage } from "../../api/types";
import { STAGE_NAMES, STAGES } from "../../lib/stages";

/** Puts a deal at a place in a stage's column. The top is position 0. */
export interface Move {
  dealId: number;
  stage: Stage;
  position: number;
}

export function column(deals: Deal[], stage: Stage) {
  return deals.filter((deal) => deal.stage === stage).sort((a, b) => a.position - b.position);
}

/** The figures of some deals, such as those in a column or all the open ones. */
export function totals(cards: Deal[]) {
  // Whole numbers until the end, as adding fractions gives a different total for each order
  const open = cards.filter(({ stage }) => STAGES[stage].open);
  const percents = open.reduce((sum, { value, probability }) => sum + value * probability, 0);
  return {
    count: cards.length,
    value: cards.reduce((sum, deal) => sum + deal.value, 0),
    expected: percents / 100,
  };
}

/**
 * What the board will be after a move. It follows the same rules as backend/deals, so the
 * figures can change before the save has finished. `today` is a plain date.
 */
export function applyMove(deals: Deal[], move: Move, today: string): Deal[] {
  const deal = deals.find(({ id }) => id === move.dealId);
  if (!deal) return deals;

  const moved = deal.stage === move.stage ? deal : changeStage(deal, move.stage, today);
  const others = deals.filter(({ id }) => id !== deal.id);
  const cards = column(others, move.stage);
  cards.splice(clamp(move.position, 0, cards.length), 0, moved);

  const places = new Map<number, number>();
  for (const stage of [deal.stage, move.stage]) {
    const changed = stage === move.stage ? cards : column(others, stage);
    changed.forEach(({ id }, position) => places.set(id, position));
  }
  return [...others, moved].map((each) => {
    const position = places.get(each.id) ?? each.position;
    return position === each.position ? each : { ...each, position };
  });
}

function changeStage(deal: Deal, stage: Stage, today: string): Deal {
  const { open, probability } = STAGES[stage];
  return {
    ...deal,
    stage,
    probability,
    expected_revenue: open ? (deal.value * probability) / 100 : null,
    close_date: open ? deal.close_date : today,
    late: open && deal.close_date !== null && deal.close_date < today,
  };
}

/** Whether a move leaves the deal where it already is. */
export function changesNothing(deals: Deal[], move: Move) {
  const deal = deals.find(({ id }) => id === move.dealId);
  if (!deal) return true;
  const last = column(deals, move.stage).length - 1;
  return deal.stage === move.stage && deal.position === clamp(move.position, 0, last);
}

/** Where an arrow key takes a deal that's been picked up, or undefined if it can't go further. */
export function arrowMove(deals: Deal[], from: Move, key: string): Move | undefined {
  if (key === "ArrowUp" || key === "ArrowDown") {
    const others = column(deals, from.stage).filter(({ id }) => id !== from.dealId);
    const position = from.position + (key === "ArrowUp" ? -1 : 1);
    return position < 0 || position > others.length ? undefined : { ...from, position };
  }
  if (key !== "ArrowLeft" && key !== "ArrowRight") return undefined;
  const stage = STAGE_NAMES[STAGE_NAMES.indexOf(from.stage) + (key === "ArrowLeft" ? -1 : 1)];
  if (!stage) return undefined;
  const others = column(deals, stage).filter(({ id }) => id !== from.dealId);
  return { ...from, stage, position: Math.min(from.position, others.length) };
}

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(value, high));
}
