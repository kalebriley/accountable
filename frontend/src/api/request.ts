/** Calls the backend and returns its JSON, or throws if the answer isn't a success. */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) {
    throw new Error(`The backend answered ${response.status}`);
  }
  return response.json() as Promise<T>;
}
