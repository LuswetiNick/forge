import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DatabaseError, type Client } from "pg";
import { VerificationError, withLocalDatabase } from "../src/local-connection";
import { parseStoredBigint, parseStoredVersion } from "../src/project-journal";
import { persistProjectCommand, persistProjectCommandForVerification } from "../src/project-store";

const actor = { kind: "system", id: "phase-0-fixture" };
const at = "2026-12-24T03:04:05.678Z";
const waitMs = 3_000;

type Request = ReturnType<typeof request>;
type Result = Awaited<ReturnType<typeof persistProjectCommand>>;
type Pause = "receiptClaimed" | "headLocked" | "cursorAllocated" | "writesComplete";

export function request(projectId: string = randomUUID(), version = 0, name = "Synthetic Ore") {
  return {
    idempotencyKey: randomUUID(),
    command: { type: version === 0 ? "project.create" : "project.rename", projectId, expectedVersion: version, name },
  };
}

export function caller() {
  return { actor, newEventMetadata: () => ({ eventId: randomUUID(), requestId: randomUUID(), at }) };
}

export function accepted(result: Result) {
  if (!result.ok) throw new VerificationError(`Expected acceptance, got ${result.code}.`);
  return result.value;
}

function rejected(result: Result, code: string) {
  if (result.ok || result.code !== code) {
    throw new VerificationError(`Expected ${code}, got ${result.ok ? "acceptance" : result.code}.`);
  }
}

async function snapshot(client: Client) {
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
  ok(state);
  equal(state.unfinished, "0", "No unfinished receipts.");
  equal(state.empty_heads, "0", "No committed version zero heads.");
  return {
    cursor: BigInt(state.cursor), events: BigInt(state.events), heads: BigInt(state.heads),
    projections: BigInt(state.projections), receipts: BigInt(state.receipts), outbox: BigInt(state.outbox),
  };
}

type Snapshot = Awaited<ReturnType<typeof snapshot>>;

function checkDelta(label: string, before: Snapshot, after: Snapshot, events: bigint, projects: bigint) {
  const delta = {
    events: after.events - before.events,
    heads: after.heads - before.heads,
    projections: after.projections - before.projections,
    receipts: after.receipts - before.receipts,
    outbox: after.outbox - before.outbox,
    cursor: after.cursor - before.cursor,
  };
  deepStrictEqual(delta, {
    events, heads: projects, projections: projects, receipts: events, outbox: projects, cursor: events,
  });
  console.log(`${label}: events +${delta.events}, heads +${delta.heads}, projections +${delta.projections}, ` +
    `receipts +${delta.receipts}, outbox +${delta.outbox}, cursor ${before.cursor} to ${after.cursor}.`);
}

export function signal<Value>() {
  let send!: (value: Value) => void;
  const received = new Promise<Value>(resolve => { send = resolve; });
  return { send, received };
}

export async function bounded<Value>(promise: Promise<Value>, label: string): Promise<Value> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([promise, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new VerificationError(`Timed out waiting for ${label}.`)), waitMs);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

export async function failWithSql(client: Client) {
  try {
    await client.query("SELECT 1 / 0");
  } catch (error) {
    if (!(error instanceof DatabaseError) || error.code !== "22012") {
      throw new VerificationError("Expected PostgreSQL SQLSTATE 22012 from the rollback probe.");
    }
    console.log("PostgreSQL rejected final writes probe with SQLSTATE 22012 before COMMIT.");
    throw error;
  }
  throw new VerificationError("Expected PostgreSQL division by zero.");
}

