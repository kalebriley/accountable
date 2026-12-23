import { useSaveContact } from "../../api/contacts";
import { useOrganizations } from "../../api/organizations";
import { useDelete } from "../../api/queries";
import type { Contact } from "../../api/types";
import { DeleteDialog } from "../../components/DeleteDialog";
import { FormDialog } from "../../components/Dialog";
import { Fields, SelectField, TextField } from "../../components/Field";
import { useMessage } from "../../components/Message";
import { checkName } from "../../lib/checks";
import { count } from "../../lib/format";
import { type LinkedRecord, linkOptions, toId } from "../../lib/links";
import { STATUS_NAMES, STATUSES } from "../../lib/stages";
import { useForm } from "../../lib/useForm";

interface ContactFormProps {
  /** The one to edit. Leave it out to add one. */
  contact?: Contact;
  /** Filled in when a contact is added from an organization's page. */
  organization?: LinkedRecord;
  onClose: () => void;
}

export function ContactForm({ contact, organization, onClose }: ContactFormProps) {
  const saving = useSaveContact();
  const showMessage = useMessage();
  const organizations = useOrganizations();
  const linked = contact
    ? { id: contact.organization_id, name: contact.organization_name }
    : organization;
  const form = useForm({
    initial: {
      name: contact?.name ?? "",
      job_title: contact?.job_title ?? "",
      organization_id: String(linked?.id ?? ""),
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      status: contact?.status ?? "lead",
    },
    check: (values) => ({ name: checkName(values.name, "contact") }),
    save: async (values, touched) => {
      const parsed = { ...values, organization_id: toId(values.organization_id) };
      const fields = contact
        ? Object.fromEntries([...touched].map((name) => [name, parsed[name]]))
        : parsed;
      await saving.mutateAsync({ id: contact?.id, fields });
      showMessage(contact ? "Contact saved" : "Contact added");
      onClose();
    },
  });

  return (
    <FormDialog
      title={contact ? "Edit contact" : "Add contact"}
      submitLabel={contact ? "Save" : "Add contact"}
      form={form}
      onClose={onClose}
    >
      <Fields>
        <TextField label="Name" wide {...form.field("name")} />
        <TextField label="Job title" {...form.field("job_title")} />
        <SelectField
          label="Organization"
          options={linkOptions("No organization", organizations.data, linked)}
          {...form.field("organization_id")}
        />
        <TextField label="Email" type="email" {...form.field("email")} />
        <TextField label="Phone" type="tel" {...form.field("phone")} />
        <SelectField
          label="Status"
          options={STATUS_NAMES.map((status) => ({ value: status, label: STATUSES[status].label }))}
          {...form.field("status")}
        />
      </Fields>
    </FormDialog>
  );
}

interface DeleteContactProps {
  contact: Contact;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteContact({ contact, ...props }: DeleteContactProps) {
  const { deal_count: deals, activity_count: activities } = contact;
  const consequences = [
    deals && `Their ${count(deals, "deal")} will be kept, with no main contact.`,
    activities && `Their ${count(activities, "activity", "activities")} will be deleted too.`,
  ].filter(Boolean);

  return (
    <DeleteDialog
      kind="contact"
      name={contact.name}
      id={contact.id}
      deletion={useDelete("contacts")}
      consequences={consequences.join(" ") || "They have no deals or activities of their own."}
      {...props}
    />
  );
}
