import { useState } from "react";
import { useSaveActivity } from "../../api/activities";
import type { Activity } from "../../api/types";
import { useMessage } from "../../components/Message";
import { shorten } from "./ActivityForm";

interface Options {
  /** For a list that a follow-up leaves once it's done, so its checkbox can't be used to undo it. */
  offerUndo?: boolean;
}

/** Marks a follow-up done, or not done. The checkbox changes at once, and goes back if it fails. */
export function useFollowUp(activity: Activity, { offerUndo = false }: Options = {}) {
  const saving = useSaveActivity();
  const showMessage = useMessage();
  /** What was just picked, until it's saved. */
  const [picked, setPicked] = useState<boolean>();

  /** Saves it, then shows a message if there is one. */
  async function save(done: boolean, message?: string, undo?: () => void) {
    try {
      await saving.mutateAsync({ id: activity.id, fields: { done } });
      if (message) showMessage(message, "done", undo);
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "Something went wrong.", "problem");
    }
  }

  async function setDone(done: boolean) {
    if (picked !== undefined) return;
    setPicked(done);
    if (done && offerUndo) {
      const name = `“${shorten(activity.description)}”`;
      await save(true, `${name} is done`, () => save(false, `${name} is back on the list`));
    } else {
      await save(done);
    }
    setPicked(undefined);
  }

  return { done: picked ?? activity.done, setDone };
}
