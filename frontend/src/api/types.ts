/** What the backend returns. These match the schemas.py of each area in backend/. */

export type Stage = "New" | "Qualified" | "Proposal" | "Negotiation" | "Won" | "Lost";
export type Status = "lead" | "qualified" | "customer";
export type ActivityKind = "note" | "call" | "email";

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  created_at: string;
  contact_count: number;
  deal_count: number;
  open_deal_count: number;
  open_value: number;
}

export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: Status;
  created_at: string;
  deal_count: number;
  activity_count: number;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  contact_email: string | null;
  stage: Stage;
  furthest_stage: Stage;
  value: number;
  probability: number;
  /** Only open deals have one. */
  expected_revenue: number | null;
  close_date: string | null;
  late: boolean;
  position: number;
  created_at: string;
  activity_count: number;
  stage_change_count: number;
}

export interface Activity {
  id: number;
  kind: ActivityKind | "stage_change";
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  description: string;
  from_stage: Stage | null;
  to_stage: Stage | null;
  happened_at: string;
  follow_up_date: string | null;
  done: boolean;
  overdue: boolean;
}

export interface OrganizationPage extends Organization {
  contacts: Contact[];
  deals: Deal[];
}

export interface ContactPage extends Contact {
  deals: Deal[];
  timeline: Activity[];
}

export interface DealPage extends Deal {
  timeline: Activity[];
}

export interface Dashboard {
  today: string;
  months: { month: string; revenue: number; deals: number }[];
  open_pipeline: {
    deals: number;
    late: number;
    value: number;
    expected_revenue: number;
    stages: { stage: Stage; value: number; expected_revenue: number }[];
  };
  funnel: { stage: Stage; value: number; share: number }[];
  follow_ups: Activity[];
  recent_activity: Activity[];
}
