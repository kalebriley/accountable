import {
  type ColumnDef,
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  metaHelper,
  rowPaginationFeature,
  rowSortingFeature,
  type SortingState,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { type ReactNode, useMemo, useState } from "react";
import { Button, IconButton } from "./Button";
import { Icon } from "./Icon";
import styles from "./Table.module.css";

interface ColumnMeta {
  width: string;
  numeric?: boolean;
}

const compareText = new Intl.Collator("en", { sensitivity: "base", numeric: true }).compare;

export const features = tableFeatures({
  columnMeta: metaHelper<ColumnMeta>(),
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const PAGE_SIZE = 12;

export interface Named {
  id: number;
  name: string;
}

export interface DataTableProps<T extends Named> {
  /** What the rows are, such as "deals". */
  things: string;
  data: T[];
  /** Leaves out the rows that a filter hides. Keep it the same function until the filter changes. */
  isShown?: (row: T) => boolean;
  /** Set enableGlobalFilter on the ones to search. An empty value must be undefined, to sort last. */
  columns: ColumnDef<typeof features, T, any>[];
  defaultSort: SortingState[number];
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  /** Extra filters beside the search box. They call `backToStart` when they change. */
  filters?: (backToStart: () => void) => ReactNode;
}

/** The table used by all three lists, with a search box, sorting and pages. */
export function DataTable<T extends Named>(props: DataTableProps<T>) {
  const { things, data, isShown, columns, defaultSort, onEdit, onDelete, filters } = props;
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([defaultSort]);
  const [page, setPage] = useState(0);

  // The table works everything out again whenever it's given a new list
  const rows = useMemo(() => (isShown ? data.filter(isShown) : data), [data, isShown]);
  const backToStart = () => setPage(0);

  const table = useTable({
    features,
    data: rows,
    columns,
    getRowId: (row) => String(row.id),
    globalFilterFn: "includesString",
    // Without this, a column that's empty in the first row wouldn't be searched
    getColumnCanGlobalFilter: () => true,
    enableSortingRemoval: false,
    enableMultiSort: false,
    // This component looks after the page number, so deleting a row doesn't go back to the start
    autoResetPageIndex: false,
    defaultColumn: {
      enableGlobalFilter: false,
      sortUndefined: "last",
      sortDescFirst: false,
      sortFn: (a, b, id) => {
        const [first, second] = [a.getValue(id), b.getValue(id)];
        return typeof first === "number" && typeof second === "number"
          ? first - second
          : compareText(String(first), String(second));
      },
    },
    state: {
      sorting,
      globalFilter: search.trim(),
      pagination: { pageIndex: page, pageSize: PAGE_SIZE },
    },
    onSortingChange: (change) => {
      setSorting(change);
      backToStart();
    },
  });

  const matches = table.getFilteredRowModel().rows.length;
  const lastPage = Math.max(0, Math.ceil(matches / PAGE_SIZE) - 1);
  // A filter or a delete can leave fewer pages than before
  if (page > lastPage) setPage(lastPage);
  const first = page * PAGE_SIZE;

  return (
    <section className={styles.list} aria-label={things}>
      <div className={styles.tools}>
        <label className={styles.search}>
          <Icon name="search" size={18} />
          <input
            type="search"
            aria-label={`Search ${things}`}
            placeholder={`Search ${things}`}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              backToStart();
            }}
          />
        </label>
        {filters?.(backToStart)}
      </div>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const { column } = header;
                  const sorted = column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : "none"}
                      data-numeric={column.columnDef.meta?.numeric}
                      style={{ width: column.columnDef.meta?.width }}
                    >
                      <button
                        type="button"
                        className={styles.sort}
                        onClick={() => column.toggleSorting(sorted === "asc")}
                      >
                        <table.FlexRender header={header} />
                        <span aria-hidden="true">{sorted && (sorted === "asc" ? "↑" : "↓")}</span>
                      </button>
                    </th>
                  );
                })}
                <th scope="col" style={{ width: "8%" }}>
                  <span className="visually-hidden">Edit or delete</span>
                </th>
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getAllCells().map((cell, index) => {
                  const content = <table.FlexRender cell={cell} />;
                  return index === 0 ? (
                    <th key={cell.id} scope="row">
                      {content}
                    </th>
                  ) : (
                    <td key={cell.id} data-numeric={cell.column.columnDef.meta?.numeric}>
                      {content}
                    </td>
                  );
                })}
                <td>
                  <div className={styles.rowButtons}>
                    <IconButton
                      icon="edit"
                      label={`Edit ${row.original.name}`}
                      onClick={() => onEdit(row.original)}
                    />
                    <IconButton
                      icon="delete"
                      label={`Delete ${row.original.name}`}
                      onClick={() => onDelete(row.original)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {matches === 0 && (
        <div className={styles.nothing}>
          <p>{search.trim() ? "Nothing matches your search." : `No ${things} to show here.`}</p>
          {search && <Button onClick={() => setSearch("")}>Clear search</Button>}
        </div>
      )}
      <div className={styles.paging}>
        <span role="status">
          {matches ? `${first + 1} to ${Math.min(first + PAGE_SIZE, matches)} of ${matches}` : "0 results"}
        </span>
        <div>
          <Button look="plain" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button look="plain" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      </div>
    </section>
  );
}
