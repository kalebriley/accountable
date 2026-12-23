import { useSave } from "./queries";
import type { Activity } from "./types";

export const useSaveActivity = () => useSave<Activity>("activities");
