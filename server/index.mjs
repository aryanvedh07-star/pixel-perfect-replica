import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createApp } from "./app.mjs";
import { readConfig } from "./config.mjs";

const STATIC_CANDIDATES = [join("dist", "client"), "dist", join("dist", "public"), ".output/public"];
// A client-only build emits index.html/_shell.html; an SSR build emits hashed assets
// that the server-rendered HTML references.
const INDEX_FILES = ["index.html", "_shell.html"];

function isClientBuild(dir) {
  if (!existsSync(dir)) return false;
  if (INDEX_FILES.some((file) => existsSync(join(dir, file)))) return true;
  return existsSync(join(dir, "assets"));
}

function resolveStaticDir(env = process.env) {
  if (env.STATIC_DIR) return env.STATIC_DIR;
  return STATIC_CANDIDATES.map((candidate) => join(process.cwd(), candidate)).find(isClientBuild) ?? null;
}

export function startServer(overrides = {}) {
  const config = { ...readConfig(), ...overrides.config };
  const staticDir = overrides.staticDir ?? resolveStaticDir();
  const app = createApp(config, { staticDir, fetchImpl: overrides.fetchImpl });
  const server = createServer(app);

  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(config.port, config.host, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : config.port;
      resolve({ server, port, config, staticDir });
    });
  });
}

const isDirectRun = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;

if (isDirectRun) {
  const { port, config, staticDir } = await startServer();
  console.log(`AVENOR API listening on http://0.0.0.0:${port}`);
  console.log(`  client: ${staticDir ? `serving ${staticDir}` : "no static build found"}`);
  console.log(`  auth:   ${config.authConfigured ? "supabase configured" : "MISSING (set SUPABASE_URL / SUPABASE_ANON_KEY)"}`);
  console.log(`  ai:     ${config.ai ? config.ai.provider : "no provider key (deterministic analysis only)"}`);

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      console.log(`\nReceived ${signal}, shutting down.`);
      process.exit(0);
    });
  }
}
