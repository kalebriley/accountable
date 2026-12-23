import type { Stage, Status } from "../api/types";
import { formatDate } from "../lib/format";
import { STAGES, STATUSES } from "../lib/stages";
import styles from "./Chip.module.css";

function Chip({ look, label }: { look: { color: string; tint: string; text: string }; label: string }) {
  return (
    <span className={styles.chip} style={{ background: look.tint, color: look.text }}>
      <span className={styles.dot} style={{ background: look.color }} />
      {label}
    </span>
  );
}

export function StageChip({ stage }: { stage: Stage }) {
  return <Chip look={STAGES[stage]} label={stage} />;
}

export function StatusChip({ status }: { status: Status }) {
  return <Chip look={STATUSES[status]} label={STATUSES[status].label} />;
}

/** A deal's close date, which stands out when the deal is late. */
export function CloseDate({ deal }: { deal: { close_date: string | null; late: boolean } }) {
  if (!deal.close_date) return <span className={styles.none}>No date</span>;
  return (
    <span className={styles.closeDate}>
      <span className="mono" style={{ color: deal.late ? "var(--raspberry-text)" : undefined }}>
        {formatDate(deal.close_date)}
      </span>
      {deal.late && <span className={styles.late}>Late</span>}
    </span>
  );
}
