import type { Stage } from "../../api/types";

/** Half the gap between two columns, so there's always one under the pointer. */
const HALF_GAP = 6;

/**
 * Finds where on the board the pointer is: which column, and how many of its cards are above. The
 * card being dragged isn't counted. Returns undefined if the pointer is off the board.
 */
export function dropPlace(board: HTMLElement, pointer: { x: number; y: number }, dealId: number) {
  for (const column of board.querySelectorAll<HTMLElement>("[data-stage]")) {
    const { left, right, top, bottom } = column.getBoundingClientRect();
    const isOver =
      pointer.x >= left - HALF_GAP &&
      pointer.x < right + HALF_GAP &&
      pointer.y >= top &&
      pointer.y <= bottom;
    if (!isOver) continue;

    const others = [...column.querySelectorAll<HTMLElement>("[data-deal]")].filter(
      (card) => card.dataset.deal !== String(dealId),
    );
    const above = others.filter((card) => {
      const box = card.getBoundingClientRect();
      return pointer.y > box.top + box.height / 2;
    });
    return { stage: column.dataset.stage as Stage, position: above.length };
  }
  return undefined;
}
