import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { Client } from "pg";

const target = "forge_p0_disposable";

export class VerificationError extends Error {}
export class LocalTargetRefused extends VerificationError {}

export async function withLocalDatabase<Result>(
  run: (client: Client, version: string) => Promise<Result>,
  afterCloseForVerification?: () => void,
): Promise<Result> {
  const contents = await readFile(
    new URL("../../../.env.db.local", import.meta.url),
    "utf8",
  ).catch(() => {
    throw new VerificationError("Set a disposable password in .env.db.local first.");
  });
  const { FORGE_DB_PASSWORD: password } = parseEnv(contents);
  if (!password || !/^[0-9a-f]{64}$/.test(password)) {
    throw new VerificationError("Expected a 64 character lowercase hex password in .env.db.local.");
  }

  const client = new Client({
    host: "127.0.0.1",
    port: 55432,
    user: target,
    database: target,
    password,
    ssl: false,
    options: "-c search_path=public",
    connectionTimeoutMillis: 5_000,
    statement_timeout: 5_000,
  });

  // pg emits an error when the connection breaks between queries.
  client.on("error", () => console.warn("Disposable PostgreSQL connection interrupted."));

  try {
    await client.connect();
    const { rows: [server] } = await client.query<{
      database: string;
      role: string;
      cluster: string;
      version: string;
      version_number: string;
    }>(`
      SELECT current_database() AS database, current_user AS role,
        current_setting('cluster_name') AS cluster,
        current_setting('server_version') AS version,
        current_setting('server_version_num') AS version_number
    `);
    if (
      server?.database !== target ||
      server.role !== target ||
      server.cluster !== target ||
      !/^18\d{4}$/.test(server.version_number)
    ) {
      throw new LocalTargetRefused("Refused: server is not the disposable PostgreSQL 18 cluster.");
    }
    return await run(client, server.version);
  } finally {
    try {
      await client.end();
      afterCloseForVerification?.();
    } catch {
      console.warn("Could not close the disposable PostgreSQL connection cleanly.");
    }
  }
}
