import { useContacts } from "../../api/contacts";
import { useSaveDeal } from "../../api/deals";
import { useOrganizations } from "../../api/organizations";
import { useDelete } from "../../api/queries";
import type { Deal, Stage } from "../../api/types";
import { DeleteDialog } from "../../components/DeleteDialog";
import { FormDialog } from "../../components/Dialog";
import { Fields, SelectField, TextField } from "../../components/Field";
import { useMessage } from "../../components/Message";
import { checkName, checkProbability, checkValue, parseDollars, parsePercent } from "../../lib/checks";
import { count, toPlainDate } from "../../lib/format";
import { type LinkedRecord, linkOptions, toId } from "../../lib/links";
import { STAGE_NAMES, STAGES } from "../../lib/stages";
import { pick, useForm } from "../../lib/useForm";

/** What a new deal starts with, depending on where it's added from. */
export interface NewDeal {
  stage?: Stage;
  organization?: LinkedRecord;
  contact?: LinkedRecord;
}

interface DealFormProps {
  /** The one to edit. Leave it out to add one. */
  deal?: Deal;
  start?: NewDeal;
  onClose: () => void;
}

export function DealForm({ deal, start = {}, onClose }: DealFormProps) {
  const saving = useSaveDeal();
  const showMessage = useMessage();
  const organizations = useOrganizations();
  const contacts = useContacts();
  const organization = deal
    ? { id: deal.organization_id, name: deal.organization_name }
    : start.organization;
  const contact = deal ? { id: deal.contact_id, name: deal.contact_name } : start.contact;
  const today = toPlainDate(new Date());

  const firstStage = deal?.stage ?? start.stage ?? "New";
  const initial = {
    name: deal?.name ?? "",
    organization_id: String(organization?.id ?? ""),
    contact_id: String(contact?.id ?? ""),
    stage: firstStage as string,
    value: deal ? deal.value.toLocaleString("en-US") : "",
    probability: String(deal?.probability ?? STAGES[firstStage].probability),
    close_date: deal?.close_date ?? (STAGES[firstStage].open ? "" : today),
  };

  const form = useForm({
    initial,
    check: (values) => ({
      name: checkName(values.name, "deal"),
      value: checkValue(values.value),
      probability: checkProbability(values.probability),
    }),
    save: async (values, touched) => {
      // The backend treats a probability or date that's sent as set by hand, and works out the rest.
      // So a field the user hasn't changed isn't sent.
      const sent = new Set<string>(touched);
      if (!deal) for (const name of ["stage", "organization_id", "contact_id"]) sent.add(name);
      const parsed: Record<string, unknown> = {
        ...values,
        organization_id: toId(values.organization_id),
        contact_id: toId(values.contact_id),
        value: parseDollars(values.value),
        probability: parsePercent(values.probability),
        close_date: values.close_date || null,
      };
      const fields = pick(parsed, sent);
      await saving.mutateAsync({ id: deal?.id, fields });
      showMessage(deal ? "Deal saved" : "Deal added");
    },
    onSaved: onClose,
  });

  /** Shows what the backend will set for this stage, so what's saved is what was on screen. */
  function changeStage(stage: string) {
    form.change("stage", stage);
    const { open, probability } = STAGES[stage as Stage];
    const backToStart = stage === initial.stage;
    const closing = !open && !backToStart;
    // A new deal has no date of its own to go back to: any it started with was for being closed
    const startDate = deal || backToStart ? initial.close_date : "";
    form.fill({
      probability: backToStart ? initial.probability : String(probability),
      ...(closing && { close_date: today }),
      ...(!closing && !form.touched.has("close_date") && { close_date: startDate }),
    });
  }

  const isOpen = STAGES[form.values.stage as Stage].open;

  return (
    <FormDialog
      title={deal ? "Edit deal" : "Add deal"}
      submitLabel={deal ? "Save" : "Add deal"}
      form={form}
      onClose={onClose}
    >
      <Fields>
        <TextField label="Name" wide {...form.field("name")} />
        <SelectField
          label="Organization"
          options={linkOptions("No organization", organizations.data, organization)}
          {...form.field("organization_id")}
        />
        <SelectField
          label="Main contact"
          options={linkOptions("No main contact", contacts.data, contact)}
          {...form.field("contact_id")}
        />
        <SelectField
          label="Stage"
          options={STAGE_NAMES.map((stage) => ({ value: stage, label: stage }))}
          {...form.field("stage")}
          onChange={changeStage}
        />
        <TextField label="Value in US dollars" inputMode="numeric" {...form.field("value")} />
        <TextField label="Probability (%)" inputMode="numeric" {...form.field("probability")} />
        <TextField
          label={isOpen ? "Expected close date" : "Close date"}
          type="date"
          max={isOpen ? undefined : today}
          {...form.field("close_date")}
        />
      </Fields>
    </FormDialog>
  );
}

interface DeleteDealProps {
  deal: Deal;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteDeal({ deal, ...props }: DeleteDealProps) {
  return (
    <DeleteDialog
      kind="deal"
      name={deal.name}
      record={deal}
      deletion={useDelete<Deal>("deals")}
      consequences={consequences}
      {...props}
    />
  );
}

function consequences(deal: Deal) {
  const { activity_count: activities, stage_change_count: changes } = deal;
  const deleted = [
    activities && count(activities, "activity", "activities"),
    changes && count(changes, "stage change"),
  ].filter(Boolean);
  const kept = [deal.organization_name, deal.contact_name].filter(Boolean);
  return [
    deleted.length ? `Its ${deleted.join(" and ")} will be deleted too.` : "It has no activities.",
    kept.length && `${kept.join(" and ")} will be kept.`,
  ]
    .filter(Boolean)
    .join(" ");
}
