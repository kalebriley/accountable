import type { CSSProperties } from "react";
import type { Dashboard } from "../../api/types";
import { money } from "../../lib/format";
import { STAGES } from "../../lib/stages";
import styles from "./Dashboard.module.css";

const WIDTH = 144;
const MIDDLE = 100;

/** One stage's shape: as tall as its share on the left, narrowing to the next stage's share. */
export function funnelPath(index: number, share: number, nextShare: number) {
  // A stage with nothing in it is still a thin line
  const [left, right] = [share, nextShare].map((each) => Math.max(each * MIDDLE, 1));
  const start = index * WIDTH + 2;
  const end = (index + 1) * WIDTH - 2;
  const bend = start + 65;
  return [
    `M${start} ${MIDDLE - left}`,
    `C${bend} ${MIDDLE - left} ${bend} ${MIDDLE - right} ${end} ${MIDDLE - right}`,
    `L${end} ${MIDDLE + right}`,
    `C${bend} ${MIDDLE + right} ${bend} ${MIDDLE + left} ${start} ${MIDDLE + left}`,
    "Z",
  ].join(" ");
}

export function Funnel({ stages }: { stages: Dashboard["funnel"] }) {
  const percent = (share: number) => `${Math.round(share * 100)}% of value`;
  const longest = Math.max(...stages.map(({ value }) => money(value).length));
  return (
    <div>
      <ol className={styles.funnel} style={{ "--length": longest } as CSSProperties}>
        {stages.map(({ stage, value, share }) => (
          <li key={stage}>
            <span aria-hidden="true" className={styles.swatch} style={{ background: STAGES[stage].color }} />
            <strong>{stage}</strong>
            <span className="mono">{money(value)}</span>
            <span>{percent(share)}</span>
          </li>
        ))}
      </ol>
      <svg
        role="img"
        aria-label={`Sales funnel: ${stages.map(({ stage, value }) => `${stage} ${money(value)}`).join(", ")}`}
        viewBox={`0 0 ${WIDTH * stages.length} ${MIDDLE * 2}`}
        preserveAspectRatio="none"
        className={styles.funnelShape}
      >
        {stages.map(({ stage, value, share }, index) => (
          <path
            key={stage}
            d={funnelPath(index, share, (stages[index + 1] ?? stages[index]).share)}
            fill={STAGES[stage].color}
          >
            <title>{`${stage}: ${money(value)}, ${percent(share)}`}</title>
          </path>
        ))}
      </svg>
    </div>
  );
}
