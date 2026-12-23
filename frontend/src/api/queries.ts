/** The queries and changes that work the same way for every kind of record. */
import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "./request";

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

export interface Removal<T> {
  id: number;
  /** Is given the record as it is now, and throws an error to keep it. */
  check: (latest: T) => void;
}

export function useDelete<T>(kind: Kind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, check }: Removal<T>) => {
      check(await request<T>("GET", `/${kind}/${id}`));
      await request<void>("DELETE", `/${kind}/${id}`);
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
