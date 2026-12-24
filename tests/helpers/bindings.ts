import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { Miniflare } from "miniflare";

const MIGRATIONS = join(import.meta.dir, "../../migrations");

type WorkerOptions = {
  env?: Record<string, object>;
  exports?: Record<string, object>;
  script?: string;
};

/** Starts a local Workers runtime with a migrated, empty database. The worker is named `test`. */
export async function startWorker({
  env,
  exports,
  script = "export default { fetch: () => new Response('ok') }",
}: WorkerOptions = {}) {
  const miniflare = new Miniflare({
    workers: [
      {
        config: {
          name: "test",
          compatibilityDate: "2026-10-01",
          manifest: { mainModule: "index.js", modules: { "index.js": { type: "esm", contents: script } } },
          exports,
          env: { DATABASE: { type: "d1", id: "test" }, ...env },
        },
      },
    ],
  } as ConstructorParameters<typeof Miniflare>[0]);

  const bindings = await miniflare.getBindings<Env>();
  for (const name of readdirSync(MIGRATIONS).sort()) {
    const migration = readFileSync(join(MIGRATIONS, name, "migration.sql"), "utf8");
    for (const statement of migration.split("--> statement-breakpoint")) {
      if (statement.trim()) await bindings.DATABASE.prepare(statement).run();
    }
  }
  return { bindings, stop: () => miniflare.dispose() };
}
