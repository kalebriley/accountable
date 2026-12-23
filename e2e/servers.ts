import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const onWindows = process.platform === "win32";

function start(command: string, args: string[], env: Record<string, string>) {
  const server = spawn(command, args, {
    env: { ...process.env, ...env },
    // Vite stops when its input is closed, so that stays open
    stdio: ["pipe", "pipe", "pipe"],
    // npm is a script on Windows. Elsewhere, a group of its own lets us stop its children too
    shell: onWindows,
    detached: !onWindows,
  });
  const running = { server, output: "" };
  for (const stream of [server.stdout, server.stderr]) {
    stream.on("data", (text) => (running.output += text));
  }
  return running;
}
type Running = ReturnType<typeof start>;

async function stop(running: Running | undefined) {
  const server = running?.server;
  if (!server?.pid || server.exitCode !== null) return;
  const stopped = new Promise((resolve) => server.once("exit", resolve));
  if (onWindows) spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"]);
  else process.kill(-server.pid, "SIGTERM");
  await stopped;
}

async function isUp(url: string) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

async function waitFor(url: string, running: Running) {
  for (let tries = 0; tries < 200; tries++) {
    if (running.server.exitCode !== null) break;
    if (await isUp(url)) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Nothing answered at ${url}\n${running.output}`);
}

/**
 * A copy of the app, with a new temporary database, so the tests never touch real data. Each copy
 * running at once needs its own number. The ports are different from the ones `npm run dev` uses.
 */
export class Servers {
  readonly url: string;
  readonly database: string;
  private readonly backendPort: number;
  private readonly frontendPort: number;
  private readonly folder = mkdtempSync(join(tmpdir(), "accountable-e2e-"));
  private backend?: Running;
  private frontend?: Running;

  constructor(number: number) {
    this.backendPort = 8100 + number;
    this.frontendPort = 5273 + number;
    this.url = `http://127.0.0.1:${this.frontendPort}`;
    this.database = join(this.folder, "test.db");
  }

  async start() {
    this.frontend = start(
      "npm",
      ["run", "dev", "--workspace", "frontend", "--", "--port", String(this.frontendPort)],
      {
        ACCOUNTABLE_BACKEND_URL: `http://127.0.0.1:${this.backendPort}`,
        // Vite allows one copy for each cache
        ACCOUNTABLE_VITE_CACHE: resolve(`node_modules/.vite-e2e/${this.frontendPort}`),
      },
    );
    await Promise.all([waitFor(this.url, this.frontend), this.startBackend()]);
  }

  async startBackend() {
    this.backend = start(
      "uv",
      ["run", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", String(this.backendPort)],
      { ACCOUNTABLE_DB: this.database },
    );
    await waitFor(`http://127.0.0.1:${this.backendPort}/api/health`, this.backend);
  }

  async stopBackend() {
    await stop(this.backend);
  }

  async stop() {
    await Promise.all([stop(this.backend), stop(this.frontend)]);
    rmSync(this.folder, { recursive: true, force: true, maxRetries: 5 });
  }
}
