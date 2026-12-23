import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { RequestError } from "../api/request";
import { Button } from "./Button";
import styles from "./States.module.css";

interface EmptyStateProps {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

/** For a whole screen with nothing to show yet. */
export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <section className={styles.state}>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </section>
  );
}

/** Shows what was loaded, or that it's loading, or what went wrong. */
export function Loaded<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  const missing = query.error instanceof RequestError && query.error.status === 404;

  if (query.data !== undefined && !missing) {
    return (
      <>
        {query.isError && <Problem query={query} />}
        {children(query.data)}
      </>
    );
  }
  if (missing) return <EmptyState title="Nothing here">{query.error?.message}</EmptyState>;
  if (query.isError) return <Problem query={query} />;
  return (
    <p role="status" className={styles.loading}>
      Loading
    </p>
  );
}

function Problem<T>({ query }: { query: UseQueryResult<T> }) {
  return (
    <section role="alert" className={styles.state}>
      <h2>This page couldn’t be loaded</h2>
      <p>{query.error?.message}</p>
      <Button onClick={() => query.refetch()} disabled={query.isFetching}>
        Try again
      </Button>
    </section>
  );
}
