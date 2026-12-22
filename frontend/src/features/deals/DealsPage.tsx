import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import { Link } from "react-router";
import { useDeals } from "../../api/records";
import type { Deal } from "../../api/types";
import { Button } from "../../components/Button";
import { CloseDate, StageChip } from "../../components/Chip";
import { DataTable, type features } from "../../components/DataTable";
import { PageHeading } from "../../components/PageHeading";
import { EmptyState, Loaded } from "../../components/States";
import { count, money } from "../../lib/format";
import { STAGE_NAMES } from "../../lib/stages";
import { DealForm, DeleteDeal } from "./DealForm";

const column = createColumnHelper<typeof features, Deal>();
const columns = column.columns([
  column.accessor("name", {
    header: "Name",
    meta: { width: "20%" },
    enableGlobalFilter: true,
    cell: ({ row, getValue }) => <Link to={`/deals/${row.original.id}`}>{getValue()}</Link>,
  }),
  column.accessor((row) => row.organization_name ?? undefined, {
    id: "organization",
    header: "Organization",
    meta: { width: "18%" },
    enableGlobalFilter: true,
    cell: ({ row, getValue }) =>
      row.original.organization_id && (
        <Link to={`/organizations/${row.original.organization_id}`}>{getValue()}</Link>
      ),
  }),
  column.accessor((row) => row.contact_name ?? undefined, {
    id: "contact",
    header: "Main contact",
    meta: { width: "14%" },
    enableGlobalFilter: true,
    cell: ({ row, getValue }) =>
      row.original.contact_id && (
        <Link to={`/contacts/${row.original.contact_id}`}>{getValue()}</Link>
      ),
  }),
  // Sorts in the pipeline's order
  column.accessor((row) => STAGE_NAMES.indexOf(row.stage), {
    id: "stage",
    header: "Stage",
    meta: { width: "12%" },
    cell: ({ row }) => <StageChip stage={row.original.stage} />,
  }),
  column.accessor("value", {
    header: "Value",
    meta: { width: "9%", numeric: true },
    cell: ({ getValue }) => money(getValue()),
  }),
  column.accessor("probability", {
    header: "Probability",
    meta: { width: "9%", numeric: true },
    cell: ({ getValue }) => `${getValue()}%`,
  }),
  column.accessor((row) => row.close_date ?? undefined, {
    id: "close_date",
    header: "Close date",
    meta: { width: "16%" },
    cell: ({ row }) => <CloseDate deal={row.original} />,
  }),
]);

type OpenDialog = { action: "add" } | { action: "edit" | "delete"; deal: Deal };

export function DealsPage() {
  const query = useDeals();
  const [dialog, setDialog] = useState<OpenDialog>();
  const close = () => setDialog(undefined);
  const addButton = (
    <Button look="primary" icon="add" onClick={() => setDialog({ action: "add" })}>
      Add deal
    </Button>
  );

  return (
    <>
      <PageHeading title="Deals" subtitle={query.data && count(query.data.length, "deal")}>
        {query.data?.length !== 0 && addButton}
      </PageHeading>
      <Loaded query={query}>
        {(deals) =>
          deals.length ? (
            <DataTable
              things="deals"
              data={deals}
              columns={columns}
              defaultSort={{ id: "close_date", desc: true }}
              onEdit={(deal) => setDialog({ action: "edit", deal })}
              onDelete={(deal) => setDialog({ action: "delete", deal })}
            />
          ) : (
            <EmptyState title="No deals yet" action={addButton}>
              Add your first deal to start your pipeline.
            </EmptyState>
          )
        }
      </Loaded>
      {dialog?.action === "add" && <DealForm onClose={close} />}
      {dialog?.action === "edit" && <DealForm deal={dialog.deal} onClose={close} />}
      {dialog?.action === "delete" && <DeleteDeal deal={dialog.deal} onClose={close} />}
    </>
  );
}
