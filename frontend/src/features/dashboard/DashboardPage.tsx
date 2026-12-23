import { useState } from "react";
import { useDashboard } from "../../api/dashboard";
import type { Dashboard } from "../../api/types";
import { Button } from "../../components/Button";
import { ExpectedRevenue } from "../../components/ExpectedRevenue";
import { Figure } from "../../components/Figure";
import { PageHeading } from "../../components/PageHeading";
import { Panel } from "../../components/Panel";
import { Loaded } from "../../components/States";
import { count, formatNearDate, formatWeekday, money, monthName, toPlainDate } from "../../lib/format";
import { STAGES } from "../../lib/stages";
import { ActivityIcon } from "../activities/ActivityIcon";
import { DealForm } from "../deals/DealForm";
import { DealsChart, RevenueChart } from "./charts";
import styles from "./Dashboard.module.css";
import { FollowUps } from "./FollowUps";
import { Funnel } from "./Funnel";
import { RecordLink } from "./RecordLink";

const WIDE = { flex: "2 1 400px" };
const NARROW = { flex: "1 1 200px" };
const HALF = { flex: "1 1 400px" };

export function DashboardPage() {
  const query = useDashboard();
  const [adding, setAdding] = useState(false);

  return (
    <>
      <PageHeading
        title="Dashboard"
        subtitle={query.data && <span className={styles.summary}>{summary(query.data)}</span>}
      >
        <Button look="primary" icon="add" onClick={() => setAdding(true)}>
          Add deal
        </Button>
      </PageHeading>
      <Loaded query={query}>{(dashboard) => <Panels dashboard={dashboard} />}</Loaded>
      {adding && <DealForm onClose={() => setAdding(false)} />}
    </>
  );
}

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** Such as "Tuesday, December 22. Two follow-ups are overdue." */
export function summary({ today, follow_ups }: Pick<Dashboard, "today" | "follow_ups">) {
  const overdue = follow_ups.filter((activity) => activity.overdue).length;
  const words = `${NUMBERS[overdue] ?? overdue} ${overdue === 1 ? "follow-up is" : "follow-ups are"}`;
  return `${formatWeekday(today)}. ${words} overdue.`;
}

function Panels({ dashboard }: { dashboard: Dashboard }) {
  const { months, open_pipeline: open, funnel, follow_ups, recent_activity, today } = dashboard;
  const [lastMonth, thisMonth] = months.slice(-2);
  const lastMonthName = monthName(lastMonth.month, "long");

  return (
    <>
      <section aria-label="Key figures" className={styles.figures}>
        <KeyFigure
          label="Revenue won this month"
          color="var(--sea-green)"
          note={`${money(lastMonth.revenue)} in ${lastMonthName}`}
        >
          {money(thisMonth.revenue)}
        </KeyFigure>
        <KeyFigure
          label="Deals won this month"
          color="var(--marigold)"
          note={`${lastMonth.deals} in ${lastMonthName}`}
        >
          {thisMonth.deals}
        </KeyFigure>
        <KeyFigure
          label="Open pipeline"
          color="var(--coral)"
          note={`${count(open.deals, "open deal")}, ${open.late} late`}
        >
          {money(open.value)}
        </KeyFigure>
        <KeyFigure label="Expected revenue" color="var(--cerulean)" note="Value times probability">
          {money(open.expected_revenue)}
        </KeyFigure>
      </section>
      <div className={styles.row}>
        <Panel title="Revenue won" subtitle="By month, last 12 months" style={WIDE}>
          <RevenueChart months={months} />
        </Panel>
        <Panel title="Deals won" subtitle="By month, last 12 months" style={NARROW}>
          <DealsChart months={months} />
        </Panel>
      </div>
      <div className={styles.row}>
        <Panel title="Sales funnel" subtitle="Value of all deals that reached each stage" style={WIDE}>
          <Funnel stages={funnel} />
        </Panel>
        <Panel
          title="Open pipeline"
          subtitle="Total value, with expected revenue in the darker part"
          style={NARROW}
        >
          <OpenPipeline stages={open.stages} />
        </Panel>
      </div>
      <div className={styles.row}>
        <Panel title="Follow-ups" style={HALF}>
          <FollowUps activities={follow_ups} today={today} />
        </Panel>
        <Panel title="Recent activity" style={HALF}>
          {recent_activity.length ? (
            <ol>
              {recent_activity.map((activity) => (
                <li key={activity.id} className={styles.item}>
                  <ActivityIcon kind={activity.kind} />
                  <div className={styles.words}>
                    <p>{activity.description}</p>
                    <RecordLink activity={activity} />
                  </div>
                  <span className={styles.day}>
                    {formatNearDate(toPlainDate(new Date(activity.happened_at)), today)}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.quiet}>Nothing yet. What you log on a contact or deal shows here.</p>
          )}
        </Panel>
      </div>
    </>
  );
}

interface KeyFigureProps {
  label: string;
  color: string;
  note: string;
  children: string | number;
}

function KeyFigure({ label, color, note, children }: KeyFigureProps) {
  return (
    <div role="group" aria-label={label} className={styles.figure}>
      <span className={styles.label}>
        <span style={{ background: color }} />
        {label}
      </span>
      <Figure size={30} spacing={-0.04} className={styles.number}>
        {children}
      </Figure>
      <span className={styles.note}>{note}</span>
    </div>
  );
}

function OpenPipeline({ stages }: { stages: Dashboard["open_pipeline"]["stages"] }) {
  const most = Math.max(...stages.map(({ value }) => value));
  const percent = (part: number, whole: number) => `${whole ? (part / whole) * 100 : 0}%`;
  return (
    <ol className={styles.open}>
      {stages.map(({ stage, value, expected_revenue }) => (
        <li key={stage}>
          <div className={styles.openLabel}>
            <span>{stage}</span>
            <span className="mono">{money(value)}</span>
          </div>
          <div
            aria-hidden="true"
            className={styles.bar}
            title={`${stage}: ${money(value)}, expected ${money(expected_revenue)}`}
            style={{ width: percent(value, most), background: STAGES[stage].tint }}
          >
            <div
              className={styles.bar}
              style={{ width: percent(expected_revenue, value), background: STAGES[stage].color }}
            />
          </div>
          <ExpectedRevenue amount={expected_revenue} />
        </li>
      ))}
    </ol>
  );
}
