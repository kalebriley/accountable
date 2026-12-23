import { useSaveActivity } from "../../api/activities";
import { useDelete } from "../../api/queries";
import type { Activity, ActivityKind } from "../../api/types";
import { DeleteDialog } from "../../components/DeleteDialog";
import { FormDialog } from "../../components/Dialog";
import { Choice, Fields, TextArea, TextField } from "../../components/Field";
import { Icon } from "../../components/Icon";
import { useMessage } from "../../components/Message";
import { toPlainDateTime } from "../../lib/format";
import { pick, useForm } from "../../lib/useForm";

/** The one record an activity is about. */
export type About = { contact_id: number } | { deal_id: number };

export const KINDS: Record<ActivityKind, string> = { note: "Note", call: "Call", email: "Email" };
const KIND_NAMES = Object.keys(KINDS) as ActivityKind[];

interface ActivityFormProps {
  /** The one to edit. Leave it out to log one. */
  activity?: Activity;
  about: About;
  onClose: () => void;
}

export function ActivityForm({ activity, about, onClose }: ActivityFormProps) {
  const saving = useSaveActivity();
  const showMessage = useMessage();
  const form = useForm({
    initial: {
      kind: (activity?.kind ?? "note") as string,
      description: activity?.description ?? "",
      happened_at: toPlainDateTime(activity ? new Date(activity.happened_at) : new Date()),
      follow_up_date: activity?.follow_up_date ?? "",
    },
    check: (values) => ({
      description: values.description.trim() ? undefined : "Enter what happened",
      happened_at: checkTime(values.happened_at),
    }),
    save: async (values, touched) => {
      const parsed: Record<string, unknown> = {
        ...values,
        // If the time hasn't been changed, it's this moment and not when the form was opened
        happened_at: (touched.has("happened_at")
          ? new Date(values.happened_at)
          : new Date()
        ).toISOString(),
        follow_up_date: values.follow_up_date || null,
      };
      const fields = activity ? pick(parsed, touched) : { ...parsed, ...about };
      await saving.mutateAsync({ id: activity?.id, fields });
      showMessage(activity ? "Activity saved" : "Activity logged");
    },
    onSaved: onClose,
  });

  return (
    <FormDialog
      title={activity ? "Edit activity" : "Log activity"}
      submitLabel={activity ? "Save" : "Log activity"}
      form={form}
      onClose={onClose}
    >
      <Choice
        label="Type"
        stretch
        value={form.values.kind}
        onChange={(kind) => form.change("kind", kind)}
        options={KIND_NAMES.map((kind) => ({
          value: kind as string,
          label: (
            <>
              <Icon name={kind} />
              {KINDS[kind]}
            </>
          ),
        }))}
      />
      <Fields>
        <TextArea label="What happened" wide {...form.field("description")} />
        <TextField
          label="When"
          type="datetime-local"
          max={toPlainDateTime(new Date())}
          {...form.field("happened_at")}
        />
        <TextField label="Follow-up date (optional)" type="date" {...form.field("follow_up_date")} />
      </Fields>
    </FormDialog>
  );
}

function checkTime(value: string) {
  const time = new Date(value);
  if (Number.isNaN(time.getTime())) return "Enter a date and time";
  return time > new Date() ? "Enter a time that isn't in the future" : undefined;
}

export function DeleteActivity({ activity, onClose }: { activity: Activity; onClose: () => void }) {
  return (
    <DeleteDialog
      kind="activity"
      name={`“${shorten(activity.description)}”`}
      record={activity}
      deletion={useDelete<Activity>("activities")}
      consequences={consequences}
      onClose={onClose}
    />
  );
}

function consequences(activity: Activity) {
  const kept = `${activity.deal_name ?? activity.contact_name} will be kept.`;
  return activity.follow_up_date ? `Its follow-up will be deleted too. ${kept}` : kept;
}

/** The start of a description, on one line and ending with a whole word. */
export function shorten(description: string) {
  const line = description.replace(/\s+/g, " ");
  return line.length > 60 ? `${line.slice(0, 60).replace(/ \S*$/, "")}…` : line;
}
