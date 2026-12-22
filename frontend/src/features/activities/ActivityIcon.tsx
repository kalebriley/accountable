import type { Activity } from "../../api/types";
import { Icon } from "../../components/Icon";
import styles from "./Timeline.module.css";

export function ActivityIcon({ kind }: { kind: Activity["kind"] }) {
  return (
    <span className={styles.icon} data-kind={kind}>
      <Icon name={kind} />
    </span>
  );
}
