import { useState } from "react";
import { useSaveActivity } from "../../api/activities";
import type { Activity } from "../../api/types";
import { useMessage } from "../../components/Message";

/** Marks a follow-up done, or not done. The checkbox changes at once, and goes back if it fails. */
export function useFollowUp(activity: Activity) {
  const saving = useSaveActivity();
  const showMessage = useMessage();
  /** What was just picked, until it's saved. */
  const [picked, setPicked] = useState<boolean>();

  async function setDone(done: boolean) {
    if (picked !== undefined) return;
    setPicked(done);
    try {
      await saving.mutateAsync({ id: activity.id, fields: { done } });
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "Something went wrong.", "problem");
    }
    setPicked(undefined);
  }

  return { done: picked ?? activity.done, setDone };
}
