import { createColumnHelper } from "@tanstack/react-table";
import { Link } from "react-router";
import { useDeals } from "../../api/deals";
import type { Deal } from "../../api/types";
import { CloseDate, StageChip } from "../../components/Chip";
import type { features } from "../../components/DataTable";
import { ListPage } from "../../components/ListPage";
import { money } from "../../lib/format";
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

export function DealsPage() {
  return (
    <ListPage
      title="Deals"
      thing="deal"
      query={useDeals()}
      columns={columns}
      defaultSort={{ id: "close_date", desc: true }}
      firstStep="Add your first deal to start your pipeline."
      form={(deal, onClose) => <DealForm deal={deal} onClose={onClose} />}
      deletion={(deal, onClose) => <DeleteDeal deal={deal} onClose={onClose} />}
    />
  );
}
