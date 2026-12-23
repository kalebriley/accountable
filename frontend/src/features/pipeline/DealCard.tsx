import { useDraggable } from "@dnd-kit/core";
import { type KeyboardEvent, useLayoutEffect, useRef } from "react";
import { Link } from "react-router";
import type { Deal } from "../../api/types";
import { CloseDate } from "../../components/Chip";
import { Figure } from "../../components/Figure";
import { money } from "../../lib/format";
import styles from "./Pipeline.module.css";

export const HOW_TO_MOVE = "how-to-move";

interface DealCardProps {
  deal: Deal;
  /** Being moved now, by mouse or keyboard. */
  moving?: "mouse" | "keyboard";
  /** The last card moved by keyboard keeps the focus, even when it changes column. */
  keepFocus: boolean;
  onKeyDown: (event: KeyboardEvent) => void;
}

export function DealCard({ deal, moving, keepFocus, onKeyDown }: DealCardProps) {
  const { listeners, setNodeRef } = useDraggable({ id: deal.id });
  const card = useRef<HTMLElement>(null);

  // Changing column makes a new element, and the focus is lost with the old one
  useLayoutEffect(() => {
    if (keepFocus && document.activeElement === document.body) card.current?.focus();
  }, [keepFocus]);

  useLayoutEffect(() => {
    if (moving === "keyboard") card.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  });

  return (
    <article
      ref={(element) => {
        card.current = element;
        setNodeRef(element);
      }}
      className={styles.card}
      data-deal={deal.id}
      data-moving={moving}
      tabIndex={0}
      aria-label={deal.name}
      aria-describedby={HOW_TO_MOVE}
      {...listeners}
      onKeyDown={(event) => {
        // Not for keys pressed on the link inside
        if (event.target === event.currentTarget) onKeyDown(event);
      }}
    >
      <CardFace deal={deal} />
    </article>
  );
}

/** What's on a card. Also used for the copy that follows the mouse. */
export function CardFace({ deal }: { deal: Deal }) {
  return (
    <>
      <div className={styles.title}>
        <Link to={`/deals/${deal.id}`} draggable={false}>
          {deal.name}
        </Link>
        <span>{deal.organization_name}</span>
      </div>
      <div className={styles.figures}>
        <Figure size={14} className={styles.worth}>
          {money(deal.value)}
        </Figure>
        <span className="mono">{deal.probability}%</span>
      </div>
      <div className={styles.date}>
        <CloseDate deal={deal} />
      </div>
    </>
  );
}