export function startWriter(label: string, input: Request, pause?: Pause, abort = false) {
  const started = signal<number>();
  const paused = signal<void>();
  const release = signal<void>();
  const metadata = caller();
  let metadataCalls = 0;
  let gateError: unknown;
  const result = persistProjectCommandForVerification(input, {
    actor, newEventMetadata: () => { metadataCalls += 1; return metadata.newEventMetadata(); },
  }, {
    async atStage(stage, client) {
      if (stage === "started") {
        const { rows: [row] } = await client.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
        ok(row);
        started.send(row.pid);
      }
      if (stage === pause) {
        paused.send();
        try {
          await bounded(release.received, `${label} release at ${pause}`);
        } catch (error) {
          gateError = error;
          throw error;
        }
      }
      if (abort && stage === "writesComplete") await failWithSql(client);
    },
  });
  async function stage<Value>(value: Promise<Value>, name: string) {
    return bounded(Promise.race([value, result.then(outcome => {
      throw new VerificationError(`${label} finished before ${name}: ${outcome.ok ? "accepted" : outcome.code}.`);
    })]), `${label} ${name}`);
  }
  return {
    pid: () => stage(started.received, "backend PID"),
    paused: () => stage(paused.received, `pause at ${pause}`),
    release: release.send,
    result,
    checkGate: () => { if (gateError) throw gateError; },
    metadataCalls: () => metadataCalls,
  };
}

export async function waitForBlock(observer: Client, blocker: number, waiter: number, statement: string) {
  const deadline = performance.now() + waitMs;
  while (performance.now() < deadline) {
    const { rows: [activity] } = await observer.query<{ query: string; blockers: number[] }>(`
      SELECT query, pg_blocking_pids(pid) AS blockers FROM pg_stat_activity WHERE pid = $1
    `, [waiter]);
    if (activity?.query.includes(statement) && activity.blockers.includes(blocker)) {
      console.log(`PID ${waiter} waited for PID ${blocker} at ${statement}.`);
      return;
    }
  }
  throw new VerificationError(`Did not observe PID ${waiter} blocked by ${blocker} at ${statement}.`);
}

async function race(
  observer: Client,
  first: Request,
  second: Request,
  options: { pause: Pause; statement: string; abort?: boolean; pauseSecond?: Pause },
  checkIntermediate?: (result: Result) => Promise<void>,
) {
  const before = await snapshot(observer);
  const writerA = startWriter("A", first, options.pause, options.abort);
  let writerB: ReturnType<typeof startWriter> | undefined;
  try {
    const pidA = await writerA.pid();
    await writerA.paused();
    writerB = startWriter("B", second, options.pauseSecond);
    const pidB = await writerB.pid();
    const { rows: [observerPid] } = await observer.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
    equal(new Set([observerPid?.pid, pidA, pidB]).size, 3);
    await waitForBlock(observer, pidA, pidB, options.statement);
    deepStrictEqual(await snapshot(observer), before);
    writerA.release();
    const a = await bounded(writerA.result, "writer A completion");
    if (options.pauseSecond) await writerB.paused();
    await checkIntermediate?.(a);
    writerB.release();
    const b = await bounded(writerB.result, "writer B completion");
    writerA.checkGate();
    writerB.checkGate();
    return { a, b, secondMetadataCalls: writerB.metadataCalls(), before };
  } finally {
    writerA.release();
    writerB?.release();
    await Promise.allSettled([writerA.result, writerB?.result]);
  }
}

async function verifyContention(observer: Client) {
  const original = request();
  console.log(`Rename race fixture: ${original.command.projectId}.`);
  const initial = accepted(await persistProjectCommand(original, caller()));
  const left = request(initial.projectId, 1, "Synthetic Copper");
  const right = request(initial.projectId, 1, "Synthetic Tin");
  const rename = await race(observer, left, right, { pause: "headLocked", statement: "FOR UPDATE" });
  equal(accepted(rename.a).streamVersion, 2);
  rejected(rename.b, "STALE_VERSION");
  deepStrictEqual(rename.b, { ok: false, code: "STALE_VERSION", expectedVersion: 1, actualVersion: 2 });
  checkDelta("Competing renames: acceptance and STALE_VERSION", rename.before, await snapshot(observer), 1n, 0n);

  const beforeRetry = await snapshot(observer);
  rejected(await persistProjectCommand({ ...original, command: { ...original.command, name: "Synthetic Conflict" } },
    caller()), "IDEMPOTENCY_CONFLICT");
  deepStrictEqual(accepted(await persistProjectCommand({
    ...original, command: { ...original.command, name: "  Synthetic Ore  " },
  }, caller())), initial);
  checkDelta("Conflicting key is IDEMPOTENCY_CONFLICT; original key returns version 1",
    beforeRetry, await snapshot(observer), 0n, 0n);

  const first = request();
  console.log(`Create race fixture: ${first.command.projectId}.`);
  const create = await race(observer, first, request(first.command.projectId), {
    pause: "headLocked", statement: "INSERT INTO public.stream_heads",
  });
  equal(accepted(create.a).streamVersion, 1);
  deepStrictEqual(create.b, { ok: false, code: "STALE_VERSION", expectedVersion: 0, actualVersion: 1 });
  checkDelta("Competing creates: acceptance and STALE_VERSION", create.before, await snapshot(observer), 1n, 1n);

  const identical = request();
  console.log(`Receipt race fixture: ${identical.command.projectId}.`);
  const duplicate = await race(observer, identical, identical, {
    pause: "receiptClaimed", statement: "INSERT INTO public.command_receipts",
  });
  deepStrictEqual(accepted(duplicate.a), accepted(duplicate.b));
  equal(duplicate.secondMetadataCalls, 0);
  checkDelta("Concurrent identical requests returned the same receipt",
    duplicate.before, await snapshot(observer), 1n, 1n);
}

