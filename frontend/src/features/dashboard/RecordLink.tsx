import { Link } from "react-router";
import type { Activity } from "../../api/types";

/** A link to the contact or deal that an activity is about. */
export function RecordLink({ activity }: { activity: Activity }) {
  return activity.deal_id === null ? (
    <Link to={`/contacts/${activity.contact_id}`}>{activity.contact_name}</Link>
  ) : (
    <Link to={`/deals/${activity.deal_id}`}>{activity.deal_name}</Link>
  );
}
