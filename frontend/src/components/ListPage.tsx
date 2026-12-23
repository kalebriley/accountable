import type { UseQueryResult } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { count } from "../lib/format";
import { Button } from "./Button";
import { DataTable, type DataTableProps, type Named } from "./DataTable";
import { PageHeading } from "./PageHeading";
import { EmptyState, Loaded } from "./States";

interface ListPageProps<T extends Named> extends Pick<DataTableProps<T>, "columns" | "defaultSort"> {
  title: string;
  /** What one row is, such as "deal". */
  thing: string;
  query: UseQueryResult<T[]>;
  /** What to do first, shown when there are none. */
  firstStep: string;
  /** Which of them to show, if there's a filter beside the search box. */
  isShown?: (record: T) => boolean;
  filters?: (all: T[], backToStart: () => void) => ReactNode;
  /** The form to add one, or to edit the one it's given. */
  form: (record: T | undefined, onClose: () => void) => ReactNode;
  deletion: (record: T, onClose: () => void) => ReactNode;
}

type OpenDialog<T> = { action: "add" } | { action: "edit" | "delete"; record: T };

/** The page that lists every organization, contact or deal. */
export function ListPage<T extends Named>(props: ListPageProps<T>) {
  const { title, thing, query, firstStep, isShown, filters, form, deletion, ...table } = props;
  const [dialog, setDialog] = useState<OpenDialog<T>>();
  const close = () => setDialog(undefined);
  const things = `${thing}s`;
  const addButton = (
    <Button look="primary" icon="add" onClick={() => setDialog({ action: "add" })}>
      {`Add ${thing}`}
    </Button>
  );

  return (
    <>
      <PageHeading title={title} subtitle={query.data && count(query.data.length, thing)}>
        {query.data?.length !== 0 && addButton}
      </PageHeading>
      <Loaded query={query}>
        {(all) =>
          all.length ? (
            <DataTable
              things={things}
              data={all}
              isShown={isShown}
              onEdit={(record) => setDialog({ action: "edit", record })}
              onDelete={(record) => setDialog({ action: "delete", record })}
              filters={filters && ((backToStart) => filters(all, backToStart))}
              {...table}
            />
          ) : (
            <EmptyState title={`No ${things} yet`} action={addButton}>
              {firstStep}
            </EmptyState>
          )
        }
      </Loaded>
      {dialog?.action === "add" && form(undefined, close)}
      {dialog?.action === "edit" && form(dialog.record, close)}
      {dialog?.action === "delete" && deletion(dialog.record, close)}
    </>
  );
}
