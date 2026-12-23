import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useContact } from "../../api/contacts";
import type { ContactPage as Contact } from "../../api/types";
import { StatusChip } from "../../components/Chip";
import { Detail, RecordColumns } from "../../components/Details";
import { PageHeading } from "../../components/PageHeading";
import { RecordActions } from "../../components/RecordActions";
import { Loaded } from "../../components/States";
import { Timeline } from "../activities/Timeline";
import { DealsPanel } from "../deals/DealsPanel";
import { ContactForm, DeleteContact } from "./ContactForm";

export function ContactPage() {
  const { id = "" } = useParams();
  return (
    <Loaded query={useContact(id)}>
      {(contact) => <ContactRecord key={contact.id} contact={contact} />}
    </Loaded>
  );
}

function ContactRecord({ contact }: { contact: Contact }) {
  const [dialog, setDialog] = useState<"edit" | "delete">();
  const navigate = useNavigate();
  const close = () => setDialog(undefined);

  return (
    <>
      <PageHeading
        title={contact.name}
        subtitle={[contact.job_title, contact.organization_name].filter(Boolean).join(" at ")}
        back={{ to: "/contacts", label: "Back to contacts" }}
      >
        <RecordActions onEdit={() => setDialog("edit")} onDelete={() => setDialog("delete")} />
      </PageHeading>
      <RecordColumns
        details={
          <>
            <Detail label="Status">
              <StatusChip status={contact.status} />
            </Detail>
            <Detail label="Email">{contact.email}</Detail>
            <Detail label="Phone" kind="phone">
              {contact.phone && <span className="mono">{contact.phone}</span>}
            </Detail>
            <Detail label="Job title">{contact.job_title}</Detail>
            <Detail label="Organization">
              {contact.organization_id && (
                <Link to={`/organizations/${contact.organization_id}`}>
                  {contact.organization_name}
                </Link>
              )}
            </Detail>
          </>
        }
      >
        <DealsPanel
          deals={contact.deals}
          start={{
            contact,
            organization: { id: contact.organization_id, name: contact.organization_name },
          }}
        />
        <Timeline activities={contact.timeline} about={{ contact_id: contact.id }} />
      </RecordColumns>
      {dialog === "edit" && <ContactForm contact={contact} onClose={close} />}
      {dialog === "delete" && (
        <DeleteContact contact={contact} onClose={close} onDeleted={() => navigate("/contacts")} />
      )}
    </>
  );
}
