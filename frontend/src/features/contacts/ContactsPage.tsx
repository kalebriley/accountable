import { createColumnHelper } from "@tanstack/react-table";
import { useCallback, useState } from "react";
import { Link } from "react-router";
import { useContacts } from "../../api/contacts";
import type { Contact, Status } from "../../api/types";
import { StatusChip } from "../../components/Chip";
import type { features } from "../../components/DataTable";
import { Choice } from "../../components/Field";
import { ListPage } from "../../components/ListPage";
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

export function ContactsPage() {
  const [status, setStatus] = useState<Status | "all">("all");
  const isShown = useCallback((contact: Contact) => status === "all" || contact.status === status, [status]);

  return (
    <ListPage
      title="Contacts"
      thing="contact"
      query={useContacts()}
      columns={columns}
      defaultSort={{ id: "name", desc: false }}
      firstStep="Add the first person you deal with."
      isShown={isShown}
      filters={(contacts, backToStart) => (
        <Choice
          label="Filter by status"
          value={status}
          onChange={(chosen) => {
            setStatus(chosen);
            backToStart();
          }}
          options={[
            { value: "all", label: `All ${contacts.length}` },
            ...STATUS_NAMES.map((name) => ({
              value: name,
              label: `${STATUSES[name].label} ${contacts.filter((contact) => contact.status === name).length}`,
            })),
          ]}
        />
      )}
      form={(contact, onClose) => <ContactForm contact={contact} onClose={onClose} />}
      deletion={(contact, onClose) => <DeleteContact contact={contact} onClose={onClose} />}
    />
  );
}
