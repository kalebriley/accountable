import type { ReactNode } from "react";
import styles from "./Table.module.css";

interface ShortTableProps<T> {
  /** What the table lists, for screen readers. */
  label: string;
  rows: T[];
  columns: { header: string; width: string; numeric?: boolean; cell: (row: T) => ReactNode }[];
  /** Shown when there are no rows. */
  empty: string;
}

/** The plain tables on a record's page. The first column names each row. */
export function ShortTable<T extends { id: number }>(props: ShortTableProps<T>) {
  const { label, rows, columns, empty } = props;
  if (!rows.length) return <p className={styles.empty}>{empty}</p>;
  const [first, ...others] = columns;

  return (
    <div className={styles.scroll}>
      <table aria-label={label} className={`${styles.table} ${styles.short}`}>
        <thead>
          <tr>
            {columns.map(({ header, width, numeric }) => (
              <th key={header} scope="col" style={{ width }} data-numeric={numeric}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{first.cell(row)}</th>
              {others.map(({ header, numeric, cell }) => (
                <td key={header} data-numeric={numeric}>
                  {cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
