import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toPlainDate } from "./format";

/** Today as a plain date. It changes soon after midnight, even if nothing else on the page does. */
export function useToday() {
  const [today, setToday] = useState(() => toPlainDate(new Date()));
  useEffect(() => {
    // One long timer until midnight would be late if the computer had been asleep
    const timer = setInterval(() => setToday(toPlainDate(new Date())), 30_000);
    return () => clearInterval(timer);
  }, []);
  return today;
}

/** Loads everything again when a new day starts, as what's overdue and this month's figures change. */
export function useDailyRefresh() {
  const queryClient = useQueryClient();
  const today = useToday();
  const [loadedOn, setLoadedOn] = useState(today);
  useEffect(() => {
    if (today === loadedOn) return;
    setLoadedOn(today);
    void queryClient.invalidateQueries();
  }, [today, loadedOn, queryClient]);
}
