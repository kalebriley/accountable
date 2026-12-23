/** The queries and changes that work the same way for every kind of record. */
import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request, RequestError } from "./request";

type Kind = "organizations" | "contacts" | "deals" | "activities";
type Fields = Record<string, unknown>;

export function useList<T>(kind: Kind) {
  return useQuery({ queryKey: [kind], queryFn: () => request<T[]>("GET", `/${kind}`) });
}

export function usePage<T>(kind: Kind, id: string) {
  return useQuery({
    queryKey: [kind, id],
    queryFn: () => request<T>("GET", `/${kind}/${encodeURIComponent(id)}`),
  });
}

/** Adds a record, or edits the one with this id. Everything on screen is then loaded again. */
export function useSave<T>(kind: Kind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id?: number; fields: Fields }) =>
      id === undefined
        ? request<T>("POST", `/${kind}`, fields)
        : request<T>("PATCH", `/${kind}/${id}`, fields),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

/** What the user is told about before confirming a delete, and the backend checks as it deletes. */
const LINKED_COUNTS: Record<Kind, string[]> = {
  organizations: ["contact_count", "deal_count"],
  contacts: ["deal_count", "activity_count"],
  deals: ["activity_count", "stage_change_count"],
  activities: [],
};

export interface Removal<T> {
  id: number;
  /** Is given the record as it is now, and throws an error to keep it. */
  check: (latest: T) => void;
}

export function useDelete<T>(kind: Kind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, check }: Removal<T>) => {
      const path = `/${kind}/${id}`;
      const latest = await request<T & Fields>("GET", path);
      check(latest);
      const agreed = LINKED_COUNTS[kind].map((name) => `${name}=${latest[name]}`).join("&");
      try {
        await request<void>("DELETE", agreed ? `${path}?${agreed}` : path);
      } catch (error) {
        // Something was added since the check, so this one tells the user what
        if (error instanceof RequestError && error.status === 409) check(await request<T>("GET", path));
        throw error;
      }
    },
    onSuccess: (_, { id }) => {
      forget(queryClient, [kind, String(id)]);
      // Its own page may still be on screen for a moment, and must not be asked for again.
      return queryClient.invalidateQueries({
        predicate: ({ queryKey }) => !(queryKey[0] === kind && queryKey[1] === String(id)),
      });
    },
  });
}

/** Drops a deleted record from memory, once nothing on screen is showing it. */
function forget(queryClient: QueryClient, queryKey: string[]) {
  const cache = queryClient.getQueryCache();
  const query = cache.find({ queryKey });
  if (!query) return;
  if (query.getObserversCount() === 0) return cache.remove(query);
  const stop = cache.subscribe((event) => {
    if (event.query !== query || query.getObserversCount() > 0) return;
    stop();
    cache.remove(query);
  });
}
