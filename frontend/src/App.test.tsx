import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, test, vi } from "vitest";
import { App } from "./App";

function renderApp() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

test("shows the backend's answer", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ status: "ok" })));

  renderApp();

  expect(screen.getByText("Connecting to the backend")).toBeInTheDocument();
  expect(await screen.findByText("Backend: ok")).toBeInTheDocument();
});

test("says when the backend can't be reached, and can try again", async () => {
  const fetch = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"));
  fetch.mockResolvedValueOnce(Response.json({ status: "ok" }));
  vi.stubGlobal("fetch", fetch);

  renderApp();
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

  expect(await screen.findByText("Backend: ok")).toBeInTheDocument();
});