async function verifyRollback(observer: Client) {
  const input = request();
  console.log(`Rollback fixture: ${input.command.projectId}.`);
  const baseline = await snapshot(observer);
  let injected = false;
  const failed = await persistProjectCommandForVerification(input, caller(), {
    async atStage(stage, client) {
      if (stage !== "writesComplete") return;
      deepStrictEqual(await snapshot(client), {
        cursor: baseline.cursor + 1n, events: baseline.events + 1n, heads: baseline.heads + 1n,
        projections: baseline.projections + 1n, receipts: baseline.receipts + 1n, outbox: baseline.outbox + 1n,
      });
      deepStrictEqual(await snapshot(observer), baseline);
      injected = true;
      await failWithSql(client);
    },
  });
  ok(injected);
  rejected(failed, "STORE_INTEGRITY");
  checkDelta("SQL rollback: STORE_INTEGRITY", baseline, await snapshot(observer), 0n, 0n);
  const retry = accepted(await persistProjectCommand(input, caller()));
  equal(retry.cursor, String(baseline.cursor + 1n));
  checkDelta("Original key after rollback", baseline, await snapshot(observer), 1n, 1n);

  const claim = request();
  console.log(`Receipt rollback fixture: ${claim.command.projectId}.`);
  const takeover = await race(observer, claim, claim, {
    pause: "receiptClaimed", statement: "INSERT INTO public.command_receipts", abort: true,
  });
  rejected(takeover.a, "STORE_INTEGRITY");
  equal(accepted(takeover.b).cursor, String(takeover.before.cursor + 1n));
  equal(takeover.secondMetadataCalls, 1);
  checkDelta("Waiting claimant accepted after STORE_INTEGRITY rollback",
    takeover.before, await snapshot(observer), 1n, 1n);
}

async function verifyAcknowledgement(observer: Client) {
  const input = request();
  const baseline = await snapshot(observer);
  let acknowledgedByPostgres = false;
  const unknown = await persistProjectCommandForVerification(input, caller(), {
    async atStage(stage) {
      if (stage !== "committed") return;
      acknowledgedByPostgres = true;
      throw new Error("Simulated loss after the actual PostgreSQL commit response.");
    },
  });
  ok(acknowledgedByPostgres);
  rejected(unknown, "COMMIT_UNKNOWN");
  const { rows: [saved] } = await observer.query<{ outcome: unknown }>(`
    SELECT outcome FROM public.command_receipts WHERE scope_key = $1 AND idempotency_key = $2
  `, [`project:${input.command.projectId}`, input.idempotencyKey]);
  ok(saved);
  const committed = await snapshot(observer);
  checkDelta("Real database commit with simulated lost acknowledgement: COMMIT_UNKNOWN", baseline, committed, 1n, 1n);
  const retried = accepted(await persistProjectCommand(input, caller()));
  deepStrictEqual(retried, saved.outcome);
  checkDelta("Reconciled outcome through original key", committed, await snapshot(observer), 0n, 0n);

  const cleanupRequest = request();
  let closeFailures = 0;
  const afterClose = () => {
    closeFailures += 1;
    throw new Error("Simulated cleanup failure after closing the real connection.");
  };
  const fresh = accepted(await persistProjectCommandForVerification(cleanupRequest, caller(), { afterClose }));
  const afterFresh = await snapshot(observer);
  checkDelta("Confirmed commit preserved after simulated cleanup failure", committed, afterFresh, 1n, 1n);
  const receipt = accepted(await persistProjectCommandForVerification(cleanupRequest, caller(), { afterClose }));
  deepStrictEqual(receipt, fresh);
  const rejectedRequest = await persistProjectCommandForVerification(
    request(cleanupRequest.command.projectId), caller(), { afterClose },
  );
  rejected(rejectedRequest, "STALE_VERSION");
  equal(closeFailures, 3);
  checkDelta("Confirmed receipt and STALE_VERSION preserved after simulated cleanup failures",
    afterFresh, await snapshot(observer), 0n, 0n);
}

