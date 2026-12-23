import type { Stage, Status } from "../api/types";

interface Look {
  color: string;
  tint: string;
  text: string;
}

const green = { color: "var(--sea-green)", tint: "var(--sea-green-tint)", text: "var(--sea-green-text)" };
const yellow = { color: "var(--marigold)", tint: "var(--marigold-tint)", text: "var(--marigold-text)" };
const orange = { color: "var(--coral)", tint: "var(--coral-tint)", text: "var(--coral-text)" };
const blue = { color: "var(--cerulean)", tint: "var(--cerulean-tint)", text: "var(--cerulean-text)" };

/** The usual probabilities match backend/deals/stages.py, which is where the rules are. */
export const STAGES: Record<Stage, Look & { probability: number; open: boolean }> = {
  New: { ...green, probability: 10, open: true },
  Qualified: { ...yellow, probability: 25, open: true },
  Proposal: { ...orange, probability: 50, open: true },
  Negotiation: { ...blue, probability: 75, open: true },
  Won: {
    color: "var(--midnight)",
    tint: "var(--midnight-tint)",
    text: "var(--midnight)",
    probability: 100,
    open: false,
  },
  Lost: {
    color: "var(--gray)",
    tint: "var(--gray-tint)",
    text: "var(--quiet-text)",
    probability: 0,
    open: false,
  },
};
export const STAGE_NAMES = Object.keys(STAGES) as Stage[];

export const STATUSES: Record<Status, Look & { label: string }> = {
  lead: { ...green, label: "Lead" },
  qualified: { ...yellow, label: "Qualified" },
  customer: { ...blue, label: "Customer" },
};
export const STATUS_NAMES = Object.keys(STATUSES) as Status[];

/** The value and expected revenue of the open deals among these. */
export function openTotals(deals: { stage: Stage; value: number; probability: number }[]) {
  const open = deals.filter((deal) => STAGES[deal.stage].open);
  return {
    count: open.length,
    value: open.reduce((sum, deal) => sum + deal.value, 0),
    expected: open.reduce((sum, deal) => sum + deal.value * deal.probability, 0) / 100,
  };
}
