import { createColumnHelper } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useContacts } from "../../api/contacts";
import type { Contact, Status } from "../../api/types";
import { Button } from "../../components/Button";
import { StatusChip } from "../../components/Chip";
import { DataTable, type features } from "../../components/DataTable";
import { Choice } from "../../components/Field";
import { PageHeading } from "../../components/PageHeading";
import { EmptyState, Loaded } from "../../components/States";
import { count } from "../../lib/format";
import { STATUS_NAMES, STATUSES } from "../../lib/stages";
import { ContactForm, DeleteContact } from "./ContactForm";

const column = createColumnHelper<typeof features, Contact>();
const columns = column.columns([
  column.accessor("name", {
    header: "Name",
    meta: { width: "15%" },
    enableGlobalFilter: true,
    cell: ({ row, getValue }) => <Link to={`/contacts/${row.original.id}`}>{getValue()}</Link>,
  }),
  column.accessor((row) => row.job_title ?? undefined, {
    id: "job_title",
    header: "Job title",
    meta: { width: "17%" },
    enableGlobalFilter: true,
  }),
  column.accessor((row) => row.organization_name ?? undefined, {
    id: "organization",
    header: "Organization",
    meta: { width: "17%" },
    enableGlobalFilter: true,
    cell: ({ row, getValue }) =>
      row.original.organization_id && (
        <Link to={`/organizations/${row.original.organization_id}`}>{getValue()}</Link>
      ),
  }),
  column.accessor((row) => row.email ?? undefined, {
    id: "email",
    header: "Email",
    meta: { width: "20%" },
    enableGlobalFilter: true,
  }),
  column.accessor((row) => row.phone ?? undefined, {
    id: "phone",
    header: "Phone",
    meta: { width: "13%" },
    enableGlobalFilter: true,
    cell: ({ getValue }) => <span className="mono">{getValue()}</span>,
  }),
  // Sorts as lead, qualified, customer
  column.accessor((row) => STATUS_NAMES.indexOf(row.status), {
    id: "status",
    header: "Status",
    meta: { width: "10%" },
    cell: ({ row }) => <StatusChip status={row.original.status} />,
  }),
]);

type OpenDialog = { action: "add" } | { action: "edit" | "delete"; contact: Contact };

export function ContactsPage() {
  const query = useContacts();
  const [status, setStatus] = useState<Status | "all">("all");
  const [dialog, setDialog] = useState<OpenDialog>();
  const close = () => setDialog(undefined);
  const shown = useMemo(
    () => (query.data ?? []).filter((contact) => status === "all" || contact.status === status),
    [query.data, status],
  );
  const addButton = (
    <Button look="primary" icon="add" onClick={() => setDialog({ action: "add" })}>
      Add contact
    </Button>
  );

  return (
    <>
      <PageHeading title="Contacts" subtitle={query.data && count(query.data.length, "contact")}>
        {query.data?.length !== 0 && addButton}
      </PageHeading>
      <Loaded query={query}>
        {(contacts) =>
          contacts.length ? (
            <DataTable
              things="contacts"
              data={shown}
              columns={columns}
              defaultSort={{ id: "name", desc: false }}
              onEdit={(contact) => setDialog({ action: "edit", contact })}
              onDelete={(contact) => setDialog({ action: "delete", contact })}
              filters={
                <Choice
                  label="Filter by status"
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: "all", label: `All ${contacts.length}` },
                    ...STATUS_NAMES.map((name) => ({
                      value: name,
                      label: `${STATUSES[name].label} ${contacts.filter((contact) => contact.status === name).length}`,
                    })),
                  ]}
                />
              }
            />
          ) : (
            <EmptyState title="No contacts yet" action={addButton}>
              Add the first person you deal with.
            </EmptyState>
          )
        }
      </Loaded>
      {dialog?.action === "add" && <ContactForm onClose={close} />}
      {dialog?.action === "edit" && <ContactForm contact={dialog.contact} onClose={close} />}
      {dialog?.action === "delete" && <DeleteContact contact={dialog.contact} onClose={close} />}
    </>
  );
}
