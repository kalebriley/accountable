import { Button } from "./Button";

/** The buttons at the top of a record's page. */
export function RecordActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <>
      <Button icon="edit" onClick={onEdit}>
        Edit
      </Button>
      <Button icon="delete" onClick={onDelete}>
        Delete
      </Button>
    </>
  );
}