async function verifyCursorOrder(observer: Client) {
  for (const abort of [false, true]) {
    const first = request();
    const second = request();
    const baseline = await snapshot(observer);
    console.log(`Cursor race fixtures: ${first.command.projectId}, ${second.command.projectId}.`);
    const observed = await race(observer, first, second, {
      pause: "cursorAllocated", pauseSecond: "cursorAllocated", statement: "UPDATE public.event_clock", abort,
    }, async result => {
      if (abort) rejected(result, "STORE_INTEGRITY");
      else equal(accepted(result).cursor, String(baseline.cursor + 1n));
      const visible = await observer.query<{ stream_id: string; cursor: string }>(`
        SELECT stream_id, cursor::text FROM public.events WHERE stream_id = ANY($1::uuid[])
      `, [[first.command.projectId, second.command.projectId]]);
      deepStrictEqual(visible.rows, abort ? [] : [
        { stream_id: first.command.projectId, cursor: String(baseline.cursor + 1n) },
      ]);
      const count = abort ? 0n : 1n;
      checkDelta("Observer before writer B commits", baseline, await snapshot(observer), count, count);
    });
    const count = abort ? 1n : 2n;
    equal(accepted(observed.b).cursor, String(baseline.cursor + count));
    checkDelta(abort ? "Writer B reused rolled back cursor" : "Writer B committed the next cursor",
      baseline, await snapshot(observer), count, count);
  }
}

async function verifyExactIntegers(observer: Client) {
  const values = ["9007199254740991", "9007199254740992", "9223372036854775807"];
  const { rows } = await observer.query<{ value: string }>(`
    SELECT value::text FROM unnest($1::bigint[]) AS input(value) ORDER BY value
  `, [values]);
  deepStrictEqual(rows.map(row => parseStoredBigint(row.value)?.toString()), values);
  deepStrictEqual(rows.map(row => parseStoredVersion(row.value)), [Number.MAX_SAFE_INTEGER, null, null]);
  equal(parseStoredBigint("9223372036854775808"), null);
  console.log(`Exact PostgreSQL bigint values: ${values.join(", ")}. Only the first is a safe JavaScript version.`);
}

async function rejectedInsert(client: Client, sql: string, values: unknown[], code: string, constraint: string) {
  await client.query("SAVEPOINT rejected_insert");
  try {
    try {
      await client.query(sql, values);
    } catch (error) {
      if (error instanceof DatabaseError && error.code === code && error.constraint === constraint) {
        console.log(`Rejected insert ${constraint}: SQLSTATE ${code}.`);
        return;
      }
      throw new VerificationError(`Unexpected rejection for ${constraint}: ${
        error instanceof DatabaseError ? error.code : "unknown"}.`);
    }
    throw new VerificationError(`Expected SQLSTATE ${code} for ${constraint}.`);
  } finally {
    await client.query("ROLLBACK TO SAVEPOINT rejected_insert");
    await client.query("RELEASE SAVEPOINT rejected_insert");
  }
}

