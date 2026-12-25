import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { parseProjectEvent } from "@forge/events/project";
import { VerificationError, withLocalDatabase } from "../src/local-connection";
import { decodeStoredProjectEvent, parseStoredBigint, readStoredProjectEvents } from "../src/project-journal";
import { persistProjectCommand } from "../src/project-store";
import { verifyConcurrency } from "./event-store-concurrency";
import { verifyOutboxRecovery } from "./event-store-outbox";
import { verifyRecovery, verifyRestart, writeRestartEvidence } from "./event-store-recovery";

const actor = { kind: "system", id: "phase-0-fixture" };

function metadata(at: string) {
  return { eventId: randomUUID(), requestId: randomUUID(), at };
}

async function snapshot() {
  return withLocalDatabase(async client => {
    const { rows: [state] } = await client.query<{
      cursor: string; events: string; heads: string; projections: string; receipts: string;
      unfinished: string; empty_heads: string; outbox: string;
    }>(`
      SELECT last_cursor::text AS cursor,
        (SELECT count(*)::text FROM public.events) AS events,
        (SELECT count(*)::text FROM public.stream_heads) AS heads,
        (SELECT count(*)::text FROM public.project_projections) AS projections,
        (SELECT count(*)::text FROM public.command_receipts) AS receipts,
        (SELECT count(*)::text FROM public.outbox) AS outbox,
        (SELECT count(*)::text FROM public.command_receipts WHERE outcome IS NULL) AS unfinished,
        (SELECT count(*)::text FROM public.stream_heads WHERE version = 0) AS empty_heads
      FROM public.event_clock WHERE singleton = true
    `);
    ok(state, "The singleton clock must exist.");
    return state;
  });
}

