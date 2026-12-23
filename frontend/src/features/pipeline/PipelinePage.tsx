import { type ReactNode, useState } from "react";
import type { Stage } from "../../api/types";
import { Button } from "../../components/Button";
import { PageHeading } from "../../components/PageHeading";
import { Loaded } from "../../components/States";
import { money } from "../../lib/format";
import { openTotals } from "../../lib/stages";
import { DealForm } from "../deals/DealForm";
import { Board } from "./Board";
import styles from "./Pipeline.module.css";
import { useBoard } from "./useBoard";

export function PipelinePage() {
  const { query, deals, today, save } = useBoard();
  const [addingTo, setAddingTo] = useState<Stage>();
  const totals = deals && openTotals(deals);

  return (
    <div className={styles.page}>
      <PageHeading title="Pipeline" subtitle="Drag a card to change its stage or its place.">
        {totals && (
          <dl className={styles.totals}>
            <Total label="Open deals">{totals.count}</Total>
            <Total label="Total value">{money(totals.value)}</Total>
            <Total label="Expected revenue">{money(totals.expected)}</Total>
          </dl>
        )}
        <Button look="primary" icon="add" onClick={() => setAddingTo("New")}>
          Add deal
        </Button>
      </PageHeading>
      <Loaded query={query}>
        {() => <Board deals={deals ?? []} today={today} onMove={save} onAdd={setAddingTo} />}
      </Loaded>
      {addingTo && <DealForm start={{ stage: addingTo }} onClose={() => setAddingTo(undefined)} />}
    </div>
  );
}

function Total({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="mono">{children}</dd>
    </div>
  );
}
