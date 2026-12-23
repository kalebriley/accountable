import { useState } from "react";
import { Link } from "react-router";
import type { Deal } from "../../api/types";
import { Button } from "../../components/Button";
import { CloseDate, StageChip } from "../../components/Chip";
import { Panel } from "../../components/Panel";
import { ShortTable } from "../../components/ShortTable";
import { money } from "../../lib/format";
import { DealForm, type NewDeal } from "./DealForm";

/** The deals on an organization's or contact's page. `start` is what a deal added here starts with. */
export function DealsPanel({ deals, start }: { deals: Deal[]; start: NewDeal }) {
  const [adding, setAdding] = useState(false);
  return (
    <Panel
      title="Deals"
      action={
        <Button icon="add" onClick={() => setAdding(true)}>
          Add deal
        </Button>
      }
    >
      <ShortTable
        label="Deals"
        rows={deals}
        empty="No deals yet."
        columns={[
          {
            header: "Deal",
            width: "36%",
            cell: (deal) => <Link to={`/deals/${deal.id}`}>{deal.name}</Link>,
          },
          { header: "Stage", width: "22%", cell: (deal) => <StageChip stage={deal.stage} /> },
          { header: "Value", width: "18%", numeric: true, cell: (deal) => money(deal.value) },
          { header: "Close date", width: "24%", cell: (deal) => <CloseDate deal={deal} /> },
        ]}
      />
      {adding && <DealForm start={start} onClose={() => setAdding(false)} />}
    </Panel>
  );
}
