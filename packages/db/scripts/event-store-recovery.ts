import { deepStrictEqual, equal, notEqual, ok } from "node:assert/strict";
import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { parseProjectId } from "@forge/events/project";
import type { Client } from "pg";
import { VerificationError, withLocalDatabase } from "../src/local-connection";
import { decodeStoredProjectEvent, parseStoredBigint, readStoredProjectEvents } from "../src/project-journal";
import {
  readProjectProjection, rebuildProjectProjections, rebuildProjectProjectionsForVerification,
} from "../src/project-projection";
import { persistProjectCommand } from "../src/project-store";
import { accepted, bounded, caller, failWithSql, request, signal, startWriter, waitForBlock } from "./event-store-concurrency";

async function projections(client: Client) {
  return (await client.query<{ id: string; name: string; version: string }>(`
    SELECT project_id AS id, name, version::text FROM public.project_projections ORDER BY project_id
  `)).rows;
}

async function authoritativeState(client: Client) {
  const { rows: [state] } = await client.query<{
    clock: string; events: string; heads: string; receipts: string; outbox: string;
  }>(`
    SELECT
      (SELECT row_to_json(c)::text FROM public.event_clock c) AS clock,
      (SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.cursor), '[]'::jsonb)::text FROM public.events e) AS events,
      (SELECT coalesce(jsonb_agg(to_jsonb(h) ORDER BY h.stream_id), '[]'::jsonb)::text FROM public.stream_heads h) AS heads,
      (SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.actor_key, r.scope_key, r.idempotency_key), '[]'::jsonb)::text
         FROM public.command_receipts r) AS receipts,
      (SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.effect_key), '[]'::jsonb)::text FROM public.outbox o) AS outbox
  `);
  ok(state);
  return state;
}

async function driftProjection(client: Client, id: string, name: string, version = 1) {
  const changed = await client.query(`
    UPDATE public.project_projections SET name = $2, version = $3 WHERE project_id = $1
  `, [id, name, version]);
  equal(changed.rowCount, 1);
}

async function expectProjection(id: string, name: string, version: number) {
  const result = await bounded(readProjectProjection(id), "ordinary projection read");
  deepStrictEqual(result, { ok: true, value: { id, name, version } });
}

async function verifyRebuildAndFailures(observer: Client) {
  const input = request();
  const id = input.command.projectId;
  const secondInput = request(undefined, 0, "Synthetic second recovery project");
  const secondId = secondInput.command.projectId;
  // Replay visits UUIDs in ascending order, so the earlier fixture stages before the fault.
  const [firstFixture, failingFixture] = id < secondId ? [id, secondId] : [secondId, id];
  deepStrictEqual(await readProjectProjection(id), { ok: true, value: null });
  deepStrictEqual(await readProjectProjection("invalid"), { ok: false, code: "INVALID_PROJECT_ID" });
  accepted(await persistProjectCommand(input, caller()));
  accepted(await persistProjectCommand(secondInput, caller()));
  const original = await projections(observer);
  const authority = await authoritativeState(observer);

  for (let pass = 1; pass <= 2; pass += 1) {
    deepStrictEqual(await rebuildProjectProjections(), { ok: true, value: { projectCount: original.length } });
    deepStrictEqual(await projections(observer), original);
    deepStrictEqual(await authoritativeState(observer), authority);
    console.log(`Rebuild ${pass}: all ${original.length} project IDs, names and versions matched. Authoritative rows unchanged.`);
  }

  await driftProjection(observer, id, "  Synthetic malformed  ");
  deepStrictEqual(await readProjectProjection(id), { ok: false, code: "PROJECTION_MISMATCH" });
  await driftProjection(observer, id, "Synthetic wrong version", 2);
  deepStrictEqual(await readProjectProjection(id), { ok: false, code: "PROJECTION_MISMATCH" });
  const oldView = await projections(observer);

  let visitedFirstFixture = false;
  const invalid = await rebuildProjectProjectionsForVerification({
    replayRows(streamId, rows) {
      if (streamId === firstFixture) visitedFirstFixture = true;
      if (streamId !== failingFixture) return rows;
      return rows.map((row, index) => index === 0 ? { ...row, payload: {} } : row);
    },
  });
  ok(visitedFirstFixture);
  deepStrictEqual(invalid, {
    ok: false, code: "HISTORY_INVALID", streamId: failingFixture, cause: "INVALID_EVENT", index: 0,
  });
  deepStrictEqual(await projections(observer), oldView);
  deepStrictEqual(await authoritativeState(observer), authority);
  console.log("Invalid decoder input on the second recovery fixture returned HISTORY_INVALID at event 0. No journal row was changed.");

  let reachedPublication = false;
  const sqlFailure = await rebuildProjectProjectionsForVerification({
    async atStage(stage, client) {
      if (stage !== "published") return;
      deepStrictEqual(await projections(client), original);
      deepStrictEqual(await projections(observer), oldView);
      reachedPublication = true;
      await failWithSql(client);
    },
  });
  ok(reachedPublication);
  deepStrictEqual(sqlFailure, { ok: false, code: "STORE_INTEGRITY" });
  deepStrictEqual(await projections(observer), oldView);
  deepStrictEqual(await authoritativeState(observer), authority);
  console.log("SQLSTATE 22012 after publication rolled back every projection write. Ordinary reads saw the old view.");

  deepStrictEqual(await rebuildProjectProjections(), { ok: true, value: { projectCount: original.length } });
  deepStrictEqual(await projections(observer), original);
  deepStrictEqual(await authoritativeState(observer), authority);
  await expectProjection(id, input.command.name, 1);
  console.log(`Repaired malformed name and version drift on synthetic project ${id}.`);
}

