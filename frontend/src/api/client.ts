import { QueryClient } from "@tanstack/react-query";
import { RequestError } from "./request";

function isUnreachable(error: Error) {
  return error instanceof RequestError && error.status === undefined;
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // The page can open before the backend is ready, so keep trying for a few seconds.
        retry: (failures, error) => isUnreachable(error) && failures < 4,
        retryDelay: 1000,
        // Everything is on this computer, so it works with no internet connection.
        networkMode: "always",
      },
      mutations: { networkMode: "always" },
    },
  });
}