async function verifyConstraints(observer: Client) {
  const before = await snapshot(observer);
  await withLocalDatabase(async client => {
    await client.query("BEGIN");
    try {
      const id = randomUUID();
      const head = "INSERT INTO public.stream_heads (stream_id, stream_kind, version, last_cursor) VALUES ($1, 'project', $2, $3)";
      await rejectedInsert(client, head, [id, "9007199254740992", "1"], "23514", "stream_heads_safe_version");
      await client.query(head, [id, "1", String(before.cursor + 1n)]);
      const event = `
        INSERT INTO public.events (
          event_id, stream_id, stream_version, cursor, type, schema_version, at, actor_kind, actor_id, request_id, payload
        ) VALUES ($1, $2, $3, $4, 'project.created', 1, $5, 'system', 'phase-0-fixture', $6, $7)
      `;
      const args = (stream: string, version: string, cursor: bigint, payload = '{"name":"Synthetic probe"}') =>
        [randomUUID(), stream, version, String(cursor), at, randomUUID(), payload];
      const firstEvent = args(id, "1", before.cursor + 1n);
      await client.query(event, firstEvent);
      await rejectedInsert(client, event, args(id, "2", before.cursor + 1n), "23505", "events_cursor_unique");
      await rejectedInsert(client, event, args(id, "1", before.cursor + 2n), "23505", "events_stream_version_unique");
      await rejectedInsert(client, event, args(randomUUID(), "1", before.cursor + 2n), "23503", "events_stream_fk");
      await rejectedInsert(client, event, args(id, "2", before.cursor + 2n, "[]"), "23514", "events_payload_object");
      const projection = "INSERT INTO public.project_projections (project_id, name, version) VALUES ($1, $2, 1)";
      await rejectedInsert(client, projection, [randomUUID(), "Synthetic probe"], "23503", "project_projections_stream_fk");
      await rejectedInsert(client, projection, [id, ""], "23514", "project_projections_name_length");
      await rejectedInsert(client, `
        INSERT INTO public.command_receipts (actor_key, scope_key, idempotency_key, fingerprint, request_id)
        VALUES ('system:phase-0-fixture', $1, $2, $3, $4)
      `, [`project:${id}`, randomUUID(), "0".repeat(64), randomUUID()], "23514", "command_receipts_finalized_shape");
      await rejectedInsert(client, "INSERT INTO public.event_clock (singleton, last_cursor) VALUES (true, 0)",
        [], "23505", "event_clock_pkey");

      const insertIntent = `
        INSERT INTO public.outbox (effect_key, event_id, effect_type, state)
        VALUES ($1, $2, 'project.created.fixture', $3)
      `;
      const eventId = firstEvent[0];
      const effectKey = `project.created.fixture:${eventId}`;
      const missingEvent = randomUUID();
      await rejectedInsert(client, insertIntent, [effectKey, eventId, "completed"],
        "23514", "outbox_completion_shape");
      await rejectedInsert(client, insertIntent, ["wrong-key", eventId, "pending"], "23514", "outbox_effect_key");
      await rejectedInsert(client, insertIntent, [`project.created.fixture:${missingEvent}`, missingEvent, "pending"],
        "23503", "outbox_event_fk");
    } finally {
      await client.query("ROLLBACK");
    }
  });
  checkDelta("Constraint probes ended with no durable writes", before, await snapshot(observer), 0n, 0n);
}

export async function verifyConcurrency() {
  await withLocalDatabase(async (observer, version) => {
    console.log(`Concurrency verification on guarded PostgreSQL ${version}.`);
    const before = await snapshot(observer);
    const scenarios = [
      ["contention", verifyContention], ["rollback", verifyRollback], ["acknowledgement", verifyAcknowledgement],
      ["cursor order", verifyCursorOrder], ["exact integers", verifyExactIntegers], ["constraints", verifyConstraints],
    ] as const;
    for (const [label, run] of scenarios) {
      try {
        await run(observer);
      } catch (error) {
        if (error instanceof VerificationError) throw error;
        const reason = error instanceof DatabaseError ? `SQLSTATE ${error.code}` : "assertion or connection failure";
        throw new VerificationError(`Concurrency verification failed at ${label}: ${reason}.`);
      }
    }
    checkDelta("Total", before, await snapshot(observer), 11n, 10n);
    console.log("No unfinished receipts or committed version zero heads.");
  });
}
