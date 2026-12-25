import { createHash } from "node:crypto";
import { applyProjectEvent, decideProject, type ProjectCommand, type ProjectEventContext } from "@forge/core/project";
import { parseProjectCommand, parseProjectEvent, parseProjectEventContext, parseProjectId } from "@forge/events/project";
import { DatabaseError, type Client } from "pg";
import { LocalTargetRefused, withLocalDatabase } from "./local-connection";
import { parseStoredBigint, parseStoredVersion, readStoredProjectEvents, replayStoredProject } from "./project-journal";
import { projectCreatedEffect, projectCreatedEffectKey } from "./project-outbox";

type Outcome = Readonly<{
  projectId: string;
  eventId: string;
  requestId: string;
  streamVersion: number;
  cursor: string;
}>;

type FailureCode =
  | "INVALID_REQUEST" | "INVALID_COMMAND" | "INVALID_IDEMPOTENCY_KEY" | "INVALID_ACTOR"
  | "STALE_VERSION" | "PROJECT_NOT_FOUND" | "PROJECT_ALREADY_EXISTS" | "NAME_UNCHANGED" | "VERSION_LIMIT"
  | "IDEMPOTENCY_CONFLICT" | "HISTORY_INVALID" | "STORE_INTEGRITY" | "CURSOR_LIMIT"
  | "LOCAL_TARGET_REFUSED" | "STORE_UNAVAILABLE" | "TRANSACTION_RETRYABLE" | "COMMIT_UNKNOWN";

type Failure = Readonly<{
  ok: false;
  code: FailureCode;
  expectedVersion?: number;
  actualVersion?: number;
  streamId?: string;
  index?: number;
  cause?: string;
}>;
type Result = Readonly<{ ok: true; value: Outcome }> | Failure;
type Caller = Readonly<{
  actor: unknown;
  newEventMetadata: () => Omit<ProjectEventContext, "actor">;
}>;
type Intent = Readonly<{
  actor: ProjectEventContext["actor"];
  actorKey: string;
  scopeKey: string;
  key: string;
  fingerprint: string;
  command: ProjectCommand;
  newEventMetadata: Caller["newEventMetadata"];
}>;

type Stage = "started" | "receiptClaimed" | "headLocked" | "cursorAllocated" | "writesComplete" | "committed";
type VerificationHooks = Readonly<{
  atStage?: (stage: Stage, client: Client) => Promise<void>;
  afterClose?: () => void;
}>;

class RejectedCommand extends Error {
  constructor(readonly failure: Failure) {
    super(failure.code);
  }
}

function reject(code: FailureCode): never {
  throw new RejectedCommand({ ok: false, code });
}

function hasFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
}

function prepareIntent(request: unknown, caller: Caller): Intent {
  if (!hasFields(request, ["idempotencyKey", "command"])) reject("INVALID_REQUEST");
  const command = parseProjectCommand(request.command);
  if (!command.ok) reject(command.code);
  const key = parseProjectId(request.idempotencyKey);
  if (!key.ok) reject("INVALID_IDEMPOTENCY_KEY");
  const actor = caller.actor;
  if (!hasFields(actor, ["kind", "id"]) || actor.kind !== "system" || actor.id !== "phase-0-fixture") {
    reject("INVALID_ACTOR");
  }

  const { type, projectId, expectedVersion, name } = command.value;
  const fingerprint = createHash("sha256")
    .update(JSON.stringify(["forge.project.command.v1", type, projectId, expectedVersion, name]), "utf8")
    .digest("hex");
  return {
    actor: { kind: actor.kind, id: actor.id },
    actorKey: `${actor.kind}:${actor.id}`,
    scopeKey: `project:${projectId}`,
    key: key.value,
    fingerprint,
    command: command.value,
    newEventMetadata: caller.newEventMetadata,
  };
}