function startRebuild(pausePublished = false) {
  const started = signal<number>();
  const published = signal<void>();
  const release = signal<void>();
  const result = rebuildProjectProjectionsForVerification({
    async atStage(stage, client) {
      if (stage === "started") {
        const { rows: [row] } = await client.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
        ok(row);
        started.send(row.pid);
      }
      if (stage === "published" && pausePublished) {
        published.send();
        await bounded(release.received, "rebuild release after publication");
      }
    },
  });
  const waitStage = <Value>(value: Promise<Value>, label: string) => bounded(Promise.race([
    value, result.then(outcome => {
      throw new VerificationError(`Rebuild finished before ${label}: ${outcome.ok ? "accepted" : outcome.code}.`);
    }),
  ]), label);
  return {
    result, release: release.send,
    pid: () => waitStage(started.received, "rebuild backend PID"),
    published: () => waitStage(published.received, "rebuild publication barrier"),
  };
}

async function verifyWriterBlocksRebuild(observer: Client) {
  const create = request();
  const id = create.command.projectId;
  accepted(await persistProjectCommand(create, caller()));
  const previous = await authoritativeState(observer);
  const newName = "Synthetic writer first";
  const writer = startWriter("writer before rebuild", request(id, 1, newName), "writesComplete");
  let rebuild: ReturnType<typeof startRebuild> | undefined;
  try {
    const writerPid = await writer.pid();
    await writer.paused();
    rebuild = startRebuild(true);
    await waitForBlock(observer, writerPid, await rebuild.pid(), "LOCK TABLE public.stream_heads");
    await expectProjection(id, create.command.name, 1);
    deepStrictEqual(await authoritativeState(observer), previous);
    writer.release();
    const written = accepted(await bounded(writer.result, "writer commit before rebuild"));
    equal(written.streamVersion, 2);
    await rebuild.published();
    const afterWriter = await authoritativeState(observer);
    notEqual(afterWriter.events, previous.events);
    await expectProjection(id, newName, 2);
    rebuild.release();
    const repaired = await bounded(rebuild.result, "rebuild after writer");
    deepStrictEqual(repaired, { ok: true, value: { projectCount: (await projections(observer)).length } });
    deepStrictEqual(await authoritativeState(observer), afterWriter);
    await expectProjection(id, newName, 2);
    writer.checkGate();
    console.log(`Writer blocked rebuild on ${id}. Reader saw version 1 before commit, then version 2 through publication.`);
  } finally {
    writer.release();
    rebuild?.release();
    await Promise.allSettled([writer.result, rebuild?.result]);
  }
}

async function verifyRebuildBlocksWriter(observer: Client) {
  const create = request();
  const id = create.command.projectId;
  accepted(await persistProjectCommand(create, caller()));
  const original = await projections(observer);
  const authority = await authoritativeState(observer);
  const driftedName = "Synthetic drift before publish";
  await driftProjection(observer, id, driftedName);
  const rebuild = startRebuild(true);
  let writer: ReturnType<typeof startWriter> | undefined;
  try {
    await rebuild.published();
    const newName = "Synthetic rebuild first";
    writer = startWriter("writer after rebuild", request(id, 1, newName), "headLocked");
    await waitForBlock(observer, await rebuild.pid(), await writer.pid(), "INSERT INTO public.stream_heads");
    await expectProjection(id, driftedName, 1);
    deepStrictEqual(await authoritativeState(observer), authority);
    rebuild.release();
    deepStrictEqual(await bounded(rebuild.result, "rebuild before writer"), {
      ok: true, value: { projectCount: original.length },
    });
    await writer.paused();
    await expectProjection(id, create.command.name, 1);
    deepStrictEqual(await projections(observer), original);
    deepStrictEqual(await authoritativeState(observer), authority);
    writer.release();
    const appended = accepted(await bounded(writer.result, "writer commit after rebuild"));
    equal(appended.streamVersion, 2);
    await expectProjection(id, newName, 2);
    equal((await readStoredProjectEvents(observer, id)).length, 2);
    writer.checkGate();
    console.log(`Rebuild blocked writer on ${id}. Reader saw drift, then repaired version 1, then the writer's version 2.`);
  } finally {
    rebuild.release();
    writer?.release();
    await Promise.allSettled([rebuild.result, writer?.result]);
  }
}

