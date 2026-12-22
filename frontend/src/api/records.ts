import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "./request";
import type {
  Activity,
  Contact,
  ContactPage,
  Dashboard,
  Deal,
  DealPage,
  Organization,
  OrganizationPage,
} from "./types";

type Kind = "organizations" | "contacts" | "deals" | "activities";
type Fields = Record<string, unknown>;

function useList<T>(kind: Kind) {
  return useQuery({ queryKey: [kind], queryFn: () => request<T[]>("GET", `/${kind}`) });
}

function usePage<T>(kind: Kind, id: string) {
  return useQuery({
    queryKey: [kind, id],
    queryFn: () => request<T>("GET", `/${kind}/${encodeURIComponent(id)}`),
  });
}

export const useOrganizations = () => useList<Organization>("organizations");
export const useContacts = () => useList<Contact>("contacts");
export const useDeals = () => useList<Deal>("deals");
export const useOrganization = (id: string) => usePage<OrganizationPage>("organizations", id);
export const useContact = (id: string) => usePage<ContactPage>("contacts", id);
export const useDeal = (id: string) => usePage<DealPage>("deals", id);
export const useDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => request<Dashboard>("GET", "/dashboard") });

/** Adds a record, or edits the one with this id. Everything on screen is then loaded again. */
function useSave<T>(kind: Kind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id?: number; fields: Fields }) =>
      id === undefined
        ? request<T>("POST", `/${kind}`, fields)
        : request<T>("PATCH", `/${kind}/${id}`, fields),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export const useSaveOrganization = () => useSave<Organization>("organizations");
export const useSaveContact = () => useSave<Contact>("contacts");
export const useSaveDeal = () => useSave<Deal>("deals");
export const useSaveActivity = () => useSave<Activity>("activities");

export function useDelete(kind: Kind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request<void>("DELETE", `/${kind}/${id}`),
    onSuccess: (_, id) =>
      // Its own page may still be on screen for a moment, and must not be asked for again.
      queryClient.invalidateQueries({
        predicate: ({ queryKey }) => !(queryKey[0] === kind && queryKey[1] === String(id)),
      }),
  });
}