async function claimReceipt(client: Client, intent: Intent): Promise<Outcome | null> {
  const identity = [intent.actorKey, intent.scopeKey, intent.key];
  const claim = await client.query(`
    INSERT INTO public.command_receipts (actor_key, scope_key, idempotency_key, fingerprint)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (actor_key, scope_key, idempotency_key) DO NOTHING
    RETURNING idempotency_key
  `, [...identity, intent.fingerprint]);
  if (claim.rowCount === 1) return null;

  // A separate statement sees a receipt committed while the insert was waiting.
  const { rows: [receipt] } = await client.query<{
    fingerprint: string; request_id: string | null; outcome: unknown; committed: boolean;
  }>(`
    SELECT fingerprint, request_id, outcome, committed_at IS NOT NULL AS committed
    FROM public.command_receipts WHERE actor_key = $1 AND scope_key = $2 AND idempotency_key = $3
  `, identity);
  if (!receipt?.committed || !receipt.request_id || receipt.outcome === null) reject("STORE_INTEGRITY");
  if (receipt.fingerprint !== intent.fingerprint) reject("IDEMPOTENCY_CONFLICT");

  const outcome = receipt.outcome;
  if (!hasFields(outcome, ["projectId", "eventId", "requestId", "streamVersion", "cursor"])) {
    reject("STORE_INTEGRITY");
  }
  const { projectId, eventId, requestId, streamVersion, cursor } = outcome;
  const event = parseProjectId(eventId);
  const request = parseProjectId(requestId);
  if (projectId !== intent.command.projectId || !event.ok || !request.ok ||
      request.value !== receipt.request_id || typeof streamVersion !== "number" ||
      !Number.isSafeInteger(streamVersion) || streamVersion < 1 ||
      typeof cursor !== "string" || (parseStoredBigint(cursor) ?? 0n) <= 0n) {
    reject("STORE_INTEGRITY");
  }
  return { projectId, eventId: event.value, requestId: request.value, streamVersion, cursor };
}

async function lockAndReplay(client: Client, command: ProjectCommand, hooks?: VerificationHooks) {
  const { projectId, expectedVersion } = command;
  const inserted = await client.query(`
    INSERT INTO public.stream_heads (stream_id, stream_kind) VALUES ($1, 'project')
    ON CONFLICT (stream_id) DO NOTHING
  `, [projectId]);
  const { rows: [head] } = await client.query<{ version: string; last_cursor: string }>(`
    SELECT version::text, last_cursor::text FROM public.stream_heads
    WHERE stream_id = $1 FOR UPDATE
  `, [projectId]);
  await hooks?.atStage?.("headLocked", client);
  const actualVersion = parseStoredVersion(head?.version);
  const headCursor = parseStoredBigint(head?.last_cursor);
  if (actualVersion === null || headCursor === null || (actualVersion === 0 && inserted.rowCount !== 1)) {
    reject("STORE_INTEGRITY");
  }
  if (expectedVersion !== actualVersion) {
    throw new RejectedCommand({ ok: false, code: "STALE_VERSION", expectedVersion, actualVersion });
  }

  const replay = replayStoredProject(projectId, await readStoredProjectEvents(client, projectId));
  if (!replay.ok) {
    throw new RejectedCommand({
      ok: false, code: "HISTORY_INVALID", streamId: projectId, index: replay.index, cause: replay.code,
    });
  }
  if (replay.value.state.version !== actualVersion || replay.value.lastCursor !== headCursor) {
    reject("STORE_INTEGRITY");
  }
  return replay.value.state;
}

async function allocateCursor(client: Client): Promise<string> {
  const { rows: [allocated] } = await client.query<{ cursor: string }>(`
    UPDATE public.event_clock SET last_cursor = last_cursor + 1
    WHERE singleton = true AND last_cursor < 9223372036854775807
    RETURNING last_cursor::text AS cursor
  `);
  if (allocated && (parseStoredBigint(allocated.cursor) ?? 0n) > 0n) return allocated.cursor;
  const { rows: [clock] } = await client.query<{ cursor: string }>(`
    SELECT last_cursor::text AS cursor FROM public.event_clock WHERE singleton = true FOR UPDATE
  `);
  if (parseStoredBigint(clock?.cursor) === 9_223_372_036_854_775_807n) reject("CURSOR_LIMIT");
  reject("STORE_INTEGRITY");
}

function newEventContext(intent: Intent): ProjectEventContext {
  try {
    const context = parseProjectEventContext({ ...intent.newEventMetadata(), actor: intent.actor });
    if (context.ok) return context.value;
  } catch {
    reject("STORE_INTEGRITY");
  }
  reject("STORE_INTEGRITY");
}

