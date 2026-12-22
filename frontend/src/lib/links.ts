/** Helpers for the fields that link one record to another. */

export interface LinkedRecord {
  id: number | null;
  name: string | null;
}

export function toId(value: string) {
  return value ? Number(value) : null;
}

/**
 * The options for a field that links to a record, starting with none. The one that's linked now is
 * there from the start, so the field shows it while the others load.
 */
export function linkOptions(
  none: string,
  records: { id: number; name: string }[] | undefined,
  linked: LinkedRecord | undefined,
) {
  const all = records ?? (linked?.id && linked.name ? [{ id: linked.id, name: linked.name }] : []);
  return [
    { value: "", label: none },
    ...all.map(({ id, name }) => ({ value: String(id), label: name })),
  ];
}
