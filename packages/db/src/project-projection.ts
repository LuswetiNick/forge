import { parseProjectCommand, parseProjectId } from "@forge/events/project";
import { DatabaseError, type Client } from "pg";
import { LocalTargetRefused, withLocalDatabase } from "./local-connection";
import { parseStoredBigint, parseStoredVersion, readStoredProjectEvents, replayStoredProject } from "./project-journal";

type Projection = Readonly<{ id: string; name: string; version: number }>;
type Failure = Readonly<{
  ok: false;
  code: "INVALID_PROJECT_ID" | "PROJECTION_MISMATCH" | "HISTORY_INVALID" | "STORE_INTEGRITY"
    | "LOCAL_TARGET_REFUSED" | "STORE_UNAVAILABLE" | "TRANSACTION_RETRYABLE" | "COMMIT_UNKNOWN";
  streamId?: string;
  index?: number;
  cause?: string;
}>;
type Result<Value> = Readonly<{ ok: true; value: Value }> | Failure;
type RecoveryHooks = Readonly<{
  atStage?: (stage: "started" | "published", client: Client) => Promise<void>;
  replayRows?: (id: string, rows: readonly Record<string, unknown>[]) => readonly Record<string, unknown>[];
}>;

function failureFrom(error: unknown): Failure {
  if (error instanceof LocalTargetRefused) return { ok: false, code: "LOCAL_TARGET_REFUSED" };
  if (error instanceof DatabaseError && error.code && error.severity === "ERROR" && !error.code.startsWith("08")) {
    const retryable = ["40P01", "40001", "55P03", "57014"].includes(error.code);
    return { ok: false, code: retryable ? "TRANSACTION_RETRYABLE" : "STORE_INTEGRITY" };
  }
  return { ok: false, code: "STORE_UNAVAILABLE" };
}

export async function readProjectProjection(projectId: unknown): Promise<Result<Projection | null>> {
  const id = parseProjectId(projectId);
  if (!id.ok) return id;
  try {
    return await withLocalDatabase(async client => {
      const { rows: [row] } = await client.query<{
        head_version: string | null; projection_id: string | null; version: string | null; name: string | null;
      }>(`
        SELECT h.version::text AS head_version, p.project_id AS projection_id, p.version::text, p.name
        FROM (VALUES ($1::uuid)) AS target(id)
        LEFT JOIN public.stream_heads h ON h.stream_id = target.id
        LEFT JOIN public.project_projections p ON p.project_id = target.id
      `, [id.value]);
      if (!row) return { ok: false, code: "STORE_INTEGRITY" };
      if (row.head_version === null && row.projection_id === null) return { ok: true, value: null };
      const version = parseStoredVersion(row.version);
      // Reuse the domain name rules, but require the stored name to already be normalized.
      const name = parseProjectCommand({
        type: "project.create", projectId: id.value, expectedVersion: 0, name: row.name,
      });
      if (version === null || version === 0 || version !== parseStoredVersion(row.head_version) ||
          row.projection_id !== id.value || !name.ok || name.value.name !== row.name) {
        return { ok: false, code: "PROJECTION_MISMATCH" };
      }
      return { ok: true, value: { id: id.value, name: name.value.name, version } };
    });
  } catch (error) {
    return failureFrom(error);
  }
}

async function stageAndPublish(client: Client, hooks?: RecoveryHooks): Promise<Result<{ projectCount: number }>> {
  await client.query("LOCK TABLE public.stream_heads IN SHARE ROW EXCLUSIVE MODE");
  await client.query(`
    CREATE TEMP TABLE project_projection_stage
    (LIKE public.project_projections INCLUDING CONSTRAINTS INCLUDING INDEXES) ON COMMIT DROP
  `);
  const { rows: heads } = await client.query<{
    stream_id: string; stream_kind: string; version: string; last_cursor: string;
  }>(`
    SELECT stream_id, stream_kind, version::text, last_cursor::text
    FROM public.stream_heads ORDER BY stream_id
  `);
  for (const head of heads) {
    const id = parseProjectId(head.stream_id);
    const version = parseStoredVersion(head.version);
    const cursor = parseStoredBigint(head.last_cursor);
    if (!id.ok || head.stream_kind !== "project" || version === null || version === 0 || cursor === null || cursor === 0n) {
      return { ok: false, code: "STORE_INTEGRITY", streamId: head.stream_id };
    }
    const rows = await readStoredProjectEvents(client, id.value);
    const replay = replayStoredProject(id.value, hooks?.replayRows?.(id.value, rows) ?? rows);
    if (!replay.ok) {
      return { ok: false, code: "HISTORY_INVALID", streamId: id.value, index: replay.index, cause: replay.code };
    }
    const { state, lastCursor } = replay.value;
    if (state.status !== "created" || state.version !== version || lastCursor !== cursor) {
      return { ok: false, code: "STORE_INTEGRITY", streamId: id.value };
    }
    await client.query(`
      INSERT INTO pg_temp.project_projection_stage (project_id, name, version) VALUES ($1, $2, $3)
    `, [state.id, state.name, state.version]);
  }

  const { rows: [validation] } = await client.query<{ staged: string; orphan: boolean }>(`
    SELECT (SELECT count(*)::text FROM pg_temp.project_projection_stage) AS staged,
      EXISTS (
        SELECT 1 FROM public.project_projections p
        LEFT JOIN pg_temp.project_projection_stage s ON s.project_id = p.project_id
        WHERE s.project_id IS NULL
      ) AS orphan
  `);
  if (validation?.staged !== String(heads.length)) return { ok: false, code: "STORE_INTEGRITY" };
  if (validation.orphan) return { ok: false, code: "PROJECTION_MISMATCH" };

  const published = await client.query(`
    INSERT INTO public.project_projections (project_id, name, version)
    SELECT project_id, name, version FROM pg_temp.project_projection_stage ORDER BY project_id
    ON CONFLICT (project_id) DO UPDATE SET name = EXCLUDED.name, version = EXCLUDED.version
  `);
  if (published.rowCount !== heads.length) return { ok: false, code: "STORE_INTEGRITY" };
  return { ok: true, value: { projectCount: heads.length } };
}

async function rebuild(hooks?: RecoveryHooks): Promise<Result<{ projectCount: number }>> {
  try {
    return await withLocalDatabase(async client => {
      await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
      let rollbackNeeded = true;
      try {
        await hooks?.atStage?.("started", client);
        const result = await stageAndPublish(client, hooks);
        if (!result.ok) return result;
        await hooks?.atStage?.("published", client);
        try {
          const commit = await client.query("COMMIT");
          rollbackNeeded = false;
          return commit.command === "COMMIT" ? result : { ok: false, code: "STORE_INTEGRITY" };
        } catch (error) {
          if (error instanceof DatabaseError && error.severity === "ERROR" && error.code &&
              !error.code.startsWith("08") && error.code !== "40003") throw error;
          rollbackNeeded = false;
          return { ok: false, code: "COMMIT_UNKNOWN" };
        }
      } finally {
        if (rollbackNeeded) {
          try {
            await client.query("ROLLBACK");
          } catch {
            console.warn("Could not confirm projection rebuild rollback on the disposable connection.");
          }
        }
      }
    });
  } catch (error) {
    return failureFrom(error);
  }
}

export function rebuildProjectProjections() {
  return rebuild();
}

// Only the opt in harness can alter replay input or pause the transaction.
export function rebuildProjectProjectionsForVerification(hooks: RecoveryHooks) {
  return rebuild(hooks);
}
