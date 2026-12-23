import { money } from "../lib/format";
import styles from "./ExpectedRevenue.module.css";

/** The small line under a stage's value. */
export function ExpectedRevenue({ amount }: { amount: number }) {
  return (
    <span className={styles.expected}>
      Expected <span className="mono">{money(amount)}</span>
    </span>
  );
}
