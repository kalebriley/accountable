import { useState } from "react";
import type { Activity } from "../../api/types";
import { Checkbox } from "../../components/Checkbox";
import { formatNearDate } from "../../lib/format";
import { reducedMotion } from "../../lib/motion";
import { useFollowUp } from "../activities/useFollowUp";
import styles from "./Dashboard.module.css";
import { RecordLink } from "./RecordLink";

/** Long enough to see a follow-up crossed out and gone. Matches `leave` in the CSS. */
const LEAVING = 500;

/** Earliest first, which is the order they come from the backend in. */
function byDate(a: Activity, b: Activity) {
  return (a.follow_up_date ?? "").localeCompare(b.follow_up_date ?? "") || a.id - b.id;
}

export function FollowUps({ activities, today }: { activities: Activity[]; today: string }) {
  // One that's just been ticked stays in its place until it has left
  const [leaving, setLeaving] = useState<Activity[]>([]);
  const isLeaving = ({ id }: Activity) => leaving.some((each) => each.id === id);
  const shown = [...activities.filter((each) => !isLeaving(each)), ...leaving].sort(byDate);

  async function finish(activity: Activity, saved: Promise<void>) {
    if (reducedMotion()) return;
    setLeaving((others) => [...others, activity]);
    // If it couldn't be saved, it's still one of the activities, so it comes back
    await Promise.all([saved, new Promise((resolve) => setTimeout(resolve, LEAVING))]);
    setLeaving((others) => others.filter(({ id }) => id !== activity.id));
  }

  if (!shown.length) {
    return (
      <p className={styles.quiet}>
        Nothing to follow up. To plan one, set a follow-up date when you log an activity.
      </p>
    );
  }
  return (
    <ol>
      {shown.map((activity) => (
        <FollowUp
          key={activity.id}
          activity={activity}
          today={today}
          leaving={isLeaving(activity)}
          onDone={(saved) => finish(activity, saved)}
        />
      ))}
    </ol>
  );
}

interface FollowUpProps {
  activity: Activity;
  today: string;
  leaving: boolean;
  onDone: (saved: Promise<void>) => void;
}

function FollowUp({ activity, today, leaving, onDone }: FollowUpProps) {
  const { done, setDone } = useFollowUp(activity, { offerUndo: true });
  const day = formatNearDate(activity.follow_up_date ?? today, today);
  return (
    <li className={styles.item} data-leaving={leaving}>
      <Checkbox
        size={20}
        aria-label={`Mark done: ${activity.description}`}
        checked={done || leaving}
        onChange={() => !leaving && onDone(setDone(true))}
      />
      <div className={styles.words}>
        <p>{activity.description}</p>
        <RecordLink activity={activity} />
      </div>
      <span className={styles.day} data-overdue={activity.overdue}>
        {activity.overdue ? `Overdue, ${day}` : day}
      </span>
    </li>
  );
}
