import type { UseMutationResult } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import styles from "./Dialog.module.css";
import { useMessage } from "./Message";

interface DeleteDialogProps {
  /** What's being deleted, such as "deal". */
  kind: string;
  /** The record's name, or the start of an activity's description. */
  name: string;
  id: number;
  /** What happens to the records linked to it. */
  consequences: string;
  deletion: UseMutationResult<void, Error, number>;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteDialog(props: DeleteDialogProps) {
  const { kind, name, id, consequences, deletion, onClose, onDeleted } = props;
  const showMessage = useMessage();
  // Unlike deletion.isPending, this changes before another key can be pressed
  const [deleting, setDeleting] = useState(false);

  function confirm() {
    setDeleting(true);
    deletion.mutate(id, {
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
      <p className={styles.words}>{consequences}</p>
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
