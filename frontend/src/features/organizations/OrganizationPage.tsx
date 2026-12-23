import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useOrganization } from "../../api/organizations";
import type { OrganizationPage as Organization } from "../../api/types";
import { Button } from "../../components/Button";
import { StatusChip } from "../../components/Chip";
import { Detail, RecordColumns } from "../../components/Details";
import { PageHeading } from "../../components/PageHeading";
import { Panel } from "../../components/Panel";
import { RecordActions } from "../../components/RecordActions";
import { ShortTable } from "../../components/ShortTable";
import { Loaded } from "../../components/States";
import { money, shortWebsite } from "../../lib/format";
import { ContactForm } from "../contacts/ContactForm";
import { DealsPanel } from "../deals/DealsPanel";
import { DeleteOrganization, OrganizationForm } from "./OrganizationForm";

export function OrganizationPage() {
  const { id = "" } = useParams();
  return (
    <Loaded query={useOrganization(id)}>
      {(organization) => <OrganizationRecord key={organization.id} organization={organization} />}
    </Loaded>
  );
}

function OrganizationRecord({ organization }: { organization: Organization }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | "add contact">();
  const navigate = useNavigate();
  const close = () => setDialog(undefined);
  const won = organization.deals
    .filter((deal) => deal.stage === "Won")
    .reduce((sum, deal) => sum + deal.value, 0);

  return (
    <>
      <PageHeading
        title={organization.name}
        subtitle={organization.industry}
        back={{ to: "/organizations", label: "Back to organizations" }}
      >
        <RecordActions onEdit={() => setDialog("edit")} onDelete={() => setDialog("delete")} />
      </PageHeading>
      <RecordColumns
        details={
          <>
            <Detail label="Website">
              {organization.website && (
                <a href={organization.website} target="_blank" rel="noreferrer">
                  {shortWebsite(organization.website)}
                </a>
              )}
            </Detail>
            <Detail label="Industry">{organization.industry}</Detail>
            <Detail label="Open deals" kind="money">
              <span className="mono">{money(organization.open_value)}</span>
            </Detail>
            <Detail label="Won so far" kind="money">
              <span className="mono">{money(won)}</span>
            </Detail>
            <Detail label="Notes" kind="notes">{organization.notes}</Detail>
          </>
        }
      >
        <Panel
          title="Contacts"
          action={
            <Button icon="add" onClick={() => setDialog("add contact")}>
              Add contact
            </Button>
          }
        >
          <ShortTable
            label="Contacts"
            rows={organization.contacts}
            empty="No contacts yet."
            columns={[
              {
                header: "Name",
                width: "26%",
                cell: (contact) => <Link to={`/contacts/${contact.id}`}>{contact.name}</Link>,
              },
              { header: "Job title", width: "28%", cell: (contact) => contact.job_title },
              { header: "Email", width: "28%", cell: (contact) => contact.email },
              {
                header: "Status",
                width: "18%",
                cell: (contact) => <StatusChip status={contact.status} />,
              },
            ]}
          />
        </Panel>
        <DealsPanel deals={organization.deals} start={{ organization }} />
      </RecordColumns>
      {dialog === "edit" && <OrganizationForm organization={organization} onClose={close} />}
      {dialog === "delete" && (
        <DeleteOrganization
          organization={organization}
          onClose={close}
          onDeleted={() => navigate("/organizations")}
        />
      )}
      {dialog === "add contact" && <ContactForm organization={organization} onClose={close} />}
    </>
  );
}
