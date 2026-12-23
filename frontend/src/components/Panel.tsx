import type { CSSProperties, ReactNode } from "react";
import styles from "./Panel.module.css";

interface PanelProps {
  title?: string;
  subtitle?: string;
  /** Names a panel that has no title. */
  label?: string;
  /** A button beside the title. */
  action?: ReactNode;
  style?: CSSProperties;
  children: ReactNode;
}

export function Panel({ title, subtitle, label, action, style, children }: PanelProps) {
  return (
    <section className={styles.panel} data-action={!!action} aria-label={label ?? title} style={style}>
      {title && (
        <div className={styles.top}>
          <div className={styles.words}>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
