import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useDeal } from "../../api/deals";
import type { DealPage as Deal, Stage } from "../../api/types";
import { StageChip } from "../../components/Chip";
import { Detail, RecordColumns } from "../../components/Details";
import { Figure } from "../../components/Figure";
import { PageHeading } from "../../components/PageHeading";
import { Panel } from "../../components/Panel";
import { RecordActions } from "../../components/RecordActions";
import { Loaded } from "../../components/States";
import { formatDate, money, toPlainDate } from "../../lib/format";
import { STAGE_NAMES, STAGES } from "../../lib/stages";
import { Timeline } from "../activities/Timeline";
import { DealForm, DeleteDeal } from "./DealForm";
import styles from "./DealPage.module.css";

export function DealPage() {
  const { id = "" } = useParams();
  return <Loaded query={useDeal(id)}>{(deal) => <DealRecord key={deal.id} deal={deal} />}</Loaded>;
}

function DealRecord({ deal }: { deal: Deal }) {
  const [dialog, setDialog] = useState<"edit" | "delete">();
  const navigate = useNavigate();
  const close = () => setDialog(undefined);

  return (
    <>
      <PageHeading
        title={deal.name}
        subtitle={deal.organization_name}
        back={{ to: "/deals", label: "Back to deals" }}
      >
        <RecordActions onEdit={() => setDialog("edit")} onDelete={() => setDialog("delete")} />
      </PageHeading>
      <Progress deal={deal} />
      <RecordColumns
        details={
          <>
            <Detail label="Stage">
              <StageChip stage={deal.stage} />
            </Detail>
            <Detail label="Organization">
              {deal.organization_id && (
                <Link to={`/organizations/${deal.organization_id}`}>{deal.organization_name}</Link>
              )}
            </Detail>
            <Detail label="Main contact">
              {deal.contact_id && <Link to={`/contacts/${deal.contact_id}`}>{deal.contact_name}</Link>}
            </Detail>
            {deal.contact_id && <Detail label="Email">{deal.contact_email}</Detail>}
            <Detail label="Added">
              {formatDate(toPlainDate(new Date(deal.created_at)))}
            </Detail>
          </>
        }
      >
        <Timeline activities={deal.timeline} about={{ deal_id: deal.id }} />
      </RecordColumns>
      {dialog === "edit" && <DealForm deal={deal} onClose={close} />}
      {dialog === "delete" && (
        <DeleteDeal deal={deal} onClose={close} onDeleted={() => navigate("/deals")} />
      )}
    </>
  );
}

/** The deal's figures, and how far along the pipeline it's been. */
function Progress({ deal }: { deal: Deal }) {
  const { open } = STAGES[deal.stage];
  const figures: { label: string; figure: string; late?: boolean }[] = [
    { label: "Value", figure: money(deal.value) },
    { label: "Probability", figure: `${deal.probability}%` },
    {
      label: "Expected revenue",
      figure: deal.expected_revenue === null ? "None" : money(deal.expected_revenue),
    },
    {
      label: open ? "Expected close" : "Closed",
      figure: deal.close_date ? formatDate(deal.close_date) : "No date",
      late: deal.late,
    },
  ];
  const last: Stage = deal.stage === "Lost" ? "Lost" : "Won";
  const steps = [...STAGE_NAMES.filter((stage) => STAGES[stage].open), last];
  const furthest = STAGE_NAMES.indexOf(deal.furthest_stage);

  return (
    <Panel label="Stage" style={{ gap: 22 }}>
      <div className={styles.figures}>
        {figures.map(({ label, figure, late }) => (
          <div key={label}>
            <span>{label}</span>
            <Figure size={22} spacing={-0.03} className={late ? `${styles.figure} ${styles.lateDate}` : styles.figure}>
              {figure}
            </Figure>
          </div>
        ))}
        {deal.late && <p className={styles.late}>This deal is late</p>}
      </div>
      <ol className={styles.steps}>
        {steps.map((stage) => {
          const now = stage === deal.stage;
          const reached = now || STAGE_NAMES.indexOf(stage) <= furthest;
          return (
            <li key={stage} aria-current={now ? "step" : undefined}>
              <span
                aria-hidden="true"
                style={{ background: reached ? STAGES[stage].color : "var(--line)" }}
              />
              {now ? `${stage}, now` : stage}
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
