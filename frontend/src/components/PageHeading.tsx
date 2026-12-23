import type { ReactNode } from "react";
import { Link } from "react-router";
import styles from "./PageHeading.module.css";

interface PageHeadingProps {
  title: string;
  subtitle?: ReactNode;
  /** The table that a record's page goes back to. */
  back?: { to: string; label: string };
  /** The page's buttons. */
  children?: ReactNode;
}

export function PageHeading({ title, subtitle, back, children }: PageHeadingProps) {
  return (
    <>
      <title>{`${title} | Accountable`}</title>
      {back && (
        <Link to={back.to} className={styles.back}>
          {back.label}
        </Link>
      )}
      <header className={styles.heading}>
        <div className={styles.words}>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className={styles.actions}>{children}</div>
      </header>
    </>
  );
}