async function appendProjectEvent(client: Client, intent: Intent, hooks?: VerificationHooks): Promise<Outcome> {
  const current = await lockAndReplay(client, intent.command, hooks);
  const decision = decideProject(current, intent.command, newEventContext(intent));
  if (!decision.ok) reject(decision.code === "WRONG_STREAM" ? "STORE_INTEGRITY" : decision.code);
  const fact = parseProjectEvent(decision.value);
  if (!fact.ok) reject("STORE_INTEGRITY");
  const event = fact.value;
  const updated = applyProjectEvent(current, event);
  if (!updated.ok || updated.value.status !== "created") reject("STORE_INTEGRITY");

  const cursor = await allocateCursor(client);
  await hooks?.atStage?.("cursorAllocated", client);
  const outcome: Outcome = {
    projectId: event.streamId, eventId: event.eventId, requestId: event.requestId,
    streamVersion: event.streamVersion, cursor,
  };
  const inserted = await client.query(`
    INSERT INTO public.events (
      event_id, stream_id, stream_version, cursor, type, schema_version, at,
      actor_kind, actor_id, request_id, payload
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
  `, [
    event.eventId, event.streamId, event.streamVersion, cursor, event.type, event.schemaVersion,
    event.at, event.actor.kind, event.actor.id, event.requestId, JSON.stringify(event.payload),
  ]);
  if (inserted.rowCount !== 1) reject("STORE_INTEGRITY");
  const head = await client.query(`
    UPDATE public.stream_heads SET version = $1, last_cursor = $2 WHERE stream_id = $3 AND version = $4
  `, [event.streamVersion, cursor, event.streamId, current.version]);
  if (head.rowCount !== 1) reject("STORE_INTEGRITY");
  const { id, name, version } = updated.value;
  const projection = await client.query(`
    INSERT INTO public.project_projections (project_id, name, version) VALUES ($1, $2, $3)
    ON CONFLICT (project_id) DO UPDATE SET name = EXCLUDED.name, version = EXCLUDED.version
  `, [id, name, version]);
  if (projection.rowCount !== 1) reject("STORE_INTEGRITY");
  const receipt = await client.query(`
    UPDATE public.command_receipts SET request_id = $1, outcome = $2, committed_at = clock_timestamp()
    WHERE actor_key = $3 AND scope_key = $4 AND idempotency_key = $5 AND outcome IS NULL
  `, [event.requestId, JSON.stringify(outcome), intent.actorKey, intent.scopeKey, intent.key]);
  if (receipt.rowCount !== 1) reject("STORE_INTEGRITY");

  if (event.type === "project.created") {
    const queued = await client.query(`
      INSERT INTO public.outbox (effect_key, event_id, effect_type, state)
      VALUES ($1, $2, $3, 'pending')
    `, [projectCreatedEffectKey(event.eventId), event.eventId, projectCreatedEffect]);
    if (queued.rowCount !== 1) reject("STORE_INTEGRITY");
  }

  return outcome;
}

async function rollback(client: Client) {
  try {
    await client.query("ROLLBACK");
  } catch {
    // Closing the client still releases any open transaction.
    console.warn("Could not confirm rollback on the disposable PostgreSQL connection.");
  }
}

function failureFrom(error: unknown): Failure {
  if (error instanceof RejectedCommand) return error.failure;
  if (error instanceof LocalTargetRefused) return { ok: false, code: "LOCAL_TARGET_REFUSED" };
  if (error instanceof DatabaseError) {
    switch (error.code) {
      case "40P01":
      case "40001":
      case "55P03":
      case "57014":
        return { ok: false, code: "TRANSACTION_RETRYABLE" };
    }
    if (error.severity === "ERROR" && !error.code?.startsWith("08")) {
      return { ok: false, code: "STORE_INTEGRITY" };
    }
  }
  return { ok: false, code: "STORE_UNAVAILABLE" };
}

async function transact(client: Client, intent: Intent, hooks?: VerificationHooks): Promise<Result> {
  await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
  let rollbackNeeded = true;
  try {
    await hooks?.atStage?.("started", client);
    const prior = await claimReceipt(client, intent);
    if (prior) return { ok: true, value: prior };
    await hooks?.atStage?.("receiptClaimed", client);
    const outcome = await appendProjectEvent(client, intent, hooks);
    await hooks?.atStage?.("writesComplete", client);

    try {
      const commit = await client.query("COMMIT");
      rollbackNeeded = false;
      if (commit.command !== "COMMIT") reject("STORE_INTEGRITY");
      await hooks?.atStage?.("committed", client);
    } catch (error) {
      if (error instanceof RejectedCommand) throw error;
      if (error instanceof DatabaseError && error.severity === "ERROR" &&
          error.code && !error.code.startsWith("08") && error.code !== "40003") {
        throw error;
      }
      // Neither a successful commit nor a rollback is known. Close without another query.
      rollbackNeeded = false;
      return { ok: false, code: "COMMIT_UNKNOWN" };
    }
    return { ok: true, value: outcome };
  } finally {
    if (rollbackNeeded) await rollback(client);
  }
}

async function persist(request: unknown, caller: Caller, hooks?: VerificationHooks): Promise<Result> {
  try {
    const intent = prepareIntent(request, caller);
    return await withLocalDatabase(client => transact(client, intent, hooks), hooks?.afterClose);
  } catch (error) {
    return failureFrom(error);
  }
}

export function persistProjectCommand(request: unknown, caller: Caller): Promise<Result> {
  return persist(request, caller);
}

// Only the opt in verification script uses the hooks, on its own guarded connection.
export function persistProjectCommandForVerification(request: unknown, caller: Caller, hooks: VerificationHooks) {
  return persist(request, caller, hooks);
}
