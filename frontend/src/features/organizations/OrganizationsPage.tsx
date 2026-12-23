import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import { Link } from "react-router";
import { useOrganizations } from "../../api/organizations";
import type { Organization } from "../../api/types";
import { Button } from "../../components/Button";
import { DataTable, type features } from "../../components/DataTable";
import { PageHeading } from "../../components/PageHeading";
import { EmptyState, Loaded } from "../../components/States";
import { count, money, shortWebsite } from "../../lib/format";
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

type OpenDialog = { action: "add" } | { action: "edit" | "delete"; organization: Organization };

export function OrganizationsPage() {
  const query = useOrganizations();
  const [dialog, setDialog] = useState<OpenDialog>();
  const close = () => setDialog(undefined);
  const addButton = (
    <Button look="primary" icon="add" onClick={() => setDialog({ action: "add" })}>
      Add organization
    </Button>
  );

  return (
    <>
      <PageHeading title="Organizations" subtitle={query.data && count(query.data.length, "organization")}>
        {query.data?.length !== 0 && addButton}
      </PageHeading>
      <Loaded query={query}>
        {(organizations) =>
          organizations.length ? (
            <DataTable
              things="organizations"
              data={organizations}
              columns={columns}
              defaultSort={{ id: "name", desc: false }}
              onEdit={(organization) => setDialog({ action: "edit", organization })}
              onDelete={(organization) => setDialog({ action: "delete", organization })}
            />
          ) : (
            <EmptyState title="No organizations yet" action={addButton}>
              Add the first company you do business with.
            </EmptyState>
          )
        }
      </Loaded>
      {dialog?.action === "add" && <OrganizationForm onClose={close} />}
      {dialog?.action === "edit" && (
        <OrganizationForm organization={dialog.organization} onClose={close} />
      )}
      {dialog?.action === "delete" && (
        <DeleteOrganization organization={dialog.organization} onClose={close} />
      )}
    </>
  );
}
