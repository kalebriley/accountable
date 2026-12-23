import type { UseMutationResult } from "@tanstack/react-query";
import { useState } from "react";
import type { Removal } from "../api/queries";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import styles from "./Dialog.module.css";
import { useMessage } from "./Message";

interface DeleteDialogProps<T extends { id: number }> {
  /** What's being deleted, such as "deal". */
  kind: string;
  /** The record's name, or the start of an activity's description. */
  name: string;
  record: T;
  /** What happens to the records linked to it. */
  consequences: (record: T) => string;
  deletion: UseMutationResult<void, Error, Removal<T>>;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteDialog<T extends { id: number }>(props: DeleteDialogProps<T>) {
  const { kind, name, record, consequences, deletion, onClose, onDeleted } = props;
  const showMessage = useMessage();
  // Unlike deletion.isPending, this changes before another key can be pressed
  const [deleting, setDeleting] = useState(false);
  /** The consequences on screen, which are what the user agrees to. */
  const [shown, setShown] = useState(() => consequences(record));

  /** Something may have been added in another window, and mustn't be deleted without a warning. */
  function check(latest: T) {
    const now = consequences(latest);
    if (now === shown) return;
    setShown(now);
    throw new Error("This has changed since you opened it. Read what will happen now, then confirm again.");
  }

  function confirm() {
    setDeleting(true);
    deletion.mutate({ id: record.id, check }, {
      onError: () => setDeleting(false),
      onSuccess: () => {
        showMessage(`${kind[0].toUpperCase()}${kind.slice(1)} deleted`);
        onClose();
        onDeleted?.();
      },
    });
  }

  return (
    // If it closed before the answer came, the page of a deleted record would stay on screen
    <Dialog title={`Delete ${name}?`} onClose={onClose} busy={deleting}>
      <p className={styles.words}>{shown}</p>
      <p className={styles.words}>You can’t undo this.</p>
      {deletion.isError && (
        <p role="alert" className={styles.error}>
          {deletion.error.message}
        </p>
      )}
      <div className={styles.buttons}>
        <Button onClick={onClose} disabled={deleting}>
          Cancel
        </Button>
        <Button look="danger" onClick={confirm} disabled={deleting}>
          Delete {kind}
        </Button>
      </div>
    </Dialog>
  );
}
