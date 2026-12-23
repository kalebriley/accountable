import { useList, usePage, useSave } from "./queries";
import { request } from "./request";
import type { Deal, DealPage, Stage } from "./types";

export const useDeals = () => useList<Deal>("deals");
export const useDeal = (id: string) => usePage<DealPage>("deals", id);
export const useSaveDeal = () => useSave<Deal>("deals");

/** Moves a card on the pipeline. Returns every deal in the columns that changed. */
export const moveDeal = (id: number, stage: Stage, position: number) =>
  request<Deal[]>("POST", `/deals/${id}/move`, { stage, position });
