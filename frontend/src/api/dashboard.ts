import { useQuery } from "@tanstack/react-query";
import { request } from "./request";
import type { Dashboard } from "./types";

export const useDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => request<Dashboard>("GET", "/dashboard") });
