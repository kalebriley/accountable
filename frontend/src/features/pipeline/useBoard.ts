import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useDeals } from "../../api/records";
import { request } from "../../api/request";
import type { Deal } from "../../api/types";
import { useMessage } from "../../components/Message";
import { toPlainDate } from "../../lib/format";
import { applyMove, changesNothing, type Move } from "./board";

const MOVES = ["pipeline moves"];

/**
 * The deals on the board, with the moves that are still being saved already made. When a save
 * fails, its move is taken away again, so the card goes back.
 */
export function useBoard() {
  const query = useDeals();
  const queryClient = useQueryClient();
  const showMessage = useMessage();
  const [unsaved, setUnsaved] = useState<Move[]>([]);

  const saving = useMutation({
    mutationKey: MOVES,
    // Moves with the same scope are sent one at a time, in order
    scope: { id: MOVES[0] },
    mutationFn: ({ dealId, stage, position }: Move) =>
      request<Deal[]>("POST", `/deals/${dealId}/move`, { stage, position }),
    onSuccess: async (changed) => {
      // A list that was already on its way could be from before this move
      await queryClient.cancelQueries({ queryKey: ["deals"], exact: true });
      const updates = new Map(changed.map((deal) => [deal.id, deal]));
      queryClient.setQueryData<Deal[]>(["deals"], (deals) =>
        deals?.map((deal) => updates.get(deal.id) ?? deal),
      );
    },
    onError: (error) => showMessage(`The card was put back. ${error.message}`, "problem"),
    onSettled: (_data, _error, move) => {
      setUnsaved((moves) => moves.filter((each) => each !== move));
      // After the last one, load everything again
      if (queryClient.isMutating({ mutationKey: MOVES }) === 1) void queryClient.invalidateQueries();
    },
  });

  const today = toPlainDate(new Date());
  const deals = query.data && unsaved.reduce((all, move) => applyMove(all, move, today), query.data);

  function save(move: Move) {
    if (!deals || changesNothing(deals, move)) return;
    setUnsaved((moves) => [...moves, move]);
    saving.mutate(move);
  }

  return { query, deals, today, save };
}