async function verifyBasic() {
  const before = await snapshot();
  const initialCursor = parseStoredBigint(before.cursor);
  ok(initialCursor !== null, "The starting cursor must be exact.");
  const projectId = randomUUID();
  const create = { type: "project.create", projectId, expectedVersion: 0, name: "  Synthetic Ore  " };
  const rename = { type: "project.rename", projectId, expectedVersion: 1, name: "Synthetic Copper" };
  const createRequest = { idempotencyKey: randomUUID(), command: create };
  const renameRequest = { idempotencyKey: randomUUID(), command: rename };
  const createMetadata = metadata("2026-12-24T03:04:05.678Z");
  const renameMetadata = metadata("2026-12-24T02:03:04.567Z");
  const created = await persistProjectCommand(createRequest, { actor, newEventMetadata: () => createMetadata });
  if (!created.ok) throw new VerificationError(`Create failed: ${created.code}.`);
  deepStrictEqual(created.value, {
    projectId, eventId: createMetadata.eventId, requestId: createMetadata.requestId,
    streamVersion: 1, cursor: String(initialCursor + 1n),
  });
  await withLocalDatabase(async client => {
    const { rows } = await client.query(`
      SELECT name, version::text FROM public.project_projections WHERE project_id = $1
    `, [projectId]);
    deepStrictEqual(rows, [{ name: "Synthetic Ore", version: "1" }]);
  });

  const renamed = await persistProjectCommand(renameRequest, { actor, newEventMetadata: () => renameMetadata });
  if (!renamed.ok) throw new VerificationError(`Rename failed: ${renamed.code}.`);
  deepStrictEqual(renamed.value, {
    projectId, eventId: renameMetadata.eventId, requestId: renameMetadata.requestId,
    streamVersion: 2, cursor: String(initialCursor + 2n),
  });

  const verifyCommittedProject = () => withLocalDatabase(async client => {
    const rows = await readStoredProjectEvents(client, projectId);
    const expectedEvent = (commandMetadata: typeof createMetadata, type: string, streamVersion: number, name: string) =>
      parseProjectEvent({ ...commandMetadata, actor, type, streamId: projectId, streamVersion,
        schemaVersion: 1, payload: { name } });
    deepStrictEqual(rows.map(decodeStoredProjectEvent), [
      expectedEvent(createMetadata, "project.created", 1, "Synthetic Ore"),
      expectedEvent(renameMetadata, "project.renamed", 2, rename.name),
    ]);
    deepStrictEqual(rows.map(row => row.cursor), [created.value.cursor, renamed.value.cursor]);
    ok(rows.every(row => row.causation_id === null && row.correlation_id === null));

    const { rows: projection } = await client.query(`
      SELECT p.project_id AS id, p.name, p.version::text AS version,
        h.version::text AS head_version, h.last_cursor::text AS head_cursor
      FROM public.project_projections p JOIN public.stream_heads h ON h.stream_id = p.project_id
      WHERE p.project_id = $1
    `, [projectId]);
    deepStrictEqual(projection, [{
      id: projectId, name: rename.name, version: "2", head_version: "2", head_cursor: renamed.value.cursor,
    }]);
    const { rows: receipts } = await client.query(`
      SELECT idempotency_key, request_id, outcome, committed_at IS NOT NULL AS finalized
      FROM public.command_receipts WHERE scope_key = $1
      ORDER BY (outcome->>'streamVersion')::integer
    `, [`project:${projectId}`]);
    deepStrictEqual(receipts, [
      { idempotency_key: createRequest.idempotencyKey, request_id: created.value.requestId,
        outcome: created.value, finalized: true },
      { idempotency_key: renameRequest.idempotencyKey, request_id: renamed.value.requestId,
        outcome: renamed.value, finalized: true },
    ]);
    const { rows: intents } = await client.query(`
      SELECT o.effect_key, o.event_id, o.effect_type, o.state, o.completed_at, e.cursor::text
      FROM public.outbox o JOIN public.events e ON e.event_id = o.event_id
      WHERE e.stream_id = $1
    `, [projectId]);
    deepStrictEqual(intents, [{
      effect_key: `project.created.fixture:${created.value.eventId}`, event_id: created.value.eventId,
      effect_type: "project.created.fixture", state: "pending", completed_at: null, cursor: created.value.cursor,
    }]);
  });
  await verifyCommittedProject();

  const afterWrites = await snapshot();
  deepStrictEqual(afterWrites, {
    cursor: renamed.value.cursor, events: String(BigInt(before.events) + 2n),
    heads: String(BigInt(before.heads) + 1n), projections: String(BigInt(before.projections) + 1n),
    receipts: String(BigInt(before.receipts) + 2n), outbox: String(BigInt(before.outbox) + 1n),
    unfinished: "0", empty_heads: "0",
  });

  let retryMetadataCalls = 0;
  const retry = await persistProjectCommand({ ...createRequest, command: { ...create, name: "Synthetic Ore" } }, {
    actor, newEventMetadata: () => { retryMetadataCalls += 1; return createMetadata; },
  });
  deepStrictEqual(retry, created);
  equal(retryMetadataCalls, 0);
  deepStrictEqual(await snapshot(), afterWrites);

  const rejectedWrites = [
    { command: { ...create, name: " " }, actor, at: createMetadata.at, code: "INVALID_COMMAND" },
    { command: create, actor: { ...actor, kind: "owner" }, at: createMetadata.at, code: "INVALID_ACTOR" },
    { command: { ...create, projectId: randomUUID() }, actor, at: "invalid", code: "STORE_INTEGRITY" },
    { command: { ...rename, projectId: randomUUID(), expectedVersion: 0 }, actor,
      at: renameMetadata.at, code: "PROJECT_NOT_FOUND" },
    { command: { ...rename, expectedVersion: 2 }, actor, at: renameMetadata.at, code: "NAME_UNCHANGED" },
    { command: { ...create, expectedVersion: 2 }, actor, at: createMetadata.at, code: "PROJECT_ALREADY_EXISTS" },
    { command: rename, actor, at: renameMetadata.at, code: "STALE_VERSION" },
  ];
  for (const rejected of rejectedWrites) {
    const result = await persistProjectCommand(
      { idempotencyKey: randomUUID(), command: rejected.command },
      { actor: rejected.actor, newEventMetadata: () => metadata(rejected.at) },
    );
    ok(!result.ok, `Expected ${rejected.code}.`);
    equal(result.code, rejected.code);
    deepStrictEqual(await snapshot(), afterWrites);
  }
  await verifyCommittedProject();

  console.log(`Created synthetic project ${projectId} at version 1, cursor ${created.value.cursor}.`);
  console.log(`Renamed it at version 2, cursor ${renamed.value.cursor}.`);
  console.log("Stored events round tripped exactly. The projection and both finalized receipts matched.");
  console.log(`One pending outbox intent references the create event ${created.value.eventId} and its cursor.`);
  console.log("Identical retry returned the original outcome without new metadata or writes.");
  console.log(`Rejected: ${rejectedWrites.map(rejected => rejected.code).join(", ")}.`);
  console.log("No additional durable state, unfinished receipts or version zero heads.");
}

try {
  const [action, path, ...extra] = process.argv.slice(2);
  if (!extra.length && path && action === "restart-write") await writeRestartEvidence(path);
  else if (!extra.length && path && action === "restart-read") await verifyRestart(path);
  else if (path === undefined && action === "basic") await verifyBasic();
  else if (path === undefined && action === "concurrency") await verifyConcurrency();
  else if (path === undefined && action === "recovery") await verifyRecovery();
  else if (path === undefined && action === "outbox") await verifyOutboxRecovery();
  else throw new VerificationError(
    "Usage: bun run db:verify-event-store basic|concurrency|recovery|outbox|restart-write <evidence-path>|restart-read <evidence-path>",
  );
} catch (error) {
  const safeMessage = error instanceof VerificationError ? error.message
    : error instanceof Error && error.name === "AssertionError"
      ? "Event store assertion failed." : "Event store verification failed.";
  console.error(safeMessage);
  process.exitCode = 1;
}
