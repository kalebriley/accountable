import { useQuery } from "@tanstack/react-query";
import { request } from "./request";

export function useHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: () => request<{ status: string }>("/health"),
  });
}
