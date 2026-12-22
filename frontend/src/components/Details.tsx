import type { ReactNode } from "react";
import { Panel } from "./Panel";
import styles from "./Details.module.css";

/** A record's details on one side, and what's linked to it on the other. */
export function RecordColumns({ details, children }: { details: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.columns}>
      <Panel title="Details" style={{ flex: "1 1 300px" }}>
        <dl className={styles.details}>{details}</dl>
      </Panel>
      <div className={styles.linked}>{children}</div>
    </div>
  );
}

export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children || <span className={styles.empty}>None</span>}</dd>
    </div>
  );
}
