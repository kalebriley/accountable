import { type MutationCache, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { moveDeal, useDeals } from "../../api/deals";
import type { Deal } from "../../api/types";
import { useMessage } from "../../components/Message";
import { toPlainDate } from "../../lib/format";
import { applyMove, changesNothing, type Move } from "./cardOrder";

const MOVES = ["pipeline moves"];

/**
 * The deals on the board, with the moves that are still being saved already made. When a save
 * fails, its move and the ones waiting behind it are taken away again, so the cards go back.
 */
export function useBoard() {
  const query = useDeals();
  const queryClient = useQueryClient();
  const showMessage = useMessage();
  const cache = queryClient.getMutationCache();
  const unsaved = useUnsavedMoves(cache);

  const saving = useMutation({
    mutationKey: MOVES,
    // Moves with the same scope are sent one at a time, in order
    scope: { id: MOVES[0] },
    mutationFn: ({ dealId, stage, position }: Move) => moveDeal(dealId, stage, position),
    onSuccess: async (changed) => {
      // A list that was already on its way could be from before this move
      await queryClient.cancelQueries({ queryKey: ["deals"], exact: true });
      const updates = new Map(changed.map((deal) => [deal.id, deal]));
      queryClient.setQueryData<Deal[]>(["deals"], (deals) =>
        deals?.map((deal) => updates.get(deal.id) ?? deal),
      );
    },
    onError: (error) => {
      // The moves waiting behind it were made on a board where this one had worked
      const waiting = cache.findAll({ mutationKey: MOVES, predicate: ({ state }) => state.isPaused });
      for (const move of waiting) cache.remove(move);
      const undone = waiting.length
        ? `Your last ${waiting.length + 1} moves were undone.`
        : "The card was put back.";
      showMessage(`${undone} ${error.message}`, "problem");
    },
    onSettled: () => {
      // After the last one, load everything again
      if (queryClient.isMutating({ mutationKey: MOVES }) === 1) void queryClient.invalidateQueries();
    },
  });

  const today = toPlainDate(new Date());
  const deals = query.data && unsaved.reduce((all, move) => applyMove(all, move, today), query.data);

  function save(move: Move) {
    if (deals && !changesNothing(deals, move)) saving.mutate(move);
  }

  return { query, deals, today, save };
}

const findUnsaved = (cache: MutationCache) =>
  cache.findAll({ mutationKey: MOVES, status: "pending" }).map(({ state }) => state.variables as Move);

/** The moves being saved or waiting, including any from before the page was left and opened again. */
function useUnsavedMoves(cache: MutationCache) {
  const [moves, setMoves] = useState(() => findUnsaved(cache));
  useEffect(() => {
    const update = () =>
      setMoves((moves) => {
        const found = findUnsaved(cache);
        // The cache also reports every render, so a new list each time would never stop rendering
        const same = found.length === moves.length && found.every((move, index) => move === moves[index]);
        return same ? moves : found;
      });
    update();
    return cache.subscribe(update);
  }, [cache]);
  return moves;
}
