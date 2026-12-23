import { useState } from "react";
import { Link } from "react-router";
import type { Activity } from "../../api/types";
import { Button, IconButton } from "../../components/Button";
import { Checkbox } from "../../components/Checkbox";
import { Panel } from "../../components/Panel";
import { formatDate, formatDateTime, formatNearDate } from "../../lib/format";
import { useToday } from "../../lib/today";
import { type About, ActivityForm, DeleteActivity, KINDS } from "./ActivityForm";
import { ActivityIcon } from "./ActivityIcon";
import styles from "./Timeline.module.css";
import { useFollowUp } from "./useFollowUp";

type OpenDialog = { action: "log" } | { action: "edit" | "delete"; activity: Activity };

/** What's happened with a contact or deal, newest first. */
export function Timeline({ activities, about }: { activities: Activity[]; about: About }) {
  const [dialog, setDialog] = useState<OpenDialog>();
  const close = () => setDialog(undefined);

  return (
    <Panel
      title="Timeline"
      action={
        <Button look="primary" icon="add" onClick={() => setDialog({ action: "log" })}>
          Log activity
        </Button>
      }
    >
      {activities.length ? (
        <ol aria-label="Timeline">
          {activities.map((activity) => (
            <Entry
              key={activity.id}
              activity={activity}
              // On a contact's page, some entries come from their deals
              fromDeal={"contact_id" in about && activity.deal_id !== null}
              onEdit={() => setDialog({ action: "edit", activity })}
              onDelete={() => setDialog({ action: "delete", activity })}
            />
          ))}
        </ol>
      ) : (
        <p className={styles.empty}>Nothing yet. Log a note, a call or an email.</p>
      )}
      {dialog?.action === "log" && <ActivityForm about={about} onClose={close} />}
      {dialog?.action === "edit" && (
        <ActivityForm activity={dialog.activity} about={about} onClose={close} />
      )}
      {dialog?.action === "delete" && <DeleteActivity activity={dialog.activity} onClose={close} />}
    </Panel>
  );
}

interface EntryProps {
  activity: Activity;
  fromDeal: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function Entry({ activity, fromDeal, onEdit, onDelete }: EntryProps) {
  const { kind } = activity;
  const time = <time dateTime={activity.happened_at}>{formatDateTime(activity.happened_at)}</time>;

  return (
    <li className={styles.entry}>
      <ActivityIcon kind={kind} />
      <div className={styles.words}>
        <p className={kind === "stage_change" ? styles.change : undefined}>{activity.description}</p>
        <div className={styles.about}>
          <span>
            {kind !== "stage_change" && `${KINDS[kind]}, `}
            {time}
          </span>
          {fromDeal && <Link to={`/deals/${activity.deal_id}`}>{activity.deal_name}</Link>}
        </div>
        {activity.follow_up_date && <FollowUp activity={activity} date={activity.follow_up_date} />}
      </div>
      {kind !== "stage_change" && (
        <div className={styles.buttons}>
          <IconButton icon="edit" label="Edit activity" onClick={onEdit} />
          <IconButton icon="delete" label="Delete activity" onClick={onDelete} />
        </div>
      )}
    </li>
  );
}

function FollowUp({ activity, date }: { activity: Activity; date: string }) {
  const { done, setDone } = useFollowUp(activity);
  const near = formatNearDate(date, useToday());
  const day = near === "Today" || near === "Yesterday" ? near.toLowerCase() : formatDate(date);
  return (
    <label className={styles.followUp} data-overdue={activity.overdue && !done}>
      <Checkbox size={18} checked={done} onChange={(event) => setDone(event.target.checked)} />
      Follow up {day}
      {activity.overdue && !done && ", overdue"}
    </label>
  );
}
