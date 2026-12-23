import { useDroppable } from "@dnd-kit/core";
import type { ReactNode } from "react";
import type { Deal, Stage } from "../../api/types";
import { ExpectedRevenue } from "../../components/ExpectedRevenue";
import { Figure } from "../../components/Figure";
import { Icon } from "../../components/Icon";
import { money } from "../../lib/format";
import { STAGES } from "../../lib/stages";
import { totals } from "./cardOrder";
import styles from "./Pipeline.module.css";

interface ColumnProps {
  stage: Stage;
  /** The cards its figures are for. These don't change until a card is dropped. */
  cards: Deal[];
  onAdd: () => void;
  children: ReactNode;
}

export function Column({ stage, cards, onAdd, children }: ColumnProps) {
  // Only so that dnd-kit knows which list to scroll
  const { setNodeRef } = useDroppable({ id: stage });
  const { count, value, expected } = totals(cards);

  return (
    <section className={styles.column} aria-label={stage} data-stage={stage}>
      <div className={styles.top}>
        <div className={styles.name}>
          <span style={{ background: STAGES[stage].color }} />
          <h2>{stage}</h2>
          <span className="mono">{count}</span>
        </div>
        <Figure size={17} spacing={-0.03} className={styles.value}>
          {money(value)}
        </Figure>
        <ExpectedRevenue amount={expected} />
      </div>
      <button type="button" className={styles.add} aria-label={`Add deal to ${stage}`} onClick={onAdd}>
        <Icon name="add" />
        Add deal
      </button>
      <div ref={setNodeRef} className={styles.cards}>
        {children}
      </div>
    </section>
  );
}
