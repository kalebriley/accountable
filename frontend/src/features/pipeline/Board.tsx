import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { useRef } from "react";
import type { Deal, Stage } from "../../api/types";
import { reducedMotion } from "../../lib/motion";
import { STAGE_NAMES } from "../../lib/stages";
import { column, type Move } from "./cardOrder";
import { Column } from "./Column";
import { CardFace, DealCard, HOW_TO_MOVE } from "./DealCard";
import styles from "./Pipeline.module.css";
import { useHeldCard } from "./useHeldCard";

interface BoardProps {
  deals: Deal[];
  today: string;
  onMove: (move: Move) => void;
  onAdd: (stage: Stage) => void;
}

export function Board({ deals, today, onMove, onAdd }: BoardProps) {
  const board = useRef<HTMLDivElement>(null);
  const card = useHeldCard({ deals, today, board, onMove });
  const { held } = card;
  const heldDeal = deals.find((deal) => deal.id === held?.move.dealId);
  // A short distance, so that a click on a card's link isn't taken for a drag
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  return (
    <DndContext
      sensors={sensors}
      accessibility={SILENT}
      onDragStart={({ active }) => card.pickUpWithMouse(Number(active.id))}
      onDragEnd={card.drop}
      onDragCancel={card.putBack}
    >
      <p id={HOW_TO_MOVE} hidden>
        Press Space to pick up this deal, the arrow keys to move it, Space to drop it, or Escape to
        put it back.
      </p>
      <p role="status" className="visually-hidden">
        {card.announcement}
      </p>
      <div className={styles.scroll}>
        <div ref={board} className={styles.board}>
          {STAGE_NAMES.map((stage) => (
            <Column key={stage} stage={stage} cards={column(deals, stage)} onAdd={() => onAdd(stage)}>
              {column(card.shown, stage).map(({ id }) => {
                // While it's held, a card keeps the figures it had
                const deal = deals.find((each) => each.id === id)!;
                return (
                  <DealCard
                    key={id}
                    deal={deal}
                    moving={held?.move.dealId === id ? held.by : undefined}
                    keepFocus={card.keyboardDeal === id}
                    onKeyDown={(event) => card.onCardKeyDown(event, deal)}
                  />
                );
              })}
            </Column>
          ))}
        </div>
      </div>
      <DragOverlay dropAnimation={reducedMotion() ? null : SETTLE}>
        {held?.by === "mouse" && heldDeal && (
          <div className={`${styles.card} ${styles.floating}`}>
            <CardFace deal={heldDeal} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

/** A dropped card glides into its place. The same curve as --ease, which can't be used here. */
const SETTLE = { duration: 180, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" };

/** The board makes its own announcements, because its keyboard moves don't go through dnd-kit. */
const SILENT = {
  announcements: {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
  },
};
