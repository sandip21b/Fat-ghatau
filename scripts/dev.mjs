import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import os from "node:os";

const PG_PORT = Number(process.env.TRIMTRACK_PG_PORT ?? 5432);
const PG_HOME =
  process.env.TRIMTRACK_PG_HOME ?? path.join(os.homedir(), "pgportable");
const PG_BIN = path.join(PG_HOME, "pgsql", "bin");
const PG_DATA = path.join(PG_HOME, "data");
const PG_LOG = path.join(PG_HOME, "pg.log");

function portOpen(port) {
  return new Promise((resolve) => {
    const sock = net.createConnection({ port, host: "127.0.0.1" });
    sock.once("connect", () => {
      sock.end();
      resolve(true);
    });
    sock.once("error", () => resolve(false));
    sock.setTimeout(500, () => {
      sock.destroy();
      resolve(false);
    });
  });
}

async function ensurePostgres() {
  if (await portOpen(PG_PORT)) {
    console.log(`postgres: already running on :${PG_PORT}`);
    return;
  }
  const pgCtl = path.join(PG_BIN, "pg_ctl.exe");
  console.log(`postgres: starting ${pgCtl} ...`);
  const r = spawnSync(
    pgCtl,
    ["-D", PG_DATA, "-l", PG_LOG, "-o", `-p ${PG_PORT}`, "start"],
    { stdio: "inherit" },
  );
  if (r.status !== 0) {
    console.error(
      `\npostgres: failed to start.\n` +
        `  Looked in: ${PG_BIN}\n` +
        `  Set TRIMTRACK_PG_HOME to your portable Postgres folder if different.`,
    );
    process.exit(r.status ?? 1);
  }
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const c = spawn(cmd, args, { stdio: "inherit", shell: true });
    c.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`)),
    );
    c.on("error", reject);
  });
}

await ensurePostgres();
await run("pnpm", ["build:shared"]);
// pnpm -r --parallel dev keeps streaming both API + web logs
const dev = spawn("pnpm", ["-r", "--parallel", "dev"], {
  stdio: "inherit",
  shell: true,
});
dev.on("exit", (code) => process.exit(code ?? 0));
