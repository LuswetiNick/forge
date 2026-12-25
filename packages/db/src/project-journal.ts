import { replayRawProject } from "@forge/core/project";
import { parseProjectEvent } from "@forge/events/project";
import type { Client } from "pg";

const pgBigintMax = 9_223_372_036_854_775_807n;
type StoredEventError = "INVALID_EVENT" | "UNSUPPORTED_SCHEMA_VERSION" | "INVALID_CURSOR";

export function parseStoredBigint(value: unknown): bigint | null {
  if (typeof value !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(value)) return null;
  const integer = BigInt(value);
  return integer <= pgBigintMax && integer.toString() === value ? integer : null;
}

export function parseStoredVersion(value: unknown): number | null {
  const version = parseStoredBigint(value);
  if (version === null || version > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(version);
}

export async function readStoredProjectEvents(client: Client, projectId: string) {
  const { rows } = await client.query<Record<string, unknown>>(`
    SELECT event_id, stream_id, stream_version::text, cursor::text, type, schema_version,
      to_char(at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS at,
      actor_kind, actor_id, request_id, causation_id, correlation_id, payload
    FROM public.events AS event WHERE stream_id = $1 ORDER BY event.stream_version
  `, [projectId]);
  return rows;
}

function isStoredRow(row: unknown): row is Record<string, unknown> {
  return typeof row === "object" && row !== null && !Array.isArray(row);
}

export function decodeStoredProjectEvent(row: unknown) {
  if (!isStoredRow(row)) {
    return { ok: false, code: "INVALID_EVENT" } as const;
  }
  return parseProjectEvent({
    eventId: row.event_id,
    streamId: row.stream_id,
    streamVersion: parseStoredVersion(row.stream_version),
    type: row.type,
    schemaVersion: row.schema_version,
    at: row.at,
    actor: { kind: row.actor_kind, id: row.actor_id },
    requestId: row.request_id,
    payload: row.payload,
  });
}

export function replayStoredProject(projectId: string, rows: readonly Record<string, unknown>[]) {
  let lastCursor = 0n;
  const replay = replayRawProject<StoredEventError>(projectId, rows, row => {
    const fact = decodeStoredProjectEvent(row);
    if (!fact.ok) return fact;

    const cursor = isStoredRow(row) ? parseStoredBigint(row.cursor) : null;
    if (cursor === null || cursor <= lastCursor) return { ok: false, code: "INVALID_CURSOR" };
    lastCursor = cursor;
    return fact;
  });
  if (!replay.ok) return replay;
  return { ok: true, value: { state: replay.value, lastCursor } } as const;
}
