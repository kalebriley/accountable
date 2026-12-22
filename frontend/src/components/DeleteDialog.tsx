import type { UseMutationResult } from "@tanstack/react-query";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import styles from "./Dialog.module.css";
import { useMessage } from "./Message";

interface DeleteDialogProps {
  /** What's being deleted, such as "deal". */
  kind: string;
  /** The record's name. An activity has none. */
  name?: string;
  id: number;
  /** What happens to the records linked to it. */
  consequences?: string;
  deletion: UseMutationResult<void, Error, number>;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteDialog(props: DeleteDialogProps) {
  const { kind, name, id, consequences, deletion, onClose, onDeleted } = props;
  const showMessage = useMessage();

  function confirm() {
    deletion.mutate(id, {
      onSuccess: () => {
        showMessage(`${kind[0].toUpperCase()}${kind.slice(1)} deleted`);
        onClose();
        onDeleted?.();
      },
    });
  }

  return (
    <Dialog title={`Delete ${name ?? `this ${kind}`}?`} onClose={onClose}>
      {consequences && <p className={styles.words}>{consequences}</p>}
      <p className={styles.words}>You can’t undo this.</p>
      {deletion.isError && (
        <p role="alert" className={styles.error}>
          {deletion.error.message}
        </p>
      )}
      <div className={styles.buttons}>
        <Button onClick={onClose}>Cancel</Button>
        <Button look="danger" onClick={confirm} disabled={deletion.isPending}>
          Delete {kind}
        </Button>
      </div>
    </Dialog>
  );
}
