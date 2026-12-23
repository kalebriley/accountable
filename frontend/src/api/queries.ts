/** The queries and changes that work the same way for every kind of record. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
