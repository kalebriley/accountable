import { createColumnHelper } from "@tanstack/react-table";
import { Link } from "react-router";
import { useOrganizations } from "../../api/organizations";
import type { Organization } from "../../api/types";
import type { features } from "../../components/DataTable";
import { ListPage } from "../../components/ListPage";
import { money, shortWebsite } from "../../lib/format";
import { DeleteOrganization, OrganizationForm } from "./OrganizationForm";

const column = createColumnHelper<typeof features, Organization>();
const columns = column.columns([
  column.accessor("name", {
    header: "Name",
    meta: { width: "23%" },
    enableGlobalFilter: true,
    cell: ({ row, getValue }) => <Link to={`/organizations/${row.original.id}`}>{getValue()}</Link>,
  }),
  column.accessor((row) => row.industry ?? undefined, {
    id: "industry",
    header: "Industry",
    meta: { width: "17%" },
    enableGlobalFilter: true,
  }),
  column.accessor((row) => (row.website ? shortWebsite(row.website) : undefined), {
    id: "website",
    header: "Website",
    meta: { width: "22%" },
    enableGlobalFilter: true,
    cell: ({ row, getValue }) =>
      row.original.website && (
        <a href={row.original.website} target="_blank" rel="noreferrer">
          {getValue()}
        </a>
      ),
  }),
  column.accessor("contact_count", { header: "Contacts", meta: { width: "9%", numeric: true } }),
  column.accessor("open_deal_count", { header: "Open deals", meta: { width: "10%", numeric: true } }),
  column.accessor("open_value", {
    header: "Open value",
    meta: { width: "11%", numeric: true },
    cell: ({ getValue }) => money(getValue()),
  }),
]);

export function OrganizationsPage() {
  return (
    <ListPage
      title="Organizations"
      thing="organization"
      query={useOrganizations()}
      columns={columns}
      defaultSort={{ id: "name", desc: false }}
      firstStep="Add the first company you do business with."
      form={(organization, onClose) => <OrganizationForm organization={organization} onClose={onClose} />}
      deletion={(organization, onClose) => <DeleteOrganization organization={organization} onClose={onClose} />}
    />
  );
}