export async function verifyRecovery() {
  await withLocalDatabase(async (observer, version) => {
    console.log(`Recovery verification on guarded PostgreSQL ${version}.`);
    await verifyRebuildAndFailures(observer);
    await verifyWriterBlocksRebuild(observer);
    await verifyRebuildBlocksWriter(observer);
    console.log("Recovery passed with independent guarded writers and ordinary readers.");
  });
}

type Outcome = ReturnType<typeof accepted>;
type RestartEvidence = { startedAt: string; key: string; created: Outcome; renamed: Outcome };
const originalName = "Synthetic restart create";
const renamedName = "Synthetic restart rename";

async function startTime(client: Client): Promise<string> {
  const { rows: [row] } = await client.query<{ started_at: string }>(`
    SELECT to_char(pg_postmaster_start_time() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS started_at
  `);
  ok(row);
  return row.started_at;
}

export async function writeRestartEvidence(path: string) {
  const file = await open(path, "wx", 0o600);
  try {
    const input = request(undefined, 0, originalName);
    const created = accepted(await persistProjectCommand(input, caller()));
    const renamed = accepted(await persistProjectCommand(request(created.projectId, 1, renamedName), caller()));
    const startedAt = await withLocalDatabase(startTime);
    await file.writeFile(JSON.stringify({ startedAt, key: input.idempotencyKey, created, renamed } satisfies RestartEvidence));
    await file.sync();
    console.log(`Saved private synthetic restart evidence for ${created.projectId}, server start ${startedAt}.`);
  } finally {
    await file.close();
  }
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new VerificationError("Invalid restart evidence.");
  }
  return { ...value };
}

function evidenceId(value: unknown): string {
  const parsed = parseProjectId(value);
  if (!parsed.ok) throw new VerificationError("Invalid restart evidence identifier.");
  return parsed.value;
}

function evidenceOutcome(value: unknown, expectedVersion: number): Outcome {
  const { projectId, eventId, requestId, streamVersion, cursor } = record(value);
  if (streamVersion !== expectedVersion || typeof cursor !== "string" || (parseStoredBigint(cursor) ?? 0n) <= 0n) {
    throw new VerificationError("Invalid restart evidence outcome.");
  }
  return {
    projectId: evidenceId(projectId), eventId: evidenceId(eventId),
    requestId: evidenceId(requestId), streamVersion: expectedVersion, cursor,
  };
}

async function readEvidence(path: string): Promise<RestartEvidence> {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!stat.isFile() || (stat.mode & 0o077) !== 0 || stat.size > 8192) {
      throw new VerificationError("Restart evidence must be a small private regular file.");
    }
    const { startedAt, key, created, renamed } = record(JSON.parse(await file.readFile("utf8")));
    if (typeof startedAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(startedAt)) {
      throw new VerificationError("Invalid restart evidence start time.");
    }
    const first = evidenceOutcome(created, 1);
    const second = evidenceOutcome(renamed, 2);
    if (first.projectId !== second.projectId || BigInt(first.cursor) >= BigInt(second.cursor)) {
      throw new VerificationError("Restart outcomes do not describe one ordered stream.");
    }
    return { startedAt, key: evidenceId(key), created: first, renamed: second };
  } finally {
    await file.close();
  }
}

export async function verifyRestart(path: string) {
  const { startedAt, key, created, renamed } = await readEvidence(path);
  const id = created.projectId;
  await withLocalDatabase(async (observer, version) => {
    const resumedAt = await startTime(observer);
    notEqual(resumedAt, startedAt, "The PostgreSQL server must have restarted.");
    const rows = await readStoredProjectEvents(observer, id);
    deepStrictEqual(rows.map(row => row.cursor), [created.cursor, renamed.cursor]);
    const expected = (outcome: Outcome, type: string, name: string) => ({
      ok: true, value: {
        type, schemaVersion: 1, streamId: id, streamVersion: outcome.streamVersion,
        actor: caller().actor, at: caller().newEventMetadata().at, eventId: outcome.eventId,
        requestId: outcome.requestId, payload: { name },
      },
    });
    deepStrictEqual(rows.map(decodeStoredProjectEvent), [
      expected(created, "project.created", originalName), expected(renamed, "project.renamed", renamedName),
    ]);
    const { rows: heads } = await observer.query(`
      SELECT version::text, last_cursor::text AS cursor FROM public.stream_heads WHERE stream_id = $1
    `, [id]);
    deepStrictEqual(heads, [{ version: "2", cursor: renamed.cursor }]);
    await expectProjection(id, renamedName, 2);

    const authority = await authoritativeState(observer);
    const view = await projections(observer);
    const original = request(id, 0, originalName);
    const retry = accepted(await persistProjectCommand({ ...original, idempotencyKey: key }, caller()));
    deepStrictEqual(retry, created);
    deepStrictEqual(await authoritativeState(observer), authority);
    deepStrictEqual(await projections(observer), view);
    console.log(`Guarded PostgreSQL ${version} restarted: ${startedAt} to ${resumedAt}.`);
    console.log(`Original events, head and projection survived for ${id}. Retry returned cursor ${retry.cursor} without writes.`);
  });
}
