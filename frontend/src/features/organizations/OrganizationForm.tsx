import { useSaveOrganization } from "../../api/organizations";
import { useDelete } from "../../api/queries";
import type { Organization } from "../../api/types";
import { DeleteDialog } from "../../components/DeleteDialog";
import { FormDialog } from "../../components/Dialog";
import { Fields, TextArea, TextField } from "../../components/Field";
import { useMessage } from "../../components/Message";
import { checkName } from "../../lib/checks";
import { count } from "../../lib/format";
import { pick, useForm } from "../../lib/useForm";

interface OrganizationFormProps {
  /** The one to edit. Leave it out to add one. */
  organization?: Organization;
  onClose: () => void;
}

export function OrganizationForm({ organization, onClose }: OrganizationFormProps) {
  const saving = useSaveOrganization();
  const showMessage = useMessage();
  const form = useForm({
    initial: {
      name: organization?.name ?? "",
      industry: organization?.industry ?? "",
      website: organization?.website ?? "",
      notes: organization?.notes ?? "",
    },
    check: (values) => ({ name: checkName(values.name, "organization") }),
    save: async (values, touched) => {
      const fields = pick(values, touched);
      await saving.mutateAsync({ id: organization?.id, fields });
      showMessage(organization ? "Organization saved" : "Organization added");
    },
    onSaved: onClose,
  });

  return (
    <FormDialog
      title={organization ? "Edit organization" : "Add organization"}
      submitLabel={organization ? "Save" : "Add organization"}
      form={form}
      onClose={onClose}
    >
      <Fields>
        <TextField label="Name" wide {...form.field("name")} />
        <TextField label="Industry" {...form.field("industry")} />
        <TextField label="Website" inputMode="url" {...form.field("website")} />
        <TextArea label="Notes" wide {...form.field("notes")} />
      </Fields>
    </FormDialog>
  );
}

interface DeleteOrganizationProps {
  organization: Organization;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteOrganization({ organization, ...props }: DeleteOrganizationProps) {
  return (
    <DeleteDialog
      kind="organization"
      name={organization.name}
      record={organization}
      deletion={useDelete<Organization>("organizations")}
      consequences={consequences}
      {...props}
    />
  );
}

function consequences({ contact_count: contacts, deal_count: deals }: Organization) {
  const linked = [
    contacts && count(contacts, "contact"),
    deals && count(deals, "deal"),
  ].filter(Boolean);
  return linked.length
    ? `Its ${linked.join(" and ")} will be kept, with no organization.`
    : "It has no contacts or deals.";
}
