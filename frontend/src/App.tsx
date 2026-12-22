import { Route, Routes } from "react-router";
import { useHealth } from "./api/health";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HealthPage />} />
    </Routes>
  );
}

function HealthPage() {
  const health = useHealth();

  return (
    <main>
      <h1>Accountable</h1>
      {health.isPending && <p role="status">Connecting to the backend</p>}
      {health.isSuccess && <p role="status">Backend: {health.data.status}</p>}
      {health.isError && (
        <div role="alert">
          <p>Accountable can't reach its backend.</p>
          <button type="button" onClick={() => health.refetch()}>
            Try again
          </button>
        </div>
      )}
    </main>
  );
}
