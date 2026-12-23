import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { vi } from "vitest";
import { createQueryClient } from "./api/client";
import type { Activity, Contact, Deal, Organization } from "./api/types";
import { MessageProvider } from "./components/Message";

type Answers = Record<string, unknown>;

/**
 * Stands in for the backend. `answers` are looked up by method and path, such as "GET /deals".
 * A Response is returned as it is, a function is called, and anything else is returned as JSON.
 */
export function fakeBackend(answers: Answers) {
  const calls: { call: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, { method = "GET", body }: RequestInit = {}) => {
    const call = `${method} ${url.replace("/api", "")}`;
    calls.push({ call, body: body ? JSON.parse(body as string) : undefined });
    if (!(call in answers)) throw new Error(`The test has no answer for ${call}`);
    const found = answers[call];
    const answer = typeof found === "function" ? await found() : found;
    return answer instanceof Response ? answer.clone() : Response.json(answer);
  });
  /** What was sent to change something, leaving out the reads. */
  return { changes: () => calls.filter(({ call }) => !call.startsWith("GET")) };
}

/** An answer for `fakeBackend` that doesn't come until the test gives it. */
export function laterAnswer() {
  let give = (_: Response) => {};
  const answer = new Promise<Response>((resolve) => {
    give = resolve;
  });
  return { answer: () => answer, give };
}

export function refuse(field: string, message: string) {
  return Response.json({ errors: [{ field, message }] }, { status: 422 });
}

/** Shows something at an address, with everything the app puts around its pages. */
export function show(element: ReactNode, address = "/", path = "/") {
  const router = createMemoryRouter([{ path, element }, { path: "*", element: <p>Elsewhere</p> }], {
    initialEntries: [address],
  });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MessageProvider>
        <RouterProvider router={router} />
      </MessageProvider>
    </QueryClientProvider>,
  );
  return router;
}

export function organization(changes: Partial<Organization> = {}): Organization {
  return {
    id: 1,
    name: "Acme",
    website: null,
    industry: null,
    notes: null,
    created_at: "2026-06-01T12:00:00Z",
    contact_count: 0,
    deal_count: 0,
    open_deal_count: 0,
    open_value: 0,
    ...changes,
  };
}

export function contact(changes: Partial<Contact> = {}): Contact {
  return {
    id: 1,
    name: "Sam",
    email: null,
    phone: null,
    job_title: null,
    organization_id: null,
    organization_name: null,
    status: "lead",
    created_at: "2026-06-01T12:00:00Z",
    deal_count: 0,
    activity_count: 0,
    ...changes,
  };
}

export function deal(changes: Partial<Deal> = {}): Deal {
  return {
    id: 1,
    name: "Website",
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    contact_email: null,
    stage: "New",
    furthest_stage: "New",
    value: 1000,
    probability: 10,
    expected_revenue: 100,
    close_date: null,
    late: false,
    position: 0,
    created_at: "2026-06-01T12:00:00Z",
    activity_count: 0,
    stage_change_count: 0,
    ...changes,
  };
}

export function activity(changes: Partial<Activity> = {}): Activity {
  return {
    id: 1,
    kind: "call",
    contact_id: null,
    contact_name: null,
    deal_id: 1,
    deal_name: "Website",
    description: "Spoke to Sam",
    from_stage: null,
    to_stage: null,
    happened_at: "2026-06-01T12:00:00Z",
    follow_up_date: null,
    done: false,
    overdue: false,
    ...changes,
  };
}
