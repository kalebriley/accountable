type Method = "GET" | "POST" | "PATCH" | "DELETE";

/** An answer from the backend that isn't a success, or no answer at all. */
export class RequestError extends Error {
  constructor(
    message: string,
    /** Undefined when the backend can't be reached. */
    readonly status?: number,
    /** What's wrong with each field that was entered. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

const UNREACHABLE = "Accountable can't reach its backend. Check it's still running, then try again.";

/** Calls the backend and returns its JSON. Throws a RequestError if it doesn't succeed. */
export async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new RequestError(UNREACHABLE);
  }
  const text = await response.text();
  if (response.ok) return (text ? JSON.parse(text) : undefined) as T;

  // The frontend's own server answers with an empty 5xx when the backend isn't running.
  if (response.status >= 500 && !text) throw new RequestError(UNREACHABLE);
  if (response.status >= 500) {
    throw new RequestError("Something went wrong, and nothing was changed.", response.status);
  }
  const answer = JSON.parse(text) as {
    message?: string;
    errors?: { field: string; message: string }[];
  };
  const errors = answer.errors ?? [];
  throw new RequestError(
    answer.message ?? errors[0]?.message ?? "Something went wrong.",
    response.status,
    Object.fromEntries(errors.map((error) => [error.field, error.message])),
  );
}
