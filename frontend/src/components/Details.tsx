import type { ReactNode } from "react";
import { Panel } from "./Panel";
import styles from "./Details.module.css";

/** A record's details on one side, and what's linked to it on the other. */
export function RecordColumns({ details, children }: { details: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.columns}>
      <Panel title="Details" style={{ flex: "1 1 300px", gap: 20 }}>
        <dl className={styles.details}>{details}</dl>
      </Panel>
      <div className={styles.linked}>{children}</div>
    </div>
  );
}

interface DetailProps {
  label: string;
  /** What it is, when that changes how it looks. */
  kind?: "money" | "phone" | "notes";
  children: ReactNode;
}

export function Detail({ label, kind, children }: DetailProps) {
  return (
    <div>
      <dt>{label}</dt>
      <dd data-kind={kind}>{children || <span className={styles.empty}>None</span>}</dd>
    </div>
  );
}
