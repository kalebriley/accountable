import { NavLink, Outlet, ScrollRestoration } from "react-router";
import { useDailyRefresh } from "../lib/today";
import { Icon, type IconName } from "./Icon";
import styles from "./Layout.module.css";

const SECTIONS: { to: string; label: string; icon: IconName }[] = [
  { to: "/", label: "Dashboard", icon: "dashboard" },
  { to: "/organizations", label: "Organizations", icon: "organizations" },
  { to: "/contacts", label: "Contacts", icon: "contacts" },
  { to: "/deals", label: "Deals", icon: "deals" },
  { to: "/pipeline", label: "Pipeline", icon: "pipeline" },
];

/** What's around every page. It stays open for as long as the app does. */
export function Layout() {
  useDailyRefresh();
  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26">
            <rect x="1" y="14" width="6" height="11" rx="2" fill="var(--coral)" />
            <rect x="10" y="8" width="6" height="17" rx="2" fill="var(--marigold)" />
            <rect x="19" y="1" width="6" height="24" rx="2" fill="var(--sea-green)" />
          </svg>
          <span className={styles.words}>Accountable</span>
        </div>
        <nav aria-label="Main" className={styles.nav}>
          {SECTIONS.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end={to === "/"} title={label} className={styles.link}>
              <Icon name={icon} size={18} />
              <span className={styles.words}>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}
